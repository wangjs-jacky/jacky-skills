# 浏览器录屏与快速回归指南

本指南覆盖两类按需录屏场景，均在同一个 `ego-browser` 任务空间内边操作、边验证、边采帧，避免事后二次复演：

- **快速回归预算模式**：重复执行已验证 operation 并校验全流程性能门禁（传入 `--stage-timings` 与 `--budget-ms`）。
- **普通操作录屏模式**：用户要求“把操作录下来”或“操作录屏留证”的多阶段真实操作（如审批、构建、发布等耗时可能超过 60 秒的任务），传入 `--no-budget`（或省略 `--stage-timings` 仅限制编码超时）。

普通网页任务默认不录屏；任何情况下都不得让采帧、视频编码或预算校验阻塞正常知识沉淀。

## 浏览器采帧阶段（适配 `ego-browser` v2.2.1）

### API 变更与已知限制

- 使用当前 `ego-browser` API：**`page.cdp(method, params, options)`** 与 **`page.events()`**（Target/Browser 级命令使用 `task.cdp()`），不再使用旧版 `cdp()` / `drainEvents()`。
- 所有时间参数单位均为毫秒（`page.waitForTimeout(ms)` 或 `setTimeout`），不存在秒/毫秒混用。
- **`ego-browser` v2.2.1 限制**：`page.cdp()` 与 `task.cdp()` 会拦截参数中传入的 `sessionId`，因此 `Page.startScreencast` 依赖的 `Page.screencastFrameAck({ sessionId })` 会被拒绝，无法持续确认帧流。**默认改用 `Page.captureScreenshot`（JPEG `quality: 65`）做轻量连续抽帧**，不再使用 `Page.startScreencast`。
- **`@ref` 失效提醒**：调用底层 `page.cdp()` 会立即使当前快照的 `@ref`（如 `@21`、`ref=21`）失效。**录屏期间的点击、输入和等待应改用稳定定位器**，例如 `loc=role:button[name='...']`、`loc=css:...` / `css=...`、`text=...`、`loc=href:...`，不要在抽帧后继续复用旧 `@ref`。
- **脚本运行环境**：`ego-browser nodejs` 使用 ESM，需用动态导入 `await import("node:fs")` / `await import("node:path")`；脚本不继承 shell 工作目录与环境变量，帧目录与清单路径必须直接写成绝对路径字面量（下例用 `<FRAME_DIR>` 占位）。

### 跨多轮调用的续帧模式与帧清单

复杂操作常跨多轮 `ego-browser nodejs` 脚本调用（例如中途观察页面、等待审批或云端构建）。每轮脚本复用同一 `<FRAME_DIR>` 时，先扫描已有 `frame-NNNNNN.jpg` 的最大编号并读取已有 `frame-manifest.json`，即可无缝续帧而不中断录制：

```javascript
const { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } = await import("node:fs");
const { join } = await import("node:path");

const frameDir = "<FRAME_DIR>"; // 替换为本次任务的绝对目录路径
const manifestPath = join(frameDir, "frame-manifest.json");
mkdirSync(frameDir, { recursive: true });

// 1. 扫描已有帧的最大编号，跨多轮脚本自动续写
let frameNumber = readdirSync(frameDir)
  .map((name) => /^frame-(\d{6})\.jpg$/i.exec(name))
  .filter(Boolean)
  .reduce((max, match) => Math.max(max, Number(match[1])), 0);

// 2. 读取或初始化帧清单（记录每帧文件名与真实采集时间戳）
const manifest = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, "utf8"))
  : { frames: [] };
if (!Array.isArray(manifest.frames)) manifest.frames = [];

async function captureFrame() {
  const { data } = await page.cdp("Page.captureScreenshot", {
    format: "jpeg",
    quality: 65,
  });
  frameNumber += 1;
  const file = `frame-${String(frameNumber).padStart(6, "0")}.jpg`;
  writeFileSync(join(frameDir, file), data, "base64");
  manifest.frames.push({ file, capturedAtMs: Date.now() });
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  return file;
}

// 3. 录屏期间使用稳定定位器，避免因 page.cdp() 导致 @ref 失效
await captureFrame();
await page.click("loc=role:button[name='Save']", { label: "click save button" });
await page.waitForSelector("css=.save-status-ready", { state: "visible" });
await captureFrame();
```

抽帧节奏与安全建议：

1. 在关键页面进入、点击/填表前后、状态变化和最终验证结果处调用 `captureFrame()`；需要表现短动画或连续滚动时，拆成小步配合 `await page.waitForTimeout(150)`（或 `setTimeout` 120–200ms）逐帧采集。
2. 遇到 AI 思考空档、人工审批或长构建等待时，无需高频刷屏采帧；即使两轮脚本间隔数十秒，编码阶段也会按 `--max-wait-ms` 自动限幅。
3. 若页面短暂无响应导致 `Page.captureScreenshot` 报 `EGO_PAGE_UNRESPONSIVE`，最多重试一次，不要让采帧异常掩盖或阻断真实操作验证。
4. 帧清单与阶段耗时 JSON 仅记录脱敏文件名、毫秒时间戳和阶段耗时，**不得写入用户名、认证材料、Cookie、签名 URL 或完整业务响应**。

