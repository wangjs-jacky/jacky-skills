---
capability: usage
operation: query-magpie-quota
status: verified
last_verified: 2026-11-24
---

# 查询 MagPie Provider 剩余额度

## 目标与前置

通过本机 `magpie` CLI 查询指定订阅 provider（如 `agy-cli`）的实时或当前可读额度窗口与重置时间，适用于询问通过 MagPie 接入的外部模型/池子（如 `agy-cli` 下的 Claude & GPT、Gemini）剩余额度。需要本机可用 `magpie` 命令及对应 provider 登录状态；不用于 OpenAI 原生 Codex 会话日志额度（后者走 `query-quota`）。

## 流程

1. 若不确定 provider 名称，先运行 `magpie providers` 确认已接入名称；已知时直接执行单次查询：
   ```bash
   magpie quota <provider> --json
   ```
   例如查询 `agy-cli`：`magpie quota agy-cli --json`。
2. 解析返回 JSON 数组中的 `windows`、`readAt` 等字段，注意区分各个独立或共享的额度池（例如 `agy-cli` 下通常返回 `Gemini · 5 hours`、`Gemini · 7 days`、`Claude & GPT · 5 hours`、`Claude & GPT · 7 days`、`Gemini 4 Argon · 7 days`）。
3. 将 `remaining`（百分比）与 `resetsAt`（UTC ISO8601 时间）换算为本地时区（如北京时间 `Asia/Shanghai`）后报告给用户，并说明 `readAt` 读取时间；不要输出账号邮箱等敏感字段，也不要将百分比推算为剩余请求次数。
4. 若返回 `no provider "<name>"`，说明 MagPie 当前未配置该 provider，停止猜测并向用户说明；若需确认该模型是否在可用列表，可辅助执行 `magpie models codex` 检索。
5. 指定已登录账号时，先以 `magpie accounts codex --json` 核对账号及 active/on，再以 `magpie quota refresh codex <精确账号> --json` 单次读取目标卡片。当前帮助说明，30秒内读取过的卡片可能返回缓存，报告实际 readAt。只提取所需额度字段，不直接打印完整账号列表。查询不执行 quota reset、auto-reset 或 credits 设置。

## 与账号切换的边界

- 用户指定的账号已启用时先核实当前实例，不为形式重复切换。Magpie active/on、原生 Codex 认证、Happy 隔离配置根与已运行 app-server 的身份分别核对；账号元数据不能替代运行时验证。
- Happy 直连官方账号时，Magpie usage 没有当前线程记录不能单独证明请求失败或账号未生效。当前会话额度按 query-quota 的同来源日志记录交叉核对，不混合不同账号的窗口。
- 托管会话可能设置 CODEX_HOME；读取机器原生 Magpie/Codex 状态时，仅在相应子进程移除该覆盖，不误写当前会话专属目录。

## 成功标准

`magpie quota <provider> --json` 退出码为 0 并返回有效 `windows` 数组，准确区分目标模型所属额度池（如 `Claude & GPT` 共享池 vs `Gemini` 池），正确换算重置时间且未泄露账号标识或凭据。

## 坑与恢复

- `agy-cli` 中 Claude 与 GPT 共用 `Claude & GPT` 额度池，与 `Gemini` 及 `Gemini 4 Argon` 池分开显示，回答 Claude 额度时不要误报 Gemini 池数据。
- `magpie quota` 返回的是额度百分比，没有可换算的剩余请求次数，不得自行估算次数。
- 不要为查询额度而主动发送测试模型请求或启用定时轮询。

## 证据

- 2026-11-15：本机执行 `magpie quota agy-cli --json` 退出码 0，成功读取 `Gemini`（5h/7d）、`Claude & GPT`（5h/7d）及 `Gemini 4 Argon`（7d）窗口与 `readAt`；执行 `magpie quota doubao --json` 返回 `no provider "doubao"`。
- 2026-11-24：Magpie 0.1.4178 的指定 Codex 账号卡片单次 refresh 退出0，返回有效周窗口与 readAt；原生及托管隔离根的账号域名、目标卡片与当前隔离根的周额度记录完成交叉核对。目标账号原已启用，本次未执行切换或消耗重置券。
