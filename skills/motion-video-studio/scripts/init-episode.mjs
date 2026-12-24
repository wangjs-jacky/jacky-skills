// Initialize a Markdown-first single-episode workspace folder with checklists and objective lock files.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const getArg = (flag, fallback = '') => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};
const episodeDir = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--title' && args[args.indexOf(a) - 1] !== '--bias' && args[args.indexOf(a) - 1] !== '--series');
if (!episodeDir) {
  throw Error('Usage: node init-episode.mjs <EPISODE_DIR> [--title "本期主题"] [--bias balanced|comic|demo] [--series "Jackie"]');
}

const root = resolve(episodeDir);
const title = getArg('--title', '未命名新期');
const bias = getArg('--bias', 'balanced');
const series = getArg('--series', 'Jackie');
const today = new Date().toISOString().slice(0, 10);

const DEFAULT_STYLE_HEADER =
  'Warm hand-drawn editorial comic illustration, fine dark umber ink lines, soft cream textured paper background, gentle matte gouache and colored pencil shading, natural soft window light, muted sage green and maple wood accents, clean composition with clear subtitle safe area at bottom.';

const styleHeaderSha256 = createHash('sha256').update(DEFAULT_STYLE_HEADER).digest('hex');

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function writeIfMissing(relPath, content) {
  const full = join(root, relPath);
  if (await exists(full)) return false;
  await writeFile(full, content, 'utf8');
  return true;
}

const dirs = [
  '01-script',
  '02-storyboard',
  '03-assets/generated',
  '03-assets/recordings',
  '04-audio/raw',
  '04-audio/processed',
  '05-motion',
  '06-review/revisions',
];
for (const d of dirs) await mkdir(join(root, d), { recursive: true });

