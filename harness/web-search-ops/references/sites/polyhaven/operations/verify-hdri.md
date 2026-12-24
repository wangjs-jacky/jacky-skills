---
id: web-search-ops:polyhaven/verify-hdri
site: polyhaven
operation: verify-hdri
status: verified
last_verified: 2026-12-15
---

# 从官方清单选择并校验 HDR 天空

从资产详情页取得 slug。带有说明用途的 User-Agent 请求 https://api.polyhaven.com/files/{slug} 。逐级检查 hdri → 4k → hdr 是否存在，取返回的 url、size 和 md5。下载后对照实际字节数和文件摘要，在 Blender 内加载并验证像素尺寸。将天空用作环境光时，用小样检查天空方向、反射与地平线，不依赖预览图的明暗。

2026-12-15 用上述方式校验 kloppenheim_06_puresky 与 qwantani_sunset_puresky，前者实际用于 Cycles 海岸。未验证其他格式及分辨率。
