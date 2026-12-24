---
project: happy-paws
operation: message-markdown-callouts
status: partial
last_verified: null
---

# 带标题的 Markdown 提示块

## 问题与根因

2026-12-09 用户的 Web 截图中，warning 标记后跟自定义标题，仍显示原始标记与普通引用竖线。共享解析器只接受标记独占一行，未识别带标题变体；不将此记为 Android 平台故障。

## 实现与边界

五种既有 alert 标记支持以空格或 Tab 分隔的标题。标题解析为 spans，复用已有图标、主题 token、本地化默认文案和链接策略；长标题在窄屏收缩换行。未知标记、紧接无空白的内容、引用中途的标记保持普通引用。不增加输入区域、原生配置或 runtime，不需新 APK。

## 验证与待验

新回归在旧实现上复现 8 项失败，修复后现有 Markdown 模块与 runtime 契约共165项、完整 App 类型检查和源码自审通过。PR preview 与 merged-main production 均通过既有CI发布，固定清单、meta、来源及实际主包哈希已核验；正式 Web 桌面和390px显示通过。原生显示和实体手机装载未验，保持 partial/null。

## 证据

[PR1055](https://github.com/wangjs-jacky/happy/pull/1055)；精确版本、制品及浏览器证据归 Happy OPS 的对应原任务报告，私有导航由其 Web verify-deployment / Android publish-ota 操作进入。不要用截图中的其他类型样例代替本次带标题写法，也不要用 Web 窄屏检查替代原生手机验收。
