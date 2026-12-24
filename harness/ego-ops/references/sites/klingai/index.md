---
site: klingai
domains:
  - klingai.com
aliases:
  - 可灵AI
updated: 2026-12-22
---

# klingai

## 平台特征

- 创作台网格页属于 SPA 前端路由，直接访问无参数 `/app/creations/grid` 或在该页强制硬刷新易返回 `HTTP Status 404`；稳定入口为先打开 `https://klingai.com/app/`，再点击侧栏「生成」链接进入当前项目的创作列表。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [inspect-membership-balance](operations/inspect-membership-balance.md) | 在已登录的可灵AI创作台查看当前灵感值和会员到期时间，不触发生成或扣费 | low | 2026-12-21 | [操作](operations/inspect-membership-balance.md) |
| [fill-kling45-quote](operations/fill-kling45-quote.md) | 在已登录的可灵AI创作台上传首帧图片、填写提示词并调整清晰度与时长参数，核对灵感值报价而不触发扣费提交。 | low | 2026-12-22 | [操作](operations/fill-kling45-quote.md) |

## 站点级陷阱

- 创作台网格页直接 `page.reload()` 或直访裸 `/app/creations/grid` 路径会触发服务端 404；回退到 `https://klingai.com/app/` 并通过侧栏「生成」重新路由即可恢复。
- 创作台网格页渲染卡片与流媒体时调用 `page.screenshot()` 易触发 15s 帧渲染超时；排查任务状态与拉取成片元数据优先使用 `page.evaluate()` 读取页面状态或拦截同源 XHR 响应。
- 底部模式下拉切换到「全能参考」会静默将模型由 `Kling 4.5 Preview` 降级为 `Kling 4.0`（时长上限 10s）；在 `Kling 4.5 Preview` 下使用多图参考（支持最多 9 张与长时长样片）的真实入口为保持「关键帧」→ 点击「首帧」→ 切换到菜单内的「多图参考 Beta」标签上传。上传完成后，原有的「首帧」「尾帧」两个独立槽位会同时消失并替换为单个 `button[aria-label="参考"]`（内含 `28×28` 拼图缩略图）及 `button[aria-label="删除"]`——即 `首尾帧` 与 `多图参考 Beta` 互斥，无法同时使用独立「尾帧」槽位，若需锁定结尾画面需作为额外参考图（如 `@图片5`，上限 9 张）传入并在结尾分镜中显式引用。
- 提示词正文包含真实名人/运动员姓名、动漫作品名、创作者姓名或国家/赛事名时，任务可能在提交后被后端以 `CM_EXT.OutputCopyright` 拦截并退回灵感值；保留参考图视觉引导、将正文改写为纯视觉特征锚点后可正常出片。
- 富文本输入框（`.tiptap.ProseMirror`）需先经真实点击聚焦后再派发 `ClipboardEvent('paste')`，仅在 `evaluate` 内调用 `.focus()` 可能写入为空；多图模式下纯文本粘贴 `@图片1` 不会生成真实引用标签，必须逐段粘贴并在引用处键入 `@` 后按文本精确点击 `.mention-list` 项生成 `.media-tag-wrapper`（勿用 `ArrowDown` 偏移选择），提交前硬校验参考图缩略图数量与各 `data-id` 标签计数。
- 创作台列表经 XHR 请求带一次性签名参数的 `/api/creation/v4/projects-assets/feeds`，重放旧 URL 会返回空 `listGroup`；通过 SPA 切换「首页」→「生成」触发新请求即可读取 `taskInfo.inputs` 长度核验后端实际收到的参考图张数（为 0 代表上传未挂稳即提交）。
- 实测经「多图参考 Beta」提交 4–5 张独立参考图时，若第 0 秒未直接锚定某张特写参考图而是起新镜头，成片前约 `0.50–0.71s`（12–17 帧）可能闪现参考图合成拼图后再切入第 1 镜；需在验收时以 24fps 逐帧检查开场 1 秒并在准确切点（如 `0.500s`）帧级裁除。
- `Kling 4.5 Preview` 多图参考 Beta 480p 样片实测按 `4 灵感值/秒` 精确计费（27s = 108 灵感值、35s = 140 灵感值），支持 48 处真实 `.media-tag-wrapper` 标签与约 3,800 总字符完整提交；点击提交后余额与「创作中」状态可能延迟 5–8 秒刷新，须先只读复查余额与顶部队列再判断是否需要重试，切勿连续双击造成重复扣费。
