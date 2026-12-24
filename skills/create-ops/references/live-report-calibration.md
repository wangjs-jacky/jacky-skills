---
id: create-ops.live-report-calibration
title: OPS 活报告与方向校准
summary: 零污染扫描任意 OPS 的纯 Markdown 经验库，生成单文件离线活报告，并通过原位方向纠偏与 SHA-256 消费回执闭环反哺沉淀。
use_when:
  - 需要一眼看清某个 OPS 的经验密度、可信度占比、陈旧/未验证提醒与分类边界是否跑偏。
  - 用户要求检查 OPS 健康度、生成活报告、做方向校准，或把纠偏清单反哺写回目标 OPS。
avoid_when:
  - 普通业务执行应直接读取对应 OPS 的索引与 operation，不要先跑活报告替代业务操作。
  - 不要把活报告脚本或前端代码复制进目标 OPS 仓库；工具统一保留在 create-ops/scripts/。
---

# OPS 活报告与方向校准

OPS Skill 保持 **100% 纯 Markdown**，不在每个目标 OPS 仓库内塞入前端代码或报告模板。扫描与离线活报告生成工具统一由 `create-ops` 提供：

- 主入口：`scripts/inspect-ops.mjs`
- 离线 HTML 渲染：`scripts/render-ops-report.mjs`

## 零污染原则

1. **只读扫描**：`inspect-ops.mjs` 只读取目标 OPS 的 `SKILL.md`、`references/ops-model.md`、`references/**/index.md`、`references/**/operations/*.md`（兼容 `capabilities`、`sites`、`platforms`、`scenarios`、`scenes`、`projects` 等任意集合名称，也兼容 `web-knowledge-ops` 的 `projects/*/index.md` 与 `wk-project` JSON 块）。
2. **隐私隔离**：自动跳过目标 OPS 中的 `local/` 目录与 `*.local.*` 文件正文，不把私有实例或凭据带入共享报告。
3. **不污染 Git 跟踪文件**：默认输出到 `<target-ops-dir>/local/ops-report.html`（`local/` 不存在时自动创建），绝不修改目标 OPS 的 `.gitignore` 或任何已跟踪文件。

## CLI 用法

在 `skills/create-ops` 目录或使用绝对路径执行（原生 Node ESM，零 npm 依赖）：

```bash
# 默认生成到 <target-ops-dir>/local/ops-report.html
node scripts/inspect-ops.mjs /path/to/target-ops

# 指定自定义输出路径（相对或绝对路径）
node scripts/inspect-ops.mjs /path/to/target-ops --output ./tmp/report.html

# 仅输出结构化 JSON（供检索、审计或自动化脚本消费）
node scripts/inspect-ops.mjs /path/to/target-ops --json

# 可选：指定自定义消费回执文件或基准日期（默认读取 <target-ops-dir>/local/calibration-receipts.json）
node scripts/inspect-ops.mjs /path/to/target-ops --receipts /path/to/receipts.json --today 2026-12-04
```

## 活报告三层透视面板

打开生成的单文件离线 HTML（支持直接 `file://` 打开，零外部网络请求，支持浅/暗双主题）：

1. **顶部健康概览 KPI**：
   - 总条目 / Operation 规模与分类键数量；
   - `verified` vs `partial` vs `documented`（及 `deprecated`）占比进度条；
   - 未验证与陈旧（默认超过 45 天未复核）提醒，点击可直接联动筛选下方卡片；
   - 最近验证日期 5 档分布（`≤7d`、`8-30d`、`31-90d`、`>90d`、`未验`）。
2. **分类轴与沉淀方向**：
   - 展示 `references/ops-model.md` 的边界说明与扩展策略（若缺失则显式告警，并支持直接标注整体方向纠偏）；
   - 展示各分类键下已落地的 operation 密度分布与标签（`肥大` / `均衡` / `稀疏` / `空白`），一眼识别哪块过度堆积、哪块仍为空白。
3. **可筛选经验全景卡片**：
   - 支持按关键词、条目类型（Operations / 索引与项目）、分类键、可信度与「已标纠偏」筛选；
   - 卡片展示标题、相对文件路径、ID、可信度徽章、摘要、`use_when` / `avoid_when`（或已提取的适用/避用与坑线索）、最近验证日期，以及可展开的正文要点。

## 原位方向纠偏与自沉淀闭环

活报告内置 **极简磨砂玻璃浮卡**（无背景遮罩、可拖动、输入框置顶、底部单行紧凑标签微栏），支持两种触发方式：

- 点击任意经验卡片右上角「**✦ 标纠偏**」，或点击分类边界区的「**✦ 标方向纠偏**」；
- 在任意卡片正文、展开要点或 `ops-model.md` 原文节选中直接**划词**，点击浮现的「**✦ 划词纠偏**」。

四类 OPS 方向校准语义标签：

| 标签 | 适用含义 | 建议写回目标 |
| --- | --- | --- |
| `🧭 方向偏了 / 别往这沉淀` | 当前经验偏离 OPS 核心范围或分类轴 | 更新 `references/ops-model.md` 边界与排除规则，清理/迁移错放条目 |
| `✂️ 太死板 / 降级或删掉` | 规则过于机械、过时或限制过度 | 修改、降级可信度或删除对应 `references/...` 文件并同步父 `index.md` |
| `🧩 缺关键场景 / 补 operation` | 高频真实场景缺失或覆盖不全 | 在对应分类下补建或规划 `operations/<slug>.md`（未实证前如实标 `documented`） |
| `📌 很准 / 升为长期红线` | 经实践验证的高价值硬约束 | 提炼写入 `references/ops-model.md` / `SKILL.md` 长期红线与对象索引 |

### 精确修订与回执消费协议

1. **按 OPS 隔离持久化**：纠偏记录保存在浏览器 `localStorage` 中，命名空间按目标 OPS 身份哈希隔离（`ops-calibrator::v1::<opsKey>::*`），不同 OPS 互不干扰。
2. **不可变 SHA-256 修订**：每次保存或修订都会生成不可变记录，并基于规范化 JSON 计算 `contentHash`（纯 JS 同步 SHA-256，在 `file://` 下离线可用），形成唯一四元组：
   `opsId + calibrationId + revision + contentHash`。
3. **一键复制校准包**：点击顶部或抽屉内的「**📋 复制 OPS 校准包**」，生成结构化 Markdown（包含目标 OPS 路径、精确 `references/` 文件路径、条目 ID、四元组、划词原句、用户原话以及写回与回执模板），直接粘贴回对话交给 AI。
4. **AI 反哺写回与回执核销**：
   - AI 按纠偏指令修改目标 OPS 的 `references/ops-model.md` 与具体 `references/` 文件；
   - 仅对**已完整落盘处理**的条目，将对应回执写入 `<target-ops-dir>/local/calibration-receipts.json`（严格匹配四元组 `opsId + calibrationId + revision + contentHash`）；
   - 重新运行 `node scripts/inspect-ops.mjs <target-ops-dir>` 刷新活报告。重新打开后，已核销条目自动转入「已消费回执」，不再重复出现在待处理校准包中；若用户对已核销条目再次修订，会生成 `revision + 1` 与新 `contentHash`，自动重新进入待处理队列。
