---
site: hotrepo
operation: search-and-read-repo
title: 站内搜索项目并读取单仓库深度解读与同类竞品
risk: low
last_verified: 2026-12-16
---

# 站内搜索项目并读取单仓库深度解读与同类竞品

## 目标

通过 HotRepo 顶部全局搜索弹窗按关键词查找已收录的开源项目（或用 `/` 前缀速查技能），并进入单仓库页一次性提取中文深度解读、点评与约束、Hacker News 讨论，以及**直接镜像竞品（相关推荐）和同细分方向其他项目**，支撑同类横向对比调研。

## 前置条件与授权

仅在本次明确授权范围内执行；只读公开页面，无需登录。对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

- **按关键词搜项目**：任意 HotRepo 页面（推荐 `https://hotrepo.ai/zh`）顶部的 `button.search-trigger`（`aria-label="搜索项目和技能"`，快捷键 `Meta+K` / `Control+K`）。
- **已知仓库直达详情页**：`https://hotrepo.ai/zh/<owner>/<repo>`（英文版去掉 `/zh`）。

## 已验证步骤

1. **站内搜索（未知精确 `owner/repo` 或需按关键词捞初始候选集时）**：
   - 打开 `https://hotrepo.ai/zh`，完成 `waitForLoadState()` 后稍等客户端水合，再点击 `button.search-trigger`。
   - 核对 `document.querySelector("dialog.search-dialog")?.open === true` 后，在 `dialog.search-dialog input[type="search"]`（`aria-label="搜索项目，输入 / 搜技能"`）填入项目关键词。
   - 使用 `waitForFunction` 等待 `dialog.search-dialog a[href]` 出现异步搜索结果（通常 1–2.5 秒），再用 `page.evaluate()` 提取候选仓库的 `/zh/<owner>/<repo>` 链接、中文简介、分类与语言（若仓库包含技能包，结果中会同步附带 `/zh/agent-skills/<owner>/<repo>` 链接）。
   - 如需在全局弹窗里速查 Agent Skills，可在同一输入框输入 `/<关键词>`（如 `/ppt`），结果返回 `/zh/agent-skills/...` 链接。
2. **读取单仓库深度解读与同类竞品图谱（已有目标 `owner/repo` 或从搜索/榜单选出核心候选时）**：
   - 使用 `page.goto("https://hotrepo.ai/zh/<owner>/<repo>")` 并等待 `waitForLoadState()`。
   - 用 `page.evaluate()` 按结构化容器分块提取（不依赖全页快照）：
     - **基础定位与赛道面包屑**：`h1` 仓库名、顶部一句话描述与统计信息、以及 `a[href^="/zh/topics/"]` 的主赛道/细分方向直链（例如 `/zh/topics/developer-tools?area=coding-agents#all`，可用于反查同方向全量项目，无需让用户指定赛道）。
     - **正文解读与点评（`div.prose`）**：遍历 `div.prose` 内的每个 `h2` 及其后续兄弟节点（直到下一个 `h2`），自适应兼容不同仓库的章节标题（常见两套结构：“解决什么问题 / 有什么不同 / 适合谁 / 上手成本 / 点评”或“项目介绍 / 快速使用 / 使用约束 / HotRepo 点评”）。
     - **社区讨论（`section.hn`）**：提取 Hacker News 讨论标题、点赞数、评论数与日期（存在时读取）。
     - **直接镜像竞品（`相关推荐`）**：从 `section.similar-wide a.similar-item`（或对 `a.similar-item` 按 `href` 去重）提取最接近的同类替代项目，每条自带仓库名、中文一句话定位、语言与 Star 数。
     - **同细分方向其他项目（`section.related`）**：从 `section.related a.related-item` 提取同一细分赛道的相邻主流项目，用于补全横向对比池。
     - **一手源码与附带技能链接**：提取 `a[href*="github.com"]` 原仓库及 README 行号直链；若页面顶部提示自带 Agent 技能包，同步记录 `/zh/agent-skills/<owner>/<repo>` 链接。
