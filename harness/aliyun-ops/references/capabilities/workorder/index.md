---
capability: workorder
updated: 2026-11-19
docs_checked: 2026-11-19
---

# 服务支持工单

## 能力与边界

Workorder `2021-06-10` 同时提供只读查询与变更操作。已知工单编号时，`GetTicket` 返回当前状态，`ListTicketNotes` 返回沟通记录，两者须分别读取。已完成状态只说明工单流程结束，问题归因和费用处理以客服沟通结果为准。

## 限制与额度

验证范围是一个账号已有工单的只读查询。未验证其他账号或支持计划的权限、费用和调用额度。

## 操作目录

| operation | 目标 | status | last_verified | reference |
|---|---|---|---|---|
| read-ticket-replies | 核对指定历史工单的当前状态与客服回复 | verified | 2026-11-19 | [操作](operations/read-ticket-replies.md) |

## 已知坑

CLI 内置命令帮助与官方工单插件的命令格式可能不同，应在安装后重新查看命令帮助。控制台导航经验归 ego-ops。

## 资料来源

- [Workorder API 定义](https://api.aliyun.com/meta/v1/products/Workorder/versions/2021-06-10/api-docs.json)
- [Workorder 官方地域与公网端点](https://api.aliyun.com/meta/v1/products/Workorder/endpoints.json)
- [阿里云 CLI 官方文档](https://help.aliyun.com/zh/cli/)
