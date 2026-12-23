---
name: web-knowledge-ops
description: "登记、检索和接续 Web Knowledge 知识书工程，按每本书 project 保存背景、修订过程、验收与经验导航；实际正文、图集和书内 references 留在各自独立 Git 工程。用于找书、继续修订、维护书档案或复盘，不替代内容创建。"
---

# Web Knowledge OPS

管理一本本知识书的档案、构建边界与接续入口。批注工作台与双目标构建底座（`dev` / `publish`）封装在 `web-knowledge` 的 `assets/engine/` 中；本 OPS 负责项目台账登记、迭代演化留痕、验收证据与发布前边界核对。

## 本地写作版、临时审稿预览与公开分享版边界

- 每本书区分两类生成物：**本地写作版（`dev`，默认 `index.html`）**含批注工作台、困惑根因分析与记忆层视图，用于作者本地读写、跨设备审稿与 AI 闭环迭代；**公开分享版（`publish`，默认 `dist/index.html`）**由 `node rebuild.mjs --target publish` 生成，剥离全部批注工作台与消费回执。
- **作者临时预览（如 Cloudflare Tunnel / Happy 临时预览，24 小时或会话级临时链接）**：允许发布通过 `validate-book.mjs --mode built --target dev` 校验的 **`dev` 版**，便于作者在手机或其他设备上直接划词批注并复制反馈回流；发布前仍须确认书内无凭据、私钥或私有本机路径，且应提醒该链接为公网可访问的短期预览地址，审稿结束后及时关闭，不作对外分享地址使用。
- **正式公开分享、长期静态发布或发给外部读者**（如正式 Cloudflare Workers/Pages 站点、GitHub Pages、外部阅读链接）：**仍只允许交付通过 `validate-book.mjs --mode built --target publish` 校验的 `publish` 成品**，严禁把带批注台的 `dev` 版当作正式公开站发布。

## 安装与触发

安装或配置时读[可选全局前置](references/global-agents-prompt.md)。安装 Skill 不等于允许改写全局指令；未获该范围授权时保持按需调用。普通使用直接进入下面流程。

分类已确定为 **project = 一本独立知识书**；按[组织模型](references/ops-model.md)处理，不再要求用户选择四个 domain、固定页面或 feature 层级。

## 按需定位

1. 从当前宿主提供的 Skill 目录或注册表解析本 Skill 的实际根目录；源码与安装链接只选一份权威档案源。
2. `node <skill-root>/scripts/projects.mjs list --json` 列出已登记项目；空库返回空列表，不为查询创建目录。
3. 命中一本书后用 `show --project <key> --json` 取得原档案、实际工程与本次 Git 观察。只读该项目入口及本轮所需材料，不扫描所有书的正文。
4. **强制前置路由（新建 / 重写 / 深度修订内容）**：凡通过本 OPS 发起新建知识书、大改结构或深度修订内容，**必须先**从当前安装目录定位 `web-knowledge`，读取其 `SKILL.md`、`references/writing-standards.md`（及流程图样板 `references/diagram-template.html`）与对应的建书/修订/验收流程文档，再按需查阅 `references/contracts.md`。**严禁跳过写作与作图标准直接开工**，也不硬编码另一台机器或仓库布局。
5. 核实本轮用户目标、实际独立 Git 根和已有未提交改动；记录不能扩大执行范围。

## 新建与修订的内容质量前置门禁

在把任务交接进入实际写作、修订或验收前，本 OPS 强制把关以下 4 条底线：

