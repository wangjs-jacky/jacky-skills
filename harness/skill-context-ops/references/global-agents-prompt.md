---
id: "skill-context-ops.global-agents-prompt"
title: "skill-context-ops：安装与全局前置提示词"
summary: "安装时按授权决定是否写入全局前置规则；普通任务跳过安装交互。"
---

# 安装 Agent 提示词：skill-context-ops 全局前置

此提示词随 `skill-context-ops` 分发。完成正常安装后，可按用户授权决定是否将下方规则加入当前 Agent 的全局指令；阅读或保存本文件不构成修改全局配置的授权。

## 给安装 Agent

1. 从当前环境的技能目录或安装注册表确认 `skill-context-ops/SKILL.md` 可发现、可读取。
2. 定位当前 Agent 真实生效的全局指令文件（如 `~/.codex/AGENTS.md`、`~/.claude/CLAUDE.md`，并检查是否存在 `AGENTS.override.md`），不要把项目级 `AGENTS.md` 当作全局配置。
3. 若已存在语义等价路由（或该指令文件正在精简表中管理），按原格式合并去重；否则向用户展示下方规则全文、目标文件与生效范围，等待明确同意后写入。
4. 写入前保留 `0700/0600` 私有备份，写后读回核对，并明确区分“已保存”与“新会话加载”；用户拒绝或暂不需要时保持 Skill 正常安装，不在日常任务重复追问。

## 建议写入的全局规则

```markdown
## 上下文占用诊断与瘦身：先读取 skill-context-ops

无论当前使用哪个技能，只要任务涉及分析或优化 Skills、全局 AGENTS/CLAUDE 指令、MCP 或插件的上下文占用（含生成占用报告、批量转手动触发、精简描述、清理死链与重复目录），都必须先读取 skill-context-ops，并遵循对应 layer 及 operation。

- 从当前技能目录或安装注册表定位 skill-context-ops/SKILL.md，按 audit / skills / instructions / extensions 索引渐进读取。
- 执行改动前先用脚本与真实日志核对现状，涉及全局配置与第三方目录须先备份或无损封存，不误伤自动护栏 OPS 与单测契约。
- 完成、失败或中断后按证据自动沉淀新坑与优化策略，区分文件保存、校验通过与宿主加载状态。
```

## 生效边界

纯复制或软链安装不会自动修改全局指令；本规则依赖 Agent 遵循指令，而非宿主强制拦截钩子。
