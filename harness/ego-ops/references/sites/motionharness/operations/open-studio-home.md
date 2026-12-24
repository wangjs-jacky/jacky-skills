---
site: motionharness
operation: open-studio-home
title: 打开并验证 Studio 教程入口
risk: low
last_verified: 2026-11-25
---

# 打开并验证 Studio 教程入口

## 目标

安装 CLI 后打开本机 Studio 并确认欢迎教程可用

## 前置条件与授权

用户已授权安装 CLI 并打开 Studio；在运行 CLI 的同一设备访问其本机地址。此操作仅验证入口，欢迎对话框可保留供用户继续，不自动播放教程或创建用户工程。

## 入口

使用 mh studio home 返回的本机 Studio 地址；端口与路径由当前 CLI 回执确定。

## 已验证步骤

1. 通过 Ego 打开 CLI 返回的 Studio 地址，等待页面正文与编辑器控件加载。

## 检查点

- 页面标题可显示 MotionHarness Tutorial · Standard，并出现 Canvas monitor、Notes 和 Timeline。

## 成功标准

可见 Welcome to MotionHarness 欢迎对话框，以及 Start the tutorial 和 Skip 按钮。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-11-25 在本机通过 Ego 的语义快照确认教程工程、编辑器控件和欢迎对话框已加载；未启动播放或创建用户工程。
