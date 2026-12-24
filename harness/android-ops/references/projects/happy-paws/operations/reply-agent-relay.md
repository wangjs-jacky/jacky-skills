---
project: happy-paws
operation: reply-agent-relay
status: partial
last_verified: null
---

# 回复旁的一键跨 Agent 接力

复用已有上下文交接、独立恢复副本、durable submission 与 ACK 去重；点击目标直接提交专用消息，短展示文案通过 spawner 普通发送、deferred seal 与持久恢复保持。来源必须是最新可写且已完成的回复；运行、审批、队列、离线、历史窗口及手动切换均不应触发。

执行 session 切换会重建原生输入框，不调用 clearMessage 仍不足以保持正在输入的草稿。采用逻辑会话 mounted owner 的临时 store，接力开始后同步记录每次文本变更并共享附件选择，新执行 session 初始化及保存携带文本。Web 既有附件草稿须同步更新，否则失败后删除附件再重开会复活，或目标重开会丢失；这两条由真实 Web hook 回归保护。内存作用域只在当前逻辑会话中存活，不声称新增原生附件持久化。

2026-12-04实现与独立续测：12文件/502项、类型、Web/Android development export与独立代码审查通过。PR预览固定manifest、meta、测试合并来源及实际主包SHA-256一致；无native、图标、权限、包名/channel/runtime改动，不需因此重建APK。

2026-12-04获本任务候选前端例外后，完整Web连接既有服务，在在线Mac mini完成Codex→AGY→Codex三轮真实回复。较早口令、短气泡、最新回复的其他Agent图标、未提交正文/TXT跨两次交接、反向点击后新增正文、刷新当前执行者及草稿均通过；390px窄屏Web无溢出且按钮实际命中。正常页面删除后三对象逐个404，专属cwd无执行进程，候选认证清除且正式登录保持，任务空间及本地前端服务已停止。

以上是Web与模型链路结果。无ADB连接设备，Android原生点按、OTA下载/重载及用户当前手机仍未验，保持partial/null。Claude当前环境被声明可用，灰色禁用分支只有组件证据；真实两底层RPC同时派发竞争未测。精确测试与制品回执沿工程 docs/validation/reply-agent-relay.md 及 test-results/reply-agent-relay/qa-20261204.json；不把浏览器窄屏当真机。

2026-12-04合并后：正常绑定已核对head的squash合并完成，既有production CI发布Android共享JS更新；固定manifest/meta的来源、Update ID与实际主包SHA-256/MD5均一致，production latest在单次取证时与固定版本字节相同。没有原生依赖/runtime变化，无需因此重建APK；无连接设备，仍不宣称手机下载或加载，保持partial/null。精确合并、run、stamp和哈希只归原任务私有回执的merge.productionOTA。

合并后的独立源码整合审查发现另一功能的边界：App已将带冻结历史证明的portableFork纳入可交接范围，daemon的原有forkedFromMessageId校验仍要求portableContextBoundary；AGY按消息分叉后的再次接力有被拒绝的兼容风险。此为静态审查发现，普通未分叉接力不受该guard影响；本次没有修改或激活CLI，不将其记为已修复或实机复现。

2026-12-04正式Web已复验普通Codex→AGY→Codex三轮，完整刷新后的三轮历史、当前执行者、草稿与附件主动移除结果正确；专属三对象逐个404且目录无执行进程，原目录及正式登录保持。此补验不扩大到原生手机或按消息分叉后的接力；唯一事实继续在原任务回执merge.productionBrowser。
