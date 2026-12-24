---
site: github
operation: verify-fork-commit
title: 核对 fork 中的已推送提交
risk: low
last_verified: 2026-11-24
---

# 核对 fork 中的已推送提交

## 目标

只读确认指定提交已出现在用户自己的 GitHub fork 中，而不是只存在于本地或上游仓库

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

从目标 fork 的仓库首页进入，再打开精确 commit 地址；同时核对页头仓库全名、forked from 与提交短 SHA。

## 已验证步骤

1. 打开 https://github.com/<owner>/<repo>，确认页头显示目标账号和仓库名，并显示 forked from 上游仓库。
2. 打开 https://github.com/<owner>/<repo>/commit/<full-sha>，等待提交标题和文件差异可见。
3. 读回页面 URL、标题中的提交文案与短 SHA，并核对仍属于目标 fork。

## 检查点

- 仓库首页的 owner/repo 与预期一致，且 forked from 指向原上游。
- commit 页 URL 包含完整的预期 SHA。
- commit 页标题显示预期提交文案和短 SHA，页面主体展示对应差异。

## 成功标准

commit 页成功加载，目标 fork 显示该提交，URL/标题/短 SHA 与待验证提交一致；上游仓库不被改写。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-11-24：在 Ego 中只读验证 wangjs-jacky/hongguo-drama 的 fork 首页与 60237e9 commit 页；CLI ls-remote 同步读回完整 SHA 与本地 HEAD 一致，截图已作为浏览器步骤证据上报。
