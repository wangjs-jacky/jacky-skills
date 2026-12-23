---
name: web-knowledge
description: "创建、修订和验收独立 Git 管理的离线 HTML 知识书，按每书目标设计内容、页面、风格和图集，并从批注反馈中持续沉淀。用于 Web Knowledge 知识书工作流；普通问答、单篇文章润色和无关网页开发不默认进入此流程。"
---

# Web Knowledge

把一个学习或理解目标维护为一本可独立接续的知识书。一本书一个 Git 工程，离线阅读成品为单文件 HTML；内容、图集、讲解、页面和 references 按这本书实际需要组织。

本包提供工作方法、可复用的 **Dev 写作批注工作台与双目标构建底座**（`assets/engine/workbench.js`、`workbench.css`、`build.mjs`），以及可执行的记忆快照与静态校验工具。新建或升级书时，将所需底座文件复制到书工程 `source/engine/` 中作为固定版本源码，使书本重建与阅读不依赖已安装 Skill 路径。具体书籍内容与真实浏览器验收由建书/修订任务完成。

## 本地写作（dev）与公开分享（publish）严格分离

- **本地写作版（`--target dev`，默认 `index.html`）**：完整注入 `devStyles` / `devScripts`（`workbench.css` + `workbench.js` v0.4.0，全套内联 Lucide 专业矢量图标，零符号/Emoji 充当图标），批注**直接原地沉淀在阅读页上**——正文划词随时弹出快捷浮条并保留 `<mark>` 高亮与编号、插图支持悬停「标图」或开启批注模式直接插图钉/拉红框（可一键复制带框 PNG）、小节支持锚点徽标，全部批注以对齐锚点的页边卡片（宽屏自适应页边轨、窄屏页内折叠区）随正文一起滚动，支持悬浮联动、原地编辑（`rev+1`）、单卡折叠收起（保留批注）、二次确认移入回收站（8 秒「撤销恢复」提示 + 抽屉「回收站」一键还原）以及浮窗未保存草稿关闭拦截与自动恢复，并在左侧目录标出各章待处理数。右上角直接提供「一键复制反馈（N）」按钮，**无需跳去独立页面即可发给 AI**；跨章节汇总、困惑根因分析、持久记忆层（`references/index.md`）与 JSON 备份收纳在不遮挡正文阅读的非阻塞右侧抽屉中，同时支持一键隐藏/显示页边标注以保持纯净阅读。
- **UI 图标与阅读体验硬红线**：**禁止使用 Unicode 符号（`☰` `←` `↑` `☀` `☾` `✕` `✎` `▾` 等）或 Emoji（`📋` `🗂` `👁` `🗑` `🎨` `📎` 等）充当 UI 图标**，所有壳层、按钮、标签与交互实验室图标必须使用专业图标库（默认内联 Lucide SVG，离线单文件零 CDN 外链）；阅读器提供独立放大/缩小 6 档字号（`85%`–`126%`）与完备键盘快捷键（`Ctrl+B` / `⌘B` 折叠展开侧边栏、`/` 与 `⌘K` 搜索、`+`/`-`/`0` 调字号、`Shift+D` 浅暗色、`[`/`]` 翻章、`?` 快捷键面板）。
- **作者临时预览（短期审稿）**：当用户明确要求发布短期临时预览（如 Cloudflare Tunnel / Happy 临时预览）以便在手机或跨设备上划词批注时，**允许发布通过 `validate-book.mjs --mode built --target dev` 校验的 `dev` 版**；发布前确认不含凭据与私有本机路径，注明临时链接公开可访问且审完应关闭，不作对外读者分享链接使用。
- **公开/分享版（`--target publish`，默认 `dist/index.html`）**：构建时彻底剥离 `devStyles`、`devScripts`、`<!-- WK_DEV_ONLY_START/END -->` 区块与 `consumptions` 回执投影，只保留纯净阅读体验。正式对外分享、长期静态站点或公开发布**只使用 `publish` 成品**，并通过 `validate-book.mjs --mode built --target publish` 核验零 `dev-leak`。

