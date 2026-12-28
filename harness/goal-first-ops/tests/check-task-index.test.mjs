import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkFeature, checkTarget, checkTaskIndex } from '../scripts/check-task-index.mjs';

const cli = fileURLToPath(new URL('../scripts/check-task-index.mjs', import.meta.url));
const tasksCli = fileURLToPath(new URL('../scripts/tasks.mjs', import.meta.url));

function createWorkspace(context) {
  const dir = mkdtempSync(join(tmpdir(), 'goal-check-index-'));
  context.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeTask(featureDir, taskName, indexContent, extraFiles = {}) {
  const taskDir = join(featureDir, 'tasks', taskName);
  mkdirSync(taskDir, { recursive: true });
  writeFileSync(join(taskDir, 'index.md'), indexContent);
  for (const [relPath, body] of Object.entries(extraFiles)) {
    const full = join(taskDir, relPath);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, body);
  }
  return taskDir;
}

test('标准 7 槽位 L1 标杆（含 Paws 机器块、空格中文路径、可选 YAML 字段）通过校验且 0 硬错误 0 软警告', context => {
  const feature = createWorkspace(context);
  writeFileSync(join(feature, 'index.md'), [
    '# 文档站示例目标',
    '',
    '## 阶段与任务导航',
    '',
    '- [05 · 迁移FAQ到新目录](tasks/05-迁移FAQ到新目录/index.md)：验证常见问题页迁移与访问。',
    '',
  ].join('\n'));

  const taskDir = writeTask(feature, '05-迁移FAQ到新目录', [
    '---',
    'task_id: GFT-bench005',
    'status: done',
    'created_at: 2026-12-20',
    'updated_at: 2026-12-28',
    'tags:',
    '  - routing',
    '  - docs',
    '---',
    '',
    '# 05 · 迁移 FAQ 到新目录',
    '',
    '## 目标与范围',
    '',
    '目标摘要：把常见问题迁到新目录，保留旧书签。',
    '',
    '## 当前结论与交付',
    '',
    '已完成常见问题页迁移，详单见 [验收报告](验收报告.md)。',
    '',
    '## 关联对象与变更',
    '',
    '- 关联工程与变更台账见 [实现方案](实现方案.md)。',
    '',
    '## 关键判断与经验',
    '',
    '- 保留旧路径兼容跳转，避免收藏夹失效。',
    '',
    '## 证据与验证边界',
    '',
    '- 已真实验证：桌面端书签跳转与回退路径（见 [验收报告](验收报告.md)）。',
    '- 未覆盖边界：未实测弱网断连重试。',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    '| 完整任务契约与执行依据 | [PROMPT.md](PROMPT.md) |',
    '| 路由方案与变更台账 | [实现方案.md](实现方案.md) |',
    '| 轻量验收结论与截图 | [验收报告.md](验收报告.md) |',
    '',
    '## 剩余缺口与下一步',
    '',
    '本任务已按范围验收。弱网专项属于独立后续事项，未获本任务授权。',
    '',
    '<!-- paws:delivery:start -->',
    '## Expected deliverables',
    '- 迁移常见问题页并兼容旧书签',
    '',
    '## Acceptance criteria',
    '- 旧书签可访问新页面',
    '',
    '## Final outputs',
    '- [验收报告](<%E9%AA%8C%E6%94%B6%E6%8A%A5%E5%91%8A.md>)',
    '<!-- paws:delivery:end -->',
    '',
    '<!-- paws:review:start -->',
    '```json',
    '{',
    '  "summary": "已完成并验证页面迁移",',
    '  "evidence": ["验收报告.md"],',
    '  "decisions": [],',
    '  "gaps": [],',
    '  "recognitions": [],',
    '  "statusChanges": []',
    '}',
    '```',
    '<!-- paws:review:end -->',
    '',
  ].join('\n'), {
    'PROMPT.md': '# 05 · 迁移FAQ到新目录\n',
    '实现方案.md': '# 实现方案\n',
    '验收报告.md': '# 验收报告\n\n[跳转结果](截图/01-跳转结果.png)\n',
    '截图/01-跳转结果.png': 'fake-png',
  });

  const report = checkFeature(feature);
  assert.equal(report.valid, true);
  assert.equal(report.summary.hardErrors, 0);
  assert.equal(report.summary.softWarnings, 0);
  assert.equal(report.summary.standardTasks, 1);
  assert.equal(report.tasks[0].metrics.slots.length, 7);
  assert.equal(report.tasks[0].metrics.hasPawsDelivery, true);
  assert.equal(report.tasks[0].metrics.hasPawsReview, true);
  // Paws 块行数不应计入 L1 正文行数。
  assert.ok(report.tasks[0].metrics.proseLines <= 45, `unexpected proseLines: ${report.tasks[0].metrics.proseLines}`);

  const cliRes = spawnSync(process.execPath, [cli, taskDir, '--format', 'text'], { encoding: 'utf8' });
  assert.equal(cliRes.status, 0, cliRes.stderr);
  assert.match(cliRes.stdout, /0 hard error\(s\), 0 soft warning\(s\)/);
});

