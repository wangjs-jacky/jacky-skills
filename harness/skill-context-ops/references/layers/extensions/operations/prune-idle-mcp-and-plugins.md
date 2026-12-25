---
id: "skill-context-ops.extensions.prune-idle-mcp-and-plugins"
title: "基于调用日志关闭闲置 MCP 与已禁用插件"
summary: "扫描真实会话工具调用证据，安全关闭 0 调用远程 MCP 与冲突/重型插件，并用宿主 CLI 复验。"
layer: extensions
operation: prune-idle-mcp-and-plugins
status: verified
last_verified: 2026-12-25
use_when:
  - "宿主配置（如 ~/.codex/config.toml）开启了多个远程 MCP 或插件导致开局慢、上下文臃肿"
  - "怀疑存在已明文禁用却仍常开的插件（如冲突浏览器插件）或 0 调用套件 MCP"
avoid_when:
  - "尚未核查真实会话日志就直接猜测哪些 MCP 没用"
---

# 基于调用日志关闭闲置 MCP 与已禁用插件

## 目标

用真实历史工具调用数据定位 0 调用的远程/本地 MCP Server 以及与全局规则冲突或注入大量子技能的重型插件，在不删除配置块的前提下安全关闭它们，并经宿主原生 CLI 读回确认生效。

## 前置条件与授权边界

- 动手前必须先在私有备份目录（`0700`）留存 `config.toml` 的 `0600` 备份。
- 严禁仅凭“没印象”关闭核心桌面桥接或运行时必需 MCP（例如桌面辅助或内置 REPL 进程）；必须先查历史会话日志确认调用数。

## 执行步骤

1. **盘点当前真实开关状态**：解析 `~/.codex/config.toml` 中所有 `[mcp_servers.*]` 与 `[plugins.*]`，注意未显式写 `enabled` 的块默认等同于开启（`true`）；读取与输出时自动脱敏任何 token/key 字段。
2. **基于历史会话做真实调用归因**：
   - 统计会话日志中真实的 `"name":"mcp__..."` 与 `"type":"function_call"` 调用频次，严格区别“提示词里列出过”与“实际被调用过”；
   - 对照全局 `AGENTS.md` 检查已被明文禁用的插件（例如强制走专用浏览器工具却仍开启宿主自带 `browser` / `chrome` 插件）；
   - 检查会向每轮会话注入大量子 Skill 的重型插件（如单插件注入 10 个子 Skill 且 0 调用）。
3. **只改开关不删配置块**：
   - 对确认 0 调用或已禁用的 MCP 块写入/更新 `enabled = false`；
   - 对确认冲突或 0 调用的重型插件块改为 `enabled = false`；
   - 保持 `config.toml` 原 `0600` 权限，保留核心必需 MCP 与轻插件不动。
4. **双层验证（静态语法 + 宿主原生加载）**：
   - 使用 `python3 -c 'import tomllib; ...'` 校验 `config.toml` 合法解析并断言每项精确开关状态；
   - 运行宿主原生命令（如 `codex mcp list`），核对目标 MCP 实际显示 `disabled`、核心保留 MCP 仍显示 `enabled`。

## 成功标准

- `config.toml` 通过 TOML 语法解析且权限保持 `0600`；
- 宿主原生 `codex mcp list` 读回状态与预期逐项一致，无报错；
- 私有备份完好，任意单个 MCP/插件改回 `enabled = true` 即可恢复。

## 常见坑与恢复

- **坑 1：误把 `grep` 会话文件命中次数当成调用次数** → 只要某 MCP/插件开启，每条会话的系统提示词都会包含它的名字；必须只统计 `function_call` 或 `"name":"mcp__..."` 才准确。
- **坑 2：误关宿主内置 `node_repl` / `cua_repl` 或桌面桥接 MCP** → 必须保留有真实调用记录及宿主核心集成的 MCP。
- **恢复方式**：将对应配置块改为 `enabled = true`，或从私有备份还原 `config.toml.bak`。

## 证据与验证边界

- **2026-12-25**：扫描 120 个 Codex 历史会话确认 6 个远程/本地 MCP（5 个 Cloudflare MCP + `open-design`）与 4 个插件（已禁用的 `browser`/`chrome`、`open-design` 及注入 10 个子技能的 `openmotion` 插件）均为 0 调用后设为 `enabled = false`；Python `tomllib` 与原生 `codex mcp list` 实测全部显示 `disabled`，保留的 `paws_desktop`/`node_repl`/`cua_repl` 均保持 `enabled`。
- **验证边界**：原生 CLI 配置加载已验证；已在运行中的旧会话需新开会话生效。
