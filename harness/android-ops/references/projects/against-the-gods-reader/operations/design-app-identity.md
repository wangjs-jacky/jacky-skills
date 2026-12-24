---
project: against-the-gods-reader
operation: design-app-identity
status: verified
last_verified: 2026-11-15
---

# 补图标与启动体验

原1.0交付遗漏icon/adaptiveIcon，不能称为已有独立图标。此次沿采用界面的纸白、墨色、朱红设计“书页＋山峰笔触＋红日”透明标志；配置legacy、adaptive前景/背景与monochrome，启动页复用。规格及通用验收读[图标操作](../../../general/operations/design-app-icon.md)。

实际源图1254×1254，有透明alpha；native层按本图增加14% inset，实测可见像素最大半径32.71dp，小于33dp安全圆半径。该数字仅适用于此图，不能成为其他应用的默认缩放值。APK包含四类mipmap资源和对应XML，API36模拟器安装后launcher可见，保留阅读数据。具体提示词、PNG、资源映射和截图归GFT-iew0uopm。

未验证各品牌launcher、实际主题单色开关及商店展示。图标需新APK，不能用OTA向1.0底座补齐。

最终检查曾误把动态dock中另一个应用的系统占位图当本App；未改无关App，完整应用列表及包名明确的详情页显示当前图标正常。已把对象识别检查提升为通用方法。不要将该次误判记录为Android drawable或本App图标缺陷。
