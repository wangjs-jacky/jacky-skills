---
site: motionharness
domains:
  - motionharness.top
  - 127.0.0.1
aliases:
  - MotionHarness 帧驭
updated: 2026-11-26
---

# motionharness

## 平台特征

公开官网的 guide 页面提供安装、第一段动画、导出、外部 Skill、Pro、标记同步及桥接说明，无需登录即可阅读。公共教程包含 Studio 控件示意，实际工程创作和 MP4／工程导出在本机 Studio 进行；读完指南不代表已实际安装或导出。

Studio 运行在本机回环地址；使用 CLI 当前返回的地址进入，不固定端口或保存动态路径。首次进入可加载 Standard 教程工程，并显示欢迎对话框、画面监视器、修改单与时间线。

跨 Mac 访问可在用户设备建立 SSH 本地回环转发，保留服务端当前端口和 CLI 返回的完整路径。首页可达与具体工程编辑、预览、导出分别验收。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [verify-embedded-studio-host](operations/verify-embedded-studio-host.md) | 验证已安装原生编辑器经受控资源和消息通道在隔离 iframe 内运行 | low | 2026-11-26 | [操作](operations/verify-embedded-studio-host.md) |
| [edit-pro-through-ssh](operations/edit-pro-through-ssh.md) | 跨 Mac 编辑 Pro 工程并核对保存与播放 | low | 2026-11-26 | [操作](operations/edit-pro-through-ssh.md) |
| [open-remote-studio-through-ssh](operations/open-remote-studio-through-ssh.md) | 工程与服务保留执行机，在用户当前 Mac 通过本机回环转发访问同一 Studio | low | 2026-11-26 | [操作](operations/open-remote-studio-through-ssh.md) |
| [read-public-creation-guide](operations/read-public-creation-guide.md) | 理解Agent与本机Studio的配合方式 | low | 2026-11-26 | [操作](operations/read-public-creation-guide.md) |
| [open-studio-home](operations/open-studio-home.md) | 安装 CLI 后打开本机 Studio 并确认欢迎教程可用 | low | 2026-11-25 | [操作](operations/open-studio-home.md) |

## 站点级陷阱

尚未记录经验证的站点级失败模式。
