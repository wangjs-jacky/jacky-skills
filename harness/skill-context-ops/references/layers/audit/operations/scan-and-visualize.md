---
id: "skill-context-ops.audit.scan-and-visualize"
title: "三端扫描与交互式 HTML 诊断/验收图"
summary: "扫描三端目录、历史日志与全局指令，算清上下文构成并输出主题自适应交互式 HTML。"
layer: audit
operation: scan-and-visualize
status: verified
last_verified: 2026-12-25
use_when:
  - "需要全面盘点当前环境 Skills、全局指令与宿主扩展的上下文占用"
  - "需要用可视化 HTML 展示现状瓶颈或优化前后实测对比"
avoid_when:
  - "只需查询单个 Skill 是否被调用过（直接用 skill-usage-audit）"
---

# 三端扫描与交互式 HTML 诊断/验收图

## 目标

产出可信的三端上下文占用账本（精确字符数、透明估算 Token、真实活跃会话数、死链与重复副本清单），并生成一份零外部依赖、支持浅/深色主题的交互式 HTML 诊断报告（或优化前后验收对比图）。

## 前置条件与授权边界

- 纯只读扫描与本地暂存 HTML 生成无需额外写权限；生成文件落入会话暂存目录或本 Skill 的 gitignored `local/`，不污染代码仓库。
- 严禁将全局指令中的密钥、私人项目路径或完整对话日志写入 HTML 或共享文档。

## 执行步骤

1. **运行扫描脚本收集结构化事实**：
   ```bash
   node scripts/scan-context.mjs --json
   ```
   确认脚本同时扫描：
   - `~/.agents/skills`、`~/.codex/skills`、`~/.gemini/skills` 及宿主内置目录（区分软链/实目录/断链、检查 `disable-model-invocation: true` 与 `agents/openai.yaml` 的 `allow_implicit_invocation: false`）；
   - `~/.claude/CLAUDE.md` 与 `~/.codex/AGENTS.md` 分节体积；
   - 同名不同 `realpath` 的跨根双份副本；
   - 三端真实使用日志：Claude Code（`~/.claude/projects` 正式 Skill 调用）、Codex（`~/.codex/sessions` 启发式读取 `SKILL.md`）、Antigravity（`~/.gemini/antigravity-cli/brain` 中 `transcript.jsonl`，**必须用 `rg --hidden --no-ignore`** 穿透 `.system_generated` 隐藏目录）。
2. **核对开局总基线与帕累托结构**：
   - 若可从当前新会话首步日志读到真实 `input_tokens`，用来校准 Skills 占空会话开局的比例；
   - 计算 Top 20 高频 Skill 贡献的调用占比与 Token 占比，以及 0 使用 / 仅用 1 次的浪费占比，识别整包套件（如多子包云套件、多入口笔记套件）与超长 description 巨无霸。
3. **构建并预览自包含 HTML**：
   - 使用零外部 CDN 的单文件 HTML + 内联 SVG（四象限散点图、按领域堆叠条、交互式瘦身模拟器或五轮前后对比曲线、全量可搜索筛选表、三端与全局指令面板）；
   - 若通过 Paws / Happy 内联渲染，严格遵守：透明 `html/body`、使用宿主 CSS 变量（注意宿主 `--chart-4` 常为紫色、`--chart-5` 常为红色，需以预览图实测校准语义色）、不在 `:root` 重定义宿主变量、不用 `vh/vb/vmax` 单位；
   - 先用预览工具分别检查浅色与深色模式截图，确认零控制台错误、零文字重叠、零数值硬编码后，再正式内联渲染并附带本地路径。

## 成功标准

- 三端目录数、断链数、重复目录数、Token 估算与历史会话数均由脚本实时算出，无手算或硬编码残留；
- HTML 在浅色与深色模式均无控制台报错、无缺失资源、无标签遮挡，且交互筛选/悬浮提示正常工作。

## 常见坑与恢复

- **坑 1：Antigravity 日志扫出全 0** → 根因是 `.system_generated` 为隐藏目录，`rg` 默认跳过；加 `--hidden --no-ignore` 即可恢复真实数百会话数据。
- **坑 2：将刚链接的新 Skill 误判为僵尸** → 必须同时展示 `SKILL.md` 与软链 `mtime`，把近 7–14 天新入库项单独标出。
- **坑 3：把提示词目录枚举误当成 Codex 调用** → 统计 Codex 插件/MCP 用量时必须限定在 `function_call` 或实际读文件工具参数，不能全文件 `grep`。
- **坑 4：前端模板嵌套反引号导致 JS 语法错误** → 用独立 `.html` 模板加占位符替换，生成后提取 `<script>` 用 `node --check` 校验语法。

## 证据与验证边界

- **2026-12-25**：在 macOS 多引擎环境实测扫描 773 个历史会话（Antigravity 625、Codex 120、Claude Code 28）与 140+ 技能目录，生成初始诊断版与五轮瘦身后对比版 HTML，浅/深色预览零报错、零遮挡验收通过。
- **验证边界**：Token 为多引擎折中公式估算（已同步标明 Claude BPE 与 Gemini/o200k 差异区间），模型未留痕的内联复用无法从日志统计。
