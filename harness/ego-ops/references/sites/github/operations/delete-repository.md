---
site: github
operation: delete-repository
title: 在仓库设置中永久删除 GitHub 仓库
risk: high
last_verified: 2026-11-24
---

# 在仓库设置中永久删除 GitHub 仓库

## 目标

从 GitHub 仓库设置页确认并永久删除指定仓库，且不改动其他仓库

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

打开 https://github.com/<owner>/<repo>/settings，滚动到 Danger Zone；删除按钮文本为 Delete this repository。

## 已验证步骤

1. 点击 Danger Zone 的 Delete this repository，在弹出的 Modal 中依次点击 I want to delete this repository 和 I have read and understand these effects。
2. 在 verification_field 输入完整 owner/repo，再点击 Modal 内的 Delete this repository。
3. 若进入 Confirm access，选择 Use your password 或可用验证方式完成 sudo；成功后页面返回仓库列表。

## 检查点

- Modal 标题和影响说明中的 owner/repo 必须与目标完全一致。
- 删除前 verification_field 已填入完整 owner/repo，删除按钮可用。
- 仓库列表出现“Your repository <owner>/<repo> was successfully deleted.”提示。

## 成功标准

页面出现成功删除提示；随后 GitHub API 对目标仓库返回 404，其他仓库保持可访问。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-11-24：在 wangjs-jacky 账号下通过设置页删除 wangjs-jacky/hongguo-drama，成功后返回 repositories 列表并显示成功提示；API 返回 404，独立仓库 wangjs-jacky/hongguo-player 未受影响；最终截图已上报。
