---
site: hotrepo
operation: read-topic
title: 按赛道分类与细分方向发现热门仓库
risk: low
last_verified: 2026-12-07
---

# 按赛道分类与细分方向发现热门仓库

## 目标

在 HotRepo 分类目录与单赛道页按技术领域、细分方向（`area`）和分页读取热门 GitHub 仓库及每周更新的赛道趋势简报，用于面向具体技术方向的开源调研。

## 前置条件与授权

仅在本次明确授权范围内执行；只读公开页面，无需登录。对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

- 赛道总览页：`https://hotrepo.ai/zh/topics`（列出全部 14 个主赛道与细分方向入口）
- 单赛道直达：`https://hotrepo.ai/zh/topics/<topic-slug>`
  - 已验证 14 个主赛道 slug：`developer-tools`（开发工具）、`machine-learning`（机器学习）、`ai-engineering`（AI 工程）、`data`（数据）、`devops`（运维与部署）、`security`（安全）、`productivity`（效率工具）、`system-tools`（系统工具）、`networking`（网络与通讯）、`media`（多媒体与设计）、`learning`（学习资源）、`games`（游戏）、`hardware`（硬件与物联网）、`finance`（金融）
- 细分方向与分页直达：`https://hotrepo.ai/zh/topics/<topic-slug>?area=<subarea>#all`（如 `ai-engineering?area=agent-frameworks#all`、`developer-tools?area=coding-agents#all`）；翻页使用 `&page=<n>#all` 或 `?page=<n>#all`。

## 已验证步骤

1. **由执行方隐式映射赛道，不向用户索要赛道名**：根据用户的自然语言调研目标，自行匹配最贴近的主赛道 slug 后直接 `page.goto()` 打开 `/zh/topics/<topic-slug>`（或带 `?area=<subarea>#all`）；若不确定细分方向，可先打开 `/zh/topics` 读取 `a[href^="/zh/topics/"]`，或先用 `search-and-read-repo` 搜出 1 个代表项目并从其详情页 `a[href^="/zh/topics/"]` 面包屑反查所属细分赛道。
2. 等待 `waitForLoadState()` 后，用 `page.evaluate()` 分区提取调研信息：
   - **每周赛道趋势简报**：读取 `section.brief` 文本（含周期范围、主流增长方向及代表项目）。
   - **细分方向筛选按钮**：读取页面中带 `chip` 类的按钮（当前选中项含 `on` 类），可确认所有细分方向及各自收录数量。
   - **全部 / 筛选后的项目列表**：先定位 `<h2 id="all">`（文本类似“全部 N 个项目”），在其所在的父容器内提取排在 `#all` 之后的项目链接 `a[class*="rp-event-repo="]` 及其父级 `li`，读取仓库名、一句话中文简介、历史最高榜位、语言、总 Star、Fork、创建时间与最近上榜日期。
3. 需要查看更多候选项目时，读取分页链接（如 `a[href*="page=2#all"]`）继续翻页，或将选中的候选仓库交给 `search-and-read-repo` / 原生 `gh` 做深度对比。

## 检查点

- 区分**顶部近期摘要区**与**下方 `#all` 细分筛选列表**：带上 `?area=<subarea>` 时，页面顶部 `rp-event-block=recent` 摘要块仍展示整个主赛道的近期新上榜项目，真正的细分筛选结果位于 `<h2 id="all">` 下方。
- 标注 `section.brief` 中的统计周期（如“根据某月某日 – 某月某日的上榜数据，每周更新”），不把阶段性上榜汇总等同于 GitHub 全站总榜。

## 成功标准

页面 `h1` 显示目标赛道名称，且成功读回 `section.brief` 简报（如该赛道提供）以及 `#all` 下方至少一条仓库卡片的名称、简介、Star 数和详情链接。

## 失败模式与恢复

- **把 `#all` 当成列表容器导致提取为 0 条**：已验证 `#all` 是 `<h2 id="all">` 标题节点，不是包裹列表的 `<section>`。应以 `#all` 为位置锚点，在其父容器或后续列表节点中查询 `a[class*="rp-event-repo="]`，不要调用 `document.querySelector("#all").querySelectorAll(...)`。

## 验证证据

- 2026-12-07：Ego 实际验证 `https://hotrepo.ai/zh/topics`（确认 14 个主赛道及多组 `?area=` 细分方向链接）、`https://hotrepo.ai/zh/topics/ai-engineering`（确认 `section.brief` 周度趋势简报与分页）以及 `https://hotrepo.ai/zh/topics/ai-engineering?area=agent-frameworks#all`（确认 `<h2 id="all">` 为标题锚点且父容器内可读回 30 条当页筛选仓库）。
