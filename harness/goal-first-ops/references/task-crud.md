# Task 操作

用户要在 Goal First 工作区新增、查询、修改、移除或校验任务时，从已安装的 Goal First OPS 根目录调用以下命令。用真实 feature 路径替换 `FEATURE`，路径有空格时保留引号。

| 用户意图 | 命令 | 结果 |
| --- | --- | --- |
| 列表 | `node scripts/tasks.mjs list "$FEATURE"` | 读取活动和历史任务，返回 `archived`、状态、路径和已有 ID |
| 查看任务（完整） | `node scripts/tasks.mjs get "$FEATURE" GFT-xxxxxxxx` | 返回实际 `index` 和 `prompt`（旧档案缺 Prompt 时返回 `null`），默认结构不变 |
| 查看任务（仅 L1） | `node scripts/tasks.mjs get "$FEATURE" GFT-xxxxxxxx --index-only` | 仅读取 `index.md`（不加载 `PROMPT.md`），返回 `indexOnly: true` 实现真渐进加载 |
| 添加任务 | `node scripts/tasks.mjs create "$FEATURE" "09-中文任务名" /path/input.json` | 在 `tasks/` 创建下一个编号，按新 L1 骨架生成含 `## 目标与范围`（`目标摘要：`）和 `## 渐进阅读路由` 表的 `index.md`，同步 `PROMPT.md` 和 feature 导航，初始状态为 `pending` |
| 修改任务 | `node scripts/tasks.mjs update "$FEATURE" GFT-xxxxxxxx /path/input.json` | 更新现有任务的状态、摘要或 Prompt，保留身份与目录；兼容旧格式，检测到多份 `目标摘要：` 时报错拒绝盲写 |
| 移除任务 | `node scripts/tasks.mjs delete "$FEATURE" GFT-xxxxxxxx` | 把目录移到 feature 的 `archive/`，改写 feature 内 Markdown 和项目首页中的可解析相对链接，保留记录和产物 |
| 只读校验（Feature） | `node scripts/tasks.mjs check "$FEATURE" [GFT-xxxxxxxx] [--strict] [--format text]` | 只读扫描 L0 与 L1，区分硬错误、软警告与历史温和诊断；零写入 |
| 只读校验（独立入口） | `node scripts/check-task-index.mjs <task\|feature\|library> [任务名或GFT-ID] [--strict] [--format text]` | 可直接扫描单个任务、任意独立/Obsidian 工作区 feature 或整库，不要求存在 `problem.md` |

## 输入与兼容规则

- 查询、修改、移除与校验也可传完整任务目录名（如 `09-中文任务名`）。
- `get --index-only` 按目录名时仅打开匹配的 L1，按 ID 时读取候选 L1 核对唯一性。两种方式都不打开 Prompt 或其他 L2 文件，旧库缺少 `problem.md` 也可使用。执行前仍须核实完整契约和授权来源。
- 用 goal-first 初始化的新工作区首次 `create` 时自动建立 feature `index.md`，链接 `problem.md` 和首个任务。已有总览保留原文，只追加以任务动作命名的链接。
- 新增输入是临时 JSON，包含单行 `summary` 和已按本地模板写完的 `prompt` 全文；生成的 `index.md` 包含 2 个始终必填槽位（`## 目标与范围` 含 `目标摘要：`、`## 渐进阅读路由` 仅链接 `PROMPT.md`），其余 5 个槽位随真实成果按需补充（见[任务入口规范](knowledge-schema.md#任务入口规范外紧内松)）。
- 修改输入按需提供 `status`、`summary`、`prompt`。任何更新都会先核对正文摘要和 Paws 块。发现冲突或损坏先停止，保持原件。更新 `summary` 时优先原位替换唯一的 `目标摘要：` 行；若缺失则优先写入 `## 目标与范围` 下（旧格式无该章节时写在一级标题下）；若检测到多份 `目标摘要：` 则直接报错提示冲突，不盲目追加或覆盖。
- 命令默认输出 JSON，出错（或 `check` 存在硬错误）时返回非零退出码。旧版任务先用 `get` 核对，再根据真实契约修改。

## 只读校验护栏分级

`check` 与 `scripts/check-task-index.mjs` 全程只读，**绝不自动修改状态、补写 GFT ID 或改写历史档案**：

- **工作区模板**。整份 feature 扫描会对已有 `templates/task-index.template.md` 单独返回 `template.needsRefresh` 和差异原因，仅核对初始骨架，不把模板当真实任务、不追查模板里的相对路径、不计入任务错误数。缺少模板时省略该结果。保留既有定制内容，不自动覆盖。\n- **历史巡检**。默认按可观察的结构识别。出现“渐进阅读路由”、至少两个标准槽位，或有效 GFT ID 配合“目标与范围”下的摘要时按新规范检查。已知历史状态（如 `completed`、`implemented`）仍按旧档处理。无 ID 字段且只有零散同名章节时归旧档，已具备目标段摘要和路由的新骨架缺 ID 则报错。旧版结构、无索引的编号目录只提示缺口，旧档的断链、摘要冲突和坏块也会列出。兼容不等于可以覆盖冲突。无法解析的未闭合 YAML 仍会报错。
- **新任务或已迁移任务**。用 `node scripts/tasks.mjs check "$FEATURE" "NN-任务名" --strict` 复核。严格模式不猜测年代，即使误删全部标准章节也能检出。选择任务时只报告该任务，整库查重仍以完整扫描为准。检查 L0 时省略任务选择器。
- **硬错误**。标准任务缺少入口、身份或状态非法、重复身份或摘要、一级标题与目录不符、必填槽位缺失、任务内 Markdown 相对链接断链、已识别的 Paws 块边界损坏或复盘 JSON 不可解析。目标与范围必须含唯一的行首 `目标摘要：`。`review` 和 `done` 还需当前结论与交付，`blocked` 还需剩余缺口与下一步。
- **软警告**。检查槽位乱序、重复、非标准标题、空章节、判断超过 3 条、缺验证边界或恢复条件、多个“最新”、路由表缺表头或契约入口、绝对路径，以及 L0 重复状态、覆盖率或版本。正文超过约 60 行或 1,200 可见字符时移出明细，路由超过 8 项时改用子索引。YAML、机器块及链接目标不占正文预算。
- **人工复核**。词语匹配只能提示风险。核对结论是否有真实证据，任务内缺口与独立后续是否分开，轻量或多轮验收是否适合该任务。校验不联网，不验证外部 URL、页内锚点或报告内容，不代表已完成验收。

## 授权与归档边界

新增先复核目标确认，生成的草案仍需展示并等待用户选择执行。范围实质变更需要重新审阅。用户请求停止跟进或从当前列表移除时，使用可逆归档。永久清理档案需要明确授权。归档后运行 `list` 核对该任务的 `archived` 和路径；Paws 按 `tasks/` 实际入口显示任务，项目页断线时应区分后台结果和界面刷新情况。历史对话中的绝对路径可能需要用返回的新路径查询。
