---
site: antigravity
operation: authenticate-cli
title: 官方 CLI Google 登录
risk: medium
last_verified: 2026-11-20
---

# 官方 CLI Google 登录

## 目标
授权 Google 官方 agy CLI 使用现有 Google 账号。

## 前置条件与授权
用户明确要求安装和登录；从官方安装脚本安装并校验摘要。授权材料仅交给官方 CLI，不进入知识库。

## 入口
运行 agy acp --login，浏览器打开 CLI 输出的官方 Google OAuth 地址。

## 已验证步骤
选择目标账号，核对 Google Antigravity 应用及官方安装来源，确认登录。等待官方 oauth-callback 页面，把页面显示的授权码私下交给发起请求的同一个 CLI 进程。CLI 确认已登录后清除临时材料，返回官方入门页。

## 检查点
账号选择、官方应用来源确认、回调页显示授权码、CLI 返回 Logged in as 提示。

## 成功标准
官方 CLI 明确确认已登录；不等于模型调用或 Paws 接入通过。

## 失败模式与恢复
回调页 URL 本身可能不带授权码，交给 CLI 会产生 Malformed auth code。读取页面实际显示的码；进程结束后重新发起 OAuth，不将旧码交给新进程。

## 验证证据
2026-11-20：真实 Google 账号选择、官方应用确认、回调页及官方 CLI 1.5.13 已登录结果。最终浏览器返回官方入门页；不保留账号、授权码或动态 URL。
