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
- **公开/分享版（`--target publish`，默认 `dist/index.html`）**：构建时彻底剥离 `devStyles`、`devScripts`、`<!-- WK_DEV_ONLY_START/END -->` 区块与 `consumptions` 回执投影，只保留纯净阅读体验。对外分享、Cloudflare 预览或静态发布**只使用 `publish` 成品**，并通过 `validate-book.mjs --mode built --target publish` 核验零 `dev-leak`。

## 先定位书，再做当前任务

1. 从环境技能目录定位 `web-knowledge-ops`，按其 projects 索引命中本书、实际工程和必要档案。只读有关条目，不扫所有书或全库记忆。
2. 核对当前用户指令、真实 Git 根、分支和未提交改动。普通修改保留无关内容；远端建仓、推送和公开分享按具体授权处理。
3. 按当前任务只读下面一个入口，需要具体字段时再查 [接口与数据契约](references/contracts.md) 的相关节。

| 当前请求 | 接着读什么 |
| --- | --- |
| 新建一本书、确定内容组织或风格 | [创建知识书](references/create-book.md) 与 [可复用稳定主题库](references/book-themes.md) |
| 按批注、资料或实践修订原书 | [反馈迭代](references/iterate-from-feedback.md)：精确修订、唯一写回与消费 |
| 检查完成度、迁移或升级底座 | [验收与升级](references/acceptance.md)：证据、阶段和失败边界 |

OPS 暂缺时仍可从书的 README 与 references/index.md 接续，报告尚未登记的缺口，不虚构档案写回。新的未知主题或背景只问影响内容的缺项，不把占位符当事实。

## 保持自由与唯一归属

- 书型只作检索和建议标签；不固定章节、讲次、自测、资源地图或工作台页码。
- 每书可独立设计版式、配色、图集与讲解节奏，提供浅暗两套清晰可辨、阅读舒适的主题。
- references 可以扁平或分层；不要求四个 domain、operations 或固定的读者档案文件。
- 完整知识与规则只保留一份当前正文；目录、OPS、反馈包和快照使用摘要或引用。
- 单书反馈不自动升级为跨书个人偏好；不默认建立全局画像或改写其他书。
- 事实、假设、价值判断和用户反馈分开。未真实验收不写 verified，不以沉默当认可。

## 源码、运行与数据红线

书内保存固定版本底座源码、本书自己的源壳/样式/扩展，以及正文和 references。index.html 是生成成品；阅读零后台、零外部运行依赖，重建使用原生 Node ESM，不能引用安装 Skill 的绝对路径。

知识正文、批注和导入数据不作为代码执行；凭据、私钥、Cookie、签名临时 URL 不进入正文、Git、反馈、记忆或截图。私人资料和可分享投影分开，HTML、工程包与整仓公开分别核对。

批注精确身份为 bookId、annotationId、revision、contentHash。仅完整处理且匹配的修订可消费；后续编辑、未处理反馈、冲突 heads 和失效图形位置必须保留。文件协议的存储与剪贴板行为须实际验证，JSON 备份是正式迁移手段。

## 可执行工具

从本 Skill 实际目录运行，参数是目标书工程，先看 --help：

```bash
node scripts/init-book.mjs --list-themes
node scripts/init-book.mjs <book-root> --theme jacky-blog-book --book-id book.<slug> --title "<书名>" --build
node scripts/snapshot.mjs <book-root> --target dev --json
node scripts/validate-book.mjs <book-root> --mode source --json
node scripts/validate-book.mjs <book-root> --mode built --target dev --json
node scripts/validate-book.mjs <book-root> --mode built --target publish --json
```

工具只证明其静态范围；不会执行作者 JavaScript、联网、代替浏览器验收或自动发布。需要复制确定性 helper 到书工程时，将本包实际文件作为来源，保留其相对导入关系和来源记录，使该书日后无需安装 Skill 也可重建。

## 每轮收尾

完成、失败和中断都核对当前目标与证据：修订书内权威内容 → 同步登记/精确回执 → 生成快照并重建 → 按实际范围验收 → 交由 OPS 更新原书档案及导航。

报告具体文件、版本、实际验证、未覆盖项和下一步条件；源码已保存、构建成功、Git 已提交、宿主已发现、真实使用通过分别说明。自动沉淀是执行协议，不是后台监控或宿主强制钩子。
