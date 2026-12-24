---
project: against-the-gods-reader
operation: build-apk
status: verified
last_verified: 2026-11-14
---

# 构建 Android 测试包

## 目标与条件

从此项目现有 Expo/RN 工程生成可校验 APK。已验证 Java17、SDK36、NDK27、RN0.81.5、Expo54及ARM64；升级时重新读依赖和生成配置，不把历史组合强加到新工程。

## 实际工作方法

1. 确认真实工程根、Git状态和当前已有产物；检查Node/npm、Java、SDK/NDK、Gradle wrapper、目标ABI及可用设备。按用户外盘规则核对挂载和身份；保留无关改动。
2. 在工程根预处理已授权内容后运行兼容依赖安装、类型检查及 `npx expo prebuild --platform android --no-install`。已生成目录先读再决定是否需要prebuild，不重置用户原生修改。
3. native构建在 `android/` 执行工程wrapper：`./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon`。SDK路径写本机忽略配置，不进共享文档或Git。
4. 检查实际APK、ABI、包名、minSdk和签名，再走[分发核验](deliver-apk.md)。编译通过只证明生成产物，不代表UI和真机通过。

## 已遇问题与恢复

- **相对路径和cwd错配**：曾在android目录运行面向工程根的脚本，出现读取src失败和local.properties路径错误。先核对pwd/实际文件，再切正确目录；不能把ENOENT归因于外盘或Gradle损坏。使用带空格的实际工程路径时正确引用。
- **类型推断错配**：header默认返回boolean的回调使其他void回调报错；显式标注回调返回类型后tsc通过。它是TS签名问题，不能描述成Android崩溃。
- `userInterfaceStyle`的系统UI提示不等于构建失败；以实际构建退出码、包和原生显示判断。此项目手动控制阅读主题，不声称所有系统UI跟随行为已测。
- 首次与缓存构建耗时不同，记录该次日志，不把单次缓存速度推广为稳定性能保证。没有出现的NDK/签名故障不补造解法。

## 成功标准及证据

实际Release APK存在、构建成功且类型检查通过，当前模拟器安装运行。原任务保留Gradle日志、包与签名读回；源日期2026-11-14。未验证iOS、32位/x86和商店签名。本次OPS整理未重新构建，不能刷新验证日。
