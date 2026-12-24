---
site: paws
operation: verify-composer-split-alignment
title: 验证主对话与侧聊输入框分屏对齐
risk: low
last_verified: 2026-12-20
---

# 验证主对话与侧聊输入框分屏对齐

## 目标

在本地候选 Web 分支比较主对话与右侧侧聊在 Live 与 Draft 状态及拖拽分屏宽度变化下的输入框底线和边距对齐

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

从本地候选 Web 会话打开已有主会话，再使用分屏入口显示右侧 Side chat；必要时在布局设置切换为 Free split。

## 已验证步骤

1. 读取主对话与 Side chat 输入框的 DOM 几何，记录底部、左右边距和可见分屏分隔器；拖动可访问名称为“Drag to resize panels (double-click to reset 50/50)”的分隔器到窄、宽位置，重新读取两侧输入框几何；分别在完成会话的 Draft 侧聊和执行中的 Live 会话复核。

## 检查点

- 两侧输入框底部 y/bottom 值一致；拖动后宽度随所属窗格变化，水平内边距保持一致，分隔器 aria-valuenow 能读回并可恢复。

## 成功标准

初始、拖窄和拖宽状态下，主对话与右侧 Side chat 输入框底线一致，边距同步，且恢复到 50/50 后布局稳定。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-12-20 在 Mac mini Ego 本地 Web（http://localhost:19006，修复分支 paws/task-76c2e202）实测。完成主会话的 Draft 侧聊在 50/50、40/60、62/38 视图均保持输入框 bottom=1209；执行中的 Live 会话同样在窄宽拖动后保持 bottom=1209，恢复 50/50 后两侧宽度均为 881px。关键步骤截图已绑定 Happy session cmxvxprkk07a8mgeik9uh68ok。
