---
site: better-auth
domains:
  - 127.0.0.1
  - ba-login.paws.rodeo
aliases:
  - Better Auth 统一登录实验
updated: 2026-11-16
---

# better-auth

## 平台特征

统一登录实验可只授予应用读取权限。应用网关身份页会显示已授权状态和当前实验范围；早期只读版本页面曾说明未启用模型生成、终端、外部目录导入或凭据设置；该记录是当时范围，后续部署可按账号单独授予编辑，不能把旧提示当成所有环境的永久能力限制。进入应用首页不代表这些功能已开放。

当前 Harness 已允许管理员显式授权可信成员共用同一实例；该资格不提供会话、配置、工作区或本机工具的成员隔离。

工作台首页按实际准入资格仅显示已授权应用；无权限卡片不输出到成员HTML。无任何授权时显示等待提示。管理员保留管理入口。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [authorize-private-review-client](operations/authorize-private-review-client.md) | 复用中央GitHub登录，通过同源确认授权独立资料应用且不改变其他应用资格 | high | 2026-11-16 | [操作](operations/authorize-private-review-client.md) |
| [verify-restored-application-access](operations/verify-restored-application-access.md) | 确认网关恢复后真实浏览器可重新进入原应用，原身份和既有数据可读 | medium | 2026-11-11 | [操作](operations/verify-restored-application-access.md) |
| [verify-workspace-ui-refinement](operations/verify-workspace-ui-refinement.md) | 在真实服务上验证统一设计语言、响应式布局和原有授权操作可达 | low | 2026-11-09 | [操作](operations/verify-workspace-ui-refinement.md) |
| [authorize-novel-studio](operations/authorize-novel-studio.md) | 在管理后台按应用授权小说工作室并验证撤权 | high | 2026-11-08 | [操作](operations/authorize-novel-studio.md) |
| [verify-login-illustration](operations/verify-login-illustration.md) | 核对实际登录页的图像加载、完整构图及桌面和窄屏登录入口边界 | low | 2026-11-08 | [操作](operations/verify-login-illustration.md) |
| [link-social-and-verify-login](operations/link-social-and-verify-login.md) | 保留本地用户身份和应用授权后验证新的第三方登录会话 | high | 2026-11-08 | [操作](operations/link-social-and-verify-login.md) |
| [verify-owner-harness-gateway](operations/verify-owner-harness-gateway.md) | 验证统一登录后进入Harness、真实工具审批/停止及旧访问撤销 | high | 2026-11-08 | [操作](operations/verify-owner-harness-gateway.md) |
| [compare-auth-designs](operations/compare-auth-designs.md) | 在真实账号流程上比较左右分栏视觉候选，检查窄屏与错误状态 | low | 2026-11-08 | [操作](operations/compare-auth-designs.md) |
| [self-register-and-authorize](operations/self-register-and-authorize.md) | 验证公开注册、登录、后台资料可见及管理员授权后的应用访问 | high | 2026-11-08 | [操作](operations/self-register-and-authorize.md) |
| [manage-users-and-application-access](operations/manage-users-and-application-access.md) | 在网页管理普通成员、应用查看编辑资格、停用恢复与旧访问撤销 | high | 2026-11-09 | [操作](operations/manage-users-and-application-access.md) |
| [verify-multi-application-login](operations/verify-multi-application-login.md) | 通过真实浏览器验证同一身份进入两个应用并验证拒绝与注销 | medium | 2026-11-08 | [操作](operations/verify-multi-application-login.md) |

## 站点级陷阱

仅记录跨 operation 且已经复现并验证过的失败模式。
