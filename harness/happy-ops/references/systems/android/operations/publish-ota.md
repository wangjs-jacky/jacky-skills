# 发布并核对 OTA

- system: android
- operation: publish-ota
- status: verified
- last_verified: 2026-12-24
- risk: high
- scope: 2026-12-24 侧栏 Bots 折叠涉及共享 JS，已核验主线生产 CI、固定清单、latest 和主包 HEAD，手机未验。 2026-12-19 Android 正式主线更新已核验发布来源、固定清单、latest、主包 HEAD 和正式 APK 在隔离模拟器的下载与冷启动记录，手机未连接。 历史范围见下。2026-12-18 经 `pnpm ota:verify --check-latest` 核验 merged-main production 的权威 CI、固定清单、latest 一致性与主包 0 字节 HEAD（HTTP 200 / 大小 / ETag / CRC64 / 来源 SHA-256）；未做手机实际下载、重载与原生交互验收。历史范围保留：PR 定向 preview 与 merged-main production 的不可变清单、meta、来源及实际主包 SHA-256/MD5 已核验；production latest 于核验时与固定清单一致。手机实际下载、重载与原生交互，以及次级资源逐项下载未验；仅声明发布和制品核验。

## 目标

发布并核对 OTA，只处理本目标命中的链路。

## 前置条件与授权

从当前工程指令核实入口和适用版本，沿用户已给授权执行；诊断默认先只读。涉及发布、重启、清理、发送或身份写入时，确认它属于本任务授权范围，不重复索取已有授权。

## 入口

先读所属[系统索引](../index.md)。需要本机值或历史证据时，只读[此操作的私有证据](../../../../local/systems/android/operations/publish-ota.md)；私有文件在共享安装中可不存在，此时核实当前环境，不能猜本机值。

## 步骤与检查点

1. 从工程机器可读配置和契约测试确认 variant/package/channel/runtime，检查 native-sensitive 变更。
2. PR 预览改为按需触发（PR 添加一次性标签 `ota-preview` 或手动 `workflow_dispatch` 传 `pr_number`，默认 `--skip-latest` 且同 `head SHA` 自动幂等复用）；生产仍按 merge SHA 和 workflow 路径过滤跟踪。
3. 区分历史 stamp 与 latest，交付精确 manifest/Update ID；不额外覆盖共享测试目标（本机 `pnpm ota:selfhost:preview` 默认也带 `--skip-latest`）。
4. 跨 Agent 常规制品验收统一执行 `pnpm ota:verify`（核对权威 CI Run + 轻量 `meta`/manifest + 主包公网 0 字节正文 `HEAD` 校验 HTTP 200 / `Content-Length` / `ETag` / 可选 `CRC64`），**禁止常规下载完整 JS 主包重算 SHA-256**（仅故障排查时显式加 `--full-download`）。设备加载与原生交互仍需要真实设备证据。

## 成功标准

发布目标、权威 CI 回执及 manifest/HEAD 元数据一致；已发布（制品核验）与设备已加载分开报告。

## 失败模式与恢复

未触发、原生敏感跳过、上传失败分别处理。OTA 无法补齐缺少的原生能力；不盲目改频道、重推 latest。

## 验证证据

2026-12-08 共享配置错误处理修复：PR 定向 preview 与正常合并 main 的 production CI 均实际成功；两个频道的固定清单、meta、源码来源、实际主包 SHA-256/MD5 已核验，production latest 在核验时与固定清单逐字节一致。未改变 native/runtime，没有新增 APK；手机未连接，实际下载、重载与原生弹窗未验。仅维护本操作声明的发布／制品范围，精确参数由私有操作入口中的本次配置错误报告唯一维护。

2026-12-07 共享目录逻辑的发布制品复验：精确 main 的既有 production CI 成功，不可变 manifest/meta、源码来源、实际主包 SHA-256/MD5 与发布回执一致；核验时 production latest 与固定清单相同，PR 定向 preview 保留其不可变来源且本次未写共享 preview latest。未新增原生依赖、权限或 runtime 变更，不据此要求新 APK；手机实际加载与原生交互未验，次级资源未逐项下载。此操作的 verified 仅覆盖发布与制品，完整参数及设备边界由[私有操作入口](../../../../local/systems/android/operations/publish-ota.md)指向唯一发行记录。

