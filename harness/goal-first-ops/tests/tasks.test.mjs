import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveTaskIds } from '../scripts/task-id.mjs';

const cli = fileURLToPath(new URL('../scripts/tasks.mjs', import.meta.url));

test('任务增删改查保持导航、Prompt、GFT ID 和 Paws 扫描目录一致', async context => {
  const library = mkdtempSync(join(tmpdir(), 'goal-task-crud-'));
  context.after(() => rmSync(library, { recursive: true, force: true }));
  const project = join(library, 'projects', 'example');
  const feature = join(project, 'features', 'feature');
  const input = join(library, 'input.json');
  const name = '01-首屏设计';
  const task = join(feature, 'tasks', name);
  const archive = join(feature, 'archive', name);
  mkdirSync(feature, { recursive: true });
  writeFileSync(join(feature, 'index.md'), '# 目标\n');
  writeFileSync(join(feature, 'problem.md'), '# 已确认目标\n');
  const call = (command, ...args) => spawnSync(process.execPath, [cli, command, feature, ...args], { encoding: 'utf8' });
  const success = (...args) => {
    const result = call(...args);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };

  writeFileSync(input, JSON.stringify({ summary: '验证首屏', prompt: '# 01 · 首屏设计\n\n完成原型。\n' }));
  const { id } = success('create', name, input);
  assert.match(id, /^GFT-[a-z0-9]{8}$/);
  assert.equal(success('get', id).status, 'pending');
  assert.equal(call('create', name, input).status, 1);
  const projectIndex = join(project, 'index.md');
  writeFileSync(projectIndex, '[旧验收](features/feature/tasks/' + name + '/report.md#结果)\n');
  writeFileSync(join(task, 'report.md'), '# 结果\n');
  writeFileSync(input, JSON.stringify({ status: 'review', summary: '验证实际首屏' }));
  success('update', id, input);
  assert.match(success('get', id).index, /目标摘要：验证实际首屏/);

  assert.equal(success('delete', id).archived, true);
  assert.equal(existsSync(task), false);
  assert.equal(existsSync(join(archive, 'report.md')), true);
  assert.equal(existsSync(join(archive, 'PROMPT.md')), true);
  assert.equal(success('list').filter(task => !task.archived).length, 0);
  assert.match(readFileSync(join(feature, 'index.md'), 'utf8'), /\(archive\/01-首屏设计\/index.md\)/);
  assert.match(readFileSync(projectIndex, 'utf8'), /\/archive\/01-首屏设计\/report.md#结果/);
  const resolved = await resolveTaskIds([id], { root: library });
  assert.equal(resolved.tasks[0].directory, realpathSync(archive));
  assert.equal(call('delete', id).status, 1);

  writeFileSync(input, JSON.stringify({ summary: '验证下一编号', prompt: '# 02 · 内页设计\n\n完成原型。\n' }));
  assert.equal(success('create', '02-内页设计', input).status, 'pending');
  assert.equal(success('list').filter(task => !task.archived).length, 1);
});
