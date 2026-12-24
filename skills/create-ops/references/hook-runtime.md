# 可选的 OPS Hook 增强

为高频、可用工具信号识别的 OPS 提供运行观测时读取。知识正文仍是 Markdown；本协议只增加机器读取的声明，不改变分类、授权、前置规则或知识唯一归属。

## 分发与首次安装

每个目标 OPS 可带 `ops-hooks.json` 和独立的 `references/hook-installation.md`（从[安装说明模板](../assets/hook-installation.template.md)复制）。无 Hook 的宿主忽略声明，照常运行 Skill。

共享运行时的唯一源码是 [ops-hook.mjs](../assets/ops-hook.mjs)。它只用 Node.js 标准库，可单独复制到用户选择的位置，默认 `~/.ops-runtime/ops-hook.mjs`。安装器和运行时均支持通过 Skill 软链接调用；不读取 j-skills registry，不要求 Plugin 或 npm install。当前安装器支持 macOS/Linux POSIX，要求 Node.js 20+；Windows 不应用这些 shell 命令，Skill 正常可用。

由 create-ops 分发完整离线安装包：

```bash
node scripts/export-hook-kit.mjs --output /path/to/new-ops-hook-kit
```

目标必须不存在。包内有 `assets/ops-hook.mjs`、`scripts/install-hooks.mjs`、使用说明和文件 SHA-256 清单。完整携带此包即可在没有 create-ops/j-skills 的机器运行安装器；目标 OPS 不内嵌多份运行逻辑。清单用于核对文件完整性，不代替可信发布来源。裸 OPS 目录缺少运行时与安装包时，报告可选增强尚不可用，正常安装继续；不得假装 Hook 已安装或临时下载未知代码。

在 create-ops 或独立包根目录预览：

```bash
node scripts/install-hooks.mjs --host codex
node scripts/install-hooks.mjs --host claude-code
```

仅运行实际宿主的命令。默认 dry-run，展示真实配置目标、完整新增入口及哈希，不写任何文件。用户同意这些具体变更后，在对应命令后加 `--apply`；已有同内容、同范围授权可复用。创建 Skill 不自动授权修改全局配置。安装器不修改全局 AGENTS/CLAUDE 或 Hook 信任记录。

每个事件注册一个共享分发器入口，不按 OPS 增加进程数。注册 `PreToolUse`、`PostToolUse`、`UserPromptSubmit`、`Stop`、`SessionEnd`；所有 OPS 在同一进程中匹配。备份为 owner-only，保留其他 Hook，重复运行幂等。实际修改的脚本需要显式 `--update-runtime`，不同协议或更新的已安装版本不会被静默覆盖。改代码后需要再次核对宿主信任。

Codex 使用有效 `CODEX_HOME/hooks.json`；Claude 使用有效 `CLAUDE_CONFIG_DIR/settings.json`，未设置时使用各自默认目录。路径用绝对 Node 可执行文件及严格 shell quoting。宿主加载还可能受禁用设置、项目信任、其他配置层影响。**Codex 非托管 Hook 需要在 `/hooks` 审核并信任精确哈希。** 文件写入不证明加载；不得写内部信任记录或通过更宽权限绕过审核。

## 声明协议 v1

按[声明模板](../assets/ops-hooks.template.json)填入真实工具名和范围，不能保留 example 占位。首批实例为 ego-ops、image-ops。

| 字段 | 约束 |
| --- | --- |
| `version` | 当前为 `1`，其他版本跳过并报告 |
| `ops` | 稳定 kebab-case 身份，以 `-ops` 结尾；不同真实目录的同身份声明冲突时全部跳过 |
| `mode` | `observe`（默认）或 `remind`；v1 不实现 guard |
| `watchTools` | 实际 Hook 工具名的完整匹配，`*` 是唯一通配符；不是任意正则 |
| `watchCommands` | 可选，匹配 shell 每行开头的可执行文件名及前缀参数；不执行命令，不解析嵌套 shell/JS |
| `requireRead` | 相对该 Skill 的入口文件，一般为 `SKILL.md` |
| `experiencePaths` | 该 Skill 内的相对经验文件或目录；不允许绝对路径、`..` 或越界软链接 |
| `preHint` / `stopHint` | 可选提示文本；前者为 PreToolUse 模型上下文，后者为 Stop 的被动 `systemMessage` |