1. **严禁零散对话凑成书（Brief Gate）**：动笔前先盘点一手素材（已有文档、官方手册、真实界面、代码仓库与排障记录），明确「已有实证素材」与「当前信息缺口」；读者起点、边界或重点尚不明确时，先对齐目标读者、学习目标、章节大纲（新手演进类主题区分「零基础上手主线」与「进阶专题 / 持续生长路线图」）以及图表与截图计划，优先打磨黄金样板章再铺全书。
2. **强制执行内联交互流程图与实机红框截图标准**：全景架构与核心流程图优先使用 DOM 内联可交互 `<svg>`（对照 `web-knowledge/references/diagram-template.html` 的四段式骨架、`--svg-*` 双主题变量、视角筛选芯片、流动动效开关、点击节点联动详情卡及防压线布线铁律）；有真实 Web / 桌面界面的工具教程必须配「脱敏实机截图 + 红框编号标注 + 真实入口链接」。
3. **工程壳验收与内容质量分列记录**：项目档案与每轮收尾中，必须将**「工程壳验收（静态校验 `validate-book.mjs` + 真实浏览器运行 + 浅/暗双模式逐图视觉查验）」**与**「内容质量 6 项自检 / 用户亲自审阅状态」**分列记录，严禁把构建成功或 `ok: true` 冒充内容质量达标。
4. **私有画像隔离与通用方法论显式沉淀**：单书私有读者画像与 `styleScope: "book-only"` 规则严禁跨书同步或污染其他书；在单书创作或批注迭代中验证有效的跨书通用写作、交互作图与验收规律，应显式沉淀回 `web-knowledge/references/writing-standards.md`（个人表达口吻与配图配方则走 `styles.mjs draft → seal` 冻结到本 OPS 的 `styles/`）。

## 登记与维护

创建某本书已经获准且真实工程存在后：

```bash
node <skill-root>/scripts/projects.mjs register --project <stable-key> --book <book-root> --json
```

工具从实际 `book.build.json` 声明的 referencesIndex（缺省 `references/index.md`）读取 `kb-index` JSON 中的 bookId 与版本；核实独立 Git 工程，再更新本机项目入口及总导航。可选标题与类型标签不决定书内目录。命令、参数与恢复读[登记工具](references/project-registry.md)。

- 同一 key 不得改指另一本书；同一 bookId 不得重复登记到另一个 key。
- 路径真实迁移时明确使用 `--relocate`，保留书身份和历史依据；命令不会移动工程。
- 补充需求、重要决定、修订报告与证据时，按用途更新原项目的既有材料，不固定文件套餐。
- `show` 的 liveGit 是本次只读观察；入口中的 observedGit 是登记快照，不能当作后台实时状态。

## 每轮收尾

按[归属与写回](references/knowledge-schema.md)处理已授权任务的实际结果：更新原档案、来源、工程壳验收结果、内容质量自查 / 用户审阅状态与未完成项，维护导航并读回。完成、失败或中断均如实记录；纯检索且没有重要新增时无需制造记录。

正文和图集源文件、当前规则与单书私有读者画像仍在书工程中；OPS 引用唯一位置。书内 references 的类型、分组和目录可以自由生长，不复制为另一份知识库，不跨书扩散单书私有画像；跨书通用写作与作图方法论经验证后显式沉淀回 `web-knowledge/references/writing-standards.md`。

## 个人写作风格档案层（`styles/` · 不可变 `WKP-`）

- 共享示范风格档案随 `web-knowledge/assets/styles/` 分发（例如 `WKP-ex01wk8a` / `jacky-explainer`），供他人理解整套架构并作为分叉起点；
- 本 OPS 的 **`styles/` 目录**（与 `projects/` 一同由 `.gitignore` 物理忽略）承接用户个人经真实书籍打磨后通过 `draft → seal` **冻结签发**的不可变 `WKP-<8位>` 风格配方与版本血缘链（`parentStyleId` + `contentHash`），未封版草稿独立存于 `styles/drafts/` 且不抢占 `--style <slug>` 解析；
- `projects.mjs register` 会自动记录书本的 `styleOrigin`（如有）；风格列表、完整性校验、草稿抽取、冻结签发与结构预检由 `web-knowledge/scripts/styles.mjs`（`list / show / verify / draft / seal / diff`）执行，按历史书直接参照支持 `--from-book <project-key|path> [--rev <git-rev>]`。

## 私有边界

`projects/`、`styles/` 与 `local/` 整体由 Git 忽略；设备路径、工程身份、个人风格样本和运行证据保留在本机私有边界。共享规则与脚本不包含实际用户机器信息。安装或同步到其他机器只传共享文件，不能顺带复制项目档案、私有风格样本、凭据或私人笔记。

工具不自动提交、推送、公开仓库、部署、生成媒体或执行浏览器操作。涉及这些行动，沿用用户实际授权与目标设备的适用 OPS。
