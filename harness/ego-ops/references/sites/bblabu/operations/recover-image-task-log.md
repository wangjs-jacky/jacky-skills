---
site: bblabu
operation: recover-image-task-log
title: 从任务日志找回断连生图任务并取回原图
risk: low
last_verified: 2026-12-10
---

# 从任务日志找回断连生图任务并取回原图

## 目标

在同步文生图请求（如 `mj2-midjourney`）因长时连接中断未收到 HTTP 回执时，通过已登录比比拉布控制台的常规使用日志与任务日志核对后台真实终态，并按索引下载全部已生成原始图片，避免盲目重试导致重复提交与重复扣费。

## 前置条件与授权

- 仅限用户明确授权的只读核对与已生成成品取回，不发起新的生成、修改密钥或充值操作。
- 需要目标控制台域名（`api.bblabu.cn` 或 `api.bblabu.ai`）下的已登录会话。若页面跳转至 `/sign-in` 并触发 Geetest 滑块验证，立即交还用户完成，用户确认后再接回原任务空间，不得尝试求解或绕过验证码。

## 入口

- 常规使用日志：`https://api.bblabu.cn/usage-logs/common`（另一入口：`https://api.bblabu.ai/usage-logs/common`）
- 任务日志：`https://api.bblabu.cn/usage-logs/task`（另一入口：`https://api.bblabu.ai/usage-logs/task`）

## 已验证步骤

1. 在任务空间内打开 `/usage-logs/common` 与 `/usage-logs/task`，确认当前处于已登录状态而非登录页。
2. 在已登录页面上下文内从前端会话存储读取当前用户标识并放入 `New-Api-User` 请求头，只读调用同源接口 `GET /api/log/self` 与 `GET /api/task/self`，依据模型名（`properties.origin_model_name`）、提交时间戳（`submit_time`）、耗时与 `action` 精确匹配刚断连的请求。
3. 核对匹配任务记录中的终态（`status: "SUCCESS"`）、完成进度（`100%`）、输出张数（`data.image_count`）及返回的图片路径模板（`result_url`，形态为 `/api/task/<task-row-id>/image`）。
4. 对多图输出（如 `mj2-midjourney` 单次返回 4 张图），在已登录页面上下文内携带 `New-Api-User` 请求头，按 `index=0` 至 `image_count - 1` 逐张请求 `GET /api/task/<task-row-id>/image?index=<n>` 并保存为本地文件。
5. 核验全部下载文件的真实图片格式、像素尺寸与可解码性，确认非占位图或错误响应。

## 检查点

- 必须同时核对模型名称、本地提交时间与后台完成时间；不能只凭“最新一行”认定归属。
- 多图任务仅请求不带 `index` 参数的 `/api/task/<task-row-id>/image` 默认只返回第 0 张；必须按 `data.image_count` 遍历 `?index=0..N-1` 才能取齐全部变体。
- 不在知识库或日志中记录用户标识、具体动态任务号、请求 ID 或会话凭据。

## 成功标准

在任务日志中定位唯一匹配的成功图片任务，确认 `image_count` 与实际下载张数一致，且全部下载图片通过格式与解码校验；无需再次调用生图接口即完成交付。

## 失败模式与恢复

- 同步 `POST /v1/images/generations` 在约 130 秒附近出现客户端断连（如 `curl: (52) Empty reply from server`）并不代表后台失败：若上游在断连后数秒完成，控制台任务日志仍会记录 `SUCCESS` 与扣费并保留成品图片。恢复方式为先查 `/usage-logs/task` 取回原图，确认后台确未成功后再决定是否单次重试。
- 同源只读请求缺少 `New-Api-User` 请求头会返回 HTTP 401：在已登录页面上下文中读取前端会话用户标识并附带该请求头即可恢复。

## 验证证据

- 2026-12-09：同日复验 `mj2-midjourney` 另一笔文生图（158 秒完成）与一笔三参考图 `POST /v1/images/edits` 图生图（217 秒完成，客户端均在 128–131 秒发生 `curl 52` 空响应断连），经 `api.bblabu.cn` 任务日志按模型、动作类型与提交时间精确匹配，通过 `?index=0..3` 分别取回全部 4 张 1024×1024 PNG 原图并完成视觉校验，证实 `text_to_image` 与 `image_to_image` 均适用同一找回流程。
- 2026-12-09：一次 `mj2-midjourney` 同步文生图请求在客户端 133.99 秒发生空响应断连后，经 `api.bblabu.cn` 已登录控制台核对使用日志与任务日志，确认后台于 143 秒成功完成并生成 4 张图片；携带 `New-Api-User` 请求头按 `?index=0..3` 下载全部 4 张 1024×1024 PNG 原图，均通过魔数、尺寸与视觉复核，避免了重复提交和重复扣费。
