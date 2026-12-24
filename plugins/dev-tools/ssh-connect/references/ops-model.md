---
id: ssh-connect.ops-model
title: SSH Connect 分类与范围
summary: 服务器作为主键，其下按用户目标维护操作。
---

# 分类决策

用户明确选择：保留 ssh-connect 名称，第一层为不同服务器，下一层为对应操作，并记录费用与所用云资源。具体依据在本机迁移记录，可分享文件不包含个人机器。

- 主键 server，稳定 kebab-case；厂商、地域、用途、SSH Host、设备称呼为属性/别名，不再成为第二套主题分类。
- 私有路由：local/servers/index.md → <server>/index.md → operations/<operation>.md。
- 跨机器方法在 references/operations，私有操作只写差异/结果并引用它。
- 同机改名/换 IP 保留身份；不同设备分别建档，保留停用记录，不自动继承权限。

## 当前操作

| operation | 目标 | 方法 |
| --- | --- | --- |
| connect | 识别并连接机器 | [连接](operations/connect.md) |
| inspect-services | 检查服务和核心功能 | [服务](operations/inspect-services.md) |
| diagnose-proxy | 解释或诊断代理链路 | [代理](operations/diagnose-proxy.md) |
| review-costs | 核对套餐、账期、续费和费用 | [费用](operations/review-costs.md) |
| relate-cloud-resources | 找到所用桶/资源的唯一档案 | [关联资源](operations/relate-cloud-resources.md) |

首批范围来自已有连接/服务/代理任务和本次费用、资源需求。状态以私有操作为准，未运行的指导不填成功日期。同步/部署等已有真实任务按服务器补充，执行沿专用 Skill，不枚举所有可能操作。

## 扩展与检索

同范围新服务器、别名、操作和真实经验自动沉淀。改变分类轴、拆并归属或扩大领域再确认。桶可供多机/项目共用，桶清单与月度账单细节归平台 OPS，这里只保存依赖与引用。

按别名/用途在清单缩小候选，再按路径读操作；当前规模不需要检索服务。新索引/条目使用库内唯一 ID，既有迁移 ID、日期、来源与安装入口保留兼容。服务器具体数据只在 ignored local。
