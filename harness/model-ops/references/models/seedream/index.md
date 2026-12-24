---
id: model.seedream
title: Seedream 云端图像编辑与生成
summary: 豆包 Seedream 5.5 多图参考编辑、画幅比例参数校验与原画底稿分步校准经验。
---

# Seedream（豆包图像）

本档案维护 Seedream 模型家族的接口参数、多图编辑规律与已知坑点；具体画风规范与成图沉淀归 `image-ops`，API Key 鉴权归 `account-pool-ops`。

## 渠道与型号

- [核对 BBLABU 图像目录与状态](../../operations/check-bblabu-image.md)
- [调用 BBLABU 图像生成与编辑](../../operations/generate-bblabu-image.md)
- BBLABU 已验证路由为 `doubao-seedream-5-5`（`POST /v1/images/edits`，multipart `image[]`）。

## 已验证参数与坑点

- **`size` 必须传画幅比例，不能传档位词**：传 `size=3:4` 实测返回 `848×1104` PNG；传 `size=2k` 返回 `HTTP 400 invalid_request`（输入校验拒绝，未产生生成任务）。2K 独立参数尚未验证。
- **多图输入顺序决定锚点**：
  - 2–3 图编辑时显式区分“底稿/画风参考”与“主体照片”。
  - **两步分步法优于一步强塞**：普通多图风格迁移易退化为规整儿童绘本；先以原画为底稿微调身份（第一步），再以该已认可底稿 + 目标照片改动作/互动（第二步），更能保住原画笔迹与松散飞线。
- **局部头脸与肤色校准**：若画风达标但人物不像，传「已定画风图 + 真人清晰头脸裁切」做两图局部编辑；QA 必须同时核对皮肤底色与背景纸白区分度、额头至下巴肤色连续性、面颈阴影及石墨结构线是否误成胡茬。

## 证据边界

- 2026-12-09：通过 BBLABU `doubao-seedream-5-5` 完成 2 图与 3 图编辑实测（`size=3:4`，`response_format=url`，实得 `848×1104` PNG）。技术调用成功与画风/人物相似度审美认可分开计证，不自动扩大后续付费授权。
