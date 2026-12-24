---
platform: tavily
operation: register-key
status: verified
last_verified: 2026-11-25
---

# 安全保存 Tavily Key

## 目标与条件

用户已明确提供 Tavily API Key 并要求账号池管理。仅保存到当前设备的 macOS Keychain，不扩大跨机复制或其他账号修改。

## 方法

1. 用 `scripts/account_pool.py list --platform tavily` 查脱敏元数据，复核是否已有条目。
2. 使用 `import-key --platform tavily` 的隐藏交互或进程 stdin 导入；不得把 Key 拼入 shell、命令参数、环境文件或临时文件。
3. 首次条目为 primary；后续不同 Key 新增，相同指纹核对 Keychain 引用后去重；不自行加 `--make-default`。
4. 在进程内用 `Pool().get_secret("tavily", entry)` 读回；脚本核对指纹，只输出保存结果及脱敏元数据。
5. 核对注册表目录 0700、元数据文件 0600；经验与凭据分离。

## 成功标准与恢复

Keychain 可读回且指纹一致，元数据引用正确，旧项未覆盖，已知记录与配置中无密钥正文。入库成功不能代替真实 API 验证。

安全后端失败时报告实际错误，禁止明文回退。若安全项成功而元数据失败，分别报告并保留安全项，不擅自删除用户 Key。

## 证据范围

2026-11-25：真实 Keychain 随机测试项写入、读回和仅自身清理通过；首次 Tavily 条目安全入库，并从现有 Web Search 路径读回使用成功。条目身份与业务结果只保存在 local，不进入共享文档。