test('硬错误覆盖：非法 task_id / status、重复目标摘要、标题与目录不一致、必填槽位缺失、任务内断链、Paws 块损坏', context => {
  const feature = createWorkspace(context);

  const bad1 = writeTask(feature, '01-非法字段与断链', [
    '---',
    'task_id: null',
    'status: unknown_state',
    '---',
    '',
    '# 02 · 错误标题',
    '',
    '## 目标与范围',
    '',
    '目标摘要：第一句',
    '目标摘要：第二句',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    '| 不存在的报告 | [缺失报告](缺失报告.md) |',
    '',
  ].join('\n'));

  const r1 = checkTaskIndex(bad1);
  const codes1 = new Set(r1.hardErrors.map(e => e.code));
  assert.ok(codes1.has('invalid_task_id'));
  assert.ok(codes1.has('invalid_status'));
  assert.ok(codes1.has('heading_mismatch'));
  assert.ok(codes1.has('duplicate_summary_anchor'));
  assert.ok(codes1.has('broken_relative_link'));

  // review / done 缺「当前结论与交付」，blocked 缺「剩余缺口与下一步」，以及缺「渐进阅读路由」与损坏 Paws 块。
  const bad2 = writeTask(feature, '02-缺必填槽位与坏块', [
    '---',
    'task_id: GFT-valid002',
    'status: done',
    '---',
    '',
    '# 02 · 缺必填槽位与坏块',
    '',
    '## 目标与范围',
    '',
    '只有正文没有锚点。',
    '',
    '## 关联对象与变更',
    '',
    '- 关联仓见上游记录。',
    '',
    '<!-- paws:delivery:start -->',
    '## Expected deliverables',
    '- 缺少结束标记',
    '',
    '<!-- paws:review:start -->',
    '```json',
    '{ broken json',
    '```',
    '<!-- paws:review:end -->',
    '',
  ].join('\n'));

  const r2 = checkTaskIndex(bad2);
  const codes2 = new Set(r2.hardErrors.map(e => e.code));
  assert.ok(codes2.has('missing_required_slot'));
  assert.ok(codes2.has('missing_summary_anchor'));
  assert.ok(codes2.has('malformed_paws_block'));
  assert.ok(r2.hardErrors.some(e => e.message.includes('渐进阅读路由')));
  assert.ok(r2.hardErrors.some(e => e.message.includes('当前结论与交付')));

  const bad3 = writeTask(feature, '03-阻塞缺恢复条件', [
    '---',
    'task_id: GFT-block003',
    'status: blocked',
    '---',
    '',
    '# 03 · 阻塞缺恢复条件',
    '',
    '## 目标与范围',
    '',
    '目标摘要：等待上游权限审批。',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    '| 契约 | [PROMPT.md](PROMPT.md) |',
    '',
  ].join('\n'), { 'PROMPT.md': '# 03 · 阻塞缺恢复条件\n' });

  const r3 = checkTaskIndex(bad3);
  assert.ok(r3.hardErrors.some(e => e.code === 'missing_required_slot' && e.message.includes('剩余缺口与下一步')));

  // CLI 存在硬错误时返回非零退出码。
  const cliRes = spawnSync(process.execPath, [cli, feature], { encoding: 'utf8' });
  assert.equal(cliRes.status, 1);
  assert.equal(JSON.parse(cliRes.stdout).valid, false);
});