const files = {
  '00-episode.md': `---
title: ${title}
series: ${series}
created: ${today}
visual_bias: ${bias}
status: drafting-script
---

# 本期总控配置：${title}

> 原则：一切画面、配音和动效都为 \`01-script/03-oral-script.md\` 服务。软倾向不绑死 AI 创意，硬标准扣在单镜细节、画风锁和声音底噪上。

## 软倾向参数（可按本期需要随时调整）

| 项 | 本期设定 | 参考说明 |
|---|---|---|
| 画面倾向 | \`${bias}\` | \`comic\`（偏漫画故事）/ \`balanced\`（漫画+动效均衡）/ \`demo\`（偏真实录屏与动效） |
| 目标时长 | 3:20 – 4:30 | 对应口播约 1,200 – 1,650 字 |
| 目标语速 | 5.8 – 6.5 字/秒 | 短断句，每条字幕 ≤ 16 字（理想 9–12 字） |
| 切镜参考节奏 | 约 3.5 – 5.0 秒/镜 | 同一浅纸底内切换主体单元，快节奏但不累眼 |
| 角色资产版本 | 待核对（从系列画布读取） | 写明具体人物包与角色组名称 |
| 音色版本 | 待核对（Voice Material OPS） | 写明声音名称、版本号与参考 SHA-256 |
| 用字方案 | 标题字 / 阅读字待审分镜确认 | 随工程绑定真实字库与许可 |

## 三道人工确认关口

- [ ] **关口 1：口播定稿**（\`01-script/03-oral-script.md\` + \`04-script-checklist.md\`）—— 未过关不动分镜、不生图
- [ ] **关口 2：分镜两轮迭代通过**（\`02-storyboard/02-iter1-structure-check.md\` + \`04-iter2-three-questions.md\`）
- [ ] **关口 3：带声样段确认**（30–60 秒高难度代表段听声、看字、看动效）
`,

  '01-script/01-source-material.md': `# 原始资料与事实证据

把本期可用的原始素材、真实数据、实测结论、可展示的录屏/案例和不能编造的边界放在这里。

## 事实与数字来源
- 

## 本机可实录或可展示的真实证据
- 
`,

  '01-script/02-intent-and-beats.md': `# 强观点、钩子与情绪张弛设计

> 写口播稿前先立骨架。没有强观点和张弛节奏的稿子，画面做得再好观众也会划走。

## 1. 一句话核心强观点（观众看完带走什么收获）
- **目标观众**：
- **核心强观点 / 破局认知**：
- **看完能直接拿走的收获**：

## 2. 黄金 25 秒四连击（零寒暄，30 秒内进第一步）
1. **0:00–0:08 强反差事实 / 直戳痛点**：
2. **0:08–0:18 暴论 / 破局承诺**：
3. **0:18–0:26 路线图 + 降焦虑心锚**（例：“老规矩，资料和提示词已整理好…”）：

## 3. 先立认知（动手前的一句生活类比或破误区）
- 

## 4. 主干 3–4 个模块与张弛/包袱分布表

| 模块 | 预计时间 | 张（高密度干货/步骤/实证） | 弛（每 35–50s 一个包袱/自嘲/比喻/现场对比） |
|---|---|---|---|
| 模块 1 | 0:25–1:15 |  |  |
| 模块 2 | 1:15–2:05 |  |  |
| 模块 3 | 2:05–3:00 |  |  |
| 收束 | 3:00–3:30 | 一句行业判断/升华 | 6 秒极简收口 |
`,

  '01-script/03-oral-script.md': `# 口播定稿

> 执笔记录：标注子代理草案（优先 Gemini 写作助手）、主 Agent 事实核对与用户最终确认日期。
> 写法要求：口语短句、每句读出声顺口；用 \`[章: 名称]\` 标章节路标，用 \`[包袱]\` 标情绪喘息点，用 \`[重音]\` 标需要画面配合的词。

## 开场（0:00–0:25）


## 模块 1


## 模块 2


## 模块 3


## 收束
`,

  '01-script/04-script-checklist.md': `# 口播稿强制审核清单（关口 1）

未全部勾选通过前，不得进入分镜与生图阶段。

- [ ] **强观点立得住**：不是流水账说明书，有清晰判断、反常识或明确痛点破局
- [ ] **黄金 25 秒零废话**：没有寒暄自我介绍；前 8 秒出反差事实或痛点，30 秒前进入第一步
- [ ] **先立认知再讲步骤**：主干操作前有 1 句生活类比或破误区，听众先懂“为什么”
- [ ] **有张有弛（像小品有包袱）**：每 35–50 秒至少有 1 处情绪喘息、幽默自嘲、具象比喻或现场 A/B 对比；废话铺垫已删减
- [ ] **短句可上屏**：口语自然，拆字幕后单条 ≤ 16 字（理想 9–12 字），预计语速在 5.8–6.5 字/秒区间
- [ ] **事实可举证**：稿中所有数字、案例、操作承诺均能在 \`01-source-material.md\` 查到依据
- [ ] **用户明确确认定稿**：日期 ______ / 原话摘要 ______
`,

  '02-storyboard/01-plan-v1.md': `# 第 1 轮分镜草案（整体方向与工具路由）

> 先定整体节奏和每镜该调用什么本机工具/Skill，不急着抠死细节。
> 路由原则：痛点/比喻 → 漫画 A-roll（\`image-ops\`）；真实操作 → 真实录屏（\`recordings/\` / \`ego-browser\` / \`web-e2e\`，严禁假 UI 冒充）；结构/对比/数据 → 成熟动效组件（MotionHarness Pro / HyperFrames / \`frame-smith\` / \`openmotion\` / Shotcraft）；提示词 → 可编辑文档卡片。

| 镜号 | 对应口播原句 | 画面载体 | 本机工具/Skill 路由 | 画面简述 | 与下镜衔接 |
|---|---|---|---|---|---|
| S01 |  | 漫画 A-roll / 录屏 / 动效 B-roll / 章节卡 |  |  | 硬切 / J-cut / 元素承接 / 章节卡 |
`,

  '02-storyboard/02-iter1-structure-check.md': `# 强制第 1 轮迭代：整体结构审核清单

> 专治 AI 第一稿敷衍偷懒。先挑整体结构硬伤，改完再进第 2 轮逐镜抠细节。

- [ ] **服务口播**：每一镜都能直接对应口播稿里的某句核心意思，没有为塞满而加的废镜头
- [ ] **视觉节奏有呼吸**：A-roll（角色/漫画情绪）与 B-roll（录屏/动效/图解）交替出现，无超过 15 秒的纯枯燥静止画面
- [ ] **实录边界守住**：凡是口播教软件操作的镜头，已标明真实录屏来源或录制计划，没有用假模拟界面顶替
- [ ] **成熟动效优先**：复杂动效优先指向已有成熟组件/Skill，没有硬写简陋 PPT 动画
- [ ] **转场无模板重复**：同话题默认硬切或 J-cut；没有连续两处套同方向遮罩；转场不吞新字幕首帧
- [ ] **第 1 轮发现的问题与修订记录**：
  - 
`,

  '02-storyboard/03-storyboard-v2.md': `# 第 2 轮精修逐镜表

| 镜号 | 口播原句 | 画面载体 | 起始态 → 触发词与动作 → 稳定结果 | 素材/组件 ID | 预计秒数 | 衔接方式 |
|---|---|---|---|---|---:|---|
| S01 |  |  |  |  |  |  |
`,

  '02-storyboard/04-iter2-three-questions.md': `# 强制第 2 轮迭代：逐镜三问思考模板（防 AI 偷懒）

> 每一镜都必须独立回答以下 3 个问题。答不出具体答案或流于空话（如“增强视觉效果”），说明这一镜在凑数，必须重写设计。

| 镜号 | ① 这一镜当前想表达什么内容？ | ② 为什么要用这个设计（生图/录屏/哪个动效组件）？ | ③ 这个设计带给观众什么具体结果（理解或情绪变化）？ | 核验状态 |
|---|---|---|---|---|
| S01 |  |  |  | 待审 |
`,

  '02-storyboard/05-production-todo.md': `# 生产任务清单（拆自第 2 轮分镜）

## 1. 需新生成的漫画素材（走 \`03-assets/\` 风格锁）
- [ ] 镜号 / 场景与动作 / 是否多格姿态图 / 预计复用镜号

## 2. 需采集或裁段的真实录屏（走 \`03-assets/recordings/\`）
- [ ] 镜号 / 录制工具（本地实录 / \`ego-browser\` / \`web-e2e\`）/ 起始态 → 动作 → 停留结果

## 3. 直接复用的既有资产（角色包 / 历史图 / 文档卡）
- [ ] 镜号 / 资产路径或 ID

## 4. 需调用的成熟动效组件
- [ ] 镜号 / 组件来源（MotionHarness Pro / HyperFrames / \`frame-smith\` / Shotcraft）
`,

  '03-assets/style-lock.md': `# 本期漫画画风锁定规范

> 本文件与 \`style-lock.json\` 成对维护：本文件给人审阅，\`style-lock.json\` 供 \`scripts/audit-assets.mjs\` 自动校验哈希与色板一致性。

## 锁定角色与母图槽位
- **角色组**：待从系列画布填入（如「第八版成片 Jackie」或「松线全身 B」）
- **槽位 1（身份锁，必传）**：角色三视图 / 45° 母图（记录真实文件路径与 Image OPS ID）
- **槽位 2（画风色板锁，必传）**：本期画风母图
- **槽位 3（构图连续锁，同景/补图必传）**：同机位底图或上一镜尾帧

## 不可改动的风格锁定 Prompt 头
\`\`\`text
${DEFAULT_STYLE_HEADER}
\`\`\`
- **风格头 SHA-256**：\`${styleHeaderSha256}\`

## 4 段固定生图 Prompt 结构
1. **风格锁定头**：逐字复制上方固定段（机器校验 SHA-256，禁止补图时省略或改写）
2. **固定角色设定段**：发型、眼镜、耳机、服装主色、比例
3. **构图与材质模式**：明确区分「完整场景插画」与「透明底角色叠层（RGBA）」，严禁拿半身抠图直接贴纯色块充当完整场景
4. **仅允许变化的本镜变量**：动作、表情、道具状态、预留字幕安全区
`,

  '03-assets/style-lock.json':
    JSON.stringify(
      {
        series,
        styleHeader: DEFAULT_STYLE_HEADER,
        styleHeaderSha256,
        requiredIdentityRef: 'REPLACE_WITH_IDENTITY_REF_ID_OR_FILENAME',
        palette: {
          minWarmBiasRB: 4,
          maxWarmBiasRB: 65,
          minLuma: 135,
          maxLuma: 245,
          maxLumaDeviationFromBatch: 42,
        },
        minWidth: 1024,
        minHeight: 576,
      },
      null,
      2
    ) + '\n',

  '03-assets/prompt-ledger.md': `# 生图提示词与参考图账本

> 每生成一张新图即追加一行。\`scripts/audit-assets.mjs\` 会直接解析下表并逐张核验文件存在、风格头哈希、身份参考槽位、分辨率、色板偏移，并自动拼出 \`contact-sheet.jpg\`。

| 镜号 | 产出文件（相对 03-assets） | 模式 | 风格头 SHA-256 | 实传参考图槽位（按顺序） | Image OPS 资产 ID | 本镜变量摘要 |
|---|---|---|---|---|---|---|
`,

  '05-motion/brand-wrapper.md': `# 统一品牌外包装与用字规范

- **统一底板**：浅米纸纹品牌底（可含极淡系列水印）——保证漫画、录屏、大字、卡片视觉统一不跳戏
- **顶部进度条**：绿色步骤胶囊（例如 \`第一步 · 名称\`）与左上角镜号标识
- **常驻角色锚点**：左下角随人声包络晃动/张嘴的圆形 Q 弹头像（非角色主讲镜可开启）
- **字库绑定**：
  - 展示/章节标题字：（如站酷快乐体，随工程保留字体文件与 OFL 许可）
  - 字幕/界面阅读字：（如 Noto Sans SC，数字位宽固定防跳动）
`,

  '05-motion/components-map.md': `# 成熟动效组件出处登记

| 镜号 | 动效效果 | 来源（MotionHarness Pro / HyperFrames / frame-smith / Shotcraft） | 触发词与关键帧 | 许可/备注 |
|---|---|---|---|---|
`,

  '06-review/review-report.md': `# 成片客观验收与看片反馈

## 一、自动化客观体检汇总
- **声音体检**：见 \`04-audio/audio-qc.md\`（底噪 P05 ≤ -52 dBFS · SNR ≥ 32 dB · 句间 P90–P10 ≤ 2.0 dB · 真峰值 ≤ -1.5 dBTP）
- **画风与替换对账**：见 \`03-assets/style-audit.md\` + \`03-assets/contact-sheet.jpg\`（SHA-256 100% 覆盖、零漏换）
- **原创节奏自检**：全片均镜时长、单条字幕 ≤ 16 字、镜缝切点不吃字/无遮挡

## 二、原速带声看片反馈（用户原话）

| 轮次 | 镜号 / 时间码 | 用户原话 | 问题归属层（L1口播 / L2分镜 / L3生图 / L4声音 / L5动效） | 修订结果与 A/B 证据 |
|---|---|---|---|---|
`,

  '06-review/retrospective.md': `# 本期复盘与跨期沉淀

## 值得保留并写回系列画布的做法
- 

## 本期踩坑与下期避坑规则
- 
`,
};

const created = [];
const skipped = [];
for (const [rel, content] of Object.entries(files)) {
  if (await writeIfMissing(rel, content)) created.push(rel);
  else skipped.push(rel);
}
console.log(JSON.stringify({ episodeDir: root, createdCount: created.length, skippedCount: skipped.length, created }, null, 2));
