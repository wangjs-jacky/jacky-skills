# 交互组件与内容模块选型菜单（Component Kit v0.5.0）

`assets/engine/components.css` 与 `assets/engine/components.js` 提供一套**零外部依赖、浅/暗双主题自适配、全套 Lucide 矢量图标、支持 `prefers-reduced-motion` 无障碍兜底**的交互积木库。新书初始化后全部随底座复制到 `source/engine/`，开箱即用，写书时只需在 `data/content.js` 填 JSON 数据。

---

## 一、触感微交互底座（借鉴 React Bits 交互机制 · 纯原生自研）

为保持离线单文件零 React/CDN 依赖及清晰版权边界，以下微交互均以纯原生 CSS + 轻量 Vanilla JS 实现，克制服务于理解与手感，绝不干扰正文阅读：

- **光标聚光灯卡片（`.wk-spotlight`）**：鼠标经过卡片、FAQ、翻面卡与生态墙时泛起柔和指针聚光灯，浅暗双主题自动调和。
- **流体滑动胶囊 Tab（`.wk-pill-tabs`）**：切换场景、分类或层级时，选中高亮底块以弹簧曲线平滑滑移到位。
- **弹性手风琴与轻错峰入场（`.wk-acc-item` / `.wk-stagger-in`）**：FAQ 展开与面板切换采用 CSS Grid 平滑过渡，告别生硬硬跳。
- **3×3 微点阵工作态（`.wk-lattice`）**：用于模拟产品演示台中 AI/Agent 处理的短暂过渡态。

> **本地直观试玩**：运行 `node scripts/build-playground.mjs` 生成单文件离线「组件交互展台 HTML」（默认输出到 `web-knowledge-ops/local/components-playground.html`），双击即可亲手试玩全部积木并切换浅/暗色验收手感。

---

## 二、内容模块与交互积木点菜单

### A. 内容收官与答疑模块

| 组件 ID / 挂载方式 | 适用场景 | 避用条件 | 数据入口（`BK_BOOK_DATA`） |
| --- | --- | --- | --- |
| **`faq-accordion`**（`#labFaq` 或 `data-wk-comp="faq-accordion"`） | 承接读者高频追问、定位对比、边界答疑；支持关键词搜索 + 分类滑动胶囊 + 平滑手风琴 + 回跳正文 + 一键复制向 AI 追问 | 不要把本该在正文讲透的核心机制全扔进 FAQ；单答建议控制在 1~3 句 | `BK_BOOK_DATA.faq = { categories, items: [{ id, category, q, a, sourceRef? }] }` |
| **`self-test`**（`#labSelfTest`） | 检验读者真实掌握度：选择题即时判分 + **只看错题**筛选 + **回看正文小节**跳转 + 开放问答题参考要点折叠 + 一键复制给 AI 批改答疑 | 纯图集或纯随笔类书不强制硬塞考卷 | `BK_BOOK_DATA.quiz = { mentorRole, mc: [{ id, q, opts, ans, exp, sourceRef? }], open: [{ id, title, prompt, rubric }] }` |
| **`glossary-explorer`**（`#labGlossary` + 正文 `.bk-term`） | 正文点击术语弹出释义，附录页提供关键词搜索 + 分类筛选 | 术语极少（≤ 3 个）可直接正文解释，不必单开附录 | `BK_BOOK_DATA.glossary` & `glossaryCategories` |
| **`memory-snapshot`**（`#bkMemoryHost`） | 展示本书经多轮批注沉淀下来的公开权威规则卡片 | 私有条目与消费回执绝不进入此视图 | 自动读取 `window.KB_MEMORY_SNAPSHOT` |

### B. 嵌入式交互演示积木（声明 `data-wk-comp="<id>" data-wk-data-key="<key>"` 即自动挂载）

