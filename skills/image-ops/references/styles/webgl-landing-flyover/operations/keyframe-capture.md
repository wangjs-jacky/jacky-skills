---
id: webgl-landing-flyover.keyframe-capture
style: webgl-landing-flyover
operation: keyframe-capture
use: video
archive_assets: true
last_verified: 2026-11-26
---

# 网页 3D 飞越 · 景深与快门积分静帧

## 已验证方法

1. 通过 `ego-ops` 在目标宽度与 2 倍采样下加载已授权页面，触发全部懒加载并冻结原站动画；捕获底片、带 `28px` 留白的透明抬升图层及 CSS 页面坐标。
2. 在单个 WebGL2 画布上按时间 `seek(t)` 经速度曲线积分计算相机位置（不用实时计时器驱动）；平面图层按高度绘制，启用 mipmap 与硬件各向异性过滤。
3. 每像素景深前强后弱（40 个黄金角采样点）；最终静帧采用 16 个子帧跨 0.7 帧快门积分。
4. **已知坑点**：带父级 ready 状态的 Canvas 换成 `<img>` 时必须核对继承透明度；角色列表延迟渲染不能仅靠跳页底确认完成，须读回真实底片与透明图层复核。

## 验收与归档

- 核对远景文本无明显闪烁、品牌元素无重绘失真；归档标签：`["style:webgl-flyover", "use:video"]`。
