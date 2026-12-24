---
platform: bblabu
operation: verify-model
status: verified
last_verified: 2026-11-19
---

# 单次模型验证

目标：确认用户指定接口和模型标识能完成最小聊天请求。

条件：已有当前用户的调用授权；凭据只在 Keychain 和进程内存。

方法：先查平台脱敏条目，安全导入时去重且保留旧项；GET /models 获取精确 ID，再 POST /chat/completions，单条简短提示、max_tokens=16、stream=false。禁用跨域重定向，失败不自动重试或切换密钥。

成功标准：分别记录安全保存、模型列表 HTTP 状态、聊天 HTTP 状态及实际文本。API 返回 model 字段只能证明网关声明，无法独立证实底层模型身份。usage 字段可能存在多个口径，按原字段记录而不推算账单。

本机验证从local/index.md进入BBLABU平台档案的聊天接入证据；原始输入和限定结果保留在其权威记录。

## 原生 Gemini 模式

用户指定不用 chat 时，Magpie provider 只配置 gemini endpoint（兼容服务通常为 /v1beta），不配置 chat/responses/anthropic；使用 magpie provider test <id> <model>。临时配置结束后移除并比对既有 provider/groups。原生测试的 no answer in 20s 只证明该次内置测试超时，不能声称模型永久不可用或底层型号错误。测试进程退出码可能为零但行内仍显示失败，应以逐 endpoint 结果判断。

## Claude Code Opus 5.5 经 Magpie

先验证当前 Magpie/Claude Code 的协议能力。Chat 兼容路径即使收到 adaptive thinking 仍可能因转换返回 requires adaptive thinking；不能把简单 OK 直连成功当作 Agent 兼容。给 provider 配置 Anthropic 原生 base，并通过 model api 将目标模型固定 anthropic，保留已有其他 endpoint。

前缀模型名可能导致 Claude Code 无法推导 adaptive_thinking；本次 Claude Code 2.1.317 支持 ANTHROPIC_DEFAULT_OPUS_MODEL_SUPPORTED_CAPABILITIES 声明 effort,xhigh_effort,max_effort,adaptive_thinking。仅在确认对应 Opus 映射时设置；切换供应商或模型后重新核对，不能把同一能力强加所有模型。

真实 Agent 验证应使用空临时目录、无工具/MCP/用户指令读取的最小调用，并检查 is_error/result/实际 modelUsage，而非只看 subtype。先验证直指定模型，再验证保存的默认别名。Magpie 全局可见不等于所有未安装平台均已接入或实测。
