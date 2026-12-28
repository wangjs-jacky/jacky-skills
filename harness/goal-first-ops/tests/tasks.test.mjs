import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveTaskIds } from '../scripts/task-id.mjs';

const cli = fileURLToPath(new URL('../scripts/tasks.mjs', import.meta.url));

function makeFeature(context) {
  const library = mkdtempSync(join(tmpdir(), 'goal-task-crud-'));
  context.after(() => rmSync(library, { recursive: true, force: true }));
  const project = join(library, 'projects', 'example');
  const feature = join(project, 'features', 'feature');
  const input = join(library, 'input.json');
  mkdirSync(feature, { recursive: true });
  writeFileSync(join(feature, 'index.md'), '# 目标\n');
  writeFileSync(join(feature, 'problem.md'), '# 已确认目标\n');
  const call = (command, ...args) => spawnSync(process.execPath, [cli, command, feature, ...args], { encoding: 'utf8' });
  const success = (...args) => {
    const result = call(...args);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  return { library, project, feature, input, call, success };
}

test('任务增删改查保持新 7 槽位 L1 骨架、Prompt、GFT ID 和 Paws 扫描目录一致', async context => {
  const { library, project, feature, input, call, success } = makeFeature(context);
  const name = '01-首屏设计';
  const task = join(feature, 'tasks', name);
  const archive = join(feature, 'archive', name);

  writeFileSync(input, JSON.stringify({ summary: '验证首屏', prompt: '# 01 · 首屏设计\n\n完成原型。\n' }));
  const { id } = success('create', name, input);
  assert.match(id, /^GFT-[a-z0-9]{8}$/);

  // create 生成新标准 2 必填槽位骨架，且校验 0 硬错误 0 软警告。
  const full = success('get', id);
  assert.equal(full.status, 'pending');
  assert.match(full.index, /^---\ntask_id: GFT-[a-z0-9]{8}\nstatus: pending\n---/);
  assert.match(full.index, /## 目标与范围\n\n目标摘要：验证首屏/);
  assert.match(full.index, /## 渐进阅读路由\n\n\| 想了解什么 \| 阅读入口 \|\n\| --- \| --- \|\n\| .* \| \[PROMPT\.md\]\(PROMPT\.md\) \|/);
  assert.equal(full.prompt, '# 01 · 首屏设计\n\n完成原型。\n');

  const checkReport = success('check', id);
  assert.equal(checkReport.valid, true);
  assert.equal(checkReport.summary.hardErrors, 0);
  assert.equal(checkReport.summary.softWarnings, 0);

  // get --index-only 只读 L1，不返回 prompt 字段，不改变默认 get 结构。
  const indexOnly = success('get', id, '--index-only');
  assert.equal(indexOnly.indexOnly, true);
  assert.equal(indexOnly.index, full.index);
  assert.equal('prompt' in indexOnly, false);

  // 删除 PROMPT.md 后，get --index-only 仍只读 L1 不依赖 PROMPT.md，而默认 get 返回 prompt: null。
  const promptBackup = readFileSync(join(task, 'PROMPT.md'), 'utf8');
  rmSync(join(task, 'PROMPT.md'));
  assert.equal(success('get', id, '--index-only').indexOnly, true);
  assert.equal(success('get', id).prompt, null);
  writeFileSync(join(task, 'PROMPT.md'), promptBackup);

  assert.equal(call('create', name, input).status, 1);
  const projectIndex = join(project, 'index.md');
  writeFileSync(projectIndex, '[旧验收](features/feature/tasks/' + name + '/report.md#结果)\n');
  writeFileSync(join(task, 'report.md'), '# 结果\n');
  writeFileSync(input, JSON.stringify({ status: 'review', summary: '验证实际首屏' }));
  success('update', id, input);
  assert.match(success('get', id).index, /## 目标与范围\n\n目标摘要：验证实际首屏/);

  assert.equal(success('delete', id).archived, true);
  assert.equal(existsSync(task), false);
  assert.equal(existsSync(join(archive, 'report.md')), true);
  assert.equal(existsSync(join(archive, 'PROMPT.md')), true);
  assert.equal(success('list').filter(item => !item.archived).length, 0);
  assert.match(readFileSync(join(feature, 'index.md'), 'utf8'), /\(archive\/01-首屏设计\/index.md\)/);
  assert.match(readFileSync(projectIndex, 'utf8'), /\/archive\/01-首屏设计\/report.md#结果/);
  const resolved = await resolveTaskIds([id], { root: library });
  assert.equal(resolved.tasks[0].directory, realpathSync(archive));
  assert.equal(call('delete', id).status, 1);

  writeFileSync(input, JSON.stringify({ summary: '验证下一编号', prompt: '# 02 · 内页设计\n\n完成原型。\n' }));
  assert.equal(success('create', '02-内页设计', input).status, 'pending');
  assert.equal(success('list').filter(item => !item.archived).length, 1);
});

test('update 兼容旧版 index，并在检测到多份目标摘要锚点时报错拒绝盲写', context => {
  const { feature, input, call, success } = makeFeature(context);

  // 1. 旧格式（无 ## 目标与范围、也无目标摘要行）仍可向后兼容插入在一级标题下。
  const legacyDir = join(feature, 'tasks', '01-旧任务');
  mkdirSync(legacyDir, { recursive: true });
  writeFileSync(join(legacyDir, 'index.md'), [
    '---',
    'status: pending',
    'task_id: GFT-legacy01',
    '---',
    '',
    '# 01 · 旧任务',
    '',
    '- [旧说明](PROMPT.md)',
    '',
  ].join('\n'));
  writeFileSync(input, JSON.stringify({ summary: '补回旧任务摘要' }));
  success('update', 'GFT-legacy01', input);
  const legacyUpdated = readFileSync(join(legacyDir, 'index.md'), 'utf8');
  assert.match(legacyUpdated, /# 01 · 旧任务\n\n目标摘要：补回旧任务摘要/);

  // 2. 新格式缺少目标摘要行但已有 ## 目标与范围，插入到 ## 目标与范围下。
  const missingAnchorDir = join(feature, 'tasks', '02-补锚点');
  mkdirSync(missingAnchorDir, { recursive: true });
  writeFileSync(join(missingAnchorDir, 'index.md'), [
    '---',
    'task_id: GFT-anchor02',
    'status: pending',
    '---',
    '',
    '# 02 · 补锚点',
    '',
    '## 目标与范围',
    '',
    '仅作范围说明。',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    '| 说明 | [PROMPT.md](PROMPT.md) |',
    '',
  ].join('\n'));
  writeFileSync(input, JSON.stringify({ summary: '标准槽位补入摘要' }));
  success('update', 'GFT-anchor02', input);
  assert.match(readFileSync(join(missingAnchorDir, 'index.md'), 'utf8'), /## 目标与范围\n\n目标摘要：标准槽位补入摘要/);

  // 3. 存在多份目标摘要行时必须报错，且原文件保持字节不变。
  const dupDir = join(feature, 'tasks', '03-重复摘要');
  mkdirSync(dupDir, { recursive: true });
  const dupContent = [
    '---',
    'task_id: GFT-duplic03',
    'status: running',
    '---',
    '',
    '# 03 · 重复摘要',
    '',
    '## 目标与范围',
    '',
    '目标摘要：第一条',
    '目标摘要：第二条',
    '',
  ].join('\n');
  writeFileSync(join(dupDir, 'index.md'), dupContent);
  writeFileSync(input, JSON.stringify({ summary: '尝试覆盖' }));
  const failed = call('update', 'GFT-duplic03', input);
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /目标摘要：/);
  assert.equal(readFileSync(join(dupDir, 'index.md'), 'utf8'), dupContent);
});

test('tasks.mjs 兼容 BOM/CRLF/带注释引号 YAML/行内注释，且 check 拒绝非 feature 路径', context => {
  const { library, feature, input, call, success } = makeFeature(context);

  const crlfDir = join(feature, 'tasks', '01-兼容编码');
  mkdirSync(crlfDir, { recursive: true });
  const original = [
    '\uFEFF---  ',
    '"task_id": "GFT-crlf0001" # 注释',
    "status: 'pending' # 初始",
    '---  ',
    '',
    '# 01 · 兼容编码',
    '',
    '## 目标与范围',
    '',
    '<!-- 说明注释 -->目标摘要：旧摘要',
    '说明文字 <!--',
    '目标摘要：注释内的草稿不应计为重复',
    '-->',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    '| 契约 | [PROMPT.md](PROMPT.md) |',
    '',
  ].join('\r\n');
  writeFileSync(join(crlfDir, 'index.md'), original);
  writeFileSync(join(crlfDir, 'PROMPT.md'), '# 01 · 兼容编码\r\n');

  const listed = success('list');
  assert.equal(listed[0].id, 'GFT-crlf0001');
  assert.equal(listed[0].status, 'pending');

  writeFileSync(input, JSON.stringify({ status: 'running', summary: '更新后的摘要' }));
  success('update', 'GFT-crlf0001', input);
  const updated = readFileSync(join(crlfDir, 'index.md'), 'utf8');
  assert.ok(updated.startsWith('\uFEFF---  \r\n'), '应保留 UTF-8 BOM 与 CRLF');
  assert.match(updated, /status: running\r\n/);
  assert.match(updated, /目标摘要：更新后的摘要\r\n/);
  // 只有 1 处真实锚点被更新，注释中的草稿未触发误报。
  assert.equal((updated.match(/^目标摘要：/gm) || []).length, 2); // 1 处真实 + 1 处仍在 HTML 注释块内

  // tasks.mjs check 传入 task 目录或非 feature 目录必须报错（不得静默返回 valid: true）。
  const wrongTaskTarget = spawnSync(process.execPath, [cli, 'check', crlfDir], { encoding: 'utf8' });
  assert.equal(wrongTaskTarget.status, 1);
  assert.match(wrongTaskTarget.stderr, /feature/i);

  const wrongLibTarget = spawnSync(process.execPath, [cli, 'check', library], { encoding: 'utf8' });
  assert.equal(wrongLibTarget.status, 1);
});

test('任何 update 都先拒绝冲突，混合换行的 Paws 块和示例逐字保留', context => {
  const { feature, input, call, success } = makeFeature(context);
  const name = '01-核对结果';
  const dir = join(feature, 'tasks', name);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'index.md');
  const prompt = join(dir, 'PROMPT.md');
  const original = [
    '---', 'task_id: GFT-guard001', 'status: running', '---', '# 01 · 核对结果',
    '## 目标与范围', '目标摘要：旧目标', '~~~', '目标摘要：仅示例', '~~~',
    '<!-- paws:delivery:start -->\n目标摘要：机器块内的文字\n<!-- paws:delivery:end -->',
    '<!-- paws:review:start -->', '```json', '{}', '```', '<!-- paws:review:end -->', '',
  ].join('\r\n');
  writeFileSync(prompt, '# 01 · 核对结果\n');
  writeFileSync(file, original);
  writeFileSync(input, JSON.stringify({ summary: '新目标' }));
  success('update', name, input);
  assert.equal(readFileSync(file, 'utf8'), original.replace('旧目标', '新目标'));
  const conflict = original + '目标摘要：另一个目标\n';
  writeFileSync(file, conflict);
  for (const change of [{ status: 'review' }, { prompt: '# 01 · 核对结果\n改写' }]) {
    writeFileSync(input, JSON.stringify(change));
    const result = call('update', name, input);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /目标摘要：/);
    assert.equal(readFileSync(file, 'utf8'), conflict);
    assert.equal(readFileSync(prompt, 'utf8'), '# 01 · 核对结果\n');
  }
  const broken = original.replace('<!-- paws:delivery:end -->', '');
  writeFileSync(file, broken);
  assert.match(call('update', name, input).stderr, /paws:delivery/);
  assert.equal(readFileSync(file, 'utf8'), broken);
});

test('按目录名 get --index-only 不打开 Prompt 和相邻任务，独立旧库无需 problem.md', context => {
  const { feature, success, call } = makeFeature(context);
  const name = '01-旧任务';
  const dir = join(feature, 'tasks', name);
  mkdirSync(join(dir, 'PROMPT.md'), { recursive: true });
  const index = '# 旧版入口\n';
  writeFileSync(join(dir, 'index.md'), index);
  assert.equal(call('get', name).status, 1, '读取目录内容应失败，证明 Prompt 不可读');
  mkdirSync(join(feature, 'tasks', '02-其他任务', 'index.md'), { recursive: true });
  rmSync(join(feature, 'problem.md'));
  const result = success('get', name, '--index-only');
  assert.equal(result.index, index);
  assert.equal(result.indexOnly, true);
  assert.ok(!('prompt' in result));
});