此前 scope（历史保留）：本轮共享JS的preview/production固定清单、meta、来源及实际主包SHA/MD5/Update ID已核验，production latest在核验时与固定清单一致；其他历史目标仅制品；本轮启动修复另在独占API36正常下载/重载，核对设备主包hash、成功启动和重开同一production更新，并通过冷启切换/loading重连返回；实体手机仍未验。

2026-11-28：本轮共享原生界面修复由既有 CI 发布两个频道；固定清单、元信息、精确源码及实际主包哈希通过，preview 不覆盖共享 latest，production latest 于核验时与固定清单一致。手机加载与真实设备交互仍未验；唯一回执由[私有操作证据](../../../../local/systems/android/operations/publish-ota.md)导航，不复制第二份版本表。

上一轮 scope（历史保留）：本轮preview/production固定清单、meta、精确源码与实际主包hash通过，production latest逐字节一致；无native/runtime变化，手机无连接，实际下载重载及原生交互未验。

上一轮声明范围（历史保留）：preview与production固定清单/meta/来源及实际主包SHA256通过；共享JS无native/runtime变化，手机加载未验。本轮目标固定清单与后继 latest 状态分开核对，不冒认后继主包已验；手机未连接，实际加载与原生交互未验。

2026-11-25：固定目标制品与后继 latest 分开核验，发布成功仅覆盖该次清单/来源/实际主包，不代表设备已下载或加载。具体回执及手机未验边界沿[私有操作证据](../../../../local/systems/android/operations/publish-ota.md)指向唯一发行记录。

2026-11-15：上述本轮范围已通过；精确回执与未验范围见[私有操作证据](../../../../local/systems/android/operations/publish-ota.md)。

2026-10-03 执行结果覆盖上面的 scope；具体来源、产物与限制见[私有证据](../../../../local/systems/android/operations/publish-ota.md)。

执行后按[维护协议](../../../knowledge-maintenance.md)更新本操作及系统索引；未成功不刷新 last_verified。

2026-10-08 最新执行范围见上方 scope，证据收录于对应私有操作入口。

2026-10-15：merged-main生产CI成功，latest及不可变manifest的ID/runtime/提交前缀读回一致，主包可达；仍未验证手机实际加载。具体参数及证据见私有操作入口。

2026-10-17：PR preview CI发布成功；读回不可变manifest的ID、runtime与PR测试合并来源，不覆盖共享latest。此结果不表示生产发布、本机执行端激活或手机加载；相应证据见私有操作入口。

2026-10-17后续：精确merged-main的production CI完成兼容分类、runtime契约和发布；commit comment、latest与不可变manifest的ID/runtime/提交前缀一致，主JS返回HTTP200。未验证手机实际加载；具体证据归私有操作入口。

2026-10-17预览补充：PR preview CI成功且不覆盖共享latest；不可变manifest/meta与PR测试合并来源读回一致，实际主包SHA-256及Hermes字节码内静态脚本文本保留均核对通过。未覆盖设备显示或手势；具体证据见私有操作入口。

2026-10-19：同仓库PR自动preview CI成功，不覆盖共享latest；不可变manifest的ID/runtime与PR测试合并来源一致，测试合并parents包含当前功能head，实际主包SHA-256与manifest匹配。仅复验本条PR预览范围；production历史证据沿原日期，未重新发布生产或验收手机加载。PC Web专属功能的Android自动bundle产物不等同原生新增交互；具体参数由对应私有证据入口指向所属Goal First目标。

2026-10-19正式发布补充：同目标授权合并后的production CI实际publish成功；runtime契约通过，latest与不可变manifest完全一致，ID/runtime/来源提交与真实Actions摘要和merge comment一致，主包HTTP200及SHA-256匹配。未验证手机实际加载，本次Web专属交互不构成原生新功能；具体参数在所属目标唯一发布记录。

