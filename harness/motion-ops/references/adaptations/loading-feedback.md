---
kind: guide
guide: loading-feedback
name: 加载反馈：先判断等的是什么
intent: load
business_states: ["network-loading", "ai-working", "determinate-progress", "content-loading", "success", "error", "cancelled", "empty"]
motions: ["spinning", "pulsing", "bouncing", "orbit", "ripple", "sweep", "static"]
shapes: ["ring", "dots", "bars", "grid", "skeleton", "progress-bar", "text"]
sources: ["uiball-ldrs", "react-bits", "react-spinners", "svg-spinners"]
keywords: ["loading", "spinner", "spinning", "网络加载", "网络等待", "Thinking", "思考", "进度", "占位"]
metadata_scope: general-guidance
status: documented
last_verified: null
---

# 加载反馈：先判断等的是什么

**选用条件**：请求或工作正在进行，用户需要知道当前在等什么、是否还能操作、失败后如何恢复；效果必须由真实状态驱动。

**避用条件**：已有内容可读且更新不阻塞操作时，保留内容并用局部提示；静态文案已足够时不额外叠加循环动画。真实进度、错误和空态不能统一用 spinner 代替。

元数据将 `business_states`（等什么）、`motions`（怎么动）、`shapes`（什么形状）与知识验证 `status` 分开。`sources` 是关联来源候选，具体来源仍按状态筛选；不表示这些网站适合表中全部状态。字段与实际检索命令见[元数据说明](../reference-metadata.md)。

## 第一步：按业务语义筛选

| 真实状态 | 适合的反馈 | 来源与排除依据 |
| --- | --- | --- |
| 网络读取，完成时刻未知 | 中性圆环、点或条，配“正在读取/加载”及准确对象 | 优先 [LDRS](../sources/uiball-ldrs.md)；React 网页也可看 [React Spinners](../sources/react-spinners.md)，图标资源看 [SVG Spinners](../sources/svg-spinners.md)。不采用默认 Thinking/思考计时呈现。 |
| 模型确实在推理，或 Agent 报告具体工作状态 | 与真实阶段相符的状态行；可考虑点阵 | 查看 [React Bits Lattice Loader](../sources/react-bits.md)，按实际事件决定是否能写 Thinking；只知道执行中时保留中性文案。 |
| 上传/下载等存在可靠总量与进度事件 | 真实进度条或百分比；取消/失败独立 | spinner 只用于尚不可测的准备阶段，不用固定时间伪造百分比。 |
| 图片/内容尚未到达但布局可知 | 稳定占位，内容可用后显露 | 读[图片加载](image-loading.md)，先保留尺寸和上下文；骨架由真实结构决定。 |
| 请求已失败、已取消或内容为空 | 可读的静态状态与当前可用操作 | 动画停止；超时警告不自动等同真实失败。 |

语义判断落到具体呈现。圆环不天然表示网络、点阵也不天然表示思考；标签、计时、触发事件和页面上下文共同决定含义。来源网站用于找候选，不能按库名替代状态判断。

## 第二步：统一条件后比较形态

在同一宿主主题、位置、尺寸和文案下比较最多两三个相关候选。圆环适合紧凑图标，点和短条可作轻量循环；是否采用由可读性、节奏和容器决定。官网背景、色彩、光晕和大型展示尺寸不直接带入目标页面。对一个来源的好感不代表其中全部效果都要采用。

局部动作归[按钮与操作反馈](../scenes/button/index.md)，整页内容尚未可读归[页面级切换](../scenes/page-transition/index.md)，媒体到达归[图片与媒体](../scenes/image-media/index.md)。沿既有 scene 使用本指南，不新建“spinning”一级分类。

## 第三步：核对最小实现与生命周期

- 零新增依赖指保留工程既有运行时、只实现选定效果。Web 的几何 spinner 可用 HTML/CSS/SVG；LDRS 的单项 HTML & CSS 入口是可检查的源码来源。CDN 接入不算零外部运行时依赖。
- RN 原生按宿主能力改写。简单透明度/transform 循环可用内置 Animated，或复用工程已有能力；不能直接粘贴网页 DOM/CSS，也不为小型 spinner 默认新增大型动画运行时。
- 请求事件决定显示与结束；成功立即交还内容，不等待动画播完，也不强制插入完成勾。只有真实成功需要明确回执时才用[成功反馈](success-feedback.md)。
- 快速请求可延后出现，避免闪烁；慢请求保留准确信息与按业务能力提供的恢复入口。阈值由当前流程、真实耗时与可取消性确定，不把一次设计稿的毫秒值当通用标准。
- 失败、取消、卸载和后台时停止不再需要的动画；减少动态时保留静态状态。重复请求和快速切换不得让旧响应覆盖新对象。
- 每项源码单独核对许可、依赖、可调参数与停止方式；React Bits 的计时显示关闭不等于内部时钟已停止。

## 实际选用后记录

按[每次选用字段](../knowledge-schema.md#来源网站与每次选用)写回唯一方法或当前项目。只查看官网时记来源资料范围；真正接入后才增加目标场景验证结论。本指南是按资料与任务语义整理的 documented 指导，不宣称任何加载器已经在目标产品实施。
