---
site: racknerd
domains:
  - my.racknerd.com
aliases:
  - RackNerd
  - RackNerd Client Area
updated: 2026-12-03
---

# racknerd

## 平台特征
RackNerd 的产品管理与账单入口位于 my.racknerd.com。已认证 Client Area 的 Services 列表可进入具体产品详情；更换主 IP 的操作位于产品详情的 Actions。产品详情、操作与账单使用运行时对象链接，必须在当前页面核对归属。工单详情可从官方工单列表原链接读取；客户访问参数不得自行删除或保存到知识中。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [reply-to-vps-ip-change-ticket](operations/reply-to-vps-ip-change-ticket.md) | 在用户明确授权时回复现有 VPS 换址工单，读回已发布正文并核对列表状态 | medium | 2026-12-03 | [操作](operations/reply-to-vps-ip-change-ticket.md) |
| [read-vps-ip-change-ticket-status](operations/read-vps-ip-change-ticket-status.md) | 从官方工单列表原链接核对正文、状态、回复数及新地址提供情况 | low | 2026-12-02 | [操作](operations/read-vps-ip-change-ticket-status.md) |
| [create-verify-vps-ip-change-invoice](operations/create-verify-vps-ip-change-invoice.md) | 生成并核对 VPS 换主 IPv4 账单 | medium | 2026-12-01 | [操作](operations/create-verify-vps-ip-change-invoice.md) |

## 站点级陷阱
暂无跨操作且失败现象、根因与恢复方式均经过复现验证的站点级陷阱。账单生成与付款、工单完成及实际 IP 交付分别验收。
