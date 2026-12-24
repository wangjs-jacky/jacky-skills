# Happy / Paws

- 2026-12-24 [移除本地桌面布局偏好](operations/retire-local-preference.md)，共享回归与门禁通过，设备未验，partial/null。

- 2026-12-15 [会话管理搜索漏项](operations/session-management-search.md)，真实账号在 API 36 模拟器完成大历史分页与点击核对。首轮慢，一条原完整标题未命中，实体手机未验，partial/null。

- 2026-12-16 [大总管模型分工、确认派活与切回 Codex](operations/model-connection-catalog.md)，绑定账号和本机连接隔离、组件、协议及双频道制品已验，后续修复已验正式 Web 与生产 OTA，手机未验，partial/null。
- 2026-12-15 [大总管判断模型与会话动态目录](operations/model-connection-catalog.md)，组件、AGY 隔离判断及双频道 OTA 制品已验，手机加载未验，partial/null。

- [会话稍后处理](operations/session-snooze.md) 2026-12-15 共享提醒标签单行、Web 多宽度与双频道制品通过，手机未验。2026-12-13，API 36 开发包验证自定义、到期与提前恢复，使用模拟传输。隔离正式包已验证生产 OTA 冷启动，个人手机和跨端未验，partial/null。

- [等待评审时直接对话](operations/delegation-wait.md) 共享客户端与双频道制品已验。手机未验，partial/null。

- [继承历史与附件保留](operations/inherited-history-retention.md)：共享快照、独立附件所有权和删除前保护；代码回归已验，实体手机加载及原生交互未验，partial/null。


- [带标题的 Markdown 提示块](operations/message-markdown-callouts.md)：已修共享解析与标题渲染；165项/类型、双频道制品和正式Web桌面/390px通过，实体手机未验，partial/null。

- [聊天 Markdown 标题层级](operations/message-markdown-headings.md)：共享排版字号已修；源码及双频道 OTA 制品已验，实体手机显示未验，partial/null。

