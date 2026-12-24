---
site: local-static-prototype
domains:
  - 127.0.0.1
  - trycloudflare.com
aliases:
  - 本地静态交互小样
updated: 2026-12-22
---

# local-static-prototype

## 平台特征

用于当前任务独立的本机页面、画布或媒体文件，入口由任务实际启动结果取得，不固定端口。媒体文件可由原生视频元素核验；本机地址不作为跨设备交付链接。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [verify-canvas-photo-replacement](operations/verify-canvas-photo-replacement.md) | 验证内嵌和独立画布的照片轮换、长按选图与回到初始画面。 | low | 2026-12-22 | [操作](operations/verify-canvas-photo-replacement.md) |
| [verify-sample-gallery](operations/verify-sample-gallery.md) | 核对主题筛选、分组切换、提示词回填及原图下载 | low | 2026-12-14 | [操作](operations/verify-sample-gallery.md) |
| [verify-readme-artboard](operations/verify-readme-artboard.md) | 核对本地排版稿的界面截图、文字安全区和输出尺寸 | low | 2026-12-13 | [操作](operations/verify-readme-artboard.md) |
| [verify-outline-photos](operations/verify-outline-photos.md) | 在自有静态样例验证图片所属主题、局部样式与目录跳转，分别核对本地及公开链接。 | low | 2026-12-13 | [操作](operations/verify-outline-photos.md) |
| [verify-outline-map](operations/verify-outline-map.md) | 核对大纲层级、分支聚焦、导图编辑、下载及移动端布局 | low | 2026-12-13 | [操作](operations/verify-outline-map.md) |
| [verify-multi-character-gaze](operations/verify-multi-character-gaze.md) | 验证角色切换、四向映射、双人矩阵及窄屏触摸。 | low | 2026-12-11 | [操作](operations/verify-multi-character-gaze.md) |
| [verify-gaze-material-interaction](operations/verify-gaze-material-interaction.md) | 在本机核对眼神序列、画布材质、工牌与降级状态 | low | 2026-12-09 | [操作](operations/verify-gaze-material-interaction.md) |
| [verify-local-journal-data-recovery](operations/verify-local-journal-data-recovery.md) | 验证本地日记在刷新、导入和并发写入后保留完整文字 | low | 2026-12-02 | [操作](operations/verify-local-journal-data-recovery.md) |
| [record-asset-pack-and-series-canvas](operations/record-asset-pack-and-series-canvas.md) | 核验角色包的真实版本切换与三视图定位反馈，并记录数据驱动的系列画布 | low | 2026-11-29 | [操作](operations/record-asset-pack-and-series-canvas.md) |
| [review-session-loading-states](operations/review-session-loading-states.md) | 核对加载、慢反馈、错误、完成、主题与减少动态 | low | 2026-11-29 | [操作](operations/review-session-loading-states.md) |
| [prepare-share-draft](operations/prepare-share-draft.md) | 核对选图封面与分享文案 | low | 2026-11-29 | [操作](operations/prepare-share-draft.md) |
| [verify-progressive-reading-position](operations/verify-progressive-reading-position.md) | 核对逐项出图时的阅读位置 | low | 2026-11-29 | [操作](operations/verify-progressive-reading-position.md) |
| [review-single-task-tool-flow](operations/review-single-task-tool-flow.md) | 核验单任务工具的输入制作与取图流程 | low | 2026-11-27 | [操作](operations/review-single-task-tool-flow.md) |
| [review-multi-video-downloads](operations/review-multi-video-downloads.md) | 核对多输入独立结果、取图与真实文件 | low | 2026-11-28 | [操作](operations/review-multi-video-downloads.md) |
| [open-material-canvas-overview](operations/open-material-canvas-overview.md) | 在本机素材总画布查看镜头分区和代表帧 | low | 2026-11-27 | [操作](operations/open-material-canvas-overview.md) |
| [review-animated-3d-model](operations/review-animated-3d-model.md) | 验证真实网格变形、触摸查看和同字节下载 | low | 2026-11-26 | [操作](operations/review-animated-3d-model.md) |
| [review-material-canvas](operations/review-material-canvas.md) | 验证所有预置图片可读、清晰对照两图和筛选返回 | low | 2026-11-26 | [操作](operations/review-material-canvas.md) |
| [review-encoded-tutorial-video](operations/review-encoded-tutorial-video.md) | 确认当前任务编码视频能在真实浏览器中播放并到达结尾 | low | 2026-11-26 | [操作](operations/review-encoded-tutorial-video.md) |
| [verify-deterministic-motion-film](operations/verify-deterministic-motion-film.md) | 核验可按时间跳转的动效画布和本机编码视频，分开记录源帧与成片播放证据。 | low | 2026-11-25 | [操作](operations/verify-deterministic-motion-film.md) |
| [review-time-driven-canvas](operations/review-time-driven-canvas.md) | 对可独立打开的 Canvas 动效核验字体、形变、三维投影和终态并上报绑定截图 | low | 2026-11-25 | [操作](operations/review-time-driven-canvas.md) |
| [capture-pointer-effects](operations/capture-pointer-effects.md) | 在同一页面核对多种指针背景效果的进入和返回状态，生成便于对比的静帧。 | low | 2026-11-25 | [操作](operations/capture-pointer-effects.md) |

## 站点级陷阱

仅记录跨 operation 且已经复现并验证过的失败模式。