2026-10-22：同仓库 PR preview CI 成功；不可变 manifest ID/runtime 和主包 SHA-256 核对通过，测试合并 parents 包含精确功能 head。未覆盖共享 latest，production 与手机加载尚未验证；私有记录由操作证据索引链接。

2026-10-22正式补充：授权合并后production CI成功，latest与不可变manifest一致，ID/runtime/来源提交与摘要一致，主包SHA-256验证通过；手机实际加载未验证。

2026-11-04：本次仅复验同仓库PR preview CI、不可变manifest ID/runtime/测试merge来源及主包HTTP200；测试merge的parents包含精确功能head。历史production证据沿原日期，未覆盖latest或验证手机加载；记录见私有操作证据入口。

2026-11-06：同仓库草稿PR自动preview CI成功，Android不可变manifest ID/runtime、来源test-merge parents与精确功能head、实际主包HTTP200及SHA-256逐项一致；不覆盖共享latest。未合并、发布production、更新执行端CLI或验证手机加载。唯一参数及证据归对应Goal First目标，私有操作索引维护指针。

2026-11-07：既有草稿PR功能修订触发preview CI成功；不可变manifest/runtime、主包HTTP200与SHA-256及test-merge父节点包含精确功能head逐项核对。不覆盖latest，未合并、发布production或验证设备加载；具体版本和验证回执保留在所属Goal First目标。

2026-11-07：上述scope已复验；具体合并、发布和激活回执由所属Goal First目标唯一维护。未覆盖的旧进程热加载、其他机器或手机使用不作成功声明。

2026-11-07定向历史预览：未观察到PR自动run时，本机沿项目相同export/publisher脚本显式使用--skip-latest，构建源码、不可变manifest/runtime和主包HTTP/hash均核对。共享latest发布前后均不存在并保持不变；不把预览记录为生产或手机加载成功。当前workflow的手动dispatch配置不会添加PR专用skip-latest，若目标是保留共享指针，不能把两条入口视为等价。自动run缺失原因本轮未确认。

2026-11-08：merged-main production CI成功；runtime25的latest与不可变manifest一致，ID及源码对应，主包HTTP200和SHA-256验证通过。未验证手机实际加载。 具体版本、运行回执与未覆盖项见此操作私有入口所指的Goal First目标。

本轮更新前的历史scope保留：PR preview与merged-main production均于2026-11-07实际发布并核对不可变manifest/runtime/源码及主包HTTP200/SHA-256；production latest与不可变版本一致。未验证手机实际加载。

2026-11-09：上述scope已按本次目标真实复验，发布与浏览器边界分别记录；未覆盖手机加载或已结束旧合成worker的正文读取。具体回执由私有操作证据指向同一Goal First目标。

2026-11-10：PR preview CI发布及不可变manifest的ID/runtime、主包HTTP200与SHA-256已核验，不覆盖共享latest；生产发布与手机加载仍沿其各自历史边界。具体参数见本机证据入口。

2026-11-10正式补充：授权合并后的production CI、latest与不可变manifest的一致性、ID/runtime/merge来源及主包HTTP200与SHA-256已验证；手机加载未验，具体回执归本机操作入口。

2026-11-11同日复验：上述发布与制品核验scope再次通过；仅维护本机证据指针，不扩大浏览器交互或手机加载结论。


2026-11-12 定向手机候选：本地干净提交按项目脚本导出Android并skip-latest发布；不可变manifest/meta的ID/runtime/源码与主包HTTP读取、SHA-256和本地导出逐项匹配，共享latest发布前后均不存在。仅交付待真机审阅候选，不把测试包发布视作视觉/原生验收，也未推送、创建PR或合并生产。精确版本与缺口归所属目标，私有操作入口维护指针。


2026-11-12 手机项目工作区合并发布：上述本轮scope由真实CI及HTTP读回核验；未新增浏览器/真机验收。精确版本、run和回执只在所属Goal First目标唯一报告保存，私有操作索引维护指针。

