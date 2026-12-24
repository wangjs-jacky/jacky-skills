---
site: github
domains:
  - github.com
aliases:
  - GitHub
updated: 2026-12-15
---

# github

## 平台特征

PR页面的Conversation展示正文，顶部同时提供Commits、Checks和Files changed导航；标题附近展示Open状态、base／head分支和提交数量。GitHub可以在正文中直接展示固定源码提交对应的raw图片。

Actions的具体run页面提供Summary、整体Status和逐job状态；部署job可在摘要中展示已发布的Commit／Origin。工作流整体Success与实际发布job是否执行需要分开核对。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [customize-pinned-repos](operations/customize-pinned-repos.md) | 在已登录的 GitHub 个人主页通过 Customize your pins 弹窗取消旧置顶并勾选新置顶仓库。 | medium | 2026-12-12 | [操作](operations/customize-pinned-repos.md) |
| [verify-repository-about](operations/verify-repository-about.md) | 查看 GitHub 仓库公开标记及 About 网站，并验证正式站可打开。 | low | 2026-12-13 | [操作](operations/verify-repository-about.md) |
| [verify-published-readme](operations/verify-published-readme.md) | 在 GitHub 仓库实际页面检查默认分支的 README 和资源。 | low | 2026-12-13 | [操作](operations/verify-published-readme.md) |
| [verify-local-readme-render](operations/verify-local-readme-render.md) | 在发布前核对 Markdown 里的正文、图片、链接与窄屏布局 | low | 2026-11-25 | [操作](operations/verify-local-readme-render.md) |
| [embed-readme-video](operations/embed-readme-video.md) | 上传已授权视频并让同仓 README 首页直接播放 | medium | 2026-12-13 | [操作](operations/embed-readme-video.md) |
| [inspect-readme-media](operations/inspect-readme-media.md) | 只读确认 README 的证据顺序、内嵌视频元数据与可解码画面 | low | 2026-11-24 | [操作](operations/inspect-readme-media.md) |
| [delete-repository](operations/delete-repository.md) | 从 GitHub 仓库设置页确认并永久删除指定仓库，且不改动其他仓库 | high | 2026-11-24 | [操作](operations/delete-repository.md) |
| [verify-fork-commit](operations/verify-fork-commit.md) | 只读确认指定提交已出现在用户自己的 GitHub fork 中，而不是只存在于本地或上游仓库 | low | 2026-11-24 | [操作](operations/verify-fork-commit.md) |
| [inspect-publication-logs](operations/inspect-publication-logs.md) | 在目标job中核对实际发布步骤、源码及平台返回状态 | low | 2026-12-04 | [操作](operations/inspect-publication-logs.md) |
| [configure-oauth-client-and-verify-login](operations/configure-oauth-client-and-verify-login.md) | 在专用应用完成本人确认和私有配置，再验证真实资料授权与登录回调 | high | 2026-11-08 | [操作](operations/configure-oauth-client-and-verify-login.md) |
| [register-oauth-application](operations/register-oauth-application.md) | 在不改既有应用的前提下登记名称、主页与精确HTTPS回调 | medium | 2026-11-08 | [操作](operations/register-oauth-application.md) |
| [reenable-fork-workflows](operations/reenable-fork-workflows.md) | 在仓库Actions页恢复已暂停的既有工作流 | medium | 2026-12-06 | [操作](operations/reenable-fork-workflows.md) |
| [verify-release-summary](operations/verify-release-summary.md) | 只读核对已完成部署的摘要commit、origin与实际执行步骤 | low | 2026-12-10 | [操作](operations/verify-release-summary.md) |
| [verify-pr-description](operations/verify-pr-description.md) | 只读确认PR正文、稳定证据链接与验证边界正常展示 | low | 2026-12-15 | [操作](operations/verify-pr-description.md) |

## 站点级陷阱

本次未确认可复用的站点级失败模式。正文或图片加载成功不代表CI完成、合并或产品已上线。
