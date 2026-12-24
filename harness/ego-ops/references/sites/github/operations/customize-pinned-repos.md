---
site: github
operation: customize-pinned-repos
title: 调整 GitHub 个人主页 Pinned 仓库
risk: medium
last_verified: 2026-12-12
---

# 调整 GitHub 个人主页 Pinned 仓库

## 目标

在已登录的 GitHub 个人主页通过 Customize your pins 弹窗取消旧置顶并勾选新置顶仓库。

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

在已登录账号的 GitHub 个人主页 Overview 页定位 Pinned 区块右上角的 Customize your pins 按钮。

## 已验证步骤

1. 点击 Customize your pins 打开置顶编辑弹窗；弹窗内包含按仓库名排列的复选框列表与顶部筛选框（Repositories/Gists），需用快照定位复选框语义而不是仅等待任意可见 checkbox。
2. 在弹窗内取消不再展示的旧仓库勾选并勾选目标公开仓库（总置顶上限 6 个），保存前核对已勾选项符合预期。
3. 点击 Save pins 按钮提交并等待页面 Pinned 列表刷新，读回并核对 .js-pinned-items-reorder-list 中的仓库名称列表。

## 检查点

- 点击 Save pins 前需确认总置顶数不超过 6 且仅改动用户明确指定的仓库，不顺带修改 Bio 或网站链接。

## 成功标准

刷新个人主页后，Pinned 区块显示更新后的目标仓库列表且已移除的旧仓库不再出现。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-12-12：在已登录桌面浏览器完成个人主页置顶调整，读回 6 个 Pinned 仓库名称与截图均一致。
