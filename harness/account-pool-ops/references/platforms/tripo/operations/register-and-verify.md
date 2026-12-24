---
platform: tripo
operation: register-and-verify
status: verified
last_verified: 2026-11-27
---

# 保存密钥并验证只读账户访问

先检查平台 tripo 的已登记条目。经 Account Pool 的隐藏输入或进程内存导入系统钥匙串，读回并核对指纹。固定用获准访问钥匙串的解释器取用。不同 Python 安装的钥匙串访问结果可能不同。

使用进程内取得的 Bearer 向 https://openapi.tripo3d.ai/v3/account/balance 发出一次 GET，拒绝携带凭据的跨域重定向。HTTP 200、业务码 0 以及可解析的 balance 和 frozen 共同验证该凭据可读账户余额。业务生成按单独授权执行。
