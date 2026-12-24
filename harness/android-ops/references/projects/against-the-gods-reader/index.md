---
project: against-the-gods-reader
updated: 2026-11-18
---

# 《逆天邪神》Android 阅读 App

由单书扩展为三本 EPUB 的离线书架，保留原 TXT 版与旧记录。首批验证组合为 Expo SDK 54、React Native 0.81.5、Java 17、Android SDK/API 36、ARM64 模拟器；这些是该次条件，不是所有项目强制版本。依赖及实际 native 配置以工程当前文件为准。

源码和运行事实留在原工程与原 Goal First task；本页提供方法路由。首次整理为2026-11-15，实际业务验证日期以 operation 为准，不能把整理日当新一轮原生验收。

## 通用与当前升级

每次先读[通用基线](../../general/baseline.md)；图标与OTA共性方法分别归[图标](../../general/operations/design-app-icon.md)和[OTA](../../general/operations/self-hosted-ota.md)。原1.0包缺图标且关闭OTA，用户已要求修复；当前升级与真实证据归本机导航中的GFT-iew0uopm；图标和OTA已在API36 ARM64模拟器验证，用户真机仍待验。

## 按目标阅读

| 用户目标 | operation | 知识状态 | 实际验证日 |
|---|---|---|---|
| 导入 EPUB、多书和版本隔离 | [import-epub-library](operations/import-epub-library.md) | verified，API36 ARM64模拟器 | 2026-11-17 |
| 本机中文朗读和二级菜单 | [system-reading-aloud](operations/system-reading-aloud.md) | verified，系统引擎＋原生模拟器 | 2026-11-15 |
| 补独立图标和启动体验 | [design-app-identity](operations/design-app-identity.md) | verified，原生模拟器 | 2026-11-15 |
| 多版本OTA、端上选择和后台回滚 | [configure-ota](operations/configure-ota.md) | verified，隔离FC/OSS＋原生模拟器 | 2026-11-15 |
| 生成可安装测试包、处理cwd/类型问题 | [build-apk](operations/build-apk.md) | verified，当前模拟器组合 | 2026-11-14 |
| 审计内容、打包字体/图片及离线正文 | [bundle-offline-content](operations/bundle-offline-content.md) | verified，源内容守恒 | 2026-11-14 |
| 滚动/字号/导航后恢复文本 | [restore-text-anchor](operations/restore-text-anchor.md) | verified，原生模拟器 | 2026-11-14 |
| 进度/书签/设置跨重启保留 | [persist-local-state](operations/persist-local-state.md) | verified，含失败回归 | 2026-11-14 |
| 飞行模式和前后台/强杀验收 | [verify-offline-lifecycle](operations/verify-offline-lifecycle.md) | verified，原生模拟器 | 2026-11-14 |
| 保存失败/空正文有真实反馈 | [inject-storage-failures](operations/inject-storage-failures.md) | verified，可丢弃模拟器 | 2026-11-14 |
| 截图、可播放录屏与交付 | [capture-evidence](operations/capture-evidence.md) | verified，媒体交付 | 2026-11-14 |
| 解释首次layout耗时和内存快照 | [measure-runtime](operations/measure-runtime.md) | verified，当前测量口径 | 2026-11-14 |
| 验签、绑定源码和私有Release取包 | [deliver-apk](operations/deliver-apk.md) | verified，认证下载 | 2026-11-18 |

## 问题与未完成项

从[完整问题路由](issues.md)进入，不将所有记录归为已解决。真机安装兼容、长章手感、端到端性能、功耗和长期内存未验证；iOS未构建，商店签名/发布、32位/x86覆盖未验证。App任务仍可处于review，即使某个操作方法已verified。

本书标题缺号与错号交织，不等于能证明原书缺失多少正文；详细审计与本机资产哈希只在原报告维护。界面中的示例进度不作为真实阅读记录。
