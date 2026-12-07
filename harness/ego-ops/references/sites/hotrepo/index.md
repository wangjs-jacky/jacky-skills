---
site: hotrepo
domains:
  - hotrepo.ai
aliases:
  - HotRepo
updated: 2026-12-07
---

# hotrepo

## 平台特征

- HotRepo 是公开免登录的 GitHub Trending 与开源项目聚合站（SSR Vue 应用），中英文路径对称（中文加 `/zh` 前缀，英文无前缀）。
- 核心调研入口覆盖：趋势榜（今日 `/zh`、历史日榜 `/zh/daily/YYYY-MM-DD`、周榜/月榜/新项目榜 `/zh/trending/{weekly|monthly|new}` 及历史归档、语言榜与语言+周期组合 `/zh/trending/<lang>[/{weekly|monthly|new}]`）、14 个赛道主题目录（`/zh/topics` 及 `/zh/topics/<topic>?area=<subarea>#all`）、站内全局搜索弹窗（项目搜索与 `/` 前缀技能速查）、单仓库中文深度解读页（`/zh/<owner>/<repo>`），以及 Agent Skills 导航与详情页（`/zh/agent-skills`）。
- 站内另提供开发者推荐合集（`/zh/picks`）与月报/周刊归档（`/zh/reports`）作为公开浏览入口。
- 页面展示的榜单排名、Star 增量、中文解读、AI 点评和安装量均为聚合站视角，报告时按读取日期标注来源；如需仓库一手源码、最新 Commit、Issue 或 License 事实，继续用 GitHub 原生 `gh` 核对。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [read-trending](operations/read-trending.md) | 按日期、周期、语言或新项目榜读取 HotRepo GitHub 趋势榜 | low | 2026-12-07 | [操作](operations/read-trending.md) |
| [read-topic](operations/read-topic.md) | 在 HotRepo 分类目录与单赛道页按技术领域、细分方向和分页读取热门 GitHub 仓库及周度趋势简报 | low | 2026-12-07 | [操作](operations/read-topic.md) |
| [search-and-read-repo](operations/search-and-read-repo.md) | 通过 HotRepo 顶部搜索弹窗检索仓库，并读取单仓库页的中文解读、点评、HN 讨论、同类竞品（相关推荐/同方向项目）与 GitHub 源码直链 | low | 2026-12-07 | [操作](operations/search-and-read-repo.md) |
| [search-agent-skills](operations/search-agent-skills.md) | 在 HotRepo Agent Skills 按分类或任务关键词检索技能，并读取单技能详情与安装命令 | low | 2026-12-07 | [操作](operations/search-agent-skills.md) |

## 站点级陷阱

- **列表页优先轻量提取，避免全页快照膨胀**：HotRepo 榜单、赛道和 Skills 列表单页可达 30–60 张卡片，整页 `page.snapshot()` 容易超过上万字符。确认页面结构后，优先用 `page.evaluate()` 按稳定链接或容器提取所需字段（排名、仓库名、增量、语言、简介、链接），减少上下文开销。
- **SSR 首次水合延迟**：刚完成 `waitForLoadState()` 时，顶部 `button.search-trigger` 等交互按钮可能尚未完成客户端事件绑定，立刻点击可能无反应；短暂停留或在点击后核对目标状态（如 `dialog.search-dialog` 的 `open` 属性为 `true`）后再继续输入。
- **长任务中连续完成多页核对**：如需在同一调研里连续读取多个 HotRepo 页面，应在同一 Ego 任务空间内复用同一 Page（`p1`）一口气完成导航和读回后再做文件整理，避免长时间闲置导致任务空间失效。
