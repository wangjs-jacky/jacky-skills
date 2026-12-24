# 已知问题路由

先区分“真实故障”“防护已验”和“待核实”，再读对应operation。完整环境、会话中的工具失败及原始证据留在原task；本表只做项目内路由，不保存第二份日志。

| 问题/场景 | 当前结论 | 下一步读 |
|---|---|---|
| 滚动位置0、改字号回章首 | 已修复并原生复验，首次content-size可能早于layout | [文本锚点](operations/restore-text-anchor.md) |
| layout事件Map顺序与y不一致 | 已修正查最近实测y，不能遇首项不匹配就break | [文本锚点](operations/restore-text-anchor.md) |
| 旧首次anchor污染返回 | 使用当前已保存文本位置，原生返回已验 | [文本锚点](operations/restore-text-anchor.md) |
| 慢旧写覆盖新位置、写未完先报成功 | 串行/版本反馈及失败回归已验；不是已发生的全部并发Bug | [本机状态](operations/persist-local-state.md) |
| 损坏记录被清空、错误章恢复 | 明确拒绝/报错的防护已验 | [本机状态](operations/persist-local-state.md) |
| Hermes structuredClone兼容性 | 仅预防性改写，未复现平台缺API | [本机状态](operations/persist-local-state.md) |
| 保存失败、空正文无错误反馈的风险 | 可丢弃模拟器真实注入及恢复已验 | [故障注入](operations/inject-storage-failures.md) |
| 前后台、强杀、书签/字号丢位置的风险 | 模拟器多路径已验，真机未验 | [生命周期](operations/verify-offline-lifecycle.md) |
| 元信息/正文假标题误分章、重号撞ID | 原序审计、保留异常及稳定ID已验 | [离线内容](operations/bundle-offline-content.md) |
| 缺号被直接认定为缺正文 | 当前源不足以确认；保留说明，不补写 | [离线内容](operations/bundle-offline-content.md) |
| CRLF定位错、断言打印整本书 | 测试边界已修正，改摘要避免全文泄露 | [离线内容](operations/bundle-offline-content.md) |
| 全书/长目录、字体图片依赖网络的风险 | 按章查询、目录虚拟化、无路由首次读取已验 | [离线内容](operations/bundle-offline-content.md) |
| 远跳把此前全标已读的风险 | 只记录实际访问，未读隐藏边界已验 | [生命周期](operations/verify-offline-lifecycle.md) |
| 错cwd导致src/local.properties找不到 | 命令上下文错误，调整目录后解决 | [构建APK](operations/build-apk.md) |
| header回调boolean/void推断冲突 | TS显式返回类型后通过，不是运行崩溃 | [构建APK](operations/build-apk.md) |
| 关闭设置立即Back的测试误判 | 等实际UI状态，不把动画时序当产品坏 | [生命周期](operations/verify-offline-lifecycle.md) |
| 返回计时约16秒 | 起点含书签停留，已重设并复验 | [测量](operations/measure-runtime.md) |
| PSS/RSS快照被误当峰值/真机 | 限定测量口径，真实手机仍待验 | [测量](operations/measure-runtime.md) |
| 原始screenrecord非单调DTS | 保留源视频，规范播放版并完整解码 | [原生媒体](operations/capture-evidence.md) |
| 本地文件链接/媒体工具不能交付APK | 如实报告，后续授权私有Release下载回验 | [APK交付](operations/deliver-apk.md) |
| 构建/源码推送不等于包已可取 | 版本/签名/哈希/tag/下载分别验证 | [APK交付](operations/deliver-apk.md) |
| 水墨封面草稿、字体偏细及缺转换工具 | 封面已替换；字体非已确认Bug，转换未完成 | [离线素材](operations/bundle-offline-content.md) |
| Skills仓库PyYAML/Python版本、Plugin保留名 | 外部领域，保留在原盘点；不当Android SDK故障 | 原task问题盘点/Skills校验记录 |

后续真实问题直接按本项目追加或合并；同一失败的多次重试不复制几条“成功经验”。根因被推翻时先修正文和状态，再同步此表。

## 图标与OTA升级新增问题（2026-11-15）

- 旧包未配置独立图标、updates关闭：已真实核对并修复；通用基线已前置，分别见[身份设计](operations/design-app-identity.md)与[OTA](operations/configure-ota.md)。
- 新种子初始化曾使用SQLite裸路径，FileSystem需file URI：源码复核发现，修正并在断网首次初始化实际通过；未验收样本已撤回，不覆盖历史制品。
- 图标提示尺寸不等于实际生成尺寸；安全区应量alpha圆形边界，不能只量方框。已在本图及原生安装核对。

## 本机朗读新增经验（2026-11-15）

Android暂停缺口、离线voice检测、native后台/锁屏定时、系统媒体卡路由、设备测试音频导出、local module源码被ignore等问题，已归[本机朗读](operations/system-reading-aloud.md)，共性提升到通用system-text-to-speech。真实证据归本机导航的GFT-e5wxqfzd。新版runtime reader-2与旧reader-1隔离，用户数据保留；用户真机/OEM/实际蓝牙按键与缺包安装链路待验。

## EPUB 书架升级（2026-11-17）

文件名编号与真实标题不同、番外重号、旧库不能覆盖、新包内容不能经 OTA 补齐，以及跨版本状态/连接隔离，见[多书导入](operations/import-epub-library.md)。初次原生自动化曾回到系统 TTS 设置页；改为显式启动 MainActivity。并发 UIAutomator dump 曾以137退出；改为单一检查链后完成。均为本轮测试工具边界，未认作产品故障。