声明不能包含可执行回调。`ops-hooks.json` 最多 8 KiB，不支持在声明中指定任意程序。目标 Skill 仍只携带知识和声明；浏览器和生图执行器的边界继续有效。

## 发现、模式与退出

默认扫描用户 `.agents/skills`、有效 Claude/Codex 配置根的 `skills`，按真实目录去重。仅扫描一层 Skill 目录和声明，不遍历经验正文。额外目录通过安装器 `--skill-root PATH` 注册到共享 `settings.json`；最多 100 个绝对目录。项目扫描默认关闭，只有用户明确选择时才把 `projectDiscovery` 设为 true；这允许读取项目祖先的标准技能目录，遇到 Git 根停止。声明只提供数据，但项目提示也不应无意进入可信用户配置。

运行时 `settings.json` 的 `modes` 可按 OPS 覆盖为 `observe` / `remind` / `off`。未覆盖时沿用声明；不自动从观测升级为提醒。首次安装创建的设置形如：

```json
{"version":1,"skillRoots":[],"projectDiscovery":false,"modes":{}}
```

observe：只写本机脱敏事件，不返回上下文、批准/拒绝或续接。remind：缺少本轮结构化入口读取信号时在 PreToolUse 返回 `hookSpecificOutput.additionalContext`；Stop 可发被动提示。**Stop 不返回 block 或 additionalContext，不自动拉起新回合。** v1 不做 guard、语义授权判定、RAG、小模型裁判或后台服务。

禁用单个 OPS 可设置 `modes` 的对应值为 `off`。移除当前宿主的自有 Hook 入口：

```bash
node scripts/install-hooks.mjs --host codex --uninstall
```

先核对 dry-run，再按授权加 `--apply`。仅删除带自有标记的处理器，其他 Hook 保留；运行时、设置、日志和备份保留供审阅。另一宿主独立处理，不能因一处卸载删掉共享运行时。

## 观测口径与验证

```bash
node ~/.ops-runtime/ops-hook.mjs discover
node ~/.ops-runtime/ops-hook.mjs report
```

`discover` 显示身份、模式和实际目录；`report` 返回观测计数和限制说明。事件日志只保存时间、哈希后的会话/轮次/代理/调用 ID、静态 OPS 身份及信号；不保存命令、路径、提示词、网页内容、工具正文或凭据，不上传日志。目录权限 0700，新事件文件 0600。通过单次 O_APPEND 写入保留并发事件，不使用定时任务或轮询。日志按会话追加，需按用户保留策略自行清理；单文件只读取尾部 2 MiB，报告必须标明截断，不能视为完整统计。

工具前置次数、此前读取信号、深层读取信号、经验写入信号分别计数。结构化 Read/MCP read_file、Edit/Write/apply_patch 有可识别成功证据时才记精确信号。已知简单 cat/sed/head/tail 只记候选；路径出现在 echo/搜索里不计为读取。Codex Bash 失败也会触发 PostToolUse，不能用事件名当成功；无法识别的响应保持未知。当前使用本轮证据，不继承前一轮；宿主缺少代理标识时不能保证完整归因。

**这些信号不证明理解、采用、经验质量或真实归档。** 组合函数/代码模式、复杂 shell、Bash 写入、外部素材库、未覆盖工具及未被加载的 Hook 都可能缺失；没有写入不等于遗漏。当前不是离线全量历史审计，也不把缺少信号称为“绕过率已确定”。

验收分三层：脚本/隔离事件测试通过；目标配置已保存；真实宿主事件已被观测。只有第三层才报告当前宿主已启用。安装和实际运行证据分别保存，不自动重启其他会话或发起额外模型请求。

2026-12-04 核对的官方资料：[Codex Hooks](https://learn.chatgpt.com/docs/hooks)、[Codex 配置](https://learn.chatgpt.com/docs/config-file/config-advanced)、[Claude Hooks](https://code.claude.com/docs/en/hooks)。能力需按目标版本复核，不能从旧目录名或仅有配置推断。
