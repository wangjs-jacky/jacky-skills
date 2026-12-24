# Task 操作

用户要在 Goal First 工作区新增、查询、修改或移除任务时，从已安装的 Goal First OPS 根目录调用以下命令。用真实 feature 路径替换 `FEATURE`，路径有空格时保留引号。

| 用户意图 | 命令 | 结果 |
| --- | --- | --- |
| 列表 | `node scripts/tasks.mjs list "$FEATURE"` | 读取活动和历史任务，返回 `archived`、状态、路径和已有 ID |
| 查看任务 | `node scripts/tasks.mjs get "$FEATURE" GFT-xxxxxxxx` | 返回实际 index 和 Prompt，旧档案缺 Prompt 时返回 null |
| 添加任务 | `node scripts/tasks.mjs create "$FEATURE" "09-中文任务名" /path/input.json` | 在 tasks 创建下一个编号，同步 index、Prompt 和 feature 导航，初始状态为 pending |
| 修改任务 | `node scripts/tasks.mjs update "$FEATURE" GFT-xxxxxxxx /path/input.json` | 更新现有任务的状态、摘要或 Prompt，保留身份与目录 |
| 移除任务 | `node scripts/tasks.mjs delete "$FEATURE" GFT-xxxxxxxx` | 把目录移到 feature 的 archive，改写 feature 内 Markdown 和项目首页中的可解析相对链接，保留记录和产物 |

查询、修改、移除也可传完整任务目录名。新增输入是临时 JSON，包含 `summary` 和已经根据本地模板写完的 `prompt` 全文。修改输入按需提供 `status`、`summary`、`prompt`。业务授权和用户的重要决定仍应落在所属任务材料中。命令输出 JSON，出错时返回非零退出码。旧版任务先用 `get` 核对，再根据真实契约修改。

新增先复核目标确认，生成的草案仍需展示并等待用户选择执行。范围实质变更需要重新审阅。用户请求停止跟进或从当前列表移除时，使用可逆归档。永久清理档案需要明确授权。归档后运行 `list` 核对该任务的 `archived` 和路径；Paws 按 `tasks/` 实际入口显示任务，项目页断线时应区分后台结果和界面刷新情况。历史对话中的绝对路径可能需要用返回的新路径查询。
