// Speech-preserving audio denoise, loudness leveling, and objective acoustic QC gate.
// Uses only Node.js standard library + ffmpeg/ffprobe.
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { basename, extname, join, resolve } from 'node:path';

export const DEFAULT_THRESHOLDS = {
  maxNoiseFloorDb: -52.0,
  minSnrDb: 32.0,
  maxLoudnessSpreadDb: 2.0,
  minLufs: -19.5,
  maxLufs: -16.5,
  maxTruePeakDb: -1.5,
};

const AUDIO_EXTS = new Set(['.wav', '.m4a', '.mp3', '.aac', '.flac']);

function pct(sorted, p) {
  if (!sorted.length) return -99.0;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * p)))];
}

function round(n, digits = 2) {
  return Number.isFinite(n) ? Number(n.toFixed(digits)) : -99;
}

export function measureAudio(filePath) {
  const pcm = execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-i', filePath, '-ac', '1', '-ar', '24000', '-f', 's16le', '-'],
    { maxBuffer: 256 * 1024 * 1024 }
  );
  const sampleCount = Math.floor(pcm.length / 2);
  if (sampleCount < 1200) throw Error(`Audio too short to measure: ${filePath}`);
  const win = 1200; // 50ms @ 24kHz
  const windows = Math.floor(sampleCount / win);
  const dbs = [];
  for (let i = 0; i < windows; i++) {
    let sumSq = 0;
    const base = i * win * 2;
    for (let j = 0; j < win; j++) {
      const s = pcm.readInt16LE(base + j * 2) / 32768;
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / win);
    dbs.push(20 * Math.log10(rms + 1e-12));
  }

  const ln = spawnSync(
    'ffmpeg',
    ['-nostdin', '-hide_banner', '-nostats', '-i', filePath, '-af', 'loudnorm=I=-18:TP=-1.8:LRA=11:print_format=json', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
  );
  const match = ln.stderr?.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (ln.status !== 0 || !match) throw Error(`Cannot measure loudnorm stats for ${filePath}`);
  const parsed = JSON.parse(match[0]);
  const lufs = Number(parsed.input_i);
  const truePeak = Number(parsed.input_tp);

  const speechThreshold = Math.max(-45, lufs - 6);
  const speechWins = dbs.filter((d) => d >= speechThreshold).sort((a, b) => a - b);
  const allSorted = [...dbs].sort((a, b) => a - b);
  const speechMedDb = speechWins.length ? pct(speechWins, 0.5) : pct(allSorted, 0.75);
  const noiseP05Db = pct(allSorted, 0.05);
  const noiseP10Db = pct(allSorted, 0.1);
  // Use P05 as pause/silence floor because tight-cut voiceovers (Xilo pacing) only have 3-8% silence;
  // also report P10 for transparency.
  const snrDb = speechMedDb - noiseP05Db;

  return {
    file: basename(filePath),
    durationSec: round(sampleCount / 24000, 3),
    lufs: round(lufs, 2),
    truePeakDb: round(truePeak, 2),
    speechMedDb: round(speechMedDb, 1),
    noiseP05Db: round(noiseP05Db, 1),
    noiseP10Db: round(noiseP10Db, 1),
    snrDb: round(snrDb, 1),
  };
}

export function evaluateClip(metrics, thresholds = DEFAULT_THRESHOLDS) {
  const failures = [];
  if (metrics.noiseP05Db > thresholds.maxNoiseFloorDb) {
    failures.push(`停顿底噪 P05 ${metrics.noiseP05Db} dBFS > ${thresholds.maxNoiseFloorDb} dBFS`);
  }
  if (metrics.snrDb < thresholds.minSnrDb) {
    failures.push(`信噪比 SNR ${metrics.snrDb} dB < ${thresholds.minSnrDb} dB`);
  }
  if (metrics.lufs < thresholds.minLufs || metrics.lufs > thresholds.maxLufs) {
    failures.push(`响度 ${metrics.lufs} LUFS 超出 [${thresholds.minLufs}, ${thresholds.maxLufs}]`);
  }
  if (metrics.truePeakDb > thresholds.maxTruePeakDb) {
    failures.push(`真峰值 ${metrics.truePeakDb} dBTP > ${thresholds.maxTruePeakDb} dBTP`);
  }
  return { pass: failures.length === 0, failures };
}

