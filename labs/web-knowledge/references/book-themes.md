# 可复用稳定 HTML 模板库与固化组件（v0.5.0）

为避免每次新建知识书都从零拼装壳层、重造排版或遗漏交互细节，`web-knowledge` 现提供 **2 套同等能力的官方零依赖离线模板**、**1 套含触感微交互的通用组件库**（详单见 [交互组件选型菜单](component-catalog.md)）、**`WKP-` 不可变写作风格配方继承机制**（见 [风格档案与 `--p` 继承](style-profiles.md)）以及 **1 条一键建书脚手架命令**。

所有模板均遵循同一套 `window.WK` v1 接口，天然集成 `assets/engine/workbench.{js,css}` + `build.mjs` 的 **`dev` / `publish` 双目标分离**，生成的书工程 100% 独立自包含、零外部 CDN 依赖、不依赖已安装 Skill 路径。

---

## 一、目前有几套官方模板？（共 2 套，能力 100% 对齐）

| 模板 ID | 位置 | 视觉气质与版面骨架 | 最适合什么书 / 教程 |
| --- | --- | --- | --- |
| **`jacky-blog-book`**（现代博客书 · 默认首选） | `assets/themes/jacky-blog-book/` | 浅雾可折叠左目录（`#F6F8FA`、`你已经读了 N %`、碧青高亮条、`Ctrl+B` 收起展开）+ 顶部章节氛围视觉横幅（内置 4 张印象派油画风格兜底头图，支持按章覆盖 `heroImage`）+ 920px 居中纯白柔影阅读卡 + 右下角 Lucide 6 键浮动控制列（无衬线/衬线、独立 `A↑`/`A↓` 6 档字号、浅暗切换、快捷键面板 `?`、回顶） | 技术教程、架构拆解、方法论、图集与强交互实验室知识书 |
| **`oil-book-paper`**（暖纸书桌风 · oil-book 范式） | `assets/themes/oil-book-paper/` | 暖米桌垫微网格（`#FAF8F4` + `32px` 格线）+ 外置透明无框左目录（`>=1360px` 浮于左外边距、支持 `Ctrl+B` 折叠与顶栏展开）+ 纸页上方「非衬线/衬线」与 Lucide `A↓ / 100% / A↑` 6 档字号调谐条 + 840px 严格视口居中暖白纸页（柔和书脊压痕） | 长文阅读、思考笔记、专栏讲义与纸书质感导向的知识书 |

---

## 二、两套模板已共同固化的通用能力（开箱即用）

1. **100% 官方 Lucide 专业矢量图标（硬红线）**：
   - 壳层、阅读控件、批注工作台与通用交互组件全部内置官方 Lucide v1.70.0 内联 SVG（通过 `window.WK.icon(name)` 调用，零外部网络请求）；
   - **禁止使用 Unicode 符号（`☰` `←` `↑` `☀` `☾` `✕` `✎` `▾` 等）或 Emoji（`📋` `🗂` `👁` `🗑` `🎨` `📎` 等）充当 UI 图标**。
2. **6 档独立字号增减 + 字体切换**：
   - 独立放大（`a-arrow-up`）与缩小（`a-arrow-down`）控制，支持 `85% / 92% / 100% / 108% / 116% / 126%` 共 6 档缩放，支持无衬线 / 衬线切换与浅暗双主题，持久化至 `localStorage`。
3. **完备键盘快捷键 + 快捷键帮助面板**：
   - `Ctrl+B` / `⌘B`：收起 / 展开左侧目录
   - `/` 或 `⌘K` / `Ctrl+K`：聚焦全局搜索（目录收起时自动展开）
   - `+` / `-` / `0`：放大 / 缩小 / 重置字号（100%）
   - `Shift+D`：切换浅色 / 暗色主题
   - `[` / `]`（或 `Alt+←` / `Alt+→`）：上一篇 / 下一篇
   - `?`：打开 / 关闭快捷键面板，`Esc` 关闭浮层
4. **原地页边批注与零丢字保护（仅 `dev` 版，`publish` 版 0 残留）**：
   - 正文划词原地 `<mark>` 高亮、插图直接插图钉/拉红框并一键复制带红框 PNG、页边卡片随正文对齐且绝不与右下角控件重叠；
   - 页边卡片移除误导性 `✕`，提供「编辑」「单卡折叠（保留批注）」「二次确认移入回收站（8 秒撤销恢复 + 抽屉回收站一键还原）」；
   - 浮窗输入未保存文字关闭拦截 + 自动暂存草稿恢复。
5. **固化通用组件库（`assets/engine/components.css` + `components.js`，按需选用不强制）**：
   - 排版原语：语义提示框（`info`/`warn`/`ok`/`bad`）、追问卡片（`.bk-qa`）、双列卡片（`.bk-grid-2`）、响应式对照表与状态胶囊（`.bk-table`/`.bk-pill`）、代码/提示词框（`.bk-pre`）、灯箱图框（`.bk-figure`）、交互实验室外框（`.bk-lab`）；
   - 开箱交互模块（`window.WK_COMPONENTS`）：图片内联回填、灯箱绑定、正文术语点击弹窗（`.bk-term`）、可检索分类术语附录（`initGlossaryExplorer`）、随堂自测选择题 + 开放问答一键复制给 AI 点评（`initSelfTest`）、公开规则记忆快照渲染（`renderMemorySnapshot`）。

> **防抄袭与每书原创原则**：复用 `jacky-blog-book` 或 `oil-book-paper` 时，只复用已验证的壳层骨架、快捷键、Lucide 图标与组件原语；每本书应按题材自定义 `source/book.css` 点缀色、章节封面视觉（优先用 `image-ops` 按题材生图；未单独生图时使用 `jacky-blog-book` 内置的 4 张印象派油画风兜底头图 `hero-oil-01`..`04`，禁止退化成黑框渐变或用 `!important` 覆盖 `.wk-hero-bg`）与专属交互实验室，不千书一面。`validate-book.mjs` 会对包含 `#wkHeroBg` 的书工程静态校验头图资产存在性、章节 `heroImage` 引用有效性与 `.wk-hero-bg` `!important` 覆写拦截。

---

## 三、一键初始化新书模板（`scripts/init-book.mjs`）

在 `web-knowledge` Skill 目录运行：

```bash
# 查看所有可用模板
node scripts/init-book.mjs --list-themes

# 方式 A：使用现代博客书模板（jacky-blog-book，默认）并立即可用构建
node scripts/init-book.mjs /path/to/wk-my-book \
  --theme jacky-blog-book \
  --book-id book.my-topic \
  --title "我的交互知识书" \
  --subtitle "从零到实战的交互式教程" \
  --with-quiz \
  --build

# 方式 B：使用暖纸书桌风模板（oil-book-paper）
node scripts/init-book.mjs /path/to/wk-my-notes \
  --theme oil-book-paper \
  --book-id book.my-notes \
  --title "我的专题思考书" \
  --subtitle "纸感长文与交互沉淀" \
  --build
```

脚手架会一次性把固定版本底座（`base.css`、`components.css`、`workbench.css`、`runtime.js`、`components.js`、`workbench.js`、`build.mjs`、`records.mjs`、`snapshot.mjs`）复制到目标书的 `source/engine/`，并生成 `book.build.json`、`rebuild.mjs`、`source/book.{html,css,js}`、`data/{content,kb-registry}.js` 与基线 `references/`，让新书立即具备独立的 `node rebuild.mjs --target all` 构建能力。
