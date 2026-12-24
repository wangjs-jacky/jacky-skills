# 当前分类：通用＋专用

## 用户决定（2026-11-15）

用户明确说明“可以分成两个，一个通用类，一个专用类”，并要求所有安卓开发每次都参考、完成后沉淀；举出应用缺图标与未主动纳入OTA两个遗漏。本决定取代此前“仅按项目分类”的阶段选择，无需重复确认同一分类。

- `general`：跨Android项目可复用的基线、常见遗漏、设计规格、工具链与验收方法、发布/OTA/回滚决策及已有实现参考。
- `projects/<project>`：某个应用的业务约束、差异配置、实现入口、问题特例与原证据导航。

路由保持两类：`references/general/`与`references/projects/`。现有项目文件不因改分类整批搬走；可泛化的做法提炼进general，项目记录保留适用条件并链接通用方法。应用、框架版本、runtime、机型和worktree不另建平行顶层分类。

## 每次必读与写回

进入任何Android开发任务先读通用基线，再读相关通用操作与当前专用记录。不是只有“发生问题后”才调用。

成功/失败/中断后，先保存本次运行事实，再判断是否能避免下一个应用重蹈覆辙。能泛化的结论进入general；只与该工程有关的事实进入projects。通用规范不能因已有一个项目特例就机械推广，例如某次Expo/SDK组合不是所有应用强制版本。

图标为应用交付基线；OTA为每次必须主动审查的更新方案。当前阅读App已明确需要OTA，直接实现；新应用未说明时主动给出推荐及实际取舍，不能隐含选择关闭。

## 首批通用知识

- [开发交付基线](general/baseline.md)
- [图标设计与原生验收](general/operations/design-app-icon.md)
- [自建OTA与切换/回滚](general/operations/self-hosted-ota.md)
- [已有实现参考](general/implementations.md)

项目首批仍为against-the-gods-reader，现有9个operation保留作为该应用历史经验。后续当前升级的图标和OTA事实在该项目下新增，不把Happy的runtime、桶和频道直接当作阅读App的配置。

## 扩展与唯一归属

同范围真实新经验、通用operation及新项目自动维护。改两类标准、拆并归属或扩大平台再确认。具体源码、账号、域名、完整运行日志、原书和媒体留在原Goal First task，ignored本机导航仅指向唯一源。知识可信度与任务完成状态独立，参见[写回协议](knowledge-schema.md)。
