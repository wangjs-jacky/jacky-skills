---
id: ova-airbrush.mechanical-illustration
style: ova-airbrush
operation: mechanical-illustration
use: video
archive_assets: true
last_verified: 2026-12-04
---

# OVA 喷枪 · 机械装备与角色插画

将日常物件放大 3–10 倍透明机械化，搭配 5.5 头身萌酷反差角色与大透视构图，输出干净鲜明的二维商业插画。

## 核心画风铁律（已实测）

1. **0.5 秒原型轮廓铁律**：日常物件机械化放大时，**必须保留一眼认出日常原型的核心剪影与交互动作**（例如悬浮机械键盘的键帽阵列与打字手势、头戴耳机的完整倒 U 形头梁与耳垫；省掉头梁导致看不出是耳机为已验证反例）。
2. **分材质反光层次**：
   - 亮漆：白色锐利核心＋同色柔晕；
   - 金属：强反差锐利反射；
   - 透明件：可见内部机械结构与边缘透光；
   - 织物/皮肤：宽而柔和的喷枪渐变，避免全部材料退化成同一种硬边塑料或 3D 摄影。
3. **纯净底面**：浅灰／近白干净背景＋方向性灰影，无杂物、无水印、无旧纸颗粒。
4. **角色适配**：使用 Jacky 角色时，先读 `local/presets/jacky-ova-character@1.2.0`（深棕蓬松短发、细银框眼镜、米白黑肩线夹克、5.5 头身青年比例）。

## 执行与归档

- 通过 `model-ops` 的 `model.midjourney` 提交（提示词末尾带 `--ar 2:3 --niji 8` 或所需画幅）；严禁因长耗时盲目重试。
- 逐张检查伪文字、肢体与机械结构；合格图归档，标签：`["style:ova-airbrush", "use:video", "role:jacky", "ova"]`（非 Jacky 主体省略 `role:jacky`）。
