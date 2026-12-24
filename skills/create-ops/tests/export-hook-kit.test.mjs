import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const exporter = fileURLToPath(new URL('../scripts/export-hook-kit.mjs', import.meta.url));
test('exported kit installs with no original Skill, j-skills or dependencies and checksums cover its code', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-kit-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const output = path.join(tmp, 'kit');
  const built = spawnSync(process.execPath, [exporter, '--output', output], { encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr);
  const manifest = JSON.parse(fs.readFileSync(path.join(output, 'manifest.json')));
  for (const item of manifest.files) assert.equal(createHash('sha256').update(fs.readFileSync(path.join(output, item.path))).digest('hex'), item.sha256);
  assert.ok(manifest.files.some(item => item.path === 'assets/ops-hook.mjs'));
  assert.ok(manifest.files.some(item => item.path === 'scripts/install-hooks.mjs'));
  const env = { ...process.env, HOME: path.join(tmp, 'clean-home'), CODEX_HOME: path.join(tmp, 'codex') };
  const installed = spawnSync(process.execPath, [path.join(output, 'scripts/install-hooks.mjs'), '--host', 'codex', '--apply'], { env, encoding: 'utf8' });
  assert.equal(installed.status, 0, installed.stderr);
  assert.equal(JSON.parse(installed.stdout).hostLoaded, false);
  assert.ok(fs.existsSync(path.join(env.HOME, '.ops-runtime/ops-hook.mjs')));
});

test('export never overwrites an existing destination', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-kit-existing-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  fs.writeFileSync(path.join(tmp, 'keep'), 'user content');
  const result = spawnSync(process.execPath, [exporter, '--output', tmp], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.deepEqual(fs.readdirSync(tmp), ['keep']);
});
