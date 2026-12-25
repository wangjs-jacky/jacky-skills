---
id: "skill-context-ops.extensions.deduplicate-skill-roots"
title: "消除多根重复 Skill 目录双注入"
summary: "检测并消除 ~/.agents/skills 与 ~/.codex/skills 下同名不同 realpath 实目录造成的重复注入。"
layer: extensions
operation: deduplicate-skill-roots
status: verified
last_verified: 2026-12-25
use_when:
  - "宿主同时扫描多个 Skill 根目录（如 Codex 的 r0 与 r1）"
  - "实时日志或扫描报告发现同名 Skill 被注入两遍，或两处各存一份独立实目录"
avoid_when:
  - "两份同名目录内容存在实质分叉且尚未人工确认保留哪一版"
---

# 消除多根重复 Skill 目录双注入

## 目标

找出所有在多个 Skill 根目录中以**不同 `realpath`** 共存的同名 Skill，确认内容一致后统一为单一真源 + 软链，彻底消除多根宿主的双倍上下文注入与双份维护漂移。

## 前置条件与授权边界

- 替换前必须运行 `diff -rq` 验证两份目录字节完全一致；若存在内容差异，先向用户展示 diff 确认以哪份为准，**严禁**盲删有差异的副本。

## 执行步骤

1. **扫描跨根独立副本**：遍历 `~/.codex/skills` 与 `~/.agents/skills` 的交集条目，比较两者 `fs.realpathSync()`，筛选出 `realpath` 不同的同名项。
2. **逐项比对内容差异**：对每个命中项执行 `diff -rq ~/.agents/skills/<name> ~/.codex/skills/<name>`。
3. **统一为单一真源 + 软链**：
   - 若 `diff -rq` 退出码为 0（字节完全一致），以 `~/.agents/skills/<name>` 为唯一实目录，移除 `~/.codex/skills/<name>` 副本并建立软链指向 `~/.agents/skills/<name>`；
   - 若有内容差异，合并确认后再统一。
4. **复核零重复与零死链**：重跑跨根重复扫描确认输出为空，同时确认目标 `SKILL.md` 在所有端均正常可读。

## 成功标准

- `~/.codex/skills` 与 `~/.agents/skills` 同名但不同 `realpath` 的重复项清零（`[]`）；
- 所有受影响 Skill 软链指向有效目录，`SKILL.md` 可正常读取。

## 常见坑与恢复

- **坑 1：只看目录名以为 Codex 会自动按名称去重** → 实测 Codex 在 `r0`（`~/.codex/skills`）与 `r1`（`~/.agents/skills`）按解析后的真实路径去重；同名但独立的两个实目录会被完整注入两遍。
- **坑 2：只改其中一份的 `disable-model-invocation` 或 `agents/openai.yaml`** → 若未先去重，另一份独立副本仍会被宿主继续自动注入，导致瘦身看似“没生效”。

## 证据与验证边界

- **2026-12-25**：在 Codex 真实会话日志中发现 `archify` 与 `ocs` 均被重复注入两遍，核验 `~/.agents/skills` 与 `~/.codex/skills` 两份副本 `diff -rq` 均无差异后，已将 Codex 侧替换为软链指向 `~/.agents/skills`；复测全机跨根独立副本重复数清零。
