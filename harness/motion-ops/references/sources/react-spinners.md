---
kind: source
source: react-spinners
name: React Spinners
aliases: ["React Spinners", "react-spinners"]
topic: loading
intent: load
business_states: ["network-loading"]
motions: ["spinning"]
shapes: ["ring", "dots", "bars"]
component_states: []
reviewed_components: []
keywords: ["loading", "spinner", "spinning", "React DOM", "网络加载", "网络等待"]
metadata_scope: source-overview
status: documented
last_verified: null
source_reviewed: 2026-11-29
review_scope: official-repository-and-package-metadata
---

# React Spinners

入口：[官方演示](https://www.davidhu.io/react-spinners/) · [源码与 MIT 许可](https://github.com/davidhu2000/react-spinners)

## 网站特点

专门的 React.js loading spinner 组件库，适合从现成 React DOM 组件快速接入常见加载反馈。每个组件实际支持的颜色、尺寸、速度等参数按当次文档与类型核对，不把一个组件的参数套给全部组件。

**选用条件**：目标是 React 网页，接受引入或已有该包，需要现成 spinner API 与统一控制。

**避用条件**：RN 原生不能直接使用 React DOM 组件；零新增包是硬约束时，不把安装 react-spinners 称为零依赖。已知真实进度、错误与空态沿[加载反馈指南](../adaptations/loading-feedback.md)分别处理。

## 依赖与下次筛选

按形态先选少量候选，再检查单组件源码与内部 helper 引入。需要零新增运行时包时，可独立实现所需几何机制，或在 MIT 条件下审查并适配选定源码；不能只复制 import 后声称依赖已消除。颜色、尺寸与加载文案归宿主设计系统。

## 证据边界

2026-11-29 核对官方仓库 README、许可及包元数据；没有本轮浏览器全站视觉走查或目标产品集成验证。下次选型时打开官方演示和具体源码核实当前状态，不把这里的来源档案当作单组件验收。
