---
capability: function-compute
operation: deploy-node-web
status: verified
last_verified: 2026-11-14
---

# 部署隔离Node Web函数

## 目标

部署本应用的隔离Node HTTP函数，并验证实际调用方消费；不修改其他服务。

## 适用状态与前置条件

用户已授权本应用部署，现有认证可用，函数/地域及影响范围已明确。参考工程只读。

## 设计与执行

已授权部署本应用服务，复用有效云CLI认证，在进程内取得当前profile及STS身份；不输出AccessKey、不放命令参数，也不复制参考应用的完整配置。先读目标函数是否存在，再选择创建或明确更新。

官方FC20230330 SDK可按账号/地域endpoint执行getFunction、createFunction、updateFunction和HTTP trigger；请求使用当前SDK模型。custom.debian11可沿官方Node20 layer启动node入口，监听明确port。声明内存、CPU、超时、外网权限和触发方法；不给函数额外云管理role。函数部署包只含所需代码，不带凭据或用户私有资产。

新建用独立functionName；已有对象先读回，不因名称相似覆盖其他服务。HTTP trigger真实名称应listTriggers查询，不能假定为httpTrigger。控制面成功后核对实际url、匿名health、业务协议及消费方；写操作结果不确定时先读回，避免重建。

## 坑与恢复

CLI/SDK版本和真实触发器名先读回；不认识操作时换到匹配的官方API，不重试创建已存在对象。

## 成功标准

独立函数/HTTP触发器配置读回正确，health与业务消费通过，参考应用未被修改；创建与更新分别有回执。

## 验证证据与边界

旧aliyun CLI的fc-open默认API版本不匹配FC3 REST路径，尝试force/version/style仍未成功；随后改官方SDK4.8.5，getFunction读回参考配置成功，并创建独立函数/触发器、明确更新代码成功。第一次猜测trigger名返回TriggerNotFound；listTriggers查明defaultTrigger后按实际对象处理。

2026-11-15：独立函数health成功，真实Expo Android安装包通过multipart清单下载、运行、切历史版本及后台回滚。资源在独立OSS前缀按完整SHA核对，参考服务/频道与桶策略未改。具体账号、URL、部署回执和原生证据只归原Android项目task；本次未验证其他地域/账号、VPC、定制域名、IAM最小权限或账单价格。

元数据使用UTC 2026-11-14，正文实际日期为Asia/Shanghai 2026-11-15。
