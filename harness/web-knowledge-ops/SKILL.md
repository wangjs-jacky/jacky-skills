---
name: web-knowledge-ops
description: "登记、检索和接续 Web Knowledge 知识书工程，按每本书 project 保存背景、修订过程、验收与经验导航；实际正文、图集和书内 references 留在各自独立 Git 工程。用于找书、继续修订、维护书档案或复盘，不替代内容创建。"
---

# Web Knowledge OPS

管理一本本知识书的档案、构建边界与接续入口。批注工作台与双目标构建底座（`dev` / `publish`）封装在 `web-knowledge` 的 `assets/engine/` 中；本 OPS 负责项目台账登记、迭代演化留痕、验收证据与发布前边界核对。

## 本地写作版与公开分享版边界

- 每本书区分两类生成物：**本地写作版（`dev`，默认 `index.html`）**含批注工作台、困惑根因分析与记忆层视图，仅供作者本地读写与 AI 闭环迭代；**公开分享版（`publish`，默认 `dist/index.html`）**由 `node rebuild.mjs --target publish` 生成，剥离全部批注工作台与消费回执。
- 凡涉及在线预览（如 Cloudflare Tunnel/Pages）、静态站点发布或发给外部读者时，**只允许交付通过 `validate-book.mjs --mode built --target publish` 校验的 `publish` 成品**，禁止把带批注台的 `dev` 版发布出去。

## 安装与触发

安装或配置时读[可选全局前置](references/global-agents-prompt.md)。安装 Skill 不等于允许改写全局指令；未获该范围授权时保持按需调用。普通使用直接进入下面流程。

分类已确定为 **project = 一本独立知识书**；按[组织模型](references/ops-model.md)处理，不再要求用户选择四个 domain、固定页面或 feature 层级。

## 按需定位

1. 从当前宿主提供的 Skill 目录或注册表解析本 Skill 的实际根目录；源码与安装链接只选一份权威档案源。
2. `node <skill-root>/scripts/projects.mjs list --json` 列出已登记项目；空库返回空列表，不为查询创建目录。
3. 命中一本书后用 `show --project <key> --json` 取得原档案、实际工程与本次 Git 观察。只读该项目入口及本轮所需材料，不扫描所有书的正文。
4. 继续内容设计、修订或验收时，从当前安装目录发现 `web-knowledge`，读其入口，再按需读其 `references/contracts.md`。不硬编码另一台机器或仓库布局。
5. 核实本轮用户目标、实际独立 Git 根和已有未提交改动；记录不能扩大执行范围。

## 登记与维护

创建某本书已经获准且真实工程存在后：

```bash
node <skill-root>/scripts/projects.mjs register --project <stable-key> --book <book-root> --json
```

工具从实际 `book.build.json` 声明的 referencesIndex（缺省 `references/index.md`）读取 `kb-index` JSON 中的 bookId 与版本；核实独立 Git 工程，再更新本机项目入口及总导航。可选标题与类型标签不决定书内目录。命令、参数与恢复读[登记工具](references/project-registry.md)。

- 同一 key 不得改指另一本书；同一 bookId 不得重复登记到另一个 key。
- 路径真实迁移时明确使用 `--relocate`，保留书身份和历史依据；命令不会移动工程。
- 补充需求、重要决定、修订报告与证据时，按用途更新原项目的既有材料，不固定文件套餐。
- `show` 的 liveGit 是本次只读观察；入口中的 observedGit 是登记快照，不能当作后台实时状态。

## 每轮收尾

按[归属与写回](references/knowledge-schema.md)处理已授权任务的实际结果：更新原档案、来源与未完成项，维护导航并读回。完成、失败或中断均如实记录；纯检索且没有重要新增时无需制造记录。

正文和图集源文件、当前规则与读者档案仍在书工程中；OPS 引用唯一位置。书内 references 的类型、分组和目录可以自由生长，不复制为另一份知识库，也不把单书偏好自动提升成跨书画像。

## 私有边界

`projects/` 整体由 Git 忽略；设备路径、工程身份和运行证据保留在所属项目。共享规则与脚本不包含实际用户机器信息。安装或同步到其他机器只传共享文件，不能顺带复制项目档案、凭据或私人笔记。

工具不自动提交、推送、公开仓库、部署、生成媒体或执行浏览器操作。涉及这些行动，沿用用户实际授权与目标设备的适用 OPS。
