import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { migrate, splitRecords } from '../scripts/migrate-legacy-experience.mjs';

function fixture(t, text) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'legacy-memory-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const source = 'skills/demo/experience.local.md';
  fs.mkdirSync(path.join(root, 'skills/demo/local'), { recursive: true });
  fs.writeFileSync(path.join(root, source), text);
  return { root, source };
}

test('byte ranges round-trip Chinese CRLF, code fences and trailing text', () => {
  const input = Buffer.from('# 原文\r\n\r\n- 第一条\r\n```md\r\n## 代码标题\r\n- 字面列表\r\n```\r\n## 第二条\r\n尾行');
  const units = splitRecords(input);
  assert.equal(units.length, 3);
  assert.match(units[1].body.toString(), /## 代码标题\r\n- 字面列表/);
  assert.ok(Buffer.concat(units.map(x => x.body)).equals(input));
});

test('section evidence stays with its lesson; flat index bullets stay independent', () => {
  const section = splitRecords(Buffer.from('# Index\n\n## Lesson\n- action\n- evidence\n## Next\ntext\n'));
  assert.equal(section.length, 3);
  assert.match(section[1].body.toString(), /- action\n- evidence/);
  assert.equal(splitRecords(Buffer.from('# Index\n- first\n- second\n')).length, 3);
});

test('an oversized flat index section is subdivided at full item boundaries', () => {
  const input = Buffer.from('# Index\n## Archived items\n' + '- '.concat('长'.repeat(2000), '\n').repeat(6));
  const units = splitRecords(input);
  assert.ok(units.length > 3);
  assert.ok(Buffer.concat(units.map(x => x.body)).equals(input));
  assert.ok(units.every(x => x.body.length < 24000));
});

test('dry run leaves source, existing index and unrelated records untouched', t => {
  const f = fixture(t, '# 原文\n- 经验\n');
  const index = path.join(f.root, 'skills/demo/local/index.md');
  fs.writeFileSync(index, '# 已有入口\n');
  const result = migrate(f);
  assert.ok(fs.existsSync(path.join(f.root, f.source)));
  assert.ok(!fs.existsSync(path.join(f.root, result.archive)));
  assert.equal(fs.readFileSync(index, 'utf8'), '# 已有入口\n');
});

test('apply preserves full archive, merges index, rebases links and retires source', t => {
  const text = '# 原文\n\n## Paws 行为\n[操作](references/check.md#done)\n';
  const f = fixture(t, text);
  const index = path.join(f.root, 'skills/demo/local/index.md');
  fs.writeFileSync(index, '# 已有入口\n');
  const result = migrate({ ...f, apply: true });
  assert.equal(fs.readFileSync(path.join(f.root, result.archive), 'utf8'), text);
  assert.ok(!fs.existsSync(path.join(f.root, f.source)));
  assert.ok(fs.readFileSync(index, 'utf8').startsWith('# 已有入口\n'));
  const dir = path.join(f.root, 'skills/demo/local/records/experience-migration-20261204');
  const records = fs.readdirSync(dir).map(x => fs.readFileSync(path.join(dir, x), 'utf8')).join('\n');
  assert.match(records, /\.\.\/\.\.\/\.\.\/references\/check.md#done/);
  assert.match(records, /status: observed/);
});

test('conflicting archive aborts before deleting source or replacing index', t => {
  const f = fixture(t, '# 原文\n- 一条\n');
  const result = migrate(f);
  const archive = path.join(f.root, result.archive);
  fs.mkdirSync(path.dirname(archive), { recursive: true });
  fs.writeFileSync(archive, 'another source');
  assert.throws(() => migrate({ ...f, apply: true }), /Refusing to overwrite/);
  assert.ok(fs.existsSync(path.join(f.root, f.source)));
});

test('aliases and escaped source paths are rejected', t => {
  const f = fixture(t, '# source');
  const alias = path.join(f.root, 'alias/experience.local.md');
  fs.mkdirSync(path.dirname(alias));
  fs.symlinkSync(path.join(f.root, f.source), alias);
  assert.throws(() => migrate({ ...f, source: 'alias/experience.local.md' }), /authoritative/);
  assert.throws(() => migrate({ ...f, source: '../experience.local.md' }), /inside root/);
});

test('output symlink parents are rejected before writing outside root or retiring source', t => {
  const f = fixture(t, '# Original\n- lesson\n');
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-outside-'));
  t.after(() => fs.rmSync(outside, { recursive: true, force: true }));
  fs.symlinkSync(outside, path.join(f.root, 'skills/demo/local/records'));
  assert.throws(() => migrate({ ...f, apply: true }), /symbolic path/);
  assert.deepEqual(fs.readdirSync(outside), []);
  assert.ok(fs.existsSync(path.join(f.root, f.source)));
});

test('links with spaces and cross-source old filenames keep their intended target', t => {
  const f = fixture(t, '# Lesson\n[Report](<references/My Report.md> "report")\n[Other](../other/experience.local.md)\n[Self](experience.local.md)\n');
  const result = migrate({ ...f, apply: true });
  const dir = path.join(f.root, 'skills/demo/local/records/experience-migration-20261204');
  const body = fs.readdirSync(dir).map(x => fs.readFileSync(path.join(dir, x), 'utf8')).join('\n');
  assert.match(body, /\(<\.\.\/\.\.\/\.\.\/references\/My Report.md> "report"\)/);
  assert.match(body, /\(\.\.\/\.\.\/\.\.\/\.\.\/other\/experience.local.md\)/);
  assert.ok(body.includes(path.relative(dir, path.join(f.root, result.archive)).split(path.sep).join('/')));
});

test('SSH host retrieval remains in environment even when a host serves Paws', t => {
  const f = fixture(t, '# SSH\n## 主机清单\nPaws host\n## 连接排查\nPaws debugging\n');
  const source = 'plugins/dev-tools/ssh-connect/experience.local.md';
  fs.mkdirSync(path.dirname(path.join(f.root, source)), { recursive: true });
  fs.renameSync(path.join(f.root, f.source), path.join(f.root, source));
  const result = migrate({ root: f.root, source, apply: true });
  assert.equal(result.maps, 1);
  const index = fs.readFileSync(path.join(f.root, result.index), 'utf8');
  assert.match(index, /environment/);
  assert.doesNotMatch(index, /-paws/);
});
