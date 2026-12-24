---
site: opendesign
domains:
  - 127.0.0.1
  - ba-opendesign.paws.rodeo
aliases:
  - OpenDesign
updated: 2026-11-09
---

# opendesign

## 平台特征

Web 客户端可连接另一台设备上的 daemon；首次设置的 Local AI / 本地 AI 列出的是服务端可执行的 CLI。首页包含创作输入框与 Agent/模型选择，浏览器可使用各自的界面语言。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [inspect-remote-editor-target](operations/inspect-remote-editor-target.md) | 确认自托管页面给出的客户端编辑器链接、SSH别名与项目目录一致 | low | 2026-11-09 | [操作](operations/inspect-remote-editor-target.md) |
| [delete-local-project](operations/delete-local-project.md) | 在获得明确目标授权后删除本地项目，确认服务端删除与刷新后列表一致 | high | 2026-11-09 | [操作](operations/delete-local-project.md) |
| [verify-browser-resource-cache](operations/verify-browser-resource-cache.md) | 区分静态缓存、页面加载与动态业务就绪，并验证预览和实时连接 | low | 2026-11-09 | [操作](operations/verify-browser-resource-cache.md) |
| [restore-generated-html-history](operations/restore-generated-html-history.md) | 在原生历史面板预览 AI 快照并恢复，保留全部历史且核对恢复文件 | low | 2026-11-09 | [操作](operations/restore-generated-html-history.md) |
| [select-server-folder](operations/select-server-folder.md) | 远程浏览器选择服务端授权项目目录，并验证确认、取消与错误反馈 | low | 2026-11-07 | [操作](operations/select-server-folder.md) |
| [select-local-skill](operations/select-local-skill.md) | 验证已安装的本地设计 Skill 能在 @ 菜单中被找到并选中 | low | 2026-11-09 | [操作](operations/select-local-skill.md) |
| [open-private-workspace](operations/open-private-workspace.md) | 从已授权浏览器访问服务端 OpenDesign 并确认本地 Agent 可选 | low | 2026-11-09 | [操作](operations/open-private-workspace.md) |

同一产品的不同本地端口或域名可能对应独立数据目录和项目库；以当前域名的项目与资源读回确认目标。另一设备访问同一域名共享服务端项目，原生桌面App的独立项目库不会因此自动同步。

## 站点级陷阱

未完成生成时不能把首页可访问或连接测试通过写成作品已生成。浏览器出现权限弹窗并交出控制权后，应停止该任务空间，等待用户处理并确认。
