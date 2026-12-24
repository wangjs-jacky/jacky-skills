---
project: happy-paws
operation: usage-activity-heatmap
status: partial
last_verified: null
---

# 用量活动日历与触控明细

## 目标与适用边界

2026-11-26。共享 UsagePanel 接入独立年度日历；Web交互放在 `.web.tsx`，原生展示使用React Native/Unistyles及已有Animated，不引入DOM、Motion、Tailwind或新原生模块。日期数据沿用执行端汇总，缓存属于输入、推理属于输出，不能再相加。

## 本轮遗漏与修正

- 初版只是流式展开明细，没有参考组件的覆盖展开和指标衔接，也没有受控/非受控开关接口；v2改为卡片内有界绝对覆盖面板，内部滚动呈现三项真实指标和说明，不依赖展开高度推动整页。
- 13px格子配合hitSlop=1仍受13px父容器边界限制，不能当作合格触控区。v2保留紧凑点选，另加最小高度44dp的前一天/后一天文字按钮及明确的当前日期；这些是源码和组件回归证据，实际设备上的命中尺寸、拖动误触仍待验证。
- 运行时减少动态事件可能先于异步初读返回。v2先订阅reduceMotionChanged，标记是否已收到更新，再决定是否采用初读结果，避免旧Promise盖掉新偏好；卸载时移除订阅、停止动画。
- 组合回归的UsagePanel React Native mock没有Animated/AccessibilityInfo，导致测试组件无法挂载；补齐必要mock后原17项语义和断言全部保留。这是测试环境兼容修正，没有据此判为原生产品故障。

## 实施方法

1. 共享日期模型、强度分档、三项互斥指标和月份碰撞过滤。完整365天横向查看，选中与焦点使用独立外圈，不能覆盖原热度底色。日期范围按宿主时区；日期/布局/快照更新不反复夺走历史滚动位置。
2. 共享open/defaultOpen/onOpenChange契约。受控模式只请求父层改变，不乐观修改界面；父层仍保持false时，两个独立操作可以各请求true。非受控同批快速开关应得到true→false，不能把回调放入可能重复执行的React updater。
3. 使用一个面板progress驱动opacity/translate和图标栈到三行指标的交叉过渡，关闭/重开前停止旧动画。绝对面板边界由布局测量更新，height/颜色保持普通布局和主题值，不交给native driver。原生采用整体日历轻量入场，不做365个独立动画节点，也不宣称实现了Web的layoutId共享布局。
4. 覆盖层展开后屏蔽背后日历的点按和辅助技术读取；明细关闭态不可访问。日期切换更新当前指标并把内部明细定位到开头；缺失快照恢复后只对新物理ScrollView重新初始化一次，不能沿用旧视图的初始化标记。
5. 无障碍减少动态尚未读回时先使用静态状态；启用时立即定位到开关目标，不保留过渡。测试初读/事件先后、运行时切换及卸载清理；真机另验系统设置、屏幕阅读器和快速手势。

## 本轮已有证据

2026-11-26，Native v2组件8项及UsagePanel组合17项通过，App完整TypeScript检查通过。组件回归覆盖：完整日期范围与精确可访问计数、缓存不双计、覆盖面板和日期控制、受控/defaultOpen/快速开关、减少动态初读与运行时事件竞态及卸载、缺失快照恢复和新数值、普通数据更新不重置历史位置。

复跑入口：happy-app中运行 `pnpm exec vitest run sources/components/usage/CodexActivityHeatmap.native.test.tsx sources/components/usage/UsagePanel.test.tsx`；完整类型检查为 `pnpm exec tsc --noEmit --incremental false`。Web组件、真实浏览器和主题的证据由工程报告另列，不能替代Android原生证据。

## 未验证与发布边界

开发阶段未构建、安装或发布。用户随后明确授权合并上线，既有CI已发布preview与production OTA，固定清单/meta、源码来源和实际主包hash核对通过，production latest与目标清单一致。ADB本轮仍没有连接设备，实际安装、下载重载及真机验收未完成。尚未验证：覆盖面板的实际原生几何和滚动末尾、44dp控制实际命中、快速手势/动画帧率、系统减少动态变化及屏幕阅读器焦点。当前仍为partial，last_verified保持null，不把11月26日记为真机成功。精确发行回执由Release OPS本机索引的用量与活动日历记录维护。

没有原生依赖、权限、图标或runtime变化；既有图标与OTA/APK/回滚契约保留，不因共享JS修改自行重建APK。后续共享JS发布沿用项目既有渠道/runtime，制品、安装与用户手机实际加载分别验收。本记录不授予发布或设备操作权限。

## 唯一来源

唯一工程报告：Happy仓库 `docs/validation/codex-usage-activity.md`。原生实现入口为happy-app的 `sources/components/usage/CodexActivityHeatmap.tsx`，独占回归为 `CodexActivityHeatmap.native.test.tsx`；共享控制与展示规则分别为 `useActivityDisclosure.ts`、`activityPresentation.ts`。

跨项目可复用的动画驱动、减少动态竞态和密集图表触控判断已合入[通用基线](../../../general/baseline.md#实现与打包)；本操作只保留Paws适配与本轮证据，不另建经验副本。
