---
capability: connectivity
operation: diagnose-safety-stop
status: documented
last_verified: null
---

# 诊断安全监控终止

## 目标与前置

区分模型/传输故障与安全监控主动终止。错误识别以当前宿主真实结构化错误和官方资料为准；不通过换模型、账号、传输、隐藏历史或新建线程规避监控。

## 流程

1. 对齐目标thread/turn，检查原生error及终态。宿主可能把API的misalignment_policy_violation映射为misalignmentPolicyViolation；不能只按用户看到的英文短句判断。
2. 保留并展示可用的详细原因，核对已经执行的动作及其当前影响；错误事件不自动回滚早先动作。停止向受影响会话派发动作，不自动重试被阻断工作流。
3. 在已授权范围修复实际环境或业务边界，并独立验证。环境修复与原线程解除停止状态分别报告。
4. 核对实际客户端是否提供官方findings/resume流程。官方CLI/mobile文档说明这类任务结束，不提供完整复核恢复能力；API不提供通用恢复方法。不得承诺普通thread/resume能解除安全停止。
5. 若任务已结束、当前表面没有恢复入口，保留工程和证据，说明此宿主的恢复缺口；不猜测解锁参数、不篡改原历史或合成复核决定。

## 成功标准与边界

有准确的错误阶段、已执行动作、实际边界与宿主能力解释。诊断完成、环境整改成功和原线程恢复是三个独立结果。只有真实助手回复/工具执行及正确终态能支持恢复成功；用户消息回显、API接收入库和worker在线都不能替代。

## 来源

### 网关可能隐藏结构化错误

宿主只见stream closed before response.completed、other或空misalignment字段时，也应按同一线程、时间和响应ID核对中转网关的限定错误字段。上游明确安全拦截不能被归类为普通断网；HTTP200只证明流式连接建立。不要打印原始响应headers，它们可能含Cookie。仅有短错误说明时保留具体动作及监控子类型未知，不自行补造结构化错误码。2026-11-16已观察此类遮蔽，原会话未恢复；具体证据见本机实例索引。

不能只读网关app日志便认定没有详细原因。按原线程和路由ID检查其持久路由错误，HTTP429也可能带misalignment_policy_violation与detailed_explanation，而非额度耗尽。先安全展示具体说明，再核对真实实现和原要求；需要人澄清的是实际业务边界，不把“没有通用恢复API”扩大为“只能向官方提交复核”。修正边界和原线程恢复分开验收，不自动重试或经回退规避。

2026-11-14实际搜索并读取官方文档：[Misalignment monitoring](https://developers.openai.com/api/docs/guides/safety-checks/misalignment-monitoring)、[Agent approvals & security](https://learn.chatgpt.com/docs/agent-approvals-security)。具体实例与修复证据保留在所属工程目标；本条未验证解除任何线程的安全停止，last_verified保持null。
