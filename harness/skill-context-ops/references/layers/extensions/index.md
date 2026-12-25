---
id: "skill-context-ops.extensions"
title: "宿主扩展与 MCP（extensions）"
summary: "审计闲置远程 MCP、已禁用/重型插件以及多 Skill 根独立副本造成的重复注入。"
use_when:
  - "Codex 或其他宿主开启了多个远程 MCP 或重型插件导致上下文与启动变慢"
  - "发现同一个 Skill 在多个 Skill 根目录下被重复注入两遍"
---

# 宿主扩展与 MCP（extensions）

## 跨操作共享事实

- **隐形上下文税常大于 Skills 清单本身**：每个开启的远程 MCP Server（尤其是云平台套件型 MCP）都会注入大量工具 schema 并增加会话启动握手耗时；部分宿主插件会一次性附带注入 5–10 个子 Skill。
- **基于真实调用证据而非猜测做开关**：先扫历史会话中的真实 `function_call` / MCP 工具调用频次，区分“仅出现在系统提示目录里”和“真的被调用过”；同时对照全局指令中已明文禁用的能力（例如已强制走专用浏览器工具却仍开着宿主默认 `browser` / `chrome` 插件）。
- **只改开关不删块**：在 `config.toml` 中优先使用 `enabled = false`，保留原配置块便于一键恢复，改后必须用 `tomllib` 解析并由宿主原生 CLI（如 `codex mcp list`）复验真实加载状态。
- **Codex 多根发现与双注入机制**：现代 Codex 会同时扫描 `r0`（`~/.codex/skills`）与 `r1`（`~/.agents/skills`）以及多个插件缓存根；当同一 Skill 指向同一 `realpath`（软链）时会自动去重，但若两处各放一份**独立实目录**，会被完整注入两遍。
- **Codex 扫描遍历上限告警（traversal limit）**：当 Skill 根目录下软链指向包含数千个文件/本地档案的庞大目录时，Codex loader 会记录 `skills scan reached its traversal limit` 警告；即使顶层 `SKILL.md` 当前仍可发现，也应避免在 Skill 根内持续堆积万级零散文件以防未来静默截断。

## 操作清单

| ID／精确引用 | 操作与用途摘要 | 何时读 |
| --- | --- | --- |
| `skill-context-ops.extensions.prune-idle-mcp-and-plugins` | [关闭闲置 MCP 与已禁用插件](operations/prune-idle-mcp-and-plugins.md)：按日志调用证据关闭 0 调用 MCP 与冲突插件并用 CLI 验收 | `config.toml` 挂着多个远程 MCP 或重型插件 |
| `skill-context-ops.extensions.deduplicate-skill-roots` | [消除多根重复 Skill 目录](operations/deduplicate-skill-roots.md)：识别不同 `realpath` 的同名实目录，核对字节一致后改为软链去重 | Codex 等多根宿主出现同名 Skill 重复注入 |
