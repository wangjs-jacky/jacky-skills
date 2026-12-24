---
project: happy-paws
operation: bots-safe-area
status: partial
last_verified: null
---

# Bots 标题栏避让状态栏

2026-11-15：用户手机截图显示 Bots 标题、菜单和刷新按钮与状态栏重叠。源码确认 bots 路由关闭导航标题栏，而 BotsScreen 自定义 60 高标题栏外层为普通 View，没有消费安全区。

修复使用 react-native-safe-area-context 的 SafeAreaView 包裹页面，native edges 为 top/left/right；Web edges 为空以保持宿主布局。不要仅增加 paddingTop 却保持标题栏总高 60，避免压缩按钮区域。

在独立 sibling worktree happy--bots-safe-area 实施，BotsScreen.test.tsx 新增 Android/iOS/Web 边界检查；12 项组件测试通过。组件测试不证明设备实际 Insets 正确；未发布、未做真机视觉验收。原始证据为当前用户提供截图和工程对应源码/测试。无原生构建失败或设备修改。