test('软警告覆盖：槽位乱序、空章节凑数、超长正文、路由超 8 项、多份最新、缺验证边界、L0 重复写状态', context => {
  const feature = createWorkspace(context);

  // L0 重复写状态表和行内状态。
  writeFileSync(join(feature, 'index.md'), [
    '# 示例目标',
    '',
    '| 任务 | 状态 | 覆盖率 |',
    '| --- | --- | --- |',
    '| [01-超标示例](tasks/01-超标示例/index.md) | done | 92% |',
    '',
    '- [01-超标示例](tasks/01-超标示例/index.md) `done` 覆盖率 92%',
    '',
  ].join('\n'));

  const extraFiles = { 'PROMPT.md': '# 01 · 超标示例\n', '方案A-最新.md': '# A\n', '方案B-最新.md': '# B\n' };
  const routeRows = [
    '| 契约 | [PROMPT.md](PROMPT.md) |',
    '| 方案 A（最新） | [方案A-最新.md](方案A-最新.md) |',
    '| 方案 B（最新） | [方案B-最新.md](方案B-最新.md) |',
  ];
  for (let i = 1; i <= 7; i++) {
    const file = `资料${i}.md`;
    extraFiles[file] = `# 资料 ${i}\n`;
    routeRows.push(`| 资料 ${i} | [${file}](${file}) |`);
  }

  const longLines = Array.from({ length: 55 }, (_, i) => `- 过长正文明细第 ${i + 1} 行：这里故意写了很多可以下沉到 L2 的过程细节与说明文字。`);

  writeTask(feature, '01-超标示例', [
    '---',
    'task_id: GFT-warn0001',
    'status: done',
    '---',
    '',
    '# 01 · 超标示例',
    '',
    '## 目标与范围',
    '',
    '目标摘要：测试全部软警告触发。',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    ...routeRows,
    '',
    '## 当前结论与交付',
    '',
    '已完成全部工作，详见下方冗长过程：',
    ...longLines,
    '',
    '## 关联对象与变更',
    '',
    '暂无',
    '',
  ].join('\n'), extraFiles);

  const report = checkFeature(feature);
  // 全是软警告，0 硬错误！
  assert.equal(report.valid, true);
  assert.equal(report.summary.hardErrors, 0);
  const taskWarnCodes = new Set(report.tasks[0].softWarnings.map(w => w.code));
  assert.ok(taskWarnCodes.has('slot_out_of_order'));
  assert.ok(taskWarnCodes.has('empty_or_placeholder_section'));
  assert.ok(taskWarnCodes.has('body_too_long'));
  assert.ok(taskWarnCodes.has('route_too_many_items'));
  assert.ok(taskWarnCodes.has('multiple_latest_markers'));
  assert.ok(taskWarnCodes.has('missing_verification_boundary'));
  assert.ok(report.l0.length === 1 && report.l0[0].warnings.some(w => w.code === 'l0_duplicate_status'));
});

