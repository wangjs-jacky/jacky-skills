---
project: happy-paws
operation: composer-add-menu-scroll
status: partial
last_verified: null
---

# Android 加号菜单滚动与推荐密度

2026-11-28，用户反馈加号添加菜单滚动穿透、对话推荐过长。旧代码让原生 Host 返回 Fragment，菜单绝对定位绘制在输入框祖先边界之外。真实 API36 组件 fixture 已复现：菜单内部上滑不动，背景 offset 反而增加约 277dp；不能把单纯 nestedScrollEnabled 当作命中区域修复。

Android 平台 Host 对显式加号复用既有 NativeComposerSelectorSheet，把触摸留在原生窗口；@ 仍用原输入路径，避免失去输入焦点。本次不修复 @ 内联浮层的祖先命中区域。初版Android空查询只推荐两条，是对用户“两行可见”的误解；后续澄清应保留最近5–10条并统一滚动。本轮修正版保留10条、首屏约两行，非空查询继续遍历完整已加载集合，Web/iOS策略保留。共享 JS 与 Android 平台文件，无新原生依赖/权限/runtime，不需要重建 APK。

109 项相关测试、7 项 runtime 契约、4 项 publisher 测试及类型检查通过；独立代码评审无 Critical/Important。独立 API36 / 411dp 组件 fixture 通过：面板滚动与边界手势背景始终为 0、两条会话完整、引用/草稿、真实附件来源浮层、Back/外点/重开及 @ 输入均已验；独立交互复核通过。20 秒 H.264 录像与截图已通过私人 Happy 成功发送，手机播放未确认。首轮完整App未验；后续正式完整App模拟器已补验，系统文件选择、用户手机/iOS仍未验。PR961已正常合并，preview/runtime24及production/runtime25固定清单/meta/来源/实际主包hash与Android Sheet标记均通过，首轮发布核验时production latest一致。Web次入口兼容补修PR962已合并；主入口guest资源异常后，用户明确授权的一次正常重启已执行，真实guest/SSH/HTTPS恢复已验，原Web CI attempt2已完整恢复并通过主/次精确版本、HTML缓存头及资源路由核验；原Ego空间归属检查失败已停止，恢复后浏览器点击未验，手机仍分开验收。用户手机未验，不把组件 fixture 或制品核验当作真机加载。

唯一工程报告为 happy 仓库 `docs/validation/android-add-menu-scroll.md`；精确源码、媒体、CI与发行回执沿 Release OPS 本机同任务记录。复用方法见[原生交互验收](../../../general/operations/verify-native-data.md)。

## 2026-11-29 完整正式 App 模拟器补验

用户明确要求后，独立API36/arm64模拟器使用正式APK、后继当前production/runtime25 OTA及已有保护账号正常恢复登录，在已有长对话验证两条完整推荐；正常竖屏内容恰好放下，不能把无overflow的手势当作已证明内容滚动。额外短窗口实际制造overflow，整个分组上移303px、两条推荐完整可达并回顶；上下边界继续滑动后，关闭菜单的背景整个App区域逐字节相同。草稿、型号、Back/外点/重开通过，测试草稿恢复为空。独立截图/像素/视频复核PASS。

设备实际更新成功启动1→2、失败0，区别于只下载或READY；精确APK/OTA与私有媒体沿同一Release OPS记录所指唯一报告。最终22.733秒H264/CFR30完整解码通过并通过Happy交付；任务独占AVD及账号本地副本已清理，原有模拟器、保护账号、服务器数据保留。没有新模型消息、源码修改、发布或服务器操作。整体仍保留partial/null，实体手机未验；完整App的@连续输入、系统文件上传与iOS不在本轮补验范围。

## 当前需求更正

用户明确指的是首屏可见行数，不是列表数据上限。旧版两条通过的fixture/完整App验收只证明当时实现的技术行为，不能证明更正目标完成。修正版已实现最近10条、按前置分组+两条会话计算首屏高度、预留会话预算且保留一个整体ScrollView；18项定向回归、类型、7契约及独立评审通过。正常PR合并、精确CI/双OTA制品与Web主次通过；后继正式完整App/API36实启动的新更新已验证首屏两行、整体滚动到第10条/引用、上下边界背景像素不变和草稿/型号保留。媒体与独占AVD清理沿同一发行记录，实体手机未验，整体仍partial/null。

修正版最终媒体已私人交付，76.466秒CFR30全片解码通过；父代理核对原生关键画面及10个Case，独占AVD和本地登录副本已清理，恢复空草稿/无引用。实体手机仍未验，partial/null不变。
