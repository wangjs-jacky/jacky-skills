---
project: happy-paws
operation: model-connection-catalog
status: partial
last_verified: null
---

2026-12-16 大总管分工与执行模型采用同一目录约束。已绑定账户须核对执行机及账户，未绑定且本地使用 Magpie 时核对该连接和原始型号。不能把隔离判断模型的目录或历史选择视为执行端已确认。保存的连接不可用时要求重新选择；原始会话的未发内容保持不变。组件、协议、目录、OTA 契约、预览和生产固定清单及主包哈希均已验。正式 Web 已显示分工和执行端升级提示，执行端实际启用和手机加载待验，不涉及原生依赖、图标、包名或运行时变更。

# 新建会话模型目录与实际连接一致

2026-12-15，大总管与普通会话复用模型和推理选项时，按实际执行连接读取目录，保留明确选择，不沿用上一个模型的推理档位。单轮隔离进程能否使用本机登录需单独验证。已在 Mac 实测目录、单轮、去重与本机登录。共享组件和 OTA 契约通过，定向预览与生产清单及主包哈希已验，未动原生依赖、图标、渠道或 runtime，无需重建 APK。手机未验，保持 partial/null。证据见 Happy OPS 的 steward-agy-20261215。

2026-11-16共享React Native新建页修复：同机Codex原生网关和绑定账号目录不可互借，目录按账号profile或明确native隔离。设备环境变更以同登录/服务范围事件更新其他挂载实例；启动时还需将提交快照中的预期连接与即时授权比较，错配先于派发拒绝，保留草稿。

未知连接或缺少目录时使用连接default，不能由硬编码GPT、旧草稿或首条消息设置回退补回具体模型。明确reset值必须穿过真实configure及消息meta解析，覆盖启动成功早于模型元数据的情况。具体GPT的effort归一行为单独保留。

模型目录、组件、真实多实例控制器、授权边界和首条提交回归已通过；App全量4809项及类型检查通过，runtime契约包含在测试内。新增回归不依赖定时轮询，推进时间不增加账号请求。

当前源码/自动测试与PR定向preview制品已验，生产发布已完成，手机原生验收未完成；无原生模块/图标/权限/runtime变化，无需为本改动重建APK。实际PR、CI、定向preview与生产结果唯一归Happy OPS的新建会话连接目录记录；工程说明为`docs/validation/new-session-model-connection.md`，不复制私有回执。

定向preview的清单、test-merge父节点及实际主包SHA-256均已核验，未覆盖全局preview latest。唯一身份/回执仍由Happy OPS记录维护；这不扩大为生产发布或手机加载成功。

2026-11-17正式Web与production OTA已正常发布并核对版本、资源、manifest/meta与主包哈希；手机原生验收仍未完成，status保留partial。具体回执继续由Happy OPS唯一记录维护。


## 2026-11-17 按连接统一模型菜单

新入口把模型ID与native/拥有的ChatGPT账号连接共同保存并传到启动；同连接只改下轮型号，跨连接新建空会话，旧会话/草稿/任务保留且不写设备默认绑定。草稿恢复须保留显式连接，实际切机器才清除；坏显式连接不退回默认发送，保留原始存储供恢复。元数据读取采用独立只读端点，避免旧迁移暗写绑定。

App545文件/4847项、类型检查、隔离完整Web与真实加密传输通过；外部模型推理及Android真机未验，status仍partial且不刷新成功日期。本次无原生模块/权限/图标/runtime变化，后续可随共享JS发布OTA，未在本轮发布或重建APK。唯一源码说明为happy仓库docs/validation/connection-model-picker.md；具体PR与运行证据沿Happy OPS对应目标，不在本库复制私有回执。


## 2026-11-19 独立切换 Agent

用户要求将新建浮层重置改为点击循环 Agent，不以模型ID推导执行器。新建页按机器可用性循环，模型目录限当前 Agent；相同模型ID可在不同 Agent 中保留，启动类型独立保存。真实 Zustand 组件回归覆盖往返切换、同名Magpie目录与发送选择；69项定向回归、类型检查和Android导出通过。无native/runtime变化，不重建APK；浏览器新交互与手机加载未验。实现和定向preview回执唯一归工程 docs/validation/cycle-coding-agent.md，不刷新原生成功日期。


## 2026-11-19 后续需求修正：Agent自身图标与显式启用

