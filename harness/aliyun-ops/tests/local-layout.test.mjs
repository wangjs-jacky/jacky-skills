import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import {ensureLocal} from '../scripts/ensure-local.mjs';

const source = fileURLToPath(new URL('..', import.meta.url));

test('就近索引不增加operation数量，local正文不进入公共知识检查', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-local-layout-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const publicOnly = file => !path.relative(source, file).split(path.sep)
    .some(name => name === 'local' || name.includes('.local.'));
  for (const relative of ['SKILL.md', '.gitignore', 'agents', 'references', 'scripts'])
    fs.cpSync(path.join(source, relative), path.join(root, relative), {recursive: true, filter: publicOnly});
  const validate = () => {
    const result = spawnSync(process.execPath, [path.join(root, 'scripts/validate-knowledge.mjs')], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return result.stdout.match(/(\d+) 个操作/)[1];
  };
  const count = validate();
  const capability = fs.readdirSync(path.join(root, 'references/capabilities'), {withFileTypes: true})
    .find(entry => entry.isDirectory()).name;
  const scope = path.join('references/capabilities', capability, 'operations');
  ensureLocal(scope, root);
  fs.writeFileSync(path.join(root, scope, 'local/record.md'), '[任意正文](nonexistent.md)');
  assert.equal(validate(), count);
});
