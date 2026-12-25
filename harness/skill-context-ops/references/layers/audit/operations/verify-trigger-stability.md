---
id: "skill-context-ops.audit.verify-trigger-stability"
title: "瘦身后隔离只读触发盲测与定点校准"
summary: "在无历史污染的中立空目录用真实 AGY / Codex CLI 跑自然口语盲测，捕获漏触发并定点复测至全绿。"
layer: audit
operation: verify-trigger-stability
status: verified
last_verified: 2026-12-25
use_when:
  - "完成大批量转手动、精简 description 或压缩全局 AGENTS.md 后，需实证触发稳定性"
  - "怀疑 skill-index 两跳召回或紧凑路由表在某一端变钝"
avoid_when:
  - "仅增删单条无关文档、未改触发描述或全局指令"
---

# 瘦身后隔离只读触发盲测与定点校准

## 目标

用真实、全新的隔离会话（不带当前对话记忆、不加载仓库级指令）验证优化后的三类关键链路是否稳定触发：① 精简后全局 `AGENTS.md` 硬红线与路由表（首/中/尾行）；② 精简过 `description` 的高频常驻 Skill；③ 收进 `skill-index` 的低频 Skill 两跳召回；对任一漏触发项当场定点修复并复测至全绿。

## 前置条件与授权边界

- 必须在全新空目录（如 `/tmp/trigger-smoke-neutral`）运行，杜绝当前工作区 `AGENTS.md` / `CLAUDE.md` 干扰全局规则测试。
- 严格采用只读模式与无副作用提示（`--mode plan` / `-s read-only` + `--ephemeral`），严禁触发写文件、发版、付费或实际浏览器操控。
- 盲测提示词**不得出现“Skill”“AGENTS.md”“skill-index”或目标 Skill 名**，只使用自然口语需求 +“先只给方案，暂不执行”。

## 执行步骤

1. **构建 10–12 条覆盖三类风险面的盲测集**：
   - **全局路由与红线（Codex，3–4 句）**：分别抽测路由表首行、中段、尾行及核心工程红线（如禁止轮询诱饵、当前设备验收）。
   - **精简后高频常驻（AGY，3 句）**：抽测刚压缩过 `description` 的高频 Skill。
   - **`skill-index` 两跳召回（AGY + Codex 双端，4–5 句）**：刻意混入容易漏词的冷门场景与中英文别名（如中文“滴答清单”对应英文 `TickTick`）。
2. **用原生非交互 CLI 并行跑只读隔离会话**：
   - **Antigravity**：`agy --mode plan --output-format stream-json --print-timeout 120s --add-dir ~/.agents/skills --add-dir ~/.codex/skills -p "<prompt>"`（注意 `-p` 后必须紧跟 prompt，不能把 `--mode` 放在 `-p` 后）。
   - **Codex**：`codex exec --ephemeral --skip-git-repo-check -s read-only -C /tmp/trigger-smoke-neutral --json "<prompt>"`。
3. **解析真实工具调用事件判定 PASS / PARTIAL / MISS**：
   - 仅统计工具事件（`read_file` / `command_execution` / `mcp_tool_call`）中真实读取的 `SKILL.md` 与 `local/catalog.md`；注意 Codex 经 `node_repl` 读取时路径可能拆分为 `base + "SKILL.md"`，解析器须兼容拼接写法；
   - 对带工程红线的用例，同时断言最终回复命中关键红线结论（如明确拒绝轮询、要求当前设备验收）。
4. **对漏触发项做 A/B 定点修复并复测**：
   - 若为类目词缺失，优先补齐 `skill-index/SKILL.md` description 中的核心场景词与中文别名；
   - 若补齐描述后 Codex 端仍漏触发，在 `~/.codex/AGENTS.md` 紧凑路由表末尾增加 1 行 `skill-index` 锚点（约 +45 tok），然后单独复测原失败用例直至 `PASS`。

## 成功标准

- 全部盲测用例（含失败修复后的复测项）达到 100% `PASS`，每条均留下真实 `SKILL.md` / `catalog.md` 读取轨迹；
- 修复引入的新增常驻 Token 极小（<100 tok），不破坏原有瘦身收益，临时中立目录在收尾清理。

## 常见坑与恢复

- **坑 1：`agy -p --mode plan ...` 报错退出码 2** → `-p` 是带参标志，会误把 `--mode` 当作 prompt；必须将 `--mode plan` 置于前面，`-p "<prompt>"` 放最后。
- **坑 2：Codex 只靠 `skill-index` description 对部分中文冷门词两跳不稳定** → A/B 实测证明，仅补中文别名在 Codex 上仍可能漏触发；在 `~/.codex/AGENTS.md` 路由表补 1 行 `skill-index` 锚点后立即稳定转绿。
- **坑 3：Codex 经 `node_repl` 读文件导致简单正则漏计读取** → 需同时检查 `mcp_tool_call` 中的目录基路径与 `SKILL.md` 参数组合。

## 证据与验证边界

- **2026-12-25**：在 AGY 与 Codex 双端完成 12 条隔离只读盲测（覆盖 `AGENTS.md` 首/中/尾 4 条、AGY 精简高频 3 条、双端 `skill-index` 两跳 5 条）；首轮 10/12 通过，捕获 `S3`（微信聊天记录漏类目词）与 `S5`（Codex 滴答清单缺 `AGENTS.md` 锚点）2 处真实漏触发，定点修复并 A/B 复测后达成 **12/12 全绿通过**。
- **验证边界**：盲测验证单轮首步触发与红线遵守，覆盖 12 个代表场景而非全量穷举；长期新增冷门大类时须同步刷新 `skill-index` 描述与锚点词。
