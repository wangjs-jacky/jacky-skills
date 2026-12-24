---
site: openmotion
domains:
  - 127.0.0.1
aliases:
  - OpenMotion
updated: 2026-11-26
---

# openmotion

## 平台特征

本机 OpenMotion Studio 使用安装器返回的回环地址；编辑器由工程 URL 明确绑定工程，不用全局最近工程代替。工作区导航与时间线使用可访问控件，预览播放器位于嵌套开放 Shadow DOM 内的同源 iframe，标题为 `HyperFrames Composition`。外层 document.querySelector 不足以找到该 iframe；Ego 的语义控件仍可操作。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
| --- | --- | --- | --- | --- |
| [inspect-editor-panels](operations/inspect-editor-panels.md) | 向首次使用者展示已保存工程的预览、多轨时间线和素材入口 | low | 2026-11-26 | [操作](operations/inspect-editor-panels.md) |
| [verify-video-playback](operations/verify-video-playback.md) | 验证原生工程预览与导出视频播放 | low | 2026-11-25 | [操作](operations/verify-video-playback.md) |

## 站点级陷阱

编辑器 hash 包含播放时间与显示模式状态。`Immersive preview` 会改变显示参数；重新导航也可能将其规范化为默认值。截图前须以已执行操作和重新读回的正确工程状态确认完整预期 URL；严格校验不匹配时停止该次截图并披露，不能把旧地址用于新状态。