- [Skills 与子代理摘要自然流](https://github.com/wangjs-jacky/happy/blob/2bddb487c5bc230708f66c33f4df1ccc61877065/docs/validation/activity-summary-natural-flow.md)：2026-12-04 共享摘要组件移除 Web 内层虚拟滚动，原生此前即为全量渲染；无 native、权限、包名或 runtime 变更。源码与真实组件回归通过；production 固定清单、来源及实际主包哈希已核验，实体手机加载与操作未验。精确发行回执沿原任务读取，不将正式 Web 或桌面窄宽度检查记为手机验收。

- [共享逻辑 OTA 发布与制品核验](operations/publish-ota.md) 2026-12-24 侧栏 Bots 折叠涉及共享 JS，已核验主线生产 CI、固定清单、latest 和主包 HEAD，手机未验。 2026-12-19 已核验含侧聊修复的后继生产制品，手机未验。2026-12-18 侧聊回执恢复生产制品核验通过，手机未验。2026-12-16 历史双频道制品及按需预览策略分开核验。问题卡修复已验证生产固定清单、CI 与原始编码 HEAD。未变更原生配置或 APK，手机未验。各次 Web 结果见对应任务报告。


- [键盘展开后弹窗持续抖动](operations/keyboard-modal-oscillation.md)：坐标/height反馈回路已定位并以事件padding修复，6629项/类型/独立复审及双OTA/Web发布核验通过；真实组件型号/搜索和API36正式包权限约23秒/草稿/冷启通过，QA/AVD已清理，实体手机及正式完整型号搜索未验，partial/null。

- [手机横屏布局与旋转连续性](operations/phone-landscape-layout.md)：2026-11-29 API36真实组件/129回归及独立review通过；含双倍字体窄横屏、开抽屉旋转、草稿和非零滚动；双频道OTA制品已核验，实体手机加载/操作未验，partial/null。

- [会话 Loading 设计稿](operations/local/session-loading-design-20261129.md)：2026-11-29截图复原与浏览器静态动效、三主题、减少动态和模拟窄屏已验；未实施原生/发布，用户真机未验。


- [Android 加号菜单滚动与推荐密度](operations/composer-add-menu-scroll.md)：用户已澄清首屏两行而非仅两条；PR966正式保留最近10条/整板滚动，18项/类型/7契约/独立review、双OTA制品和Web主次通过，完整正式App/API36实际第10条可达与引用、上下边界像素/草稿/型号通过。新两图/76.466秒录像已交付且独占AVD已清理，精确证据沿唯一报告，实体手机未验。

project: happy-paws。适用于 wangjs-jacky/happy 的 React Native / Expo Android 客户端。

- [暂停后编辑消息并重发](operations/message-edit-resend.md)：两层 Web 入口条件已修，App 6,437项/类型与独立评审通过；实际原生组件在320dp、Gboard、ginghamDark及失败保草稿/重试通过，完整会话停止/真模型和用户手机未验，整体partial/null。

- [新建会话 Android 诊断与修复证据](operations/new-session-android-audit.md)：2026-11-28已修原生布局/浮层与目录选择；API36多宽度/字体/中文输入、最终App6428/CLI2784与15项CI、正常合并、Web/双OTA制品、Mini激活和真实11型号RPC已验。读盘恢复与证据归唯一回执；完整正式App、真实首消息及用户手机未验，整体partial。

- 2026-11-27 Codex失效会话型号恢复：341项与类型检查、双OTA固定清单及主包哈希已验，正式Web原会话实回完成；手机加载未验，无原生/runtime改动。见[模型连接目录](operations/model-connection-catalog.md)。



- 2026-11-27 任务运行审计 PR938 的 Android preview/runtime 24 与 production/runtime 25 固定清单及实际主包哈希已核验，生产源码与 `latest` 元数据一致。手机和 APK 验收未进行。 [共享逻辑 OTA 发布核验](operations/publish-ota.md)

- [用量活动日历与触控明细](operations/usage-activity-heatmap.md)：Native v2覆盖明细、独立日期控制与减少动态回归通过；双频道OTA固定制品已核对，无新native依赖或APK构建，手机加载/原生交互未验，状态partial。

2026-11-25 跨执行器委派与元数据兼容补修：本次是共享 JS/schema，无原生依赖、权限或 runtime 变化；固定 preview/production 制品已核，后继 latest 独立记录，手机未连接、实际加载与原生交互未验。范围见[共享逻辑 OTA](operations/publish-ota.md)，唯一私有发行记录由安装根 `projects.local.md` 导航，不以桌面真实回合代替手机证据。

- [聊天视频保存与原生播放器尺寸](operations/mobile-video-save.md)：首轮用户反馈保存转圈；跟进版API36鉴权原字节、超时/320dp取消及双OTA制品通过，原视频根因和用户手机/旧Android分享/iOS待验，整体partial。

2026-11-24：定时会话追问的共享消息逻辑修复权限继承，当前执行端模式先于新建会话默认。56项定向回归、完整类型检查及开发 Web 的实际消息/根回合核对通过，无原生依赖或 runtime 变化。后续既有CI已发布preview与production，固定清单、精确来源和实际主包哈希已验；Android真机加载未验，无需新APK。开发验收报告为 Happy 仓库 `docs/validation/scheduled-douyin-browser-task.md`，发行事实唯一归Release OPS本机独立定时任务记录，不复制其他 OPS 的浏览器方法。

- [MCP 沙箱生成产物与锁定依赖](operations/mcp-sandbox-bundle-sync.md)：原生适配和服务端自动测试通过，设备验收待完成。

- [Bots 标题栏安全区](operations/bots-safe-area.md)：代码及组件测试已验，真机视觉待验。

- [共享逻辑生产 OTA发布与核验](operations/publish-ota.md)：发布与制品已验，旧契约迁移问题已修复，手机加载未验。

- [手机启动后会话暂时无法点击](operations/session-list-interaction-freeze.md)：API36正式真实账号已复现冷启切换约39.5秒，稳定后约1.4秒；正式包CPU已定位删除重放/整缓存读写冻结；修复已独立复审并正常合并上线，6531项/类型及正式API36 production更新冷启6次切换、loading重连返回与原速录像交付通过；原手机未验，partial/null。

- [新建会话连接隔离与Claude动态目录](operations/model-connection-catalog.md)：共享目录、有效连接及选择保护回归通过；正式Web/preview及production制品与本机加密目录已验，手机和真实推理另验。

- [项目会话操作与归档过滤](operations/project-conversation-actions.md)：真实Web六Case及录像回放、production OTA制品和本机执行端更新已验，手机交互待验。

## 移动任务文件 Undefined（2026-11-19已定位）
[原生AbortSignal兼容](operations/native-abortsignal-file-read.md)：真实RN控制器回归已复现并修复，47项回归/类型检查、preview与production制品核验通过；用户明确确认文件已能打开；具体Update ID未读取。

- [移动任务会话滚动与辅助视图](operations/mobile-task-conversation-layout.md)：原生模拟器真实组件的键盘、滚动、文件/详情返回和草稿连续性通过；真实Web只读另验，用户手机与iOS待验。

- [跨 Agent 新建接续会话](operations/cross-agent-continuation.md)：含共同会话原生准备门槛与2026-12-04明确启动状态；后者共享JS回归、类型、独审与双OTA制品通过，无native/runtime改动，实体手机加载与交互未验。

2026-11-20：项目 GitHub 入口涉及共享 JS/schema，未改变原生依赖、权限和 runtime；App 类型检查及 57 项定向检查通过，未进行原生交互验收或发布。唯一任务记录见 `goal-first-ops/projects/happy/features/project-goal-first-web/tasks/04-项目 GitHub 仓库入口/index.md`，源码及验证边界见 Paws PR #833。无新增跨项目 Android 通用经验。

- 2026-11-20 PC Web分栏改动由既有CI保守发布production/runtime25 OTA，manifest来源和主包哈希已验；不代表新增原生手势或手机加载通过。唯一实例由Release OPS的PR831记录维护。

2026-11-20 新会话推理强度加载恢复：共享JS改动保留暂缺Codex目录时的draft，91项回归、完整typecheck及7项runtime契约通过；preview/runtime24与production/runtime25制品的源码/manifest/实际主包hash已核验，无原生变更、不重建APK，手机加载未验。唯一执行证据归Release OPS本机新会话推理强度PR834记录；无新增跨项目Android通用方法。

2026-11-20 Web浮层关闭修复：共享组件中的Web监听和指针透传均限定Web，未修改原生依赖/runtime/APK身份；124项定向测试与完整类型检查通过。PR触发的preview OTA仍由既有CI保守判定，无本机重复发布，未做手机验收；唯一执行状态归Release OPS本机PR839记录。无新增跨项目Android通用方法。

2026-11-20 PR838：共享输入预测增加硬件右方向键接受；19项/typecheck、preview及production OTA清单/主包hash已验，无原生契约变化，手机加载未验。唯一证据：`release-ops/local/projects/paws-prediction-arrow-right-20261120.md`。没有新增跨项目Android通用知识。

2026-11-20 PR846：会话删除轻量浮层仅接入Web；共享文件使既有CI保守执行production/runtime25 OTA。46项回归/7契约/类型检查及独立review通过，清单来源与实际主包hash通过；无原生配置或APK变更，手机加载未验。唯一发布记录：`release-ops/local/projects/paws-session-delete-confirmation-20261120.md`，无新增Android通用经验。


2026-11-20 AgentParty退役：移除共享JS路由、侧栏与登录回跳，不改变App原生依赖/runtime。保留workspace的依赖记录不变时裁剪退役workspace孤立锁记录，不应误要求重建APK；实际判定与恶意/误删依赖保护由工程分类脚本及13项回归覆盖。45项UI/runtime契约及完整typecheck通过；PR848已合并，定向preview和正式production OTA的来源、manifest及实际主包哈希已验，正式Web也通过；用户真机未验。唯一运行证据归Happy OPS的agent-party-retirement-20261120记录，不复制凭据或历史数据。

2026-11-20 新建会话讨论入口PR853：共享JS、无native/runtime变化；96定向/runtime、2workflow/typecheck和独立评审通过，已正常合并4b6f01d；preview/runtime24与production/runtime25制品/hash/来源及正式Web版本/资源通过，未作原生或用户手机验收。唯一证据归Release OPS `local/projects/paws-new-session-discussion-20261120.md`。无新增跨项目Android方法。

2026-11-20 网页总管：共享逻辑由既有 CI 发布 preview/runtime24 与 production/runtime25，固定清单和主包哈希已验；后续 Web/CLI 补修跳过 OTA，无原生变更，手机未验。唯一验收记录归 Happy OPS 的 paws-session-steward-cloud-e2e-20261120，相关发布边界见 publish-ota 操作。

2026-11-20 Claude结构化摘要展示：共享RN组件按完整 analysis+summary 外层结构默认折叠，保留原文复制与只读策略；96项定向测试（含模拟Android分支）和完整typecheck通过，不代表原生或手机视觉验收。无native/runtime/依赖变化；未发布OTA或APK。唯一实现与验收边界见 Happy sibling worktree `happy--claude-structured-summary/docs/validation/claude-structured-summary.md`。无新增跨项目Android通用方法。

2026-11-20 结构化摘要后续改为独立查看按钮＋DesktopDialogFrame阅读弹窗；96项定向测试、typecheck与Web真实弹窗退出/滚动验证通过，模拟Android组件入口通过，不代表原生模态/安全区或手机验收。源码和边界仍唯一归happy--claude-structured-summary/docs/validation/claude-structured-summary.md；未发布。

2026-11-20 Antigravity PR860/861：共享JS新增agent身份/入口/图标，无原生依赖或runtime变化；App5038项/类型及7项契约通过，preview/runtime24与production/runtime25清单、来源及主包hash已验。实际Web两轮与Flash切换通过，手机加载未验。唯一证据：release-ops/local/projects/paws-antigravity-agent-20261120.md；无新增跨项目Android通用方法。

2026-11-20 独立Gemini CLI支持入口PR864：共享JS无native/runtime变化，契约、App全量与整合回归及类型检查通过；preview/runtime24与production/runtime25制品来源/manifest/实际主包hash已验，手机加载未验。唯一证据：release-ops/local/projects/paws-remove-gemini-support-20261120.md；无新增跨项目Android方法。

2026-11-20 Claude结构化摘要PR863已正常合并并经既有CI发布preview/runtime24、production/runtime25；固定manifest/meta/来源与实际主包SHA256通过，后继main的production/latest同样包含本次改动且主包hash通过。无需新APK，手机加载未验；全平台复制原文与摘要禁写由组件测试覆盖。唯一发布证据见release-ops/local/projects/paws-claude-structured-summary-20261120.md。


2026-11-20 Antigravity独立推理强度：共享JS/metadata及配套CLI改动，无原生依赖或runtime变化；App5090项、CLI1928项及7项runtime契约通过。配置等待跨选择器/发送边界共享，导航后的ACK仍保存到原有效会话；真机/浏览器与OTA实际发布单独验收。唯一过程与交付记录：Release OPS local/projects/paws-agy-effort-20261120.md；无新增Android通用经验。


PR865发布补验：已正常合并，preview/runtime24与production/runtime25的不可变清单、来源及实际主包哈希通过；本机配套CLI已激活并验真实加密强度RPC，用户手机加载未验。唯一证据仍归Release OPS本机paws-agy-effort-20261120记录。

2026-11-22 Web IndexedDB 迁移：Web 持久层分平台替换，原生仍 MMKV，但消息/分享队列和继续会话的完成契约有共享 JS 改动。项目锁定 TS5.9.3 类型检查与 Web 构建通过；全量测试5105通过、5项已在原main复现的既有失败；真实Chromium只验证隔离满额迁移、9MiB恢复和完整未登录启动。未做Android运行、OTA或APK发布，不刷新原生业务验证日期。唯一实现及边界归 Happy sibling worktree 的 docs/validation/web-indexeddb-migration.md；没有新增跨项目原生方法。

2026-11-22 Sol Max/Fast：共享消息元数据在目录加载中保留明确Fast选择，目录到达后仍按priority能力拦截；App5093项/类型/runtime7通过，preview/runtime24与production/runtime25清单、来源和主包SHA256已验。无原生或runtime变化，不重建APK；正式Web/Mac mini原生max+priority及回复completed通过，手机加载未验。唯一证据：`release-ops/local/projects/paws-sol-max-fast-init-20261122.md`。已有异步目录经验适用，无新增Android通用分类。

2026-11-22 PR869：Codex默认/草稿意图与Ultra共享JS的preview及production OTA制品已核验，手机加载未验；Web依赖502未上线。详情沿[共享逻辑生产OTA](operations/publish-ota.md)，唯一回执归Release OPS对应本机记录。

2026-11-22 白字水滴角标PR868：preview/production OTA固定清单、来源及主包hash通过；无native/runtime变化，无需APK，手机加载未验。Web经PR872门禁解耦由承载后继453实际上线并完成HTTP/分包核验。唯一发布记录：Release OPS local/projects/paws-global-session-badges-20261122.md；无新增Android通用经验。

2026-11-23 Magpie 统一选择：共享 JS 按既有渠道发布并核对制品，精确来源与装载边界见发布 operation。

2026-11-24 桌面锚点PR889：共享接入经正常CI保守发布，preview/production制品来源和主包hash通过；原生沿用原目录、无新APK，手机未验。发布回执唯一归Release OPS对应PR889记录。无新增跨项目Android通用方法。

2026-11-24 模型归属修复的双频道OTA制品已核验，无native/runtime变化；手机加载未验。范围见[共享逻辑生产OTA](operations/publish-ota.md)。

2026-11-25：共享子代理分组的双频道OTA制品已核验，无native/runtime变化；模拟窄屏与真机加载分开，后者未验。具体边界见[共享OTA操作](operations/publish-ota.md)，发行回执唯一归Release OPS本次子代理分组记录。

2026-11-25 思维模式首版：界面及存储使用 Web 平台实现，Native 沿空组件和原样发送；共享接入与翻译由既有 CI 保守发布 preview/runtime24 和 production/runtime25。机器可读契约、固定清单/meta、精确源码及实际主包hash通过，无原生依赖或runtime变化，不重建APK；手机加载未验。正式Web真实模型通过不替代原生端证据。唯一发行事实归 Release OPS 本机思维模式首版记录，无新增跨项目Android通用方法。


2026-11-25 PR902批注消息展示：正常合并、正式Web新旧批注/真实发送/展开/键盘/刷新与精确测试清理通过；双频道OTA固定清单、来源及主包hash通过，手机加载未验。唯一发行记录：`release-ops/local/projects/paws-annotation-message-display-20261125.md`。

2026-11-25 会话图片预览PR909的共享媒体保护及双OTA制品核验见[发布操作](operations/publish-ota.md)；用户手机加载未验，桌面正式验收与制品分别记录。

2026-11-25 同聊天切Agent共享JS：双频道制品已核验，无native/runtime变化，手机未验；[发布范围](operations/publish-ota.md)与本机唯一交付记录分别保留，不据桌面模型通过宣称原生Agent切换入口已验。

2026-11-26 PC视频展示条件仅作用于Web，原生保存功能保留；共享接入的双频道OTA制品核验及手机未验范围见[发布操作](operations/publish-ota.md)，无需重建APK。

2026-11-26 稳定子Agent角色设置：共享组件/API与隔离完整Web验收见[角色设置操作](operations/delegation-role-settings.md)。后续明确授权发布后，正式Web/CLI与双OTA固定制品已核验；原生手机加载/交互未验，status仍为partial。

2026-11-26 原会话V3与辅助查看：按稿两步/返回/普通AI会话后，保存卡新增右侧角色详情及设置浮层，正式Web原对话/草稿/阅读位置与已删快照通过；双OTA仅制品已验，原生手机仍未验。沿[角色设置操作](operations/delegation-role-settings.md)保持partial/null，唯一发行事实从安装根项目导航读取。

- [当前发布包登录与冷启动](operations/login-startup-review.md)：2026-11-29 API36正式真实账号密钥恢复、原会话读取、正常冷启和离线缓存通过；重连错误条残留，手动重试可恢复；实体手机及全量历史/大缓存压力未验。

- [待审批会话先进入聊天](operations/session-permission-entry.md)：2026-11-28已复现错误详情跳转并修复；独立API36真实组件的入口/正文审批共存/详情返回草稿通过，28项与类型检查及独立评审通过；PR/发布沿唯一回执，实体手机与完整登录App未验，partial。

2026-11-29 同会话切换补修：本任务后续共享修复的双频道固定 OTA 制品、真实来源和主包SHA/MD5/ID已核验，次级资源只列出未逐项下载；手机未加载。执行端恢复、已完成Codex回程和后续业务用例沿私有原任务导航分别读取，不据发行制品声明全部往返、权限或原生交互完成。沿[共享逻辑 OTA 发布](operations/publish-ota.md)保持其制品核验范围。

2026-11-29 共同会话暂存消息：共享JS根页面committed-chain范围投影、旧source发送禁用及未知回执取回确认/取消通过54项组件/纯逻辑回归与类型检查；无原生或发布验收，partial/null。方法和唯一工程证据见[跨Agent接续](operations/cross-agent-continuation.md)。

- 2026-11-29 同会话竞态草稿补修：App6629项/类型/React卸载与真实Blob回归及双频道固定OTA制品已验；新增手动副本不执行，原件保留至新提交持久化。后续正式Web实际往返/双页竞态/真实Blob跨刷新取回与明确新提交通过；本人手机不可达，原生加载与交互未验，保持partial/null，见[跨Agent接续](operations/cross-agent-continuation.md)。

- 2026-11-30 Native 同会话补验：发现并修复 Native 空入口、附件原件暂存和面板 Back；6658 项/类型/独审与固定 preview 的独占 API36 实际往返、断网、98B 缓存移除重建、取消/取回/明确新提交及冷启通过。后续正式 App 正常更新、实际往返/冷启也通过，精确回执沿原任务；实体手机和全部未知 ACK 矩阵未验，仍 [partial](operations/cross-agent-continuation.md)。

2026-11-30 分享草稿415：共享JS明确发送JSON头与空对象，无native/runtime变更；RN Android源码及本机URLSession不支持“原生默认form”假设，chunked无MIME由真实代理复现。6659项/类型/7契约与独审通过，双OTA和Web发行/设备边界唯一归Release OPS local/projects/paws-share-draft-415-20261130.md；手机加载与原设备未验，不刷新原生成功日期。

2026-12-03 上下文交接条及2026-12-09无端点提示补修：共享展示、端点目录隔离及阅读宽度约束的证据，见[跨Agent接续](operations/cross-agent-continuation.md#交接条展示与端点身份2026-12-03)和[无端点提示](operations/cross-agent-continuation.md#无端点的新会话提示2026-12-09)。Android原生与用户手机仍未验。

- [Web历史性能优化中的共享AES适配](operations/publish-ota.md)：保留原生bridge入参与线格式，真实WebCrypto与原生适配回归通过；共享JS按既有CI发布，源码与制品不等同手机已加载。唯一任务由Release OPS的Paws长会话翻阅记录导航。

- [大工具完整原文与共享历史重放](operations/lazy-tool-originals.md)：2026-12-04共享JS/加密/权限回归通过，原生与用户手机未验，partial。

- [Gemini / Antigravity 独立会话分叉](operations/session-fork.md)：共享 JS 冻结完整历史、精确消息边界与父会话隔离；自动化已验，手机/真实模型分叉未验，partial/null。

- [回复旁的一键跨 Agent 接力](operations/reply-agent-relay.md)：2026-12-04共享 JS/502回归、类型、双端打包、独立review及真实Web Codex/AGY往返/草稿/刷新/390px通过，测试数据已清理；preview制品已核验，原生手机未验，partial/null。

- 2026-12-06 Antigravity目录缓存与默认强度（2026-12-07接续）：实施、native CLI计时及preview证据保留；production固定制品与正式桌面Web的回显、目录切换和真实QA完成已验，手机加载／原生交互及本机后台harness缺口仍分列，保持partial/null；见[模型连接目录](operations/model-connection-catalog.md)。

- 2026-12-08 Antigravity 运行中切换 configOptions 弹窗：共享错误处理修复、81 项回归与类型检查通过，真实原生空闲配置 RPC／元数据确认通过；实体手机装载及弹窗未验，保持 partial/null；见[模型连接目录](operations/model-connection-catalog.md)。

- 2026-12-15 [冷启动侧栏卡顿、断网重试和新建接续按钮](operations/session-list-interaction-freeze.md#2026-12-15-冷启动断网重试及接续提示复查)，正式 API 36 有长等待和重试残留，重连白屏一次，未定位组件或修复，原手机未测，partial。

- 2026-12-16 [首开对照与重连白屏](operations/session-list-interaction-freeze.md#2026-12-16-首开对照与重连白屏)，定位到虚拟列表更新超限及界面销毁，诱发实例和修复未验证，partial。

- 2026-12-16 [接续入口显示条件复核](operations/session-list-interaction-freeze.md#2026-12-16-接续入口显示条件复核)，沿用模拟器观察，区分空白新建、接续和重试，未改客户端，partial。

- 2026-12-16 [保留双列侧栏的性能对照](operations/session-list-interaction-freeze.md#2026-12-16-保留双列侧栏的性能对照)，首开与局部计算分开计时，离线冷启的重试仍在，真机待验，partial。

- 2026-12-16 [大总管切走后判断和换执行器的历史](operations/model-connection-catalog.md)，共享回归和后继正式 OTA 已验，手机未验，partial/null。

- 2026-12-16 [双列侧栏连续计时与重连恢复](operations/session-list-interaction-freeze.md#2026-12-16-双列侧栏连续计时与重连恢复)，菜单至正文 3.478 秒，4 轮恢复成功，未到 100 倍，真机待验。

- 2026-12-16 [双列抽屉计时与空帧复核](operations/session-list-interaction-freeze.md#2026-12-16-双列抽屉计时与空帧复核)，API 36 复测，保留原有收起速度。整体 100 倍及真机未验，partial。

- [拆分提前点选和抽屉收尾](operations/session-list-interaction-freeze.md#2026-12-16-拆分提前点选和抽屉收尾)，Android API 36，整体百倍及真机仍未验收。

- [正式版本装载与重连](operations/session-list-interaction-freeze.md#2026-12-16-正式版本装载与恢复)，API 36 模拟器通过，原手机未验，partial/null。

- 2026-12-16 [大总管慢响应的回执和建议](operations/model-connection-catalog.md)，共享逻辑、生产 OTA 制品和 Web 已验，手机实测未完成。

- 2026-12-19 [Android 外观下拉框打开异常](operations/settings-select-android.md)，API 36 开发壳复现，已发布，正式包模拟器切换与冷启通过，实体手机未验，partial/null。

- 2026-12-19 [Android 兼容性排查](operations/android-compatibility-audit.md)，三条请求、两处标签列表及外观修复已复核，398 项及 API 36 隔离验证通过，生产 OTA 已核验，实体手机和正式远程推送未验，partial/null。

- 2026-12-19 [账号原始密钥与分组码](operations/android-compatibility-audit.md#账号原始密钥与分组码)，手动恢复和添加账号、截断歧义、旧码兼容及 API 36 合成身份验收。[生产分组码登录复验](operations/android-compatibility-audit.md#正式应用复验)通过，实体手机未验，partial/null。
