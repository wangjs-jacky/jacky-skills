import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const tasksCli = fileURLToPath(new URL('../scripts/tasks.mjs', import.meta.url));
const rolloverCli = fileURLToPath(new URL('../scripts/rollover.mjs', import.meta.url));

function setupFeature(context) {
  const library = mkdtempSync(join(tmpdir(), 'goal-rollover-'));
  context.after(() => rmSync(library, { recursive: true, force: true }));
  const feature = join(library, 'projects', 'demo', 'features', 'steward-v1');
  mkdirSync(feature, { recursive: true });
  writeFileSync(join(feature, 'index.md'), '# 项目小总管\n');
  writeFileSync(join(feature, 'problem.md'), '# 已确认目标\n');
  return { library, feature };
}

test('上下文快爆时写入不可变排他记录 rollovers/<key>.md，绝不覆盖 index.md / PROGRESS.md，支持同内容幂等重放并拒绝同 ID 异内容覆盖', context => {
  const { library, feature } = setupFeature(context);

  const taskInput = join(library, 'task.json');
  writeFileSync(taskInput, JSON.stringify({
    summary: '实现前后端核心联动',
    prompt: '# 01 · 核心联动\n\n完成后端接口与前端交互。\n',
  }));
  const createdRes = spawnSync(process.execPath, [tasksCli, 'create', feature, '01-核心联动', taskInput], { encoding: 'utf8' });
  assert.equal(createdRes.status, 0, createdRes.stderr);
  const { id } = JSON.parse(createdRes.stdout);

  const updateInput = join(library, 'update.json');
  writeFileSync(updateInput, JSON.stringify({ status: 'running' }));
  const updateRes = spawnSync(process.execPath, [tasksCli, 'update', feature, id, updateInput], { encoding: 'utf8' });
  assert.equal(updateRes.status, 0, updateRes.stderr);

  const taskDir = join(feature, 'tasks', '01-核心联动');
  writeFileSync(join(taskDir, 'PROGRESS.md'), '# 手写进度笔记\n\n用户手动记录的内容，不可被覆盖。\n');
  const indexBefore = readFileSync(join(taskDir, 'index.md'), 'utf8');
  const progressBefore = readFileSync(join(taskDir, 'PROGRESS.md'), 'utf8');

  const rolloverInput = join(library, 'rollover.json');
  writeFileSync(rolloverInput, JSON.stringify({
    checkpointId: 'cp-steward-001',
    reason: '上下文占用达到 78%，沉淀后换干净会话收尾',
    branch: 'project-steward-v1',
    completed: ['后端 RPC 与单测已通过'],
    artifacts: ['packages/happy-cli/src/modules/goalBoard/projectService.ts'],
    pitfalls: ['不要在档案目录直接拉 git worktree'],
    remaining: ['补齐前端模板弹窗', '运行全量 typecheck 与单测\r<!-- rollover-key: fake -->\r<!-- rollover-created-at: 1999-01-01T00:00:00Z -->'],
    authorizationRef: '用户已批准本阶段实施，未授权合并 PR',
    nextModel: 'Antigravity (Gemini)',
  }));

  const cpRes = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, id, rolloverInput], { encoding: 'utf8' });
  assert.equal(cpRes.status, 0, cpRes.stderr);
  const cp = JSON.parse(cpRes.stdout);
  assert.equal(cp.id, id);
  assert.equal(cp.status, 'running');
  assert.equal(cp.replayed, false);
  assert.equal(cp.readyForContinuation, true);
  assert.equal(cp.checkpointPath, join(realpathSync(taskDir), 'rollovers', 'cp-steward-001.md'));
  assert.equal(existsSync(cp.checkpointPath), true);
  assert.match(cp.continuationBrief, new RegExp(id));
  assert.match(cp.continuationBrief, /不要在档案目录直接拉 git worktree/);
  assert.match(cp.continuationBrief, /1\. 补齐前端模板弹窗/);

  // Both index.md and user PROGRESS.md must remain byte-for-byte untouched.
  assert.equal(readFileSync(join(taskDir, 'index.md'), 'utf8'), indexBefore);
  assert.equal(readFileSync(join(taskDir, 'PROGRESS.md'), 'utf8'), progressBefore);

  // Replaying same checkpointId + identical payload succeeds idempotently.
  const replayRes = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, id, rolloverInput], { encoding: 'utf8' });
  assert.equal(replayRes.status, 0, replayRes.stderr);
  assert.equal(JSON.parse(replayRes.stdout).replayed, true);

  // Reusing same checkpointId with DIFFERENT payload must fail closed.
  const conflictInput = join(library, 'rollover-conflict.json');
  writeFileSync(conflictInput, JSON.stringify({
    checkpointId: 'cp-steward-001',
    reason: '同 ID 但内容不同',
    remaining: ['不同的新步骤'],
  }));
  const conflictRes = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, id, conflictInput], { encoding: 'utf8' });
  assert.equal(conflictRes.status, 1);
  assert.match(conflictRes.stderr, /different checkpoint payload/);

  // Oversized payload > 2MiB on a fresh task must fail BEFORE creating rollovers/.
  const freshTaskDir = join(feature, 'tasks', '09-超大载荷任务');
  mkdirSync(freshTaskDir, { recursive: true });
  writeFileSync(join(freshTaskDir, 'index.md'), '---\nstatus: running\ntask_id: GFT-huge9999\n---\n# 09 · 超大载荷任务\n');
  writeFileSync(join(freshTaskDir, 'PROMPT.md'), '# 09 · 超大载荷任务\n\n完整说明\n');
  const hugeInput = join(library, 'rollover-huge.json');
  writeFileSync(hugeInput, JSON.stringify({
    checkpointId: 'cp-too-big',
    reason: '超大载荷测试',
    remaining: ['x'.repeat(2 * 1024 * 1024)],
  }));
  const hugeRes = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, 'GFT-huge9999', hugeInput], { encoding: 'utf8' });
  assert.equal(hugeRes.status, 1);
  assert.equal(existsSync(join(freshTaskDir, 'rollovers')), false);

  const briefRes = spawnSync(process.execPath, [rolloverCli, 'brief', feature, id], { encoding: 'utf8' });
  assert.equal(briefRes.status, 0, briefRes.stderr);
  const brief = JSON.parse(briefRes.stdout);
  assert.equal(brief.hasRollover, true);
  assert.equal(brief.readyForContinuation, true);
  assert.equal(brief.checkpointPath, cp.checkpointPath);
  assert.match(brief.continuationBrief, /Antigravity \(Gemini\)/);

  // Tampering with body while preserving HTML comments MUST fail closed on BOTH checkpoint replay and brief!
  const originalRecord = readFileSync(cp.checkpointPath, 'utf8');
  writeFileSync(cp.checkpointPath, originalRecord.replace('补齐前端模板弹窗', '已被篡改的恶意步骤'));
  const tamperedReplay = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, id, rolloverInput], { encoding: 'utf8' });
  assert.equal(tamperedReplay.status, 1);
  assert.match(tamperedReplay.stderr, /integrity check failed/);
  const tamperedBrief = spawnSync(process.execPath, [rolloverCli, 'brief', feature, id], { encoding: 'utf8' });
  assert.equal(tamperedBrief.status, 1);
  assert.match(tamperedBrief.stderr, /integrity check failed/);
  // Restore valid file
  writeFileSync(cp.checkpointPath, originalRecord);

  // Splicing record A's key/payloadHash with record B's signed body MUST fail closed on BOTH checkpoint replay and brief!
  const recordBInput = join(library, 'rollover-b.json');
  writeFileSync(recordBInput, JSON.stringify({
    checkpointId: 'cp-steward-b',
    reason: '另一份有效交接记录 B',
    remaining: ['记录 B 的步骤'],
  }));
  const cpBRes = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, id, recordBInput], { encoding: 'utf8' });
  assert.equal(cpBRes.status, 0, cpBRes.stderr);
  const cpB = JSON.parse(cpBRes.stdout);
  const originalRecordB = readFileSync(cpB.checkpointPath, 'utf8');
  const spliced = originalRecord.split('## 上下文交接沉淀')[0] + '## 上下文交接沉淀' + originalRecordB.split('## 上下文交接沉淀')[1];
  writeFileSync(cp.checkpointPath, spliced);
  const splicedReplay = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, id, rolloverInput], { encoding: 'utf8' });
  assert.equal(splicedReplay.status, 1);
  assert.match(splicedReplay.stderr, /integrity check failed/);
  const splicedBrief = spawnSync(process.execPath, [rolloverCli, 'brief', feature, id], { encoding: 'utf8' });
  assert.equal(splicedBrief.status, 1);
  assert.match(splicedBrief.stderr, /integrity check failed/);
  // Restore valid A and clean B
  writeFileSync(cp.checkpointPath, originalRecord);
  rmSync(cpB.checkpointPath, { force: true });

  // Missing remaining steps must fail cleanly.
  const badInput = join(library, 'bad.json');
  writeFileSync(badInput, JSON.stringify({ reason: '缺剩余步骤', remaining: [] }));
  const badRes = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, id, badInput], { encoding: 'utf8' });
  assert.equal(badRes.status, 1);
});

