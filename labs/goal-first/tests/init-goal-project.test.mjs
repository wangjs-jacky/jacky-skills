import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const skillDirectory = fileURLToPath(new URL('..', import.meta.url));
const localLinks = markdown => [...markdown.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map(match => match[1]);

test('移除 Skill 源并移动工作区后，可从本地模板创建中文任务并沿导航读取任务约定和产物', async t => {
  const temporary = await mkdtemp(join(tmpdir(), 'goal-first-portable-'));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const source = join(temporary, 'skill-source');
  await mkdir(join(source, 'scripts'), { recursive: true });
  await cp(join(skillDirectory, 'scripts/init-goal-project.mjs'), join(source, 'scripts/init-goal-project.mjs'));
  await cp(join(skillDirectory, 'assets'), join(source, 'assets'), { recursive: true });
  const original = join(temporary, 'original-workspace');
  await run(process.execPath, [join(source, 'scripts/init-goal-project.mjs'), original]);
  assert.deepEqual((await readdir(original)).sort(), ['AGENTS.md', 'PROMPT.md', 'problem.md', 'tasks', 'templates']);
  assert.deepEqual((await readdir(join(original, 'templates'))).sort(), ['task-index.template.md', 'task-prompt.template.md']);
  assert.deepEqual(await readdir(join(original, 'tasks')), []);
  await rm(source, { recursive: true });
  const workspace = join(temporary, 'moved-workspace');
  await rename(original, workspace);

  const agents = await readFile(join(workspace, 'AGENTS.md'), 'utf8');
  const templates = localLinks(agents).filter(path => path.startsWith('templates/'));
  assert.equal(templates.length, 2, '工作区规则必须能找到两份本地任务模板');
  const taskName = '01-比较方案';
  const taskDirectory = join(workspace, 'tasks', taskName);
  await mkdir(taskDirectory);
  const outputs = new Map([
    ['task-index.template.md', 'index.md'],
    ['task-prompt.template.md', 'PROMPT.md'],
  ]);
  for (const template of templates) {
    const output = outputs.get(basename(template));
    assert.ok(output, `未识别的任务模板：${template}`);
    await cp(resolve(workspace, template), join(taskDirectory, output));
  }

  const indexPath = join(taskDirectory, 'index.md');
  const templateIndex = await readFile(indexPath, 'utf8');
  assert.match(templateIndex, /^---\ntask_id: null\nstatus: pending\n---/);
  assert.match(templateIndex, /## 目标与范围\n\n目标摘要：/);
  assert.match(templateIndex, /## 渐进阅读路由\n\n\| 想了解什么 \| 阅读入口 \|\n\| --- \| --- \|/);
  assert.doesNotMatch(templateIndex, /^kind:/m, '模板不强制引入 kind 字段');
  // A standalone workspace can assign identity without the removed Skill source.
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const taskId = 'GFT-' + Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join('');
  const index = templateIndex
    .replace('task_id: null', `task_id: ${taskId}`)
    .replace('# NN · 中文任务名', '# 01 · 比较方案')
    .replace(/目标摘要：.+/, '目标摘要：对比甲乙两方案并给出推荐结论。');
  await writeFile(indexPath, index);
  assert.equal(index.match(/^task_id: (.+)$/m)[1], taskId);
  const promptLink = localLinks(index).find(link => link === 'PROMPT.md');
  assert.ok(promptLink, '任务导航必须指向完整任务说明，而不是在 index 另存一份契约');
  const executionDirectory = join(temporary, '代码目录');
  await mkdir(executionDirectory);
  await writeFile(join(executionDirectory, '输入.txt'), '甲方案与乙方案使用同一组数据。\n');
  const promptPath = resolve(taskDirectory, promptLink);
  const prompt = (await readFile(promptPath, 'utf8'))
    .replaceAll('<工作区路径>', workspace)
    .replaceAll('NN-中文任务名', taskName)
    .replaceAll('<执行目录>', executionDirectory);
  await writeFile(promptPath, prompt);

  // 沿生成的导航读取约定中的实际路径，不再访问已移除的 Skill 源。
  const taskPrompt = await readFile(promptPath, 'utf8');
  const contractPath = label => {
    const match = taskPrompt.match(new RegExp(`^- ${label}：[\\t ]*(.+)$`, 'm'));
    assert.ok(match, `任务 PROMPT 缺少可交接的${label}`);
    return match[1].replace(/^`|`$/g, '');
  };
  const recordsDirectory = resolve(contractPath('工作区路径'), contractPath('任务记录目录'));
  assert.equal(recordsDirectory, taskDirectory);
  const input = await readFile(join(contractPath('执行目录'), '输入.txt'), 'utf8');
  await writeFile(join(recordsDirectory, '方案对比.md'), `# 方案对比\n\n${input}本结论适用于上述输入。\n`);
  const updatedIndex = index.replace(
    '| 完整任务说明、范围、依赖与执行依据 | [PROMPT.md](PROMPT.md) |',
    '| 完整任务说明、范围、依赖与执行依据 | [PROMPT.md](PROMPT.md) |\n| 比较依据与结论（当前） | [方案对比.md](方案对比.md) |',
  );
  await writeFile(indexPath, updatedIndex);
  assert.deepEqual((await readdir(taskDirectory)).sort(), ['PROMPT.md', 'index.md', '方案对比.md']);

  for (const path of [join(workspace, 'AGENTS.md'), join(workspace, 'PROMPT.md'), indexPath, promptPath]) {
    for (const link of localLinks(await readFile(path, 'utf8'))) {
      const linkedPath = resolve(dirname(path), link);
      assert.ok(linkedPath.startsWith(workspace + '/'), `记录入口离开了已移动的工作区：${link}`);
      await stat(linkedPath);
    }
  }
  const resultLink = localLinks(await readFile(indexPath, 'utf8')).find(link => link === '方案对比.md');
  assert.equal(await readFile(resolve(taskDirectory, resultLink), 'utf8'),
    '# 方案对比\n\n甲方案与乙方案使用同一组数据。\n本结论适用于上述输入。\n');
});

test('初始化后直接用 OPS 建首个任务，两条创建路径的可见 L1 与七槽位协议保持一致', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'goal-first-crud-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const workspace = join(temp, '独立工作区');
  const ops = resolve(skillDirectory, '../../harness/goal-first-ops');
  const cli = join(ops, 'scripts/tasks.mjs');
  await run(process.execPath, [join(skillDirectory, 'scripts/init-goal-project.mjs'), workspace]);
  const template = await readFile(join(workspace, 'templates/task-index.template.md'), 'utf8');
  const summary = '用相同输入比较两种方案。';
  const prompt = '# 01 · 比较方案\n\n对照同一组输入，记录结论和边界。\n';
  const input = join(temp, 'input.json');
  await writeFile(input, JSON.stringify({ summary, prompt }));
  const { id, path } = JSON.parse((await run(process.execPath, [cli, 'create', workspace, '01-比较方案', input])).stdout);
  const visible = text => text.replace(/<!--[\s\S]*?-->/g, '').replace(/\n{3,}/g, '\n\n').trim();
  const expected = template.replace('task_id: null', 'task_id: ' + id)
    .replace('NN · 中文任务名', '01 · 比较方案').replace(/^目标摘要：.*$/m, '目标摘要：' + summary);
  const index = await readFile(join(path, 'index.md'), 'utf8');
  assert.equal(visible(index), visible(expected));
  assert.deepEqual(localLinks(index), ['PROMPT.md']);
  assert.deepEqual(localLinks(await readFile(join(workspace, 'index.md'), 'utf8')), ['problem.md', 'tasks/01-比较方案/index.md']);
  const result = JSON.parse((await run(process.execPath, [cli, 'check', workspace, '--strict'])).stdout);
  assert.equal(result.summary.hardErrors + result.summary.softWarnings, 0);
  assert.equal(result.template.needsRefresh, false);
  const portable = join(workspace, 'templates/task-index.template.md');
  const legacy = '---\nstatus: pending\n---\n# 旧模板\n## 按用途查看\n';
  await writeFile(portable, legacy);
  const old = JSON.parse((await run(process.execPath, [cli, 'check', workspace])).stdout);
  assert.equal(old.template.needsRefresh, true);
  assert.ok(old.template.reasons.length > 0);
  assert.equal(old.summary.tasks, 1);
  assert.equal(await readFile(portable, 'utf8'), legacy);
  await writeFile(portable, template);
  assert.deepEqual(result.tasks[0].metrics.slots, ['目标与范围', '渐进阅读路由']);

  const slots = ['目标与范围', '当前结论与交付', '关联对象与变更', '关键判断与经验',
    '证据与验证边界', '渐进阅读路由', '剩余缺口与下一步'];
  for (const file of [join(ops, 'references/knowledge-schema.md'), join(skillDirectory, 'references/workflow-rules.md'),
    join(workspace, 'AGENTS.md'), join(workspace, 'templates/task-index.template.md')]) {
    const doc = await readFile(file, 'utf8');
    assert.deepEqual([...doc.matchAll(/## ([\u4e00-\u9fff]+)/g)].map(m => m[1]).filter(title => slots.includes(title)), slots, file);
  }
});
