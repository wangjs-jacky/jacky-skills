---
project: happy-paws
operation: publish-ota
status: verified
last_verified: 2026-12-24
---

# 发布并核对共享逻辑的生产 OTA

适用范围是发布和制品核验，不包含手机实际加载或原生交互。

2026-12-24 侧栏 Bots 折叠涉及共享 JS，已核验主线生产 CI、固定清单、latest 和主包 HEAD，手机未验。 在共享分组偏好新增键时，分别覆盖保存读回、关闭列表再恢复、头像跳转不切换隐藏的线程开关。组件测试不证明原生触控或冷启动。

2026-12-16 选项回复修复。主包上传后公网 HEAD 返回 200 仍可能因压缩响应缺少大小、ETag 而停止发布。用同一 URL 比较默认和 identity 两种响应头，核对对象存储原始长度与 ETag。发布与复核均明确请求原始编码，保留失败时不推进 latest 的保护。受控对照、脚本回归、生产 CI、固定清单和同一时点 latest 以及零正文 HEAD 通过。未下载完整包，原生与运行版本未改，不需要重建 APK。未连实体手机，不据产物通过宣称手机运行通过。具体回执沿安装根 projects.local.md 的问题卡记录。

2026-12-15 共享提醒样式修复复验。两频道固定清单、来源、meta 及主包哈希通过，生产 latest 与提交评论一致。未验实体手机，未改变原生配置或重建 APK。

2026-12-14 桌面会话框调宽与关闭窗格涉及共享文件，CI 按原契约执行。预览以 PR 来源及测试合并为准，生产核对 squash 提交及 latest。两个频道的固定清单、meta 与下载主包哈希都已核对，未重建 APK，未验真机加载。具体发行回执见本机项目导航。

2026-12-13 长会话可见行保护仅在 Web 运行，但共享组件和同步文件仍按分类器触发 OTA。预览来源为 PR 测试合并，生产来源为主线 squash。已分别核对固定清单、meta、来源和下载主包哈希，另核对生产 latest。无原生改动，不重建 APK。无已连接设备，未验证手机运行。私有发行回执只从本机项目导航进入。

2026-12-03 Goal First 与影片关联：主体使用 Web 平台实现，首次提交和关联回调涉及共享源码，由既有分类器保守触发预览及生产 OTA。原生依赖、权限、runtime 与 APK 身份没有变化；不为 Web 焦点修复额外重建 APK。预览不可变清单、测试合并来源及实际主包哈希已核验；生产固定制品与并发后继 latest 分开核对，实际结果只从安装根 projects.local.md 所指原目标读取。Mac mini 正式 Web 验收不能代替手机加载与原生交互，用户手机未验。无新增跨项目 Android 通用方法。