function findNoiseSampleWindow(filePath) {
  const pcm = execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-i', filePath, '-ac', '1', '-ar', '24000', '-f', 's16le', '-'],
    { maxBuffer: 256 * 1024 * 1024 }
  );
  const sampleCount = Math.floor(pcm.length / 2);
  const win = 1200; // 50ms
  const windows = Math.floor(sampleCount / win);
  const dbs = [];
  for (let i = 0; i < windows; i++) {
    let sumSq = 0;
    const base = i * win * 2;
    for (let j = 0; j < win; j++) {
      const s = pcm.readInt16LE(base + j * 2) / 32768;
      sumSq += s * s;
    }
    dbs.push(20 * Math.log10(Math.sqrt(sumSq / win) + 1e-12));
  }
  const sorted = [...dbs].sort((a, b) => a - b);
  const floorCap = pct(sorted, 0.15) + 3.0;
  let bestStart = 0;
  let bestLen = 0;
  let curStart = -1;
  for (let i = 0; i < dbs.length; i++) {
    if (dbs[i] <= floorCap && dbs[i] > -90) {
      if (curStart < 0) curStart = i;
    } else {
      if (curStart >= 0 && i - curStart > bestLen) {
        bestStart = curStart;
        bestLen = i - curStart;
      }
      curStart = -1;
    }
  }
  if (curStart >= 0 && dbs.length - curStart > bestLen) {
    bestStart = curStart;
    bestLen = dbs.length - curStart;
  }
  const durSec = bestLen * 0.05;
  if (durSec < 0.35) return null;
  const startSec = bestStart * 0.05 + 0.05;
  const sampleDur = Math.min(1.5, durSec - 0.1);
  if (sampleDur < 0.25) return null;
  const segDbs = dbs.slice(bestStart + 1, bestStart + 1 + Math.floor(sampleDur / 0.05)).sort((a, b) => a - b);
  return { startSec: round(startSec, 2), durSec: round(sampleDur, 2), floorDb: pct(segDbs, 0.5) };
}

