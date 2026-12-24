# 系列画布、外部参考学习支线与换机接续

> 范围说明：**原创制作主线不走“拆几百帧对比原片”的步骤**。本页的参考拆帧工具仅在用户发来喜欢的外部参考视频、希望提炼某段节奏或动效做法时按需调用。

## 跨期系列画布（`series.canvas`）

使用同一份本地 JSON Canvas（`series.canvas`）跨期保存系列资料、角色包索引、用字参考、外部参考做法卡与跨期审片规则。打开画布以 `series.canvas` 所在目录为工作区根，即可查看相对路径媒体与连线。

- 开工先读系列资料卡中的角色包版本、声音版本、用字出处，打开实体文件核对。
- 单镜修改留在本期 `06-review/review-report.md`；用户明确说“以后都这样”时，再把原话、适用情形和示例追加到系列做法卡。
- 不能把 Agent 的自动测量或仅仅打开文件记成“用户认可”；得到用户对同一范围的明确评价后才写认可记录。

## 可选支线：从外部参考片学习局部做法

仅当用户指定某支参考片与喜欢的时间段时，按原始 PTS 仅索引该区间（不做无目的全片抽帧）：

```sh
node "$SKILL/scripts/reference.mjs" "$VIDEO" 12 18 "$EPISODE/reference-study"
```

按需将观察结果写成卡片并追加到系列画布（`source` 来源卡 / `pattern` 做法卡 / `shot` 本期镜头卡 / `feedback` 反馈卡）：

```sh
node "$SKILL/scripts/canvas.mjs" "$SERIES" "$EPISODE/new-cards.json"
```

- `SERIES` 传 `-` 时依次读取 `MOTION_VIDEO_SERIES` 与本机私有 `studio.local.json` 的 `seriesDir`；只传目录不传新卡时返回画布路径。
- 重复 ID 或缺失父节点会报错，不会覆盖已有画布内容。

## 换机接续

- 只换聊天设备、执行机器仍选原机器时，继续读取原机现行系列目录。
- 更换执行机器时，以用户带来的系列目录或解压资料包作为工作区根，先打开其中的 `series.canvas`，逐一核对人物包、字体和相对媒体真实可读；本次显式传入该目录给 `canvas.mjs`，`plan.json` 的 `seriesDir` 用相对路径指向它。
- 仅在用户明确要求将其设为新机默认系列时，才设置 `MOTION_VIDEO_SERIES` 或更新私有 `studio.local.json`。新机的 Gemini 写作角色、MotionHarness CLI 与声音引擎需分别核对。