test('历史兼容与多场景样本（无 ID 旧状态、多轮验收、纯调研、长期治理）：仅温和诊断且绝不修改原文件', context => {
  const feature = createWorkspace(context);
  writeFileSync(join(feature, 'index.md'), '# 历史特征目录\n');
  writeFileSync(join(feature, 'problem.md'), '# 问题定义\n');

  const legacyUi = [
    '---',
    'status: completed',
    '---',
    '',
    '# 浅色主题 UI 优化',
    '',
    '完成了主题视觉稿与标注，见 [设计稿说明](设计稿说明.md)。',
    '',
  ].join('\n');
  const legacyMultiRound = [
    '---',
    'task_id: GFT-multi002',
    'status: done',
    '---',
    '',
    '# 02 · 相册导出与预览',
    '',
    '目标摘要：实现相册导出并完成多轮验收。',
    '',
    '## 按用途查看',
    '',
    '- [验收总览](测试验收/index.md)',
    '',
  ].join('\n');
  const legacyResearch = [
    '---',
    'task_id: GFT-resch003',
    'status: done',
    '---',
    '',
    '# 03 · 方案可行性调研',
    '',
    '## 调研结论',
    '',
    '详见 [调研报告](调研报告.md)。',
    '',
  ].join('\n');
  const legacyGovernance = [
    '---',
    'task_id: GFT-govrn004',
    'status: running',
    '---',
    '',
    '# 04 · 图书目录去重',
    '',
    '持续推进中，台账见 [治理台账](治理台账.md)。',
    '',
  ].join('\n');

  const dUi = writeTask(feature, '01-浅色主题优化', legacyUi, { '设计稿说明.md': '# 设计稿\n' });
  const dMulti = writeTask(feature, '02-相册导出与预览', legacyMultiRound, { '测试验收/index.md': '# 验收总览\n' });
  const dResearch = writeTask(feature, '03-方案可行性调研', legacyResearch, { '调研报告.md': '# 调研报告\n' });
  const dGovernance = writeTask(feature, '04-图书目录去重', legacyGovernance, { '治理台账.md': '# 治理台账\n' });

  // 默认模式：全部 4 类历史任务 0 硬错误，仅温和诊断，且字节级不改写任何文件。
  const compat = checkTarget(feature);
  assert.equal(compat.valid, true);
  assert.equal(compat.summary.hardErrors, 0);
  assert.equal(compat.summary.legacyTasks, 4);
  const uiTask = compat.tasks.find(t => t.name === '01-浅色主题优化');
  assert.ok(uiTask.softWarnings.some(w => w.code === 'legacy_missing_task_id'));
  assert.ok(uiTask.softWarnings.some(w => w.code === 'legacy_status'));

  // 确认完全只读，未自动改状态或补 ID。
  assert.equal(readFileSync(join(dUi, 'index.md'), 'utf8'), legacyUi);
  assert.equal(readFileSync(join(dMulti, 'index.md'), 'utf8'), legacyMultiRound);
  assert.equal(readFileSync(join(dResearch, 'index.md'), 'utf8'), legacyResearch);
  assert.equal(readFileSync(join(dGovernance, 'index.md'), 'utf8'), legacyGovernance);

  // 通过 tasks.mjs check 同样可执行只读校验。
  const viaTasks = spawnSync(process.execPath, [tasksCli, 'check', feature], { encoding: 'utf8' });
  assert.equal(viaTasks.status, 0, viaTasks.stderr);
  assert.equal(JSON.parse(viaTasks.stdout).summary.hardErrors, 0);

  // --strict 模式下对无 ID / 非标准状态 / 缺标准槽位按严格硬错误把关。
  const strictRes = checkTarget(feature, { strict: true });
  assert.equal(strictRes.valid, false);
  assert.ok(strictRes.summary.hardErrors > 0);
});

test('资料根扫描对符号链接 feature / task 按真实路径去重，不误报 duplicate_task_id', context => {
  const root = createWorkspace(context);
  const f1 = join(root, 'projects', 'p1', 'features', 'f1');
  const f2Parent = join(root, 'projects', 'p2', 'features');
  mkdirSync(f1, { recursive: true });
  mkdirSync(f2Parent, { recursive: true });
  writeFileSync(join(f1, 'index.md'), '# F1\n');
  writeTask(f1, '01-兼容任务', [
    '---',
    'task_id: GFT-symlnk01',
    'status: pending',
    '---',
    '',
    '# 01 · 兼容任务',
    '',
    '## 目标与范围',
    '',
    '目标摘要：验证兼容软链接去重。',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    '| 契约 | [PROMPT.md](PROMPT.md) |',
    '',
  ].join('\n'), { 'PROMPT.md': '# 01 · 兼容任务\n' });
  symlinkSync(f1, join(f2Parent, 'f1-alias'));

  const report = checkTarget(root);
  assert.equal(report.valid, true);
  assert.equal(report.summary.tasks, 1);
  assert.equal(report.summary.hardErrors, 0);
});

