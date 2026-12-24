---
project: happy-paws
operation: new-session-android-audit
status: partial
last_verified: null
---

# 新建会话的原生布局、能力和验收

2026-11-27，用户提供 Android 新建页截图，反馈模型浮层远离输入框、权限和长模型标签挤压、Antigravity 选择受限及文字看不清。

当前源码的真实 MessageComposer、MultiTextInput 和型号/权限选择器，在现有开发壳加载的 API36 模拟器（411dp，fontScale 1.0）中复现：长标签使 confirm 文字仅剩约 6.48dp；键盘打开时点击型号，Modal 打开后键盘收起，输入区下移而浮层沿用旧锚点。该实验使用合成目录和本地发送回调，没有验证完整 ComposeHome、机器目录、真实推理或用户手机；fixture 的权限能力参数也不能代表 Antigravity 支持范围。360dp 尝试未有效运行，不计作通过。

源码还发现 Antigravity 新建依赖历史同机器目录、缺少主动刷新；显式型号及力度在目录变化时保护不足。型号/权限小字使用暖色次要色，对比度约 2.7–3.1:1。正文输入清晰度仍须检查真实输入法、光标和字号，不能直接归因于控件次要色。

6 文件 / 103 项相关测试通过；其中 Modal、窗口和原生节点被模拟，不能证明真实几何。名为 screenshot 的结构测试也不能充当 Android 截图。通用方法见[原生验收](../../../general/operations/verify-native-data.md)。

唯一工程报告：happy 仓库 `docs/validation/android-new-session-audit-20261127.md`；本机 sibling audit 工作树保留 fixture，媒体、步骤、环境与哈希归工程 Artifacts。两张原生截图及连续 24 秒录屏已通过 Happy 交付。临时入口、Metro、ADB reverse 与显示尺寸已恢复。未修复产品、发布 OTA/APK，未连接或验收用户真机，保持 partial、不刷新成功日期。


## 2026-11-28：授权修复、原生复验与恢复

用户认可诊断并授权修复。原生工具栏、底部型号/权限面板、配置文字和首页滚动已修改；88项定向回归通过，API36真实组件在320/360/390/430dp与320dp/fontScale1.3检查通过，原生拼音提交“你好”、型号搜索/选择、力度和草稿保持已实测。仍是标识清楚的组件fixture，不能扩大为完整App、真实首消息或用户手机验收。

Antigravity直接能力读取已新增，真实本机ACP握手返回11个型号，无prompt或配置变更。追加边界和独立评审后，App定向126项、完整App6411项和类型检查通过；同型号失效力度重选、进入Antigravity不固化异目录历史型号均先失败再修复。已有机器在真实RPC注册后合并能力声明，CAS冲突、并发资料保留和重连有回归。完整App模拟器保留旧本地测试账号，未复制或替换认证。

外盘工程曾在子进程中进入/读取卡住；正常挂载及SMART不证明运行进程可读。同机SSH短暂可用后也中断。用户回复“已允许访问”后源码读取恢复，未将其认定为普遍TCC或硬件根因；没有迁移权威工程、卸载磁盘或修改隐私权限。实验入口与原HEAD字节核对恢复，显示/Metro/回调/reverse/模拟器已清理，原生截图与19.17秒连续录像已Happy交付。手机播放未获用户确认。

已正常合并独立PR，重放到并发主线的补丁完全一致，独立评审无Critical/Important；当前head最终App6428、CLI2784及15项CI通过。首次CI单个未改动产物进程竞态用例失败，保留原日志、定向复验并仅重跑精确job后通过，未改超时或门禁。本机候选保留681份其他源码，10份本任务差异三方合入；构建/类型检查及172项定向通过。一次受控激活后343个原CLI/provider根进程身份保持，真实加密目录返回11型号，未发送prompt或创建Happy会话。

正式Web已完成既有CI原子激活、精确版本与入口资源HTTP核验；双频道OTA固定清单、来源、实际主包哈希与production latest均已核对，无native/runtime变化或新APK。用户当前手机未验；完整正式App、真实首消息与iOS不由上述证据替代。PR、CI、发行与执行端的精确回执唯一归Release OPS本机`paws-android-new-session-flow-20261128`记录。

仍未连接用户手机；完整正式App、真实首消息与iOS原生未验，保持partial/last_verified:null。不可用组件目录、模型RPC或制品成功替代这些设备结论。