用户否定通用双向箭头，要求用当前Agent品牌图标轮换，按电脑主动配置启用项并参考Magpie支持版本管理。新建页默认仅Codex，显式空列表保持空且实际派发前核对最新配置；模型与执行器独立。新增设置页和配套加密machine RPC，版本检查由用户动作触发，npm/明确原生/Homebrew安装沿原渠道更新，自定义Codex安装保留手动。源码与全部实际检查、MIT图标来源和新版preview回执唯一归 docs/validation/cycle-coding-agent.md；旧箭头preview不再代表当前设计。用户明确本次不截图；浏览器/原生交互和真实升级未验，没有激活稳定执行端或正式发布，不刷新原生成功日期。

2026-11-20 Agent配置云端回归：Zod 4的partial schema会执行字段default，空pending恢复可能上传清空Agent偏好；该字段改由完整settingsDefaults提供默认，先失败回归再云端完整刷新通过。独立云端Web/API/PGlite十Case、真实加密RPC及沙箱更新/派发参数通过；定向preview不可变manifest与主包SHA-256核验通过，不覆盖latest。未验证原生设备、厂商推理或真实安装升级，精确回执唯一归工程docs/validation/cycle-coding-agent.md。

2026-11-20 Agent品牌图标/按电脑配置PR829正常合并，正式Web及production OTA的源码、清单/meta/latest/实际主包SHA256核验完成，本机执行端管理RPC另验。无native改动，不重建APK，用户手机加载未验；精确回执唯一归Release OPS本机PR829记录。

2026-11-20 Agent设置面板原位修订PR835：shared JS正常CI发布production，机器可读runtime契约、不可变manifest/meta/源码/主包hash已验，手机加载未验，无native改动。完整云端验证逐行检查和设置模态，正式Web由包含修订的后继主线实际激活；唯一结果归Release OPS本机agent-settings-panel记录。

2026-11-20 Claude动态目录：当前机器/目录从原生initialize读取型号和effort，以实际子进程有效配置在本机验证连接身份；迟到响应、不可核验连接和未确认持久选择不得混用。共享JS无native/runtime变化，完整App回归、runtime契约、preview及production制品来源/主包哈希已验；手机加载、原生菜单和真实模型推理未验，status保留partial。精确源码、执行端、CI与制品唯一归Happy OPS的Claude动态模型目录交付记录，不复制私有回执。

## 2026-11-23 统一模型目录按系列展示

共享输入区按模型系列分组，读取原生 Magpie 目录时限定执行机和目录。目录按采集时间复用，停止生成保留选择。旧执行端不识别专用启动 RPC 时不能静默退回其他连接。App 全量 5311 项及类型检查通过，包含 Android 模拟分支的输入浮层返回操作。隔离 Web 通过两种发送入口与刷新恢复，本机只读目录共 60 项。无 native 模块、权限或 runtime 变动。未运行 Android 原生设备、未发布 OTA 或 APK，保持既有原生验证日期。源码留于 Happy 的 unified-model-picker 工作树，浏览器操作沿 Ego OPS 已验证入口。

## 2026-11-27 已有会话失效模型恢复

共享消息元数据与会话选择器共用当前连接目录解析，非空目录中失效的本地型号、过期默认项不再绕过目录继续发送；目录未知时保留选择。341项相关自动测试（含runtime契约）及完整类型检查通过；preview与production固定清单、来源和实际主包哈希已核验。无native、图标、权限或runtime改动，不重建APK。正式Web同条件下真实回复/completed已验，手机实际下载、重载和原生交互未验，保持partial。源码说明为Happy仓库docs/validation/codex-stale-model-selection.md；真实发行回执由原任务唯一记录维护。


## 2026-12-06 Antigravity 目录快照与默认强度

共享JS通过同账号/机器的乐观快照减少空白，进入或菜单动作仍让daemon核对原生账号/安装上下文；不同目录的历史默认值只作显示，未确认前不进入自动启动与回复接力。旧daemon不支持新刷新字段时沿用legacy请求，后台更新不把默认值写成用户显式选择。原生默认强度只用于原生当前模型支持的档位。

本次App7337项、定向190项、CLI50项、wire5项与类型检查通过；无原生依赖/权限/runtime或APK身份变更。daemon测试有披露的关闭harness失败，浏览器产品端到端、手机加载与原生交互未验，保持partial/null。唯一实现证据为Happy工程docs/validation/antigravity-catalog.md，定向preview已核对不可变manifest/meta、临时合并父提交与实际主包SHA-256，未写全局latest；手机未加载。具体PR/CI/OTA状态由Release OPS本机Antigravity目录缓存记录维护，不据组件或制品检查刷新原生业务成功日期。

### 2026-12-07 接续：production 制品与正式 Web 核验

