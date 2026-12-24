---
id: video-subtitle-cards.vertical-card
style: video-subtitle-cards
operation: vertical-card
use: card
archive_assets: false
last_verified: 2026-11-27
---

# 原视频字幕长图 · 1080px 竖版排版

使用确定性抽帧与排版（FFmpeg + Pillow / Canvas 2D），将授权视频画面与时间轴原字幕合成阅读长图，**严禁用生图模型重绘原作者**。

## 固定版式规范

- 画布宽度 `1080px`，黑底白字，中文字体 `46px`、行距 `70px`，单张最高 `12000px`。
- 人物原画面下沿自然渐隐融入黑底，保留原视频水印，不截断关键表情。
- 选帧须规避眨眼、模糊和文字遮挡。

## 验收与留痕边界

1. 逐图核对 PNG 可解码、宽度 1080px、原文引用与选帧清晰度。
2. 自动转写（ASR）存在同音字误识别，技术成图通过不代表已完成逐字听校。
3. **成图不入 `local/assets/`**：本操作遵守 `archive_assets: false`，直接输出到当前项目目录；仅在需要任务溯源时用 `record-run` 记录摘要。
