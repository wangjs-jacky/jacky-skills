---
id: web-search-ops.site.wechat2rss
site: wechat2rss
title: Wechat2RSS
summary: 查询公开免费公众号目录，提取现成RSS地址并核对实际条目和更新日期。
---

# Wechat2RSS

## 按目标选择

查找已收录公众号及现成订阅地址时，读取免费目录及完整列表。这里只查询服务商公开文档和公开XML，不需要用户微信登录，也不调用微信站内私有接口。需要操作网页时仍走Ego OPS。

## 操作目录

| operation | intent | risk | last_verified | reference |
|---|---|---|---|---|
| [read-free-directory](operations/read-free-directory.md) | 查询已收录公众号并抽查公开RSS内容 | low | 2026-11-25 | [操作](operations/read-free-directory.md) |
