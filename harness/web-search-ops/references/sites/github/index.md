---
id: web-search-ops.site.github
site: github
title: GitHub
summary: 仓库、README、源码、Issue/PR 等一手资料与新近热点长尾仓检索
---

# GitHub

## 按目标选择

- **优先使用原生 `gh` / 官方 REST**：
  1. 读取已知仓库的 README、目录源码、实时 Star/`pushed_at`、Issue、PR、Release 与真实 LICENSE 等一手资料；
  2. 追 **48 小时内新近热点、低星或垂直小众长尾仓**（如最新 Prompt 合集、垂直中文工具、特定事件或论文复现）的检索与内容验真（这类任务无需强制先起浏览器走 HotRepo）。搜中文小众/新仓时避免把平台词与场景词全部 AND 在同一查询，并补跑单核心动作词 + `--sort updated` 或 `--created` 避开陈年中文垃圾库（细则见 `query-source`）。
- **优先组合 [HotRepo](../hotrepo/index.md)**：成熟赛道开源工具发现、找某项目同类替代品、选型横评与第三方排雷点评、GitHub 趋势/历史热榜及 Agent Skills 检索（无需用户点名 HotRepo 或内部赛道）；在 `gh search repos` 扫完大赛道后，也可按需用 HotRepo 交叉补漏（防短语匹配漏掉头部仓或仓名不含关键词的同类新秀）。
- 仅在明确需要页面交互或视觉核对时进入 GitHub Ego 自身站点目录。写评论、推送或合并继续按单独授权处理。

## 操作目录

| operation | intent | risk | last_verified | reference |
|---|---|---|---|---|
| [query-source](operations/query-source.md) | 查询 GitHub 一手资料与新近/长尾仓库检索 | low | 2026-12-24 | [操作](operations/query-source.md) |

就近证据导航：[操作及本机记录索引](operations/index.md)。