## 内容与写作质量红线

与双目标构建和矢量图标约束同等优先，凡新建、重写、深度修订或验收知识书，均必须遵守跨书共享规范 [内容写作、交互作图与交付质量标准](references/writing-standards.md)：

- **建前 Brief Gate**：严禁拿几轮零散聊天换壳拼成卡片空壳书。动笔前先做**一手素材盘点**与**建前大纲对齐**（新手演进类主题区分「零基础上手主线」与「进阶专题 / 持续生长路线图」），先打磨「黄金样板章」再展开全书。
- **深度与实操闭环**：核心概念统一采用**四段式**（锚定已知 → 揭示动机 → 落到真实实体 → 划清反面边界）；拒绝「1 段导语 + 摘要卡片 + 1 张表」拼盘；实操教程必须具备「前置条件 → 分步操作 → 验真信号 → 卡点与回退」闭环；全文严禁「上图 / 下图 / 如上所示 / 见下表」等模糊空间指代。
- **可交互流程图与脱敏实机截图**：全景架构与核心流程图**优先使用 DOM 内联可交互 `<svg>`**（参照标准样板 [内联交互流程图 Golden 参考模板](references/diagram-template.html)，标配视角筛选芯片、流动虚线动效开关与点击节点联动详情卡，全量走 `--svg-*` 双主题变量、节点少字高留白、正交分轨防压线，交付前浅/暗双模式截屏目视验收）；有真实 Web / 桌面界面的工具教程必须配**脱敏实机截图 + 红框编号标注 + 真实入口链接**；交互实验室只服务于静态文字讲不清的动态问题，拒绝套壳 Tab。
- **双轨验收不混淆**：`validate-book.mjs` 返回 `ok: true` 仅代表静态工程壳通过，绝不等于内容达标；交付前必须逐条完成「内容质量 6 项自检门禁」，并如实区分工程壳校验、视觉/浏览器走查与待用户审阅状态。

## 先定位书，再做当前任务

1. 从环境技能目录定位 `web-knowledge-ops`，按其 projects 索引命中本书、实际工程和必要档案。只读有关条目，不扫所有书或全库记忆。
2. 核对当前用户指令、真实 Git 根、分支和未提交改动。普通修改保留无关内容；远端建仓、推送和公开分享按具体授权处理。
3. 按当前任务读取对应入口（建书、修订与验收均须先读或对照 [内容写作与作图质量标准](references/writing-standards.md)），需要具体字段时再查 [接口与数据契约](references/contracts.md) 的相关节。

