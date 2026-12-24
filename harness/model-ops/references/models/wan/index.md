---
id: model.wan
title: Wan 云端视频与本地图生视频
summary: 分别核对供应商视频路由和本机 Wan2.2 图生视频。
---

# Wan

BBLABU 当前登记 `wan3.0-video`、`wan8-wan3.0-2`。上述两条为供应商路由，使用既有视频账号池。

- [检查目录与状态](../../operations/check-bblabu-video.md)。
- [提交视频与保存结果](../../operations/generate-bblabu-video.md)：核对分辨率单价、输出时长和首尾帧与普通参考素材的组合限制。
- 当前 Key 与能力快照从 `local/index.md` 进入本机视频接入记录。

上述云端路由于 2026-11-26 通过只读鉴权，其视频生成能力仍待分别验证。

## 本机单图生成与解码

2026-12-02 在 Apple Silicon 上以 Wan2.2-TI2V-5B 本地权重完成了一条 448 × 800、49 帧的图生视频。分开核对去噪完成、VAE 解码完成和可播放文件。若整条 VAE 解码占满统一内存，已取得的原始 latent 可交给同一版本的官方解码器，按时序分块并复用缓存。先核对轴顺序、归一化状态和首帧。短时降采样代理只用于选镜，最终文件用正式解码输出。[官方模型与 VAE 源码](https://github.com/Wan-Video/Wan2.2)

在 DGL 的 main 中返回经 dit_to_vae_latents 转换的命名张量，可使用 CLI 的 --tensor latent FILE 先将本次采样保存为 NPY。短镜头实测为 384 × 768、25 帧，解码前先核对文件轴序与时间维度。动作质量还需逐帧查看手指、镜框和画面边缘。[本机验证](../../../local/models/wan.md)
