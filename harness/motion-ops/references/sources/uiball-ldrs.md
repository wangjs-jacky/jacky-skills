---
kind: source
source: uiball-ldrs
name: UI Ball / LDRS
aliases: ["UI Ball", "LDRS", "uiball"]
topic: loading
intent: load
business_states: ["network-loading"]
motions: ["spinning"]
shapes: ["ring", "dots", "bars"]
component_states: []
reviewed_components: ["Ring"]
keywords: ["loading", "spinner", "spinning", "网络加载", "网络等待", "HTML CSS SVG", "零新增依赖"]
metadata_scope: source-overview
status: documented
last_verified: null
source_reviewed: 2026-11-29
review_scope: browser-gallery-and-ring-html-css
---

# UI Ball / LDRS

入口：[官方画廊](https://uiball.com/ldrs/) · [源码与 MIT 许可](https://github.com/GriffinJohnston/ldrs)

## 网站特点

专门收录 loaders / spinners，提供 HTML、CSS、SVG 的几何循环，可作为 React 或 Web Components 使用。2026-11-29 页面列 44 项；下次以官网为准，不代表本库已收录或验证 44 个效果。圆环、旋转点和条形等形态适合按当前任务小范围比较；官网背景与配色不属于组件必须保留的风格。

本轮打开 Ring 示例，其详情支持 Color、Size、Speed、Stroke；部分参数显示 N/A，不能假设每个效果都支持所有参数。Source 提供 Web、React、CDN、HTML & CSS；HTML & CSS 实际显示 SVG 与 CSS keyframes，可查看单项最小实现。

## 选用与避用

**选用条件**：普通网络请求、读取会话/列表或提交后的未知时长等待，需要中性、紧凑的“仍在处理中”反馈；希望统一主题并控制依赖成本。

**避用条件**：有可靠的字节/步骤进度时，应呈现真实进度；真实失败、取消、空内容分别给静态可读状态。已有内容可读时优先保留，避免用整屏 spinner 覆盖。

网络等待可先比较圆环或少量点/条，按容器、节奏和视觉密度筛选，不预设某个名字就是已选方案。Ring 在本轮只是核对网站与源码入口的样本，没有获得产品最终选型或集成验收。

## 依赖与适配

Web 可从所选项目的 HTML & CSS 入口复用必要代码，做到零新增运行时包；复制时保留其许可要求并为选择器划定作用域。React/Web Component/CDN 接入是其他方式，使用 CDN 仍有外部运行时依赖。零新增包不等于任意源码都无维护成本。

RN 原生不能直接使用 DOM/CSS/SMIL。简单循环可按相同机制用 RN 内置 Animated 或工程已有动画能力适配；采用前核对实际宿主、减少动态、卸载与前后台停止，不把官网成功称为原生成功。

## 下次查看与证据边界

从画廊按形态缩小候选，进入所选详情核对它实际支持的参数和 Source。若普通网络等待语义成立，沿[加载反馈指南](../adaptations/loading-feedback.md)接入真实请求生命周期，并按[每次选用字段](../knowledge-schema.md#来源网站与每次选用)写回。

本轮浏览器验证了官方画廊、Ring 详情、44 项计数及 HTML & CSS 源码入口，最终截图按当前会话协议上报。MIT 来自官方仓库资料核对。未逐项审核全部效果，也未在目标产品实施或测性能。
