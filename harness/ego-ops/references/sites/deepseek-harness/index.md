---
site: deepseek-harness
domains:
  - 127.0.0.1
  - dsh.paws.rodeo
aliases:
  - DeepSeek Harness
updated: 2026-11-23
---

# deepseek-harness

## 平台特征

Harness 页面使用侧栏全局面板导航，插件可注册自己的主内容区。全新隔离环境可能依次出现预览提示与开始使用对话框；模态框关闭后才能操作后面的导航。界面语言随当前 Harness 偏好切换，本轮中英文均实际显示。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [install-and-verify-market-plugin](operations/install-and-verify-market-plugin.md) | 核对真实市场版本、固定 Git 提交和启用后的入口 | medium | 2026-11-23 | [操作](operations/install-and-verify-market-plugin.md) |
| [verify-existing-task-workspace-after-upgrade](operations/verify-existing-task-workspace-after-upgrade.md) | 在原公网入口核对升级后的实际前端资源、任务归属和原生对话恢复 | low | 2026-11-20 | [操作](operations/verify-existing-task-workspace-after-upgrade.md) |
| [verify-host-theme-workspace](operations/verify-host-theme-workspace.md) | 在真实云端核对普通和照片背景下的明暗主题、消息及输入可读性 | medium | 2026-11-13 | [操作](operations/verify-host-theme-workspace.md) |
| [verify-workspace-library-and-drafts](operations/verify-workspace-library-and-drafts.md) | 验证项目整理可恢复、任务选择无会话副作用及原生历史切换保留草稿 | medium | 2026-11-13 | [操作](operations/verify-workspace-library-and-drafts.md) |
| [inspect-project-task-layout](operations/inspect-project-task-layout.md) | 只读采样项目画廊与跨子项目任务网格 | low | 2026-11-10 | [操作](operations/inspect-project-task-layout.md) |
| [verify-blank-task-conversation](operations/verify-blank-task-conversation.md) | 确认真实任务目录的新建对话可编辑、无自动执行，并在刷新后恢复 | medium | 2026-11-10 | [操作](operations/verify-blank-task-conversation.md) |
| [browse-task-files](operations/browse-task-files.md) | 从任务卡片浏览真实目录及文字图片，保留任务说明与原执行边界 | low | 2026-11-09 | [操作](operations/browse-task-files.md) |
| [verify-project-task-board](operations/verify-project-task-board.md) | 从真实项目打开分阶段任务卡片、详情与原主对话，确认查看不会启动任务且输入区无项目横幅 | low | 2026-11-09 | [操作](operations/verify-project-task-board.md) |
| [diagnose-web-load-performance](operations/diagnose-web-load-performance.md) | 区分源站响应、入口链路、大插件包传输与缓存行为 | low | 2026-11-08 | [操作](operations/diagnose-web-load-performance.md) |
| [goal-first-project-dialogue](operations/goal-first-project-dialogue.md) | 在隔离环境验证真实目标对话及明确授权的首阶段任务，保留后续阶段待开始 | medium | 2026-11-08 | [操作](operations/goal-first-project-dialogue.md) |
| [verify-desktop-design-studio-activation](operations/verify-desktop-design-studio-activation.md) | 验证桌面配置的设计插件激活与预览 | medium | 2026-11-08 | [操作](operations/verify-desktop-design-studio-activation.md) |
| [verify-event-only-web-profile](operations/verify-event-only-web-profile.md) | 验证保留普通Bash的事件式执行、取消、超时与历史恢复 | medium | 2026-11-08 | [操作](operations/verify-event-only-web-profile.md) |
| [verify-removable-volume-workspace](operations/verify-removable-volume-workspace.md) | 在用户授权后验证后台与网页可访问同一外盘工作区并完成实际文件读写 | medium | 2026-11-08 | [操作](operations/verify-removable-volume-workspace.md) |
| [verify-design-studio-feedback-history](operations/verify-design-studio-feedback-history.md) | 在隔离实例走通HTML预览、元素与区域反馈、真实模型修改及版本恢复 | medium | 2026-11-08 | [操作](operations/verify-design-studio-feedback-history.md) |
| [verify-web-workspace-model-approval](operations/verify-web-workspace-model-approval.md) | 在隔离Web实例验证模型读写、网页审批和刷新重启后的会话恢复 | medium | 2026-11-08 | [操作](operations/verify-web-workspace-model-approval.md) |
| [goal-first-sources-covers](operations/goal-first-sources-covers.md) | 在Goal First项目页读取多个资料库并验证持久保存与项目封面 | medium | 2026-11-09 | [操作](operations/goal-first-sources-covers.md) |
| [goal-first-project-tasks](operations/goal-first-project-tasks.md) | 在已安装Goal First插件的Harness中按项目查看目标、任务与交付说明，并创建带上下文的独立会话 | medium | 2026-11-09 | [操作](operations/goal-first-project-tasks.md) |

## 站点级陷阱

启动后的模态提示可能晚于初始导航出现。控件存在但无法接收输入时先重新观察弹窗，不盲点或绕过遮挡。
