---
site: web-annotations
operation: collect-extension-worker-errors
title: 通过Ego采集目标扩展后台错误及生命周期事件
risk: low
last_verified: 2026-11-16
---

# 通过Ego采集目标扩展后台错误及生命周期事件

## 目标

通过Ego已有通道观察目标开发扩展的原生错误通知和生命周期，采集真实后台API异常；不把完整日志流、原生工具栏动作或媒体权限写成已通过。

## 前置条件与授权

用户明确授权调试目标开发扩展和临时诊断。严格按唯一扩展ID、Worker脚本URL、数字任务空间及目标标签核对身份；仅操作合成测试网页，保留原有记录和设置。诊断不修改返回值、授权或产品源码。禁止通过其他控制器、浏览器外的原生自动化或启动参数绕过宿主限制。

## 入口

同一Ego空间的扩展管理页、目标可信扩展页和合成阅读页。管理页具备developerPrivate事件及错误读回接口。

## 已验证步骤

1. 从管理页记录仅目标扩展的初始错误。订阅developerPrivate.onItemStateChanged，严格按item_id过滤，保存有限的事件类型及时间。按动作单次读回，不周期查询。
2. 从Target.getTargets结果中只选目标扩展唯一的service_worker。通过Ego TaskSpace.cdp附加非扁平会话，使用Target.sendMessageToTarget向该Worker投递Runtime.evaluate；在finally只分离本次附加。
3. 在Worker中生成明确的诊断console.error。管理页收到ERROR_ADDED，原生错误列表展示同文；仅清除该诊断条目，并观察ERRORS_REMOVED。
4. 如需观察被产品捕获的API异常，临时包装指定真实API，只记录异常后原样抛出；通过页面真实操作触发，并从原生错误列表按本轮前缀读回。不调用监听器或生成替代媒体。
5. 定向重载可观察实际停止、卸载、加载、启动等事件。重载也会关闭扩展页并更换Worker实例；不能沿用旧target或仍认为临时钩子存在。
6. 取消待授权录制，只清理本轮诊断条目；定向重载移除钩子，注销管理页订阅并恢复初始设置。用绑定截图上报真实终态。

## 检查点

投递CDP命令成功不代表已取得执行响应；用真实错误读回验证。管理页整页导航/刷新会销毁订阅，继续监听需重新安装。普通console、Network及子会话完整消息不是本operation的成功范围；Page.events为空不能证明后台无异常。

## 成功标准

真实Worker诊断错误或真实API异常与原生ERROR_ADDED及管理页读回一致；生命周期来自实际重载，清理仅作用于本轮记录，原有数据和设置保留。

## 失败模式与恢复

本轮Worker附加及命令投递成功，但Page.events未暴露Target.receivedMessageFromTarget子会话流；改走原生错误事件及管理页读回后，诊断和两类真实API异常均可见。该路线覆盖错误，不替代完整console/network。

当前宿主对Extensions.triggerAction返回Method not allowed。该原生动作未通过；不可用监听器合成调用、权限扩张或修改调试开关补作成功。应在原任务记录原始拒绝与受限的原生API需求。

## 验证证据

2026-11-16：目标Worker诊断console.error、ERROR_ADDED/ERRORS_REMOVED和重载生命周期通过。真实截图及录屏分别采集到activeTab不足、扩展尚未在当前页面被调用的异常；两条媒体链路均未通过，取消会话并恢复设置完成。具体身份、运行截图、代码快照及原始错误归用户本机Goal First任务。