| 当前请求 | 接着读什么 |
| --- | --- |
| 新建一本书、确定内容组织或继承历史风格 | [内容写作与作图质量标准](references/writing-standards.md)、[创建知识书](references/create-book.md)、[风格档案与 `--p` 继承](references/style-profiles.md) 与 [可复用稳定主题库](references/book-themes.md) |
| 选择交互积木、配 FAQ/考题或收编新组件 | [交互组件选型菜单](references/component-catalog.md) |
| 按批注、资料或实践修订原书，或显式蒸馏风格 | [内容写作与作图质量标准](references/writing-standards.md) 与 [反馈迭代](references/iterate-from-feedback.md)：精确修订、唯一写回、显式蒸馏与按风格刷新 |
| 检查完成度、迁移或升级底座 | [验收与升级](references/acceptance.md) 与 [内容写作与作图质量标准](references/writing-standards.md#6-交付前内容质量-6-项自检门禁与静态工程校验分列)：工程壳与内容质量双轨验收 |

OPS 暂缺时仍可从书的 README 与 references/index.md 接续，报告尚未登记的缺口，不虚构档案写回。新的未知主题或背景只问影响内容的缺项，不把占位符当事实。

## 保持自由与唯一归属

- 书型只作检索和建议标签；不固定章节、讲次、自测、资源地图或工作台页码。
- 每书可独立设计版式、配色、图集与讲解节奏，提供浅暗两套清晰可辨、阅读舒适的主题。
- references 可以扁平或分层；不要求四个 domain、operations 或固定的读者档案文件。
- 完整知识与规则只保留一份当前正文；目录、OPS、反馈包和快照使用摘要或引用。
- **单书演化、通用方法论与跨书风格显式解耦**：单书私有读者画像与 `styleScope: "book-only"` 规则严禁跨书扩散，单书批注也不静默篡改已冻结的 `WKP-` 风格或其他书；经实战验证的跨书通用写作、交互作图与验收规律应显式沉淀回 [内容写作与作图质量标准](references/writing-standards.md)；需要跨书复用个人写作口吻、叙事节奏、配图配方或交互偏好时，走**两阶段显式蒸馏（`styles.mjs draft` 生成草稿去题材化并补齐金标准样本 → `styles.mjs seal` 冻结签发带 `contentHash` 的不可变 `WKP-<8位>` 风格码）**与**显式继承（建书传 `--p <WKP-id|slug>`，或 `--from-book <项目|路径> [--rev <git-rev>]`；旧书刷新先跑 `styles.mjs diff` 做结构预检，再由 AI 做语义评审）**。
- 事实、假设、价值判断和用户反馈分开。未真实验收不写 verified，不以沉默当认可。

## 源码、运行与数据红线

书内保存固定版本底座源码、本书自己的源壳/样式/扩展，以及正文和 references。index.html 是生成成品；阅读零后台、零外部运行依赖，重建使用原生 Node ESM，不能引用安装 Skill 的绝对路径。

知识正文、批注和导入数据不作为代码执行；凭据、私钥、Cookie、签名临时 URL 不进入正文、Git、反馈、记忆或截图。私人资料和可分享投影分开，HTML、工程包与整仓公开分别核对。

批注精确身份为 bookId、annotationId、revision、contentHash。仅完整处理且匹配的修订可消费；后续编辑、未处理反馈、冲突 heads 和失效图形位置必须保留。文件协议的存储与剪贴板行为须实际验证，JSON 备份是正式迁移手段。

## 可执行工具

从本 Skill 实际目录运行，参数是目标书工程，先看 --help：

```bash
node scripts/init-book.mjs --list-themes
node scripts/styles.mjs list
node scripts/styles.mjs verify
node scripts/init-book.mjs <book-root> --p WKP-ex01wk8a --book-id book.<slug> --title "<书名>" --build
node scripts/init-book.mjs <book-root> --from-book <project-key|path> [--rev <git-rev>] --title "<书名>" --build
node scripts/styles.mjs draft --from-book <project-key|path> [--rev <git-rev>] --slug <style-slug>
node scripts/styles.mjs seal <draft-file>
node scripts/styles.mjs diff --book <project-key|path> --style WKP-ex01wk8a --json
node scripts/build-playground.mjs
node scripts/snapshot.mjs <book-root> --target dev --json
node scripts/validate-book.mjs <book-root> --mode source --json
node scripts/validate-book.mjs <book-root> --mode built --target dev --json
node scripts/validate-book.mjs <book-root> --mode built --target publish --json
```

工具只证明其静态范围；不会执行作者 JavaScript、联网、代替浏览器验收或自动发布。需要复制确定性 helper 到书工程时，将本包实际文件作为来源，保留其相对导入关系和来源记录，使该书日后无需安装 Skill 也可重建。

## 每轮收尾

完成、失败和中断都核对当前目标与证据：修订书内权威内容 → 同步登记/精确回执 → 生成快照并重建 → 按实际范围验收 → 交由 OPS 更新原书档案及导航。

报告具体文件、版本、实际验证、未覆盖项和下一步条件；源码已保存、构建成功、Git 已提交、宿主已发现、真实使用通过分别说明。自动沉淀是执行协议，不是后台监控或宿主强制钩子。
