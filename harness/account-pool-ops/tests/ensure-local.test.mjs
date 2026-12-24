import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureLocal } from '../scripts/ensure-local.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-structure-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test('补齐就近index、local和忽略规则，保留既有忽略项', t => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, '.gitignore'), 'existing/\n');
  ensureLocal('references/operations', root);
  assert.ok(fs.statSync(path.join(root, 'references/operations/index.md')).isFile());
  assert.ok(fs.statSync(path.join(root, 'references/operations/local')).isDirectory());
  assert.equal(fs.readFileSync(path.join(root, '.gitignore'), 'utf8'), 'existing/\n**/local/\n');
});

test('重复执行不改已有index或任意日志正文，也不重复追加ignore', t => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, 'operations/local'), { recursive: true });
  fs.writeFileSync(path.join(root, 'operations/index.md'), '任意已有索引');
  const bytes = Buffer.from([0, 1, 2, 255]);
  fs.writeFileSync(path.join(root, 'operations/local/anything.bin'), bytes);
  fs.writeFileSync(path.join(root, '.gitignore'), 'local/\n');
  ensureLocal('operations', root);
  ensureLocal('operations', root);
  assert.equal(fs.readFileSync(path.join(root, 'operations/index.md'), 'utf8'), '任意已有索引');
  assert.deepEqual(fs.readFileSync(path.join(root, 'operations/local/anything.bin')), bytes);
  assert.equal(fs.readFileSync(path.join(root, '.gitignore'), 'utf8'), 'local/\n');
});

test('通过安装符号链接从其他cwd调用CLI也能准备正确目录', t => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, 'source/scripts'), { recursive: true });
  fs.copyFileSync(fileURLToPath(new URL('../scripts/ensure-local.mjs', import.meta.url)), path.join(root, 'source/scripts/ensure-local.mjs'));
  fs.symlinkSync('source', path.join(root, 'installed'));
  const result = spawnSync(process.execPath, [path.join(root, 'installed/scripts/ensure-local.mjs'), 'references/operations'], { cwd: os.tmpdir(), encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).index, 'references/operations/index.md');
  assert.ok(fs.existsSync(path.join(root, 'source/references/operations/index.md')));
});

test('operations/index.md不会被既有注册表检查误识别为operation', t => {
  const root = fixture(t);
  const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  for (const file of ['SKILL.md', '.gitignore']) fs.copyFileSync(path.join(source, file), path.join(root, file));
  fs.cpSync(path.join(source, 'references'), path.join(root, 'references'), {
    recursive: true, filter: file => !path.relative(source, file).split(path.sep).includes('local'),
  });
  fs.mkdirSync(path.join(root, 'scripts'));
  fs.copyFileSync(path.join(source, 'scripts/account_pool.py'), path.join(root, 'scripts/account_pool.py'));
  fs.copyFileSync(path.join(source, 'scripts/validate_registry.py'), path.join(root, 'scripts/validate_registry.py'));
  const validate = () => {
    const result = spawnSync('python3', [path.join(root, 'scripts/validate_registry.py')], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return JSON.parse(result.stdout);
  };
  const before = validate();
  ensureLocal('references/platforms/minimax/operations', root);
  const after = validate();
  assert.equal(after.operations, before.operations);
  assert.equal(after.valid, true);
});

test('在已有取反规则之后补忽略规则，重复执行保持不变', t => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, '.gitignore'), 'local/\n!local/\n');
  ensureLocal('operations', root);
  ensureLocal('operations', root);
  assert.equal(fs.readFileSync(path.join(root, '.gitignore'), 'utf8'), 'local/\n!local/\n**/local/\n');
});
