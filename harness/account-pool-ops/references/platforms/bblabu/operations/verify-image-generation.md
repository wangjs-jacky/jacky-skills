---
platform: bblabu
operation: verify-image-generation
status: verified
last_verified: 2026-12-16
---

# 验证文生图请求与结果

适用于用户明确授权平台、型号及费用的最小文生图实测。先查询账号池图片条目；按既有平台入口读取一次模型目录及图片状态，目录可见和状态 available 不等于生成成功。

公开定价目录的 supported_endpoint 把 image-generation 映射到 `POST /v1/images/generations`。按实际型号支持提交 model、prompt、n 和 response_format；以真实返回数量为准，不将 n=1 解释为必然一张。Base64 输出在进程内解码、检验文件与尺寸；跨域图片下载不得携带 API 鉴权头。

长时同步请求可能在边缘等待上限处返回524。普通客户端延长超时不改变该上限；只可使用平台官方文档明确列出的备用或直连入口，不猜测源站IP、不构造未公开任务查询接口。未返回结果时保留扣费未知，不宣称未计费或模型不支持，也不自动循环提交。连接保持与请求等待不得变成业务轮询。

2026-12-03 已用精确图片条目读回 mj2-midjourney 的目录/状态，最小 --niji 8 请求通过官方文档列出的直连入口取得HTTP200、4张可解码PNG并完成视觉检查；主线连接断开/524分别记录。未独立验证上游身份或账单。提示词、图像、回执与接口执行事实唯一归Image OPS及原任务；账号池只保留凭据引用及限定快照。

2026-12-13 同一图片条目复验 mj2-midjourney，五组返回可解码图片。两次未取图请求的计费未知。业务证据归原任务及 Image OPS。

2026-12-16 同一图片条目能读取两条 Midjourney 线路。主线状态 available 时实调返回 HTTP 503，mj2-midjourney 取得可解码图片。状态接口可返回 HTTP 429，避免重复查询。
