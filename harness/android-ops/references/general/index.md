# 通用经验：所有 Android 项目先读

先读[开发交付基线](baseline.md)，再按本次目标只展开需要的操作；最后进入[专用项目](../projects/index.md)。

| 目标 | 通用知识 | 状态 | 实际验证日 |
|---|---|---|---|
| 避免新应用遗漏身份与原生资源 | [图标设计、尺寸、打包与安装验收](operations/design-app-icon.md) | verified，API36模拟器 | 2026-11-15 |
| 更新方案、锁文件敏感判定、装载与回滚 | [自建OTA](operations/self-hosted-ota.md) | verified，隔离服务＋API36模拟器 | 2026-11-15 |
| 构建、签名、升级与安装包发布 | [构建交付](operations/build-and-release.md) | documented，历史方法提炼 | — |
| 验证离线、状态、生命周期与原生证据 | [原生数据验收](operations/verify-native-data.md) | documented，含键盘/方向稳定帧、遮挡后的真实关闭、字体、状态提交、短窗口 overflow、启动时机对照与白屏宿主栈 | — |
| 需要本机中文朗读、后台及暂停控制时 | [系统朗读](operations/system-text-to-speech.md) | verified，系统引擎＋API36模拟器 | 2026-11-15 |
| 判断哪些现成实现值得复用 | [实现参考](implementations.md) | 来源导航，采用前复核 | — |

通用检查不限于这张初始表。每次发现“下个Android应用也可能遗漏”的问题，应把结论加入基线或相关operation，并保留来源和证据范围。验证范围以各篇为准，不代表用户真机或全部Android组合。

- [配对复测与后台合并](operations/verify-native-data.md#2026-12-16-配对复测与后台合并)，覆盖联网列表内容漂移与含定时等待的耗时口径。

- [同一交互的触摸与内容计时](operations/verify-native-data.md#2026-12-16-同一交互的触摸与内容计时)，同一时钟、录屏截断、整体耗时及重连分项复核。

- [控件树等待与正文空帧](operations/verify-native-data.md#2026-12-16-控件树等待与正文空帧)，辅助工具耗时和只剩输入框的空页需分开检查。

- [拆分提前点选和抽屉收尾](operations/verify-native-data.md#2026-12-16-拆分提前点选和抽屉收尾)，同起点、固定点选对照及正文区域复核。

- [原生弹层的无障碍角色](operations/verify-native-data.md#原生弹层的无障碍角色)，区分打开即异常与选择回调失败。

- [按目标平台核验打包与运行时](operations/verify-native-data.md#按目标平台核验打包与运行时)，对照独立组件、完整应用及 RN 请求行为。

- [多种密钥输入格式](operations/verify-native-data.md#多种密钥输入格式)，原始串与分组码的共同字符、截断歧义和身份读回。
