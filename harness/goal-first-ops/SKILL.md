---
name: goal-first-ops
description: "按 project → features 管理 Goal First 目标档案，统一增删改查任务、接续并沉淀任务上下文；用户消息包含 GFT-{8位小写字母或数字} 任务标识时自动定位对应 task，无需显式调用。"
---

# Goal First OPS

以 **project → features** 组织。`feature` 是目标档案文件夹：目标记录、必要资料和过程保存在 `projects/<project>/features/<feature>/`，开发工程独立存放。读取、执行、核验后更新这个目标的既有材料，保持一个权威来源。分类依据见[目标模型](references/ops-model.md)。

## 开始前

1. 从技能目录或注册表解析本 Skill 的真实目录，作为唯一默认资料根。
2. 用户消息包含完整 GFT 任务标识时，优先按[任务标识与跨会话沉淀](references/task-identity.md)运行只读定位，直接进入原 task 和必要上级上下文。普通提及只读，不自动补 ID、写回或执行。没有 ID 时读 `projects/index.md`，按项目名或别名命中 project，再读 `projects/<project>/index.md` 找到 feature。新安装无索引时按空库处理，首次真实记录从[空索引模板](assets/projects-index.template.md)建立，不覆盖已有内容。
3. 先从 feature 的 `index.md` 找任务。查结论或状态时先读任务 L1，需要核对范围、执行授权或证据时沿路由按需读 L2。feature 可包含分任务；其目录本身就是 Goal First 的目标工作区，不再外套 `workspace/`。
4. 以当前用户指令、来源、版本、授权和实际证据复核记录。已有明确目标与执行授权继续有效；存储位置和记录维护不扩大业务权限。

## 任务增删改查与校验

收到任务层面的新增、查询、修改、移除或只读校验请求时，使用 [Task 操作](references/task-crud.md)中的 `scripts/tasks.mjs`（以及只读校验脚本 `scripts/check-task-index.mjs`）。以实际 feature 路径和任务 ID 或完整目录名定位：`get --index-only` 只读 L1 实现渐进加载，`check` 校验 `task/index.md` 规范、链接与 L0 分工且不自动修改历史档案。移除任务时调用 `delete`，它会将任务移出 Paws 扫描的 `tasks/` 并维护导航和历史链接。任务正文及历史保留在同一 feature。对新建或已迁移任务按目录名加 `--strict` 复核，整库巡检默认兼容历史。操作前沿用目标确认、完整草案与执行选择规则。

当项目小总管或执行会话需要按阶段自动拆解生成 `GFT-xxxxxxxx` 任务，或在上下文快爆时沉淀交接并换干净会话完成剩余工作，读取 [上下文溢出沉淀与接力协议](references/context-rollover.md)，通过 `scripts/rollover.mjs checkpoint|brief` 写入结构化交接块并生成接力简报；沉淀不改变未验证状态，也不扩大原授权。

## 目标内怎样保存

