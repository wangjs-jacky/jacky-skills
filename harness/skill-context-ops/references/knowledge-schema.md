---
id: "skill-context-ops.knowledge-schema"
title: "Skill Context OPS：知识格式与自动写回"
summary: "定义上下文优化经验的唯一归属、三态可信度与每次执行后的自动沉淀流程。"
---

# 知识格式与自动写回

## 唯一归属与路由

| 文件 | 维护内容 |
| --- | --- |
| `references/preferences.md` | 用户已确认的优化偏好、清理力度、保留红线与历史取舍决策（共享脱敏规则） |
| `references/layers/index.md` | 4 个 `layer` 的 ID、摘要、何时读、避用条件与子索引链接 |
| `references/layers/<layer>/index.md` | 该层跨操作共享事实、三端机制差异、常见盲区及操作目录 |
| `references/layers/<layer>/operations/<operation>.md` | 单个检测或优化套路的前置条件、执行步骤、成功标准、坑与脱敏证据 |
| `local/index.md` 及同级记录 | 本机设备优化前/后实测基线、生成 HTML 与配置备份位置（gitignored） |

`layer` 与 `operation` slug 均使用 kebab-case。公共文件不得引用 `local/` 路径，不得出现真实用户绝对路径、主机名、密钥或私有项目名。

## Operation 元数据规范

```yaml
---
id: "skill-context-ops.<layer>.<operation>"
title: "<操作标题>"
summary: "<一句话概括目标与收益>"
layer: <layer>
operation: <operation>
status: verified | partial | documented
last_verified: YYYY-MM-DD | null
use_when:
  - "<命中场景>"
avoid_when:
  - "<避用边界>"
---
```

正文固定包含 6 节：
1. **目标**：用户可验证的明确结果。
2. **前置条件与授权边界**：改前必须核对的事实、不可误伤项与备份要求。
3. **执行步骤**：确定性脚本调用、核对逻辑与关键分支。
4. **成功标准**：可量化或可读回的验收项（如前后 Token 差、解析/单测通过、宿主 CLI 读回）。
5. **常见坑与恢复**：现象、已验证根因、回滚方式。
6. **证据与验证边界**：日期、脱敏实测收益、已验证层与未验证层（如旧会话热重载）。

## 可信度与日期规则

| 状态 | 含义 | `last_verified` |
| --- | --- | --- |
| `documented` | 基于文档或设计推导，尚未在真实环境跑通 | `null` |
| `partial` | 已完成部分步骤或仅静态解析，未完成目标实测验收 | `null`（局部日期记正文） |
| `verified` | 目标、改动后校验与前后实测对比全部通过 | 实际成功日期 |

- 仅文件写入或“看起来合理”不得标 `verified`；只有读回验证 + 单测/宿主加载核对通过才更新 `last_verified`。
- 旧结论被宿主新版本行为推翻时，当场修正或降级并保留旧版本范围说明，避免矛盾堆积。

## 每次任务后的自动写回流程

1. 对照本次执行的 `operation` 成功标准，区分完整成功、部分完成、失败或无新增事实。
2. 将新发现的跨端机制、避坑点或更优阈值合并到唯一归属的 `index.md` 或 `operations/*.md`；用户本轮做出新的优化取舍、保留例外或推翻旧习惯时，同步原位更新 `references/preferences.md`；重复验证成功时刷新 `last_verified`，无新增正文不重复复制步骤。
3. 将本机本次前后实测数据与报告指针更新到 gitignored `local/`，避免本机数字污染共享正文。
4. 同步检查父索引摘要、链接有效性及隐私边界（可运行仓库审计脚本验证共享文件无泄露）。
5. 向用户简明汇报：本次优化结果、实际写回的知识文件、已验证范围与未验证边界。
