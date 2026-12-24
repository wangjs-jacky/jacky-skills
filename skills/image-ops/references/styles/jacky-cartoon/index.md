---
id: jacky-cartoon
title: Jacky 卡通与品牌萌版
archive_assets: true
execution: host-image-generation
uses: video,article,cover,poster
last_verified: 2026-11-30
---

# Jacky 卡通与品牌萌版 (`jacky-cartoon`)

面向个人 IP 的系列卡通形象画风，涵盖“工作室彩铅/卡通动作帧”与“大头短身品牌萌版（3D 动画电影 / 手作针织）”两条已验证分支。

## 共享身份纪律

- **先读预设与母图，禁止盲画**：从 `local/presets/` 读取准确角色版本（如 `jackie-cartoon@1.0.0`、`jacky-brand-chibi-felt@1.0.0`、`jacky-brand-chibi-film@1.0.0`），先用 `asset-get` 读回母图作为身份锚点。
- **严禁混用不同版本**：大头短身萌版（头戴耳机）与成年比例卡通（颈挂耳机）是独立版本，不得串用。
- **单张独立交付**：每次输出一张干净独立的 PNG，不带界面边框、联系表或多余路人。

## 已跑通的操作

| 操作 | 适用场景 | 入口 |
| --- | --- | --- |
| `video-and-article` | 视频动作帧、旁白头像、透明道具、图文内页与竖版封面 | [视频与图文素材](operations/video-and-article.md) |
| `brand-chibi` | 3D 动画电影风 / 手作针织风 3:4 品牌萌版海报与封面 | [品牌萌版海报](operations/brand-chibi.md) |