采用**「外紧内松」**的 L0 / L1 / L2 分层（完整骨架与护栏见[记录与写回协议](references/knowledge-schema.md#任务入口规范外紧内松)）：

- **L0（feature `index.md` 与可选 `tasks/index.md`）**：简短目标入口，只保留目标、阶段依赖和每条任务的一句话用途链接。共用工程位置和 Git 状态归项目入口；不手工复制各任务状态、覆盖率、版本号或长篇交付摘要。具体任务必须归入 feature 的 `tasks/`，单任务同样适用，按[任务归档与排序](references/ops-model.md#任务归档与排序)统一目录、标题和导航。
- **L1（`tasks/NN-.../index.md`）**：带结论和证据指针的薄导航。YAML 仅强制 `task_id` 与 `status`（不强制新增 `kind`）；正文遵循 7 个固定顺序标准槽位（`## 目标与范围` 含 `目标摘要：` 与 `## 渐进阅读路由` 始终必填，其余 5 槽按事实触发、无内容直接省略），控制正文体量与路由数量。Happy / Paws 的 `paws:delivery` 与 `paws:review` 属于机器协议层，不计入 7 槽位，勿与正文互替或手写覆盖。
- **L2（任务目录内其余文档与子目录）**：完全保持自由。核心报告、需求、重要过程、设计、原型、`IDEA.md`、`FAQ.md`、交付快照与验收证据按任务实际用途组织，不强制固定文件套餐；测试验收区分「单份验收报告 + 截图」轻量模式与「多轮 `测试验收/`」完整模式。
- 工程源码、依赖和构建工作目录放在 `projects/` 之外，目标引用工程。处于萌芽阶段的项目可使用共享私有临时仓，进入独立阶段后使用项目自己的 Git 仓库。按[项目工程的两个阶段](references/knowledge-schema.md#项目工程的两个阶段)和用户的存储约定落位。
  普通业务工程默认与 Skill 仓库分开；维护对象本身就是 Skill 仓库时沿用其既有工程位置，仍不把源码放进目标档案目录。

- 可复用做法、失败与修复：在对应报告或目标内文档更新，不另建平行的 operations、local 或本机实例索引。
- 不生成或依赖 `experience.local.md`、`instance.md`。本机路径和环境条件随所属目标记录；跨目标事实放项目入口，其他目标通过链接引用。

独立项目的 GitHub 仓库地址在项目 `index.md` 的 YAML frontmatter 中维护可选 `github_url`，由目标和任务引用。字段取值和更新要求见[记录与写回协议](references/knowledge-schema.md#github-仓库字段)。

完整职责和证据处理读[记录与写回协议](references/knowledge-schema.md)。必要的单 HTML、导出包或源码附件可作为标明版本的交付快照保留，不作为继续开发的位置；非开发目标不必建立工程。模板只是可选写法，不要求每个目标建立固定文件套餐。

## 日常维护与任务复盘

Goal First 的复盘整理能力使用原任务会话、过程与产物，沿用已有明确认可并绑定版本；状态与认可分开记录。Happy 展示原档案，不另建当前状态来源。任务 index 保留唯一 YAML status、交付块及带依据的复盘事件；修正进度可撤回。平时随任务事件维护，集中复盘支持整个项目或选中任务。只整理已有工作和列出缺口，不补做业务工作；具体读取当前安装 goal-first 的 references/retrospective.md，不在 OPS 复制另一套协议。

## 执行与接续

`goal-first` 负责目标确认、任务契约和明确执行选择；本 Skill 负责目标档案的组织、读取与持续维护。保留已有授权、任务状态和专业 Skill 的执行边界。任务状态按既有 Goal First 契约只在实际任务入口维护，项目总览链接它，不复制第二份状态表。

浏览器、发布和平台等领域能力继续遵循其对应 Skill/OPS；当前 feature 引用权威规则，保存自己的实际输入、结果与证据，不复制整套工具手册。

## 每轮收尾

仅凭 GFT 引用展开的跨会话问答默认只读；用户明确要求沉淀时，只把相关结论、方法或实际过程合入原 task 的适当文档，并维护导航。已获执行授权的任务继续按下方规则自动记录。ID、知识补充和讨论均不构成状态变更或新增执行授权。

复核本轮证据，按[写回协议](references/knowledge-schema.md)更新同一 feature 的报告、重要过程或方法，修正过时结论，并同步目标及项目导航。只记录影响目标、结论、接续或复用的重要真实变化；无新增时说明无需写回，不为每句对话增加文件。

迁移、文档检查、局部执行和完整业务成功分别陈述。没有对应成功证据，不刷新成功日期；作者自查不能代替用户对报告或设计的认可。报告实际更新位置和未完成项。

## 本机与迁移边界

`projects/` 连同索引、报告、过程、证据均只保留本机，由 Git 忽略；Git 维护 Skill 规则、模板和元数据。凭据、私钥、Token、Cookie、完整私有配置与无关日志不得写入目标档案；对外分享需另行确认实际内容范围并脱敏。

旧 `references/projects/`、`local/` 或 operations 路径若仍有历史消费者，只作为兼容跳转；新记录从 `projects/<project>/features/<feature>/` 进入，不恢复旧的本机经验层。移动后核对引用，保留真实历史与唯一实际目录。

## 安装时

安装或配置本 Skill 时读[全局触发提示词](references/global-agents-prompt.md)，按既有同范围授权或用户选择处理全局前置。普通使用不重复安装交互；复制文件不代表宿主已加载。