export async function cleanAudio(inputPath, outputPath, options = {}) {
  const {
    targetLufs = -18.0,
    maxTruePeak = -1.8,
    highpassHz = 95,
    denoiseStrengthDb = 18,
    noiseRefPath = null,
    trimSilence = false,
  } = options;

  const before = measureAudio(inputPath);
  const preGain = Math.max(-12, Math.min(28, targetLufs - before.lufs));
  const estPreNoiseFloor = before.noiseP10Db + preGain;
  const tmp1 = `${outputPath}.clean1.wav`;
  const temps = [tmp1];

  try {
    let usedNoiseProfile = false;
    // If source already has an ultra-clean studio noise floor (e.g. <= -56 dBFS after pre-gain),
    // skip spectral afftdn so original vocal warmth is 100% untouched.
    if (estPreNoiseFloor <= -56) {
      const af = [
        `volume=${preGain.toFixed(2)}dB`,
        'highpass=f=80:poles=2',
        'acompressor=threshold=-16dB:ratio=2:attack=10:release=120:makeup=1',
      ].join(',');
      execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', inputPath, '-ac', '1', '-ar', '24000', '-af', af, '-c:a', 'pcm_s16le', tmp1]);
    } else if (noiseRefPath) {
      const win = findNoiseSampleWindow(noiseRefPath);
      if (win) {
        const nSeg = `${outputPath}.nseg.wav`;
        const srcPg = `${outputPath}.spg.wav`;
        const catIn = `${outputPath}.cat.wav`;
        temps.push(nSeg, srcPg, catIn);
        const nGain = Math.max(-20, Math.min(30, estPreNoiseFloor - win.floorDb));
        execFileSync('ffmpeg', [
          '-nostdin', '-v', 'error', '-y',
          '-ss', String(win.startSec), '-t', String(win.durSec), '-i', noiseRefPath,
          '-ac', '1', '-ar', '24000', '-af', `volume=${nGain.toFixed(2)}dB`, '-c:a', 'pcm_s16le', nSeg,
        ]);
        execFileSync('ffmpeg', [
          '-nostdin', '-v', 'error', '-y', '-i', inputPath,
          '-ac', '1', '-ar', '24000', '-af', `volume=${preGain.toFixed(2)}dB`, '-c:a', 'pcm_s16le', srcPg,
        ]);
        execFileSync('ffmpeg', [
          '-nostdin', '-v', 'error', '-y', '-i', nSeg, '-i', srcPg,
          '-filter_complex', '[0:a][1:a]concat=n=2:v=0:a=1[a]', '-map', '[a]', '-c:a', 'pcm_s16le', catIn,
        ]);
        const stopAt = Math.max(0.2, win.durSec - 0.05).toFixed(2);
        const af = [
          `highpass=f=${highpassHz}:poles=2`,
          `asendcmd=c='0.03 afftdn sn start; ${stopAt} afftdn sn stop'`,
          `afftdn=nr=${denoiseStrengthDb}:nf=-26:tn=0:om=o`,
          `atrim=start=${win.durSec.toFixed(2)}`,
          'asetpts=PTS-STARTPTS',
          'acompressor=threshold=-16dB:ratio=2:attack=10:release=120:makeup=1',
        ].join(',');
        execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', catIn, '-af', af, '-c:a', 'pcm_s16le', tmp1]);
        usedNoiseProfile = true;
      }
    }

    if (estPreNoiseFloor > -56 && !usedNoiseProfile) {
      const nf = Math.max(-52, Math.min(-24, estPreNoiseFloor + 2)).toFixed(1);
      const af = [
        `volume=${preGain.toFixed(2)}dB`,
        `highpass=f=${highpassHz}:poles=2`,
        `afftdn=nr=${denoiseStrengthDb}:nf=${nf}:tn=1:om=o`,
        'acompressor=threshold=-16dB:ratio=2:attack=10:release=120:makeup=1',
      ].join(',');
      execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', inputPath, '-ac', '1', '-ar', '24000', '-af', af, '-c:a', 'pcm_s16le', tmp1]);
    }

    // Align to target LUFS BEFORE soft-knee pause expander so gate threshold is exact and never lifted afterward
    const mid = measureAudio(tmp1);
    const alignGain = targetLufs - mid.lufs;
    const tmpExp = `${outputPath}.exp.wav`;
    temps.push(tmpExp);
    const limiterAmp = Math.pow(10, maxTruePeak / 20).toFixed(4);
    const expAf = [
      `volume=${alignGain.toFixed(2)}dB`,
      'compand=attacks=0.010:decays=0.12:points=-90/-90|-54/-82|-36/-68|-29/-30|-23/-23|0/0:soft-knee=3',
      `alimiter=limit=${limiterAmp}:attack=5:release=50:level=0`,
    ].join(',');
    execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', tmp1, '-af', expAf, '-c:a', 'pcm_s16le', tmpExp]);

    let finalSrc = tmpExp;
    if (trimSilence) {
      const tmp2 = `${outputPath}.trim.wav`;
      temps.push(tmp2);
      const trimAf = 'silenceremove=start_periods=1:start_silence=0.06:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-48dB,areverse';
      execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', finalSrc, '-af', trimAf, '-c:a', 'pcm_s16le', tmp2]);
      const st = await stat(tmp2);
      if (st.size > 4800) finalSrc = tmp2;
    }

    // Tiny micro-trim gain (typically <0.5 dB) only if expander shifted integrated LUFS slightly
    const post = measureAudio(finalSrc);
    const microGain = Math.max(-2, Math.min(2, targetLufs - post.lufs));
    const finalAf = `volume=${microGain.toFixed(2)}dB,alimiter=limit=${limiterAmp}:attack=5:release=50:level=0`;
    execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', finalSrc, '-af', finalAf, '-c:a', 'pcm_s16le', outputPath]);

    const after = measureAudio(outputPath);
    const qc = evaluateClip(after);
    const sha256 = createHash('sha256').update(await readFile(outputPath)).digest('hex');
    return { before, after, qc, usedNoiseProfile, preGainDb: round(preGain, 2), finalGainDb: round(alignGain + microGain, 2), sha256 };
  } finally {
    for (const f of temps) await unlink(f).catch(() => {});
  }
}

export async function auditTarget(targetPath, thresholds = DEFAULT_THRESHOLDS) {
  const info = await stat(targetPath);
  const files = info.isDirectory()
    ? (await readdir(targetPath))
        .filter((f) => AUDIO_EXTS.has(extname(f).toLowerCase()) && !f.startsWith('.'))
        .sort()
        .map((f) => join(targetPath, f))
    : [targetPath];
  if (!files.length) throw Error(`No audio files found at ${targetPath}`);

  const results = files.map((file) => {
    const metrics = measureAudio(file);
    const evalRes = evaluateClip(metrics, thresholds);
    return { path: file, ...metrics, ...evalRes };
  });

  const speechLevels = results.map((r) => r.speechMedDb).sort((a, b) => a - b);
  const loudnessSpreadDb =
    results.length >= 2 ? round(pct(speechLevels, 0.9) - pct(speechLevels, 0.1), 2) : 0;
  const spreadPass = loudnessSpreadDb <= thresholds.maxLoudnessSpreadDb;
  const allClipsPass = results.every((r) => r.pass);
  const pass = allClipsPass && spreadPass;

  return {
    pass,
    thresholds,
    clipCount: results.length,
    loudnessSpreadDb,
    spreadPass,
    clips: results,
  };
}

