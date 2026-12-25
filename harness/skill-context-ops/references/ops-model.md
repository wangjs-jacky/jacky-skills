---
id: "skill-context-ops.ops-model"
title: "Skill Context OPS：分类与操作范围"
summary: "已确认的 4 层上下文分类主键、首批 7 个已验证操作及自动扩展边界。"
---

# Skill Context OPS：分类与操作范围

## 分类决策

- **状态**：已确认（2026-12-25）
- **依据**：用户明确要求基于 `create-ops` 将上下文检测、交互式 HTML 可视化与多轮瘦身实战经验封装为 `harness/skill-context-ops/`，并确认按 4 个 `layer` 主键归类。
- **服务范围**：AI 编码代理（Antigravity / Claude Code / Codex）的开局上下文占用检测、三端日志归因、HTML 诊断与对比可视化、Skills / 全局指令 / 宿主 MCP 与插件瘦身治理及收尾验证。
- **分类主键**：`layer`
- **路由目录**：`references/layers/`
- **清单层级**：`references/layers/index.md`（4 个 `layer`）→ `references/layers/<layer>/index.md`（层共享事实与操作清单）→ `operations/<operation>.md`（具体可执行套路与避坑）。
- **身份与定位**：使用稳定 `id`（`skill-context-ops.<layer>` / `skill-context-ops.<layer>.<operation>`）与 kebab-case 目录名，改标题或补充正文时不改 ID。
- **归类规则**：按上下文税的**来源层**唯一归属；一次跨多引擎的动作归属目标 `layer`，不按引擎拆成重复目录。
- **别名与实例**：Antigravity（AGY）、Claude Code（CC）、Codex、Paws 等宿主及其版本差异作为各 `layer` 下的共享适配事实；具体机器的快照数据、备份路径与生成报告作为 `local/` 私有实例。
- **超出范围**：单个 Skill 内部业务逻辑没触发的排障归 `skill-optimizer`；运行时按自然语言召回冷门 Skill 归 `skill-index`；Codex 安装/升级/登录排障归 `codex-ops`；普通业务代码重构与长对话内容摘要不属本 OPS。

## 首批常用 operations

| layer | operation | 用户目标 | 状态 / 入口 |
| --- | --- | --- | --- |
| `audit` | `scan-and-visualize` | 扫描三端目录/日志/配置、估算 Token 并生成交互式 HTML 诊断或前后对比图 | [verified](layers/audit/operations/scan-and-visualize.md) |
| `audit` | `verify-trigger-stability` | 用隔离只读 AGY / Codex 会话盲测触发稳定性并对漏触发项定点校准 | [verified](layers/audit/operations/verify-trigger-stability.md) |
| `skills` | `clean-aliases-and-park` | 清理历史兼容别名、断链并无损封存低频第三方整包套件 | [verified](layers/skills/operations/clean-aliases-and-park.md) |
| `skills` | `switch-to-manual-index` | 三端双写转手动触发并联动 `skill-index` 防遗忘（守住护栏与新建项） | [verified](layers/skills/operations/switch-to-manual-index.md) |
| `skills` | `tighten-descriptions` | 批量精简超长 `description` 同时守住触发边界与仓库单测契约 | [verified](layers/skills/operations/tighten-descriptions.md) |
| `instructions` | `slim-global-instructions` | 合并全局 `AGENTS.md`/`CLAUDE.md` 重复规则并无损保留红线与凭据 | [verified](layers/instructions/operations/slim-global-instructions.md) |
| `extensions` | `prune-idle-mcp-and-plugins` | 基于真实会话日志识别并关闭 0 调用 MCP 与已禁用重插件 | [verified](layers/extensions/operations/prune-idle-mcp-and-plugins.md) |
| `extensions` | `deduplicate-skill-roots` | 发现并消除多 Skill 根下字节相同独立副本造成的重复注入 | [verified](layers/extensions/operations/deduplicate-skill-roots.md) |

## 扩展策略

- **自动扩展**：按以上 4 个已确认 `layer` 自动补充新的同类 `operation`、新增跨端避坑经验、修订失效策略并刷新真实验证日期。
- **需重新确认**：新增或删并 `layer` 主键、改变分类轴，或将服务范围扩大到运行时对话压缩、模型路由、单 Skill 逻辑重构等外部领域。

## 证据策略与领域约束

- **知识状态**：采用 `documented` / `partial` / `verified` 三态；只有完成实际文件落地、语法/单测校验及目标前后实测对比才标记 `verified` 并写入 `last_verified`。
- **当前有效约束**：
  - 绝不为了瘦身盲目删除用户未备份的实目录或凭据；第三方目录优先无损封存，全局配置写前留 `0700/0600` 备份。
  - 不把单个工具的静默/空结果当成“0 使用”——必须先排查日志路径、隐藏目录参数和口径差异（如模型内联复用不可见）。
  - 涉及仓库内 Skill 改动后，必须跑通仓库单测、共享内容隐私审计与安装脚本语法检查；不擅自 `git commit` 或 `git push`。
- **执行能力归属**：扫描与度量复用本 Skill 的 `scripts/scan-context.mjs` 与已有 `skill-usage-audit`；按需召回与目录维护联动 `skill-index`；安装注册走 `j-skills`；Codex 配置底层坑交叉参考 `codex-ops`。

## 经验唯一归属

- 用户的优化偏好、清理力度、保留红线与历史决策：`references/preferences.md`（本机私有特例落 `local/`）。
- 跨 operation 的共享事实：`references/layers/<layer>/index.md`。
- 单一优化目标的步骤、安全门禁、坑与证据：`references/layers/<layer>/operations/<operation>.md`。
- 本机基线快照、历史对比指标与生成 HTML/备份位置：`local/`（gitignored）。
- 分类标准与扩展边界：本文件。

## 检索方式

文件头使用 YAML `id`、`title`、`summary`、`use_when`、`avoid_when`、`layer`、`operation`、`status`、`last_verified`。先沿 `references/layers/index.md` 命中 `layer`，再按需读取目标 `operation`；做全盘盘点时先运行 `node scripts/scan-context.mjs --json` 获取最新数据，再按数据命中需要执行的优化操作。
