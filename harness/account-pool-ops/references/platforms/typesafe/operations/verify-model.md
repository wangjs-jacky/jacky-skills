---
platform: typesafe
operation: verify-model
status: verified
last_verified: 2026-12-07
---

# TypeSafe 模型列表与最小请求鉴权

目标：在不提交生成或建立后台探测的前提下，确认选定 TypeSafe Key 可安全读回，并完成一次模型列表查询和一次最小 systemone 请求。

方法：

1. 从 Account Pool OPS 的 typesafe 条目通过 Pool().get_secret() 在请求进程内读取 Key。
2. 只向 https://api.typesafe.ai 发送 GET /v1/models 和一次 POST /v1/systemone，拒绝跨域重定向。
3. 请求使用无私密内容的公开 smoke-test state；保存脱敏 payload、HTTP 状态、实际 result model、typed answers 和 usage。
4. 不把目录可见、请求成功或 usage 当作模型质量、长期可用性、账单核对或生成能力证明。

成功标准：Keychain 读回、模型列表 HTTP 200、systemone HTTP 200 且返回结构可解析。429／529 结束本次操作，不建立轮询或自动重试。