export function renderAuditMarkdown(report, title = '声学体检报告（Audio QC）') {
  const statusBadge = report.pass ? 'PASS（全部达标）' : 'FAIL（存在未达标项，禁止进入合成）';
  const lines = [
    `# ${title}`,
    '',
    `- 总体结论：**${statusBadge}**`,
    `- 检验文件数：${report.clipCount}`,
    `- 句间音量一致性（P90–P10）：**${report.loudnessSpreadDb} dB**（红线 ≤ ${report.thresholds.maxLoudnessSpreadDb} dB，${report.spreadPass ? '通过' : '未通过'}）`,
    `- 单句硬门槛：停顿底噪 P05 ≤ ${report.thresholds.maxNoiseFloorDb} dBFS · 信噪比 SNR ≥ ${report.thresholds.minSnrDb} dB · 响度 [${report.thresholds.minLufs}, ${report.thresholds.maxLufs}] LUFS · 真峰值 ≤ ${report.thresholds.maxTruePeakDb} dBTP`,
    '',
    '| 文件 | 时长 (s) | 响度 (LUFS) | 真峰值 (dBTP) | 语音中位 (dBFS) | 停顿底噪 P05 (dBFS) | 浅停顿 P10 (dBFS) | 信噪比 SNR (dB) | 结论 | 未达标项 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---|---|',
  ];
  for (const c of report.clips) {
    lines.push(
      `| \`${c.file}\` | ${c.durationSec} | ${c.lufs} | ${c.truePeakDb} | ${c.speechMedDb} | ${c.noiseP05Db} | ${c.noiseP10Db} | ${c.snrDb} | ${c.pass ? 'PASS' : 'FAIL'} | ${c.failures.join('；') || '—'} |`
    );
  }
  lines.push('');
  return lines.join('\n');
}

// CLI entrypoint
if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, ...rest] = process.argv.slice(2);
  const getArg = (flag) => {
    const idx = rest.indexOf(flag);
    return idx >= 0 ? rest[idx + 1] : null;
  };
  const hasFlag = (flag) => rest.includes(flag);

  if (cmd === 'audit') {
    const target = rest[0];
    if (!target) throw Error('Usage: node audio-qc.mjs audit <file|dir> [--report audio-qc.md] [--json]');
    const report = await auditTarget(resolve(target));
    const reportPath = getArg('--report');
    if (reportPath) await writeFile(resolve(reportPath), renderAuditMarkdown(report), 'utf8');
    console.log(hasFlag('--json') ? JSON.stringify(report, null, 2) : renderAuditMarkdown(report));
    if (!report.pass) process.exit(2);
  } else if (cmd === 'clean') {
    const [src, dst] = rest;
    if (!src || !dst) {
      throw Error('Usage: node audio-qc.mjs clean <in.wav|dir> <out.wav|dir> [--noise-ref ref.wav] [--trim-silence] [--report audio-qc.md]');
    }
    const noiseRef = getArg('--noise-ref') ? resolve(getArg('--noise-ref')) : null;
    const trimSilence = hasFlag('--trim-silence');
    const srcRes = resolve(src);
    const dstRes = resolve(dst);
    const srcInfo = await stat(srcRes);
    if (srcInfo.isDirectory()) {
      await mkdir(dstRes, { recursive: true });
      const files = (await readdir(srcRes)).filter((f) => AUDIO_EXTS.has(extname(f).toLowerCase()) && !f.startsWith('.')).sort();
      const summary = [];
      for (const f of files) {
        const outFile = join(dstRes, basename(f, extname(f)) + '.wav');
        const res = await cleanAudio(join(srcRes, f), outFile, { noiseRefPath: noiseRef, trimSilence });
        summary.push({ file: basename(outFile), ...res });
      }
      const report = await auditTarget(dstRes);
      const reportPath = getArg('--report');
      if (reportPath) await writeFile(resolve(reportPath), renderAuditMarkdown(report), 'utf8');
      console.log(JSON.stringify({ processed: summary.length, pass: report.pass, loudnessSpreadDb: report.loudnessSpreadDb, clips: report.clips }, null, 2));
      if (!report.pass) process.exit(2);
    } else {
      await mkdir(resolve(dstRes, '..'), { recursive: true });
      const res = await cleanAudio(srcRes, dstRes, { noiseRefPath: noiseRef, trimSilence });
      const report = await auditTarget(dstRes);
      const reportPath = getArg('--report');
      if (reportPath) await writeFile(resolve(reportPath), renderAuditMarkdown(report), 'utf8');
      console.log(JSON.stringify(res, null, 2));
      if (!res.qc.pass) process.exit(2);
    }
  } else {
    throw Error('Usage: node audio-qc.mjs <audit|clean> ...');
  }
}
