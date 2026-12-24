---
site: hongguo-web
operation: verify-login-qr-and-sidebar
title: 验证侧栏打赏块隐藏与真实扫码登录
risk: low
last_verified: 2026-11-25
---

# 验证侧栏打赏块隐藏与真实扫码登录

## 目标

验证公网登录页二维码真实可显示，并确认侧栏不再出现打赏与作者块

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

公网首页左侧栏底部与「我的 / 登录」页面

## 已验证步骤

1. 打开 https://hongguo.paws.rodeo/#/login，等待原版登录页出现
2. 确认左侧 .sidebar-foot 中 .donate-btn 与 .author-sign 的计算样式为 display:none
3. 等待 .qr-img 可见，确认图片 complete 且自然宽高大于 0

## 检查点

- 侧栏仍显示反馈和设置入口；登录页显示扫码登录与短信登录两个标签，二维码可见
- 二维码请求来自本站 /api/login/qr 且返回非空图片

## 成功标准

公网登录页二维码为 512×512 且真实加载；侧栏打赏与作者块不可见，反馈和设置保留；页面控制台无错误

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-11-25：公网 https://hongguo.paws.rodeo/#/login 实测 .qr-img naturalWidth 512、naturalHeight 512；.donate-btn 与 .author-sign 均为 display:none；页面截图已上报 Ego 关键步骤。
