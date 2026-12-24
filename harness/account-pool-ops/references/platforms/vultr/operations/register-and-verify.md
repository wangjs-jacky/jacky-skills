---
platform: vultr
operation: register-and-verify
status: verified
last_verified: 2026-12-09
---

# 保存官方 API Key 并验证只读账户查询

先检查平台 `vultr` 的已登记条目。经 Account Pool 的标准输入或进程内存导入 macOS Keychain，读回并核对指纹。固定使用获准访问钥匙串的系统 `/usr/bin/python3` 取用。

使用进程内取得的 Bearer 向 `https://api.vultr.com/v2/account` 发出一次只读 GET（经 `curl -K -` 传递请求头，不将密钥放入命令行参数或文件）。若返回 `401 Unauthorized IP address`，说明控制台 `API Access -> Access Control List` 尚未启用对应出口 IPv4 或 `Any IPv4 (0.0.0.0/0)`；启用后返回 HTTP 200 且包含 `account.balance` 即验证通过。实例创建、销毁等计费操作须按单独授权执行。
