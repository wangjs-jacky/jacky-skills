---
id: "skill-context-ops.skills.tighten-descriptions"
title: "精简超长 Description 并守住触发契约"
summary: "压缩保留常驻 Skill 的冗余 description 至 ≤85–95 tok，同时保护触发边界与仓库单测断言。"
layer: skills
operation: tighten-descriptions
status: verified
last_verified: 2026-12-25
use_when:
  - "低频项清理完毕后，保留常驻 Skill 中仍有大量 >105 tok 的冗长描述"
  - "存在中英双语重复、堆砌同义触发词或把内部实现细节写进 description 的情况"
avoid_when:
  - "目标 Skill 位于只读 macOS .app 签名包内或属于宿主系统内置技能"
---

# 精简超长 Description 并守住触发契约

## 目标

在不降低召回准确度、不破坏仓库测试契约的前提下，将保留常驻 Skill 的超长 `description` 压缩到高信噪比单句（单条总行成本 ~70–95 tok，描述正文 ~50–65 tok），进一步削减三端每轮常驻税。

## 前置条件与授权边界

- **先扫测试契约**：修改受 Git 管理的技能仓库前，先用 `rg -n 'description' tests/` 找出所有对 `description` 做子串断言的单元测试（例如明确要求包含特定短语或排他句），将必保短语列成硬约束清单。
- **先过滤不可编辑源**：跳过宿主内置技能与位于 `/Applications/*.app/...` 等只读应用包中的第三方 Skill，避免破坏应用签名或被应用升级覆盖。

## 执行步骤

1. **筛出超标项**：按当前常驻清单排序，筛出 `catalogLineTokens > 105` 的可编辑 Skill，逐条查看原 `description` 与实际 `realpath`。
2. **按“三要素”重写每一条**（禁止机械截断）：
   - **核心动作 + 典型对象**（1 句讲清做什么）；
   - **高辨识度触发词**（只留最容易被用户说出口的 2–4 个关键词，删掉冗长同义复述和中英双语重复）；
   - **排他边界**（保留关键“不用于 X，改用 Y”，防止误触发）；
   - 把原本写在 `description` 里的内部步骤、底层库名或流程细节挪回/留给 `SKILL.md` 正文。
3. **安全替换 frontmatter**：
   - 正确处理单行、双引号以及多行 `|` / `>` YAML 折叠块；
   - 严禁在 `description` 中引入 `<` 或 `>`（会被仓库审计脚本拒收）；
   - 仅替换 `description` 键，逐字节保留其余 frontmatter 字段与正文。
4. **全量验证**：
   - 用 PyYAML 解析全部常驻 `SKILL.md` frontmatter，断言 `name` / `description` 非空且不含 `<` / `>`；
   - 运行仓库全部 `unittest`（验证触发契约全过）与 `audit_skills.py --scan-shared-content`；
   - 重跑上下文扫描脚本核对实际节省 Token 与新均值。

## 成功标准

- 所有可编辑常驻 Skill 均通过 YAML 解析、仓库触发契约单测与共享内容审计（0 error / 0 warning）；
- 单条常驻均值明显下降（典型降至 ≤90 tok），除系统内置与只读 App 包外无明显超标巨无霸。

## 常见坑与恢复

- **坑 1：漏看单测子串契约导致 CI 挂掉** → 例如某些 Skill 的测试显式断言 `description` 必须包含“视觉稿”“参考 Happy/Paws 经验”“不用于需要部署的完整站点项目”等字样；改前必须先 `rg tests/`。
- **坑 2：多行 `description: >-` 替换只换了第一行，留下悬空续行导致 YAML 语法报错** → 替换脚本必须检测 `|` / `>` / 空值后的缩进续行并完整移除，改后必跑 PyYAML 解析。
- **坑 3：过度删掉排他句导致误触发** → 压缩时优先砍重复同义词和内部实现细节，绝不砍“不用于……”边界句。

## 证据与验证边界

- **2026-12-25**：精简 39 个常驻 Skill 的超长描述（跳过只读 App 包内的 `ego-browser` 与系统内置技能）；Antigravity 常驻清单由 7,784 tok 降至 **5,168 tok**（单步再省 **-2,616 tok**，Gemini/o200k 仅 4,715 tok），Codex 由 6,355 tok 降至 **4,095 tok**；全部 111 个仓库单测与 `audit_skills.py` 全绿通过。