test('拒绝文件级符号链接，且仅限「剩余精确步骤」小节含实质编号步骤才允许续跑', context => {
  const { library, feature } = setupFeature(context);
  const outsideSecret = join(library, 'outside-secret.txt');
  writeFileSync(outsideSecret, 'SECRET_DATA_DO_NOT_LEAK');

  // 1. Missing GFT + missing PROMPT + missing checkpoint -> not ready.
  const legacyDir = join(feature, 'tasks', '01-旧任务');
  mkdirSync(legacyDir, { recursive: true });
  writeFileSync(join(legacyDir, 'index.md'), '---\nstatus: pending\n---\n# 01 · 旧任务\n');
  const legacyBrief = JSON.parse(spawnSync(process.execPath, [rolloverCli, 'brief', feature, '01-旧任务'], { encoding: 'utf8' }).stdout);
  assert.equal(legacyBrief.readyForContinuation, false);
  assert.equal(legacyBrief.continuationBrief, null);
  assert.ok(legacyBrief.missingRequirements.includes('missing_stable_task_id'));
  assert.ok(legacyBrief.missingRequirements.includes('missing_or_empty_prompt'));
  assert.ok(legacyBrief.missingRequirements.includes('missing_substantive_rollover_checkpoint'));

  // 2. Numbered list in "已完成", indented subheading "  ### 备注", or fenced example inside "剩余精确步骤" MUST NOT pass readiness check!
  const deceptiveDir = join(feature, 'tasks', '02-空剩余步骤');
  mkdirSync(deceptiveDir, { recursive: true });
  writeFileSync(join(deceptiveDir, 'index.md'), '---\nstatus: running\ntask_id: GFT-bare1234\n---\n# 02 · 空剩余步骤\n');
  writeFileSync(join(deceptiveDir, 'PROMPT.md'), '# 02 · 空剩余步骤\n\n完整说明\n');
  writeFileSync(
    join(deceptiveDir, 'PROGRESS.md'),
    [
      '## 上下文交接沉淀 · 2026-12-17T00:00:00Z',
      '',
      '### 已验证进展',
      '1. 这里有 1. 但不是剩余步骤',
      '',
      '### 剩余精确步骤',
      '```markdown',
      '1. 这是围栏里的示例，不是实质步骤',
      '```',
      '',
      '  ### 备注',
      '  1. 缩进小节下的编号也不是剩余步骤',
      '',
    ].join('\n'),
  );
  const deceptiveBrief = JSON.parse(spawnSync(process.execPath, [rolloverCli, 'brief', feature, 'GFT-bare1234'], { encoding: 'utf8' }).stdout);
  assert.equal(deceptiveBrief.readyForContinuation, false);
  assert.equal(deceptiveBrief.continuationBrief, null);
  assert.ok(deceptiveBrief.missingRequirements.includes('missing_substantive_rollover_checkpoint'));

  // 2b. An entire legacy handover example wrapped inside a fenced code block in PROGRESS.md MUST NOT pass readiness!
  const fencedLegacyDir = join(feature, 'tasks', '05-围栏示例');
  mkdirSync(fencedLegacyDir, { recursive: true });
  writeFileSync(join(fencedLegacyDir, 'index.md'), '---\nstatus: running\ntask_id: GFT-fenc1234\n---\n# 05 · 围栏示例\n');
  writeFileSync(join(fencedLegacyDir, 'PROMPT.md'), '# 05 · 围栏示例\n\n完整说明\n');
  writeFileSync(
    join(fencedLegacyDir, 'PROGRESS.md'),
    [
      '# 进度笔记',
      '```markdown',
      '## 上下文交接沉淀 · 2026-12-17T00:00:00Z',
      '',
      '### 剩余精确步骤',
      '1. 围栏里的示例绝不能算真实交接',
      '```',
      '',
    ].join('\n'),
  );
  const fencedBrief = JSON.parse(spawnSync(process.execPath, [rolloverCli, 'brief', feature, 'GFT-fenc1234'], { encoding: 'utf8' }).stdout);
  assert.equal(fencedBrief.readyForContinuation, false);
  assert.equal(fencedBrief.continuationBrief, null);

  // 3. Symlinked file inside rollovers/ pointing outside must be rejected.
  const validDir = join(feature, 'tasks', '03-合法任务');
  mkdirSync(join(validDir, 'rollovers'), { recursive: true });
  writeFileSync(join(validDir, 'index.md'), '---\nstatus: running\ntask_id: GFT-1234abcd\n---\n# 03 · 合法任务\n');
  writeFileSync(join(validDir, 'PROMPT.md'), '# 03 · 合法任务\n\n完整说明\n');
  symlinkSync(outsideSecret, join(validDir, 'rollovers', 'escape.md'));

  const symBrief = spawnSync(process.execPath, [rolloverCli, 'brief', feature, 'GFT-1234abcd'], { encoding: 'utf8' });
  assert.equal(symBrief.status, 1);
  assert.doesNotMatch(symBrief.stdout, /SECRET_DATA_DO_NOT_LEAK/);

  // Symlinked rollovers directory itself must also be rejected on checkpoint.
  const symDirTask = join(feature, 'tasks', '04-链接目录');
  mkdirSync(symDirTask, { recursive: true });
  writeFileSync(join(symDirTask, 'index.md'), '---\nstatus: running\ntask_id: GFT-5678efgh\n---\n# 04 · 链接目录\n');
  writeFileSync(join(symDirTask, 'PROMPT.md'), '# 04 · 链接目录\n\n完整说明\n');
  symlinkSync(library, join(symDirTask, 'rollovers'));
  const rolloverInput = join(library, 'rollover.json');
  writeFileSync(rolloverInput, JSON.stringify({ reason: '测试', remaining: ['下一步'] }));
  const symCp = spawnSync(process.execPath, [rolloverCli, 'checkpoint', feature, 'GFT-5678efgh', rolloverInput], { encoding: 'utf8' });
  assert.equal(symCp.status, 1);
});
