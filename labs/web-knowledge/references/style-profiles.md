# 写作风格档案与 `--p` 继承体系（`WKP-`）

为解决“单书批注打磨极细，但开下一本书又从零交学费”的问题，同时避免“隐式静默修改全局个人画像”导致题材串味，`web-knowledge` 与 `web-knowledge-ops` 采用类似 Midjourney `--p` 风格码的**单一不可变快照（`WKP-`）+ 显式草稿冻结（`draft → seal`）**机制。

---

## 一、双层存放与唯一快照模型

| 角色 | 身份与存放位置 | 语义与隐私边界 |
| --- | --- | --- |
| **共享示范风格** | `WKP-<8位>`（如 `WKP-ex01wk8a`）<br>`web-knowledge/assets/styles/*.md` | 随 Skill 共享的脱敏示范架构（如 `jacky-explainer`），开箱可用，也可作为个人风格的分叉起点。 |
| **个人不可变风格** | `WKP-<8位>`（`seal` 冻结签发，带 SHA-256 `contentHash`）<br>`web-knowledge-ops/styles/<slug>--<wkp-id>.md` | 由 `.gitignore` 物理忽略，沉淀个人演化出的表达红线、配图/组件配方、私有金标准段落与 `parentStyleId` 血缘链。冻结后不可原地改写（改动会触发 `style_tampered` 校验失败）。 |
| **风格草稿（未签发）** | `status: "draft"`（无 `WKP-` 码）<br>`web-knowledge-ops/styles/drafts/*.md` | `styles.mjs draft` 生成的可审阅草稿，用于去旧书题材、收敛冲突和补齐金标准语感样本；**默认不参与 `--style <slug>` 解析**，不会顶掉已冻结版本。 |
| **按历史书直接参照** | `--from-book <project-key\|bookId\|path> [--rev <git-rev>]` | 按需读取目标书的**当前工作区**或**指定 Git commit（`--rev`）**，仅继承 `styleRecipe` 与 `styleScope: "portable"` 规则；不做第二套并行的书本快照码。 |

> **关键设计**：`WKP-` 是**唯一**的不可变历史风格快照。传 `--p WKP-xxxxxxxx` 命中精确冻结快照；传 `--style <slug>` 仅在已冻结风格中解析最新（个人层优先于共享层）版本。

---

## 二、一份风格档案沉淀哪 5 样实在东西？

不写空泛的文学形容词，每份 `wk-style` 档案由「机器 JSON 配方」+「5 段可执行正文」组成：

1. **表述与口吻红线（反例清单）**：去学术腔大白话、禁 AI 味套话、中文单句未注解英文术语控制、术语注解半衰期、禁假提问/抽象代号/文字墙。
2. **叙述推进骨架**：如「先抛问题 → 淘汰直觉错解 → 拆现成样本 → 升维谈客观 Trade-off」、前置概念/工具先交底、自有案例独立专章、一手源码/实拍实证优先（结合 `essay-polish` 拆解纪律，不机械套死句式）。
3. **配图密度与 Skill 绑定（`visualPolicy`）**：按认知锚点每 300~500 字或关键转折 1 图；严禁 Canvas/SVG 代码兜底生图；显式记录生图/头图/配音 Skill，建书时完整写入 `book.build.json` 的 `styleRecipe`，再蒸馏不丢失、不被目录名猜测覆写。
4. **交互与内容模块偏好（`recommendedModules` / `recommendedComponents`）**：同视口即时反馈、场景切换替代难懂滑块、产品交互走 `interactive-demo-stage`、按需开启 FAQ / 考题答疑 / 术语检索；新书新增挂载的 `data-wk-comp` 交互组件在 `draft` 时自动合并进配方。
5. **金标准语感样本（Few-shot Anchors）**：摘自作者最满意的历史成稿，直接给 AI 校准语感与信息密度；`seal` 冻结前强制校验已补齐有效样本（除非显式 `--allow-no-anchors`）。

---

## 三、书内规则作用域隔离（防旧书题材串入）