2026-11-12会话两栏修订已按上述scope核验，精确回执由本机操作入口指向唯一发布记录；不扩大为全部历史可用、真实模型或设备验收。

2026-11-12原卡片保留修订按上方scope核验，精确回执归本机入口指向唯一发布记录；不扩展为全部历史或设备验收。

2026-11-13：本轮按上方scope完成项目收藏与内部条目正式发布核验；精确回执从同一私有操作入口指向唯一发布记录，不扩大为原生设备或真实业务写入验收。

2026-11-13：侧栏入口修复发布：精确merged-main的production JS-compatible CI成功，工程runtime契约、merge comment、latest/不可变manifest/meta与实际主包SHA-256一致。属于Web入口修复，不据自动Android产物声称新增原生交互；手机加载未验。具体回执归本机操作入口指向的唯一发布记录。

2026-11-13 桌面侧栏发布：production CI 与 runtime 契约成功，latest 与不可变 manifest、metadata 来源及实际主包哈希一致；该项为桌面交互发布，不据 Android 自动构建宣称原生交互新增，手机实际加载未验。具体回执归本机唯一记录。

2026-11-13恢复经验：主线发布排队被后继merge替代时，必须读job判别原cancel、后继native-sensitive skip与真实publish。共享锁文件可能仅改CLI importer；按实际App原生依赖、runtime和锁文件差异核实兼容性，再在有效发布授权内使用已有生产CI恢复。未核实兼容性时不能直接dispatch，也不为恢复而修改门禁或本机重复publish。具体证据归私有操作入口。

2026-11-16：本次声明范围已核验；PR808精确版本、发布和未验范围见私有操作入口所指的模型目录刷新记录。


并行主线可能在验收前推进latest。应分别核对本次不可变清单/meta/主包和后继latest的源码包含关系及自身主包哈希；两份清单字节不同不必然是发布失败，不应覆盖新指针恢复旧值。本轮已按此核验，精确证据见私有操作入口。

2026-11-16 Bots连续性修复补验：正常main流水线与公开版本/资源核验通过；Web正式返回保留同一实例和草稿、真实电脑画面及接管交还通过；OTA清单/meta/来源/主包hash通过，手机未验。独立伴随部署失败不合并为本目标全部服务成功；精确回执见本机操作证据指向的唯一记录。

2026-11-17：上述精确main发布和HTTP制品范围已核验；具体结果及未验边界由私有操作入口指向新建会话连接目录修复记录。未扩大为生产聊天或手机加载通过。

2026-11-20 Agent配置刷新补修：定向preview通过当前工程publisher使用skip-latest发布，runtime契约、不可变manifest/源码与实际主包SHA-256核对通过；独立云端浏览器十Case另验，未验证手机加载、正式Web/production或真实Agent升级。精确回执唯一归工程docs/validation/cycle-coding-agent.md，不复制版本参数。

2026-11-20 Agent管理PR829已按本次目标验证，精确源码、执行端补丁继承、制品与未验手机边界由私有操作索引的唯一回执维护。


2026-11-20：同一正常main CI发布和HTTP制品核验再次通过；Web覆盖三路由revision、入口资源和主JS源码标记，OTA覆盖CI、manifest源码与实际主包哈希。未增加浏览器或手机验收范围；精确结果见本机操作证据入口。

2026-11-20：后继主线包含目标删除改动的来源关系、生产发布步骤、不可变清单及主包 SHA-256 已核验；原合并提交的取消任务不记为成功。设备加载仍单独验收，唯一结果见私有操作证据。


2026-11-20 集成退役发布补验：共享入口删除保留正常OTA交付；锁文件仅裁剪独立workspace孤立记录时，以保留依赖内容和引用约束识别兼容性，真实原生依赖/配置变更仍受原门禁保护。定向preview与正式production的manifest/源码及实际主包哈希通过，用户设备加载未验；精确版本沿私有操作索引读取。

2026-11-22：上述本次scope已真实验证；精确来源与未覆盖项沿本操作私有证据入口进入唯一交付记录。

