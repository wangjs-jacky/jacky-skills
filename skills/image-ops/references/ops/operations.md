# Image OPS 操作手册

## 1. 选画风与组装提示词

1. 打开 [画风与用途总目录](../index.md)，命中唯一的 `references/styles/<style>/index.md` 与 `operations/<op>.md`。
2. 如需个人角色固定外形，先用 `preset-get <id@version>` 读取 `local/presets/` 里的角色参数，并核对母图 ID。
3. 若卡片包含 `<!-- image-ops:prompt -->` 模板，通过标准输入调用合成器：

```bash
node scripts/compose-prompt.mjs references/styles/<style>/operations/<op>.md <<'JSON'
{
  "defaults": {},
  "preset": {},
  "overrides": { "subject": "..." }
}
JSON
```

## 2. 执行与模型路由

- **宿主原生生图**：直接用宿主生图工具执行。
- **云端图像模型（Midjourney／Niji、Seedream 5.5、Nano Banana Pro）**：先读取 `model-ops` 对应家族档案与 BBLABU 图像操作，核对参数约束、超时与防重复扣费边界；API Key 只经 `account-pool-ops` 在进程内存中读取。
- **确定性渲染（原视频字幕长图、WebGL2 网页飞越）**：按对应 `operation` 规定的本地确定性工具链执行，禁止用生图模型重绘原作。

## 3. 本机库命令（`scripts/local-library.mjs`）

在 Skill 根目录执行，所有命令均操作当前生效的私有库（默认本 Skill 的 gitignored `local/`，可用 `IMAGE_OPS_HOME` 覆写）：

```bash
# 查看生效私有库路径
node scripts/local-library.mjs library-root

# 按关键词/用途搜索已跑通画风与操作
node scripts/local-library.mjs style-search --use cover 潮玩

# 按标准化标签或关键词搜索已有资产（自动兼容旧标签别名）
node scripts/local-library.mjs asset-search --role jacky --use video
node scripts/local-library.mjs asset-get <assetId>

# 查运行摘要或完整 Prompt
node scripts/local-library.mjs run-search ova
node scripts/local-library.mjs run-get <runId>

# 读写命名预设
node scripts/local-library.mjs preset-search jacky
node scripts/local-library.mjs preset-get jacky-ova-character@1.2.0
node scripts/local-library.mjs preset-save < preset.json

# 归档成图（archive_assets: true 时）
node scripts/local-library.mjs archive /abs/path/to/final.png < run.json

# 仅记录运行不存原图（失败、中断或 archive_assets: false 时）
node scripts/local-library.mjs record-run < run.json
```

## 4. 标签自动清洗规则（`archive` / `record-run`）

`local-library.mjs` 在写入时会按 [OPS 模型规范](../ops-model.md#4-标准化标签规范3-格封顶杜绝野标签) 自动归一化：
- 角色别名归一：`character:jacky` / `character:jackie` / `Jackie` / `jackie` / `brand:jacky` → `role:jacky`；`小黑` / `xiaohei` → `role:xiaohei`；`astro-cat` → `role:astro-cat`。
- 自动过滤工程噪声标签：模型与通道名（`niji8`/`bblabu`/`midjourney`/`seedream*`/`video-to-cards`）、任务号（`GFT-*`/`project:*`/`Task *`）、审核状态（`待核对`）、临时版本与镜号（`v1`–`v9`/`shot-*`/`stage-*`）不再写入 `tags`。
- 若业务需要记录来源任务或状态，写入 `note` 或 `status` 字段。