| 组件 ID | 源自实战案例 | 适用场景 | 避用条件 | 数据入口（`BK_BOOK_DATA`） |
| --- | --- | --- | --- | --- |
| **`interactive-demo-stage`** | `coding-agent-handoff` Paws 体验台 | 讲产品交互流程（点击触发 → 气泡 → 3×3 微点阵加载态 → 分隔条 + 结果 → 展开底层真实 Prompt/载荷对比 → 草稿保护） | 只需看静态界面外观时直接贴真实截图即可 | `demos[key] = { appTitle, idleStatus, initialMeta, initialMessage, draftText?, actions: [{ id, label, userBubble, loadingText, dividerText, resultMeta, resultBody, rawPayload?, delayMs }] }` |
| **`scenario-switcher`** | `coding-agent-handoff` 64 KB 预算台 | 用 2~4 个零门槛一键情景替代难懂多滑块，联动占比进度条、判定结论、状态行与载荷预览 | 情景超过 5 个时易显冗杂，应合并代表样本 | `scenarios[key] = { defaultId, items: [{ id, label, meterLabel, meterPct, tone, verdict, rows, preview }] }` |
| **`xray-compare`** | `coding-agent-handoff` 迁移 X 光台 | 按对象类型切换，三栏对照「原始态 → 处理后 → 恢复/边界策略」 | 只有两态简单对比时用表格或翻面卡更轻 | `xrays[key] = { columns, items: [{ id, label, sourceDesc, sourceCode?, transformedDesc, transformedCode?, recoveryDesc }] }` |
| **`progressive-doc-viewer`** | `ego-ops` 4 站点渐进读取台 | 展示分层索引、配置结构或渐进式上下文加载，联动 KB 占比条与 YAML+MD 高亮 | 静态展示单份短配置直接用 `.bk-pre` | `progressiveDocs[key] = { totalKb, defaultIndex, layers: [{ tab, file, kb, yaml, lines: [{ text, cls }], note }] }` |
| **`searchable-trace-list`** | `coding-agent-handoff` `thread_read` 演示 | 展示搜索/检索类工具如何命中条目并在卡片内部原地展开返回轨迹 | 严禁把展开结果藏到卡片下方屏幕外 | `traceLists[key] = { defaultQuery, defaultExpandedId, chips, records: [{ id, meta, badge, text, actionLabel, trace }] }` |
| **`inline-video-showcase`** | `ego-ops` 3 条配音实操视频 | 离线单文件内联播放多条 MP4/WebM（自动经 Blob URL 解码防卡顿），配看点与标签 | 静态图已足够证明时不要硬塞录屏增大体积 | `videos[key] = [{ id, assetId, kicker, badge, title, summary, tags }]`（同步在 `book.build.json` `assets` 登记 `.mp4`） |
| **`filterable-card-grid`** | `ego-ops` 19-OPS 生态全景墙 | 展示多分类技能、工具矩阵或案例目录，带滑动分类胶囊与精选高亮 | 少于 4 张卡直接用 `.bk-grid-2` 即可 | `cardGrids[key] = { categories, items: [{ name, category, desc, featured? }] }` |
| **`flip-cards`** | v0.5.0 新增 | 3D 翻面对比“直觉误区 ↔ 底层真相”或核心概念记忆卡 | 长段论述不适合塞进固定高度翻面卡 | `flipCards[key] = [{ id, frontTag, frontTitle, frontBody, backTag, backTitle, backBody }]` |
| **`interactive-stepper`** | v0.5.0 新增 | 按步骤推演时间线、工作流演进或架构拆解，支持点轨/上一步/下一步与代码槽 | 仅 2 步极简流程无需步进器 | `steppers[key] = [{ badge, label, title, desc, code? }]` |
| **`decision-tree`** | v0.5.0 新增 | 帮助读者根据 2~3 个条件做架构选型或排障分流，带路径面包屑与回退 | 超过 4 层深会增加认知负担，应先收束分支 | `decisionTrees[key] = { startId, nodes: { [id]: { prompt, choices: [{ label, desc, next }] } | { result: { title, body, tip? } } } }` |
| **`before-after-slider`** | `ova` / `unfold` 对比滑块 | 左右拖动对比两张图或两段改写文本的前后差异（支持指针与键盘方向键） | 多于两版对比改用 `scenario-switcher` | `sliders[key] = { initialPct, before: { label, imgId|title, body }, after: { label, imgId|title, body } }` |

---

## 三、新交互组件持续收编协议

当在某本新书里做出了一个高复用价值的新交互组件，并经真实浏览器与作者体验认可后：

1. **抽离业务逻辑**：把书本专属文案抽成纯 JSON 数据槽，组件本身放进 `web-knowledge/assets/engine/components.{js,css}`，接入 `mountDeclarative` 与必要的 `WK.registerWidget` 状态恢复；
2. **遵守红线**：零外部 CDN 依赖、零 Unicode/Emoji UI 图标（仅用内联 Lucide SVG）、浅暗双主题兼容、同视口即时反馈、`prefers-reduced-motion` 兜底；
3. **登记进菜单与展台**：同步补充到本文档选型表，并在 `scripts/build-playground.mjs` 增加可试玩样例，再跑通 `tests/protocol-tools.test.mjs`。
