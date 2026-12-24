---
capability: billing
operation: explain-oss-charges
status: verified
last_verified: 2026-12-15
---

# 按桶核对 OSS 费用

## 目标

核对账期、应付费用、增长来源和主要流量桶，区分官方应付与按桶估算。

## 适用状态与前置条件

已授权只读查询。沿账号池和已有 CLI 配置读取账单、云监控及必要元数据，不增加日志服务或更改桶策略。

## 设计与执行

1. 按产品筛选 oss，查 QueryAccountBill 和 QueryInstanceBill 的月度与逐日计费项。核对分页、币种、抵扣、折扣、冲减和零单价用量，以完整自然日比同期。
2. 优先查 DescribeSplitItemBill。若无分账行，按 DescribeMetricMetaList 复核 acs_oss_dashboard 计量项，再按小时分段读取 DescribeMetricList 的 MeteringInternetTX 和 MeteringStorageUtilization，按 NextToken 翻页，按桶、地域、存储类型及时间戳去重。流量按字节求和，容量用快照或按小时积分。
3. 先把小时结束点和已出账截止点对齐逐日账单，再按地域、时段及实际单价估算各桶贡献。以实际计费项交叉核对。不能把当日未出账数据计入已出账金额。
4. 必要时用 get-bucket-logging、get-bucket-stat 和有限前缀 list-objects-v2 核实证据范围。只输出聚合结果。对象最后修改时间不等于下载时间。

## 坑与恢复

分账空表不证明费用为零。ossutil JSON 的单个 Contents 或 CommonPrefixes 可能是对象，IsTruncated 可能为字符串。空 LoggingEnabled 标签用新版 CLI JSON 复核。没有访问日志时，不按桶名推断所有请求都来自同一业务。

## 成功标准

两期总额、计费结构及同期变化可复算，主要流量桶能和账单核对，估算及证据缺口明确。

## 验证证据与边界

两期逐日合计与实例月账一致，产品金额对到分。监控按小时结束点汇总，两期均与账单相差不足 0.001 GB。已定位主要流量桶，具体请求方及对象未归因。实例数据留在就近私有记录。
