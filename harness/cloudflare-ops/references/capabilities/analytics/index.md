---
capability: analytics
updated: 2026-12-16
docs_checked: 2026-12-16
---

# Cloudflare Analytics

## 能力与边界

通过 GraphQL Analytics 按时间、主机名、响应码和边缘机房汇总请求。WebSocket 每条连接只将初次升级算作一个 HTTP 请求，聚合数据在连接关闭后可见，无法逐条统计连接内消息。

## 限制与额度

Adaptive 数据集可能抽样。权限和数据集字段需现场验证，当前未核实各套餐额度、保留期和超限行为，本文不用于预算决策。

## 操作目录

| operation | 适用场景 | status | last_verified | reference |
| --- | --- | --- | --- | --- |
| compare-websocket-ingress | 对比两条连接路径的升级记录及源站时间 | verified | 2026-12-16 | [说明](operations/compare-websocket-ingress.md) |

## 已知坑

当前连接可能尚未入表。先核对采样与区间，再结合客户端和源站记录解释空档。平均首字节时间字段不可读时，保留现有权限并缩小结论。

## 资料来源

2026-12-16 核对 [WebSocket 请求统计](https://developers.cloudflare.com/network/websockets/) 和 [GraphQL 抽样](https://developers.cloudflare.com/analytics/graphql-api/sampling/)。字段权限来自当日账户实测，仅适用于该次查询。
