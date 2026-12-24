---
project: happy-paws
operation: session-permission-entry
status: partial
last_verified: null
---

# 待审批会话仍先进入聊天

2026-11-28，时间线/项目会话行在permission_required状态下直接跳到单条工具详情并清理原导航栈，绕过普通聊天；API36真实组件与Expo Router复现，Android Back返回列表。整行现统一复用useNavigateToSession(stable chat ID)，待审批工具保留在原聊天内，不修改RPC、权限模式或输入区域。

21项定向、7项runtime契约、完整类型检查和独立代码评审通过。独立API36 AVD的合成会话验证：行→聊天；正文/待审批同屏；显式工具详情→Back回聊天且audit123草稿保留。真实组件fixture和完整登录App分别陈述，当前未验实体手机、真实审批、项目/接续数据或完整drawer，保持partial/null。

共享模拟器曾被另一任务切换，已立即停手，不把无关帧或其录像用于交付。后改唯一命名AVD，35.96秒原生录像与截图通过Happy发送；独立交互证据复核通过，手机播放未获本人确认。新鲜XML与隔离方法归通用原生验收操作。

唯一源码/验收入口：Happy docs/validation/mobile-session-permission-entry.md；精确PR/CI/Web/OTA回执归Release OPS本机paws-mobile-permission-entry-20261128记录，不能由制品成功外推手机已修复。

后续正常PR960合并，preview/runtime24与production/runtime25固定制品及正式主入口承载版本已核验。次要Web入口在远端修改前因管理区块识别失败，整个Web workflow未全绿。手机加载与完整原生App仍未验，状态不提升；精确发行回执仍沿Release OPS唯一记录。
