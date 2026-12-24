---
id: model.midjourney
title: Midjourney / Niji 云端文生图
summary: 通过已授权云端路由调用 Midjourney（含 v8.2）与 Niji 8，区分版本后缀、直连超时与无自动重试边界。
---

# Midjourney / Niji

图像生成与画风解耦：本档案只维护 Midjourney／Niji 模型家族的参数、路由、超时和避坑经验；具体画风规范与成图沉淀归 `image-ops`，API Key 鉴权归 `account-pool-ops`。

## 渠道与型号

- [核对 BBLABU 图像目录与状态](../../operations/check-bblabu-image.md)
- [调用 BBLABU 图像生成与编辑](../../operations/generate-bblabu-image.md)
- BBLABU 已验证路由为 `mj2-midjourney`（`POST /v1/images/generations`）。
- 单独的 `midjourney` 型号即使在目录显示 `available`，2026-12-16 实测返回 `HTTP 503`，不可直接假定可用。

## 版本后缀与已验证参数

- **Niji 8**：版本参数写在提示词末尾 ` --niji 8`（可附画幅如 `--ar 2:3 --niji 8`）。2026-12-03 实测文生图返回 4 张 `896×1344` PNG（`n=1` 单次请求）。
- **Midjourney v8.2**：画幅、版本与风格参数随提示词原样传入，如 `--ar 16:9 --v 8.2 --raw --s 150`。2026-12-16 实测返回 4 张 `1456×816` PNG（略宽于 16:9）。
- 改图、多图参考、HD、速度与质量档未独立实测，不能把供应商目录声明当作已验证。

## 关键坑点与恢复边界

- **主线 127 秒边缘超时（HTTP 524）**：主线域可能因边缘网关在约 127 秒返回 524，拉长客户端超时无法突破边缘上限。仅在官方文档列出的官方直连域可用时切换直连域，使用 HTTP/1.1 或 HTTP/2 单次 300 秒超时。
- **严禁盲目自动重试**：长耗时回传中断不证明后台未完成或未扣费。先从原任务日志/平台任务页核对实际状态（浏览器恢复归 `ego-ops` 的 `bblabu/recover-image-task-log`），禁止循环提交。
- **返回地址下载隔离**：使用 `response_format=url` 时，用独立无鉴权 HTTPS 请求下载图片，不向图片下载 URL 转发 API Key。

## 证据边界

- 2026-12-03：BBLABU `mj2-midjourney` + `--niji 8` 实测文生图交付通过；另记录 3 次网络失败。
- 2026-12-16：BBLABU `mj2-midjourney` + `--v 8.2 --raw --s 150` 实测返回 4 张 PNG；`midjourney` 主线返回 503。上游真实版本与实际账单扣费需独立核对，不自动扩大后续付费授权。
