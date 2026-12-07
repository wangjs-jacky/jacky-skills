---
id: web-search-ops:web/search-web
site: web
operation: search-web
status: verified
last_verified: 2026-11-25
---

# 全网关键词搜索

## 目标与方法

通过现有 helper search 查询；模型能力、比较、套餐、额度和费用意图先进入 ModelDial 公开只读 provider，其他关键词先 account-pool-ops 内存取用 Tavily，未配置或失败后单次回退官方 Exa。实际 backend 及 attempts 判断命中的渠道，不能把 Exa 当 Tavily 或 ModelDial 成功。

```bash
node "$OPS_DIR/scripts/web-search.mjs" search '关键词' --limit 3 --timeout 20
node "$OPS_DIR/scripts/web-search.mjs" modeldial 'Kimi 和 Claude Code 的费用' --limit 3 --timeout 30
```

## 成功标准与证据范围

有本次真实返回内容及可核对来源，空结果、错误或只发现工具不算成功。试用时注明实际渠道和已有计时证据。

已有 Tavily 基础查询经账号池真实通过；仅支持该次搜索范围，不外推余额和所有端点。 本操作从原 Web Search 方法和历史真实证据迁入，日期保留原记录；本轮目录改造不代表重做业务验证。原始机器回执留在 ignored 本机记录，不复制到共享知识。

2026-12-07：通过 Ego 核对 ModelDial `/agent` 的公开只读入口、OpenAPI 3.1、Skill 说明和 CC BY 4.0 数据许可；公开 `/data/overview.json` 提供当前模型精确配置与五轴证据，`/subscriptions` 服务端页面提供月费、Token 和 API 等值。overview 行未按发布排名排序，订阅 API 等值不是账单；解析失败回退 Tavily → Exa。
