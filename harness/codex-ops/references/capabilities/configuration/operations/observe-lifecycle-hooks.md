---
capability: configuration
operation: observe-lifecycle-hooks
status: partial
last_verified: null
---

# 接入可选的生命周期 Hook 观测

## 目标与边界

在当前宿主按明确授权接入共享 OPS 观测分发器，保留原有设置。配置保存、宿主审核/加载、真实事件和业务成功是不同证据层。

## 适用事实

2026-12-04 官方文档与本机 CLI 核对：Codex 0.166.0、Claude Code 2.1.336 均有 PreToolUse、PostToolUse、Stop 等生命周期 Hook。不要沿用“Codex 不支持 Hook/插件”的历史笼统判断；每次按当前版本和有效配置层复核。目录名不证明二进制版本。

Codex 可从有效用户配置根的 `hooks.json` 或同层 TOML hooks 加载；多来源可以同时运行，不应无条件覆盖其他入口。非托管 Hook 需要 `/hooks` 审核并信任当前哈希，配置落盘不会替代此步骤，不直接写内部信任文件。

## 流程

1. 确定真实宿主、版本、有效 CODEX_HOME/Claude 配置根以及已有 Hook；只读必要字段。
2. 使用已审阅的共享分发器及安装器。先 dry-run 展示真实目标、命令、默认 observe 及日志范围；按既有同范围授权或用户对具体变更的选择应用，备份和保留无关配置。
3. 在宿主正常审核/信任/加载后，用一次本来需要做的相关操作检查事件。没有真实 Hook 回执时只报告配置已保存，不能用手工喂入 JSON 的测试代替宿主已加载。
4. 先 observe，是否开启 remind 是单独决定。Stop 保持被动，不返回 block 或会继续新回合的上下文。无后台任务、轮询或额外模型请求。
5. 移除时只删除自有标记入口；共享运行时、另一宿主入口和日志不能一并删除。改运行时代码后重新核对宿主信任。

## 容易误判的输入

- Codex shell 在 Hook 层使用 `Bash` / `tool_input.command`；实际 API 的 `exec_command.cmd` 不是 Hook 原样输入。
- Codex PostToolUse 也可能来自失败命令。公开源码的 unified exec 可只给原始 stdout，不提供结构化退出码；正文中的 `Exit code:` 或 `Process exited...` 也可能是工具数据，不能当成功证据。缺少明确状态保持未知。
- MCP `CallToolResult.isError` 可省略。`content` 数组正常存在且无错误时可按协议识别；不能强制要求虚构的 `success:true`。
- apply_patch 的真实 Hook 输入可以为 `{command: patch}`，成功输出可以是 JSON 字符串 `Success. Updated files.`。应验证实际协议形态，而非只用自造响应测试。
- Codex 子代理可共用父 session_id。结合 turn_id、可用 agent/thread ID 分离证据；宿主没给代理标识时披露归因限制。Claude 的 prompt_id/agent_id 按其当前协议处理。
- 标准安装目录常是软链接；CLI 的 main 判断需要规范化实际路径，否则可能 exit 0 却根本没执行。相同真实 Skill 目录也应去重。

## 成功标准与本次状态

完整成功需目标宿主实际观测到事件，报告版本、入口、信任和覆盖限制。2026-12-04 完成实现、隔离 HOME 行为验证和用户明确选择后的双端配置保存，保留无关设置与原有 Hook，私有备份及幂等读回通过。新启动的原生 app-server 通过只读 `hooks/list` 发现全部5个自有入口（enabled=true），但均为 untrusted；未改信任、未新建线程或发送模型回合。Claude实际触发同样未验，故保持 partial、last_verified=null。

配置发现可用 `hooks/list` 查询：未指定threadId时用cwds核对新加载器；已加载线程模式需要原所属app-server及threadId，不能以新进程代替。回执中的 enabled 与 trustStatus 分开判断：enabled=true且untrusted仍不能执行。当前版本的查询协议没有提供可替代用户信任审核的变更端点，不直接修改内部存储。

隔离宿主还可能共享hooks.json但持有config.toml快照；当前信任状态可在配置栈的hooks.state中加载。仅在持久原生Codex完成审核，不证明已有隔离会话获得新信任；需要在实际使用入口另行核对。不要通过直接复制内部信任条目解决这种差异。

共享实现与协议由 create-ops 的可选 Hook 运行时材料维护，不复制知识或运行时源码到本 operation；分发时使用独立离线包，无 j-skills 依赖。读取信号不证明采用，写入信号不证明经验质量。

来源：[Codex Hooks](https://learn.chatgpt.com/docs/hooks)、[Advanced Configuration](https://learn.chatgpt.com/docs/config-file/config-advanced)、[Claude Hooks](https://code.claude.com/docs/en/hooks)。公开源码 fixture 固定于 `ad2073c094f044b87e615fca048be08857b86b99`：[apply_patch](https://github.com/openai/codex/blob/ad2073c094f044b87e615fca048be08857b86b99/codex-rs/core/src/tools/handlers/apply_patch_tests.rs#L81)、[MCP](https://github.com/openai/codex/blob/ad2073c094f044b87e615fca048be08857b86b99/codex-rs/core/src/tools/handlers/mcp.rs#L966)、[工具输出](https://github.com/openai/codex/blob/ad2073c094f044b87e615fca048be08857b86b99/codex-rs/core/src/tools/context.rs#L539)。公开源码不证明本机二进制逐字节相同。
