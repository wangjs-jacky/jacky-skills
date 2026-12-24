---
site: hongguo-web
domains:
  - 127.0.0.1
  - hongguo.paws.rodeo
aliases:
  - 红果Web
updated: 2026-11-25
---

# hongguo-web

## 平台特征

公网浏览和播放无需手输令牌；下载及任务管理使用独立本人身份。本人登录后刷新保留，退出回到访客模式。Web 6 直接运行红果 App 1.2.32 的原版 Wails 前端，保留原版侧栏、竖屏播放器、右侧互动栏和全部 hash 路由；`adapter.js` 把原版接口映射到本站 REST，收藏、历史、点赞、预约和追更保存在当前浏览器。排行榜、搜索、新剧和剧集详情使用真实目录。播放优先使用官方 7.4.3.32 取流模型与本机 `hg-resolve` 侧车；兼容模式按所选分集提供真实 H.264。扫码页通过「已在手机确认」或返回本页的可见性变化触发一次状态检查，公网已验证未确认反馈，真实手机确认后的账号恢复另验。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [verify-qr-confirmation-feedback](operations/verify-qr-confirmation-feedback.md) | 验证扫码页的用户触发检查及页面对扫码结果的反馈。 | low | 2026-11-25 | [操作](operations/verify-qr-confirmation-feedback.md) |
| [verify-compatible-episode-content](operations/verify-compatible-episode-content.md) | 在不支持 HEVC 的浏览器路径中，确认切集后实际播放所选分集的完整画面。 | low | 2026-11-25 | [操作](operations/verify-compatible-episode-content.md) |
| [verify-login-qr-and-sidebar](operations/verify-login-qr-and-sidebar.md) | 验证公网登录页二维码真实可显示，并确认侧栏不再出现打赏与作者块 | low | 2026-11-25 | [操作](operations/verify-login-qr-and-sidebar.md) |
| [verify-real-source-playback](operations/verify-real-source-playback.md) | 从原版播放页确认真实分集接口返回可播放流，并验证本机和公网播放推进 | low | 2026-11-24 | [操作](operations/verify-real-source-playback.md) |
| [verify-app-structure-port](operations/verify-app-structure-port.md) | 验证 App 原版前端复用与真实内容入口 | low | 2026-11-23 | [操作](operations/verify-app-structure-port.md) |
| [verify-public-owner-boundary](operations/verify-public-owner-boundary.md) | 验证访客目录、本人管理授权与退出隔离 | low | 2026-11-16 | [操作](operations/verify-public-owner-boundary.md) |
| [verify-open-access](operations/verify-open-access.md) | 打开或刷新后无需输入令牌即可浏览短剧 | low | 2026-11-15 | [操作](operations/verify-open-access.md) |
| [verify-video-site-layout](operations/verify-video-site-layout.md) | 在视频内容站布局下验证发现、搜索、详情、演员、播放和返回关系 | low | 2026-11-15 | [操作](operations/verify-video-site-layout.md) |
| [verify-online-playback](operations/verify-online-playback.md) | 用真实短剧静音验证播放、拖动、切集、连播和兼容续播 | low | 2026-11-15 | [操作](operations/verify-online-playback.md) |
| [verify-public-access](operations/verify-public-access.md) | 通过普通公网HTTPS打开Web并验证令牌连接、目录和实时事件 | low | 2026-11-15 | [操作](operations/verify-public-access.md) |
| [verify-private-https-access](operations/verify-private-https-access.md) | 从实际客户端浏览器验证私网HTTPS连接和真实目录 | low | 2026-11-15 | [操作](operations/verify-private-https-access.md) |
| [browse-search-favorite](operations/browse-search-favorite.md) | 在独立Web端连接服务、发现真实剧集并保存本机追剧 | low | 2026-11-15 | [操作](operations/browse-search-favorite.md) |

## 站点级陷阱

早期播放失败和后续V2修复均以原项目验收文档为准；不能用目录成功代替播放。特殊ByteVC2编码仍只验证组件，不计入真实实播通过范围。
