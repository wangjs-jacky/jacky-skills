---
id: "skill-context-ops.instructions"
title: "全局指令瘦身（instructions）"
summary: "治理 AGENTS.md / CLAUDE.md 的重复前置套话与历史案例膨胀，确保零规则、零凭据丢失。"
use_when:
  - "全局 AGENTS.md 或 CLAUDE.md 超过百行或数千 token"
  - "多节 OPS 前置提示词与 Skill description 存在大量重复叙述"
---

# 全局指令瘦身（instructions）

## 跨操作共享事实

- **典型膨胀根因**：
  1. 每新增一个 OPS 就粘贴一段 8–12 行的完整前置说明，其中“按索引渐进读取、本轮复用、按证据自动沉淀、不虚构成功、不扩大授权”等通用套话被重复粘贴十余遍；
  2. 一次性的历史排障/迁移长文案例一直留在全局指令中，每轮对话都在重复付费。
- **无损压缩原则**：将重复套话提炼为 1 段 3–4 行共用协议 + 1 张紧凑路由表（每项只留“触发场景 / 必读 Skill / 专属红线”），历史长案例缩为 2 行可操作硬规则 + 档案指针；实测可在**零规则丢失**前提下压掉 65%–72% 体积。
- **硬性安全与隐私边界**：
  - 写前必须在用户私有备份目录（`0700`）留存 `0600` 备份，并保留目标文件原有权限（`0600`）；
  - 先核查同目录是否存在 `AGENTS.override.md` 等高优先级覆盖文件；
  - 全局指令中可能包含本地服务 API Key、卷 UUID 或路径约束，脚本读取原值无损回写后做布尔断言校验，**绝不在终端输出、聊天回复或经验文件中打印凭据原文**。

## 操作清单

| ID／精确引用 | 操作与用途摘要 | 何时读 |
| --- | --- | --- |
| `skill-context-ops.instructions.slim-global-instructions` | [全局指令无损瘦身](operations/slim-global-instructions.md)：备份、抽取共用协议+路由表、断言保留红线与密钥 | 需要压缩 `~/.codex/AGENTS.md` 或 `~/.claude/CLAUDE.md` |
