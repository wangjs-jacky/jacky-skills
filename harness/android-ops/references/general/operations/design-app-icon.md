---
scope: general
operation: design-app-icon
status: verified
last_verified: 2026-11-15
---

# 设计并验收应用图标

## 来源与当前状态

2026-11-15用户指出已交付阅读App缺少独立图标；查源码确实没有icon/adaptiveIcon。将此真实遗漏提升为所有Android应用的交付检查。以下尺寸已查官方文档；图标源文件存在和尺寸正确仍不等于原生安装验收。

## 设计与规格

- 设计与产品身份一致、缩小可辨识的标志，避免把长标题、整张封面或手机mockup缩成图标。
- Expo项目源图使用正方形PNG，1024×1024为推荐源尺寸；按当前SDK配置icon与android.adaptiveIcon，不手工复制所有密度文件来绕过生成器。
- Android adaptive图标前景/背景层按108×108dp画布；关键标志保持在中心直径66dp圆形安全区内，不为系统遮罩预画外框/阴影。foreground应有真实透明背景，background独立指定。
- 需要主题图标时提供monochrome层；系统使用其形状着色，不靠固定红色在所有主题下可见。
- mdpi等原生输出由当前平台工具按密度生成。Play上架图标是单独商店素材，发布前按当前商店规范另核对，不能把launcher源图直接当商店验收完成。

## 验证

记录设计来源/提示词及资产路径→核对PNG像素、alpha和安全区→检查Expo配置→重新构建APK→解包核对mipmap/adaptive资源→安装后查看启动器图标及系统遮罩。图标属于原生资源，旧包不能仅靠OTA补齐。

## 官方来源（2026-11-15读取）

- [Expo app icons](https://docs.expo.dev/develop/user-interface/app-icons/)
- [Android adaptive icons](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive)

2026-11-15：已在Expo54/Android API36 ARM64模拟器安装实际APK，解包确认legacy/adaptive/monochrome资源与更新后的launcher标记，启动页已生成。生成源PNG实际尺寸须读回，不能只相信提示词的1024；本次用alpha像素半径检查安全圆，并以native inset适配，而非只检查包围盒宽高。具体图像、提示词、尺寸与原生截图归阅读工程升级task。未验证所有launcher遮罩、主题图标设置、商店素材或用户真机。

## 避免验收误认

共享模拟器或预测型启动器的dock/推荐栏可能显示另一个应用，不能把相邻图标或占位图直接归因于当前包。先在完整应用列表核对应用标签，再用显式package的应用详情页确认资源；当前阅读App的最终复核曾因此误判，完整列表和包名详情证实自身图标正常。遇到不一致先核对对象，不盲目重做图标或清启动器数据。
