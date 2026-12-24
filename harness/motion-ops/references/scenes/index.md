# 按场景选交互

先找用户在哪一步看不懂，再选能帮助判断的场景。同一个效果可以服务多个目标。选择最能解释眼下问题的一行即可。

| 场景键 | 入口 | 先辨别的问题 |
| --- | --- | --- |
| navigation | [导航与分类](navigation/index.md) | 用户不知道当前在哪里，还是找不到目标入口？ |
| button | [按钮与操作反馈](button/index.md) | 用户缺少按下回执、处理中的状态，还是提交结果？ |
| image-media | [图片与媒体](image-media/index.md) | 用户要看细节、比差异、连续播放，还是等图加载？ |
| overlay | [弹窗与抽屉](overlay/index.md) | 用户要临时查看、编辑信息，还是必须先做决定？ |
| card-layout | [卡片与布局](card-layout/index.md) | 用户在重排时找不到原项目，还是没看清应聚焦的内容？ |
| text-number | [文字与数值](text-number/index.md) | 用户需要读到准确结果，还是跟得上一个相关变化？ |
| input-control | [输入与筛选](input-control/index.md) | 用户要调数值、提交选择，还是从输入错误中恢复？ |
| chart-data | [图表与数据展示](chart-data/index.md) | 用户要读单点、比较系列，还是把几张图按同一个键对齐？ |
| page-transition | [页面级切换](page-transition/index.md) | 改变影响整页，还是只影响一个组件？ |

想找更多候选时，从 Skill 目录运行 `node scripts/search.mjs --scene image-media --query '回到原图的位置'`。读候选方法的适用条件和验证范围，再决定是否采用。已记录的跨页面复用范围见[按钮按压](button/operations/action-feedback.md)和[图片共享展开](image-media/operations/preview-and-context.md)的证据章节。
