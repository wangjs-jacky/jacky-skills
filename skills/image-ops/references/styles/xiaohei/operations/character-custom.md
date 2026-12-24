---
id: xiaohei.character-custom
style: xiaohei
operation: character-custom
use: article
archive_assets: true
last_verified: 2026-11-24
---

# 小黑 · 角色定制配图

保留纯白底、黑墨线、留白与少量红橙蓝批注的画风灵魂，将默认小黑替换为指定品牌角色或个人角色（如维修员等命名预设）。

## 输入与参数

- `idea`（必填）：单一观点。
- `scene`（必填）：角色执行的具体动作与极简道具。
- `character`（必填）：稳定外形与轮廓（优先从 `local/presets/` 读取，并核对母图）。
- `clothing`（可选）：希望保留的品牌服饰或标志配饰。

## 验收检查

1. 角色外形、标志配饰与命名预设或母图一致，不漂移回默认黑小人。
2. 保持极简白底与手绘隐喻，不退化成写实插画或满幅彩色背景。
3. 合格成品归档并保留 `presetRef` 与 `parentAssetId`，标签含 `style:xiaohei`、`use:article` 与对应 `role:<id>`。
