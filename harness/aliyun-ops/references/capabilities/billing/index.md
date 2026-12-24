---
capability: billing
updated: 2026-12-15
docs_checked: 2026-12-15
---

# 费用账单

## 能力与边界

BssOpenApi `2017-12-14` 的 `QueryAccountBill` 可按账期读取当前账号账单。使用 `Granularity=MONTHLY`、`IsGroupByProduct=true` 可取得产品汇总；不指定 `BillOwnerId` 时查询当前凭据所属账号。这里只读取账单，不执行充值、支付、购买或资源变更。

按实例追查时，`QueryInstanceBill` 的 `IsBillingItem=true` 返回计费项、用量、单价和应付金额；按日读取还须提供 `BillingDate`。ECS 实例付费类型和公网付费类型应分别核对，预付费实例仍可能产生公网流量费。

## 限制与额度

`BillingCycle` 格式为 `YYYY-MM`；`PageSize` 最大为 300，必须核对 `TotalCount` 和实际记录数。币种取返回的 `Currency`；本次只验证人民币账号。当前月数据是查询时已出账累计，不能作为整月最终金额或未出账实时用量。

## 操作目录

| operation | 目标 | status | last_verified | reference |
|---|---|---|---|---|
| query-monthly-costs | 查询两个月份的应付费用与产品构成 | verified | 2026-12-06 | [操作](operations/query-monthly-costs.md) |
| explain-ecs-charges | 核实 ECS 费用对应的实例、计费项和流量增长 | verified | 2026-12-06 | [操作](operations/explain-ecs-charges.md) |
| explain-oss-charges | 按账期、计费项和桶核对 OSS 费用 | verified | 2026-12-15 | [操作](operations/explain-oss-charges.md) |

## 已知坑

`PretaxAmount` 的官方中文定义是“应付金额”，`PretaxGrossAmount` 是原始金额。不能将应付金额称为已支付现金；现金支付和未结清金额有各自字段。产品分组返回未必包含支付字段，不能将缺失字段当作零。

官方元数据标注 `QueryInstanceBill` 已升级为 `DescribeInstanceBill`，旧接口不再提供第 50000 行以后的查询。本次只验证了小量记录的旧接口；大量数据应先复核新 API 的参数与分页方式。不同账单汇总层级的原精度金额可能存在微小差异，应保留原值并核对展示精度。

## 资料来源

- [BssOpenApi 官方 API 定义](https://api.aliyun.com/meta/v1/products/BssOpenApi/versions/2017-12-14/api-docs.json)：已核对请求参数及金额字段。
- [ECS 官方 API 定义](https://api.aliyun.com/meta/v1/products/Ecs/versions/2014-05-26/api-docs.json)：已核对 `DescribeInstanceMonitorData` 的时间范围、采样限制和 `kbits` 单位。
- [阿里云 CLI 文档](https://help.aliyun.com/zh/cli/)；实际操作参数以已安装 CLI 的 `QueryAccountBill --help` 复核。

元数据日期使用 UTC；本次查询发生于北京时间次日凌晨。

2026-12-15 核对 [OSS 流量费用](https://help.aliyun.com/zh/oss/traffic-fees/) 和 [访问监控数据](https://help.aliyun.com/zh/oss/user-guide/access-monitoring-data)。分时单价以各地域实际账单和小时计量核对。
