---
site: github
operation: reenable-fork-workflows
title: 恢复被暂停的 fork 工作流
risk: medium
last_verified: 2026-12-06
---

# 恢复被暂停的 fork 工作流

## 目标

恢复GitHub平台暂停的fork既有工作流，使已授权的发布工作流能够启动。

## 前置条件与授权

用户已授权目标仓库发布；拥有该仓库管理权限，恢复既有工作流属于当前发布恢复范围。恢复不自动授权新增工作流、发包或其他部署目标；具体工作流启动仍按目标授权。

## 入口

目标仓库的Actions页。只选择明确目标仓库，核对仓库路径与当前登录身份；不处理其他fork。

## 已验证步骤

1. API显示enabled=true且工作流active，但自动事件未产生run、手动dispatch返回422时，打开同一仓库Actions页读取平台提示。
2. 确认页面明确显示“Workflows on this fork have been disabled”，并解释GitHub为减少无用计算暂停该fork工作流。
3. 在已有发布恢复授权范围内，点击“I understand my workflows, go ahead and re-enable them”。
4. 等待原禁用提示消失，核对页面出现“Actions Enabled.”。对已授权的目标工作流重新dispatch，API返回实际run并核对其head提交。

## 检查点

API普通仓库权限与平台fork暂停是不同状态；对permissions重复写入enabled=true在本次未解除暂停。页面恢复后实际dispatch成功并产生run，证明入口已恢复；排队仍不等于发布完成。

## 成功标准

正确仓库显示恢复成功，已授权目标工作流产生对应源码的run。后续构建、激活、线上版本和制品验证单独完成。

## 失败模式与恢复

仅看Actions设置enabled和workflow active会误判已可启动。若422与页面平台暂停对应，使用页面恢复入口；本次已验证普通permissions写入不替代该入口。恢复后旧push事件没有自动补发，本次通过明确授权的workflow_dispatch创建目标run；不假定所有历史事件都会重放。

## 验证证据

2026-11-07：真实仓库Actions页面的暂停提示、恢复后的Actions Enabled成功提示和同一提交的workflow_dispatch run均核对；恢复状态截图按当前会话/run绑定上报。当前scope只证明恢复与run创建，发布是否完成由对应项目记录另列。

2026-12-06复验：API权限与单工作流状态仍显示启用，但dispatch返回422、页面明确显示fork暂停提示；恢复后显示Actions Enabled，当前修复分支的PR同步事件产生实际检查及预览run。仅证明既有工作流恢复与run建立，不把运行中状态写成发布完成。
