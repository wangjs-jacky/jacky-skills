---
name: create-ops
description: "创建 OPS 经验型 Skill，或把已有 Skill、功能和零散经验改造成 OPS：由用户确认分类主键与常用 operations，再建立渐进读取、按证据自动沉淀和安装时可选的全局前置规则。用于设计或改造经验库；日常操作由对应领域 OPS 执行。"
---

# Create OPS

**Update check (non-blocking).** At the start of a task, run `bash scripts/check-update.sh`.
It keeps a local daily marker and, at most once a day, reads the latest
create-ops version file from the repository's `main` branch. It uploads no task
content and stays silent when
offline or sandboxed. If it prints a newer-version line, relay it to the user and
continue with the task.

把用户反复做的少量事情组织为 **稳定分类主键 → operations**，让每次真实工作都能复用和修正经验。分类由人参与决定，执行和经验维护由 Agent 承担。

渐进读取以 **`index.md` 清单找清单，再找到具体内容** 为核心。分类与目录决定知识归属，索引提供稳定 ID、摘要、读取条件与下一层入口；先缩小候选，再按需读正文。Markdown 承载经验，优先用文件头 YAML 表达可检索元数据；AI 根据当前任务判断适用性、自主探索和维护经验。

## 先确定本次工作

- **新建**：明确服务对象、实际场景和可用执行工具，创建 `<target>-ops`。
- **改造**：保留现有能力、授权边界与证据，把散落经验归入稳定分类和 operations。先读[创建与迁移](references/creation-and-migration.md)。
- **补齐机制**：已有分类可复用时，直接补自动沉淀、索引、记录与日志规范或安装提示词，不重新设计整库。整理 `local`、任务状态与执行日志时读[记录与日志协议](references/recording-and-logs.md)，不把这些存储层当成新的领域分类。
- **活报告与方向校准**：要一眼审视某个 OPS 的经验密度、可信度、陈旧项与分类是否跑偏，或处理用户粘回的 OPS 校准包时，读[活报告与方向校准](references/live-report-calibration.md)并运行 `scripts/inspect-ops.mjs`。
- 普通业务操作交给对应 OPS；不要每次执行都重新进入创建流程。

使用当前环境提供的官方 `skill-creator` 完成 Skill 结构与元数据工作；按目录或安装注册表定位，不猜测 `plugin:skill` 的路径。不可用时说明并按本 Skill 的模板继续起草，不宣称已通过其校验。尊重仓库约定；没有指定位置时创建到当前 Agent 的可发现技能目录。

## 人参与的节点：确认分类

先读[分类设计](references/classification.md)，根据用户已讲清的场景给出一个具体方案：

1. 这个 OPS 服务什么范围，按什么主键分类，为什么它长期稳定。
2. 两三个真实 key 示例，以及每个 key 下用户常做的 operations。
3. key 的别名、合并与目录规则，索引怎样逐层找到内容；哪些属于共享事实，哪些只是本机实例。
4. 哪些变化自动沉淀，哪些变化需要重新确认分类。

用户已明确给出或确认这些内容时直接沿用，记录依据，不重复提问。仍有实质歧义时，用宿主交互工具或简短选项让用户选择；可以推荐，不能把沉默或默认选项当作确认。等待期间继续盘点和起草，但不落实依赖未确认分类的迁移。

默认建议：**首次确认分类标准和首批常用 operations；之后按已确认标准自动补充真实经验和同类操作。改变分类轴、拆并既有归属或扩展服务范围时再确认。** 用户要求更严格时，将“新增 key/operation 也要确认”写入目标 Skill。

把确认结果写入目标 Skill 的 `references/ops-model.md`，使用[分类决策模板](assets/ops-model.template.md)。分类目录是一份可维护的有限工作清单，只枚举用户实际要做的事，不预建平台全部能力。未验证的想法保留在模型清单中，不能冒充已验证 operation。

## 生成可以独立使用的 OPS

设计分类目录、索引、元数据或检索入口时，读[索引与渐进检索](references/indexing-and-retrieval.md)。沿用已有稳定身份；新条目创建时分配 ID 并进入父索引，按需保留可定位的章节标记。`use_when` / `avoid_when` 是跨领域的适用与避用条件示例，按实际场景选字段，不限定为图片用途。

