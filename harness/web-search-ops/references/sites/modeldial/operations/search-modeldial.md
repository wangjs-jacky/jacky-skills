---
id: web-search-ops:modeldial/search-modeldial
site: modeldial
operation: search-modeldial
status: verified
last_verified: 2026-12-07
---

# ModelDial 查询

## 目标与方法

对模型能力、配置比较、套餐费用、代理配置和可比变化使用 `web-search.mjs modeldial`，或让普通 `search` 根据查询意图先路由 ModelDial。

```bash
node "$OPS_DIR/scripts/web-search.mjs" modeldial 'Claude Fable 5.2 模型怎么样' --limit 3 --timeout 30
node "$OPS_DIR/scripts/web-search.mjs" modeldial 'Kimi 和 Claude Code 的费用' --limit 3 --timeout 30
```

模型查询保留精确配置和发布分数；订阅查询保留月费、API 等值、Token 与主力模型，明确 API 等值的参考性质。失败时检查 `meta.attempts`，普通 `search` 才进入一次 Tavily → Exa，不使用旧缓存。

## 成功标准与边界

有公开来源 URL、真实返回内容和 `backend=modeldial` 才算 ModelDial 查询成功。`overview.entries` 未按发布排名排序，不能重新排名；候选 ID 不能推断真实路由；代理配置是旧三轴独立评测；可比变化只表示后端。数据引用时注明 ModelDial 与 CC BY 4.0。
