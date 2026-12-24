---
site: xueqiu
domains:
  - www.xueqiu.com
aliases:
  - 雪球
updated: 2026-12-24
---

# xueqiu

## 平台特征

- 未登录态可读取首页热帖、个股页行情估值摘要、个股「热帖」首屏列表，以及规范原帖详情页的专栏全文、数据配图与首屏评论。
- 列表中向下持续滚动可能弹出「验证码登录」弹窗，不影响首屏已读链接直接进入详情页。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [read-stock-hot-discussions](operations/read-stock-hot-discussions.md) | 在雪球个股页核对实时行情与估值摘要，切换热帖视图读取高讨论度帖子，并进入帖文详情提取正文、配图与评论样本 | low | 2026-12-24 | [操作](operations/read-stock-hot-discussions.md) |
| [read-public-community-and-hot-stocks](operations/read-public-community-and-hot-stocks.md) | 通过Ego核对网页热帖和热股榜并区分接口鉴权失败 | low | 2026-11-24 | [操作](operations/read-public-community-and-hot-stocks.md) |

## 站点级陷阱

- 评论区同时包含外层 `.comment__item` 与内部 `.comment__item__*` 子节点，使用通配选择器 `[class*="comment__item"]` 会产生重复计数；应精确定位顶层评论节点并去重。
