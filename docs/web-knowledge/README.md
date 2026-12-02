# Web Knowledge

维护独立 Git 管理的离线知识书：每本书按自己的目标设计内容、页面、风格与图集，通过批注反馈持续修订。

## 当前入口

- [Web Knowledge 工作流](../../labs/web-knowledge/SKILL.md)：创建、修订与验收知识书。
- [Web Knowledge OPS](../../harness/web-knowledge-ops/SKILL.md)：按 project 登记工程、接续上下文及保存过程档案。
- [整体设计 v3](references/design.md)：目标、范围、自由结构与分阶段验收。
- [接口与数据契约](../../labs/web-knowledge/references/contracts.md)：机器格式、运行接入和状态一致性的唯一具体约定。

当前包包含可安装的工作流、工程登记、记忆快照和静态校验工具。完整的书内浏览器引擎、具体书内容及真实 file:// 交互验收在相应实施任务中完成；安装这些 Skill 不代表产品阶段 A/B 已交付。

## 分工

| 对象 | 权威内容 |
| --- | --- |
| Web Knowledge | 如何创建、修订和验收；可重用确定性工具与契约 |
| Web Knowledge OPS | 项目入口、实际工程引用、需求、过程、报告与证据导航 |
| 每书 Git 工程 | 正文、图集、书内规则、固定版本底座源码与单文件成品 |
| 浏览器与 JSON 备份 | 阅读状态、批注修订、消费历史和实际模块数据 |

不固定四个 domain、技术讲义目录或统一视觉风格。跨书个人资料不自动归集，私有项目档案不随普通安装同步。

## 使用

安装时分别注册并安装两个真实 Skill 目录，遵循当前安装器的帮助，不把源码复制成多份长期维护。创建书时提供主题和已有背景；接续原书时通过 OPS 项目索引定位。

例：使用 Web Knowledge 创建一本关于某个实际主题的离线知识书，沿用已知背景，按素材设计合适目录与风格，并登记到 Web Knowledge OPS。

## 设计依据与历史

- [评审取舍](references/review-decisions.md)：独立评审后采纳的技术补充与未扩大的范围。
- [设计 v2 历史基线](../archive/web-knowledge/design-v2.md)：保留评审时版本，不作为当前实施入口。

当前需求以整体设计为准，具体字段以 Skill 内接口契约为准；不维护第二份 schema 正文。
