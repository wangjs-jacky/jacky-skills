---
kind: source
source: react-bits
name: React Bits
aliases: ["React Bits", "React-bits", "React Beats"]
topic: loading
intent: load
business_states: ["ai-working"]
motions: ["orbit", "ripple", "pulsing", "sweep"]
shapes: ["grid", "dots"]
component_states: ["working", "done", "error"]
reviewed_components: ["Lattice Loader"]
keywords: ["loading", "Thinking", "Agent", "模型思考", "工作状态", "点阵", "Lattice Loader"]
metadata_scope: reviewed-components
status: documented
last_verified: null
source_reviewed: 2026-11-29
review_scope: lattice-browser-demo-and-official-source
---

# React Bits：按具体组件判断

入口：[Lattice Loader](https://reactbits.dev/micro/lattice-loader) · [Ripple 参数演示](https://reactbits.dev/micro/lattice-loader?pattern=ripple) · [该组件源码](https://github.com/DavidHDev/react-bits/tree/main/src/content/Micro/LatticeLoader) · [当前许可](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md)

## 网站特点

综合 React 动效网站，包含文字、Micro 交互、组件与背景，不是专门的 spinner 库。Micro → Lattice Loader 是点阵状态行，默认文案 Thinking 并带计时；官网称其为 Agent status row。支持 3×3/4×4、圆/方单元、Orbit/Ripple 等模式和 working/done/error 状态。

本卡元数据只描述 `reviewed_components` 中的 Lattice Loader；`component_states` 是该组件实际 API 状态，`business_states` 是当前评审呈现的用途，`motions` 是运动机制。不能将这些标签当作 React Bits 整站的完整能力。React Beats 是检索兼容词，正式名称仍为 React Bits。

## 选用与避用

**选用条件**：业务确实处于模型推理或 Agent 工作过程，需要点阵状态行；显示文案须准确描述实际过程，后端只报告“执行中”时不擅自声称正在思考。

**避用条件**：普通网络数据读取不套用默认 Thinking/思考计时呈现，优先查看 [LDRS](uiball-ldrs.md) 的中性加载反馈。点阵本身不专属于思考；要跨语义使用须重新审查标签、计时和状态，不能仅换颜色就认为适用。

上述判断针对 Lattice Loader 的默认呈现；React Bits 其他组件逐项核对，不能由一个示例推断整站只能用于思考。

## 依赖、许可与适配

当前 Lattice Loader 仅引入 React hooks 与本地 CSS，可在 React DOM 工程做到零新增动画包；不代表站内所有效果均零新增依赖，也不代表可直接运行于 RN 原生。

showTimer=false 只隐藏文字，不停止内部本地时钟；需要去掉计时时移除该逻辑或采用受控 elapsed。减少动态 CSS 当前只是放慢动画，若宿主要求静态反馈需另外适配。状态由真实业务驱动；本地计时不是业务进度。

当前许可是 MIT + Commons Clause，不能简写成普通 MIT。产品内使用与组件本身/移植版再分发的边界分别核对，按实际使用方式读取当前 LICENSE。

## 下次查看与证据边界

按当前具体组件进入 Preview / Customize / Code，核对默认语义和实际源码，再决定适配范围。本轮浏览器打开 Lattice Loader、切换 Ripple 并重开参数链接，点阵与所选模式可见；源码和许可来自官方仓库读取。没有目标产品、原生端或性能验收。