保留上段实施和定向 preview 的阶段证据；其中“浏览器产品端到端未验”是当时状态。本次后续已由既有 main CI 发布 production OTA，实际发布 job 成功；固定 manifest、meta、合并源码和实际主包的 SHA-256／MD5 已对应核验，核验时 production latest 与固定清单逐字节一致。其他次级资源未逐项下载，没有以清单或主包成功代替完整端上装载。

正式桌面 Web 已核对目标原生型号与 High 默认强度回显，模型菜单显示八个原生型号；切至外盘项目目录时名单未清空。warm 标签的 snapshot/UI 观察值约为 7.1ms，仅覆盖该显示观察边界，不是目录 RPC、网络传输、首屏或完整首消息耗时。一条限定 QA 消息取得真实模型回复并显示 completed；该 QA 已归档，对应 worker 已结束。这些桌面业务证据不代表 Android 手机实际加载或原生交互通过。

本次仍无原生依赖、权限、runtime 或 APK 身份变更，手机的下载、重载、实际运行版本与原生交互均未验，继续保持 `status: partial`、`last_verified: null`。精确 workflow、源码 SHA、Update ID、stamp、机型／入口、QA 标记及清理回执仅沿安装根 ignored `projects.local.md` 指向的 Release OPS 本机 Antigravity 目录缓存唯一发布记录读取，不在共享知识或另一份实例记录复制版本表。

## 2026-12-08 运行中切换出现 configOptions 校验弹窗

用户 Android 截图与同一时刻执行端日志相互印证：Antigravity 会话运行中切换模型／推理强度，被 setAcpConfig 空闲检查拒绝；RPC 将错误封成业务 error 对象，App 却直接按成功 configOptions 数组 schema 解析，并把 Zod 内部异常原样弹出。已定位的是忙碌拒绝与错误展示两层链路，没有证据支持 Android 原生故障或账号／模型权限问题。

首轮只读诊断后，用户明确要求修复。共享配置操作现先识别业务错误，再 safeParse 成功响应；忙碌拒绝显示本地化提示，畸形或不一致确认使用可读错误，既有 hook 在失败时保留选择并解除等待状态。未新增输入区内容、排队机制或改变原生/runtime；没有通过空数组缺省或放宽执行端保护掩盖拒绝。

81 项相关回归、完整 App 类型检查通过；真实正式 daemon 专用 worker 的空闲模型及强度切换、原生确认和元数据一致性通过，专用会话已归档、worker 已退出。传输桩加真实操作/hook 回归验证了忙碌提示中文及空闲重试，但用户实体手机未连接，实际装载和原生弹窗仍未验，因此保持 partial/null。精确 PR、逐目标发布、制品与设备结果只沿安装根 ignored projects.local.md 的同名报告入口读取；工程复跑说明为 docs/validation/antigravity-config-errors.md。

## 2026-12-16 大总管切走后判断和换执行器的历史

复现时按逻辑会话核对最近判断，并分别核对实际执行 ID。旧执行记录不可用于当前模型派活。客户端收到运行事件后切走，检查同步事件、在途判断和重新进入时的稳定回复标识；只看切回后是否弹出建议无法区分静默判断和漏检。共享逻辑 33 项测试通过，生产 OTA 首次主包 HEAD 缺少长度，中止后由后继版本要求 identity 编码并通过清单和 HEAD 验证。无需新 APK。原生设备未验，保留 partial。逐版本证据见 projects.local.md 的 PR1111。

2026-12-16 新建页切回 Codex。上次分工的真实执行端切换已验，本次另修复历史型号被用作默认值和受理时采纳漏记。原生目录只把明确的默认标志作为默认依据，保留用户在当前机器、目录和账号的主动选择。组件和协议回归、正式 Web 经其他智能体切回后的真实首轮、高强度与原选择恢复通过。生产 OTA 固定清单、元数据、latest 与公网主包 HEAD 已核对，无原生、图标、运行时改动。未连接手机，未用其他任务的模拟器冒充验收。新后台采纳回放仅在隔离副本通过，未声称实机已加载。

后续正式 Web 发现首次解密消息结构差异，修正后大总管 35 项及契约 7 项通过，最终正式 OTA 核验成功。三次真实切出都有记录，但判断引擎超时，成功提示不能由触发或 OTA 核验推断。手机仍未验。

### 2026-12-16 大总管判断的慢响应

隔离启动、推理与退出累计耗时应和客户端、中转应答时限分别核对。新版通过一次回执和加密状态变更回读原会话，验证时分别覆盖完成后返回和完成前返回。共享逻辑回归、生产 OTA 清单与主包 HEAD、正式 Web 三次建议已验。无原生依赖、图标或运行时变化。未连实体手机，设备装载和原生提示保持未验。