按需展开以下模板；替换变量和说明文字，生成后不得依赖 `create-ops` 的安装位置：

| 产物 | 用途与来源 |
| --- | --- |
| `SKILL.md` | [运行入口模板](assets/ops-skill.template.md)：触发、读取、执行、写回、安装入口 |
| `references/ops-model.md` | 已确认的分类标准、首批操作与扩展边界 |
| `references/<collection>/index.md` | [索引模板](assets/index.template.md)：ID、摘要、读取条件与下一层链接 |
| `references/<collection>/<key>/index.md` | 对象共享事实、限制与 operation 清单；有真实分组需要时再加子索引 |
| 对象下 `operations/<operation>.md` | 一个可复用目标、前置条件、步骤、成功标准、坑与证据 |
| `references/knowledge-schema.md` | [知识与自动写回模板](assets/knowledge-schema.template.md)，按领域裁剪 |
| `references/global-agents-prompt.md` | [安装提示词模板](assets/global-agents-prompt.template.md)，填入具体触发范围 |
| `.gitignore` | 排除 `experience.local.md`、`*.local.*`、任意层级的 `local/` |
| 可选 `scripts/ensure-local.mjs` | 从[薄结构脚本](assets/ensure-local.mjs)复制；仅在采用就近日志的 OPS 中提供 |
| 可选 `ops-hooks.json` | [静态声明模板](assets/ops-hooks.template.json)：只为有明确工具信号的 OPS 增加共享分发器观测 |
| 可选 `references/hook-installation.md` | 从[独立安装说明](assets/hook-installation.template.md)复制；无 j-skills/Plugin 的机器也可按授权接入 |

`collection` 使用已确认分类的自然复数，如 `sites`、`capabilities`；`key` 在文件字段中使用 `site`、`capability` 等领域名称。不要为了统一模板强迫已有 OPS 改字段、迁目录或改变可信度状态。

出现真实私有数据时，沿用领域已有配置、素材库或 `local/` 记录。能按对象直接定位时直接读；需要别名、环境或特殊路径映射时才保留就近 `local/index.md` 小型索引，已有领域索引沿用其命名，不新增平铺的全量经验文件。先复用现有搜索与读取能力；库大或经常需要结构化筛选时，可提供 CLI，读取 YAML 等元数据后只返回候选 ID、摘要和定位，再精读命中项。代码工具只有在确有重复、确定性需求时添加，不要求每个 OPS 自带业务脚本。现有脚手架和校验器适用时保留；结构检查不等于业务成功，不为形式引入后台服务。

知识模板须包含私有配置/资源、本机档案、任务当前状态与轻量执行证据的边界、最小字段和更新方式。`local` 可以保存调用时间、实际提示词/输入、结果及验证依据；当前档案按主题更新，调用证据按次记录，同一调用选择一份权威来源。既有文件能承载时沿用；不要默认另建一组 `CURRENT`、`HISTORY`、`REPORT` 和日志文件。生成后的运行规则写入目标 OPS 自身的知识规范，不能依赖 create-ops 的安装路径。

没有既有权威记录可复用时，新日志就近放所属操作或主题目录的 `local/`，由同级 `index.md` 导航，不新增日志总索引。需要确定性准备目录时，将 `assets/ensure-local.mjs` 原样复制为目标 OPS 的 `scripts/ensure-local.mjs`；它只补缺失的索引、目录和忽略规则，已有索引和日志保持原样，不读取或校验日志正文。执行方首次启用时补充就近索引说明和必要的父索引入口，正文仍由执行方写入。

保留领域已有的唯一归属：Goal First 项目任务继续使用 `projects/.../features/.../`，不安装此 helper 或另建 local；素材库的运行溯源继续用原工具。Design、Image 等沿用现有 SOP/主题目录，不为脚本新造 operations 分类。

## 自动沉淀必须成为运行流程

生成的 OPS 要明确写出 **读取 → 当前证据复核 → 执行 → 对照成功标准 → 写回唯一归属 → 同步索引 → 报告**。完成、失败或中断都有写回判断，不能等用户再说“记一下”。

