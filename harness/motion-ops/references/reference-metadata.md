# 来源与指南的筛选元数据

Markdown 文件头是唯一元数据来源。搜索脚本直接读取，不再维护一份重复的标签 JSON；正文解释选用/避用原因，官网用于核对当前具体效果。既有 effect 继续按 catalogue / scene / intent 检索。

## 不同的“状态”分字段

| 字段 | 回答的问题 | 示例与边界 |
| --- | --- | --- |
| kind + source / guide | 这是什么资料，身份是什么 | source / react-bits；guide / loading-feedback；独立指南不冒用 effect ID |
| name、aliases、keywords | 用什么名字和词找到它 | React Bits、检索兼容词 React Beats、loading、spinner |
| topic、intent | 所属主题与检索目的 | topic=loading，intent=load；loading 是加载主题，不说明业务一定在网络读取 |
| business_states | 当前用户在等什么或处于什么业务状态 | network-loading、ai-working、determinate-progress、content-loading，以及 success/error/cancelled/empty |
| motions | 视觉怎样运动 | spinning、pulsing、bouncing、orbit、ripple、sweep、wave、static |
| shapes | 图形是什么 | ring、dots、bars、grid、skeleton、progress-bar、text |
| component_states | 所选组件真实提供的状态 API | Lattice Loader 的 working/done/error。空数组表示本档案未登记状态机，不推断整个网站都无状态控制 |
| sources | 指南关联哪些来源候选 | loading-feedback 关联四个来源；不表示每个来源都适合全部业务状态 |
| metadata_scope、reviewed_components | 这些标签覆盖什么 | source-overview 是来源特点；reviewed-components 只覆盖列出的组件；general-guidance 是通用指南 |
| status、last_verified | 知识验证到什么程度 | documented / partial / verified；不是运行中的 loading/success 状态 |
| source_reviewed、review_scope | 公开资料何时、以什么方式被看过 | 官网画廊或仓库资料；不替代目标产品验证 |

所以 loading、spinning 都需要记录，但一个是主题/业务语义，另一个是运动方式。working/done/error 是具体组件的 API，documented 是知识证据，不能放进同一个 status 字段。

元数据只用于召回候选。source-overview 不承诺每个组件都有全部标签；某标签缺失可能只是尚未查看，不能据此断言整个网站不支持。React Bits 当前标签只覆盖 Lattice Loader，其他组件有实际新证据后再扩展，不把 Thinking 标签套给整站。

## 当前可用的检索

在 Skill 目录执行；也可从任意工作目录调用脚本的完整路径。

```sh
node scripts/search.mjs --kind guide --state network-loading
node scripts/search.mjs --kind source --state network-loading --motion spinning
node scripts/search.mjs --kind source --query 'React Beats'
node scripts/search.mjs --kind source --state ai-working --json
```

`--kind` 默认 effect；guide/source 可按 `--state` 和 `--motion` 做交集筛选，再按 `--query` 召回排序。name、aliases、keywords、业务状态、运动和图形均参与文字召回；排序是词项命中，不是语义匹配概率。`--id` 在当前 kind 内定位，`--intent` 保留既有目的；`--scene` 仍用于 effect。

检索返回元数据、正文路径与选用/避用条件。AI 再核对真实事件、平台、依赖、许可和当前用户偏好，缩小到相关官网及具体效果。来源目录是[这里](sources/index.md)，加载判断是[这里](adaptations/loading-feedback.md)。

既有案例绑定的指南仍从 adaptations/index.json 获得关联 effect 与目的词；未补业务标签的旧指南保留空数组，不能假装通过 state/motion 筛选。独立 loading-feedback 直接从自身元数据进入检索。

## 维护与校验

新来源及独立指南必须有身份、name、intent、business_states、motions、shapes、keywords、metadata_scope 与证据字段。来源名单、标签值、数组类型、身份和组件范围由 validate.mjs 校验；本次网站档案仍为 documented，last_verified 保持 null。

文件头使用平面标量与 JSON 风格的行内数组，例如 `motions: ["spinning"]`；不写嵌套 YAML 或任意表达式。脚本只用 Node 内置模块读取这些字段。实际选用后的写回仍遵循[知识规范](knowledge-schema.md#来源网站与每次选用)，标签更新不刷新交互成功日期。
