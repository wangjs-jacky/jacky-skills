import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import {ensureLocal} from '../scripts/ensure-local.mjs';

test('历史兼容校验跳过就近local，不读取日志正文', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-local-layout-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  fs.mkdirSync(path.join(root, 'scripts'));
  fs.mkdirSync(path.join(root, 'assets'));
  for (const name of ['validate-library.mjs', 'library-snapshot.mjs'])
    fs.copyFileSync(fileURLToPath(new URL('../scripts/' + name, import.meta.url)), path.join(root, 'scripts', name));
  fs.writeFileSync(path.join(root, 'assets/catalogue.json'), JSON.stringify({scenes: [], effects: []}));
  const scope = 'references/scenes/navigation/operations';
  ensureLocal(scope, root);
  fs.writeFileSync(path.join(root, scope, 'local/record.md'), '[任意正文](nonexistent.md)');
  const result = spawnSync(process.execPath, [path.join(root, 'scripts/validate-library.mjs')], {encoding: 'utf8'});
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(JSON.parse(result.stdout).pass, true);
});
