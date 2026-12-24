# Image OPS 架构、分类与标签规范

## 1. 唯一主干：画风 → operations（与 ego-ops 同构）

Image OPS 以 **画风 / 视觉体系（`references/styles/<style>/`）** 为唯一一级主键，将某画风下实际跑通的具体落地场景维护在 `operations/<op>.md`：

- `styles/<style>/index.md` 维护该画风的共享视觉灵魂、模型建议与 `archive_assets` 策略。
- `styles/<style>/operations/<op>.md` 维护该画风在具体场景下的版式妥协、参数模板、避坑经验与证据。
- **不把「用途」做成与「画风」平级且现场硬拼的第二套规则**：用途只作 [总目录](index.md#按用途快速找画风) 的检索索引。未跑通的组合不预建文件；某画风拓展新用途且经用户认可后，才在对应画风下新增一个 `operation`。
- **模型与渠道彻底解耦**：Midjourney／Niji、Seedream、Nano Banana 及 BBLABU 等渠道路由、超时、参数与扣费边界归 `model-ops`，密钥归 `account-pool-ops`。画风卡只声明推荐模型家族，不绑定供应商名。

## 2. 成图沉淀策略（`archive_assets`）

每个画风在 `index.md` 明确声明 `archive_assets: true | false`：

- `archive_assets: true`（默认）：角色、插画、封面、海报、场景等具备跨任务复用价值的成品，合格后默认归档原图到 `local/assets/` 并在 `local/runs/` 记录出生证明。
- `archive_assets: false`：一次性消费型视觉产物（如 `video-subtitle-cards` 原视频逐字字幕长图、临时连通性测试图），只沉淀画法规则到 `references/styles/`，默认**不把每张成图塞进 `local/assets/`**。

## 3. 人机分工与可视化操作台

- **AI 负责**：按规矩画图、自动留底（受 `archive_assets` 约束）、维护标准化元数据、并在批量整理时按用户明确规则处理历史数据。
- **人负责审美裁决（Human-in-the-loop）**：哪张算精选、哪张淘汰、哪些图编入某个视频/内容资产包，100% 由人在独立可视化服务 **`paws-gallery`** 中亲眼筛选与确认；AI 不越权把未经认可的散图塞进资产包。
- 历史 `local/runs/*.json` 保持不可变出生证明；人在 Gallery 的清洗规则、标签修改、软删除（回收站）和资产包统一落在独立的 `local/studio/curation.json`。

## 4. 标准化标签规范（3 格封顶，杜绝野标签）

每次调用 `local-library.mjs archive` 或 `record-run` 时，`tags` 必须遵守以下精简格式，严禁自由拼写或塞入工程噪声：

| 槽位 | 格式 | 允许示例 | 规则 |
| --- | --- | --- | --- |
| **1. 画风** | `style:<slug>`（小写 kebab-case） | `style:xiaohei`、`style:cartoon`、`style:ova-airbrush`、`style:3d-animated-film` | 对齐 `references/styles/` 或基础画风词 |
| **2. 用途** | `use:<slug>`（固定词表） | `use:video`、`use:article`、`use:cover`、`use:poster`、`use:card`、`use:test` | 仅从上述固定 6 词中选择 |
| **3. 角色 / 主体**（可选） | `role:<slug>`（唯一小写 ID） | `role:jacky`、`role:xiaohei`、`role:astro-cat` | 同一角色全库唯一 ID，禁止同时写 `Jackie`/`jackie`/`character:jackie` |
| **4. 主题词**（可选，≤ 3 个） | 简短中文或小写短词 | `原话卡片`、`亲子`、`圣诞树`、`paws` | 仅填有长期复用意义的主题名 |

**严禁写入 `tags` 的内容**（统一放回 `runs/*.json` 专属字段）：
- ❌ 模型与供应商名（`niji8`、`midjourney`、`bblabu`、`seedream5.5`、`video-to-cards`）→ 归 `executor` / `effectRef`
- ❌ 任务编号与项目代号（`GFT-*`、`project:*`、`Task 22`）→ 归 `note`
- ❌ 审核状态、版本号与临时镜号（`待核对`、`v2`、`V3`、`shot-01`、`stage-02`、`article-test`）→ 归 `status` / `note` / `use:test`
