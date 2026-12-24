---
id: model.tripo3d.official-h31-multiview
status: verified
last_verified: 2026-12-02
---

# Tripo 官方 H3.1 多视图直连

按次生成应记录本次内容和预算，复用已有任务 ID 查询结果。每张输入校验文件摘要，先看图定槽位。对照中转时固定有效参数，记录侧图朝向与是否能固定随机种子。

1. 从 Account Pool 的 tripo 条目在进程内读密钥。只对 https://openapi.tripo3d.ai/v3 的固定路径使用 Bearer，拒绝携带该请求头跨域跳转。
2. GET /account/balance 核对只读鉴权和可用积分。逐个文件使用 multipart/form-data 向 POST /files 上传，保留返回的 file_token 于内存。
3. POST /generation/multiview-to-model，model 填 v3.1-20260211。inputs 使用各含一个槽位的对象，如 front 或 left，值为上传返回的文件引用。正面必需。单图文档对应独立入口。
   对于直立角色的侧面，按画面中鼻尖朝向选槽：朝画面左边用 `left`，朝画面右边用 `right`。缺少的另一侧可省略，单侧道具的角色不要镜像补图。Studio 的面板位置和 API 的位置数组顺序应分别读取，按槽名映射。[官方带标签的四视图原图](https://cdn-blog.holymolly.ai/media/production/Unknown-6.webp) · [官方帮助页](https://www.tripo3d.ai/help/features/how-to-use-multi-view-input-effectively)
4. 调用前落盘非敏感请求和一次性提交标志，创建成功立即保存 task_id。连接中断且受理不明时查原单，避免重复扣费。
5. GET /tasks/{task_id}，成功时从 output.model_url 下载模型，从 output.rendered_image_url 保存供应商预览。下载外域文件不附 Bearer。签名 URL 和文件引用不入库。用 credits_consumed 核对单次实际积分。
6. 校验 GLB 的签名、长度、网格、贴图和骨架信息。分别渲染正侧背，对照原画。一个人形实测中，官方原件也出现后脑重复五官和鞋向相反，应在绑定前检查。文件中的节点或贴图名称可含任务 UUID，可作为向供应商核对来源的线索。

已验证 H3.1 三视图标准几何、标准贴图任务，30,000 面上限，PBR、四边面和分部件关闭。回执收取 30 积分。[官方多视图](https://developers.tripo3d.ai/zh/docs/generation-multiview-to-model/standard) · [官方计价](https://developers.tripo3d.ai/zh/models/v3-1#section-pricing)

同一人形的朝右侧图由 left 改为 right 后，官方原始网格的后脑重复五官和反向鞋尖均在复测样例中消失；其余显式参数与输入图一致，两次随机种子未锁定。静态修正和蒙皮动作质量须分别验收。

2026-11-28 官方文档核对：Studio 的 Best Quality / HD Model 对应 H 系列，Clean Topology / Smart Mesh 对应 P 系列。H 系列多视图接口要输出可编辑部件，文档要求 `generate_parts=true`、`texture=false`、`pbr=false`，并省略 `quad` 与 `smart_low_poly`。已有网格也有独立的语义分割入口。此处只核对能力说明，Jackie 已验证的生成配置仍是带贴图、关闭分件。参见[Studio 模式](https://www.tripo3d.ai/product-doc/model-generation/image-to-3d)、[多视图参数](https://developers.tripo3d.ai/zh/docs/generation-multiview-to-model/standard)与[网格分割](https://developers.tripo3d.ai/en/docs/mesh-segment)。

## 请求回执丢失时保留原付费任务

2026-12-02：四套不同服装经独立正/右侧/背输入生成，原始GLB与多角度静帧均读取成功，每套实际30积分。生成请求在本机代理链中出现响应断开时，先单次读取 `GET /v3/account/usage`，按提交时间、任务类型与原有任务集合识别唯一新单，再用真实任务ID查询下载。余额减少只能提示可能受理，不能代替任务归属；候选不唯一时停止付费重提。`GET /v3/tasks`不是有效列表入口。

本次Python urllib的多笔上传与创建响应发生连接断开，curl的HTTP/1.1请求成功完成剩余上传和原单回读；尚未定位代理或供应商哪端关闭连接，不泛化为urllib必然不可用。curl通过进程标准输入配置接收授权头与请求体，密钥不进入命令参数、磁盘或日志，保留原代理设置，不跟随鉴权重定向。业务证据归GFT-9nyy2ck0的V8工程，原图和任务回执留原任务。
