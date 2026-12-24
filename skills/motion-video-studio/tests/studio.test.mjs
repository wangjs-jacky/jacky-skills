import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const INIT_SCRIPT = join(SKILL_ROOT, 'scripts/init-episode.mjs');
const AUDIT_ASSETS_SCRIPT = join(SKILL_ROOT, 'scripts/audit-assets.mjs');
const AUDIO_QC_SCRIPT = join(SKILL_ROOT, 'scripts/audio-qc.mjs');
const MIX_AUDIO_SCRIPT = join(SKILL_ROOT, 'scripts/mix-audio.mjs');

test('init-episode creates Markdown-first episode workspace and is idempotent', async () => {
  const base = await mkdtemp(join(tmpdir(), 'mvs-init-'));
  try {
    const ep = join(base, 'ep-demo');
    const out1 = JSON.parse(execFileSync('node', [INIT_SCRIPT, ep, '--title', '测试口播', '--bias', 'comic', '--series', 'Jackie'], { encoding: 'utf8' }));
    assert.ok(out1.createdCount >= 16);
    const cfg = await readFile(join(ep, '00-episode.md'), 'utf8');
    assert.match(cfg, /title: 测试口播/);
    assert.match(cfg, /visual_bias: comic/);
    const q3 = await readFile(join(ep, '02-storyboard/04-iter2-three-questions.md'), 'utf8');
    assert.match(q3, /这一镜当前想表达什么内容/);
    const lock = JSON.parse(await readFile(join(ep, '03-assets/style-lock.json'), 'utf8'));
    assert.equal(lock.styleHeaderSha256.length, 64);

    // Re-running must not overwrite user edits
    await writeFile(join(ep, '01-script/03-oral-script.md'), '# 已确认口播\n测试内容\n', 'utf8');
    const out2 = JSON.parse(execFileSync('node', [INIT_SCRIPT, ep, '--title', '测试口播'], { encoding: 'utf8' }));
    assert.equal(out2.createdCount, 0);
    assert.match(await readFile(join(ep, '01-script/03-oral-script.md'), 'utf8'), /已确认口播/);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

test('audit-assets passes valid warm comic set, builds contact sheet, and catches drift or unreplaced old image', async () => {
  const base = await mkdtemp(join(tmpdir(), 'mvs-assets-'));
  try {
    const ep = join(base, 'ep-assets');
    execFileSync('node', [INIT_SCRIPT, ep, '--title', '画风测试']);
    const assetsDir = join(ep, '03-assets');
    const lockPath = join(assetsDir, 'style-lock.json');
    const lock = JSON.parse(await readFile(lockPath, 'utf8'));
    lock.requiredIdentityRef = 'jackie-turnaround-v4.png';
    await writeFile(lockPath, JSON.stringify(lock, null, 2));

    // Create 2 warm cream-paper images (RGB ~ 238,228,205 => Luma ~ 228, R-B = +33) + 1 cold blue drift image + 1 old stale image
    const refImg = join(assetsDir, 'jackie-turnaround-v4.png');
    const s01Img = join(assetsDir, 'generated/S01.png');
    const s02Img = join(assetsDir, 'generated/S02.png');
    const coldImg = join(assetsDir, 'generated/S03-cold.png');
    const oldImg = join(assetsDir, 'generated/S01-old.png');
    const mkImg = (p, color) =>
      execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=${color}:s=1280x720`, '-frames:v', '1', p]);
    mkImg(refImg, '0xede4ce');
    mkImg(s01Img, '0xf0e6cf');
    mkImg(s02Img, '0xeae0c8');
    mkImg(coldImg, '0x3b6ea5');
    mkImg(oldImg, '0xece2ca');

    // Valid ledger + matching plan.json => PASS
    const validLedger = [
      '# 生图账本',
      '| 镜号 | 产出文件（相对 03-assets） | 模式 | 风格头 SHA-256 | 实传参考图槽位（按顺序） | Image OPS 资产 ID | 本镜变量摘要 |',
      '|---|---|---|---|---|---|---|',
      `| S01 | generated/S01.png | 完整场景 | ${lock.styleHeaderSha256} | jackie-turnaround-v4.png, mother.png | img-s01 | 开场指屏 |`,
      `| S02 | generated/S02.png | 完整场景 | ${lock.styleHeaderSha256} | jackie-turnaround-v4.png, mother.png | img-s02 | 三格录音 |`,
    ].join('\n');
    await writeFile(join(assetsDir, 'prompt-ledger.md'), validLedger);

    const planPath = join(ep, '05-motion/plan.json');
    await writeFile(
      planPath,
      JSON.stringify({
        title: 't',
        shots: [
          { id: 'S01', kind: 'still', image: '../03-assets/generated/S01.png' },
          { id: 'S02', kind: 'still', image: '../03-assets/generated/S02.png' },
        ],
      })
    );

    const passRun = spawnSync('node', [AUDIT_ASSETS_SCRIPT, assetsDir, '--ref', refImg, '--plan', planPath], { encoding: 'utf8' });
    assert.equal(passRun.status, 0, passRun.stderr + passRun.stdout);
    assert.ok((await stat(join(assetsDir, 'contact-sheet.jpg'))).size > 2000);
    const passMd = await readFile(join(assetsDir, 'style-audit.md'), 'utf8');
    assert.match(passMd, /PASS/);

    // Now simulate BOTH: cold-color drift + bad style hash + unreplaced old image in plan.json => MUST FAIL
    const badLedger =
      validLedger +
      `\n| S03 | generated/S03-cold.png | 完整场景 | deadbeef | wrong-ref.png | img-s03 | 片尾跳风格 |\n`;
    await writeFile(join(assetsDir, 'prompt-ledger.md'), badLedger);
    await writeFile(
      planPath,
      JSON.stringify({
        title: 't',
        shots: [{ id: 'S01', kind: 'still', image: '../03-assets/generated/S01-old.png' }],
      })
    );
    const failRun = spawnSync('node', [AUDIT_ASSETS_SCRIPT, assetsDir, '--plan', planPath], { encoding: 'utf8' });
    assert.equal(failRun.status, 2);
    const failMd = await readFile(join(assetsDir, 'style-audit.md'), 'utf8');
    assert.match(failMd, /色温偏冷/);
    assert.match(failMd, /风格头哈希不匹配/);
    assert.match(failMd, /未含锁定身份母图/);
    assert.match(failMd, /疑似漏换旧图/);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

test('audio-qc catches low-SNR hum and clean pipeline brings clip into strict PASS range', async () => {
  const base = await mkdtemp(join(tmpdir(), 'mvs-audio-'));
  try {
    const rawWav = join(base, 'noisy.wav');
    const cleanWav = join(base, 'cleaned.wav');
    const qcMd = join(base, 'audio-qc.md');

    // Synthesize 4s speech-like bursts (220Hz+440Hz+880Hz modulated) mixed with strong 60Hz hum + broadband noise at ~-38 LUFS
    execFileSync('ffmpeg', [
      '-nostdin', '-v', 'error', '-y',
      '-f', 'lavfi',
      '-i',
      "aevalsrc=exprs='0.008*sin(2*PI*60*t)+0.002*(random(0)*2-1)+(between(t,0.7,1.9)+between(t,2.3,3.5))*0.045*(sin(2*PI*220*t)+0.5*sin(2*PI*440*t)+0.25*sin(2*PI*880*t))':s=24000:d=4.0",
      '-c:a', 'pcm_s16le',
      rawWav,
    ]);

    const rawAudit = spawnSync('node', [AUDIO_QC_SCRIPT, 'audit', rawWav], { encoding: 'utf8' });
    assert.equal(rawAudit.status, 2, 'Noisy raw clip must fail acoustic QC gate');

    const cleanRun = spawnSync('node', [AUDIO_QC_SCRIPT, 'clean', rawWav, cleanWav, '--noise-ref', rawWav, '--report', qcMd], {
      encoding: 'utf8',
    });
    assert.equal(cleanRun.status, 0, cleanRun.stderr + cleanRun.stdout);
    const report = await readFile(qcMd, 'utf8');
    assert.match(report, /PASS（全部达标）/);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

test('mix-audio ducks BGM under narration, injects timeline UI SFX, and outputs verified MP4', async () => {
  const base = await mkdtemp(join(tmpdir(), 'mvs-mix-test-'));
  try {
    const dryMp4 = join(base, 'dry.mp4');
    const bgmWav = join(base, 'bgm.wav');
    const timeline = join(base, 'timeline.json');
    const outMp4 = join(base, 'final.mp4');

    execFileSync('ffmpeg', [
      '-nostdin', '-v', 'error', '-y',
      '-f', 'lavfi', '-i', 'color=c=0xf7f4ec:s=320x180:d=3',
      '-f', 'lavfi', '-i', "aevalsrc=exprs='between(t,0.4,2.4)*0.12*sin(2*PI*240*t)':s=48000:d=3",
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', dryMp4,
    ]);
    execFileSync('ffmpeg', [
      '-nostdin', '-v', 'error', '-y',
      '-f', 'lavfi', '-i', "aevalsrc=exprs='0.15*sin(2*PI*330*t)':s=48000:d=2",
      '-c:a', 'pcm_s16le', bgmWav,
    ]);
    await writeFile(
      timeline,
      JSON.stringify({
        shots: [
          { id: 'S01', kind: 'card-reject', start: 0, duration: 1.5, labels: ['A', 'B', 'C'] },
          { id: 'S02', kind: 'loupe-zoom', start: 1.5, duration: 1.5 },
        ],
      })
    );

    const run = spawnSync('node', [MIX_AUDIO_SCRIPT, dryMp4, bgmWav, outMp4, '--timeline', timeline, '--bgm-lufs', '-32', '--sfx'], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr + run.stdout);
    const parsed = JSON.parse(run.stdout);
    assert.ok(parsed.sfxCueCount >= 5);
    assert.ok((await stat(outMp4)).size > 5000);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});
