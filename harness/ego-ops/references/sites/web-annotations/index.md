---
site: web-annotations
domains:
  - page-review.paws.rodeo
  - review.paws.rodeo
  - trycloudflare.com
  - 127.0.0.1
  - extensions
  - qwenpaw.agentscope.io
aliases:
  - 网页评注交互稿
  - Page Review
updated: 2026-11-29
---

# web-annotations

## 平台特征

公开产品落地页的入口为 `https://page-review.paws.rodeo/`，站内提供模拟评注、模拟终端交接和桌面 Chrome 手动安装说明。

另已验证用户明确允许本轮原生快捷键辅助时的AI自主原生调用及媒体闭环：真实开关变化、截图、区域录屏、保存刷新、原始封装完整时长和播放一致；详见原生快捷键录屏operation。此许可不推广为以后或其他任务的系统输入授权，也不等同Ego公开动作API已经支持。

现已验证真实工具栏调用后的原生Chrome截图、区域tabCapture/offscreen录制、保存自动上传、复制及独立CLI读回；隐藏文档单帧录制问题已修复并通过实际解码。此轮使用隔离本机workerd/D1/R2及合成身份，不等同生产OAuth。普通开发包仍限loopback，内容脚本仍仅本机；显式截图权限构建与历史边界分别见对应operation。

另有原网页悬浮窗交接静态稿：直接复制当前页全部历史评注，演示固定清单与终端只读读取，历史列表以日期时间回查；CLI安装、账号和云同步均为明确模拟。与既有资料库及真实插件验收分别记录。

已在Ego Lite的原生扩展管理页真实加载并启用Page Review；这是扩展安装验收，不代表网页截图、Chrome identity或云登录也已通过。浏览器网页操作走Ego，本机原生目录选择须遵守当前用户授权与已满足的系统权限。

现已有远端真实云部署的合成验收：本机只绑定loopback的ChromeAPI适配页面访问实际Workers/D1/私有R2；原生Chrome权限及另一宿主自动发现仍未验收。与下方历史本机workerd和静态设计稿分开。

另有本机真实云链路集成：实际插件页面及IndexedDB连接本机workerd的D1/R2，读取需要私人测试凭证，可通过独立Skill脚本取资料与画面。它不是静态模拟，也不证明远端Cloudflare部署或原生ChromeAPI已成功。与下方旧静态稿及本地阅读包适配分别验收。

另有云资料库静态设计：网页卡片、同步状态、AI只读连接设置和Agent读取演示。数据为公开合成示例，连接与云同步只保存在当前origin的模拟状态，不提供真实鉴权或远端资料库；与真实插件API适配及旧阅读包交付分开验收。

另有Page Review真实插件源码的API适配集成环境，运行实际页面代码与IndexedDB；其开关、tab和截图入口仍由适配器提供，不属于原生Chrome扩展安装验收。操作与静态设计稿分开记录。

