---
id: model.typesafe
title: TypeSafe Jev 决策模型
summary: 通过 TypeSafe System One API 发送结构化问题并读取 typed answers。
---

# TypeSafe Jev

用于调用 TypeSafe 的 Jev System One 模型，对文本、图片或应用状态回答 Noul、Choice、Score 和 Box 问题。问题由模型判断，业务规则仍由代码决定。

- [verify-api：模型列表与最小 systemone 请求](operations/verify-api.md)。
- API Key 由 Account Pool OPS 的 typesafe 平台条目管理，不写入本库。
- 当前 Mac 的调用入口、响应摘要和精确 payload 见 local/index.md 与 local/records/typesafe-20261207/。
- 一次 API 成功只证明当前账号在当时的协议连通；不外推模型质量、账单、长期可用性或其他设备。

官方文档：https://docs.typesafe.ai/llms.txt
