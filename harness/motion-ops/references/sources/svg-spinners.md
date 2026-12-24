---
kind: source
source: svg-spinners
name: SVG Spinners
aliases: ["SVG Spinners", "svg-spinners"]
topic: loading
intent: load
business_states: ["network-loading"]
motions: ["spinning"]
shapes: ["ring"]
component_states: []
reviewed_components: []
keywords: ["loading", "spinner", "spinning", "SVG", "网络加载", "图标", "零新增依赖"]
metadata_scope: source-overview
status: documented
last_verified: null
source_reviewed: 2026-11-29
review_scope: official-repository
---

# SVG Spinners

入口：[官方仓库、预览与 MIT 许可](https://github.com/n3r4zzurr0/svg-spinners)

## 网站特点

独立 SVG loading 图标集合，包含 CSS / SMIL 动画变体，按 24×24 图标尺度组织。适合从文件层面选择小尺寸、几何清楚的加载标识，作为 Web 的轻量资源候选。

**选用条件**：网页中的图标级加载反馈，希望避免额外 React 动画运行时；宿主允许相应 SVG 嵌入与动画方式。

**避用条件**：实际有可靠进度时用真实进度；宿主不支持所选 SVG 动画机制时换实现。不能把浏览器 SVG/SMIL 的兼容性直接等同于 RN 的 react-native-svg。

## 依赖与下次筛选

选定具体 SVG 后检查其动画是 CSS 还是 SMIL，再确定 inline 或图片资源嵌入、主题色与减少动态策略。内联与外链图片的颜色继承不同，需在宿主中核对。静态资源引用可零新增运行时包，但其动画仍须服从生命周期与真实加载状态。

原生实现按当前平台能力单独适配，不因为工程已装 SVG 库就承诺 SMIL 动画可直接运行。

## 证据边界

2026-11-29 核对官方仓库资料与许可，未进行本轮浏览器逐项预览、原生运行或性能验证。实际使用后按[选用字段](../knowledge-schema.md#来源网站与每次选用)记录具体文件与结果。
