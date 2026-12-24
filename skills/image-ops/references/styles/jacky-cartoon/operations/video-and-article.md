---
id: jacky-cartoon.video-and-article
style: jacky-cartoon
operation: video-and-article
use: video
archive_assets: true
last_verified: 2026-11-25
---

# Jacky 卡通 · 视频与图文素材

用于视频动作帧、同机位表情切换、透明旁白头像、文章插图与竖版封面。优先复用已有精选素材；缺图时按同一角色版本补画。

## 组装模板

`identity`、`outfit`、`rendering` 从 `local/presets/`（默认 `jackie-cartoon@1.0.0`）读取；本次明确提供 `useCase`、`inputRole`、`action`、`scene`、`canvas`、`preserve`。同机位局部微调时，输入上一帧原图并保留 `parentAssetId`。

<!-- image-ops:prompt -->
Use case: {{useCase}}. Produce exactly one independent, reusable PNG for the original character library.
Source image role: {{inputRole}}
Character identity: {{identity}}
Clothing and optional brand accessories: {{outfit}}
Drawing treatment: {{rendering}}
Specific action or change: {{action}}
Scene and intended use: {{scene}}
Canvas, size and layout: {{canvas}}
Strictly preserve: {{preserve}}
Keep the relevant gesture, face and scene legible at the smallest intended size. No logo, lettering, watermark, interface chrome, contact sheet or extraneous people.
<!-- /image-ops:prompt -->

## 验收检查

1. 彩铅分支核对深棕线条、奶油底色与克制的蓝灰/琥珀配色；透明贴图核对真实 alpha 边缘。
2. 同机位连续动作核对角色尺度、机位、背景与光照不跳动。
3. 封面与演示板预留标题或叠放区；归档标签使用 `["style:cartoon", "use:video", "role:jacky"]`（按实际用途换 `use:article` / `use:cover`）。
