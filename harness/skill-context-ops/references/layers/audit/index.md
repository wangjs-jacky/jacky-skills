---
id: "skill-context-ops.audit"
title: "检测与可视化（audit）"
summary: "跨三端上下文盘点口径、日志扫描盲区、Token 估算方法与 HTML 诊断图规范。"
use_when:
  - "盘点 Skills、全局指令、MCP 与插件的真实上下文占用"
  - "结合历史会话日志区分高频核心与 0 使用浪费"
  - "生成优化前诊断图或优化后验收对比 HTML"
---

# 检测与可视化（audit）

## 跨操作共享事实

- **开局上下文构成的真实全景**：不要只盯 Skills 清单。一个空会话首轮输入由四块组成：① 宿主固定系统指令与内置工具 schema（用户通常不可控，属于优化下界）；② 常驻 Skills 目录清单（`name + path + description`）；③ 全局指令文件（`~/.codex/AGENTS.md`、`~/.claude/CLAUDE.md`）；④ 启用的 MCP Server 工具 schema 与宿主插件注入的子技能。
- **Token 估算透明口径**：无 `tiktoken` 环境可用折中公式 `CJK×1.15 + ASCII字母数字×0.25 + 符号空白×0.38`，同时暴露 Claude BPE（CJK×1.4）与 Gemini/o200k（CJK×0.95）区间，并始终附带精确字符数；同一套公式用于优化前后对比可保证方向与降幅准确。
- **三端历史日志采集差异与盲区**：
  - **Claude Code**：通过 `skill-usage-audit` 扫 `~/.claude/projects/*.jsonl` 的正式 `Skill` 工具调用，口径精确。
  - **Codex**：通过 `skill-usage-audit` 启发式识别读取 `<skills-root>/<name>/SKILL.md`，另可扫 `~/.codex/sessions/**/*.jsonl` 中的 `function_call` 统计 MCP 与插件实际调用；**切勿把系统提示词里的目录枚举误算成真实调用**。
  - **Antigravity**：会话日志位于 `~/.gemini/antigravity-cli/brain/<id>/.system_generated/logs/transcript.jsonl`，因 `.system_generated` 为隐藏目录，用 `rg` 扫描时**必须加 `--hidden --no-ignore`**，否则会返回误导性的 0 结果。
  - **共同盲区**：模型内联复用（未显式触发/读文件）以及刚安装不久的新 Skill 在日志中均可能显示为 0，必须结合 `SKILL.md` / 软链 `mtime` 与 `*-ops` 护栏属性二次甄别。
- **ROI 止盈线**：当单端常驻 Skills 压至 ~5k–6k tok、零使用白烧归零且全局指令/闲置 MCP 已清后，剩余大头通常是宿主不可控固定开销，应及时止盈，避免过度裁剪伤及高频核心触发率。

## 操作清单

| ID／精确引用 | 操作与用途摘要 | 何时读 |
| --- | --- | --- |
| `skill-context-ops.audit.scan-and-visualize` | [三端扫描与交互式 HTML 诊断/验收图](operations/scan-and-visualize.md)：运行扫描脚本、做帕累托归因并生成主题自适应自包含 HTML | 每次体检开局或优化收尾需要可视化汇报时 |
| `skill-context-ops.audit.verify-trigger-stability` | [瘦身后隔离只读触发盲测与定点校准](operations/verify-trigger-stability.md)：用全新 AGY / Codex CLI 盲测三类链路并对漏触发项 A/B 修复复测 | 大批量转手动、压缩描述或精简 `AGENTS.md` 后验证触发稳定性 |