### 阶段耗时文件（快速回归或需要耗时明细时可选）

```json
{
  "stages": {
    "openEntry": 5004,
    "navigate": 7138,
    "extractAndVerify": 2152
  },
  "totalMs": 14294
}
```

字段名可按 operation 调整，所有值均为非负毫秒数。

## 编码阶段

浏览器阶段结束后执行一次 `render-regression-video.mjs`（脚本使用 `realpathSync` 校验入口，可直接通过本 Skill 的软链路径调用）。脚本先在临时文件编码，校验通过后原子替换目标 `.mp4` 并清理临时文件。

### 模式 A（推荐）：按真实时间戳可变时长合成 + 智能剪等待

传入 `--frame-manifest` 后，脚本自动生成临时 `ffmpeg concat` 清单：

- 每帧按相邻帧 `capturedAtMs` 真实时间差计算展示时长；
- 低于 `--min-frame-ms`（默认 `120`）的快速连拍自动保底，避免一闪而过；
- 高于 `--max-wait-ms`（默认 `1500`）的 AI 思考空档或长等待自动压缩到上限，动作本身保留自然节奏；
- 尾帧默认停留 `500ms`（受 `[--min-frame-ms, --max-wait-ms]` 限幅），便于看清最终验收状态。

**普通操作录屏留证（不限总时长预算）**：

```bash
node "${EGO_OPS_DIR}/scripts/render-regression-video.mjs" \
  --frames "$FRAME_DIRECTORY" \
  --frame-manifest "$FRAME_DIRECTORY/frame-manifest.json" \
  --min-frame-ms 120 \
  --max-wait-ms 1500 \
  --no-budget \
  --output "$OUTPUT_MP4"
```

**快速回归预算模式（严格校验全流程总耗时 <= 60s）**：

```bash
node "${EGO_OPS_DIR}/scripts/render-regression-video.mjs" \
  --frames "$FRAME_DIRECTORY" \
  --frame-manifest "$FRAME_DIRECTORY/frame-manifest.json" \
  --stage-timings "$TIMINGS_JSON" \
  --budget-ms 60000 \
  --output "$OUTPUT_MP4"
```

若省略 `--frames`，`--frame-manifest` 默认以清单文件所在目录作为帧目录；`--frame-manifest` 与 `--input-fps` 互斥。

### 模式 B（向后兼容）：固定帧率均速模式

已有仅产出 `frame-000001.jpg` / `frame-000001.png` 连续序列帧的流程无需改动，继续使用固定帧率模式：

```bash
node "${EGO_OPS_DIR}/scripts/render-regression-video.mjs" \
  --frames "$FRAME_DIRECTORY" \
  --stage-timings "$TIMINGS_JSON" \
  --output "$OUTPUT_MP4" \
  --budget-ms 60000
```

固定帧率模式下，帧文件必须从 `frame-000001.jpg` 或 `frame-000001.png` 开始连续编号且扩展名一致；可通过 `--input-fps` 显式指定输入帧率。

## 预算模式与验收口径

| 模式 | 触发参数 | 预算校验行为 | 适用场景 |
|---|---|---|---|
| `workflow`（快速回归预算） | 传入 `--stage-timings`（可选 `--budget-ms`，默认 `60000`） | 严格校验 `browserTotalMs + encoderTotalMs <= budgetMs`；浏览器阶段已超预算时直接跳过编码 | 已验证 operation 的快速回归性能门禁 |
| `encode-only`（仅编码超时） | 未传 `--stage-timings` 且未传 `--no-budget` | 仅校验编码自身耗时不超过 `--budget-ms`（默认 `60000`），不因浏览器录制跨度长而拒编 | 轻量录屏留证，无需记录浏览器阶段耗时 |
| `disabled`（无预算限制） | 传入 `--no-budget`（不可与 `--budget-ms` 同时传入） | 关闭总时长预算校验，仅保留编码防卡死安全上限；可同时携带 `--stage-timings` 保留耗时统计 | 审批、构建发布等总耗时 > 60 秒的多阶段操作录屏 |

快速回归验收时，结构化输出中的 `budget.mode` 应为 `"workflow"`、`budget.withinBudget` 必须为 `true`，且 `timings.workflowTotalMs <= budget.limitMs`。功能正确但超过预算时，不得宣称快速回归成功，应保留阶段耗时并定位最慢阶段。

普通操作录屏验收以 `status === "ok"`、输出 MP4 可播放且画面覆盖关键操作与验证证据为准；`manifest.cappedWaitCount` 与 `manifest.trimmedWaitMs` 可用于确认超长等待已按预期压缩。

已验证参考量级：65 帧的浏览器阶段约 14.3 秒，`veryfast` 编码约 0.9 秒。该数字仅用于发现明显退化，不是跨设备的固定保证。
