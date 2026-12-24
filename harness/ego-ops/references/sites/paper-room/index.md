---
site: paper-room
domains:
  - typewriter.paws.rodeo
  - trycloudflare.com
aliases:
  - 纸间打字机
  - 打字机视频拆解
  - 纸间 Blender 素材版
  - 打字机开发者教程
updated: 2026-11-25
---

# paper-room

## 平台特征

正式站根路径可为视频拆解报告，制作教程由根页链接进入；原写作体验保留在 demo 子路径。按标题与发布回执辨认，不把根路径永久假设为写作页。

静态打字机写作页面，无需登录；草稿保存在当前来源的 localStorage，文字导出为文本文件。网页支持桌面与手机布局，入口按本次发布结果识别，可能是临时预览或正式域。

同一项目另有静态视频拆解页，提供时间节点、源画面、提示词、图片放大与任务契约。两个页面的交互不同，按实际页面标题路由；拆解页的原片截图不是新版复刻完成证据。

新版将机械部件替换为 Blender 透明渲染，输入框为可见 textarea，独立灯头由角度素材与枢轴补间驱动；制作档案提供任务交付和源视频对照。旧 SVG 版本保留为历史，按当前页面识别后选择对应操作。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [verify-approved-report-site](operations/verify-approved-report-site.md) | 核对已认可报告替换正式首页后的阅读、导航、素材与旧作品入口 | low | 2026-11-25 | [操作](operations/verify-approved-report-site.md) |
| [capture-readme-demo](operations/capture-readme-demo.md) | 在本轮独占页面采集逐字、灯光、阅读与导出，并核验 README 排版 | low | 2026-11-24 | [操作](operations/capture-readme-demo.md) |
| [review-developer-reproduction-guide](operations/review-developer-reproduction-guide.md) | 检查静态教程步骤导航、图片和可复制源码 | low | 2026-11-24 | [操作](operations/review-developer-reproduction-guide.md) |
| [verify-blender-typewriter](operations/verify-blender-typewriter.md) | 检查真实渲染图层、输入、灯头跟随与公开交付 | low | 2026-10-19 | [操作](operations/verify-blender-typewriter.md) |
| [review-frame-extraction-report](operations/review-frame-extraction-report.md) | 查看截图与提取内容的双栏报告 | low | 2026-11-24 | [操作](operations/review-frame-extraction-report.md) |
| [review-video-breakdown](operations/review-video-breakdown.md) | 通过时间节点查看源视频截图、提示词及下游任务依据 | low | 2026-10-19 | [操作](operations/review-video-breakdown.md) |
| [verify-typewriter-interaction](operations/verify-typewriter-interaction.md) | 核验输入与机械动作以及手机布局 | low | 2026-10-19 | [操作](operations/verify-typewriter-interaction.md) |

同站点开发者教程按实际制作步骤组织；可展开完整源码，核验阅读与代码完整性时使用教程操作。

## 站点级陷阱

尚无跨 operation 的已验证陷阱；输入焦点与仿真尺寸范围见对应操作记录。
