# 从本期素材构建原生工程（`05-motion/`）

制作 Agent 根据已通过两轮迭代的分镜表（`02-storyboard/03-storyboard-v2.md`）与通过声学体检的干声（`04-audio/processed/`），编写最小机器输入 `05-motion/plan.json` 并构建 MotionHarness Pro 工程。

```json
{
  "title": "从材料到结果",
  "fps": 30,
  "fonts": {
    "display": "../03-assets/fonts/ZCOOLKuaiLe-Regular.ttf",
    "body": "../03-assets/fonts/NotoSansSC-Regular.ttf"
  },
  "shots": [
    {
      "id": "S01",
      "kind": "chapter",
      "step": "第一步 · 定表达",
      "title": "先定口播，再做画面",
      "text": "所有画面都为口播服务。",
      "audio": "../04-audio/processed/S01.wav"
    },
    {
      "id": "S02",
      "kind": "portrait",
      "step": "第一步 · 定表达",
      "title": "先选素材",
      "text": "先把这一期的核心素材收齐。",
      "image": "../03-assets/generated/S02-host.png",
      "audio": "../04-audio/processed/S02.wav"
    },
    {
      "id": "S03",
      "kind": "flow",
      "step": "第二步 · 合成",
      "title": "三路汇聚出结果",
      "text": "口播、素材和动作汇入同一镜头。",
      "labels": ["口播", "素材", "动作"],
      "result": "可编辑镜头",
      "audio": "../04-audio/processed/S03.wav",
      "cards": ["three-inputs"]
    }
  ]
}
```

## 约束与内置镜头类型
- 所有路径相对 `plan.json` 解析；`seriesDir` 相对 `05-motion/` 通常为 `../../..`（指向系列根目录 `series.canvas`）；镜号起点由前镜帧数累加，镜长取实际录音帧数上取整。
- **统一品牌舞台包装**：
  - `backdrop` + `watermark`：B-roll 代码镜支持按情绪全局或逐镜切换 4 套动态底板（`diagonal-watermark` 斜向 `-16°` 漂移品牌水印、`studio-blueprint` 暖米蓝图光斑、`warm-editorial` 暖纸手绘波浪、`focus-theater` 深松绿聚光灯暗场）；
  - `avatar`：配合纯透明底（RGBA）大头贴在左下角显示随说话轻跳的活体头像与 3 条律动绿色声波线；A-roll 全幅漫画默认隐藏防重复，B-roll 自动开启（可用单镜 `cornerAvatar: true|false` 覆写）；
  - 动态标点短句字幕：`episode.tsx` 保持 MotionHarness Pro 整句可编辑，渲染层自动按标点分句单行翻页，杜绝 2 行孤字折行。
