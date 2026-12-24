---
id: model.nano-banana
title: Nano Banana Pro 云端参考改绘
summary: Nano Banana Pro 1K/2K 多图参考编辑、实测像素偏差与下载超时后的任务找回经验。
---

# Nano Banana Pro

本档案维护 Nano Banana Pro（1K／2K）模型家族的参考图编辑接口参数、已知偏差与恢复边界；具体画风规范与成图归 `image-ops`，API Key 鉴权归 `account-pool-ops`。

## 渠道与型号

- [核对 BBLABU 图像目录与状态](../../operations/check-bblabu-image.md)
- [调用 BBLABU 图像生成与编辑](../../operations/generate-bblabu-image.md)
- BBLABU 已验证型号：`nano-banana-pro-1k`、`nano-banana-pro-2k`（`POST /v1/images/edits`，multipart `image[]`）。

## 已验证参数与坑点

- **参考图数量**：已实测单图、三图、四图、五图输入（供应商目录声明 2K 至多支持 9 张，超 5 张尚未实测）。首图承担主体与构图，其余参考图需在提示词明确区分“身份参考”与“纯画风参考”。
- **实际输出像素不严格等于请求值**：2K 请求 `size=1536x2048` 实测返回 `1792×2400` JPEG；1K 实测返回 `1024×1024` JPEG。交付前须读回真实尺寸。
- **返回格式与超时找回**：
  - `b64_json` 在 2K 大图上可能出现 `HTTP 200` 后响应体下载超时——**严禁直接重发扣费**！应按型号与提交时间通过任务日志找回同一成品（浏览器恢复见 `ego-ops` 的 `bblabu/recover-image-task-log`）。
  - `url` 模式须用独立无鉴权 HTTPS 请求下载图片，不转发 API Key。
- **观感偏向提示**：对过度强调面部骨骼与细节的写实描述，2K 易偏向写实速写而非简笔卡通；追求强简化手绘笔迹时可改评估 `model.seedream`。

## 证据边界

- 2026-11-26：`nano-banana-pro-1k` 单图与五图编辑实测交付（`1024×1024` JPEG）。
- 2026-12-09：`nano-banana-pro-2k` 三图/四图编辑接口与交付链路验证通过（`1792×2400` JPEG），该批次画风观感未获用户认可，仅保留接口证据。
