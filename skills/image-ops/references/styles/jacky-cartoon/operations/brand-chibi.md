---
id: jacky-cartoon.brand-chibi
style: jacky-cartoon
operation: brand-chibi
use: poster
archive_assets: true
last_verified: 2026-11-30
---

# Jacky 卡通 · 品牌萌版海报

2026-11-30 已获用户认可的品牌萌版系列：大头短身萌版比例、棕色蓬松短发、金色矩形清透眼镜、自然眼睛、奶白色头戴式耳机，涵盖「3D 动画电影风」与「手作针织定格风」两种媒介。

## 执行规范

1. 从 `local/presets/` 读取 `jacky-brand-chibi-film@1.0.0` 或 `jacky-brand-chibi-felt@1.0.0`，通过 `asset-get` 取回对应身份母图。
2. **服饰与背景协调配色铁律**：以服装本色定主调，背景、大标题与辅助胶囊与服装保持明度反差，严禁全局偏色淹没衣服本色或黑衣融进暗底。
3. **版本隔离**：保持自然眼睛与大头萌版比例，不强制叠加凸眼特效，也不混入成年颈挂耳机版。

## 验收检查

1. 核对单主角构图、标题与短句可读性、实体材质细节（羊毛毛毡或 3D 柔光）。
2. 合格成品归档并记录 `parentAssetId` 与 `presetRef`，标签：`["style:3d-animated-film", "use:poster", "role:jacky"]`（针织风用 `style:handcrafted-felt`）。
