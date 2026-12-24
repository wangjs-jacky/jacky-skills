---
site: milo-companion
domains:
  - 127.0.0.1
  - trycloudflare.com
aliases:
  - MILO 缅因猫悬浮助手
updated: 2026-11-16
---

# milo-companion

## 平台特征

独立 React/TypeScript/Vite 品牌角色演示，无需登录。聊天由 assistant-ui 的本地Runtime承载，页面明确标记预设回复，不连接模型。角色状态与聊天运行状态分离，面板隐藏保持同一Runtime。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [verify-published-demo](operations/verify-published-demo.md) | 验证公开静态资源加载和一次本地演示回复 | low | 2026-11-16 | [操作](operations/verify-published-demo.md) |
| [verify-floating-assistant](operations/verify-floating-assistant.md) | 验证角色、贴边、拖动、面板和本地流式聊天的独立状态与取消边界 | low | 2026-11-15 | [操作](operations/verify-floating-assistant.md) |

## 站点级陷阱

Ego高层指针动作会临时切换页面可见性，影响对隐藏事件有清理逻辑的动画和拖动用例；具体对照与同页CDP输入方法见验收operation。设备模拟不代表真机。
