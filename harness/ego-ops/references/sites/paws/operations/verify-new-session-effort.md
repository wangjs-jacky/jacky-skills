---
site: paws
operation: verify-new-session-effort
title: "核对新会话强度选择、刷新与执行端参数"
risk: medium
last_verified: 2026-11-20
---

# "核对新会话强度选择、刷新与执行端参数"

## 目标

区分输入框显示、草稿持久化及首条消息实际执行参数

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

正式 Web 的 /new 页面

## 已验证步骤

1. 打开模型与工作量面板，选择 High，关闭后发送仅回复 OK 的测试消息。
2. 在新建页拖动选择 Xhigh，再刷新页面，待模型目录加载完成后读回所选档位。

## 检查点

- 发送前后强度标签、消息元数据及执行端 thread_settings_updated 分别核对。

## 成功标准

能区分选择已显示、首条消息已实际采用，以及刷新是否保留草稿。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-11-20 正式 Web：High 首条消息回复 OK，执行端 reasoning_effort=high；Xhigh 刷新后先显示 CLI 自动选择，目录加载后回 Medium。修复已在组件回归验证，正式上线复验待完成。

- 2026-11-20 后续验收中断：原任务空间已不存在，停止浏览器；没有读取其他空间或重建替代。修复后正式页面的刷新/发送尚未复验，不将部署成功等同于该交互通过。此前 High 执行成功与刷新重置的诊断仍有效。

- 2026-11-22 正式页面实测：Sol Max 首条消息元数据为 max、回复 OK 并已完成，但执行器明确记录 Ignoring invalid effort from user message: max，thread_settings_updated 的 effort 与 reasoning_effort 均为空；不能把消息标签当成实际强度。
- 同次初始化开启 Fast，首条消息未收到回复，页面显示 thread/resume: no rollout found。执行日志确认先 thread/start，再切换 Fast 重启 app-server，随后 thread/resume 失败。仅验证故障与调用链，恢复与修复后验收未完成；不要将其称为提供方不支持 Fast。

- 2026-11-22 修复后正式页面：核对上线revision，再真实选择Sol Max并开启Fast发送固定短回复测试；收到预期回复且显示已完成。原生thread_settings_updated确认effort=max、reasoning_effort=max、serviceTier=priority（Fast）；先丢弃尚未开始回合的空线程再创建，未恢复无rollout线程。
- 本轮同时验证目录加载中不能省略明确Fast选择；此前两轮虽界面有Fast且completed，原生为standard，均未计为Fast通过。首次导航可能复用旧HTML，需刷新并读release revision；本轮仅临时禁用当前页网络缓存，没有清理账号或站点数据。