2026-11-23 模型选择发布：共享 JavaScript 经既有 CI 发布 Android preview 与 production，精确来源、固定 manifest、meta、主包哈希和 production latest 均已验证，手机装载未验。 精确证据见本操作私有证据。

2026-11-24：同范围再次核验；本次会话侧边锚点导航的精确源码、CI和设备边界见私有操作证据指向的唯一发布记录。

2026-11-25：共享子代理展示由既有CI发布两个频道；固定清单/meta/精确来源及下载主包hash通过，生产latest与固定版本一致。没有原生/runtime变化，无需新APK；手机加载未验，唯一回执从本机操作证据进入。

2026-11-25 同聊天切Agent共享JS：既有CI两个频道的固定清单/meta、精确来源和实际主包hash通过，production latest与固定版本一致；不改变native/runtime、不重建APK，手机实际加载未验。具体版本和真实Web边界由本机证据入口导航唯一发布记录。

2026-11-26 用量活动日历：共享JS由既有CI发布两个频道；固定清单/meta/源码与实际主包hash及生产latest一致性已验，未改原生runtime或重建APK。当前无设备，手机加载仍未验；具体回执沿本操作私有入口。

2026-11-26 模型浮层快捷轮换：共享JS由既有CI发布preview/production，两份固定manifest、meta、精确来源和实际主包hash均已核验，production latest与固定清单字节一致；无native/runtime变化，无新APK。组件覆盖Android分支不替代手机加载，手机未连接、未验；精确回执沿本机导航指向Release OPS唯一发行记录。

2026-11-29：按既有自动渠道发布的两份固定更新已核验，清单来源与实际主包摘要一致，生产 latest 单次读回与本次固定清单相同；没有新原生依赖或 runtime 变化，不据此新增 APK。浏览器/CLI 与手机加载分开；唯一事实由私有入口指向原任务。


2026-11-29启动修复：正常CI的双频道固定清单/meta、来源与实际主包SHA/MD5通过，production latest与固定版本一致。API36独占设备经正常设置入口下载/重载，设备下载主包hash匹配，SDK成功启动/失败计数及完整App冷启/切换和重新打开保持目标更新通过；实体手机不可达，未将模拟器装载写为用户手机已更新。具体发行与设备回执沿私有操作入口指向原启动repair报告。

2026-11-29 键盘弹窗补修：既有CI双频道固定清单/meta、真实源码与实际主包hash核验通过，preview不改共享latest。独立API36正式包实际加载production，成功启动计数、最后使用更新及设备主包一致，权限弹窗持续稳定/关闭与草稿通过；实体手机和正式完整型号搜索未验。精确回执沿私有操作导航，不把组件壳型号搜索扩大为正式完整App验证。


2026-12-09 共享新会话提示：PR 定向 preview 和正常合并 main 的 production CI 成功，固定清单/meta、源码来源及实际主包 SHA-256/MD5 均核验；production latest在本次单次读回时与固定清单一致，preview未覆盖共享latest。无native/runtime变化，不新增APK。手机下载、重载和原生排版未验，具体回执由私有操作入口导航的唯一任务报告维护。

2026-12-16 已复核同版本纯 JS 补丁造成的保守跳过情况。逐项判断原生依赖及装机包兼容性的方法沿用 Android OPS 自建 OTA 操作。生产手动工作流需单独比对 run 的 headSha、主干合并提交与 metadata，并按提交核验固定清单和生产指针。安装后首次发现更新可能只下载，需再次冷启核对当前 ID。具体回执见本机操作入口。

2026-12-18：精确 merged-main 的 Android production OTA CI 成功，经标准只读命令 `pnpm ota:verify --check-latest` 核对固定清单、`latest.json` 一致性与主包 HEAD（HTTP 200 / 大小 / ETag / CRC64，未下载完整包）。未新增原生依赖或 runtime 变更，手机实际下载、重载与原生交互未验；精确回执见[本机操作证据](../../../../local/systems/android/operations/publish-ota.md)。
