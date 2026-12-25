---
id: "skill-context-ops.skills.switch-to-manual-index"
title: "三端双写转手动触发并联动索引"
summary: "分档筛选 0/1 次低频与分散套件 Skill，三端双写关闭自动注入并自动刷新 skill-index 防遗忘。"
layer: skills
operation: switch-to-manual-index
status: verified
last_verified: 2026-12-25
use_when:
  - "存在大量近月 0 次或仅 1 次调用的低频专项、脚手架或分散套件 Skill"
  - "既想大幅削减三端常驻 Token，又不想因为记不住英文命令名而丢失技能"
avoid_when:
  - "目标是需要隐式自动介入的 *-ops 护栏 Skill"
  - "目标是近 7–14 天刚新建/刚链接的新技能（需先观察，除非用户明确确认）"
---

# 三端双写转手动触发并联动索引

## 目标

将用户确认的低频或分散套件 Skill 从 Antigravity、Claude Code 和 Codex 三端系统提示词清单中全部剔除（0 常驻开销），同时完整保留 `/skill-name`、`$skill-name` 手动呼出能力，并自动收录进 `skill-index` 本地索引表供自然语言随时找回。

## 前置条件与授权边界

- 动手前必须按**风险分档**呈交清单由用户确认，严禁一刀切：
  - **自动排除**：系统内置只读 Skill、`*-ops` 护栏 Skill、正在被定时任务依赖的 Skill（先查定时任务列表）；
  - **单独标出**：近 7–14 天刚链接/修改的新 Skill，由用户明确决定是否一起纳入。
- 检查目标 Skill 是否已有 `agents/openai.yaml`（如含 `interface` 元数据），以及是否在 `~/.agents/skills` 与 `~/.codex/skills` 下存在两份不同 `realpath` 的副本。

## 执行步骤

1. **三端双写（幂等且保留原元数据）**：
   - 在目标 `SKILL.md` 的 YAML frontmatter 中添加 `disable-model-invocation: true`（管住 Claude Code + Antigravity；保留原换行符与其他字段）；
   - 在同目录 `agents/openai.yaml` 中写入 `policy:\n  allow_implicit_invocation: false`（管住 Codex；若文件已存在，仅更新 `allow_implicit_invocation` 或追加 `policy:` 块，**完整保留**既有 `interface:` / `dependencies:`）；
   - 若某 Skill 在两处根目录下存在不同 `realpath` 副本，需先去重或同步修改两处；同时顺手补齐“只写了一端”的半成品（例如只写了 `disable-model-invocation` 或只写了 `openai.yaml` 的旧项）。
2. **用 YAML 解析器全量断言**：逐一解析所有目标 `SKILL.md` frontmatter（`disable-model-invocation is True` 且 `name`/`description` 完整）与 `agents/openai.yaml`（`policy.allow_implicit_invocation is False`）。
3. **联动刷新按需索引**：
   - 运行 `skill-index` 刷新脚本（`node scripts/rebuild_catalog.mjs`），自动扫描全部手动触发与封存 Skill 写入其 gitignored `local/catalog.md`；
   - 若新增了明显的大类（如架构图、音视频动效、笔记套件等），同步精炼 `skill-index/SKILL.md` 的触发摘要词（保持极简，不超百字）。
4. **验证仓库完整度**：若改动触及受管技能仓库，运行仓库单元测试、`audit_skills.py --scan-shared-content` 与 `bash -n install.sh`。

## 成功标准

- 全部目标项同时通过 `SKILL.md` 与 `agents/openai.yaml` 的 YAML 解析断言；
- `skill-index` 的 `local/catalog.md` 准确收录全部新增手动项与封存项；
- 重新运行上下文扫描脚本，三端常驻清单数量与 Token 同步下降，仓库审计 0 错 0 警、单测全绿。

## 常见坑与恢复

- **坑 1：只写 `disable-model-invocation: true` 以为三端都生效** → 实测 Codex 忽略该字段，会继续把该 Skill 注入上下文；必须同步写 `agents/openai.yaml` 的 `allow_implicit_invocation: false`。
- **坑 2：直接覆盖写 `agents/openai.yaml` 丢掉 UI 元数据** → 许多 Skill 已有 `display_name`、`short_description`、`default_prompt`；必须按行就地更新或追加 `policy` 块。
- **坑 3：把 `skill-index` 同时硬装到 `~/.codex/skills` 与 `~/.agents/skills`** → Codex 同时扫两根，通过 `j-skills` 装到共享 `~/.agents/skills` 一处即可三端共享，避免重复。
- **坑 4：Codex 仅靠 `skill-index` 的 description 两跳召回冷门中文词不稳定** → 2026-12-25 A/B 盲测实测证明，仅在 `skill-index` description 补齐类目与中文别名（如“滴答清单”“微信聊天记录”）在 AGY 上极稳，但在 Codex 上仍可能漏触发；在 `~/.codex/AGENTS.md` 紧凑路由表末尾加 1 行 `skill-index` 锚点（仅 ~45 tok）后，Codex 两跳立即稳定转绿。
- **恢复方式**：单个 Skill 想恢复常驻自动触发时，删除其 `disable-model-invocation: true` 并将 `allow_implicit_invocation` 改回 `true`（或删 `policy`），再刷新 `skill-index` 即可。

## 证据与验证边界

- **2026-12-25**：先后两批完成 45 项（含补齐 `ambition`/`repo-study`）与 23 项（含全部剩余 Obsidian 套件及仅用 1 次低频项）共 68 项三端双写，并新建 `skill-index` 收录 68 手动 + 15 封存共 83 项；Antigravity 常驻清单由 ~15.5k 降至 ~7.8k tok，Codex 由 ~13.3k 降至 ~6.4k tok，仓库 111/111 单测与 `audit_skills.py` 全绿通过。
- **验证边界**：`disable-model-invocation` 排除已在 Antigravity 实测、`allow_implicit_invocation: false` 排除已在 Codex 真实会话日志实测；Claude Code 为官方文档口径，需在新开 Claude 会话中自然生效。
