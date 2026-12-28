# 项目与目标的组织模型

## 已确认分类

- 用户于 2026-10-18 明确纠正：`experience.local.md` 这个经验层不要；原本想要的是 **project → features**，feature 就是一个目标文件夹，全部内容和过程都放在该目标中。该指令取代此前 project → operations 与独立本机实例的存储约定。
- `project` 是持续维护的项目、产品或研究对象；设备、分支、版本和会话不另建项目。
- `feature` 是用户要完成的一个目标，可包含多个 task。它承载核心报告、目标确认、过程、必要资料、交付快照、证据及可复用方法，不是开发工程仓库，也不是单纯的经验摘要。
- 唯一默认位置是本 Skill 实际目录下 `projects/<project>/features/<feature>/`。feature 目录本身就是目标工作区，不再增加 workspace 层。
- 项目与目标沿用明确名称或稳定 key；旧名称不为统一格式而强制改写。所有本机项目内容都由 Git 忽略。

## 真实目标示例

- project = kami；feature = create-and-verify-demo-gallery：用真实材料查看 Kami 效果、形成核心报告，既有五个任务属于该目标的分任务。
- project = mac-ops；feature = compare-control-plane-topologies：比较实际控制路径，保留选择依据及条件。
- project = relationship-advisor；feature = publish-api-default：记录该目标的前置、实施、结果和证据。

示例引用当前真实内容，不自动授权新增执行。

## 唯一归属

| 内容 | 位置 |
| --- | --- |
| 项目导航 | projects/index.md |
| 项目共用背景、约束、目标导航 | projects/<project>/index.md |
| 一个目标的档案、必要资料和过程 | projects/<project>/features/<feature>/ |
| 目标薄总览（L0：目标、阶段依赖、一句话任务链接） | feature `index.md` 与可选 `tasks/index.md`（不复制任务状态/覆盖率/版本号/长篇交付摘要） |
| 单个任务的薄导航（L1：YAML 身份/状态 + 7 槽位摘要与路由） | `tasks/NN-中文任务名/index.md`（详见[任务入口规范](knowledge-schema.md#任务入口规范外紧内松)） |
| 单个任务的详证、方案、过程与验收（L2：自由组织） | `tasks/NN-中文任务名/` 内其余文档与子目录 |
| 持续开发的源码、依赖、构建与 Git 仓库 | 目标档案之外，按[项目工程的两个阶段](knowledge-schema.md#项目工程的两个阶段)落位并由项目入口引用 |
| 该目标的机器路径、环境、来源和失败记录 | 同一 feature 或所属任务的相关文档 |

原始档案与复用方法在目标内按用途组织，不再维护平行的 local、instance 或 experience 索引。同一事实只保留一个当前权威来源；其他目标用链接引用。

## 任务归档与排序

具体任务必须使用目标工作区的 `tasks/NN-中文任务名/`，如 `tasks/01-比较方案/`。目录名与 `index.md`、`PROMPT.md` 的一级标题使用同一编号和任务名，标题统一为 `NN · 中文任务名`。任务名写清具体动作或交付，保留必要技术专名，至少两位编号，从 01 起在同一 feature 内唯一递增。已有编号及 GFT ID 持久保留。

feature 的 `index.md`（及可选的 `tasks/index.md`）作为 L0 薄总览，只按实际阶段列出任务入口、标明已知前置、可并行项、下一步条件与一句话用途链接；**不在 L0 重复维护任务状态、覆盖率、版本号或长篇交付摘要**。如有 `tasks/index.md`，可由 feature 入口链接该表，避免两处逐条抄写。任务用途用动作或预期结果概括，执行以这些依赖和用户授权为准。单个任务也必须放在 `tasks/`，独立执行、交付或验收的工作须有自己的任务入口，遵循[任务入口规范（外紧内松）](knowledge-schema.md#任务入口规范外紧内松)，任务专属报告和证据归该任务，共用材料可留在 feature。

写回时按[校验分级](task-crud.md#只读校验护栏分级)区分新任务与历史巡检。检查任务是否落在 `tasks/`、编号是否唯一、标题是否一致、L1 槽位与相对链接是否健康、导航和旧引用是否可达（可运行只读校验 `scripts/tasks.mjs check` 或 `scripts/check-task-index.mjs`）。撤下的历史任务由 [Task 操作](task-crud.md) 移入同一 feature 的 `archive/`，保留原状态、ID 和授权。只有实际存在的契约才链接。对需要兼容的旧入口保留跳转，真实任务目录只保留一份。

## 演进和授权

用户已经确认的项目、目标和执行选择直接复用。按既有目标补充真实内容、修正结论和链接不重复确认；分类轴实质变化、合并不明归属或扩大业务范围时才再次核对。

知识记录不授予新增业务执行、全局安装、发布、付费、删除或服务中断权限。改变存储结构不重写历史成功日期，不将迁移当作业务验证。

2026-10-16 的 project → operations 是历史约定；其已存在内容在本次迁移中保留来源与证据，按当前目标归位，不能据此恢复旧分类为默认。
