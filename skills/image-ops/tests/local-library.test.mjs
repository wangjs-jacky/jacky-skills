import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeStandardTags } from '../scripts/local-library.mjs';

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(SKILL_ROOT, 'scripts', 'local-library.mjs');

const ONE_BY_ONE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

function runCli(args, options = {}) {
  const stdout = execFileSync(process.execPath, [CLI, ...args], {
    env: { ...process.env, ...options.env },
    input: options.input ? JSON.stringify(options.input) : undefined,
    encoding: 'utf8',
  });
  return JSON.parse(stdout);
}

test('normalizeStandardTags merges duplicate role aliases and drops engineering noise', () => {
  const clean = normalizeStandardTags([
    'character:jacky',
    'Jackie',
    'jackie',
    'character:jackie',
    'style:cartoon',
    'use:video',
    'niji8',
    'bblabu',
    'video-to-cards',
    '待核对',
    'GFT-n8qezo8t',
    'project:jackie-style-alignment',
    'shot-01',
    'V3',
    '原话卡片',
    '亲子',
    '圣诞树',
    '第四个多余主题词',
  ]);
  assert.deepEqual(clean, ['role:jacky', 'style:cartoon', 'use:video', '原话卡片', '亲子', '圣诞树']);
});

test('style-search reads references/styles and exposes archiveAssets flags', () => {
  const all = runCli(['style-search']);
  assert.ok(all.length >= 6);
  const subtitleStyle = all.find((s) => s.id === 'video-subtitle-cards');
  assert.ok(subtitleStyle);
  assert.equal(subtitleStyle.archiveAssets, false);

  const posterStyles = runCli(['style-search', '--use', 'poster']);
  assert.ok(posterStyles.some((s) => s.id === 'googly-toy-poster'));
});

test('archive, asset-get, asset-search, preset-save, and archive_assets:false guard work end-to-end', async () => {
  const home = await mkdtemp(join(tmpdir(), 'image-ops-test-'));
  const imgFile = join(home, 'sample.png');
  await writeFile(imgFile, ONE_BY_ONE_PNG);

  try {
    const env = { IMAGE_OPS_HOME: home };

    // 1. Archive with messy tags -> normalized cleanly.
    const archived = runCli(['archive', imgFile], {
      env,
      input: {
        styleRef: 'xiaohei@1.0.0',
        title: '小黑测试图',
        prompt: 'White background xiaohei',
        tags: ['Jackie', 'style:xiaohei', 'use:article', 'niji8', 'GFT-1234abcd', '待核对'],
      },
    });
    assert.ok(archived.assetId.startsWith('img-'));
    assert.deepEqual(archived.tags, ['role:jacky', 'style:xiaohei', 'use:article']);

    // 2. asset-get & asset-search find it.
    const got = runCli(['asset-get', archived.assetId], { env });
    assert.equal(got.id, archived.assetId);

    const hits = runCli(['asset-search', '--role', 'jacky', '--use', 'article'], { env });
    assert.equal(hits.length, 1);
    assert.equal(hits[0].id, archived.assetId);

    // 3. Trashed items in studio/curation.json are excluded by default from asset-search.
    await mkdir(join(home, 'studio'), { recursive: true });
    await writeFile(join(home, 'studio', 'curation.json'), JSON.stringify({
      version: 1,
      trashed: [archived.assetId],
    }));
    const afterTrash = runCli(['asset-search', '--role', 'jacky'], { env });
    assert.equal(afterTrash.length, 0);

    // 4. video-subtitle-cards rejects default archive (archive_assets: false).
    assert.throws(() => {
      runCli(['archive', imgFile], {
        env,
        input: { styleRef: 'video-subtitle-cards@1.0.0', prompt: 'Subtitle card' },
      });
    }, /archive_assets: false/);

    // 5. record-run works without archiving image.
    const rec = runCli(['record-run'], {
      env,
      input: { styleRef: 'video-subtitle-cards@1.0.0', status: 'recorded', note: 'ephemeral card' },
    });
    assert.equal(rec.status, 'recorded');

    // 6. preset-save & preset-get round-trip.
    runCli(['preset-save'], {
      env,
      input: { id: 'demo-char', version: '1.0.0', name: 'Demo', effectRef: 'xiaohei@1.0.0', tags: ['jackie'] },
    });
    const preset = runCli(['preset-get', 'demo-char@1.0.0'], { env });
    assert.deepEqual(preset.tags, ['role:jacky']);
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});
