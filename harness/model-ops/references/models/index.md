---
id: model-ops.models
title: 模型清单
summary: 先按能力找到家族，再读对应操作与本机部署。
---

# 模型清单

| ID／家族 | 能力及何时读取 | 下一层 |
| --- | --- | --- |
| model.whisper | 已有音视频转文字／字幕，或检查 MLX-Whisper 环境与缓存 | [Whisper](whisper/index.md) |
| model.qwen3-tts | 文字合成语音、参考声音复用、按描述设计声音 | [Qwen3-TTS](qwen3-tts/index.md) |
| model.breezetts2 | 复用现有 BreezeCast 或播客语音服务 | [BreezeTTS2](breezetts2/index.md) |
| model.doubao-asr | 用户明确选择现有豆包云端转写，需要上传音频 | [可选云端适配](doubao-asr/index.md) |
| model.typesafe | TypeSafe Jev typed decisions；结构化问题与概率答案 | [TypeSafe Jev](typesafe/index.md) |
| model.gemini | 对真实音频提炼节奏、音色与情绪；网页MP3分析与复核已验证 | [Gemini 音频理解](gemini/index.md) |
| model.suno | 文本生成音乐／纯器乐，或复用已验证的 Suno 供应商路由 | [Suno 云端音乐](suno/index.md) |
| model.seedance | BBLABU Seedance 2.0／2.5 视频路由；先核对逐型号素材与计费条件 | [Seedance](seedance/index.md) |
| model.minimax-h3 | BBLABU MiniMax H3 视频路由 | [MiniMax H3](minimax-h3/index.md) |
| model.grok-imagine | BBLABU Grok Imagine 视频路由 | [Grok Imagine](grok-imagine/index.md) |
| model.gemini-omni | BBLABU Gemini Omni 及其目录归入 gemini 系列的 omni 路由 | [Gemini Omni](gemini-omni/index.md) |
| model.wan | BBLABU Wan 视频路由 | [Wan](wan/index.md) |
| model.muse | BBLABU Muse 视频及其目录归入 video 类的 podcast 路由 | [Muse](muse/index.md) |
| model.vidu | BBLABU Vidu 视频路由 | [Vidu](vidu/index.md) |
| model.tripo3d | BBLABU 与官方 Tripo 生成网格，官方 H3.1 单图及多视图已有渲染验证 | [Tripo3D](tripo3d/index.md) |
| model.trellis | BBLABU TRELLIS 单图生成三维网格 | [TRELLIS](trellis/index.md) |
| model.depth-anything-v2 | 本地图片的单目相对深度和多视角重投影 | [Depth Anything V2](depth-anything-v2/index.md) |
| model.midjourney | 云端 Midjourney（含 v8.2）与 Niji 8 文生图路由、后缀参数及超时边界 | [Midjourney / Niji](midjourney/index.md) |
| model.seedream | 豆包 Seedream 5.5 多图参考编辑、画幅比例约束与两步分步校准 | [Seedream](seedream/index.md) |
| model.nano-banana | Nano Banana Pro 1K/2K 参考图改绘、像素偏差与超时找回 | [Nano Banana Pro](nano-banana/index.md) |

缓存、依赖、后台服务状态和实际业务成功分别核对。这里只声明已有接入范围，不证明当前机器已运行所有服务。

上述视频家族共用供应商检查与生成 operation，供应商不是新的模型家族。2026-11-26 已验证 BBLABU 视频目录与选定 Key 的只读鉴权；视频生成、下载与成片质量尚未验证。目录名称是供应商声明，不独立证明上游底层型号身份。

2026-11-26 新增 Tripo3D／TRELLIS 的云端 3D 接入，5 个型号的状态与 Key 可见目录已只读验证；其中 Tripo3D v3.1 的一次多视图生成、GLB 下载和浏览器查看已完成，其余型号的真实生成待验。这些仍是云端 API，不表示本机安装了生成模型权重。
