# 知识书工程的组织模型

project 对应一本持续维护的知识书，使用稳定 key；书名、页面、风格、Git 分支或一次迭代不成为另一项目。技术类、思考类等只作 bookTypes 标签，可多选，不强制书采用某种结构。

实际工程独立存放，并使用自己的 Git 仓库。OPS 中的 `projects/<project>/` 保存档案，不承载开发源码、依赖或构建目录。登记工具拒绝将本 Skill 或其 Git 仓库伪装成一本书。

## 最小档案

- `projects/index.md`：派生的实际项目导航；不保存第二份当前状态。
- `projects/<project>/index.md`：书身份、工程入口、背景、`styleOrigin` 与必要材料的薄导航。
- `styles/<slug>--<wkp-id>.md`（可选，Git 忽略）：用户经 `draft → seal` 冻结签发的不可变个人写作风格配方（`wk-style` 机器块 + `contentHash` + 表述/叙事/配图/交互/金标准样本），按 `WKP-<8位>` 不可变码与 `parentStyleId` 演化；待审草稿暂存 `styles/drafts/`，通用示范风格归 `web-knowledge/assets/styles/`。
- 其他需求、决定、过程、报告或证据：实际发生后按用途创建，从原入口可达。

项目入口的 `wk-project` JSON 区块供确定性检索；前后 Markdown 留给人和 Agent 写背景、实际问题与接续依据。机器区块只登记身份与观察，不替代正文。

除按书维护的 `projects/` 与显式蒸馏的 `styles/` 外，不建立并行的 experience、instance、feature 或 operations 档案层。需要细分材料时依本书实际目标组织；书内 references 仍可自由扩展。

登记新书、维护同书真实结果和补充同范围材料按已有授权进行。改变项目身份、工程归属或扩大范围时核对用户指令；记录维护不是新授权。移动或改名保留 bookId 和可追溯引用。
