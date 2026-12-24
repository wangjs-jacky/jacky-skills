---
name: image-ops
description: 统一生图、画风经验沉淀与私有资产管理：按“画风 → operations”组织可复用视觉规则，云端模型与渠道委托 model-ops，成图按画风的 archive_assets 策略落入私有库并由独立 paws-gallery 进行可视化精选、改标签、删除与资产包编排。适用于生图、改图、按用途找画风、沉淀画风和复用历史素材；整页或幻灯片制作归对应创作 Skill。
---

# Image OPS

按 **画风（`references/styles/<style>/`） → 具体落地场景（`operations/<op>.md`）** 组织视觉方法与避坑经验，与 `ego-ops` 同构：

- **模具（`references/styles/`）**：沉淀你真正跑通、反复使用的统一画风规则与 Prompt 骨架，进 Git 跨设备同步。
- **模型与渠道（委托 `model-ops`）**：Midjourney／Niji、Seedream、Nano Banana 及 BBLABU 等外部代理路由统一归 `model-ops`，密钥归 `account-pool-ops`；画风卡不与代理商绑死。
- **底片大仓库（`local/assets/` + `local/runs/`）**：默认自动留底原图与出生证明（按画风的 `archive_assets` 开关决定是否存原图）。
- **人的审美裁决台（`paws-gallery`）**：独立可视化服务，由人亲眼看图、淘汰废图、修改标签和挑图编排资产包；AI 不越权替人做审美裁决。

安装或配置全局触发时，先读 [安装提示词](references/global-agents-prompt.md) 与 [Hook 安装说明](references/hook-installation.md)。日常使用直接从 [画风与用途总目录](references/index.md) 进入。完整分类、标签格式与人机分工见 [OPS 模型规范](references/ops-model.md)。

## 执行流程

1. **找入口（两条路径最终落进唯一文件）**：
   - **已明确画风**（如“用小黑风画张文章配图”“画一张 OVA 机械插画”）→ 直接打开 [总目录](references/index.md) 命中的 `references/styles/<style>/index.md` 及对应 `operations/<op>.md`。
   - **只明确用途、没想好画风**（如“帮我做个抖音封面”）→ 扫 [总目录 · 按用途快速找画风](references/index.md#按用途快速找画风)，给出 3–5 个已跑通候选由用户挑定 1 个，再读对应唯一文件；不要同时拼装两份互相冲突的规则。
   - **需要复现固定角色或复用旧图** → 先查 [个人形象与资产取用](references/ops/personal-image.md) 与 `local/presets/`，或按用户指定的已认可资产包读取原图。
2. **组装与执行**：
   - 若命中风格含 `<!-- image-ops:prompt -->` 模板，可用 `node scripts/compose-prompt.mjs <card-path>` 按 `defaults → role → preset → overrides` 合成。
   - 宿主原生生图直接调用宿主工具；需要 Midjourney／Niji、Seedream、Nano Banana 等外部云端模型时，先切入 `model-ops` 核对模型参数、超时与防重复扣费边界，再执行。
   - 严格核对输入图授权、实际像素、文字可读性与风格一致性；未获用户认可不得冒充已验收。
3. **按策略写回与归档**（详见 [知识格式与自动写回](references/knowledge-schema.md)）：
   - **看 `archive_assets` 开关**：
     - `archive_assets: true`（默认，可复用角色/插画/封面/海报等）→ 调 `node scripts/local-library.mjs archive <绝对图片路径>`，原图入 `local/assets/`、运行记录入 `local/runs/`。
     - `archive_assets: false`（一次性消费产物，如 `video-subtitle-cards` 原视频字幕长图）→ 交付给当前任务即可，**默认不把单张一次性成图塞进 `local/assets/`**；确需留证时用 `record-run` 仅记元数据。
   - **严格遵守 3 格标准标签**：归档传入的 `tags` 只允许标准化维度（`style:` / `use:` / `role:`）与最多 3 个简短中文主题词；禁止写入模型名（`niji8`/`bblabu`）、任务号（`GFT-*`）、审核状态（`待核对`）或临时镜号（`shot-*`）。`local-library.mjs` 会自动归一化常见重复别名并过滤工程噪声。
   - **经验回流 `references/styles/`**：试画的新方向未获认可不污染 `references/`；只有当用户明确认可并打算反复复用时，才将脱敏画法沉淀到对应 `references/styles/<style>/operations/` 并更新 [总目录](references/index.md)。

## 本机库常用命令

从本 Skill 实际根目录执行（先用 `library-root` 核对生效私有库路径）：

```bash
node scripts/local-library.mjs library-root
node scripts/local-library.mjs style-search 关键词
node scripts/local-library.mjs asset-search --role jacky --use video
node scripts/local-library.mjs asset-get <资产ID>
node scripts/local-library.mjs preset-search jacky
node scripts/local-library.mjs archive /absolute/path/to/final.png < run.json
```

完整参数与写回规范见 [操作手册](references/ops/operations.md)。交付图片时遵守宿主规范（在 Happy/Paws 中使用 `send_image` 并附资产 ID）。
