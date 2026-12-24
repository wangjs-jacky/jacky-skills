---
platform: paws
updated: 2026-11-28
---

# Paws App 登录测试凭据

本平台只接纳用户明确授权保存并供后续Paws正式环境登录测试复用的账号恢复码。默认API密钥范围之外的这项支持必须有本机有效的明确授权；共享说明不是任何账号的使用许可。其他密码、验证码、其他服务恢复码与跨设备安全存储同步不自动进入范围。

恢复码用于正常账号恢复流程，不作为Bearer/API Key发送。注册表沿用历史Generic Password槽名api-key，仅是兼容存储引用，业务类型由credential_type=paws-account-recovery-code明确标注。

| operation | status | last_verified | 文档 |
| --- | --- | --- | --- |
| register-login-account | verified | 2026-11-28 | [保存与引用正式登录测试账号](operations/register-login-account.md) |