test('回归覆盖：多 feature 资料库 selector、projects/ 与无任务 feature 识别、带注释引号 YAML、Paws 严格边界、CommonMark 解析与历史 GFT 兼容', context => {
  const root = createWorkspace(context);
  const f1 = join(root, 'projects', 'p1', 'features', 'f1');
  const f2 = join(root, 'projects', 'p1', 'features', 'f2');
  const fEmpty = join(root, 'projects', 'p2', 'features', 'empty-feature');
  mkdirSync(f1, { recursive: true });
  mkdirSync(f2, { recursive: true });
  mkdirSync(fEmpty, { recursive: true });
  writeFileSync(join(root, 'projects', 'index.md'), '# 项目总览\n');
  writeFileSync(join(f1, 'index.md'), '\uFEFF# F1\n\n| 任务 | 状态 |\n| -- | -- |\n| [01](./tasks/01-带引号与特殊链接/index.md) | done |\n');
  writeFileSync(join(f2, 'index.md'), '# F2\n');
  writeFileSync(join(fEmpty, 'index.md'), '# 尚未拆任务的 Feature\n');
  writeFileSync(join(fEmpty, 'problem.md'), '# 已确认目标\n');

  // 1. 带注释引号 YAML + 行内 `<!--` + 行内 ```json``` + CommonMark <...> 与转义括号链接 + 同行双链接不误报多份最新。
  const t1 = writeTask(f1, '01-带引号与特殊链接', [
    '\uFEFF---',
    '"task_id": "GFT-quote001" # 注释',
    "status: 'done' # 完成",
    'tags:',
    '  - demo',
    '---',
    '',
    '# 01 · 带引号与特殊链接',
    '',
    '## 目标与范围',
    '',
    '目标摘要：验证引号 YAML、行内代码与 CommonMark 链接解析。',
    '',
    '## 当前结论与交付',
    '',
    '- 修复了 `<!--` 注释与 ```json``` 行内代码解析问题。',
    '- 最新版见 [验收报告](<验收 报告.md> "最终版")，契约见 [PROMPT.md](PROMPT.md)。',
    '',
    '## 证据与验证边界',
    '',
    '- 已验证本地单测，未覆盖边界：未测外部代理环境。',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| -- | -- |',
    '| 完整契约 | [PROMPT.md](PROMPT.md) |',
    '| 带空格验收报告 | [验收报告]( <验收 报告.md> "最终版" ) |',
    '| 带括号文档 | [说明](说明\\(v2\\).md) |',
    '',
  ].join('\n'), {
    'PROMPT.md': '# 01 · 带引号与特殊链接\n',
    '验收 报告.md': '# 验收\n',
    '说明(v2).md': '# 说明\n',
  });

  // 2. 历史 GFT 任务仅含单个通用标题 `## 目标与范围`（无目标摘要锚点）+ 旧 `## 按用途查看`，默认模式下应保持 legacy 0 硬错误。
  writeTask(f2, '02-旧GFT单标题', [
    '---',
    'task_id: GFT-legac002',
    'status: done',
    '---',
    '',
    '# 旧版标题',
    '',
    '## 目标与范围',
    '',
    '旧版历史描述，没有锚点。',
    '',
    '## 按用途查看',
    '',
    '- [PROMPT.md](PROMPT.md)',
    '',
  ].join('\n'), { 'PROMPT.md': '# 旧版标题\n' });

  // 3. 多 feature 资料库按 selector 精准定位单个任务，不因其他 feature 无该任务而报错。
  const byLib = checkTarget(root, { selector: 'GFT-quote001' });
  assert.equal(byLib.valid, true);
  assert.equal(byLib.summary.tasks, 1);
  assert.equal(byLib.tasks[0].task_id, 'GFT-quote001');
  assert.equal(byLib.tasks[0].hardErrors.length, 0);
  // 同行两链接只应命中 1 处最新，不误报 multiple_latest_markers；但在 OPS 资料库内应提示 non_scalar_yaml_frontmatter。
  assert.equal(byLib.tasks[0].softWarnings.some(w => w.code === 'multiple_latest_markers'), false);
  assert.equal(byLib.tasks[0].softWarnings.some(w => w.code === 'non_scalar_yaml_frontmatter'), true);

  // 4. 传入 `projects/` 目录识别为 library 模式；传入无 `tasks/` 但有 `problem.md` 的目录识别为 feature 模式。
  const projectsReport = checkTarget(join(root, 'projects'));
  assert.equal(projectsReport.mode, 'library');
  assert.equal(projectsReport.summary.tasks, 2);
  assert.equal(projectsReport.summary.hardErrors, 0);
  assert.equal(projectsReport.l0.length, 1);
  assert.ok(projectsReport.l0[0].warnings.some(w => w.code === 'l0_duplicate_status'));

  const emptyFeatureReport = checkTarget(fEmpty, { strict: true });
  assert.equal(emptyFeatureReport.mode, 'feature');
  assert.equal(emptyFeatureReport.valid, true);
  assert.equal(emptyFeatureReport.summary.tasks, 0);

  // 5. task 模式传入不匹配的 selector 应报错。
  assert.throws(() => checkTarget(t1, { selector: 'GFT-wrong999' }), /Expected task matching/);

  // 6. Paws 严格边界：start 尾随空格或围栏内出现 Paws 标记均报 malformed_paws_block。
  const badPawsFeature = createWorkspace(context);
  const badPawsTask = writeTask(badPawsFeature, '01-坏Paws边界', [
    '---',
    'task_id: GFT-badpw001',
    'status: pending',
    '---',
    '',
    '# 01 · 坏Paws边界',
    '',
    '## 目标与范围',
    '',
    '目标摘要：验证严格 Paws 边界检查。',
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    '| 契约 | [PROMPT.md](PROMPT.md) |',
    '',
    '<!-- paws:delivery:start -->   ',
    '## Expected deliverables',
    '- 尾随空格会触发 happy-wire 解析失败',
    '<!-- paws:delivery:end -->',
    '',
  ].join('\n'), { 'PROMPT.md': '# 01 · 坏Paws边界\n' });
  const badPawsReport = checkTaskIndex(badPawsTask);
  assert.ok(badPawsReport.hardErrors.some(e => e.code === 'malformed_paws_block'));

  // 7. CLI 参数护栏：`--selector --strict` 与重复传 selector 均应非零退出。
  const badFlag = spawnSync(process.execPath, [cli, f1, '--selector', '--strict'], { encoding: 'utf8' });
  assert.equal(badFlag.status, 1);
  const dupSelector = spawnSync(process.execPath, [cli, f1, 'GFT-quote001', '--selector', 'GFT-quote001'], { encoding: 'utf8' });
  assert.equal(dupSelector.status, 1);
});

