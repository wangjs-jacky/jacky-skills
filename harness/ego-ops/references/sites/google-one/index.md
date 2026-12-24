---
site: google-one
domains:
  - one.google.com
aliases:
  - Google One
  - Google AI 方案
updated: 2026-12-09
---

# google-one

## 平台特征

- 复用浏览器已登录的 Google 账号态；左侧主导航包含“首页（`/home`）”“存储空间（`/storage`）”“福利（`/benefits`）”“管理会员资格（`/manage-membership`，跳转至 `/settings?expand=upgrade`）”和“Google AI（`/ai`）”。
- 页面为动态单页应用，常规 DOM 与文本快照完整可读，无需视觉坐标定位。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [inspect-ai-plan-and-benefits](operations/inspect-ai-plan-and-benefits.md) | 查看 Google One 方案与 AI 权益 | low | 2026-12-09 | [操作](operations/inspect-ai-plan-and-benefits.md) |

## 站点级陷阱

- `page.goto()` 在代理延迟较高时可能因等待 `load` 事件而触发 `PageNavigationTimeoutError`，但页面往往已经提交并处于 `interactive` 状态，DOM 主内容可正常读取；恢复方式为捕获导航超时后短等待页面内容就绪，再执行 `snapshot({ scope: "full_page" })` 或正文读取，切勿盲目新建任务空间。
- 福利详情页中的“前往 Google Flow”等外部产品入口可能跳转至独立域名（如 `flow.google.com`），受前端大体积静态资源与代理链路影响加载明显慢于 `one.google.com`。
