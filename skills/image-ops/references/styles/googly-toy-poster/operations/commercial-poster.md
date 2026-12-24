---
id: googly-toy-poster.commercial-poster
style: googly-toy-poster
operation: commercial-poster
use: poster
archive_assets: true
last_verified: 2026-11-29
---

# 呆萌凸眼 · 3:4 商业潮玩海报

使用宿主原生生图，输入非空主体文字或最多一张获准参考图，生成一张 3:4 竖版商业潮玩海报。

## 固定视觉铁律

1. **眼神第一优先级**：两颗超大圆润白色/奶油白球形凸眼，黑瞳略突出且轻微上偏失焦，保留大面积眼白；禁止锐利/邪魅/愤怒眼神，禁止墨镜遮眼。
2. **表情与材质**：放空、无辜、慢半拍；实体材质区分植绒、短绒、磨砂软胶、哑光树脂与织物缝线，避免廉价油亮塑料。
3. **独立构图与排版**：按主体独立设计配色、视角、字体与 1–3 个语义配饰，标题可与角色前后交叠但不可遮挡眼神；不强加固定标语或无意义小字。

## 组装模板

`subject` 必填；其余字段按 `defaults → preset → overrides` 合成。

<!-- image-ops:prompt -->
Create ONE finished premium 3D designer-toy commercial poster with a coherent original identity and art-directed editorial typography.
Subject: {{subject}}
Input image role: {{inputRole}}
Identity to preserve: {{identity}}
Outfit and accessories: {{outfit}}
Color palette: {{palette}}
Poster copy: {{copy}}
Camera and composition: {{composition}}
Supporting visual symbols: {{symbols}}
Canvas and lighting: {{canvas}}. Soft commercial studio lighting with believable ambient occlusion around oversized matte spherical googly eyes and slightly upward-offset glossy black pupils, deadpan innocent expression, tactile designer-toy materials.
<!-- /image-ops:prompt -->

## 验收与归档

- 读回真实像素尺寸（不得把较小原生图称为 4K），检查凸眼透视、材质与标题可读性。
- 合格成品归档，标签：`["style:3d-designer-toy", "use:poster"]`（有指定角色时附 `role:<id>`）。
