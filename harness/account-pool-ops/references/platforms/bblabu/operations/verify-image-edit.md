---
platform: bblabu
operation: verify-image-edit
status: verified
last_verified: 2026-12-09
---

# 验证图片模型和参考图编辑

分别核对凭据、型号、实际改图及图像读回。先查或导入精确的 Keychain 条目，仅在授权进程取用密钥。按用户授权选定调用次数、型号、参考图和尺寸。

单次请求 `GET /v1/availability?category=image` 和 `GET /v1/models`。前者查在售状态及 `status_basis`，后者查指定凭据返回的型号和 `supported_endpoint_types`。遵守共享限频。

型号声明 `image-edit` 时，用 `POST /v1/images/edits` 的 multipart 形式。单张参考图用 `image`，多图按型号支持使用 `image[]`。填写模型、提示词和授权数量。优先显式请求 `response_format=b64_json`，在进程内解码并验证格式与尺寸。仅返回 URL 时分别记录生成与下载状态，签发链接只在进程内使用。跨域下载使用独立请求，凭据仅发向授权的 API 域。

分模型复核传输方式：本机已验证 Nano Banana Pro 2K 与 Seedream 5.5 的 `response_format=url` 可以独立下载成功；大 Base64 响应发生下载不完整时，优先找回原结果，不因此重复生成。图片下载不携带 API Key。

2026-11-26 实测两个图片型号可从状态接口与目录读回。Nano Banana Pro 1K 首次返回图片链接，下载报 403。再次请求 Base64 取得可解码的 1K JPEG。Seedream 5.5 只核对目录和状态。[供应商型号规格](https://api.bblabu.ai/pricing/nano-banana-pro-1k/)。本机验证从local/index.md进入BBLABU平台档案的图片证据；提示词与成品继续归原任务或Image OPS。

2026-12-09：复用既有图片条目，模型目录 HTTP 200；可用性接口本次响应中断，不将其记为成功。Nano Banana Pro 2K 两次多图编辑均返回 HTTP 200，三图与四图输入各取得一张可解码 JPEG。首笔 Base64 响应下载不全，按原任务记录恢复成品；另一笔 URL 输出单独下载成功。Key 未传给图片下载请求，默认项未改。模型调用与成品证据唯一归 Image OPS 的 `bblabu-nano-banana-pro-2k@1.0.0` 及原任务；费用未独立对账。

同日用户明确改用字节模型后，`doubao-seedream-5-5` 以三张 JPEG multipart 参考、`size=3:4`、`response_format=url` 完成三次 HTTP 200，并下载三张 848×1104 PNG。此前误把分辨率 `2k` 填入 size 导致 HTTP 400 参数拒绝；该笔与三次实际成功分开记录。Seedream 分辨率的独立参数未验证，不将 size 当像素或分辨率字段。实际提示词、照片、用户观感与成品唯一归 Image OPS 的 `bblabu-seedream-55-family-scribble@1.0.0` 及原任务；费用未独立对账。
