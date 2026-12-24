---
site: paws
domains:
  - app.paws.rodeo
  - 47.115.228.20
  - 121.43.32.242
  - trycloudflare.com
  - 127.0.0.1
  - localhost
aliases:
  - Paws
  - Happy
  - Goal First 交互稿
  - Paws 功能地图
updated: 2026-12-24
---

# paws

## 平台特征

PC Web 支持同一服务器下切换多个账号。侧栏底部头像菜单提供“切换账号”，当前账号有勾选标记。正式 Web 入口使用 HTTPS 8443 端口。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
| --- | --- | --- | --- | --- |
| [verify-sidebar-bots-fold](operations/verify-sidebar-bots-fold.md) | 核验侧栏 Bots 收起后的头像、空间回收、刷新保持及键盘恢复 | low | 2026-12-24 | [操作](operations/verify-sidebar-bots-fold.md) |
| [verify-image-ops-candidate-entry](operations/verify-image-ops-candidate-entry.md) | 从隔离候选 Web 的 Settings → Skills → image-ops 验证 machine RPC fallback 读取私有图库 | low | 2026-12-22 | [操作](operations/verify-image-ops-candidate-entry.md) |
| [diagnose-bot-template-gallery-layout](operations/diagnose-bot-template-gallery-layout.md) | 在正式 Paws 只读复现 Bot 模板弹窗并判断模板主体是否因宽度塌缩不可见 | low | 2026-12-21 | [操作](operations/diagnose-bot-template-gallery-layout.md) |
| [verify-all-agents-full-access-default](operations/verify-all-agents-full-access-default.md) | 从正式 Web 新建 Codex、Claude Code、Antigravity 会话并核对完全访问，验证 Claude Code sub-agent 继承权限且无需审批 | medium | 2026-12-21 | [操作](operations/verify-all-agents-full-access-default.md) |
| [verify-antigravity-full-access-default](operations/verify-antigravity-full-access-default.md) | 从正式 Web 新建 Antigravity 会话并核对默认完全访问和一次无副作用命令完成 | medium | 2026-12-21 | [操作](operations/verify-antigravity-full-access-default.md) |
| [verify-bot-delete-e2e](operations/verify-bot-delete-e2e.md) | 在正式 Bots 页面创建唯一临时 Bot，完成一条测试线程后删除，并核对线程归档与历史内容保留 | high | 2026-12-21 | [操作](operations/verify-bot-delete-e2e.md) |
| [verify-bot-delete-confirmation](operations/verify-bot-delete-confirmation.md) | 在正式 Bots 页面核对删除范围说明，并在不执行删除的前提下验证取消后 Bot 保留 | medium | 2026-12-21 | [操作](operations/verify-bot-delete-confirmation.md) |
| [verify-composer-split-alignment](operations/verify-composer-split-alignment.md) | 在本地候选 Web 分支比较主对话与右侧侧聊在 Live 与 Draft 状态及拖拽分屏宽度变化下的输入框底线和边距对齐 | low | 2026-12-20 | [操作](operations/verify-composer-split-alignment.md) |
| [verify-settings-overlays](operations/verify-settings-overlays.md) | 无损核对外观浮层、智能体详情和归档筛选 | low | 2026-12-19 | [操作](operations/verify-settings-overlays.md) |
| [verify-staged-delivery-recovery](operations/verify-staged-delivery-recovery.md) | 核验侧聊消息在回执丢失或版本冲突后自动移出待发送队列且不重复投递 | medium | 2026-12-19 | [操作](operations/verify-staged-delivery-recovery.md) |
| [verify-hosted-prototype](operations/verify-hosted-prototype.md) | 在公开链接验证示例操作，并在临时预览设置核对托管状态 | low | 2026-12-17 | [操作](operations/verify-hosted-prototype.md) |
| [verify-session-html-project-tree](operations/verify-session-html-project-tree.md) | 在会话文件区验证项目树交互原型、删除范围和恢复结果 | low | 2026-12-17 | [操作](operations/verify-session-html-project-tree.md) |
| [edit-scheduled-task](operations/edit-scheduled-task.md) | 在 Paws 定时任务管理页修改指定定时任务的任务说明，保持原有计划时间、执行机、模型与 Webhook 配置不变并刷新验证 | medium | 2026-12-16 | [操作](operations/edit-scheduled-task.md) |
| [verify-steward-background](operations/verify-steward-background.md) | 验证切出期间判断是否触发，以及返回后记录与提示的归属 | medium | 2026-12-16 | [操作](operations/verify-steward-background.md) |
| [verify-codex-return-selection](operations/verify-codex-return-selection.md) | 验证模型选择在切换后保留并核对实际回复和恢复原选择 | medium | 2026-12-16 | [操作](operations/verify-codex-return-selection.md) |
| [verify-option-reply-delivery](operations/verify-option-reply-delivery.md) | 核对选项送达、模型续答与刷新保持 | medium | 2026-12-16 | [操作](operations/verify-option-reply-delivery.md) |
| [verify-steward-assignment](operations/verify-steward-assignment.md) | 核对讨论静默、定稿建议、取消和确认后的独立审查 | medium | 2026-12-17 | [操作](operations/verify-steward-assignment.md) |
| [verify-project-global-chat](operations/verify-project-global-chat.md) | 从子目标按原会话返回项目级对话并核对归属和选中态 | low | 2026-12-16 | [操作](operations/verify-project-global-chat.md) |
| [read-interactive-project-book](operations/read-interactive-project-book.md) | 核对授权项目内的 HTML 阅读与影片定位 | low | 2026-12-16 | [操作](operations/read-interactive-project-book.md) |
| [review-project-steward-draft](operations/review-project-steward-draft.md) | 在独立演示中区分样片认可、经验引用、派活与撤销 | low | 2026-12-16 | [操作](operations/review-project-steward-draft.md) |
| [verify-steward-settings-modal](operations/verify-steward-settings-modal.md) | 在原会话打开大总管配置，验证草稿保护、焦点与消息阅读位置 | low | 2026-12-16 | [操作](operations/verify-steward-settings-modal.md) |
| [review-mobile-sidebar-prototype](operations/review-mobile-sidebar-prototype.md) | 验证本地静态稿的会话查找、切换和接续状态 | low | 2026-12-16 | [操作](operations/review-mobile-sidebar-prototype.md) |
| [inspect-steward-model-availability](operations/inspect-steward-model-availability.md) | 只读区分网页已显示的引擎与执行机器实际开放的选择能力 | low | 2026-12-16 | [操作](operations/inspect-steward-model-availability.md) |
| [verify-due-reminder-layout](operations/verify-due-reminder-layout.md) | 在不同侧栏宽度核对标签单行、长标题省略与短标题对齐 | low | 2026-12-15 | [操作](operations/verify-due-reminder-layout.md) |
| [verify-live-side-chat](operations/verify-live-side-chat.md) | 在正式 Web 验证主会话追加消息期间侧聊仍可启动并正确继承历史 | medium | 2026-12-14 | [操作](operations/verify-live-side-chat.md) |
| [verify-session-frame](operations/verify-session-frame.md) | 在桌面正式会话验证两侧拖宽、分享入口和底部或右侧窗格的关闭与恢复 | low | 2026-12-14 | [操作](operations/verify-session-frame.md) |
| [verify-session-snooze](operations/verify-session-snooze.md) | 从侧栏延后指定会话，核对提前恢复、自然到期和清除提醒 | medium | 2026-12-13 | [操作](operations/verify-session-snooze.md) |
| [verify-inherited-tool-payloads](operations/verify-inherited-tool-payloads.md) | 在正式原会话核对内部工具JSON随工作详情折叠且普通附件保持可见 | low | 2026-12-11 | [操作](operations/verify-inherited-tool-payloads.md) |
| [verify-antigravity-independent-session](operations/verify-antigravity-independent-session.md) | 从正式入口实际调用 start_session 并核对子会话模型回复与完成状态 | medium | 2026-12-11 | [操作](operations/verify-antigravity-independent-session.md) |
| [verify-machine-tailscale-upgrade](operations/verify-machine-tailscale-upgrade.md) | 在正式机器详情页确认运行世代、能力入口和手动状态刷新，保留直连开关偏好 | low | 2026-12-10 | [操作](operations/verify-machine-tailscale-upgrade.md) |
| [inspect-lifecycle-action-guard](operations/inspect-lifecycle-action-guard.md) | 从真实会话页核对完成状态、Agent启动确认与共用操作拦截，区分诊断和清理成功 | low | 2026-12-10 | [操作](operations/inspect-lifecycle-action-guard.md) |
| [verify-inherited-history-retention](operations/verify-inherited-history-retention.md) | 通过普通接续、删除原件、冷刷新与真实续聊验证历史和附件独立保留 | medium | 2026-12-10 | [操作](operations/verify-inherited-history-retention.md) |
| [verify-chat-markdown-alert-titles](operations/verify-chat-markdown-alert-titles.md) | 验证自定义提示块标题、标记隐藏与窄屏换行 | low | 2026-12-09 | [操作](operations/verify-chat-markdown-alert-titles.md) |
| [capture-tailscale-components](operations/capture-tailscale-components.md) | 在不改动真实机器设置的情况下提供分支组件截图 | low | 2026-12-09 | [操作](operations/capture-tailscale-components.md) |
| [verify-chat-markdown-headings](operations/verify-chat-markdown-headings.md) | 在正式聊天中验证标题实际字号及发布来源 | low | 2026-12-08 | [操作](operations/verify-chat-markdown-headings.md) |
| [inspect-in-chat-agent-handoff](operations/inspect-in-chat-agent-handoff.md) | 核对当前执行器、手动切换暂存及回复接力入口，不发送业务消息 | low | 2026-12-07 | [操作](operations/inspect-in-chat-agent-handoff.md) |
| [inspect-new-session-model-delay](operations/inspect-new-session-model-delay.md) | 区分页面占位、原生模型发现与重复读取造成的秒级等待 | low | 2026-12-07 | [操作](operations/inspect-new-session-model-delay.md) |
| [verify-agent-starting-state](operations/verify-agent-starting-state.md) | 核验目标 Agent 的启动状态在聊天内容末尾显示且完成后自动收起 | medium | 2026-12-04 | [操作](operations/verify-agent-starting-state.md) |
| [verify-portable-session-fork](operations/verify-portable-session-fork.md) | 从已完成回复分叉并验证冻结历史边界、刷新恢复、真实续聊及精确清理 | medium | 2026-12-04 | [操作](operations/verify-portable-session-fork.md) |
| [verify-reply-agent-relay](operations/verify-reply-agent-relay.md) | 验证双向模型接续与未发送草稿保持 | medium | 2026-12-04 | [操作](operations/verify-reply-agent-relay.md) |
| [verify-activity-summary-flow](operations/verify-activity-summary-flow.md) | 核验Skills和子代理摘要全量显示、滚轮归属及局部状态保留 | low | 2026-12-04 | [操作](operations/verify-activity-summary-flow.md) |
| [verify-encrypted-tool-original](operations/verify-encrypted-tool-original.md) | 证明新执行器实际保存轻量预览与加密原文，并由正式详情完整还原 | medium | 2026-12-04 | [操作](operations/verify-encrypted-tool-original.md) |
| [verify-new-session-after-startup-timeout](operations/verify-new-session-after-startup-timeout.md) | 从正式入口选在线执行机并验证实际回复和会话完成状态。 | medium | 2026-12-14 | [操作](operations/verify-new-session-after-startup-timeout.md) |
| [verify-cli-image-forwarding](operations/verify-cli-image-forwarding.md) | 核对新图从正式输入框到CLI原生请求及模型完成 | medium | 2026-12-04 | [操作](operations/verify-cli-image-forwarding.md) |
| [verify-storage-cleanup-session](operations/verify-storage-cleanup-session.md) | 通过真实机器新会话核对清理阶段后的运行入口、脚本和历史路径 | low | 2026-12-04 | [操作](operations/verify-storage-cleanup-session.md) |
| [verify-bounded-work-history](operations/verify-bounded-work-history.md) | 在候选完整App验证有界工作组、历史分页和组内阅读锚点 | low | 2026-12-04 | [操作](operations/verify-bounded-work-history.md) |
| [verify-association-menu-hover](operations/verify-association-menu-hover.md) | 在原会话和首页核对悬浮变色及移出恢复 | low | 2026-12-04 | [操作](operations/verify-association-menu-hover.md) |
| [inspect-session-duration](operations/inspect-session-duration.md) | 通过实际会话状态和对应执行日志区分诊断、实现、发布验收与后续切换时间 | low | 2026-12-04 | [操作](operations/inspect-session-duration.md) |
| [manage-goal-film-associations](operations/manage-goal-film-associations.md) | 在现有加号管理关联并保留会话与草稿 | medium | 2026-12-03 | [操作](operations/manage-goal-film-associations.md) |
| [diagnose-session-scroll](operations/diagnose-session-scroll.md) | 区分已加载正文滚动、历史分页和重复解密造成的停顿 | low | 2026-12-13 | [操作](operations/diagnose-session-scroll.md) |
| [verify-context-handoff-divider](operations/verify-context-handoff-divider.md) | 用实际组件核验上下文交接条的主题与窄屏边界 | low | 2026-12-09 | [操作](operations/verify-context-handoff-divider.md) |
| [inspect-goal-catalog-search](operations/inspect-goal-catalog-search.md) | 为多项目关联选择核对真实数量、搜索范围与数据完整性 | low | 2026-12-03 | [操作](operations/inspect-goal-catalog-search.md) |
| [verify-motion-collaboration-context](operations/verify-motion-collaboration-context.md) | 核验影片引用保留与实际读取 | medium | 2026-12-03 | [操作](operations/verify-motion-collaboration-context.md) |
| [set-agent-default-permissions](operations/set-agent-default-permissions.md) | 按用户明确要求修改指定智能体的默认权限并读回 | medium | 2026-12-02 | [操作](operations/set-agent-default-permissions.md) |
| [open-existing-motion-project](operations/open-existing-motion-project.md) | 从原会话显式关联同机影片并查看原生画面与时间线 | low | 2026-12-03 | [操作](operations/open-existing-motion-project.md) |
| [verify-agent-switch-defaults](operations/verify-agent-switch-defaults.md) | 验证跨智能体接续与默认权限 | medium | 2026-12-02 | [操作](operations/verify-agent-switch-defaults.md) |
| [inspect-motion-project-binding](operations/inspect-motion-project-binding.md) | 只读核对关联入口、候选列表与影片目录的访问边界 | low | 2026-12-02 | [操作](operations/inspect-motion-project-binding.md) |
| [verify-public-session-share](operations/verify-public-session-share.md) | 在正式入口以合成对话验证草稿、公开正文及撤销结果 | medium | 2026-11-30 | [操作](operations/verify-public-session-share.md) |
| [review-role-management-flow](operations/review-role-management-flow.md) | 核对角色清单与分步新增交互稿 | low | 2026-11-26 | [操作](operations/review-role-management-flow.md) |
| [verify-agent-permission-boundaries](operations/verify-agent-permission-boundaries.md) | 区分页面暂存设置、实际执行器授权与操作系统权限，并验证专属测试文件的明确失败恢复 | medium | 2026-11-29 | [操作](operations/verify-agent-permission-boundaries.md) |
| [review-bots-product-prototype](operations/review-bots-product-prototype.md) | 核验 Bot 管理、记忆及任务异常反馈的静态提案 | low | 2026-11-29 | [操作](operations/review-bots-product-prototype.md) |
| [review-storyboard-report](operations/review-storyboard-report.md) | 在公开研究稿逐幕切换并核对窄屏品牌对照。 | low | 2026-11-29 | [操作](operations/review-storyboard-report.md) |
| [diagnose-startup-transfer](operations/diagnose-startup-transfer.md) | 区分账号进入、页面启动和会话列表传输，记录超时与重试结果 | low | 2026-11-28 | [操作](operations/diagnose-startup-transfer.md) |
| [inspect-desktop-interaction-patterns](operations/inspect-desktop-interaction-patterns.md) | 用代表性真实页面与现有规范对照，区分页面模式差异、规范缺口和实现偏离，不执行保存或发送。 | low | 2026-11-27 | [操作](operations/inspect-desktop-interaction-patterns.md) |
| [inspect-project-canvas-image-performance](operations/inspect-project-canvas-image-performance.md) | 区分素材传输、缩略图生成、重复清单与未请求占位 | low | 2026-11-28 | [操作](operations/inspect-project-canvas-image-performance.md) |
| [inspect-delegation-adoption](operations/inspect-delegation-adoption.md) | 对照子任务结果、父会话工具返回与最终正文，区分交稿、回流和实际采用 | low | 2026-11-27 | [操作](operations/inspect-delegation-adoption.md) |
| [read-scheduled-run-audit](operations/read-scheduled-run-audit.md) | 从任务历史或精确链接核对 Webhook 的已完成运行和存量记录 | low | 2026-11-27 | [操作](operations/read-scheduled-run-audit.md) |
| [verify-composer-frosted-glass](operations/verify-composer-frosted-glass.md) | 在正式会话检查主题毛玻璃、系统偏好、菜单及原偏好恢复 | low | 2026-11-26 | [操作](operations/verify-composer-frosted-glass.md) |
| [review-motion-project-entry-prototype](operations/review-motion-project-entry-prototype.md) | 从添加菜单关联或新建影片工程、保留草稿并打开工作台 | low | 2026-12-03 | [操作](operations/review-motion-project-entry-prototype.md) |
| [verify-floating-chat-composer](operations/verify-floating-chat-composer.md) | 在正式会话验证正文从输入框后滚过、末尾完整可读和输入增高避让 | low | 2026-11-26 | [操作](operations/verify-floating-chat-composer.md) |
| [verify-motion-workbench-roundtrip](operations/verify-motion-workbench-roundtrip.md) | 在完整 App 核对文字编辑、标注回改及原生构建交接 | medium | 2026-11-27 | [操作](operations/verify-motion-workbench-roundtrip.md) |
| [verify-workspace-html-images](operations/verify-workspace-html-images.md) | 从原会话验证动态图片和资源打包修复 | low | 2026-11-26 | [操作](operations/verify-workspace-html-images.md) |
| [verify-isolated-project-canvas](operations/verify-isolated-project-canvas.md) | 在隔离前端与实际项目文件服务验证画布、原生草稿和落盘 | medium | 2026-11-27 | [操作](operations/verify-isolated-project-canvas.md) |
| [review-session-asset-canvas](operations/review-session-asset-canvas.md) | 核验会话标题栏、原输入框与画布的原位关系及回图入板 | low | 2026-11-26 | [操作](operations/review-session-asset-canvas.md) |
| [verify-usage-activity](operations/verify-usage-activity.md) | 在真实使用情况组件验证账号额度范围、日期提示、键盘、展开及窄屏布局 | low | 2026-11-26 | [操作](operations/verify-usage-activity.md) |
| [verify-static-asset-canvas](operations/verify-static-asset-canvas.md) | 核验可平移缩放的素材画布及本机导入保留 | low | 2026-11-27 | [操作](operations/verify-static-asset-canvas.md) |
| [verify-delegation-role-settings](operations/verify-delegation-role-settings.md) | 在隔离完整App验证角色CRUD、草稿保留和原任务详情 | low | 2026-11-26 | [操作](operations/verify-delegation-role-settings.md) |
| [verify-static-image-tabs](operations/verify-static-image-tabs.md) | 核验带内联图片的单文件选项卡、模态放大和窄屏触摸 | low | 2026-11-26 | [操作](operations/verify-static-image-tabs.md) |
| [verify-inline-video-controls](operations/verify-inline-video-controls.md) | 在正式会话核验原视频播放、浏览器自带控件和视频下方展示 | low | 2026-11-26 | [操作](operations/verify-inline-video-controls.md) |
| [verify-static-image-comparison](operations/verify-static-image-comparison.md) | 验证左右对照页的双列布局、分组导航和实际图片放大 | low | 2026-11-26 | [操作](operations/verify-static-image-comparison.md) |
| [read-session-motion-case](operations/read-session-motion-case.md) | 从用户指定的历史会话取得可核对的成片与创作约束，供当前教程引用 | low | 2026-11-26 | [操作](operations/read-session-motion-case.md) |
| [capture-layered-landing](operations/capture-layered-landing.md) | 为连续镜头影片捕获布局稳定、图片完整且可独立抬升的原始网页素材 | low | 2026-11-25 | [操作](operations/capture-layered-landing.md) |
| [inspect-public-landing](operations/inspect-public-landing.md) | 从公开官网确认真实产品品牌、长页区块和素材入口，为后续视觉制作建立事实基线 | low | 2026-11-25 | [操作](operations/inspect-public-landing.md) |
| [verify-workspace-image-preview](operations/verify-workspace-image-preview.md) | 在正式原会话打开图片、重新读取并核对原件下载字节 | low | 2026-11-25 | [操作](operations/verify-workspace-image-preview.md) |
| [verify-cross-agent-delegation](operations/verify-cross-agent-delegation.md) | 通过自然语言委派核对角色路由、原会话回收、历史只读与草稿边界 | medium | 2026-12-16 | [操作](operations/verify-cross-agent-delegation.md) |
| [verify-staged-agent-actions](operations/verify-staged-agent-actions.md) | 核验同聊天往返、并发单胜与失败原文/真实附件持久恢复；独立新建按各次范围记录 | medium | 2026-12-11 | [操作](operations/verify-staged-agent-actions.md) |
| [verify-sent-annotation-review](operations/verify-sent-annotation-review.md) | 在正式会话验证新旧批注的配对、展开、键盘与刷新恢复，并清理本轮测试数据 | medium | 2026-11-25 | [操作](operations/verify-sent-annotation-review.md) |
| [review-cross-agent-delegation-prototype](operations/review-cross-agent-delegation-prototype.md) | 核对原位底稿、对话一次性委派、回流版本与异常恢复，区分静态演示、用户认可和真实执行 | low | 2026-11-25 | [操作](operations/review-cross-agent-delegation-prototype.md) |
| [verify-subagent-activity-group](operations/verify-subagent-activity-group.md) | 区分正式组件、历史分页、真实任务数据和模拟窄屏，验证子代理展示与原详情入口 | low | 2026-11-26 | [操作](operations/verify-subagent-activity-group.md) |
| [verify-thinking-mode](operations/verify-thinking-mode.md) | 在完整候选应用核验分类方法库、原文、草稿保护、关闭回焦和回复引用；区分传输测试与模型效果 | low | 2026-11-25 | [操作](operations/verify-thinking-mode.md) |
| [review-subagent-style-prototype](operations/review-subagent-style-prototype.md) | 在原会话框架内核验子代理列表、悬浮卡、详情与主题状态 | low | 2026-11-26 | [操作](operations/review-subagent-style-prototype.md) |
| [verify-global-session-drag-bounds](operations/verify-global-session-drag-bounds.md) | 在正式版本以真实鼠标确认短浮窗可到达右下边界 | low | 2026-11-25 | [操作](operations/verify-global-session-drag-bounds.md) |
| [verify-tool-detail-dialog](operations/verify-tool-detail-dialog.md) | 用真实导航和详情组件验证紧凑工具详情、权限、长输出和返回上下文 | low | 2026-11-24 | [操作](operations/verify-tool-detail-dialog.md) |
| [record-natural-composer-draft](operations/record-natural-composer-draft.md) | 验证快速滚轮、直接点击推理强度和真实逐字输入，并保留未发送草稿 | low | 2026-11-24 | [操作](operations/record-natural-composer-draft.md) |
| [verify-scheduled-picker-feedback](operations/verify-scheduled-picker-feedback.md) | 核对当前值、悬停、选中及草稿安全退出 | low | 2026-11-24 | [操作](operations/verify-scheduled-picker-feedback.md) |
| [record-starter-project-tutorial](operations/record-starter-project-tutorial.md) | 在正式Paws中通过新建会话创建独立练习目录并验证文件生成 | medium | 2026-11-24 | [操作](operations/record-starter-project-tutorial.md) |
| [inspect-message-annotation-editor](operations/inspect-message-annotation-editor.md) | 在独立页面观察批注输入框点击是否关闭及同文档编辑器数量，清理自身临时条目 | low | 2026-11-24 | [操作](operations/inspect-message-annotation-editor.md) |
| [verify-conversation-anchor-navigation](operations/verify-conversation-anchor-navigation.md) | 在已有会话验证细短线导航、同回合摘要及稳定跳转 | low | 2026-11-24 | [操作](operations/verify-conversation-anchor-navigation.md) |
| [review-thinking-mode-prototype](operations/review-thinking-mode-prototype.md) | 核验已有聊天框架内的思考方式选择、范围、草稿保护、重讲及理解检查 | low | 2026-11-25 | [操作](operations/review-thinking-mode-prototype.md) |
| [verify-native-scheduled-tasks](operations/verify-native-scheduled-tasks.md) | 从管理页面创建定时任务，核对实际执行、浏览器结果与普通追问 | medium | 2026-11-24 | [操作](operations/verify-native-scheduled-tasks.md) |
| [inspect-bots-routine-entry](operations/inspect-bots-routine-entry.md) | 核对正式 Bots 的例行任务入口、计划周期、时间和时区，不保存或触发任务 | low | 2026-11-23 | [操作](operations/inspect-bots-routine-entry.md) |
| [verify-antigravity-chat](operations/verify-antigravity-chat.md) | 通过真实新建和连续追问，区分 CLI 执行故障与权限切换限制 | medium | 2026-11-23 | [操作](operations/verify-antigravity-chat.md) |
| [inspect-skill-call-display](operations/inspect-skill-call-display.md) | 从指定会话核对技能读取、原生调用及能力中心可用目录，结合原始工具类型定位展示差异 | low | 2026-11-24 | [操作](operations/inspect-skill-call-display.md) |
| [delete-today-test-sessions](operations/delete-today-test-sessions.md) | 按当日分组和正文核对精确删除测试会话 | high | 2026-12-17 | [操作](operations/delete-today-test-sessions.md) |
| [inspect-project-conversation-open-speed](operations/inspect-project-conversation-open-speed.md) | 区分项目入口、首次历史目录、缓存展开和已有会话正文的真实耗时 | low | 2026-11-22 | [操作](operations/inspect-project-conversation-open-speed.md) |
| [verify-project-session-navigation](operations/verify-project-session-navigation.md) | 从正式项目工作区验证紧凑目录、折叠记忆、显式完整历史与会话返回。 | medium | 2026-11-22 | [操作](operations/verify-project-session-navigation.md) |
| [verify-cli-machine-upgrade](operations/verify-cli-machine-upgrade.md) | 从正式新会话验证指定执行机升级后模型、强度和Fast真实采用 | medium | 2026-12-15 | [操作](operations/verify-cli-machine-upgrade.md) |
| [review-project-session-navigator](operations/review-project-session-navigator.md) | 核验分组路径、计数、待处理、草稿与新建范围 | low | 2026-11-22 | [操作](operations/review-project-session-navigator.md) |
| [verify-indexeddb-migration](operations/verify-indexeddb-migration.md) | 验证Web持久层在localStorage满额时仍可导入草稿并恢复大文本，不操作正式账号数据 | medium | 2026-11-22 | [操作](operations/verify-indexeddb-migration.md) |
| [verify-global-session-reminder](operations/verify-global-session-reminder.md) | 在隔离完整App验证OFF提醒与待查看结果入口 | low | 2026-11-22 | [操作](operations/verify-global-session-reminder.md) |
| [inspect-agent-defaults](operations/inspect-agent-defaults.md) | 区分默认设置、旧草稿与执行端实际参数 | medium | 2026-12-16 | [操作](operations/inspect-agent-defaults.md) |
| [continue-unavailable-session](operations/continue-unavailable-session.md) | 以可读历史新建接续 | medium | 2026-11-20 | [操作](operations/continue-unavailable-session.md) |
| [inspect-file-viewer-entries](operations/inspect-file-viewer-entries.md) | 审计桌面文件查看器入口 | low | 2026-11-20 | [操作](operations/inspect-file-viewer-entries.md) |
| [verify-file-picker-handoff](operations/verify-file-picker-handoff.md) | 验证桌面文件入口统一三栏 | low | 2026-11-20 | [操作](operations/verify-file-picker-handoff.md) |
| [verify-session-steward](operations/verify-session-steward.md) | 核验网页总管跨会话读取控制与恢复 | medium | 2026-11-20 | [操作](operations/verify-session-steward.md) |
| [verify-fast-new-session](operations/verify-fast-new-session.md) | 在正式新建页开启 Fast 并验证模型回复与上下文连续 | medium | 2026-11-22 | [操作](operations/verify-fast-new-session.md) |
| [inspect-execution-error](operations/inspect-execution-error.md) | 从目标会话正文和状态定位执行失败阶段 | low | 2026-12-13 | [操作](operations/inspect-execution-error.md) |
| [inspect-structured-reply-tags](operations/inspect-structured-reply-tags.md) | 区分正文标签与原生思考或压缩事件 | low | 2026-11-24 | [操作](operations/inspect-structured-reply-tags.md) |
| [verify-goal-retrospective](operations/verify-goal-retrospective.md) | 在隔离完整App核对待判断优先、任务范围和原档案写回 | medium | 2026-11-20 | [操作](operations/verify-goal-retrospective.md) |
| [open-session-owned-workspace](operations/open-session-owned-workspace.md) | 验证稳定任务身份恢复原归档项目入口 | low | 2026-11-20 | [操作](operations/open-session-owned-workspace.md) |
| [verify-global-session-float](operations/verify-global-session-float.md) | 在完整隔离App验证开关拖动和跨会话保留 | low | 2026-11-20 | [操作](operations/verify-global-session-float.md) |
| [verify-session-delete-confirmation](operations/verify-session-delete-confirmation.md) | 在隔离完整页面核对当前行附近仅有取消与删除的确认浮层 | low | 2026-11-20 | [操作](operations/verify-session-delete-confirmation.md) |
| [verify-popover-dismiss](operations/verify-popover-dismiss.md) | 在真实RNWeb组件核验内部保留、触发器切换和跨区域外部关闭 | low | 2026-11-20 | [操作](operations/verify-popover-dismiss.md) |
| [verify-project-github-link](operations/verify-project-github-link.md) | 核对结构化仓库字段、标题入口、显示隐藏及实际跳转 | low | 2026-11-20 | [操作](operations/verify-project-github-link.md) |
| [verify-new-session-effort](operations/verify-new-session-effort.md) | 区分输入框显示、草稿持久化及首条消息实际执行参数 | medium | 2026-11-20 | [操作](operations/verify-new-session-effort.md) |
| [verify-coding-agent-manager](operations/verify-coding-agent-manager.md) | 核验按电脑配置的编程Agent与品牌轮换 | low | 2026-12-22 | [操作](operations/verify-coding-agent-manager.md) |
| [verify-cross-agent-continuation](operations/verify-cross-agent-continuation.md) | 核验跨Agent旧历史、同根工具原件往返、审批及clear隔离 | medium | 2026-11-29 | [操作](operations/verify-cross-agent-continuation.md) |
| [verify-global-session-monitor](operations/verify-global-session-monitor.md) | 核验真实项目页全局会话与状态联动 | low | 2026-11-19 | [操作](operations/verify-global-session-monitor.md) |
| [review-global-session-prototype](operations/review-global-session-prototype.md) | 核验截图复原的全局会话入口与项目状态交互稿 | low | 2026-11-19 | [操作](operations/review-global-session-prototype.md) |
| [verify-global-conversation-card](operations/verify-global-conversation-card.md) | 在完整隔离App核验全局卡片视觉与导航 | low | 2026-11-19 | [操作](operations/verify-global-conversation-card.md) |
| [review-conversation-first-mobile](operations/review-conversation-first-mobile.md) | 核验会话优先移动静态稿的真实底稿、菜单与草稿连续性 | low | 2026-11-19 | [操作](operations/review-conversation-first-mobile.md) |
| [review-discussion-composer](operations/review-discussion-composer.md) | 从真实输入框采样，核对紧凑讨论开关与原版、状态和窄屏适配 | low | 2026-11-19 | [操作](operations/review-discussion-composer.md) |
| [inspect-task-card-selection](operations/inspect-task-card-selection.md) | 区分点击联动修复与固定展开布局，并用真实已有会话核对导航和列宽 | low | 2026-11-19 | [操作](operations/inspect-task-card-selection.md) |
| [verify-new-session-send](operations/verify-new-session-send.md) | 区分当前发送链路故障与历史启动中断恢复记录 | medium | 2026-11-19 | [操作](operations/verify-new-session-send.md) |
| [open-chat-external-file](operations/open-chat-external-file.md) | 从已加载的会话点击完整文件路径并确认独立只读查看页显示真实正文 | low | 2026-11-20 | [操作](operations/open-chat-external-file.md) |
| [verify-bots-route-continuity](operations/verify-bots-route-continuity.md) | 验证真实Web导航下工作区保留，区分合成运行时与生产电脑画面 | low | 2026-11-16 | [操作](operations/verify-bots-route-continuity.md) |
| [verify-bots-screen-embedded](operations/verify-bots-screen-embedded.md) | 验证源码嵌入电脑的画面与控制栏 | medium | 2026-11-17 | [操作](operations/verify-bots-screen-embedded.md) |
| [verify-source-bots-release](operations/verify-source-bots-release.md) | 核验正式Bots源码挂载与历史连续 | medium | 2026-11-15 | [操作](operations/verify-source-bots-release.md) |
| [set-current-bot-notifications](operations/set-current-bot-notifications.md) | 在用户明确委托后，仅调整当前Bot的完成通知，避免发送时自动申请通知 | medium | 2026-11-16 | [操作](operations/set-current-bot-notifications.md) |
| [inspect-session-project-binding](operations/inspect-session-project-binding.md) | 区分独立会话卡片与Goal First项目绑定，并核对父子会话的实际归属 | low | 2026-12-03 | [操作](operations/inspect-session-project-binding.md) |
| [verify-project-favorite-shortcuts](operations/verify-project-favorite-shortcuts.md) | 在隔离完整App验证项目与子项目收藏展示、切换保留、同步更新及桌面溢出与键盘提示 | low | 2026-11-14 | [操作](operations/verify-project-favorite-shortcuts.md) |
| [verify-bots-rakazo](operations/verify-bots-rakazo.md) | 在隔离完整App核验Bots入口、原生对话、历史和独立账号 | medium | 2026-11-14 | [操作](operations/verify-bots-rakazo.md) |
| [verify-session-switch-latest](operations/verify-session-switch-latest.md) | 验证跨会话定位最新与同会话阅读恢复的边界 | low | 2026-11-14 | [操作](operations/verify-session-switch-latest.md) |
| [verify-composer-context-picker](operations/verify-composer-context-picker.md) | 在受控真实组件中核验 @ 和加号共用分类内容选择 | low | 2026-11-14 | [操作](operations/verify-composer-context-picker.md) |
| [verify-personal-computer](operations/verify-personal-computer.md) | 在完整隔离App验证电脑画面、控制权和原对话恢复 | medium | 2026-11-14 | [操作](operations/verify-personal-computer.md) |
| [verify-task-state-controls](operations/verify-task-state-controls.md) | 在隔离完整App验证手动状态写回、冲突和关联会话执行反馈 | medium | 2026-11-13 | [操作](operations/verify-task-state-controls.md) |
| [verify-personal-conversation](operations/verify-personal-conversation.md) | 确认个人助理入口、左右聊天、资料保存与普通列表隔离 | medium | 2026-11-13 | [操作](operations/verify-personal-conversation.md) |
| [inspect-agent-entry-placement](operations/inspect-agent-entry-placement.md) | 区分新建会话下的固定入口、会话清单与模型选择入口 | low | 2026-11-13 | [操作](operations/inspect-agent-entry-placement.md) |
| [verify-session-recency](operations/verify-session-recency.md) | 区分对话活动、执行器心跳和历史重放，核对跨刷新及继续后的日期与顺序 | low | 2026-11-13 | [操作](operations/verify-session-recency.md) |
| [verify-private-evidence-report](operations/verify-private-evidence-report.md) | 验证内嵌原图与视频的离线研究报告、筛选、复制、下载恢复和响应式阅读 | low | 2026-11-13 | [操作](operations/verify-private-evidence-report.md) |
| [open-local-markdown-from-preview](operations/open-local-markdown-from-preview.md) | 预览禁用本地路径点击时，通过现有文件跳转入口打开真实本机Markdown | low | 2026-11-13 | [操作](operations/open-local-markdown-from-preview.md) |
| [verify-project-conversation-controls](operations/verify-project-conversation-controls.md) | 在隔离完整App核验全局对话复用、关闭、归档删除及历史切回 | medium | 2026-11-19 | [操作](operations/verify-project-conversation-controls.md) |
| [deselect-task-to-global](operations/deselect-task-to-global.md) | 在现有项目工作区再次点击已选Task，恢复全局文件树与会话并检查返回和草稿连续性 | low | 2026-11-13 | [操作](operations/deselect-task-to-global.md) |
| [organize-project-library](operations/organize-project-library.md) | 在隔离完整App验证本地项目整理及宽窄布局 | medium | 2026-11-13 | [操作](operations/organize-project-library.md) |
| [verify-project-gallery-layout](operations/verify-project-gallery-layout.md) | 在隔离组件页面核验上图下文、等宽网格及卡片选择 | low | 2026-11-12 | [操作](operations/verify-project-gallery-layout.md) |
| [verify-desktop-navigation](operations/verify-desktop-navigation.md) | 验证顶部历史、侧栏模式、空间回收及小窗口可达性 | low | 2026-12-24 | [操作](operations/verify-desktop-navigation.md) |
| [inspect-real-chat-performance](operations/inspect-real-chat-performance.md) | 在真实长会话核验缓存分页、锚点目录和工具展开 | low | 2026-11-11 | [操作](operations/inspect-real-chat-performance.md) |
| [verify-execution-queue-recovery](operations/verify-execution-queue-recovery.md) | 从正式页面验证指定机器新会话出队、工具执行、模型回复与当前会话完成状态 | medium | 2026-11-12 | [操作](operations/verify-execution-queue-recovery.md) |
| [verify-empty-session-state](operations/verify-empty-session-state.md) | 用真实组件在一致条件下核对宽屏与窄屏空状态 | low | 2026-11-13 | [操作](operations/verify-empty-session-state.md) |
| [review-mobile-project-workspace](operations/review-mobile-project-workspace.md) | 分别核验正式移动Web、原生源码边界和手机设计稿的导航与连续性 | low | 2026-11-11 | [操作](operations/review-mobile-project-workspace.md) |
| [verify-magpie-panel](operations/verify-magpie-panel.md) | 验证账号额度、设备作用域和单次操作结果 | low | 2026-11-11 | [操作](operations/verify-magpie-panel.md) |
| [verify-device-environment-management](operations/verify-device-environment-management.md) | 在受控组件页面验证详情目标、取消及单次删除和窄屏可达性 | low | 2026-11-11 | [操作](operations/verify-device-environment-management.md) |
| [remove-offline-test-machines](operations/remove-offline-test-machines.md) | 区分验收遗留设备与真实机器并保留会话历史 | high | 2026-11-11 | [操作](operations/remove-offline-test-machines.md) |
| [verify-markdown-file-annotations](operations/verify-markdown-file-annotations.md) | 在隔离完整 App 中选中已保存 Markdown 段落、填写批注、累积多条并展示汇总 | low | 2026-11-11 | [操作](operations/verify-markdown-file-annotations.md) |
| [verify-chat-list-comparison](operations/verify-chat-list-comparison.md) | 比较原版与候选虚拟列表的渲染、锚点和历史插入 | low | 2026-11-11 | [操作](operations/verify-chat-list-comparison.md) |
| [verify-project-goals-workspace](operations/verify-project-goals-workspace.md) | 核验项目层级、真实文件三栏、会话复用与人工产物确认 | medium | 2026-11-12 | [操作](operations/verify-project-goals-workspace.md) |
| [review-project-goals-workspace](operations/review-project-goals-workspace.md) | 在隔离完整App核对项目层级、任务文件、历史连续性及深色主题交互 | low | 2026-11-11 | [操作](operations/review-project-goals-workspace.md) |
| [verify-codex-unified-session-settings](operations/verify-codex-unified-session-settings.md) | 在隔离会话核验模型与推理强度设置 | low | 2026-11-12 | [操作](operations/verify-codex-unified-session-settings.md) |
| [review-codex-mode-design](operations/review-codex-mode-design.md) | 在脱敏设计稿核对模型及推理选项 | low | 2026-11-20 | [操作](operations/review-codex-mode-design.md) |
| [verify-composer-mode-controls](operations/verify-composer-mode-controls.md) | 在隔离 Paws 验证模型与推理强度设置 | low | 2026-11-27 | [操作](operations/verify-composer-mode-controls.md) |
| [verify-composer-public-preview](operations/verify-composer-public-preview.md) | 确认隔离附件演示可由用户访问 | low | 2026-11-10 | [操作](operations/verify-composer-public-preview.md) |
| [verify-composer-attachments](operations/verify-composer-attachments.md) | 比较文件拖放、选择器和附件往返 | low | 2026-11-10 | [操作](operations/verify-composer-attachments.md) |
| [resume-restored-session](operations/resume-restored-session.md) | 恢复同一会话的执行器并以一次有限消息验证上下文和完成状态 | medium | 2026-11-29 | [操作](operations/resume-restored-session.md) |
| [open-session-file-panel](operations/open-session-file-panel.md) | 从用户提供的会话链接打开文件面板并确认工作目录已列出 | low | 2026-11-09 | [操作](operations/open-session-file-panel.md) |
| [verify-artifact-history](operations/verify-artifact-history.md) | 在隔离完整App验证两格式真实版本与冻结依赖 | medium | 2026-11-08 | [操作](operations/verify-artifact-history.md) |
| [verify-file-workspace-integration](operations/verify-file-workspace-integration.md) | 在隔离完整Paws中核对实际文件读写、草稿、预览及模型完成刷新 | medium | 2026-11-07 | [操作](operations/verify-file-workspace-integration.md) |
| [review-file-workspace](operations/review-file-workspace.md) | 在现有外壳核对目录、文档与HTML并排预览及公开静态交付 | low | 2026-11-07 | [操作](operations/review-file-workspace.md) |
| [verify-session-folder-read](operations/verify-session-folder-read.md) | 从正式会话能力中心确认工作目录列表和文件内容可读取 | low | 2026-11-25 | [操作](operations/verify-session-folder-read.md) |
| [verify-goal-board-integration](operations/verify-goal-board-integration.md) | 在隔离完整App核验Goal First任务与原件 | low | 2026-11-08 | [操作](operations/verify-goal-board-integration.md) |
| [review-mobile-goal-workspace](operations/review-mobile-goal-workspace.md) | 核验静态手机目标工作流、真实只读快照和公开示例交付 | low | 2026-11-06 | [操作](operations/review-mobile-goal-workspace.md) |
| [review-pc-web-redesign](operations/review-pc-web-redesign.md) | 在功能契约不变时核对新桌面组织、交互状态和静态交付 | low | 2026-11-07 | [操作](operations/review-pc-web-redesign.md) |
| [verify-realtime-send-recovery](operations/verify-realtime-send-recovery.md) | 在实时连接故障恢复后验证新会话真实收发与完成状态 | medium | 2026-11-04 | [操作](operations/verify-realtime-send-recovery.md) |
| [capture-interactive-baseline](operations/capture-interactive-baseline.md) | 通过真实只读操作采样页面状态，并验证由真实 DOM 恢复的脱敏静态交互路径 | low | 2026-11-03 | [操作](operations/capture-interactive-baseline.md) |
| [review-capability-map](operations/review-capability-map.md) | 检索分类、追溯源码并核对公开目录交付 | low | 2026-11-03 | [操作](operations/review-capability-map.md) |
| [verify-production-release](operations/verify-production-release.md) | 确认正式入口渲染且版本对应已发布提交 | low | 2026-12-22 | [操作](operations/verify-production-release.md) |
| [verify-independent-session-cards](operations/verify-independent-session-cards.md) | 在隔离页面用实际解析器和卡片验证双任务状态更新及准确跳转 | low | 2026-10-22 | [操作](operations/verify-independent-session-cards.md) |
| [verify-message-annotations](operations/verify-message-annotations.md) | 在隔离完整页面验证原文选区、评论编辑、刷新恢复和实际批量提交 | low | 2026-10-19 | [操作](operations/verify-message-annotations.md) |
| [verify-machine-storage-access](operations/verify-machine-storage-access.md) | 从真实页面新建目标机器会话并验证迁移目录后台读取、模型回复和完成状态 | low | 2026-11-25 | [操作](operations/verify-machine-storage-access.md) |
| [inspect-task-workbench](operations/inspect-task-workbench.md) | 在原型核对目标对齐、任务文件和运行反馈 | low | 2026-11-11 | [操作](operations/inspect-task-workbench.md) |
| [review-goal-task-prototype](operations/review-goal-task-prototype.md) | 用真实浏览器比较目标任务布局并核对公开静态预览 | low | 2026-11-18 | [操作](operations/review-goal-task-prototype.md) |
| [inspect-goal-task-display](operations/inspect-goal-task-display.md) | 核对目标任务在正文、Skills 与能力中心中的实际呈现 | low | 2026-10-17 | [操作](operations/inspect-goal-task-display.md) |
| [mermaid-component-output](operations/mermaid-component-output.md) | 用 Happy 实际 Mermaid 组件核验给定源码的分组、编号、证据标签和主题显示 | low | 2026-10-17 | [操作](operations/mermaid-component-output.md) |
| session-history | 核对账号并浏览会话历史 | low | 2026-12-04 | [操作](operations/session-history.md) |

## 站点级陷阱

错误账号打开会话链接也可能显示“会话已被删除”。此提示不能单独证明数据已删除；应先核对账号和服务器，再在用户授权下切换到目标账号重新打开链接。
