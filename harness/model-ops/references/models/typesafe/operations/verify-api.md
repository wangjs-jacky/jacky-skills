---
id: model-ops.typesafe.verify-api
title: TypeSafe 模型列表与最小请求
status: verified
last_verified: 2026-12-07
---

# TypeSafe 模型列表与最小请求

目标：确认选定 TypeSafe Key 可读回，并验证模型列表与一次低风险 typed request；不提交媒体任务、不建立后台轮询。

方法：

1. 从 Account Pool OPS 的 typesafe 条目在请求进程内取 Key。
2. 对 https://api.typesafe.ai/v1/models 发一次 GET，再对 https://api.typesafe.ai/v1/systemone 发一次 POST；禁止跨域重定向与自动换 Key。
3. 使用不含个人或私有数据的 smoke-test state；保留精确 payload、HTTP 状态、result model、typed answers 与 usage。
4. 将目录、协议响应、模型质量、账单、余额与业务验收分开报告。

成功标准：安全读回、GET 200、POST 200 且返回 answers 和 usage。429／529 结束本次验证，不自动重试。
