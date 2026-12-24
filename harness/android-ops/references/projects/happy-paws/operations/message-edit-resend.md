---
project: happy-paws
operation: message-edit-resend
status: partial
last_verified: null
---

# 暂停后编辑用户消息并重新发送

适用于 Happy/Paws 的 React Native 消息历史与原位编辑。2026-11-28 用户反馈 Android 停止执行后，无法像 PC 一样修改最近一条用户消息并重发。源码、组件回归及原生组件实验已确认并修复入口缺失；完整会话停止 RPC、真实模型重发和用户手机仍待验，整体保持 partial。

## 根因与复用边界

- `ChatList.tsx` 的普通会话及接续会话分支都将消息操作限定为 Web；`MessageView.tsx` 的用户操作栏再次检查 `Platform.OS === 'web'`。只移除一层平台条件仍不能使原生入口出现。
- 原位 `TextInput`、取消/发送回调以及 `sync.sendMessage` 的 `editedFromMessageId` 链路本来可共享；无需新增主输入框常驻工具条，也不需要新的原生模块。
- 编辑仍限定于最新可见用户消息、当前会话非运行中、无待审批且非只读；接续历史保持只读身份。助手消息的 Web hover 操作保留自身平台边界。
- 重发创建新用户消息，并用 `editedFromMessageId` 关联旧版本；原历史不被直接改写，既有 superseded 过滤负责呈现。发送身份优先沿用原 `localId`。

## 原生适配与重复提交保护

1. 桌面编辑器原有 `minWidth: 320` 大于 320dp 屏幕扣除外边距后的可用宽度。原生采用容器宽度、`minWidth: 0`，核对输入区和按钮实际边界；不能仅删除平台判断后认为布局已适配。
2. 原生复制、编辑、取消和发送使用 48dp 高触控区域；实测命中矩形优先于仅累加 `hitSlop`。继续消费当前主题语义颜色，补查 `ginghamDark`。
3. `setState` 不能同步阻止同一帧的重复回调。组件回归先复现首个发送回执前两次调用均提交，再用同步 ref 锁保护；锁在 `finally` 释放，发送中的输入与按钮禁用。
4. 发送前重查可编辑条件；编辑过程中恢复运行时不能继续提交。失败提示并保留草稿，重试必须由用户动作触发，不自动重发。

## 验证证据与实际边界

源码与报告唯一入口是 Happy 仓库 `docs/validation/android-edit-resend.md`。本机原始截图、录像、回调日志、fixture 与重放步骤只保存在该任务的唯一 Artifacts 归档，由独立发行记录导航；本操作不复制绝对路径、媒体或原始日志。

- 主任务最终完整 App 回归为 662 文件、6,437 项通过；TypeScript 检查及独立代码评审通过。普通/接续接线、历史/只读/待审批门禁、Android/iOS 原文编辑、取消、失败重试、恢复运行和同步防重分别由组件回归覆盖。
- 类型检查首轮遇到新 worktree 的 ignored Expo 路由声明为空；从实际 `sources/app` 复用既有路由类型修复脚本后通过。该问题属于验证环境，不归因于消息编辑产品逻辑。
- 独立原生验收使用 API36 / Android16 模拟器、既有 `build.paws.dev` 开发壳和实际 `MessageView`；fixture 仅合成运行/暂停属性及本地发送回调，不连接生产账号或模型后端。
- 411dp 与 320dp 运行态无编辑入口，切换暂停属性后出现；原文预填、真实输入后取消保留原文、修改重发均通过。本地回调收到原 `localId` 与修改后的已提交文本。
- 320dp、420dpi、fontScale 1.0、真实 Gboard 拼音键盘下，编辑器与取消/发送按钮完整可见；按钮实测 126px 高，即 48dp。浅色与 `ginghamDark` 的边界检查通过。
- 模拟发送失败后显示错误，关闭提示后草稿保留；关闭故障注入再主动重试，本地回调成功。连续原生 screenrecord 为 80.9 秒、840×1890、H.264/yuv420p/30fps，完整解码通过；取消路径另有截图/XML。

失败尝试与复验方法：开发壳曾保留旧 Metro 入口，停止并重新打开正确入口后加载目标 fixture；没有清数据或重装。首轮 ADB ASCII 仍处于 Gboard 组合态，未提交的画面不计作修改成功；在稳定焦点后真实提交组合文本，再以输入 XML、取消后的原文和发送回调共同确认。

临时 App 入口已按字节恢复；仅自有 Metro 和对应 ADB reverse 被停止/移除，模拟器尺寸恢复。没有安装 APK、清用户数据或以局部实验代替正式 App 验收。

## 发行与后续验收

本次没有原生模块、权限、图标或 runtime 变化；OTA 适用性仍以工程机器可读契约为准，不在本文件复制包名/频道/runtime 矩阵。发行按 [共享逻辑 OTA 发布](publish-ota.md) 和 Release OPS 执行。

实际推送、CI、preview/production 固定清单、主包校验及设备状态唯一归独立发行记录 `paws-android-edit-resend-20261128.md`，从安装根 `projects.local.md` 导航。发布回执或制品成功不刷新本操作的 `last_verified`。

仍需从完整会话执行“真实停止 → 最新消息编辑 → 重发 → 模型回复”，并在用户当前 Android 手机核对目标版本加载及核心操作。未完成前不把组件实验、完整单测或 OTA 成功称为用户手机已修复。
