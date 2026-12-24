---
site: two26-studio
domains:
  - two26.studio
aliases:
  - Two26 Studio
updated: 2026-12-02
---

# two26-studio

## 平台特征

公开作品集无需登录。首页提供 Work、About us 与 Let’s Talk；Work 为项目列表，项目有独立详情地址。当前标题与获奖提交预览的文案可能不同，应以实际页面为准。

Let’s Talk 在当前地址上打开覆盖面板，按合作咨询与求职用途展示邮件入口；Escape 可关闭并回到原页面。标题视觉使用大写，但原始文本可能保留大小写；定位与等待时按当前可访问名称或规范化文本处理。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [inspect-hand-drawn-motion](operations/inspect-hand-drawn-motion.md) | 区分驱动方式并核对中间态与返回 | low | 2026-12-02 | [操作](operations/inspect-hand-drawn-motion.md) |
| [inspect-portfolio-journey](operations/inspect-portfolio-journey.md) | 读取首页结构、项目列表与案例，并验证合作面板的打开与关闭 | low | 2026-12-02 | [操作](operations/inspect-portfolio-journey.md) |

## 站点级陷阱

本轮未建立可复现且根因明确的站点级缺陷。转场、滚动与覆盖面板的 DOM 状态可能先于最终画面，关键截图须实际查看；不把中间动画帧作为最终显示结果。
