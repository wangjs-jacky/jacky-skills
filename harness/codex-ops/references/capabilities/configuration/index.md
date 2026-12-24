# 配置管理

能力：`configuration`。区分配置文件、运行时覆盖和指令加载。

## 共用事实

2026-10-15 官方资料核对：

- `CODEX_HOME` 决定本地状态根，默认 `~/.codex`；隔离会话可能另有配置及认证来源。
- 配置优先级包含 CLI 覆盖、受信任项目配置、所选 profile、用户配置、受管默认值、系统配置和内置默认值；强制策略另行约束，不能通过低优先级文件绕过。
- 当前官方 profile 使用配置根旁的 `<profile-name>.config.toml`。旧版 `[profiles.*]` 写法必须按目标版本处理。
- 当前官方规则忽略项目配置中的 `model_provider`、`model_providers` 等敏感键；provider 放在允许的用户配置层。普通配置合并顺序不能替代字段级限制。
- 全局指令先检查有效配置根下的 `AGENTS.override.md`，否则读取 `AGENTS.md`，使用该层首个非空文件；项目指令沿工作目录链加载。官方说明每次运行构建指令链，宿主额外注入或刷新须另取证。

2026-10-17本地执行证据：独立任务可按已支持的CLI参数显式覆盖model/effort，再从该任务精确thread的客户端`turn_context`核对；后续已结束的源码、入库、CSV作者、唯一修订和三路初判/复验均有对应保存字段及退出记录。启动请求、客户端配置、退出/产物与服务器内部推理是不同证据层，不能以启动或正常退出替代其余层。

同日另有有界续接证据：一次resume曾从workspace-write变为read-only，最终由协调者保存正文；后续另一协调线程在续接时显式请求workspace-write，同一thread的两段必要客户端读回均为workspace-write，并正常结束及保存汇总。fresh与resume分开，后者保留历史上下文；显式请求仍受实际策略和可写范围约束。两条路径都没有修复原宿主线程额度限制或改动全局设置，条件见诊断操作；官方来源日期仍为上述2026-10-15，不把本地新证据当作本轮官方能力核对。

## Operations

- [接入远程 MCP 与插件](operations/connect-remote-mcp.md)：区分持久配置、原生发现、OAuth 和业务调用；HotRepo 的 DCR、异机回调和一次业务查询已验证，其他宿主热加载单独判断。

- [通过 Magpie 使用已授权的订阅模型](operations/connect-magpie-subscription.md)：原生 Codex 的持久配置、网关版本与真实工具调用验证；2026-11-27指定6.2-Astra的原生工具往返及精确gateway结果通过。

- [修改运行配置](operations/configure-runtime.md)
- [接入生命周期 Hook 观测](operations/observe-lifecycle-hooks.md)：默认observe、无j-skills依赖；2026-12-04双端配置已保存，Codex只读hooks/list发现5个入口但尚未信任；真实触发未验，保持partial。
- [维护全局 AGENTS](operations/maintain-global-instructions.md)，含私有备份、增量合并、新进程提示与当前会话加载核对。
- [诊断配置加载](operations/diagnose-config-loading.md)：独立fresh任务、resume显式策略及托管 app-server 的启动/项目配置分层；2026-11-26 补充 headless Schema 与 JSONL ErrorItem 边界、外部材料和工具审计；局部请求成功不代替完整业务验收。

## 来源

[Config basics](https://learn.chatgpt.com/docs/config-file/config-basic)、[Advanced configuration](https://learn.chatgpt.com/docs/config-file/config-advanced)、[Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)、[AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)。这些事实不证明具体宿主已加载新配置。

- [本机原生线程配置ACK](local/records/native-thread-settings-ack-20261129.md)：2026-11-29，loaded thread 的重复 resume 旧ACK已复现；原生 settings/update 后严格读回、独立合成历史与无业务回合方法验收通过；同版已移除 on-failure，旧自动审批必须明确拒绝，后续产品补修尚未发布。
