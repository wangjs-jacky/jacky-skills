# 统一报告目录契约与通用 Kami 编译器

为避免每次调研重抄 HTML/CSS 与反复踩排版坑（如侧栏目录无法独立滚动、本地路径泄漏、词条未高亮），本 Skill 固定采用「结构化目录 + 零依赖 Node.js 编译器」模式。

## 一、输入目录结构

```text
<RESEARCH_DIR>/
├── manifest.json          # 报告元信息、首页 4 项核心指标、页签配置与免责声明
├── glossary.json          # 结构化专业词汇与背景图鉴（驱动词库页检索 + 正文点击弹窗）
├── docs/
│   ├── distill.md         # 页签 1：通俗精读与多方观点蒸馏
│   ├── report.md          # 页签 3：完整调研报告（全证据链与分平台审计）
│   └── ledger.md          # 页签 4：可核验一手来源台账（仅含规范公开链接）
└── transcripts/           # 可选：本机私有逐字稿与 OCR 底稿（永不进入编译产物）
```

## 二、Schema 约定

### `manifest.json`

```json
{
  "brandMark": "赣锋锂业观点调研",
  "pageTitle": "赣锋锂业（002460）跨平台观点调研 · 紙",
  "description": "2026年底雪球、B站、抖音与小红书深度观点蒸馏与评论区审计。",
  "eyebrow": "跨平台自媒体观点调研 · 2026 年 12 月",
  "headline": "赣锋锂业从 91 元跌回 33 元：\n全网多空到底在吵什么？",
  "subtitle": "汇总雪球热帖与海关数据、B 站与抖音深度原声、小红书财报拆解及四平台高赞评论区。",
  "metrics": [
    { "value": "86 分钟", "label": "8 份核心视频完整原声转写" },
    { "value": "16 页", "label": "雪球海关表与小红书原图 OCR" },
    { "value": "36 条", "label": "产业指标 · 术语 · 人物词库" },
    { "value": "6 派 / 5 辩", "label": "剥离情绪噪声后的多空主线" }
  ],
  "footerLeft": "紙 · Kami 排版规范 · 仅作公开信息与社区观点整理，不构成任何投资建议",
  "footerRight": "核验日期：2026-12-24",
  "tabs": [
    {
      "key": "distill",
      "label": "通俗精读 · 观点蒸馏",
      "eyebrow": "01 · 通俗精读与观点蒸馏",
      "title": "把多空吵架翻成人话：6 大派系与 5 场交锋",
      "tip": "阅读小提示：正文里带墨蓝虚线的专业术语、矿山或核心人物均可直接点击弹出大白话解释。",
      "file": "docs/distill.md",
      "stripLeadingMeta": true
    },
    {
      "key": "glossary",
      "label": "行业术语与背景图鉴",
      "eyebrow": "02 · 专业词汇与背景速查",
      "title": "行业术语、核心指标与人物矿山图鉴",
      "searchPlaceholder": "输入缩写、矿名或公司名（如 LCE、枧下窝、PB、AISC）…",
      "type": "glossary"
    },
    {
      "key": "report",
      "label": "完整证据与评论审计",
      "eyebrow": "03 · 完整调研报告（全证据链）",
      "title": "硬事实底座、分平台深度拆解与评论区去水审计",
      "tip": "本篇保留行情财报锚点、四平台一线原话与高赞评论反驳对照。",
      "file": "docs/report.md",
      "stripLeadingMeta": true
    },
    {
      "key": "ledger",
      "label": "一手来源台账",
      "eyebrow": "04 · 可核验原始出处",
      "title": "跨平台视频、帖子、OCR 与公开资料台账",
      "file": "docs/ledger.md",
      "wide": true
    }
  ]
}
```

### `glossary.json`

```json
{
  "categories": [
    { "id": "metric", "label": "估值与周期指标", "heading": "一、估值与行业周期指标", "cols": ["指标 / 缩写", "一句大白话", "怎么看 / 常见陷阱"] },
    { "id": "industry", "label": "锂电产业链术语", "heading": "二、锂矿与电池产业链高频词", "cols": ["术语 / 缩写", "中文含义", "在当前博弈里为什么关键"] },
    { "id": "entity", "label": "矿山、公司与人物", "heading": "三、高频矿山、机构与代表人物", "cols": ["对象", "背景身份", "在这轮周期里扮演什么角色"] }
  ],
  "items": [
    {
      "key": "LCE",
      "aliases": ["LCE", "碳酸锂当量"],
      "cat": "industry",
      "zh": "碳酸锂当量（Lithium Carbonate Equivalent）",
      "brief": "把锂辉石矿、卤水、氢氧化锂、硫酸锂全部折算成统一标准的碳酸锂重量，方便跨矿种比较全球供需总量。"
    }
  ]
}
```

## 三、编译与验收命令

```bash
node "<SKILL_DIR>/scripts/build-report.mjs" \
  --input "<RESEARCH_DIR>" \
  --output "<RESEARCH_DIR>/site/index.html"
```

编译器内置强校验门禁：

- 严禁产物中出现本机用户主目录、外置卷或临时目录绝对路径；
- 严禁目录中混入 `transcripts/` 私有底稿链接；
- 强制校验 Kami 排版不变量（无 `rgba(`、无 `font-weight: 600/700`、无 `font-style: italic`）；
- 自动开启桌面端右侧 `.toc-rail` 独立滚动与移动端折叠目录。
