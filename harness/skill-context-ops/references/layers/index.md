---
id: "skill-context-ops.layers"
title: "上下文层索引"
summary: "按上下文税的来源层定位共享事实与可执行瘦身操作。"
use_when:
  - "需要诊断或优化 AI 代理开局上下文占用"
---

# 上下文层索引

先按用户目标命中对应 `layer`，进入其档案后再选择具体 `operation`。全盘体检通常从 `audit` 开始，再按收益从高到低依次进入 `skills`、`instructions`、`extensions`。

| ID／精确引用 | 条目或下一层清单与用途摘要 | 何时读 | 关键避用条件 |
| --- | --- | --- | --- |
| `skill-context-ops.audit` | [检测与可视化](audit/index.md)：三端目录/日志盘点、Token 估算口径与交互式 HTML 诊断/对比图 | 开局体检、算账归因、生成诊断或前后验收 HTML | 仅做单点修改且基线已在同轮核验 |
| `skill-context-ops.skills` | [Skills 目录瘦身](skills/index.md)：清别名死链、封存低频套件、三端双写转手动+索引、压超长描述 | 常驻 Skill 数量过多、零使用占比高或 description 过长 | 单个 Skill 功能逻辑排障（用 `skill-optimizer`） |
| `skill-context-ops.instructions` | [全局指令瘦身](instructions/index.md)：精简 `AGENTS.md` / `CLAUDE.md` 重复套话与历史案例 | 全局指令文件超长、与 Skill description 双重注入 | 仅修改单个项目仓库的业务规则 |
| `skill-context-ops.extensions` | [宿主扩展与 MCP](extensions/index.md)：关闭 0 调用 MCP/已禁用插件、消除多根重复目录双注入 | Codex/宿主开局慢、挂着闲置远程 MCP 或双份 Skill 目录 | 排查登录认证/版本升级故障（用 `codex-ops`） |
