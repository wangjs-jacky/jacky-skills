---
capability: function-compute
updated: 2026-11-14
docs_checked: null
---

# FC 自定义Node Web函数

## 能力与边界

为真实Android OTA任务新增，沿用capability分类。FC负责HTTP清单，OSS保存版本和资产；独立函数与项目前缀隔离其他应用。匿名GET接口不携带云管理写凭据。

## 限制与额度

当前仅验证custom.debian11＋官方Node20 layer的一个账号/地域组合；没有定时触发或预留实例，未核对账户配额/价格。HTTP可达不能替代业务消费。

## 操作目录

| operation | 目标 | status | last_verified | reference |
|---|---|---|---|---|
| deploy-node-web | 官方FC3 SDK部署隔离Node Web函数并验证消费 | verified | 2026-11-14 | [操作](operations/deploy-node-web.md) |

## 已知坑

CLI默认API版本可能不认识FC3；触发器名需list读回，不猜。更新明确目标，不把参考函数当部署目录。

## 资料来源

当日直接读取官方FC20230330 Node SDK4.8.5的CreateFunctionInput、CustomRuntimeConfig和HTTPTriggerConfig类型/JSDoc，并有控制面及原生消费实证；未重读整套平台说明，docs_checked保留null。SDK字段引用的官方说明：[HTTP trigger配置](https://help.aliyun.com/document_detail/2766461.html)。元数据日期按校验器UTC为11-14，本机实际日期为11-15 Asia/Shanghai。
