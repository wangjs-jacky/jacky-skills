---
id: model.minimax-h3
title: MiniMax H3 云端视频
summary: 复用已登记供应商的 H3 路由，分别验证协议与真实生成。
---

# MiniMax H3

BBLABU 当前登记 `mm*-minimax-h3*` 视频路由。供应商协议与 MiniMax 官方服务不同，不沿用其他平台 Key、任务 ID 或成功记录。

- [检查目录与状态](../../operations/check-bblabu-video.md)。
- [提交视频与保存结果](../../operations/generate-bblabu-video.md)：逐型号核对参考素材合计、音频搭配、首尾帧互斥和清晰度大小写。
- 具体账号池引用、目录及平台能力快照从 `local/index.md` 进入本机视频接入记录。

2026-11-26 只读目录和鉴权通过；BBLABU H3 视频生成尚未验证，其他平台 H3 成功不扩大为此路径已验证。

2026-12-10 实测验证 `mm5-minimax-h3`（2K、10 秒、16:9、4 张参考图，严格使用大写 `"2K"`、不传 `generate_audio`/`seed`/`watermark` 且不与首尾帧混用）：HTTP 200 受理、约 9–10 分钟完成、全片解码得 `2560×1440` H.264 24fps 243 帧（6.10 Mbps）。按条封顶计费（4–15 秒同价），1:1 眼部虹膜与发丝微细节表现极佳；实测仍可能在约 1s 与 6s 处出现 2–4 帧短眨眼，用 10 秒 2 整圈超转切片可跳过短眨眼并自然闭环。具体任务证据与线上验收留原任务档案。
