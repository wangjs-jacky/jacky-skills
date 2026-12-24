# 动效来源网站

这里记录“去哪找、有什么特点、怎样缩小候选”。按具体需求进入官网查看当前内容；不镜像整个网站、不默认安装整库，也不把收录等同于采用。现有 [scene 分类](../scenes/index.md)继续保存效果方法。

整站风格参考：[Two26 的描线、涂色与收放关系](../scenes/page-transition/operations/inspect-hand-drawn-reference.md)。该方法从按钮、图片、转场与滚动之间提取共同动作；沿既有场景索引维护，不冒用下面的 loading 业务状态标签或虚构已验 effect。

## 从加载需求筛来源

先读[加载反馈选型](../adaptations/loading-feedback.md)，判断真实状态。以下顺序是候选筛选，不是已在目标项目验证的排名。

可执行 `node scripts/search.mjs --kind source --state network-loading --motion spinning` 按显式元数据筛选；`--query 'React Beats'` 可召回正式名称 React Bits。字段与范围见[元数据说明](../reference-metadata.md)。

| 来源 ID / 档案 | 特点与优先查看条件 | 筛除或继续核对 | 官方入口 |
| --- | --- | --- | --- |
| [uiball-ldrs](uiball-ldrs.md) | 专门的 loading/spinner 画廊；普通网络等待、轻量几何循环、需查看 HTML/CSS/SVG 时优先 | 已知真实进度时另选进度反馈；原生端需适配 | [LDRS](https://uiball.com/ldrs/) |
| [react-bits](react-bits.md) | 综合 React 动效；Lattice Loader 默认是 Thinking / Agent 状态与点阵计时，真实模型工作状态可查看 | 普通网络读取先选中性 loader；其他组件逐项判断 | [Lattice Loader](https://reactbits.dev/micro/lattice-loader) |
| [react-spinners](react-spinners.md) | 专门的 React DOM spinner 组件，适合接受现成 React 包的网页 | 要零新增包或 RN 原生时，核对单效果实现与适配成本 | [演示](https://www.davidhu.io/react-spinners/) |
| [svg-spinners](svg-spinners.md) | 独立 SVG 加载图标，适合 Web 小尺寸/图标级反馈 | CSS/SMIL 与宿主支持、颜色继承需核对；不直接等同 RN 可用 | [仓库与预览入口](https://github.com/n3r4zzurr0/svg-spinners) |

## AI 按需查看与回写

1. 从真实状态和宿主约束形成业务状态/运动方式条件，用元数据召回，再读候选档案的选用/避用条件并缩小到一两个来源。普通网络请求不因使用 AI 产品就变成 Thinking；按 metadata_scope 核对标签是来源特点还是具体组件结论。
2. 通过 Ego OPS → ego-browser 打开选定官网，核对当前效果、参数和源码入口。这里只保留网站特点，官网会增加或调整内容，下次仍需查看。
3. 在统一主题、尺寸和文案下比较少量相关形态；确定一项后只适配其最小实现。依赖、许可和原生边界按具体源码复核。
4. 按[写回字段](../knowledge-schema.md#来源网站与每次选用)记录该效果真正用于什么场景、为什么选及实际结果，更新来源档案和必要场景导航；不把本次喜欢某网站写成所有项目统一采用。

检索词：loading、spinner、spinning、加载、网络等待、Thinking、思考、真实进度、零新增依赖、UI Ball、LDRS、React Bits、React Beats、React Spinners、SVG Spinners。`scripts/search.mjs --kind source` 直接读取本目录文件头；本表提供摘要和官网导航，具体元数据只维护在各自档案。
