---
name: skill-context-ops
description: "诊断并优化 Skills、全局指令与宿主扩展的上下文占用：按 audit/skills/instructions/extensions 渐进复用方案、生成对比 HTML 并自动沉淀经验。"
---

# Skill Context OPS

以 **layer → operations** 组织多引擎（Antigravity / Claude Code / Codex）上下文占用检测与瘦身优化经验。分类与范围见[分类模型](references/ops-model.md)。

## 安装时：建议启用全局前置

安装或配置本 Skill 的 Agent，先读[全局触发提示词](references/global-agents-prompt.md)，展示完整规则、真实全局文件与范围，获得明确授权后合并；已有同范围授权直接复用。普通任务跳过安装交互。纯文件复制不自动执行提示词。

## 开始前：渐进读取

1. 从当前 Skill 的实际位置定位知识根目录。需要查看本机历史基线、报告路径或备份映射时，按需读取 `local/index.md`，不建立全量经验文件。
2. 先读[用户优化偏好](references/preferences.md)（对齐已确认的清理力度、保留红线与交互习惯，不重复问已定原则），再读[分类模型](references/ops-model.md)和[上下文层索引](references/layers/index.md)，按当前目标命中 `layer`（`audit` / `skills` / `instructions` / `extensions`）。
3. 沿 `index.md` 清单先看 ID、摘要与读取条件，再按精确链接只读命中的 `operations/*.md`，不遍历全库正文。
4. 先用当前磁盘目录、真实日志与运行配置复核现状，禁止沿用过期基线或猜测改动效果；历史记录不能覆盖用户当前说明。
5. 缺少经验时在现有授权下探索，按证据策略记录；改变分类轴、拆并主键或扩大服务范围前重新向用户确认。

## 执行与安全边界

- **先查真相再动手**：执行任何瘦身动作前，先运行 `node scripts/scan-context.mjs` 或对应探针核对真实目录、软链、日志调用与测试契约。
- **保护核心与可回滚**：
  - 批量转手动触发前必须排除 `*-ops` 自动护栏、近期刚入库的新 Skill 与正在被定时任务依赖的项，并同步刷新 `skill-index` 防遗忘。
  - 修改任何全局指令或宿主配置前，先在用户私有备份目录（`0700`）留存 `0600` 备份；保留目标原权限、原密钥与全部生效红线，绝不在输出或经验文件中打印凭据。
  - 第三方实目录迁移采用无损封存（如 `~/.agents/skills-parked/`），不直接 `rm -rf`。
- **三端一致性**：关闭自动注入需同时照顾 Claude Code / Antigravity（`SKILL.md` 的 `disable-model-invocation: true`）与 Codex（`agents/openai.yaml` 的 `policy.allow_implicit_invocation: false`），并保留 `openai.yaml` 既有 `interface` 字段。
- **验证分层**：区分“文件已保存”“静态/单测通过”“宿主 CLI 原生加载通过”“新开会话实测生效”，如实报告未验证边界。

## 自动沉淀与收尾

每次完成、失败或中断时，读取[知识格式与写回协议](references/knowledge-schema.md)，按证据执行写回，不等用户另行要求记录。

- 跨操作共享事实更新 `references/layers/<layer>/index.md`，单个优化套路与避坑更新 `operations/<operation>.md`，本机基线快照与报告导航更新 gitignored `local/`。
- **用户决策偏好必沉淀**：每次用户做出新的优化取舍、保留例外、拒绝项或力度偏好时，当场更新[用户优化偏好](references/preferences.md)（冲突旧项原位替换，含私有路径/机器特例则写入 `local/`），供下次直接复用。
- 首次启用就近 `local/` 时可从本 Skill 根目录运行 `node scripts/ensure-local.mjs <目录>` 补齐缺失目录与索引，已有索引和日志保持原样。
- 仅真实完整验证通过才刷新 `last_verified`；部分结果、仅静态检查或失败不得刷新成功日期。
- 写入受阻或校验失败时如实报告未沉淀；自动沉淀不授予 commit、push、删除数据或重启常驻服务的权限。

## 私有信息

真实机器路径、具体账号、本机快照基线与回滚目录只保存在 ignored 的 `local/`。凭据、Token、API Key 与完整会话日志不得进入任何经验文件（含 `local/`）。可分享文件不得包含创建者机器的绝对路径。
