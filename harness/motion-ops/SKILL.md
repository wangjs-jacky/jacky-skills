---
name: motion-ops
description: "诊断网页交互问题，判断何时值得加动效、何时用静态反馈。按图片、导航、按钮等场景查选用与避用条件，为新页面、已有页面或明确参考选择并适配交互。"
---

# motion-ops

把已有案例变成当前页面可用的交互。分别判断**方案是否解决需求**与**现有代码可以复用多少**；由AI承担适配，保留用户在意的行为、视觉特征和原有业务。

本目录是当前唯一维护源，统一使用 `motion-ops`；旧 Interaction 入口和本次迁移备份已按用户明确要求删除。安装或配置时读[全局前置建议](references/global-agents-prompt.md)，普通任务直接按下面的路径使用。

## 从需求进入

接受「帮我看看这个页面的图片交互还能怎么改」这样的请求。用户可以只给页面、代码或录屏和想改善的大方向。先用已有材料走查一个主要动作，定位哪一步的反馈、状态或返回关系值得改善，再由 Agent 形成检索目的。已有页面入口时直接核实，缺入口且影响诊断时只问从哪里看。

按[需求与候选判断](references/selection.md)核对起止状态、返回关系、输入方式和内容约束。先判断静态样式、文案或状态是否足够，再说明动效能帮助用户看懂什么、何时触发和应避开的场景。

按意图进入[三条工作路径](references/routes.md)：

| 请求 | 路径 |
| --- | --- |
| 创建新页面或明确重做结构 | 新页面：从内容与操作安排动效组合，常规页面搭建沿用当前开发流程 |
| 诊断或改善已有页面 | 核对当前行为，定位原因；用户只要诊断时交付判断，要求改动时再适配 |
| 要实现某个明确参考效果 | 参考：提取指定特征、匹配案例，再衔接新页面或优化路径 |

参考仅表达风格偏好时，仍按页面任务分流。不让用户重复提供已知上下文或逐项批准所有动效。

## 找到可用方案

定位本Skill目录；命令在该目录执行，或使用脚本的完整路径。脚本仅用Node内置模块，支持在任意工作目录调用。

```sh
node scripts/search.mjs --scene image-media --query '查看细节 返回原位'
node scripts/search.mjs --scene image-media --intent compare
node scripts/search.mjs --id first-03
node scripts/search.mjs --kind guide --state network-loading
node scripts/search.mjs --kind source --state network-loading --motion spinning
node scripts/search.mjs --kind source --query 'React Bits'
```

从[场景清单](references/scenes/index.md)定位场景，再用该场景的索引按问题选 operation 或效果卡。还说不清卡点时，先按[页面问题](references/components.md)隔离现象。已知案例 ID 时直接检索，候选太多时加场景和目的词。选中后读方法卡的适用条件、核心和失败边界；有适配指南时再核对明确的避用条件。检索仅召回候选，场景归属、排序和原例验证各自不能替代目标页面判断。

高频案例有[具体适配说明](references/adaptations/index.md)，包括适用、避用和接入条件。其余案例从方法卡核对适用范围和失败边界。诊断和选型只需文档与检索目录；实施时按[素材与演示依赖](references/asset-usage.md)和[迁移与组合](references/adaptation.md)读取所选代码及其依赖。原例验证只支持记录中的范围。

处理 loading、spinner、网络等待或 Thinking 时，先按业务状态检索独立指南，读[加载反馈选型](references/adaptations/loading-feedback.md)，区分网络读取、模型思考和可测进度。用户给出组件库/网站，或需要更多候选时，用 `--kind source` 按[元数据字段](references/reference-metadata.md)筛来源，再从[来源网站索引](references/sources/index.md)按需到官网查看当前效果与源码。网站档案只保存入口、特点、筛选标签和边界；候选效果在实际选用后再补场景记录，不要求整库安装或一次导入全部效果。搜索默认查 effect，guide/source 单独检索；业务状态、运动方式、组件 API 状态和知识验证 status 分开判断。

## 判断怎么迁移

选定案例后，写清它在本任务中的核心、可变表现、素材条件与宿主约束。核心包括必要的视觉特征；材质、光影和运动节奏不一定能删去。参考源码是具体实现，不能把其中每个尺寸、节点结构或演示数据当作通用要求。

- 条件一致：沿用模块/片段，调整其真实支持的参数。
- 核心一致、布局或样式不同：保留机制，改写几何、素材、样式与事件接入。
- 核心适用、项目结构或技术栈冲突：据既有机制和关键状态重写目标代码，并说明代码未直接沿用。
- 必要条件不满足或静态反馈足够：保留静态方案，说明具体原因。首版不自动扩展为新参考的完整提取与案例生产。

基于既有机制改写代码属于适配。不同效果使用同一元素、手势、滚动或状态时，明确控制关系；不要让多个模块同时覆盖同一个transform或抢占事件。目标功能和必要的返回路径贯穿适配全过程。

## 完成与证据

在目标页面验证所选交互的关键过程、业务动作、返回/取消，以及本任务需要的输入方式与减少动态分支。网页操作先读ego-ops，再使用ego-browser；截图、控制权等遵循当前执行环境规则。只报告实际验证的范围，不把本地浏览器触摸模拟称为实体设备验证。

诊断时交付当前现象、判断依据、适用与避用条件、建议怎么验证。实施时交付页面改动，并说明选择理由、沿用与改写的部分、所需素材和验证范围。按[来源与证据](references/evidence.md)区分原例、机制推断与本次接入；实际项目产物和完整证据留在当前项目。

## 自动沉淀与收尾

完成、失败或中断后，按[知识与写回](references/knowledge-schema.md)维护同范围可复用经验及父索引，不等用户另行要求。沿用已确认的九类scene与稳定effect ID；已有条目修正原文，跨场景引用同一方法。按实际证据维护状态、验证范围与日期；迁移、检索或结构检查不能刷新交互成功日期。

来源方法或路由更新后，运行 `node scripts/library-snapshot.mjs --write` 同步文件清单，再运行 `node scripts/validate.mjs`。当前范围没有新事实时说明原因；写入受阻则报告未沉淀。真实设备、账号与原始证据导航留ignored本机记录，知识维护不扩大执行、付费、发布、提交或推送权限。

首次使用和组合例子见[使用示例](references/examples.md)。包内带一份[摄影页面适配样例](assets/examples/photography/index.html)，展示如何在不同布局和输入下组合导航、按压与图片查看；其模块接口和约束见[样例说明](references/example-implementation.md)。

## 准备就近记录目录

先复用原任务或领域已有的权威记录；本 OPS 确需新增轻量日志时，放在所属操作或主题目录的 `local/`，由该目录的 `index.md` 导航，不建日志总索引。

从本 Skill 实际根目录执行，参数换成当前操作所在目录：

```bash
node scripts/ensure-local.mjs references/scenes/navigation/operations
```

脚本仅补缺失的 `index.md`、`local/` 和根 `.gitignore` 的忽略规则；已有索引和日志保持原样，不读取或校验日志正文。首次启用时，由执行方在就近索引补充同级 `local/` 的说明，必要时在父索引加一行入口；正文仍由执行方写入。已有配置、资源库和历史记录保留原位。