每本书的 `references/rules/*.md` 必须在 `kb-record` 中区分规则归属：

- **`"styleScope": "portable"`**：可跨书复用的通用表述、叙事、作图与交互准则（`init-book` 写入的 `inherited-style-profile.md` 默认标记为 `portable`）。
- **`"styleScope": "book-only"`**：仅适用于当前书的主题锚定、章节安排、专有产品案例或特定读者范围。`--from-book` 和 `styles.mjs draft` 会**自动剔除**所有 `book-only` 规则。
- **未标注 `styleScope` 的旧版规则**：`--from-book` **默认跳过并给出提示**（防止旧书主题泄露到跨题材新书）；`styles.mjs draft` 会将其放进带 `<!-- WK_DRAFT_TODO: decontextualize-rules -->` 标记的待整理区块，要求先由 AI/作者去题材化并移除标记后才允许 `seal`。

---

## 四、完整操作命令（`scripts/styles.mjs` & `scripts/init-book.mjs`）

在 `web-knowledge` Skill 目录运行（原生 Node，零外部依赖）：

```bash
# 1. 查看所有已冻结的可用风格码（加 --include-drafts 可一并查看待封版草稿）
node scripts/styles.mjs list
node scripts/styles.mjs verify
node scripts/init-book.mjs --list-styles

# 2. 按不可变 WKP 风格码或别名开启新书（持久化完整 styleRecipe + portable 规则副本）
node scripts/init-book.mjs /path/to/wk-new-book \
  --p WKP-ex01wk8a \
  --book-id book.new-topic \
  --title "我的新知识书" \
  --build

# 3. 直接参照某本历史书起步（支持当前工作区，或传 --rev <git-commit> 精确回溯某次提交）
#    自动剔除 book-only 规则与私有回执，默认跳过未分类旧规则防止串题材
node scripts/init-book.mjs /path/to/wk-next-book \
  --from-book coding-agent-handoff \
  --rev HEAD \
  --title "下一本交互知识书" \
  --build

# 4. 完稿迭代满意后，两阶段蒸馏新个人 WKP 风格码：
#    Step A: 生成可审阅草稿（自动继承 book.build.json 的 styleOrigin / styleRecipe 与新增组件）
node scripts/styles.mjs draft \
  --from-book /path/to/wk-new-book \
  --slug jacky-tech \
  --scope personal

#    Step B: 在草稿里完成去题材化、收敛冲突、补齐/刷新金标准语感样本并删除 WK_DRAFT_TODO 标记后，冻结签发
node scripts/styles.mjs seal /path/to/web-knowledge-ops/styles/drafts/jacky-tech--draft-xxxxxxxx.md

# 5. 对旧书做结构、配方与溯源预检（语义/口吻差距随后由 AI 对照目标规则与样本评审）
node scripts/styles.mjs diff \
  --book image-ops-design \
  --style WKP-ex01wk8a \
  --json
```

---

## 五、单书反馈与跨书进化的边界

- **单书修订期**：批注与困惑根因只写回当前书的 `references/rules/`——通用表达改进更新 `portable` 规则或 `book.build.json` 的 `styleRecipe`，本书题材/结构要求单列 `book-only` 规则，**绝不静默改写已冻结的 `WKP-` 风格或其他书**；
- **草稿提炼与冻结期（`draft → seal`）**：先由 `styles.mjs draft` 抽取出无损草稿，经作者/AI 完成去题材化、冲突处理与语感样本挑选，再通过 `styles.mjs seal` 签发新的不可变 `WKP-` 码（记录 `parentStyleId` 与 `contentHash`）；
- **旧书按风格刷新期**：先跑 `styles.mjs diff --book <key> --style <WKP|slug>` 完成确定性的**结构与溯源预检**（主题、模块、`visualPolicy`、`styleOrigin`、`portable` 规则完备性），再由 AI 对照目标风格的规则正文与金标准语感样本完成语义评审、正文重写与组件升级，保持原书 `bookId` 与历史回执完整。
