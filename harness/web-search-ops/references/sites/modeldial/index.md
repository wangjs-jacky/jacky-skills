---
id: web-search-ops.site.modeldial
site: modeldial
title: ModelDial
summary: AI 模型实测、订阅额度和套餐费用的公开只读资料
---

# ModelDial

ModelDial 是模型能力、思考档位、订阅额度和参考费用的公开资料源。优先使用 `web-search.mjs modeldial` 或普通 `search` 的意图路由；不上传用户配置，不推断真实路由，不把参考等值当账单。

## 操作目录

| operation | intent | risk | last_verified | reference |
| --- | --- | --- | --- | --- |
| [search-modeldial](operations/search-modeldial.md) | 查询模型实测、套餐费用、代理配置或可比变化 | low | 2026-12-07 | [操作](operations/search-modeldial.md) |

## 入口

| 目标 | operation | 入口 |
| --- | --- | --- |
| 模型、套餐、代理配置、可比变化 | `search-modeldial` | 公开 API 与 `/subscriptions` 服务端 HTML |
| 发现接口变化 | [ModelDial 维护与排查](../../modeldial.md) | `/agent`、`/openapi-v1.json`、`/modeldial-skill/manifest.sha256` |

`/data/overview.json` 的 `snapshot.entries` 未按发布排名排序；保留 `model_id + reasoning_effort + candidate_id`。V1 代理配置是旧三轴且角色独立评测；`changes.json` 只表示后端变化。Radar 数据按 CC BY 4.0，ModelDial Skill/说明的许可另行核对。

浏览器操作遵循 `ego-ops → ego-browser`；真实成功后把验证事实写入 Ego OPS 的对应 site/operation，失败不得刷新成功日期。
