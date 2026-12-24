# 知识格式与自动写回

## 每次生图/改图任务收尾

1. **检查实物**：核对成图格式、像素尺寸、内容完整性与画风一致性；区分“技术成图成功”与“用户审美认可”。
2. **按 `archive_assets` 决定是否入库**：
   - `archive_assets: true`：调 `node scripts/local-library.mjs archive <绝对图片路径>`，写入 `local/assets/` 与 `local/runs/`，附带真实可见 Prompt、参数、`effectRef`/`styleRef`、母图 `parentAssetId` 与符合 [标签规范](ops-model.md#4-标准化标签规范3-格封顶杜绝野标签) 的标准化标签。
   - `archive_assets: false`（如 `video-subtitle-cards`）或纯测试图：不把一次性成图灌入 `local/assets/`；如需留痕仅用 `record-run` 记录状态与说明。
   - 失败或中断：用 `record-run` 记录客观失败点，不生成资产、不刷新任何画风的验证日期。
3. **判断是否回流经验**：
   - 已有画风下新踩的坑或有效修正 → 脱敏写回对应 `references/styles/<style>/index.md` 或 `operations/<op>.md` 并刷新验证日期。
   - 外部模型参数、超时、路由或鉴权避坑 → 写回 `model-ops`（或凭据归 `account-pool-ops`），不堆在画风卡里。
   - 个人角色参数设定（含私有母图 ID）→ 用 `preset-save` 存入 `local/presets/`。
   - 新试画方向尚未获用户认可 → 只留 `local/runs/`，不污染 `references/styles/`。

## 唯一归属表

| 内容类型 | 唯一归属 | 是否进 Git |
| --- | --- | --- |
| 稳定画风规则、Prompt 模板与落地操作 | `references/styles/<style>/` + `references/index.md` | ✅ 进 Git（脱敏） |
| 外部生图模型路由、参数与超时避坑 | `harness/model-ops/references/models/` | ✅ 进 Git（脱敏） |
| API 密钥与账号池引用 | `account-pool-ops` | 按其安全策略 |
| 原图成品与出生证明 | `local/assets/` + `local/runs/` | ❌ Git 忽略 |
| 个人角色命名预设（含私有母图 ID） | `local/presets/` | ❌ Git 忽略 |
| Gallery 整理层（标签覆盖、回收站、资产包） | `local/studio/curation.json` | ❌ Git 忽略 |

## 历史记录保护原则

- 已有 `local/runs/*.json` 作为历史出生证明原则上保持原件不变；历史标签清洗、软删回收站和资产包分组通过 `local/studio/curation.json` 非破坏式叠加。
- `local/` 目录永不进入 Git；共享 Markdown 中严禁出现硬编码用户绝对路径、私有 Prompt 全文或密钥。