test('历史状态、缺失入口与断链只诊断，严格模式暴露错误且两次扫描均保留原件', context => {
  const feature = createWorkspace(context);
  const original = [
    '---', 'status: completed', '---', '# 旧版设计', '## 渐进阅读路由',
    '[原稿](旧版.md)', '目标摘要：甲', '目标摘要：乙', '<!-- paws:delivery:start -->',
  ].join('\n');
  const dir = writeTask(feature, '01-旧版设计', original);
  mkdirSync(join(feature, 'tasks', '02-仅有契约'));
  writeFileSync(join(feature, 'tasks', '02-仅有契约', 'PROMPT.md'), '任务契约');
  const report = checkFeature(feature);
  assert.equal(report.valid, true);
  const issues = report.tasks.flatMap(t => t.softWarnings.map(w => w.code));
  for (const code of ['legacy_status', 'legacy_missing_task_id', 'duplicate_summary_anchor',
    'broken_relative_link', 'malformed_paws_block', 'missing_index']) assert.ok(issues.includes(code), code);
  const strict = checkFeature(feature, { strict: true });
  assert.equal(strict.valid, false);
  assert.ok(strict.tasks[1].hardErrors.some(e => e.code === 'missing_index'));
  assert.equal(readFileSync(join(dir, 'index.md'), 'utf8'), original);
});