3. **同类镜像对比闭环**：结合主项目及提取出的 `similar-item` / `related-item`，按需再打开 1–2 个高相关竞品的 `/zh/<owner>/<repo>` 读取点评与差异，最终汇总各项目定位、核心作用、差异与约束；对进入最终决策的仓库再用原生 `gh` 核实原仓库最新状态。

## 检查点

- 核对搜索弹窗打开状态后再输入关键词；输入项目词时不带 `/` 前缀，输入技能词时才带 `/` 前缀。
- 读取 `相关推荐` 时务必按 `href` 去重或只读 `section.similar-wide`，避免把响应式双副本（`similar-narrow` 与 `similar-wide`）误算成重复项目。
- 区分**直接镜像竞品（`a.similar-item`）**与**同方向其他项目（`a.related-item`）**，避免把定位相近的直接替代品和广义同赛道工具混为一谈。
- HotRepo 单仓库页的中文解读、点评与推荐排序属于聚合站视角，需与 GitHub 原仓库一手事实区分标注；并非所有 GitHub 仓库都已被收录。

## 成功标准

- 搜索路径：`dialog.search-dialog` 内渲染出与关键词相关的仓库链接列表（含路径和中文简介）。
- 详情与同类路径：单仓库页 `h1` 与目标 `owner/repo` 一致，读回 `div.prose` 正文/点评、原仓库 `github.com` 链接，以及 `a.similar-item` / `a.related-item` 中的同类仓库清单（若该页提供）。

## 失败模式与恢复

- **刚加载完成立即点击 `button.search-trigger` 弹窗未打开**：HotRepo 为 SSR 页面，在 `load` 事件刚触发时 Vue 可能尚未完成水合绑定。恢复方式：短暂等待水合（约 500–800ms）后点击，并检查 `document.querySelector("dialog.search-dialog")?.open`；若仍为 `false` 再补点一次。
- **冷启动搜索返回 0 条结果**：首次输入项目关键词时站内检索索引或接口有异步延迟（1–2.5 秒），不要在固定极短延时后直接判空；改用 `waitForFunction(() => document.querySelectorAll("dialog.search-dialog a[href]").length > 0, undefined, { timeout: 6000 })` 等待结果渲染。
- **硬编码 `div.prose` 内的单个中文标题导致漏抓点评或简介**：不同仓库的解读模板存在标题变体（如“点评”与“HotRepo 点评”、“解决什么问题”与“项目介绍”）。恢复方式：始终遍历 `div.prose` 下全部 `h2` 分节读取，不做死标题匹配。
- **`相关推荐`抓出两份完全重复的项目**：页面同时存在 `section.panel.similar-narrow` 与 `section.panel.similar-wide`。恢复方式：仅选 `section.similar-wide a.similar-item` 或按 `href` 去重。

## 验证证据

- 2026-12-07：Ego 实际验证 `https://hotrepo.ai/zh` 点击 `button.search-trigger` 打开 `dialog.search-dialog`，搜索 `"claude"` 读回 35 条仓库及关联技能包链接、搜索 `"/ppt"` 读回 20 条技能链接；并对比验证 `https://hotrepo.ai/zh/VoltAgent/awesome-design-md` 与 `https://hotrepo.ai/zh/stablyai/orca` 两类单仓库详情页，确认 `div.prose` 两种章节变体、`section.hn`、`section.similar-wide` / `section.similar-narrow` 双副本去重规律、`section.related a.related-item`、`a[href^="/zh/topics/"]` 细分赛道直链及精确 GitHub 原文链接。
- 2026-12-08：通过顶部全局弹窗搜索 Gemini，读回相关项目链接；随后在 CLIProxyAPI 详情页核对仓库标题、分节解读与点评、GitHub 原仓库链接、直接相关推荐及模型网关方向项目。该证据仅覆盖公开项目发现与页面读取，不代表模型调用、地区资格或代理出口实测。
- 2026-12-16，搜索 kling 时两个结果均由标签命中，仓库名和链接中均无该词。等待条件用弹窗内出现结果链接，再核对标签文本。读回 Open-Higgsfield 的项目名、原仓链接、接入限制、点评与同类项目。具体支持版本需另查源码。
