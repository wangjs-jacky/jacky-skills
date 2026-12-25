---
name: motion-video-studio
description: 以口播稿为核心，按单期 Markdown 文件夹协作制作漫画与动效讲解视频：经口播定稿、分镜两轮迭代和带声样段三次人工确认，内建漫画画风锁与声音去底噪客观体检，交付可编辑 MotionHarness Pro 工程和 MP4。也支持按需拆解外部参考片并写入跨期画布。
disable-model-invocation: true
---

# Motion 视频制作台

一切画面、配音和动效都为**口播稿**服务。新期制作默认在一个独立单期文件夹内以 **Markdown 为主**推进，只为脚本消费/产出的环节保留最少 3 个机器 JSON（`style-lock.json`、`voices.json`、`plan.json`）。只学外部参考片时走独立学习支线，不新建整期。

## 启动一期：初始化目录与读取系列资料

1. **取回系列资料。** 优先使用用户本次指定的系列和资产版本。要求沿用时，用 `node "$SKILL/scripts/canvas.mjs" -` 定位默认系列画布，实际读回角色包版本、声音版本与用字参考。跨会话只认画布与实体文件，不依赖聊天记忆；换执行机按[换机接续](references/learning.md#换机接续)核对。
2. **初始化单期文件夹（Markdown 优先）。** 运行脚本建立标准目录、审稿清单、两轮迭代模板和风格锁骨架：

```sh
node "$SKILL/scripts/init-episode.mjs" "$EPISODE_DIR" --title "本期主题" --bias balanced --series "Jackie"
```

目录分工：`00-episode.md`（软倾向配置，不绑死图片/动效比例）→ `01-script/`（口播唯一源头）→ `02-storyboard/`（两轮迭代与工具路由）→ `03-assets/`（漫画风格锁 + 真实录屏）→ `04-audio/`（配音先于画面定帧 + 去底噪硬门禁）→ `05-motion/`（成熟动效装配 + 字体绑定）→ `06-review/`（客观数据体检 + 原速看片返修）。

## 三道人工确认关口（每关停下来等真实答复）

在对话里直接给出当前可审产物与一个具体问题，收到用户答复再进入下一阶段。只在用户明确交由 Agent 全权处理的范围内跳过等待；“帮我做成片”默认仍走以下三关。

### 关口 1｜写口播稿与定强观点（`01-script/`）
读 [口播与分镜导演规范](references/script-and-storyboard.md)。
- 优先把初稿/表达提炼交给本机可用的 **Gemini 写作子代理**（在宿主查询已配置的写作角色与模型；有资料无稿时起草钩子与口播，已有定稿时保留原文只提炼主旨与指歧义）。
- 主 Agent 逐项核对事实证据，填实 `02-intent-and-beats.md`、`03-oral-script.md` 与 `04-script-checklist.md`（必过**强观点、黄金 25 秒、先立认知、每 35–50 秒张弛包袱、短句口语**）。**口播未定稿前，不动一帧画面、不画一张图。**

### 关口 2｜分镜轻编排、自主探索与强制两轮迭代（`02-storyboard/`）
读 [口播与分镜导演规范](references/script-and-storyboard.md#分镜两轮迭代与本机工具路由) 与 [自主探索导演引擎](references/creative-director.md)。
- **从修辞意图自主起镜（拒绝抄单支视频）**：先标出每句口播的修辞意图（否定避坑 / 主体对比 / 细节实证 / 控制变量包袱 / 多方案展开 / 数据跃迁 / 故事微场景），再从高密度舞台动效、多主题动态底板（`diagonal-watermark` / `studio-blueprint` / `warm-editorial` / `focus-theater`）与浅景漫画中自主配对；强制遵守 Anti-PPT 闸门（禁连镜同型、超 3.5 秒镜必有 ≥2 拍状态演进）并预留 **20%–30% Wildcard 自由探索槽**发明新动效。
- **路由复用本机成熟能力**：痛点/比喻 → 漫画 A-roll（委派 Codex 生图专员 + `image-ops`）；真实软件操作 → 本地实录或 `ego-ops` / `ego-browser` / `web-e2e`（**严禁拿假界面冒充实录**）；结构/对比/数据 → 成熟动效组件（MotionHarness Pro / HyperFrames / `frame-smith` / `openmotion` / Shotcraft，克制判断查 `motion-ops`）；提示词 → 滚动白纸文档卡。
- **防 AI 偷懒的强制两轮迭代**：先过 `02-iter1-structure-check.md`（查整体结构、动效密度与探索槽），再逐镜填完 `04-iter2-three-questions.md`（**① 表达什么 ② 为何选这个设计 ③ 带来什么结果**），答不出来说明在凑数，直接重写。产出 `05-production-todo.md` 交用户审定。

### 关口 3｜先定干声与两块客观硬体检，再交带声样段（`03-assets/` + `04-audio/` + `05-motion/`）
- **客观硬模块 A（声音去底噪、体检与 BGM 混音）**：读 [声音去底噪与声学体检](references/audio-qc.md)。用 `narrate.mjs` 或 `audio-qc.mjs clean` 对分句干声体检达标（停顿底噪 P05 ≤ -52 dBFS、SNR ≥ 32 dB、句间 P90–P10 ≤ 2.0 dB、响度 -18 ± 1.5 LUFS、真峰值 ≤ -1.5 dBTP）；干声验收通过后，可用 `mix-audio.mjs` 侧链混入已授权的 Suno 原创纯器乐 BGM 与轻音效。
- **客观硬模块 B（Codex 专员生图、多穿搭与风格锁）**：读 [漫画风格锁与资产对账](references/style-lock.md) 与 [Codex 生图专员协议](references/codex-illustrator-agent.md)。锁定身份 4 件套，按情境切换衣橱穿搭并绘制「前景实色 + 后景 30% 低对比浅线故事微场景」；记入 `03-assets/prompt-ledger.md` 后运行 `audit-assets.mjs` 校验哈希、色板、生成 `contact-sheet.jpg` 并完成工程 SHA-256 100% 替换对账。
- **样段与全片导出**：读 [原生工程构建与字库绑定](references/production.md)。先用 `build.mjs` 做 30–60 秒高难度带声样段（绑定真实字库、透明浮动头像与多主题动态底板），用户听声看字认可后再铺全片。

## 原创验收与迭代（`06-review/`）

原创视频**不做**早期模仿参考片时的“均匀抽 900 帧对比”。按 [带声审片与迭代](references/review.md) 完成两步：
1. **自动化客观体检**：核对 `04-audio/audio-qc.md`、`03-assets/style-audit.md`（含 SHA-256 100% 替换）及全片均镜时长、字幕 ≤ 16 字与镜缝无遮挡；
2. **原速带声看片返修**：记录用户原话、镜号、时间码与问题归属层（L1 口播 / L2 分镜 / L3 生图 / L4 声音 / L5 动效），只定向重渲受影响镜及接点并留同段 A/B，结束后将有效做法回写跨期画布。

## 可选支线：学习外部参考片

只有用户明确发来外部参考视频想拆某个动作时，读 [系列画布与参考学习](references/learning.md)，按需调用 `reference.mjs` 仅拆选中区间，将来源卡与做法卡接入 `series.canvas`。

将本 Skill 目录作为命令中的 `$SKILL` 根；单期文件、素材、工程与画布放在所选工作区，每次返修使用新版本目录，避免覆盖历史产物。
