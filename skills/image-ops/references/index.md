---
id: image-ops.index
title: Image OPS 画风与用途总目录
summary: 以“画风 → operations”为唯一主键；按用途查找只作入口导览，最终落进唯一 operation 执行与沉淀。
---

# Image OPS 总目录

## 一、画风总表（唯一一级主键）

| 画风 ID | 说明 | 成图自动沉淀 (`archive_assets`) | 已跑通的操作 (`operations`) | 入口 |
| --- | --- | --- | --- | --- |
| `xiaohei` | 纯白底手绘简笔、红橙蓝少量批注、观点隐喻插画 | `true` | `article`（正文配图）、`character-custom`（角色定制） | [小黑手绘风](styles/xiaohei/index.md) |
| `jacky-cartoon` | Jacky 个人卡通与品牌萌版形象（彩铅 / 3D 电影 / 针织手作） | `true` | `video-and-article`（视频与图文素材）、`brand-chibi`（品牌萌版海报） | [Jacky 卡通](styles/jacky-cartoon/index.md) |
| `ova-airbrush` | 90 年代 OVA 精细彩色墨线＋喷枪体积＋分材质机械反光 | `true` | `mechanical-illustration`（机械装备与 5.5 头身萌酷反差插画） | [OVA 喷枪机械](styles/ova-airbrush/index.md) |
| `video-subtitle-cards` | 授权原视频抽帧＋逐字原字幕黑底白字确定性长图 | **`false`**（一次性消费，留画法不存每张成图） | `vertical-card`（1080px 竖版原话长图） | [原视频字幕长图](styles/video-subtitle-cards/index.md) |
| `googly-toy-poster` | 呆萌超大球形凸眼、实体潮玩材质、3:4 商业竖版海报 | `true` | `commercial-poster`（3:4 潮玩商业海报） | [凸眼潮玩海报](styles/googly-toy-poster/index.md) |
| `webgl-landing-flyover` | 真实授权网页分层截图＋确定性 WebGL2 3D 飞越静帧 | `true` | `keyframe-capture`（相机景深与快门积分静帧） | [网页 3D 飞越](styles/webgl-landing-flyover/index.md) |

> 没有匹配已跑通画风的普通生图，直接使用 `general@1.0.0` 执行宿主原生生图；试画成功并获用户明确认可后，再按需在 `styles/` 下新增画风或 `operation`。

## 二、按用途快速找画风（仅作选路导览，不另建冲突规则）

当你只明确“要做什么用途、还没想好画风”时，先从下表挑 1 个画风，再进入对应唯一 `operation` 文件执行：

| 用途 (`use`) | 当前已跑通的可选操作 |
| --- | --- |
| **文章插图** (`use:article`) | [小黑 · 正文配图](styles/xiaohei/operations/article.md)、[小黑 · 角色定制](styles/xiaohei/operations/character-custom.md)、[Jacky 卡通 · 视频与图文](styles/jacky-cartoon/operations/video-and-article.md) |
| **封面 / 海报** (`use:cover` / `use:poster`) | [Jacky 卡通 · 品牌萌版海报](styles/jacky-cartoon/operations/brand-chibi.md)、[凸眼潮玩海报](styles/googly-toy-poster/operations/commercial-poster.md)、[Jacky 卡通 · 视频与图文（竖版封面）](styles/jacky-cartoon/operations/video-and-article.md) |
| **视频素材 / 静帧** (`use:video`) | [Jacky 卡通 · 视频与图文](styles/jacky-cartoon/operations/video-and-article.md)、[OVA 喷枪机械插画](styles/ova-airbrush/operations/mechanical-illustration.md)、[网页 3D 飞越静帧](styles/webgl-landing-flyover/operations/keyframe-capture.md) |
| **原话信息卡片** (`use:card`) | [原视频字幕长图](styles/video-subtitle-cards/operations/vertical-card.md)（`archive_assets: false`） |

## 三、外部模型渠道与操作规范

- **云端图像模型与 BBLABU 渠道**：统一委托 `model-ops`（`model.midjourney`、`model.seedream`、`model.nano-banana` 及 BBLABU 图像操作）；API Key 统一归 `account-pool-ops`。
- **操作与写回文档**：[OPS 模型规范](ops-model.md) · [知识格式与自动写回](knowledge-schema.md) · [操作手册](ops/operations.md) · [个人形象与资产取用](ops/personal-image.md)。
