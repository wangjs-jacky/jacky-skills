---
project: happy-paws
operation: mobile-task-conversation-layout
status: verified
last_verified: 2026-11-19
---

# 移动任务会话的滚动与辅助视图

## 目标与范围
针对React Native任务内嵌会话，验证原生模拟器中的可滚动空状态、键盘下入口可达、辅助文件/详情往返及草稿连续性。范围是已运行的原组件fixture与真实Web任务，不代表用户手机或iOS验收。

## 问题与修复
2026-11-19用户反馈任务页三层导航、空状态巨大留白与裁切。SessionView与AgentContentView均预留顶部安全区/标题，placeholder使用flex:1居中而不能正常溢出滚动。手机任务改为外层唯一导航，内部去重占位，placeholder flexGrow:1并可滚动；conversationFirst显式限定手机Task，保留其他页面旧布局。
辅助视图覆盖测量中的主会话，避免display:none折叠导致列表测量变化或切阅读器时卸载。Android同Task阅读器用路由参数替换，硬件返回先文件再对话。隐藏会话禁止触摸/辅助访问，Web额外visibility防Tab落到隐藏输入。
会话管理关闭菜单后等待确认，不能卸载useHappyAction所属组件，否则mount guard会拒绝确认执行。动作Hook作为条件Modal的父级保持挂载。平台同名组件分别审查，iOS须支持新增恢复accessory，但本次无iOS设备证据。

## 验证与边界
API36模拟器现有development包加载隔离Metro，真实组件的本地fixture通过三种手机尺寸输入/发送边界、键盘下滚动点击文件、阅读器硬件返回、详情返回和草稿保持；无真实模型发送、归档删除、重新安装或清数据。fixture/临时export移除，显示密度/尺寸/前台及本轮reverse恢复。完整本地App的真实任务和文件Web只读验证另由Ego OPS维护；不能把浏览器尺寸仿真当作原生键盘验收。
相关108回归、7runtime契约和typecheck通过，独立复核无重要问题。源码/PR/CI与发布细节唯一归Release OPS本机移动任务布局记录；发布状态与用户手机应用版本必须另核对。
