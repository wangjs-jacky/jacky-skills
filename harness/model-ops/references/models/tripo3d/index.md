---
id: model.tripo3d
title: Tripo3D 三维生成
summary: 按精确版本区分文本、单图、多视图、贴图类型与点数计费。
---

# Tripo3D

BBLABU 当前登记 `tripo3d`、`tripo3d-p1`、`tripo3d-p2`、`tripo3d-v3.1`。供应商将这些名称归入 Tripo3D 家族；名称和路由不独立证明底层版本身份。

- [3D 目录与鉴权](../../operations/check-bblabu-threed.md)：先核对所选 Key 的精确型号与当前状态。
- [生成三维网格并保存](../../operations/generate-bblabu-threed.md)：文生、单图和多视图分开准备，参数类型按具体型号读取。
- `tripo3d` 的 prompt 在图生时仍必填，texture 是 `no / standard / HD` 字符串，不支持多视图。
- P1／P2／v3.1 的 texture 是布尔参数，支持的面数与四边面／部件拆分能力不同，按实际点数结算；不能套用基础型号的贴图档位。
- 具体账号池引用、公开能力和价格快照从 `local/index.md` 的本机 3D 接入记录进入。

[官方 H3.1 多视图直连](operations/official-h31-multiview.md)已验证三图上传、生成回执、实际积分、原始 GLB 和多角度验收。

核验中转的 H3.1 时，官方版本为 `v3.1-20260211`。[官方文生 3D 示例](https://developers.tripo3d.ai/en/docs/generation-text-to-model/standard)给出完整提示词和请求参数。[官方 Q 版教程](https://www.tripo3d.ai/blog/how-to-create-chibi-style-3d-characters)展示带输入参考的成品截图，图中几何面数可与自己的请求上限核对。[多视图接口](https://developers.tripo3d.ai/en/docs/generation-multiview-to-model/standard)应使用匹配的输入文件、方位、面数、几何与贴图设置做同条件比较，若支持则固定种子。核验单笔来源应让拥有上游账号的一方关联[官方任务](https://developers.tripo3d.ai/en/docs/task-query)和交付的原始文件，再核对该次实际版本。GLB 的 generator 是可编辑的元数据。

2026-11-26：只读鉴权与目录通过；v3.1 多视图、带贴图 GLB 已完成单次真实生成、下载、解析与浏览器查看，其余 Tripo 型号尚未生成。骨架与基础动作来自样例的本地后处理；质量与美术认可按实际用途另验。本机入口从 `local/models/tripo3d.md` 进入。

[官方人形绑定与外部动作测试](operations/official-animation.md)含适配检查、V3 绑骨、导出复验与宽袖单关节对照。

[官方 H3.1 单图生成带贴图角色](operations/official-h31-image.md)已核对两笔单图生成、实际积分与正侧背渲染。

## 本地 TripoSR 单图重建

2026-12-02 使用开源 TripoSR 从五张人物正面图取得五份独立带顶点色网格。验证全圈时按正面、侧面、背面、另一侧和回正检查颜色连续与轮廓。单张照片背后看不到的图案是重建推断。云端 Tripo3D 的账号、计费和资产身份分别记录。[TripoSR 官方实现](https://github.com/VAST-AI-Research/TripoSR)
