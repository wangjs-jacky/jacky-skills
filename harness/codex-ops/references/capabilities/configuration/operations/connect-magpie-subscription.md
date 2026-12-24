---
capability: configuration
operation: connect-magpie-subscription
status: verified
last_verified: 2026-11-27
---

# 通过 Magpie 使用已授权的订阅模型

## 目标与前置

让目标机器的原生 Codex 通过本地 Magpie 调用用户已授权的订阅，并用真实客户端验证模型请求及一次只读工具调用。适用边界为原生 CLI；桌面重载与 Happy 等宿主的模型覆盖另行验证。

先核对用户目标、账号授权及供应商限制。只配置既有订阅，不购买或新增未授权账号。当前运行时的显式模型覆盖不能由全局文件改写替代。

## 流程

1. 核对原生 CLI 版本、实际入口及有效配置根。托管会话可能传入独立 CODEX_HOME；为原生 Codex 配置时仅在 Magpie 子进程移除该覆盖，不能误改当前会话专属目录。
2. 使用 `magpie codex` 和 `magpie models codex` 读取现状及可选模型。只读必要字段，备份目标配置、原生认证文件和原模型目录，备份限制访问。
3. 使用 Magpie 自带命令选择用户要求或任务内已确定的模型：`magpie codex <provider/model>`。推理档位用对应 effort 命令设置。保留无关 hooks、MCP、项目、插件和策略。
4. 解析配置读回 model、推理档位及网关地址。ChatGPT 登录模式可能保留内置 OpenAI provider，并由 openai_base_url 指向网关；不能仅因 model_provider 未设置就认定未接通。模型目录由 Magpie 按登录模式管理，不固定引用临时宿主目录。
5. 在临时工作目录启动真实原生 `codex exec`，保留实际配置与认证来源。用临时文件做一次只读工具调用并核对最终短响应。验证时可单次关闭无关扩展与文档加载，不能把覆盖写回生产设置；命令行嵌套键不要加入会变成字面键名的引号，也不要仅为禁用而新建缺少 transport 的 MCP 表。
6. 同时核对客户端正常结束、工具成功和 Magpie 的实际供应商、模型及 HTTP 结果。请求失败时停止无效重试，区分真实额度、模型可用性与网关兼容性；必要更新先备份，再按供应商自身更新工具执行，并核对实际监听进程的版本与签名。
7. 新会话验证成功后记录结果。已有桌面或宿主会话可能仍有启动时缓存或显式模型覆盖；不要为验证全局默认值终止其他活跃会话。

## 成功标准

目标原生配置保存了预期模型与有效网关，认证来源保留。新 Codex 进程通过该配置实际调用订阅模型，执行一次预定工具且正常回复；网关记录确认实际供应商及成功状态。只测试一个模型时不外推全部目录均已实测。

## 坑与恢复

- 核实路由组当前实际模型时，不能停在客户端的 `group/<id>` 别名，也不能未经查询便称“无法确认”。先从当前运行环境取得 `CODEX_THREAD_ID`，单次执行 `magpie usage --csv --last 5m`，在内存中解析 CSV，仅输出同一 `session` 的必要字段：`requested_model`、`provider`、`model`、`served_model`、`effort`、时间与状态；排除 `composer_predictions` 等旁路请求。`model` 与 `served_model` 分别保留发送与服务结果，空值不补造。2026-11-15 已在 Happy 托管 Codex 中验证可用。不要直接打印完整 CSV：它还含账号、主机和其他会话。结论限定于已完成的对应请求；下一用户回合可能重新路由。
- 配置意图路由组时，先创建成员及默认顺序，再在首条 `group rule add` 中同时提供 `intent` 和 `classifier`，逐步读回其余规则。没有 intent 时单独修改 classifier 可能不保留或被拒绝。组出现在运行网关模型目录只证明可选，不证明调用端已选中、分类正确或上游请求成功。
- `stays=turn` 保持回合内连续性，下一用户回合可重新分类；分类器会参考有界的上一轮文本与意图，不能称为完整任务锁定。新增组不等于修改原生 Codex 或 Happy 会话的实际模型。

- 相同 429 不必然表示额度耗尽。2026-11-14，Magpie 0.1.3587 下原生 Codex 请求 Gemini 4 Argon 在高、低推理档位均返回上游 429，查询仍显示有额度；更新到 0.1.4178 后，同一默认模型和 high 档位的真实 Codex 工具闭环通过。这与当日上游相关兼容性修复一致，不能推断其他日期或账号的所有 429 都是相同原因。
- 单条短文本 HTTP 请求成功不足以证明 Codex 可用；原生请求还包含基础指令与工具定义，必须验证该客户端的真实工具往返。
- 配置层中宿主动态注入的 MCP 环境可能并发更新。恢复时仅还原本次差异，不能整文件覆盖后续变化；不擅自删除认证或会话。

## 验证证据

2026-11-14，本机原生 Codex CLI 0.166.0，Magpie 更新到 0.1.4178，默认 Gemini 4 Argon / high。新 CLI 进程读取临时文件，shell 退出 0，返回预期短标记并正常完成；网关的两次对应请求均为 Antigravity、所选模型、HTTP 200。原生认证文件字节未改变。桌面 App 重载和 Happy 当前会话模型切换未纳入本次验证。

2026-12-16，原生目录只读核对。会话当前型号不能替代服务公布的默认标志，目录可同时列出原服务已拒绝的历史别名。当前执行机的原生列表与默认配置一致，实际应用的首轮线程设置和文本回复也吻合。未变更代理设置，没有逐项验证可选型号或重做工具调用，沿用完整接入的既有验证日期。

## 来源

- [官方高级配置](https://learn.chatgpt.com/docs/config-file/config-advanced)
- [官方配置参考](https://learn.chatgpt.com/docs/config-file/config-reference)
- [Magpie 的 Codex 接入说明](https://usemagpie.ai/docs/zh/codex-models)
- [本轮使用的 Magpie 发行版](https://github.com/yetone/magpie-releases/releases/tag/v0.1.4178)

2026-11-15：旧Antigravity插件0.2.0主动退役，返回410且无模型。改用agy-cli替代插件及官方agy登录后，原生Codex真实工具闭环通过。不要把旧插件退役当作Google封禁；本机证据见local/records/magpie-agy-repair-20261115.md。

2026-11-27：原生Codex通过现有Magpie路由指定6.2-Astra，完整读取随机临时文件并准确回复，工具与客户端均退出0；以新threadId精确匹配两次gateway HTTP200，发送与served模型一致。单次隔离覆盖不更改默认模型或当前Paws连接。只覆盖这条原生客户端链路，不将其写成Paws界面或全部目录型号验收；本机细节与证据归私有健康记录。