- **内置 15 类镜头**：
  - **A-roll / 实录**：`still`（默认全画幅铺满、无压顶大标题、带微妙 Ken Burns 呼吸，加 `showTitle: true` 才显示顶标）、`portrait`（大字主讲＋徽章）、`recording`（用 `video` 提供已裁好并静音 `-an` 的真实录屏或实片对比 MP4/WebM；默认带轻阴影影院画框＋可选标题，加 `fullBleed: true` 可全画幅铺满展示分屏对比片）；
  - **高密度 Xilo 级舞台动效 B-roll**：
    - `card-reject`：多张立体阴影白卡依次弹入，按词序逐张抖动＋红叉划掉＋灰化（`labels`）；
    - `hero-equation`：角色白卡居中弹入→平滑左移让位→右侧大符号与副行弹性撞入（`image`、`leftLabel`、`symbol`、`rightTitle`、`rightSub`）；
    - `card-fan`：2–6 张真实图卡依次亮出（2–4 张中心扇形展开，5–6 张自动切换规整多列网格展示完整衣橱/表情包）＋底标胶囊＋底部动能大字（`items: [{ image, label }]`、`heroText`、`heroSub`）；
    - `loupe-zoom`：角色白卡轻闪提示多次修改→平滑右移→左侧弹入带手柄圆形放大镜精准 `3×` 放大局部坐标＋虚线引导（`image`、`badge`、`callout`、`focusX`、`focusY`、`zoom`、`aspect`）；
    - `scroll-doc`：立体白纸文档卡自动平滑向上滚动并高亮当前核心行（`lines`、`badge`）；
    - `spotlight-punch`（Wildcard 沉淀）：深色聚光暗场划掉旧误区→弹出琥珀金高光印章金句＋旋转星芒（`crossText`、`heroText`、`punchText`、`heroSub`）；
    - `rhythm-meter`（Wildcard 沉淀）：顶部 4 拍节拍灯依次点亮＋双柱状对比与实时滚动数字计数器（`beats`、`leftLabel`、`leftValue`、`rightTitle`、`rightValue`、`badge`）；
    - `waveform-duck`（Wildcard 沉淀）：音频工程双模式可视化——`waveMode: "leveling"` 演示多句响度波动条实时压平对比（如 `10.05 dB → 1.92 dB`）；`waveMode: "sidechain"` 演示人声声波与 BGM `-15 dB` 侧链闪避联动；
    - `step-gates`（Wildcard 沉淀）：3 道人工关口/上手步骤进度轨依次绿灯放行＋节点连线动画（`gates: [{ num, title, desc }]`、`badge`）；
    - `font-showcase`（Wildcard 沉淀）：双字体层级实景对照卡（展示字标题 × 阅读字单行短句字幕＋等宽实时滚数器，适合讲排版、字体与字幕规范）；
  - **通用结构卡**：`chapter`（章节大字卡）、`flow`（2–4 项汇聚）、`compare`（双栏对比卡）、`prompt-card`（暗色提示词窗）。可选 `step` 字段在左上角渲染步骤进度胶囊。
- 需要更复杂 3D 镜头或外部组件时，优先复用本机成熟动效组件并在同一 Pro 工程内扩展，同时在 `05-motion/components-map.md` 登记出处与许可。
- `fonts` 字段可选绑定真实展示字与阅读字（`.ttf/.otf/.woff2`），`build.mjs` 会随工程拷贝并写入 `@font-face`，不再默默回退系统默认字体；随工程保留字体许可（如 OFL）并用本期文案检查缺字。

## 配音合成、构建与 BGM/音效混音命令

已有本人实录时直接跑 `audio-qc.mjs clean` 进入 `04-audio/processed/`，不重新克隆。使用本机已授权 BreezeCast 时，先从 `voice-material-ops` 解析声音版本、原生 voice ID、参考 WAV 哈希与端点到私有 `voice.local.json`，然后执行：

```sh
# 1. 合成 + 自动去底噪/稳音 + 生成 voices.json 与 audio-qc.md（声学不达标自动中断）
node "$SKILL/scripts/narrate.mjs" "$EPISODE/05-motion/plan.json" "$SERIES/voice.local.json" "$EPISODE/04-audio/processed" --trim-silence

# 2. 构建 MotionHarness Pro v3 原生工程、字幕与干声全解码验证 MP4
node "$SKILL/scripts/build.mjs" "$EPISODE/05-motion/plan.json" "$EPISODE/05-motion/sample-dry"

# 3. 可选：干声通过 audio-qc.mjs 复检后，混入 Suno 原创纯器乐 BGM（侧链闪避）与轻脆 UI 音效
node "$SKILL/scripts/mix-audio.mjs" "$EPISODE/05-motion/sample-dry/episode.mp4" "$BGM_MP3" "$EPISODE/05-motion/sample-final/episode.mp4" \
  --timeline "$EPISODE/05-motion/sample-dry/project/timeline.json" --bgm-lufs -32 --sfx
```

- 依赖 Node、FFmpeg、ffprobe 与支持 Pro 的 MotionHarness CLI（可用 `MH_BIN` 指定原生二进制）。
- 成品为 `episode.mp4`、`captions.srt`、`project/mh.json`、`project/src/`、`project/media/`、`project/timeline.json` 与 `render.json`。
- 后续返修优先在现有 Pro 工程用 `mh inspect --project "$PROJECT" --view instances` 定点修改参数、关键帧与标注；已在 Studio 手改的项目不从初始 `plan.json` 覆盖重建，导出新版本目录并保留同段 A/B。