静态交互稿包含网页内评注、保存的网页和 AI 阅读材料三个视图；悬浮球修订使用单模拟扩展图标和页内可拖动入口，并保留原稿对照。页面和画面均为虚构示例；保存只发生在当前浏览器与 origin。公共页面无需登录，没有真实插件或 Agent 后端接入。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [verify-composer-viewport-and-drag](operations/verify-composer-viewport-and-drag.md) | 在隔离浏览器实测页底评注框随内容增长时保持可操作，拖动后可继续编辑并保存 | low | 2026-11-24 | [操作](operations/verify-composer-viewport-and-drag.md) |
| [verify-browser-login-state](operations/verify-browser-login-state.md) | 从插件现有连接设置确认登录状态和已授权的云端连接列表 | low | 2026-11-24 | [操作](operations/verify-browser-login-state.md) |
| [verify-overlay-over-modal](operations/verify-overlay-over-modal.md) | 验证原生弹窗开启时可点击评注入口 | low | 2026-11-24 | [操作](operations/verify-overlay-over-modal.md) |
| [verify-installed-extension-version](operations/verify-installed-extension-version.md) | 核对已加载扩展的版本和启用状态，并与公开发行版比较 | low | 2026-11-23 | [操作](operations/verify-installed-extension-version.md) |
| [inspect-qwenpaw-theme-details](operations/inspect-qwenpaw-theme-details.md) | 复查官网首屏、主题正文、场景切换和收尾的设计细节 | low | 2026-11-29 | [操作](operations/inspect-qwenpaw-theme-details.md) |
| [review-landing-style-comparison](operations/review-landing-style-comparison.md) | 核验同内容首屏的默认风格、跨版本批注同步和窄屏显示 | low | 2026-11-23 | [操作](operations/review-landing-style-comparison.md) |
| [inspect-qwenpaw-home-interactions](operations/inspect-qwenpaw-home-interactions.md) | 在公开首页核对多种安装方式、分类问答与场景预览的桌面和窄屏状态 | low | 2026-11-25 | [操作](operations/inspect-qwenpaw-home-interactions.md) |
| [review-cli-callback-design](operations/review-cli-callback-design.md) | 核验终端授权回调页设计稿 | low | 2026-11-20 | [操作](operations/review-cli-callback-design.md) |
| [verify-live-page-clipboard](operations/verify-live-page-clipboard.md) | 验证复制不阻塞及终端拒绝未完成的同步内容 | low | 2026-11-21 | [操作](operations/verify-live-page-clipboard.md) |
| [verify-private-upgrade-handoff](operations/verify-private-upgrade-handoff.md) | 验证同一扩展原位升级后现有登录和终端只读连接，以及生产云交接。 | medium | 2026-11-20 | [操作](operations/verify-private-upgrade-handoff.md) |
| [reauthorize-terminal-reader](operations/reauthorize-terminal-reader.md) | 核对账号后恢复当前终端的只读授权 | medium | 2026-11-25 | [操作](operations/reauthorize-terminal-reader.md) |
| [verify-native-oauth-callback](operations/verify-native-oauth-callback.md) | 验证原生扩展的 Google 登录和回跳 | medium | 2026-11-20 | [操作](operations/verify-native-oauth-callback.md) |
| [verify-cross-device-annotation-list](operations/verify-cross-device-annotation-list.md) | 核对两份独立浏览器存储中的评注读回、定位状态、单条删除、滚轮与编辑保护 | low | 2026-11-20 | [操作](operations/verify-cross-device-annotation-list.md) |
| [verify-qwenpaw-annotation-drawer](operations/verify-qwenpaw-annotation-drawer.md) | 在真实扩展宿主验证动态页面的编号点击、抽屉关闭和刷新读回 | low | 2026-11-20 | [操作](operations/verify-qwenpaw-annotation-drawer.md) |
| [verify-saved-annotation-close](operations/verify-saved-annotation-close.md) | 核验关闭只丢弃本次编辑，显式保存后刷新可读回 | low | 2026-11-19 | [操作](operations/verify-saved-annotation-close.md) |
| [verify-annotation-interactions](operations/verify-annotation-interactions.md) | 在隔离环境验证面板展开、停靠位置、录制选区控件与已有评注读回 | low | 2026-11-19 | [操作](operations/verify-annotation-interactions.md) |
| [verify-short-reference-clipboard](operations/verify-short-reference-clipboard.md) | 核验两种复制方式的固定交接与原处重试 | low | 2026-11-19 | [操作](operations/verify-short-reference-clipboard.md) |
| [verify-landing-page](operations/verify-landing-page.md) | 核验示例与主题联动、键盘、宽窄屏阅读、短片和下载入口 | low | 2026-11-23 | [操作](operations/verify-landing-page.md) |
| [verify-region-selection-cursor](operations/verify-region-selection-cursor.md) | 核验进入、拖拽、确认及取消选区时的光标反馈 | low | 2026-11-19 | [操作](operations/verify-region-selection-cursor.md) |
| [verify-private-panel-and-recording-stop](operations/verify-private-panel-and-recording-stop.md) | 在跨源合成页核验批注隔离、框选保存刷新和关闭后实际停止录制轨道 | low | 2026-11-19 | [操作](operations/verify-private-panel-and-recording-stop.md) |
| [verify-spa-region-screenshot](operations/verify-spa-region-screenshot.md) | 在 Chrome 消息和截图输入适配环境核验切换路由后框选、保存和刷新读回 | low | 2026-11-19 | [操作](operations/verify-spa-region-screenshot.md) |
| [verify-copy-opens-login-settings](operations/verify-copy-opens-login-settings.md) | 核验未登录复制直接打开连接设置 | low | 2026-11-19 | [操作](operations/verify-copy-opens-login-settings.md) |
| [verify-tab-login-and-menu-latency](operations/verify-tab-login-and-menu-latency.md) | 在明确身份和Chrome输入适配的隔离环境验证登录自动接续、原页复制与网络等待隔离 | low | 2026-11-18 | [操作](operations/verify-tab-login-and-menu-latency.md) |
| [verify-orb-icon-scope](operations/verify-orb-icon-scope.md) | 恢复页内语义画笔，保留工具栏品牌资源及既有关闭修复 | low | 2026-11-18 | [操作](operations/verify-orb-icon-scope.md) |
| [measure-cloud-handoff-latency](operations/measure-cloud-handoff-latency.md) | 区分本地落盘、云端上传、固定交接和媒体读取，保留原资料并精确清理本轮测试 | medium | 2026-11-18 | [操作](operations/measure-cloud-handoff-latency.md) |
| [verify-terminal-connection](operations/verify-terminal-connection.md) | 在隔离身份与真实浏览器中核对终端在场接力、reader复用及账号边界 | low | 2026-11-18 | [操作](operations/verify-terminal-connection.md) |
| [verify-native-recording-with-native-shortcut](operations/verify-native-recording-with-native-shortcut.md) | 在同一Ego任务中真实触发扩展并验证截图和区域录屏、保存刷新、完整播放及清理 | medium | 2026-11-16 | [操作](operations/verify-native-recording-with-native-shortcut.md) |
| [verify-native-media-handoff](operations/verify-native-media-handoff.md) | 真实工具栏调用后验证原生截图和区域录制，自动上传、复制及独立CLI媒体读回 | medium | 2026-11-16 | [操作](operations/verify-native-media-handoff.md) |
| [verify-native-screenshot](operations/verify-native-screenshot.md) | 在显式截图验收构建中授予真实产品截图权限，以原生ChromeAPI得到图片并验证保存刷新和删除，不替代录屏授权 | medium | 2026-11-16 | [操作](operations/verify-native-screenshot.md) |
| [verify-inline-copy-recovery](operations/verify-inline-copy-recovery.md) | 在明确输入适配的实际UI中验证保存自动上传、复制补齐、登录接续和原处重试，并由独立CLI读回完整媒体 | low | 2026-11-16 | [操作](operations/verify-inline-copy-recovery.md) |
| [collect-extension-worker-errors](operations/collect-extension-worker-errors.md) | 按扩展身份订阅原生错误事件并从管理页读回真实后台API异常，保留完整日志和原生动作能力边界 | low | 2026-11-16 | [操作](operations/collect-extension-worker-errors.md) |
| [verify-native-text-roundtrip](operations/verify-native-text-roundtrip.md) | 在不模拟Chrome采集API的开发扩展中验证本地文字评注保存、资料库刷新检索、定向重载及测试清理，并明确原生授权边界 | low | 2026-11-16 | [操作](operations/verify-native-text-roundtrip.md) |
| [verify-production-handoff](operations/verify-production-handoff.md) | 通过真实账号和只读授权验证截图/区域视频的生产固定交接，明确Chrome入口和合成媒体适配边界 | medium | 2026-11-16 | [操作](operations/verify-production-handoff.md) |
| [verify-native-text-handoff](operations/verify-native-text-handoff.md) | 在未适配Chrome API的已安装开发扩展中验证保存刷新、时间检索及独立CLI读回，保留原生媒体授权边界 | low | 2026-11-16 | [操作](operations/verify-native-text-handoff.md) |
| [verify-regional-handoff-integration](operations/verify-regional-handoff-integration.md) | 在明确Chrome API与媒体输入适配的本机环境验证实际裁剪、保存、固定清单及独立CLI读取，不冒充原生采集 | low | 2026-11-15 | [操作](operations/verify-regional-handoff-integration.md) |
| [review-page-handoff-prototype](operations/review-page-handoff-prototype.md) | 验证原页复制全部已保存评注、固定清单读取与按时间回查，不冒充真实CLI或云授权 | low | 2026-11-15 | [操作](operations/review-page-handoff-prototype.md) |
| [review-icon-case-study](operations/review-icon-case-study.md) | 验证原作对照表、完整画廊、窄屏阅读及实际单HTML下载 | low | 2026-11-15 | [操作](operations/review-icon-case-study.md) |
| [review-reference-library-redesign](operations/review-reference-library-redesign.md) | 在公开静态原型中验证检索、反例原话、采集时画面、只读接入分步与日常提示词，不冒充真实云端或AI调用 | low | 2026-11-15 | [操作](operations/review-reference-library-redesign.md) |
| [verify-agent-image-readback](operations/verify-agent-image-readback.md) | 由Ego固定空间采集合成网页截图，经本机只读接口独立回读并实际看图 | low | 2026-11-15 | [操作](operations/verify-agent-image-readback.md) |
| [inspect-library-entry-state](operations/inspect-library-entry-state.md) | 在实际资料库代码的API适配环境核对未登录空状态与AI访问入口，不发起账号或云端变更 | low | 2026-11-15 | [操作](operations/inspect-library-entry-state.md) |
| [install-extension-in-ego](operations/install-extension-in-ego.md) | 在既有Ego任务空间中加载已校验的未打包扩展并核对版本与启用状态 | medium | 2026-11-23 | [操作](operations/install-extension-in-ego.md) |
| [verify-account-library](operations/verify-account-library.md) | 真实账号自动分配空间并验证同步、独立读取与退出重登 | medium | 2026-11-12 | [操作](operations/verify-account-library.md) |
| [verify-deployed-cloud-library](operations/verify-deployed-cloud-library.md) | 运行实际插件代码访问远端Workers/D1/私有R2，区分ChromeAPI适配与原生验收 | medium | 2026-11-11 | [操作](operations/verify-deployed-cloud-library.md) |
| [verify-cloud-sync-integration](operations/verify-cloud-sync-integration.md) | 在ChromeAPI适配环境运行实际插件代码，验证本机workerd的D1和R2、持久队列及只读读取，不冒充正式云上线 | low | 2026-11-11 | [操作](operations/verify-cloud-sync-integration.md) |
| [review-cloud-library-prototype](operations/review-cloud-library-prototype.md) | 在公开合成原型中核验资料检索、待同步隔离、模拟只读连接及撤销，不冒充真实云端或Agent验收 | low | 2026-11-11 | [操作](operations/review-cloud-library-prototype.md) |
| [verify-extension-integration](operations/verify-extension-integration.md) | 在本地合成网页上运行插件实际代码，验证页面交互、IndexedDB与阅读包；不冒充原生扩展安装验收 | low | 2026-11-11 | [操作](operations/verify-extension-integration.md) |
| [review-persistent-annotations](operations/review-persistent-annotations.md) | 在静态原型中核验评注保存刷新、定位变化演示与多页材料导出 | low | 2026-11-11 | [操作](operations/review-persistent-annotations.md) |
| [review-grouped-annotation-history](operations/review-grouped-annotation-history.md) | 核验评注按域名与网页分组、默认折叠与原位展开 | low | 2026-11-20 | [操作](operations/review-grouped-annotation-history.md) |

## 站点级陷阱

暂无单独验证的跨 operation 陷阱；宿主页面样式影响评注标记的已验证现象见当前 operation。
