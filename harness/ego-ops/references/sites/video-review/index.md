---
site: video-review
domains:
  - localhost
  - 127.0.0.1
  - trycloudflare.com
aliases:
  - Video Review
  - 留帧
updated: 2026-11-13
---

# video-review

## 平台特征

本机视频评注产品；资料库、评注时间轴、详情为三个主区域。桌面宽屏显示三栏，窄屏按区域纵向排列。连接设置使用隐藏内容输入框完成本机资料库配对，未配对时显示连接引导。

评注详情含保存的画面或片段、可编辑原话、意图与四个结果页签：原始依据、分析、任务、生成效果。页面状态通过实时流更新；连接中断后保留已有内容并提供重新连接入口。

公开静态体验仅含公开合成视频、浏览器本地评注、分发包与已完成真实模型样例；不连接私有资料库或现场Agent。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [verify-annotation-agent-loop](operations/verify-annotation-agent-loop.md) | 核对原始媒体、评注锚点、真实模型产物和可下载公开体验 | medium | 2026-11-13 | [操作](operations/verify-annotation-agent-loop.md) |
| [review-video-workbench](operations/review-video-workbench.md) | 只读验收视频评注资料库、原始依据和已有 Agent 结果 | low | 2026-11-13 | [操作](operations/review-video-workbench.md) |

## 站点级陷阱

浏览器按 origin 隔离已保存的配对状态：localhost 与 127.0.0.1 即使指向同一本机服务，也需各自配对。切换域名后看到未连接状态时，应在当前入口重新完成配对；不要把已有资料未显示误判为数据丢失。
