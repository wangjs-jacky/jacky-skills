---
platform: tavily
updated: 2026-12-06
---

# Tavily

## 范围与共享事实

保管 Tavily API Key，并供授权的搜索进程从 Keychain 内存取用。密钥、默认条目与搜索结果分别核验；无需把 Key 写入环境文件或 Web Search 配置。

官方 Search 为 `POST https://api.tavily.com/search`，使用 Bearer 鉴权；一次 basic 查询返回结果只能证明该条目当时能完成该搜索，不证明所有端点、余额或长期可用性。

## 操作目录

| operation | status | last_verified | 文档 |
| --- | --- | --- | --- |
| register-key | verified | 2026-11-25 | [安全入库](operations/register-key.md) |
| verify-search | verified | 2026-12-06 | [验证取用与搜索](operations/verify-search.md) |

## 限制与来源

首次条目自动成为默认项；后续新增保留旧条目，不自动切换默认或轮换。不得将密钥作为命令参数、日志、文档或源码内容；验证只在当前授权范围做一次有限请求，不追加周期探测。

[官方 Search API 文档](https://docs.tavily.com/documentation/api-reference/endpoint/search)。本机引用、验证时间与结果见本 Skill 的私有实例记录。
