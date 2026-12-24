---
id: model-ops.check-bblabu-image
title: 核对 BBLABU 图像目录与状态
status: verified
last_verified: 2026-12-16
---

# 图像目录与状态

目标：在发起付费图像生成或编辑前，使用本次指定的账号池条目核对在售图像型号、Key 可见权限与平台状态，不提交付费生成请求。

## 凭据与只读检查

1. 通过 `account-pool-ops` 解析本次指定的 BBLABU 图片凭据条目，在进程内存中读取 Secret，禁止写入命令行参数、临时文件或日志。
2. `GET https://api.bblabu.ai/v1/models`（Bearer 鉴权）核对当前 Key 可见的精确图像型号（如 `mj2-midjourney`、`doubao-seedream-5-5`、`nano-banana-pro-1k`、`nano-banana-pro-2k`）。
3. 公开能力与参考定价可查官方文档 `/api/pricing`，但不替代当前 Key 的权限与真实可用性核对。
4. 按任务需要单次查询，禁止建立后台定时轮询。

## 状态边界

- 目录可见或状态显示 `available` 不独立证明实测可用（例如 2026-12-16 `midjourney` 显示可用但实调返回 `HTTP 503`，而 `mj2-midjourney` 正常出图）。
- 401/403 报告鉴权失败；429 记录 `Retry-After` 后停止，不自动换 Key 绕限流。
