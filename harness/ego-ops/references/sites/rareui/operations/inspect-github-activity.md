---
site: rareui
operation: inspect-github-activity
title: 查看 GitHub activity 组件及交互
risk: low
last_verified: 2026-11-25
---

# 查看 GitHub activity 组件及交互

## 目标

核对组件预览、自定义数据接口与展开和悬停行为

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

https://www.rareui.com/components/githubactivity

## 已验证步骤

1. 从组件目录的 GitHub activity 进入预览页，阅读说明、参数和许可区。
2. 点击 Show top repositories 展开，读回仓库排名；点击 Hide top repositories 收起。
3. 悬停日期格，核对提示中的日期和贡献数量。

## 检查点

- 组件说明列出 contributions、repos、accent、cellSize、months 等自定义参数。
- 展开区可看到排名行；收起后日期格仍可显示悬停提示。
- 等待网格与面板的入场动画结束再判断最终状态，不能把刚导航时仅出现少量格子的画面当成完整网格。
- 页面许可区明确包含 Commons Clause 和署名要求；源码复制条件以对应版本仓库 LICENSE 为准，不把网页的 free/open source 宣传等同于标准 MIT。

## 成功标准

真实预览能展开和收起排名，并在悬停日格时读到对应日期与数量。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-11-25，Ego 实际打开页面并完成展开、收起和悬停；关键结果已回传本次 Happy Skills 进度。
