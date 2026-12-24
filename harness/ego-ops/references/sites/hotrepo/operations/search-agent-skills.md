---
site: hotrepo
operation: search-agent-skills
title: 浏览与检索 Agent Skills 及单技能详情
risk: low
last_verified: 2026-12-14
---

# 浏览与检索 Agent Skills 及单技能详情

## 目标

在 HotRepo Agent Skills 中按细分分类或任务关键词发现技能，并进入单技能详情页核对适用场景、安全提示（附带脚本数）、安装命令与 GitHub 原始 `SKILL.md` 链接。

## 前置条件与授权

仅在本次明确授权范围内执行；只读公开页面，无需登录。不会自动执行页面上的安装命令；如需安装任何技能，必须另行征得用户明确确认。

## 入口

- Agent Skills 导航首页：`https://hotrepo.ai/zh/agent-skills`
- 按分类直达：`https://hotrepo.ai/zh/agent-skills?area=<area-slug>`（已验证示例：`ai-engineering--agent-frameworks`、`developer-tools--agent-skills`、`developer-tools--frontend`、`developer-tools--backend`、`developer-tools--code-review`、`developer-tools--testing`、`productivity--documents-office`、`productivity--research`、`productivity--content-writing`、`media--video-making`）
- 单技能详情页：`https://hotrepo.ai/zh/agent-skills/<owner>/<repo>/<skill>`（英文版去掉 `/zh`）

## 已验证步骤

1. **按分类浏览**：直接 `page.goto("https://hotrepo.ai/zh/agent-skills?area=<area-slug>")` 等待加载后，用 `page.evaluate()` 读取 `a[href^="/zh/agent-skills/"]` 卡片的名称、安装量、简介、作者与详情链接。
2. **按任务关键词搜索**：
   - 打开 `https://hotrepo.ai/zh/agent-skills`，在页面主体可见搜索框 `input.search-input`（`aria-label="想让 AI 帮你做什么？比如做 PPT、写测试、查 SEO"`）调用 `page.fill("input.search-input", "<关键词>")` 后按 `Enter`（或直接点击页面上的任务快捷词按钮）。
   - 等待结果列表刷新（页面原地更新，URL 保持 `/zh/agent-skills`，顶部会显示类似“「关键词」找到 N 个，先列安装最多的 60 个”），再用 `page.evaluate()` 提取 `a[href^="/zh/agent-skills/"]` 列表。
   - 也可在任意 HotRepo 页面的全局搜索弹窗中输入 `/<关键词>` 快速检索技能。
3. **读取单技能详情页**：
   - 导航至候选技能的 `/zh/agent-skills/<owner>/<repo>/<skill>`。
   - 用 `page.evaluate()` 读取 `h1` 技能名、所属仓库、安装量、分类、各章节（`适合什么时候用`、`举个例子`、`它会怎么做`、`安装前须知`）、`pre`/`code` 中的 `npx skills add ...` 安装命令，以及 `a[href*="github.com"]`（“在 GitHub 上看技能文件”）直链。

## 检查点

- 页面内隐藏的全局搜索框与主体可见的 `input.search-input` 同为 `type="search"`；在 `/zh/agent-skills` 搜技能时必须定位 `input.search-input`，不要盲选第一个 `input[type="search"]`。
- 安装量和排序属于 HotRepo 聚合统计，不直接等同于质量或安全性；决定采用前应查看“安装前须知”（是否包含可执行脚本）并通过 GitHub 直链复核原始 `SKILL.md`。

## 成功标准

- 列表/搜索路径：读回匹配目标分类或关键词的至少一条技能卡片（含名称、安装量、简介与 `/zh/agent-skills/...` 详情链接）。
- 详情路径：单技能页 `h1` 与目标技能一致，且读回用途说明、安装命令和指向 `github.com` 的 `SKILL.md` 链接。

## 失败模式与恢复

- **定位到隐藏的全局搜索框导致输入无响应**：`/zh/agent-skills` 页面 DOM 中第一个 `input[type="search"]` 是宽高为 0 的隐藏弹窗输入框。恢复方式：明确使用 `input.search-input` 填充并按 `Enter`，再核对主体区域是否出现命中计数与更新后的 `a[href^="/zh/agent-skills/"]` 卡片。

## 验证证据

- 2026-12-07：Ego 实际验证 `https://hotrepo.ai/zh/agent-skills?area=ai-engineering--agent-frameworks`（60 条技能卡片）、在 `https://hotrepo.ai/zh/agent-skills` 用 `input.search-input` 搜索 `"PPT"`（原地命中 117 个并展示前 60 个），以及读取单技能详情页 `https://hotrepo.ai/zh/agent-skills/anthropics/skills/pptx`（确认场景说明、脚本安全须知、`npx skills add` 安装命令与 GitHub `SKILL.md` 直链）。
- 2026-12-14：搜索“流程图”命中 25 个条目。打开 drawio 技能详情，读回适用场景、脚本提示与安装命令。页面提供多种助手选项，GitHub 直链指向 Cursor 子目录，选用前需按目标助手复核仓库目录。
