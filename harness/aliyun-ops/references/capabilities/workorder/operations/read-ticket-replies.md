---
capability: workorder
operation: read-ticket-replies
status: verified
last_verified: 2026-11-19
---

# 核对已有工单的客服回复

## 目标

核实既有工单是否收到客服回复、何时收到以及当前处理状态。

## 适用状态与前置条件

从已核实的提交回执获得工单编号，复用目标账号已获授权的 CLI 配置。查询沟通记录的授权仅覆盖读操作。

## 设计与执行

1. 查看 `aliyun help workorder`。若内置命令无法识别工单查询，安装官方 `aliyun-cli-workorder` 插件，再用命令帮助核对当前参数。插件命令采用小写连字符。
2. 分别执行 `aliyun workorder get-ticket --ticket-id <工单编号>` 与 `aliyun workorder list-ticket-notes --ticket-id <工单编号>`，使用当前官方地域与公网端点。
3. 核对两个响应是否均成功。详情读取 `Data.Status`，沟通记录读取 `Data[].CreateTime`、`User.Role` 和 `Dialog.Content`。角色 `2` 是客服，角色 `3` 是用户；系统状态卡片和客服正文分别核对。将时间戳转成用户所在时区。
4. 摘要中保留回复时间、结论和仍缺失的结论。仅有受理通知不能作为实质处理答复，沟通记录中的请求输入、私有标识和临时附件地址不写入经验库。

## 坑与恢复

CLI 3.4.11 的内置 Workorder 命令曾无法识别查询操作，安装官方插件 0.9.2 后可以使用。请求经现有代理返回 EOF 时，先核对官方公网端点及直连可达性；对单次查询进程移除代理环境后，使用 `--region cn-hangzhou --endpoint workorder.aliyuncs.com` 成功读取。该操作不要求修改系统代理或重新配置账号。

## 成功标准

工单详情和沟通记录均读回成功，能以客服角色、时间和正文区分受理与实质处理，并能独立报告工单状态。

## 验证证据与边界

北京时间 2026-11-20（UTC 2026-11-19）对同一真实历史工单读回当前状态和沟通记录，按角色和时间辨认受理通知、客服实质回复与流程状态。浏览器入口当时需要登录，验证来自 Workorder API。未执行回复、重开、评价或关闭。
