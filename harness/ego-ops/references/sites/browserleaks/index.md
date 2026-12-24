---
site: browserleaks
domains:
  - browserleaks.com
aliases:
  - BrowserLeaks 浏览器泄漏检测
updated: 2026-11-15
---

# browserleaks

## 平台特征

WebRTC 与 DNS 检测页面均可免登录访问并自动启动检测。页面先显示加载状态，最终结果异步填充；应等待对应检测单元格结束加载后读取。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [check-dns-leak](operations/check-dns-leak.md) | 等待 DNS 检测完成并汇总解析服务器的提供商和位置 | low | 2026-11-15 | [操作](operations/check-dns-leak.md) |
| [check-webrtc-leak](operations/check-webrtc-leak.md) | 读取当前浏览器的网页出口与 WebRTC 候选地址并区分检测中和最终结果 | low | 2026-11-15 | [操作](operations/check-webrtc-leak.md) |

## 站点级陷阱

本轮未验证站点级故障。初次加载时空结果不代表无泄漏；应按各 operation 的完成条件判断。
