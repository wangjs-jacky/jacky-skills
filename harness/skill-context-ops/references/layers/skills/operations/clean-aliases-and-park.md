---
id: "skill-context-ops.skills.clean-aliases-and-park"
title: "清理兼容别名/死链与无损封存低频套件"
summary: "零风险首轮清障：卸出历史转发别名、清理失效软链、将整包第三方套件无损迁出全局。"
layer: skills
operation: clean-aliases-and-park
status: verified
last_verified: 2026-12-25
use_when:
  - "存在已被主 OPS 取代的历史兼容转发入口"
  - "Skill 目录下有指向过期版本或不存在路径的失效软链"
  - "全局安装了整套低频第三方专题技能包（如十余个同生态子包）"
avoid_when:
  - "主 Skill 仍依赖旧目录内的脚本或资源文件（须先 grep 核实引用）"
---

# 清理兼容别名/死链与无损封存低频套件

## 目标

在不丢失任何本地目录、不破坏主 Skill 功能的前提下，第一时间清掉纯噪音项（兼容转发别名、损坏软链与低频整包第三方目录），立即缩减全局常驻清单。

## 前置条件与授权边界

- 动手前必须用 `lstat` / `readlink` 逐项确认每个目标是**软链**还是**真实目录**：软链可直接取消链接；非 Git 托管的真实目录严禁 `rm -rf`，必须整体移入封存区（如 `~/.agents/skills-parked/<group>/`）。
- 删除兼容入口前，先在对应主 Skill 目录内 `rg` 确认主 Skill 未相对引用兼容目录中的资产或脚本。
- 处理损坏软链前，先检查全局指令是否对某技能有特殊路径约定（例如明确禁止在 `~/.codex/skills/` 下创建某软链，须直接删除过期死链而非重建）。

## 执行步骤

1. **逐项盘点三端安装形态**：区分由 `j-skills` 管理的仓库软链、本地独立实目录、以及已损坏软链。
2. **清理历史兼容别名**：
   - 仓库软链项先尝试 `j-skills uninstall <name> -g --include-shared -y --json`，再清理残留软链（保留仓库源码不动）；
   - 非仓库实目录移入 `~/.agents/skills-parked/compat-aliases/`，并删除另一端的软链。
3. **清理损坏软链**：仅对同时满足 `[ -L "$p" ] && [ ! -e "$p" ]` 的路径执行 `rm`，避免误删有效链接或实目录。
4. **无损封存整包低频第三方套件**：
   - 先删除 Codex 侧指向 `~/.agents/skills/<name>` 的软链；
   - 将 `~/.agents/skills/<name>` 实目录移至 `~/.agents/skills-parked/<suite>/<name>`；
   - 确认用户自建的核心 OPS（如 `cloudflare-ops`）在各端保持完好。
5. **收尾复核**：运行 `find -L ~/.agents/skills ~/.codex/skills ~/.gemini/skills -maxdepth 1 -type l` 确认全机死链为 0，并提醒用户仓库内未归档的兼容别名若重跑批量安装脚本可能回流。

## 成功标准

- 目标兼容别名、损坏软链与第三方整包已退出全局扫描根；
- 对应替换主 Skill 在各端 `SKILL.md` 均完好可读；
- 全机三端死链巡检输出为空（0 个）；封存目录内文件完整可一键软链恢复至具体项目 `.agents/skills/`。

## 常见坑与恢复

- **坑 1：`j-skills uninstall` 报无安装记录** → 手动或历史脚本建的软链不在 registry 作用域内，仍需显式检查并 unlink 软链本身。
- **坑 2：误把损坏的特殊软链“修好”导致违反全局规则** → 遇到像 `ego-browser` 在 `~/.codex/skills/` 下的过期软链，必须先读全局指令，确认是否故意禁用该目录入口再决定删除还是修复。
- **恢复方式**：任一封存技能需在单项目启用时，执行 `ln -s ~/.agents/skills-parked/<suite>/<name> <project>/.agents/skills/<name>` 即可秒恢复。

## 证据与验证边界

- **2026-12-25**：完成 6 个历史兼容别名清理、7 个 Codex 损坏软链清零、13 个第三方 Cloudflare 套件无损封存至 `~/.agents/skills-parked/cloudflare/`；三端清单各直降 ~1.33k tok（-19 项），全机死链归零，所有核心 OPS 完好。