2026-11-27 任务运行审计 PR938 的共享 JS/UI 通过现有 CI 发布两个 Android OTA。预览频道 runtime 24 的固定更新 `b9bbb707-7650-d1c9-1059-cbde6381dccc`（stamp `1795724067743`）对应 PR 提交 `7580de6b5270f8ae70ffa148b531c40c5494dfbe`。生产频道 runtime 25 的固定更新 `dd9dcd3f-6f7d-d397-27af-257734e36f59`（stamp `1795724742808`）对应合并提交 `5535081946c9fbb7404ae0740c018931d04c27da`。两个固定清单及实际 JS 主包 SHA-256 已核验，生产版本的精确源码与核验时的 `latest` 元数据一致。实机下载、重载及交互与 APK 均未验收。精确核验回执保存在原项目运行审计报告。 [PR938](https://github.com/wangjs-jacky/happy/pull/938) · [生产 OTA 工作流](https://github.com/wangjs-jacky/happy/actions/runs/45890473971)

2026-11-25 跨执行器委派与元数据兼容补修：共享 JS/schema 按既有 CI 完成固定 preview/production 清单、meta、来源与实际主包核验，无原生依赖、权限或 runtime 变化；本次不因这些 JS 改动新增 APK 构建要求。目标固定制品与后继 latest 分开陈述，未验后继主包不作成功声明。当前没有连接手机，下载、重载、实际运行及原生交互均未验；桌面双向委派和旧投影恢复不替代这条链路。精确发行事实只引用安装根 `projects.local.md` 的跨执行器委派唯一记录，不复制发布报告，也不刷新通用 OTA 原生闭环的验证日期。

从工程机器可读配置读取包名、频道和runtime，先运行runtime契约。共享逻辑通过main CI发布production；PR preview自2026-12-16（PR #1108）起改为按需触发（`ota-preview` 一次性标签或 `workflow_dispatch` 传 `pr_number`），默认 `--skip-latest` 使用不可变历史版本，且同 `head SHA` 自动幂等复用。常规发布与制品核验统一执行 `pnpm ota:verify`（核对权威 CI、轻量 `meta`/manifest 与主包公网 0 字节正文 `HEAD` 的大小/ETag/CRC64），避免常规整包下载 JS 主包（仅故障排查显式加 `--full-download`）；仍需区分固定版本与生产 `latest`。Web、执行机与手机分别验收，不能以一个发布结果覆盖其他端。

2026-11-15遇到旧契约仍要求工作流内嵌原生路径列表，统一分类脚本抽出后导致CI与preview失败。修复测试为验证两个workflow使用共享分类器，逐个调用分类器确认原生配置仍被拒绝OTA；不能为解阻删掉原生隔离门禁。runtime契约、分类/工作流回归和最终CI通过，production清单及主包与main一致。

源码修复、模型原线程恢复、生产Web/OTA和执行机回执唯一归Happy OPS的离线会话恢复记录；本机导航见安装根projects.local.md。真机下载、重载和实际运行版本未验，不把公开HTTP与构建成功写成设备已更新。

2026-11-16模型目录刷新PR808：共享UI的preview及production发布、机器可读runtime契约、清单/meta/来源提交及实际主JS SHA-256已核验；没有原生改动，不重建APK。手机实际加载未验。唯一执行事实继续归Happy OPS的paws-magpie-model-picker-diagnosis记录，不复制发布回执。


2026-11-16文件链接修复：production不可变清单/meta/精确源码和主包哈希通过，后继latest的源码包含关系及自身主包分别核验，未覆盖新指针。Web实际点击正文另行通过，手机加载未验；精确运行事实仍唯一归Happy OPS的Design OPS文件链接诊断与交付记录，不复制回执。

2026-11-16 Bots共享宿主逻辑随main正常发布production，runtime契约、清单/meta/合并来源及主包SHA256已验；手机实际加载未验，无原生改动。真实发布与伴随服务缺口唯一归Release OPS的Bots连续性记录，不复制参数。

2026-11-16文件链接强调格式补修：共享解析器通过正常main CI发布production，runtime契约、不可变清单/meta/latest与源码及主包hash对应。无原生变更，不重建APK；手机加载未验。精确证据仍归上述Happy OPS同一文件链接诊断记录。

2026-11-17新建会话模型连接目录修复按正常main CI发布production，runtime契约、latest/不可变manifest/meta/来源提交及实际主包SHA-256已核验；无原生变化，无需重建APK，手机加载未验。唯一证据归Happy OPS的新建会话连接目录记录。


2026-11-17模型选择稳定性修复：共享JS改动通过正常main CI发布production；runtime契约、latest/不可变manifest/meta/实际主包哈希已验。正式Web的模型切换与真实回复另验，手机加载未验；无原生变化，不重建APK。唯一回执由Release OPS本机索引的模型选择稳定性条目维护。

2026-11-18桌面任务卡片修复随共享源码由正常CI发布production；runtime契约与清单/源码/实际主包hash已验，无原生变化。手机加载未验，桌面行为不据Android产物宣称原生新增功能。唯一事实归Release OPS本机索引PR815记录。

2026-11-19文件工作区存储异常修复：共享JS通过正常main CI发布production，无native/runtime变化；runtime契约、preview与production不可变清单/来源/实际主包hash已核验，手机加载未验。唯一回执由Release OPS本机索引的PR817记录维护。

2026-11-19讨论模式PR818：production首次工具下载受阻且未发布，同CI第二次尝试成功；runtime契约、不可变清单/meta/合并源码及实际主包hash均通过，无原生变化。手机加载未验；唯一回执归Release OPS本机索引的PR818记录。


2026-11-19输入框讨论图标更新：共享JS的preview与production均经正常CI发布；机器可读runtime契约、不可变清单/meta/来源提交/实际主包哈希及生产latest一致性已核验。无native变化，不重建APK；Yoga布局与Web SSR语义为独立辅助证据，不代表真机交互或手机已加载。精确回执唯一归Release OPS本机索引的本次讨论图标发布记录。

2026-11-19输入框单行补修：共享JS正常CI发布preview与production，runtime契约、不可变清单/meta/来源/实际主包hash及production latest一致性通过；原生模拟器实际布局与关键按钮点击另验，不等同于用户手机加载。无native变化，不重建APK；唯一回执归Release OPS本机索引的输入框单行PR记录。

2026-11-19输入框紧凑图标/移除Git：正常CI发布preview与production，源码runtime契约、不可变manifest/meta/来源/实际主包hash及production latest一致性通过。原生模拟器尺寸/间距/边缘点击另验，不代表用户手机已加载；无native变化，不重建APK。唯一回执归Release OPS本机索引的紧凑输入框PR记录。

2026-11-19移动任务会话布局：正常PR/main CI发布preview与production，无native/runtime变化。契约、不可变manifest/meta/来源、实际主包hash及production latest一致性通过；原生模拟器真实组件键盘/滚动/硬件返回/草稿连续性另验，不代表用户手机加载。用户确认原文件读取已修复，新布局手机复测未验；唯一回执归Release OPS本机移动任务布局记录。


2026-11-19全局会话监控：Web平台实现和原生空实现保持移动导航，共享store修正transport断连的缓存presence；正常PR/main CI发布preview和production，源码runtime契约、不可变manifest/meta/来源与实际主包SHA256通过。4914完整App回归与真实隔离Web联动另验，不等同于用户手机加载。无native/runtime变化，不重建APK；精确制品和未验边界唯一归Release OPS本机全局会话监控PR记录。


2026-11-19全局对话卡片：共享空白会话文案与桌面入口经现有PR/main CI发布preview/production；runtime契约、不可变manifest/meta、来源、production latest和实际主包SHA256通过。没有原生变更，不重建APK；手机加载未验。源码与真实回执唯一归Release OPS本机全局对话卡片PR记录。

2026-11-20：独立非 App workspace 删除若仅移除锁文件 importer、其余字节完全不变，不改变 App 原生依赖；发布判定按差异实证处理，仍保留真实原生或依赖变化门禁。生产 OTA 制品与后继源码包含关系已核验，手机加载未验；唯一实例由 projects.local.md 导航。

2026-11-20 项目GitHub入口PR833：共享schema/UI的production OTA已按机器可读契约由main CI发布，清单/meta/精确源码及实际主包SHA-256核验通过；未改原生runtime或重建APK，手机加载未验。唯一证据归Release OPS的paws-project-github-link-20261120记录。

2026-11-20 PR844：浏览器完成通知采用Web实现和原生空实现，共享设置入口由既有CI保守发布preview/runtime24与production/runtime25；清单/meta/来源/实际主包哈希均核验，无native变更、不重建APK，手机加载未验。唯一证据：`release-ops/local/projects/paws-browser-completion-notifications-20261120.md`。没有新增跨项目Android通用方法。

2026-11-20 PR849：浏览器完成通知默认值与Web权限说明改动保守触发既有preview/runtime24和production/runtime25发布；清单/meta/源码/实际主包hash核验通过，无原生通知行为/runtime依赖变化，不重建APK，手机加载未验。唯一证据：`release-ops/local/projects/paws-notification-default-on-20261120.md`；无新增跨项目Android通用方法。

2026-11-20全局会话浮窗：共享宿主引用经正常main CI伴随production OTA；清单/runtime/合并源码与主包hash已验，Web-only交互不声称原生新增浮窗，不重建APK，手机加载未验。唯一回执归Release OPS本机PR842记录。


2026-11-20 PR851：任务稳定ID及会话归属共享JS由既有CI发布preview/runtime24与production/runtime25；精确来源、不可变manifest/meta和主包SHA核验通过。无原生依赖、权限或runtime改动，不重建APK，手机实际加载未验。唯一证据归Happy OPS local/records/stable-goal-task-links-release-20261120.md；本轮无新增跨项目Android通用经验。

2026-11-20 网页总管共享逻辑由既有CI发布preview/runtime24及production/runtime25，固定清单与实际主包hash已核验；后续Web/CLI补修跳过OTA，无原生runtime/APK变更，手机加载未验。唯一证据归Happy OPS local/records/paws-session-steward-cloud-e2e-20261120.md，无新增跨项目Android通用经验。

2026-11-20 原源码链接预览配套修复：共享helper经既有CI保守发布preview及production，runtime契约、精确来源、不可变manifest/meta与实际主包hash通过；未改原生依赖/权限/runtime，不重建APK，手机加载未验。唯一回执归Release OPS本机原源码链接跨目录修复记录；无新增跨项目原生经验。

2026-11-22 Codex默认模型/强度与Ultra修复：共享JS回归和runtime契约通过，preview及production不可变清单、来源与实际主包hash已核验；无原生依赖/runtime变化，无需重建APK，手机加载未验。正式Web受独立Bots/Docker依赖502阻塞，不能将OTA成功称为全端上线；唯一执行回执归Release OPS 的 paws-codex-default-follow-20261122 本机记录。

2026-11-22 IndexedDB迁移：Web平台持久层仍以原生MMKV适配，消息与分享队列包含共享JS完成契约，无native/runtime变化；合并后既有CI发布preview/runtime24和production/runtime25，固定manifest/meta/来源及实际主包SHA256核验通过，production latest一致。没有新APK或手机加载声明；极短debounce切回的浏览器末步未完成不以OTA成功替代。唯一回执归Release OPS本机paws-indexeddb-migration-20261122记录。无新增跨项目Android方法。

2026-11-22 PR874存储恢复交互下线：共享根布局移除原生空组件，未修改native/runtime/APK身份；runtime契约、preview/runtime24与production/runtime25固定manifest/meta/来源和实际主包hash通过，生产latest在核验时与固定manifest字节一致。没有Android新交互或用户手机加载通过的声明，无需重建APK。唯一回执归Release OPS的paws-storage-recovery-ui-removal-20261122记录；无新增跨项目Android通用方法。

2026-11-22 项目历史HTTP替代方案：共享reader的PR自动preview制品来源、固定manifest/meta与主包SHA256已核验；该替代PR后被新的Web专用索引方案取代并关闭，未合并、未发布production，不能作为当前修复推荐。现行索引主线按web-only跳过OTA，无需新APK；手机加载未验。唯一事实与历史制品回执归Release OPS的paws-project-conversation-history-on-demand-20261122本机记录，没有新增跨项目Android通用方法。

2026-11-23 模型选择 PR883：Android runtime 契约及 preview/runtime24、production/runtime25 的来源、固定清单/meta、实际 JS 哈希通过，production latest 对应。未修改原生运行时，无手机加载证据。唯一回执归 Release OPS 的 Magpie 统一选择记录。

2026-11-23 模型浮层交互 PR884：按已有 CI 完成 Android 定向预览与生产 OTA，runtime 契约、精确来源、固定 manifest/meta、下载主包 SHA 与生产 latest 通过。手机实际装载未验。精确发行事实归 Release OPS 的模型两层浮层发布记录。

2026-11-23 Claude技能说明读取展示：仅共享客户端解释历史工具记录，未改native/权限/runtime；现有CI的preview和production固定清单、来源与实际主包hash已核验，无需新APK。手机加载未验，没有新增跨项目Android方法；唯一执行回执从既有工程Release OPS的本轮Skill文档展示记录定位。

2026-11-23 agy Skills与授权：共享JS的preview/runtime24和production/runtime25均由既有CI发布，固定清单/meta/来源及实际主包哈希已验；无native/runtime变化，不重建APK。后续仅CLI的元数据恢复补修未触发新OTA。真实桌面工具回合不替代手机加载；手机未验。唯一实例由Happy OPS本机execution/update-cli操作证据指向同一Release OPS交付记录；不在共享知识重复本机参数。无新增跨项目Android通用经验。

2026-11-24：桌面锚点接入共享组件按保守分类由既有CI发布preview与production；来源、不可变清单及实际主包哈希均核验，无native/runtime变化，不重建APK。手机加载未验；不把桌面新样式描述为手机新交互。唯一回执由Release OPS本机索引的PR889记录维护。

2026-11-24 独立定时任务：共享JS经既有PR/main CI发布两个频道，机器可读runtime契约、固定清单/meta/精确来源及实际主包SHA256通过，production latest对应本次固定清单。无native/runtime变化，无需新APK；没有可达手机，真机加载未验。后续仅CLI的机器能力补修不改变App制品。唯一发行事实由Release OPS本机独立定时任务记录维护，无新增跨项目Android方法。

2026-11-24定时选择反馈补修：共享组件未改原生依赖或runtime，既有CI发布preview与production。runtime契约、固定manifest/meta/精确来源及下载主包hash通过，production latest对应本次固定版本。Web的hover/键盘与真实DOM证据不代表Android真机已验；手机实际加载未验，无需新APK。唯一回执由Release OPS本机定时选择反馈记录维护，无新增跨项目Android方法。

2026-11-24 工具详情共享导航：既有CI保守发布preview与production，机器可读runtime契约、固定manifest/源码及实际主包SHA256通过。无native/runtime变更，不重建APK；手机不可达、加载未验。桌面真实弹窗不代替手机证据；唯一实例归Release OPS本机工具详情记录，无新增跨项目Android通用方法。

2026-11-24 模型归属与跨Agent交接：共享JS由既有PR/main CI发布两频道，机器可读runtime契约、固定manifest/meta/精确来源和实际主包hash均通过。无native/runtime变化，不重建APK；桌面真实模型续聊不替代手机加载，用户手机未验。唯一回执由本机项目导航指向Release OPS记录，无新增跨项目Android方法。

2026-11-25：子代理分组属于共享JS/UI，未修改原生依赖、包名、权限或runtime；两个频道均由既有CI发布，固定清单/meta/源码与实际主包hash通过，无需新APK。浏览器窄屏不替代Android真机；当前无ADB设备，手机加载未验。唯一发行事实由Release OPS本机索引的本次子代理分组记录维护，无新增跨项目Android通用方法。

2026-11-25 思维模式首版：界面及存储使用 Web 平台实现，Native 沿空组件和原样发送；共享接入与翻译由既有 CI 保守发布 preview/runtime24 和 production/runtime25。机器可读契约、固定清单/meta、精确源码及实际主包hash通过，无原生依赖或runtime变化，不重建APK；手机加载未验。正式Web真实模型通过不替代原生端证据。唯一发行事实归 Release OPS 本机思维模式首版记录，无新增跨项目Android通用方法。

2026-11-25 PR905目录读取：共享工作区类型变更由既有CI保守发布preview/runtime24及production/runtime25；固定manifest/meta/精确源码/实际主包hash通过，production latest一致。无原生或runtime变化，不重建APK；本机Web目录与文本读取通过不代替手机加载。唯一发行回执归Release OPS本机目录引用读取记录，源码证据为Happy docs/validation/directory-reference-read.md；没有新增跨项目原生方法。

2026-11-25 会话图片预览PR909：共享媒体只读及缓存草稿保护，151项回归/契约及类型检查通过；既有CI发布preview与production，两份固定清单/meta/精确来源和实际主包哈希已验，无原生或runtime变化，不重建APK。桌面原图解码/下载另有正式证据，手机加载未验；唯一发行事实归Release OPS本机图片预览修复记录，无新增跨项目Android通用经验。

2026-11-25 同聊天切Agent共享JS：既有PR/main CI双频道的契约、固定manifest/meta、精确源码与实际主包hash通过，生产latest与固定清单一致；无native/runtime变更，不新建APK。Web双向模型/恢复不替代手机装载或原生UI验收，手机未验。精确回执沿安装根projects.local.md的本次同聊天切换记录读取；没有新增跨项目原生验证结论。

2026-11-26：PC视频移除附加保存区域只对Web生效，原生保存流程保留。共享文件仍按现有CI保守发布；preview/production固定清单、meta、来源和实际主包hash已验，无native/runtime变化，无新APK、无手机加载声明。发行回执沿本机项目导航的Release OPS唯一记录；本轮无新增跨项目Android通用经验。

2026-11-26 HTML预览8项修复：共享资源helper按既有分类器发布两频道，机器可读runtime契约、固定清单/meta/来源与实际主包hash、production latest一致性通过；无native/runtime变化，无新APK，手机加载未验。唯一事实由Release OPS本机索引的HTML预览评审8项修复PR919记录维护；没有新增跨项目Android通用经验。

2026-11-26 模型浮层快捷轮换：共享JS由既有CI发布preview/production，两份固定manifest、meta、精确来源和实际主包hash均已核验，production latest与固定清单字节一致；无native/runtime变化，无新APK。组件覆盖Android分支不替代手机加载，手机未连接、未验；精确回执沿本机导航指向Release OPS唯一发行记录。

2026-11-26 委派卡片归入原执行过程：共享 JSX/时间定位与历史来源只读修复沿既有 CI 发布两个频道，机器可读 runtime 契约、固定清单/精确源码与实际主包哈希已核验；无原生依赖、权限或 runtime 改动，不重建 APK。浏览器原会话成功不替代实体手机的下载、重载与运行，手机仍未验；唯一发行记录由安装根项目导航定位。没有新的跨项目原生经验。

2026-11-29 同会话切换补修：共享 JS 的两个频道固定制品、准确来源及实际主包 SHA/MD5/Update ID 通过，生产 latest 当时与本次固定清单一致。未改原生依赖/runtime，无需新 APK；手机实际加载与原生交互未测，执行端或历史模型基线不替代设备验收。精确发行事实只从 projects.local.md 的原任务导航读取。

2026-12-02 Paws影片关联PR987：PC Web入口使用平台保护，共享宿主/协议由既有CI保守发布；runtime契约及preview/runtime24、production/runtime25的固定manifest、来源与实际主包哈希均核验。没有native/runtime变化，不新建APK；手机加载未验。Web另因既有主机SSH失响应而发布失败，不能由OTA成功推定PC入口可用。精确回执唯一归Release OPS本机PR987记录，源码与公开workflow见 [PR987](https://github.com/wangjs-jacky/happy/pull/987)。

2026-12-02 影片旧会话兼容补修：共享机器能力schema经既有CI保守发布两频道，固定manifest/meta、精确源码及完整主包SHA通过，无native/runtime变更，不新建APK；手机实际下载、重载和运行未验。正式Mac mini旧会话的关联/画面/播放/重入另有证据，不能代替手机。唯一回执继续归Release OPS本机PR987/988记录，无新增跨项目Android方法。

2026-12-02 Agent切换与空会话权限补修：共享JS经既有PR/main CI发布preview/runtime24与production/runtime25，两轮固定manifest/meta、精确来源及实际主包SHA/MD5已核验；后轮production latest与固定清单一致。无native/runtime/APK变更；桌面双向历史、空目标权限及明确请求批准通过不代替手机装载，实体手机未验。唯一回执从安装根projects.local.md的Agent切换默认权限导航读取，无新增跨项目Android方法。

2026-12-04 Web 停止提示：共享组件仅删除 Web 可见的停止浮层，既有分类器保守发布双频道 OTA。固定清单、meta、精确来源与主包 SHA-256/MD5 已核验，无原生/runtime/权限或 APK 变化；不新增原生验收或手机加载结论。唯一任务报告从安装根 projects.local.md 的本次导航读取。没有新的跨项目 Android 方法。

2026-12-11 继承工具原件入口PR1066：共享JS按正常CI发布preview与production；机器可读runtime契约、固定manifest、来源tree/精确合并提交及实际主包hash已核验。生产latest与本次固定清单一致，无native/runtime变化。这里只验证制品，不代表手机已加载；Web整体任务因次入口SSH超时失败，主入口交互与手机分别判定。唯一回执归Happy OPS本机orca-session-tool-output-cards-20261211记录，不复制完整日志或凭据。

2026-12-13 桌面定时任务导航修复经共享 JS 分类发布两个频道。PR 合并测试版本与正式合并版本的 Git tree 一致，分别按各自清单核对来源与实际主包 SHA-256。两份主包字节数相同但摘要不同，须逐份验证。未更改原生代码或 runtime，无新 APK，手机未连接。唯一任务回执见 projects.local.md 的定时任务导航条目。

2026-12-18 共享消息队列的历史核对修复。拒绝与回执未知分别回归，恢复过程中检查持久记录与附件释放。生产渠道发布、固定清单、latest 和主包 HEAD 通过，设备未连接，未验证下载和重载。

2026-12-19 生产发布排队时被后继提交替代，原任务记取消。先核对后继提交的祖先关系与发送逻辑差异，再按后继提交核验正式清单、当前版本与主包响应。三项通过，手机未连接，未验原生装载。详见本机项目导航侧聊版本冲突记录。

2026-12-19 额外验证了正式包下载后的目标 ID 与成功启动计数变化。清单成功和安装后首次启动不保证应用已切到目标更新，等待下载后经冷启动单独确认。运行范围见[正式应用复验](android-compatibility-audit.md#正式应用复验)。
