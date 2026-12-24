---
id: model-ops.generate-bblabu-image
title: 调用 BBLABU 图像生成与编辑
status: verified
last_verified: 2026-12-16
---

# 调用 BBLABU 图像生成与编辑

目标：按用户明确授权的模型、输入图片与预算，通过 BBLABU 图像 API 执行单次文生图或参考图编辑，验证真实解码与尺寸后交回 `image-ops` 决定是否归档。

## 前置条件

1. 必须具备本次任务对目标模型与外部计费的明确授权；历史成功记录不自动扩大为持续付费授权。
2. 凭据经 `account-pool-ops` 在请求进程内存读取（或经 curl stdin config 传递），不落盘、不进 argv。
3. 执行前读目标模型家族档案（[Midjourney/Niji](../models/midjourney/index.md)、[Seedream](../models/seedream/index.md) 或 [Nano Banana Pro](../models/nano-banana/index.md)）确认接口路径、参数类型与超时边界。

## 执行规范

- **文生图**：`POST /v1/images/generations`（JSON：`model`、`prompt`、`n=1`、`response_format=b64_json|url`）。
- **参考图编辑**：`POST /v1/images/edits`（multipart `image[]` 按明确顺序传参，附 `model`、`prompt`、`n=1`、可选 `size` 与 `response_format`）。
- **无盲目自动重试**：设置充足单次超时（如 300 秒）并禁用自动重试。遇到长时断连、524 或响应体不完整时，先核对任务日志确认后台是否已成图扣费（浏览器找回走 `ego-ops` 的 `bblabu/recover-image-task-log`），禁止循环提交。
- **URL 下载隔离**：当 `response_format=url` 返回图片地址时，必须用独立无鉴权 HTTPS 请求拉取图片，严禁携带 API Key 请求第三方图片地址。

## 交付与边界

- 校验返回文件可正常解码、读回真实像素宽高与格式。
- 本操作只负责模型推理与技术交付；画风审美、是否沉淀原图（`archive_assets`）与运行归档回交 `image-ops` 处理。
