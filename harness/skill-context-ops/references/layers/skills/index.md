---
id: "skill-context-ops.skills"
title: "Skills 目录瘦身（skills）"
summary: "三端触发隔离语法差异、无损封存策略、按需索引兜底与测试契约保护。"
use_when:
  - "常驻 Skill 数量过多、零使用或一次性工具占比高"
  - "存在兼容别名、失效死链、整包第三方套件或超长 description"
---

# Skills 目录瘦身（skills）

## 跨操作共享事实

- **三端“关闭自动注入但保留手动调用”的真实语法差异（已实测）**：
  - `disable-model-invocation: true`（写入 `SKILL.md` YAML frontmatter）并非 `agentskills.io` 核心字段，而是 Claude Code 引入、**Claude Code 与 Antigravity 均原生生效**的事实扩展（设为 `true` 后从系统提示词清单剔除，仍可 `/skill-name` 手动调用）。
  - **Codex 不识别 `SKILL.md` 的 `disable-model-invocation: true`**；Codex 需在同目录 `agents/openai.yaml` 中写入 `policy:\n  allow_implicit_invocation: false` 才会从系统提示词清单剔除（仍可 `$skill-name` 显式调用）。
  - **结论**：想要三端同步省上下文，必须**双写**两处，且改写既有 `agents/openai.yaml` 时必须完整保留原有 `interface:` 字段，禁止覆盖重写。
- **防遗忘机制（避免“软丢失”）**：把几十个低频 Skill 转为手动后，人脑无法记住英文 kebab-case 名称；配合一个极薄常驻索引 Skill（如 `skill-index`，~90 tok）指向自动生成的本地 Markdown 表（`local/catalog.md`），即可在零记忆负担下以 ~90 tok 替代数千 tok 常驻开销。
- **四类不可盲动红线**：
  1. `*-ops` 经验护栏 Skill（靠隐式触发在任务前先读经验，通常不应改仅手动）；
  2. 近 7–14 天刚链接/新建的 Skill（日志 0 次仅因刚入库）；
  3. 被定时任务或外部自动化隐式依赖的 Skill（改前先核查定时任务清单）；
  4. 位于只读桌面 App 包内的系统/第三方 Skill（如 macOS `.app/Contents/Frameworks/...`，勿擅改应用签名包）。
- **仓库测试契约与防回流**：修改受 Git 管理的 Skill 仓库前，先检索 `tests/` 对 `description` 的子串断言与 `audit_skills.py` 字段限制（例如禁止 `<` / `>`）；卸掉仓库内仍在活跃目录的兼容别名后，若未迁入 `archived/`，重跑仓库批量安装脚本会使其回流。

## 操作清单

| ID／精确引用 | 操作与用途摘要 | 何时读 |
| --- | --- | --- |
| `skill-context-ops.skills.clean-aliases-and-park` | [清理兼容别名/死链与封存低频套件](operations/clean-aliases-and-park.md)：零风险首轮清障与无损封存 | 存在历史转发别名、损坏软链或整包低频第三方目录 |
| `skill-context-ops.skills.switch-to-manual-index` | [三端双写转手动并联动索引](operations/switch-to-manual-index.md)：分档确认 0/1 次低频项、双写并刷新 `skill-index` | 需要切掉大量低频/套件 Skill 常驻开销又不想忘名字 |
| `skill-context-ops.skills.tighten-descriptions` | [精简超长 Description](operations/tighten-descriptions.md)：压缩冗余描述至 ≤85–95 tok 同时守住触发词与单测契约 | 精简数量后仍有大量 >105 tok 的长描述项 |
