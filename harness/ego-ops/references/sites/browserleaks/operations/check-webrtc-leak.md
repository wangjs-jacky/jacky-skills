---
site: browserleaks
operation: check-webrtc-leak
title: 只读检查 WebRTC 地址泄漏
risk: low
last_verified: 2026-11-15
---

# 只读检查 WebRTC 地址泄漏

## 目标

读取当前浏览器的网页出口与 WebRTC 候选地址并区分检测中和最终结果

## 前置条件与授权

用户已授权只读浏览器网络检测。保持现有代理、时区、IPv6 与登录信息；不修改浏览器网络设置，不触发摄像头或麦克风授权。结论只覆盖当前浏览器及本次测试路径。

## 入口

https://browserleaks.com/webrtc

## 已验证步骤

1. 在任务空间打开入口，读取 Your Remote IP 与 WebRTC Support Detection。
2. 等待 WebRTC Leak Test 完成加载，再读取最终状态、Local IP Address 与 Public IP Address；不要触发音视频授权。

## 检查点

- 可用稳定节点包括 client-ipv4、client-ipv6、rtc-leak、rtc-local、rtc-public；rtc-leak 的 load-td 移除后再判断。

## 成功标准

检测状态已完成，并结合候选地址判断是否暴露预期代理以外的公网地址；No Leak 与地址为短横线只表示本次未观察到泄漏。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-11-15：当前页面完成状态及地址结果经过实际读取，验证截图已报告到 Happy Skills。
