---
site: hotrepo
operation: read-trending
title: 读取 GitHub 趋势与历史热榜
risk: low
last_verified: 2026-12-07
---

# 读取 GitHub 趋势与历史热榜

## 目标

按日期、周期（日/周/月/新项目）和编程语言读取 HotRepo GitHub 趋势榜，获取候选仓库清单及 Star 增量。

## 前置条件与授权

仅在本次明确授权范围内执行；只读公开页面，无需登录。对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

按查询维度直达中文路径（如需英文版，去掉 `/zh` 前缀）：

- 今日趋势：`https://hotrepo.ai/zh`
- 指定历史日榜：`https://hotrepo.ai/zh/daily/YYYY-MM-DD`
- 周榜 / 月榜 / 新项目榜：`https://hotrepo.ai/zh/trending/weekly`、`https://hotrepo.ai/zh/trending/monthly`、`https://hotrepo.ai/zh/trending/new`
- 周榜 / 月榜 / 新项目历史日期：`https://hotrepo.ai/zh/trending/{weekly|monthly|new}/YYYY-MM-DD`
- 按语言筛选（已验证 `python`、`typescript`、`javascript`、`go`、`rust`、`java`、`cpp`）：
  - 语言日榜：`https://hotrepo.ai/zh/trending/<lang>`
  - 语言 + 周期组合：`https://hotrepo.ai/zh/trending/<lang>/{weekly|monthly|new}`

## 已验证步骤

1. 在受控 Ego 任务空间复用同一 Page（`p1`），用 `page.goto()` 直达对应的日期/周期/语言 URL 并等待 `waitForLoadState()`。
2. 核对页面 `document.title`、`h1` 与目标榜单周期、语言和日期一致。
3. 优先用 `page.evaluate()` 提取主榜条目，避免整页 `snapshot()` 造成大段无用 DOM：
   - 仓库主链接匹配 `a[class*="rp-event-repo="]`（主榜项常见 `a.repo.stretched` 且含 `rp-event-name=Board+Repo+Click`、`rp-event-rank=`、`rp-event-period=`）。
   - 取其父级 `li`（如 `li.leader.lane` 或普通列表 `li`）提取去重后的仓库名（`owner/repo`）、HotRepo 详情路径（`/zh/<owner>/<repo>`）、当期 Star 增量、中文一句话简介、语言、总 Star、Fork、创建时间与赛道标签（`#开发工具` 等）。
4. 如需进一步核实候选仓库的 README、最近 Commit 或 License，将挑出的 `owner/repo` 交给 GitHub 原生 `gh` 操作或转入 `search-and-read-repo` 读 HotRepo 深度解读页。

## 检查点

- 核对 `h1` 标题与实际周期/语言匹配，防止因拼写错误落回默认页。
- 仅把页面主榜（`Board+Repo+Click` 对应的排序与增量）称为 HotRepo 榜单事实，不把侧边/底部推荐区混作主榜；按读取日期注明数据口径。

## 成功标准

页面 `h1` 与目标日期/周期/语言一致，且通过 DOM 读回至少一条主榜项目的仓库名、HotRepo 详情链接与 Star 增量。

## 失败模式与恢复

- 语言 slug 或历史日期超出站内收录范围时，页面可能为空榜或重定向；先检查 `location.href` 和 `h1`，再从榜单顶部的语言/周期筛选链接读取当前有效路径，不盲猜 URL。

## 验证证据

- 2026-12-07：Ego 依次实际验证 `https://hotrepo.ai/`、`https://hotrepo.ai/zh/daily/2026-12-06`、`https://hotrepo.ai/zh/trending/weekly`（31 条）、`https://hotrepo.ai/zh/trending/monthly`（34 条）、`https://hotrepo.ai/zh/trending/new`（60 条）与 `https://hotrepo.ai/zh/trending/python`（39 条），确认周期/语言/历史日期链接规律及 `a[class*="rp-event-repo="]` 与父级 `li` 提取方式。
