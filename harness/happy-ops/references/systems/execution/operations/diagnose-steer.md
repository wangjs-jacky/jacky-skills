# 核对原生插话链路

- system: execution
- operation: diagnose-steer
- status: verified
- last_verified: 2026-12-20
- risk: low
- scope: 2026-12-20 核验新建 Antigravity 会话的真实加密端到端执行中插话链路及三项边界场景：metadata 上报 capabilities.steer=true、单回合单次/连续两次插话、同 clientMessageId 并发与回放幂等（底层仅一次 handoff 与单条落库）及不同载荷冲突拒绝、回合收尾前窗口平滑 handoff 与刚结束后过期 turnId 精确拒绝及后续回合存活、日志无异常且测试会话清理完毕；未覆盖浏览器 UI 按钮点击或实体手机交互。

## 目标

核对原生插话链路，只处理本目标命中的链路。

## 前置条件与授权

从当前工程指令核实入口和适用版本，沿用户已给授权执行；诊断默认先只读。涉及发布、重启、清理、发送或身份写入时，确认它属于本任务授权范围，不重复索取已有授权。

## 入口

先读所属[系统索引](../index.md)。需要本机值或历史证据时，只读[此操作的私有证据](../../../../local/systems/execution/operations/diagnose-steer.md)；私有文件在共享安装中可不存在，此时核实当前环境，不能猜本机值。

## 步骤与检查点

1. 检查实际 worker metadata 和 bundle 中 steer 能力，不能只看源码或版本字符串。
2. 区分普通暂存、显式 steer、slash command 与 turn 生命周期。
3. 在授权探针中核对原 turn 身份及后续输入行为，并对照 Web 输入框操作。

## 成功标准

显式插话作用于目标 turn，随后普通输入按约定排队；真实 worker 与 UI 行为证据分开。

## 失败模式与恢复

Web 更新不代表旧 worker 支持新协议；既有版本号可能对应不同本机 bundle。

## 验证证据

2026-12-20：在最新升级的执行端新建专用 Antigravity 会话，通过加密 RPC 在 12 秒命令执行中途发送显式 steer 请求；确认受理与同 turnId 保持、命令不中断自然完成、最终回复包含命令输出与插话口令、回合状态由 running 正常收敛至 completed，并审计 worker/daemon/server 日志无异常且清理测试会话与进程。详细会话与回执见[私有证据](../../../../local/systems/execution/operations/diagnose-steer.md)；未覆盖浏览器 UI 点击及实体手机交互。

执行后按[维护协议](../../../knowledge-maintenance.md)更新本操作及系统索引；未成功不刷新 last_verified。
