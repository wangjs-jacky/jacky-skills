---
project: happy-paws
operation: message-markdown-headings
status: partial
last_verified: null
---

# 聊天 Markdown 标题层级

## 现象与根因

2026-12-08 由 Web 截图反馈标题样式不明显。源码与正式聊天 computed style 均确认 Markdown 已解析为 header；共用 MarkdownView 的一级标题仅与正文同为 16px，二级标题反而更大，三级也与正文同号。这是共享排版配置问题，未在 Android 原生上独立复现。

## 修复与适用边界

在 sources/components/markdown/MarkdownView.tsx 调整前三层标题字号与行高，使一级、二级、三级到正文形成递减层级。沿用现有聊天字体、主题及专用 document/foldedPrompt 覆盖。无原生依赖、权限、包名、channel 或 runtime 变化；共享样式可由既有 OTA 交付，不据此要求新 APK。

## 验证与未完成

本地现有 Markdown 解析、组件排版与 Android runtime 契约共 53 项检查及完整 App 类型检查通过。PR preview 与 merged-main production 的固定清单、meta、精确源码来源及实际主包 SHA-256/MD5 均已核验，production latest 于核验时与固定清单一致。本次未进行实体手机连接与原生验收，下载、重载、长标题换行与实际原生显示未验，因此本操作保持 partial/null。

## 证据导航

源码与检查见 [PR1046](https://github.com/wangjs-jacky/happy/pull/1046)；精确版本、逐目标发布和浏览器证据由原任务唯一记录维护，本机从 Happy OPS 的 Web verify-deployment 或 Android publish-ota 案例入口定位。桌面 computed style、测试桩和制品核验均不替代 Android 实际显示。
