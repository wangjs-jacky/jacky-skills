---
project: happy-paws
operation: settings-select-android
status: partial
last_verified: null
---

# Android 设置选择器打开报错

2026-12-19，Terminal 深色模式点击外观下拉框时，API 36 开发壳在渲染原生弹层阶段抛出 Invalid accessibility role value，尚未触发浅色回调。原生 SettingsSelect 把 Web 的 listbox 用类型断言传给 RCTView，React Native 0.83.1 Android 角色解析拒绝该值。移除角色断言，单选用 radiogroup 和 radio，多选用 list 和 checkbox，保留独立的 Web 实现。

原版在模拟器复现，新增两项回归均先失败。相同原生页面在修复后切浅色、冷启保留、切深色及跟随系统、返回关闭通过，多选使用合成选项验证连续勾选和返回。75 项回归和类型检查通过。旧开发壳通过 Metro 运行单页，开发菜单显示的 runtime 与 APK 内置资源不同，不能据此认定已运行目标 OTA。未发布，完整正式 App、实体手机和 TalkBack 未验。

工程证据见安装根 projects.local.md 的 settings-select-android。共性检查见[原生验收](../../../general/operations/verify-native-data.md#原生弹层的无障碍角色)。

2026-12-19 正式更新补验。API 36 隔离模拟器已确认正式应用加载目标 OTA，进入设置后选择深色再切浅色，冷启动保持。中文页面再次核对三项的勾选、说明与明暗变化，恢复原设置后清理本轮设备。实体手机及 TalkBack 仍未验。详见[生产复验](android-compatibility-audit.md#正式应用复验)。
