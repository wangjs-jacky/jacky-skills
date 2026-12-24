---
site: ascii-magic
domains:
  - www.ascii-magic.com
aliases:
  - ASCII Magic
updated: 2026-11-11
---

# ascii-magic

## 平台特征

官网首页提供两个独立入口：Library 指向 `/ascii`；Open tool 和 Open ASCII Magic 指向 `/app`。本轮直接访问 `/app` 可观察 Studio 编辑器，无需先登录；该事实仅覆盖查看空白编辑器。

编辑器有 Studio 与 Flow 标签、Styles 列表、中间素材区及右侧属性面板。素材区显示图片或视频的拖放、浏览和粘贴提示；底部有 Upload、Inspire、Restyle、Shuffle、Library、Export。可见入口不代表处理或导出已通过实测。

2026-11-09 实测 Library 含 178 张 Photos、230 张 Renders；Visualize 显示 47 个布局，按 Website、Product、Mobile、Social、Print、In the world 分组。布局内容由 Canvas 2D 动态绘制，不是可直接提取的网页 DOM；图片公开资源来自应用演示目录、Backgrounds Supply CDN 和带署名的 Unsplash 照片。以上数量为本次页面事实，不应固化为未来版本约束。

2026-11-10 复验：Visualize 的 Layout 是实时 Canvas；本地组合工作台可将开源 ASCII 效果 Canvas 直接传给布局绘制。原图、处理、版式三阶段应分别验证，不能将 HTML 图片查看器作为等同交付。具体交互与断网标准见实时链路 operation。

2026-11-10 只读核对：Characters 具有字符集、混合、背景与强度控制，Dither 具有阵列和调色板控制。与本地库比较时须先完成同图基准；实时 Canvas 可运行不能替代官网视觉还原验收。

2026-11-11 复验：属性分类按模式变化；可编辑文字层默认品牌词可替换；Post FX 明确区分部分 Pro 项。Visualize 以完整缩略图目录呈现，模板内部示例内容与独立文字层是两类能力。控件存在和部分实际替换不等于全部输出验收通过，详见参数核对 operation。

2026-11-11 Pro只读核对：实时目录与旧产品说明存在差异；当前ASCII Studio标Pro，Generative目录扩为171项/10类。目录数量不是独立算法数，公开参数/Prompt不是服务器模型；细节与验证边界见Pro能力核对操作。

## 操作目录

README 专页 `/ascii/use/github-readme` 有独立的 GitHub 模拟预览、项目资料和代码标签；不与 `/app` 的 Visualize Layout 混为同一功能。预览与代码联动的实查范围见 review-readme-builder。

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [review-readme-builder](operations/review-readme-builder.md) | 用示例信息核对 GitHub 预览、主题及嵌入代码的联动，不改仓库 | low | 2026-11-11 | [操作](operations/review-readme-builder.md) |
| [inspect-pro-capability-boundaries](operations/inspect-pro-capability-boundaries.md) | 区分Pro算法、预设和参数的可收集证据与服务端依赖 | low | 2026-11-11 | [操作](operations/inspect-pro-capability-boundaries.md) |
| [capture-free-effect-benchmark](operations/capture-free-effect-benchmark.md) | 采集同一图片与明确参数的免费效果输出，区分运行成功、视觉接近与逐像素一致 | low | 2026-11-11 | [操作](operations/capture-free-effect-benchmark.md) |
| [inspect-effect-controls](operations/inspect-effect-controls.md) | 比较在线编辑器与本地效果时先核对实际控件和实现范围，区分功能通过与视觉还原 | low | 2026-11-11 | [操作](operations/inspect-effect-controls.md) |
| [validate-live-effects-layouts](operations/validate-live-effects-layouts.md) | 验证浏览器本地图片处理、Canvas直接组合、断网切换与导出 | low | 2026-11-11 | [操作](operations/validate-live-effects-layouts.md) |
| [validate-composition-viewer](operations/validate-composition-viewer.md) | 核对图片与Canvas版式的实际组合、交互查看和离线下载 | low | 2026-11-10 | [操作](operations/validate-composition-viewer.md) |
| [extract-library-and-layouts](operations/extract-library-and-layouts.md) | 提取 Library 公开图片，核对并独立复用 Visualize 布局实现 | low | 2026-11-09 | [操作](operations/extract-library-and-layouts.md) |
| [inspect-editor-scope](operations/inspect-editor-scope.md) | 只读核对官网、艺术编辑器和独立动画库入口，界定后续需求 | low | 2026-11-09 | [操作](operations/inspect-editor-scope.md) |

## 站点级陷阱

暂无经确认的站点级失败模式。不能把动画库的开源许可直接扩展为整套在线编辑器的许可；许可范围须另行核对对应仓库。
