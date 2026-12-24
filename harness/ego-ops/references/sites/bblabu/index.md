---
site: bblabu
domains:
  - api.bblabu.ai
  - api.bblabu.cn
aliases:
  - 比比拉布
updated: 2026-12-10
---

# bblabu

## 平台特征

比比拉布控制台（基于 New-API 架构）同时提供 `api.bblabu.ai` 与 `api.bblabu.cn` 入口，两者登录态不共享。登录页使用账号凭据、用户协议勾选与 Geetest 滑块拼图验证；涉及本人验证或登录时必须交还用户处理，用户确认完成后继续原任务空间。已登录后可从“使用日志”（`/usage-logs/common`）、“任务日志”（`/usage-logs/task`）、“模型广场”（`/pricing`）、“渠道状态”（`/channel-status`）和“智商监测”（`/intelligence-monitor`）只读查看调用明细与分组状态。同源只读 `/api/*` 请求需要附带当前已登录会话对应的 `New-Api-User` 请求头。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [recover-image-task-log](operations/recover-image-task-log.md) | 从任务日志找回断连生图任务并取回原图 | low | 2026-12-10 | [操作](operations/recover-image-task-log.md) |
| [submit-support-ticket](operations/submit-support-ticket.md) | 在控制台新建并提交支持工单 | medium | 2026-12-08 | [操作](operations/submit-support-ticket.md) |
| [inspect-common-usage-logs](operations/inspect-common-usage-logs.md) | 查看常规使用日志与分组渠道计费 | low | 2026-12-10 | [操作](operations/inspect-common-usage-logs.md) |
| [recover-music-task-log](operations/recover-music-task-log.md) | 从已登录任务日志找回请求回执丢失的音乐任务 | low | 2026-11-26 | [操作](operations/recover-music-task-log.md) |

## 站点级陷阱

暂无已验证的跨操作站点缺陷。登录验证是本人操作前置，不能记为站点故障。