test('自由的 L2 目录不会遮住 L1，选择单个任务仍能发现同库身份冲突', context => {
  const feature = createWorkspace(context);
  const content = [
    '---', 'task_id: GFT-sample01', 'status: blocked', '---', '# 01 · 比较结果',
    '## 目标与范围', '目标摘要：比较结果', '## 关键判断与经验', '- 甲', '- 乙', '- 丙', '- 丁',
    '## 渐进阅读路由', '- [最新](a.md)', '- [最新](b.md)',
    '## 剩余缺口与下一步', '缺少数据', '## 额外台账', '单笔记录',
  ].join('\n');
  const dir = writeTask(feature, '01-比较结果', content,
    { 'archive/old.md': '', 'tasks/log.md': '', 'a.md': '', 'b.md': '' });
  const single = checkTarget(dir);
  assert.equal(single.mode, 'task');
  assert.equal(single.valid, true);
  const warnings = single.tasks[0].softWarnings.map(w => w.code);
  for (const code of ['missing_recovery_condition', 'invalid_route_table', 'too_many_judgments',
    'unknown_slot', 'multiple_latest_markers']) assert.ok(warnings.includes(code), code);
  writeTask(feature, '02-另一结果', content.replace('01 · 比较结果', '02 · 另一结果'));
  const selected = checkFeature(feature, { selector: '01-比较结果' });
  assert.deepEqual(selected.tasks[0].hardErrors.map(e => e.code), ['duplicate_task_id']);
});

test('只计算正文可见字符，忽略超长链接和机器块，L0 任务行诊断状态和版本', context => {
  const feature = createWorkspace(context);
  const long = '长'.repeat(1250);
  const index = [
    '---', 'task_id: GFT-metric01', 'status: running', 'tags: ' + long, '---', '# 01 · 对照',
    '## 目标与范围', '目标摘要：对照', '## 渐进阅读路由', '| 想了解什么 | 阅读入口 |',
    '| --- | --- |', '| 依据 | [契约](PROMPT.md) |', '| 资料 | [来源](https://example.org/' + long + ') |',
    '<!-- paws:delivery:start -->', long, '<!-- paws:delivery:end -->',
  ].join('\n');
  const dir = writeTask(feature, '01-对照', index, { 'PROMPT.md': '# 01 · 对照' });
  writeFileSync(join(feature, 'tasks', 'index.md'), [
    '- [01](01-对照/index.md) running', '- [01](01-对照/index.md) v2.3',
    '- [01](01-对照/index.md) 核对效果',
  ].join('\n'));
  const report = checkFeature(feature);
  assert.equal(report.summary.l0Warnings, 2);
  assert.equal(report.summary.taskWarnings, 0);
  assert.ok(report.tasks[0].metrics.visibleChars < 100);
  writeFileSync(join(dir, 'index.md'), index + '\n' + long);
  assert.ok(checkTaskIndex(dir).softWarnings.some(w => w.code === 'body_too_long'));
});

test('无 ID 的局部同名旧标题保持兼容，标准骨架丢失 ID、状态或关键章节不能静默通过', context => {
  const feature = createWorkspace(context);
  const complete = [
    '---', 'task_id: GFT-check001', 'status: pending', '---', '# 01 · 调研',
    '## 目标与范围', '目标摘要：确定调研范围', '## 渐进阅读路由',
    '| 想了解什么 | 阅读入口 |', '| --- | --- |', '| 契约 | [PROMPT.md](PROMPT.md) |',
  ].join('\n');
  const dir = writeTask(feature, '01-调研', complete, { 'PROMPT.md': '# 01 · 调研' });
  for (const [pattern, code] of [
    [/^task_id: .*$/m, 'missing_task_id'], [/^status: .*$/m, 'missing_status'],
    [/^## 目标与范围$/m, 'missing_required_slot'], [/^## 渐进阅读路由$/m, 'missing_required_slot'],
  ]) {
    writeFileSync(join(dir, 'index.md'), complete.replace(pattern, ''));
    assert.ok(checkTaskIndex(dir).hardErrors.some(e => e.code === code), code);
  }
  writeFileSync(join(dir, 'index.md'), '# 旧档\n## 渐进阅读路由\n[资料](旧.md)');
  assert.equal(checkTaskIndex(dir).hardErrors.length, 0);
  assert.ok(checkTaskIndex(dir, { strict: true }).hardErrors.length > 0);
});