- 新知识落到相应对象或 operation；具体环境和原始证据位置留在 ignored 私有实例。
- 新增或修正经验时同步维护元数据和父索引，保留既有 ID；有生成目录或检索缓存时按其实际机制更新，不维护第二份经验正文。
- 只更新本次证据支持的结论。重复成功刷新对应验证日期；正文无变化时不复制相同步骤。
- 文档事实、源码推断、部分执行和完整验证分开；没有真实成功不得生成成功日期。
- 失效知识要修正或降级，保留必要历史证据，避免累积矛盾。
- 没有可复用新事实时说明本次无新增；不能用这句话跳过重复成功的验证日期维护。
- 写入失败、只读安装或校验未通过时，明确说明未沉淀；可以给出补丁，不能报告已经保存。

这是一份约束 Agent 行为的工作协议。文件复制不会自动执行它；可选 Hook 增强只提供观测或提醒，不得把“自动沉淀”描述为后台监控、真实采用或工具拦截保证。

## 可选的共享 Hook 增强

为高频且有确定工具信号的 OPS 添加观测时，读[运行时与安装协议](references/hook-runtime.md)。每个 OPS 只携带静态声明，共享运行时为一个零依赖 Node.js 文件，默认 `observe`；不要求 j-skills 或宿主 Plugin，不批量改变其他 OPS。

安装器 `node scripts/install-hooks.mjs --host codex` 默认只展示变更；已有同范围授权或用户看过具体变更并同意后才加 `--apply`。用 `node scripts/export-hook-kit.mjs --output <新目录>` 分发可独立使用的离线安装包。已有运行时可自动发现声明，缺失或拒绝增强不阻塞普通安装。保留现有全局前置规则，区分配置保存、宿主信任/加载与真实事件；v1 不实现 guard、语义判定或自动续接。

## 活报告与方向校准

所有目标 OPS 的知识正文保持 Markdown，不在目标 OPS 仓库内塞入活报告的前端代码；可选的 Hook JSON 是机器读取声明，共享运行时仍由独立安装包提供。统一在本 Skill 内运行零依赖扫描器：

```bash
node scripts/inspect-ops.mjs <target-ops-dir> [--output <rel-or-abs-html>] [--json]
```

默认输出到 `<target-ops-dir>/local/ops-report.html`（若 `local/` 不存在则自动创建，不修改目标 OPS 任何已跟踪文件，也不抓取 `local/` 私有正文）。活报告聚合健康概览 KPI、分类边界与密度热力分布、可筛选经验卡片及原位方向纠偏浮卡；用户复制「OPS 校准包」回对话后，AI 按[活报告与方向校准](references/live-report-calibration.md)写回 `references/ops-model.md` / `references/` 并将精确 SHA-256 消费回执记入 `<target-ops-dir>/local/calibration-receipts.json`，再重新生成活报告完成闭环。

## 安装时建议全局前置

读取[安装与全局触发](references/installation.md)，为每个产出的 OPS 生成可直接分发的安装 Agent 提示词，并在其 `SKILL.md` 顶部提供入口。

核心句式：**无论当前使用哪个技能，只要任务涉及〔明确范围〕，都必须先读取〔目标 OPS〕，并遵循对应分类及 operation。**

安装 Agent 展示完整规则、真实全局文件和生效范围，获得明确授权后合并；已有等价授权就复用。用户仅授权创建或安装 Skill，不等于授权修改全局指令。拒绝或无答复不阻塞正常安装，不在日常使用时重复询问。

安装收尾必须按 `references/installation.md` 逐项核对全局前置状态；已有同范围授权时自动补全并读回，不以提示词已生成代替规则已写入。

## 交付

说明实际创建或改造位置、已确认的分类、自动写回规则，以及全局提示词是“已生成”还是“已授权写入”。给一个可直接使用的调用例子。按当前授权和环境允许的检查完成结构、链接、私密信息与迁移引用核对；未执行的检查明确说明。

保留用户其他改动。自动沉淀不授予部署、付费、删数据、提交或推送权限；涉及 Cloudflare 时继续遵循对应 OPS 的禁止轮询约束，不把单一领域规则机械推广到无关领域。
