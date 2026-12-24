# 用量

能力：`usage`。当前范围为 Codex 会话日志记录的剩余额度、窗口、重置时间、按日 token 用量，以及通过 MagPie 接入的外部订阅 provider（如 `agy-cli`）和已部署 Sub2API 上游账号的额度查询。

## 共用事实与执行归属

- 原生 Codex 日志额度查询与字段解释唯一归属于 `codex-quota`；通过技能目录或注册表定位其 `SKILL.md` 和脚本，不复制实现。
- MagPie 托管的订阅 provider（如 `agy-cli`）额度不走 `codex-quota` 会话日志，由 `magpie quota <provider> --json` 单次查询并按实际返回的额度池（如 `Claude & GPT` 与 `Gemini` 区分）解释。
- 日志最后一次额度观测不等于实时服务查询。重新扫描不会向 OpenAI 刷新余额；未知、过期、读取不完整分别报告。
- 当前隔离配置根、持久默认目录和其他账号的记录分别归因，不拼接窗口。目录不同不能单独证明账号不同，读数相同也不能证明账号相同。
- 订阅额度、API 账单、任务 token 预算、连接计数是不同指标；没有官方依据时不能推导统一连接上限。

## Operation

- [查询并解释额度](operations/query-quota.md)
- [查询 MagPie Provider 额度](operations/query-magpie-quota.md)
- [查询 Sub2API 托管的 Codex 额度](operations/query-sub2api-quota.md)
- [统计每日 token 用量](operations/summarize-daily-tokens.md)

## 来源

2026-10-15 阅读仓库 `codex-quota` 的入口和查询脚本，确认其读取范围及输出契约；未查询真实用户额度。项目 UI 的账号映射历史继续归原工程记录。
