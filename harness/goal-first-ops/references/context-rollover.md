# 任务自动拆解与上下文溢出沉淀接力（Context Rollover）

当「项目小总管」或执行会话在一个目标下推进多阶段工作（例如多模型研发：**Gemini 写方案 → Codex 审 → Gemini 归纳 → 后端 Codex / 前端 Gemini → 验收与发布**，或分阶段创作：**15s 样板 → 提炼经验与避坑 → 剩余片段续作**），并且对话上下文接近上限时，使用本协议完成**无损沉淀与换干净会话接力**。

## 1. 拆解需求并生成真实 GFT Task

1. 先按 `goal-first` 第 1 步确认用户目标、工程根目录（与档案目录分离）及边界；先展示极简 3 行分工计划对齐方向，**注意 3 行计划仅用于对齐拆解方案，不等于执行授权**。
2. 获得拆解确认后，调用 `node scripts/tasks.mjs create "$FEATURE" "NN-中文任务名" /path/input.json` 为各可验收阶段生成真实任务目录与稳定 `GFT-xxxxxxxx` 标识。
   - 多模型研发常见任务链示例：`01-方案设计与评审`、`02-后端实现`、`03-前端实现`、`04-标准验收与发布`。
   - 每个任务的 `PROMPT.md` 必须写清**独立工程执行目录**、**本任务档案记录目录**、推荐模型/角色、前置依赖与可观察验收标准。
3. **展示完整 `PROMPT.md` 正文后停轮，单独选择执行**：生成任务后，向用户完整展示每个 `GFT-xxxxxxxx` 任务的 `PROMPT.md` 正文（含目标、目录边界、交付物与验收标准）并**结束本轮等待用户单独选择要执行的任务与启动方式**；获得明确执行授权后，仅在已授权范围内按依赖推进，不得擅自扩大到未授权任务或自动合并 PR / 发布上线。

## 2. 上下文快爆时的「沉淀回 Task → 换干净会话接力」

### 何时触发

- 当前会话上下文占用逼近阈值（例如持续多轮长工具输出后超过 70%–75%，或出现重复遗忘早先约束迹象）；
- 当前任务需要跨模型交接（如方案阶段从 Gemini 切 Codex 审稿再回 Gemini，或进入下一阶段执行）；
- 工人会话完成本阶段子目标，需要把剩余步骤留给新的干净会话收尾。

### 沉淀命令与读回命令

从已安装的 `goal-first-ops` 根目录执行（零网络请求、不改 `task_id` 与 `status`、不扩大授权）：

| 动作 | 命令 | 说明 |
| --- | --- | --- |
| 写入上下文交接沉淀 | `node scripts/rollover.mjs checkpoint "$FEATURE" GFT-xxxxxxxx /path/rollover.json` | 校验活跃任务后，通过内核排他创建把不可变交接记录写入 `<task>/rollovers/<key>.md`（**绝不改写 `index.md`、`PROGRESS.md`、`task_id` 与 `status`**，杜绝与 Paws 编辑器并发写覆盖），并返回给新会话的精简接力简报 |
| 生成只读接力简报 | `node scripts/rollover.mjs brief "$FEATURE" GFT-xxxxxxxx` | 只读解析该任务最新 `index.md`、`PROMPT.md` 与 `<task>/rollovers/`（兼容旧版 `PROGRESS.md`）中最近一次含实质剩余步骤的交接沉淀，输出可直接喂给新干净会话的接续 Prompt |

`rollover.json` 字段约定：

```json
{
  "reason": "上下文接近上限，准备换干净会话完成最后收尾",
  "branch": "feat/project-steward-v1",
  "completed": ["已完成后端 RPC 与单测（12/12 通过）"],
  "artifacts": ["packages/happy-cli/src/modules/goalBoard/projectService.ts"],
  "pitfalls": ["不要把 Goal First 档案目录当工程目录派生 worktree"],
  "remaining": ["补完前端模板弹窗与 ginghamDark 主题单测", "跑全量 typecheck 与审稿"],
  "authorizationRef": "用户于主聊天确认执行本批任务；未授权自动合并 PR 或上线",
  "nextModel": "Antigravity (Gemini)"
}
```

- 必填：`reason`（非空单行字符串）、`remaining`（至少 1 条精确剩余步骤，非空字符串数组）。
- 选填：`completed`、`artifacts`、`pitfalls`、`branch`、`authorizationRef`、`nextModel`。

### 严格红线

1. **只沉淀权威事实，不搬运垃圾聊天**：只记录已核实进展、改动路径/分支/提交、踩坑禁令与精确剩余步骤，不粘贴整段冗余对话或无关日志。
2. **绝不伪造状态与越权**：写入交接沉淀**不会**把 `status` 改为 `done`，也不会凭空新增执行/发布/付费授权；仍未验证的项必须留在 `remaining`。
3. **脱敏边界**：绝不写入密码、Token、Cookie、私钥或私有凭据。

## 3. 新干净会话如何接手完成最后内容

1. 小总管或用户开启全新的干净会话，传入 `brief` 返回的接力简报（含稳定 `GFT-xxxxxxxx`）。
2. 新会话先运行 `node <ops-root>/scripts/task-id.mjs resolve GFT-xxxxxxxx` 定位真实目录，读取 `index.md`、`PROMPT.md` 与 `<task>/rollovers/`（兼容旧版 `PROGRESS.md`）中经校验的最新「上下文交接沉淀」记录。
3. 核对原执行授权仍适用后，从 `remaining` 第一条满血上下文接着做完最后内容，并在验证通过后按 `goal-first-ops` 正常流程写回最终产物与更新状态。
