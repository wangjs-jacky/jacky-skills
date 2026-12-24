---
id: personal-image
title: 个人形象与资产取用
summary: 按角色预设、已有素材目录或 Gallery 精选资产包取图与续画。
---

# 个人形象与资产取用

用于视频角色动作、文章插图、封面人物等需要身份一致性的场景。核心原则：**审美精选与入包由人在 `paws-gallery` 拍板，AI 按精确编号或用户指定的包取图与续画。**

## 1. 优先复用已有成图

1. 若用户指定了精确资产 ID（如从 `paws-gallery` 复制的 `img-...`），直接执行：
   ```bash
   node scripts/local-library.mjs asset-get <资产ID>
   ```
   校验原图存在并返回本机路径。
2. 若需按角色和用途找候选图，用标准化筛选参数检索（上限 20 条，自动避开回收站资产）：
   ```bash
   node scripts/local-library.mjs asset-search --role jacky --use video
   node scripts/local-library.mjs asset-search --role jacky --use cover
   ```
3. 既有已整理的静态系列（如 `local/materials/个人形象/jacky/`）继续兼容读取；新沉淀优先通过 `paws-gallery` 的整理层与资产包统一管理，不再为每张图手建子目录和 `index.md`。

## 2. 按既有角色版本续画新图

1. 用 `preset-search jacky` / `preset-get <presetRef>` 读取已锁定的角色设定与母图 ID（如 `jacky-brand-chibi-felt@1.0.0`、`jacky-ova-character@1.2.0`、`jackie-cartoon@1.0.0`）。
2. 先用 `asset-get <母图ID>` 读回真实母图作为身份参考；严禁凭记忆猜外形，也不混用不同角色版本（如成年颈挂耳机版与大头萌版）。
3. 进入对应画风操作（如 [Jacky 卡通](../styles/jacky-cartoon/index.md) 或 [OVA 喷枪机械](../styles/ova-airbrush/index.md)）生成新图，验收面部特征、姿势与画幅后归档，并在运行记录中保留 `parentAssetId`。
