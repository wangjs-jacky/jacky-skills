---
capability: oss
operation: diagnose-private-attachment-cors
status: verified
last_verified: 2026-11-11
---

# 排查私有附件在临时预览中的跨域读取

## 目标

区分附件原件、账号鉴权、解密和浏览器跨域读取。CLI下载成功不等于浏览器fetch成功；加密图片需要前端读取二进制后解密，不能用普通img可显示来替代CORS验证。

## 适用状态与前置条件

用户授权读取目标会话及其附件。复用已有凭据源，只在内存中使用，不记录Token、签名URL或解密密钥。永久桶配置修改与只读排查分开授权；不能因创建临时预览自动修改生产桶。

## 设计与执行

1. 先核对会话归属和附件ref边界，再调用已有受保护下载描述符接口。HTTP状态、来源host和必要响应头可归私有证据；不输出完整描述符。
2. 带实际预览Origin读取已签名对象，核对HTTP状态及Access-Control-Allow-Origin；使用对应会话blob key在进程内验证解密。图片存在且解密成功仍不能省略响应头检查。
3. 使用当前CLI支持的`ossutil api get-bucket-cors`读回规则，显式指定已验证地域和endpoint。旧`ossutil cors`命令在本次安装版本不可用，以工具help为准，不安装或修改全局CLI恢复旧命令。
4. 如确需增加一个临时预览来源，候选方案保留现有全部规则，仅新增精确Origin和GET/HEAD；不要顺带开放上传、通配来源、桶ACL或对象ACL。MaxAgeSeconds只控制预检缓存，不表示规则自动过期。
5. PutBucketCors会覆盖整份配置。变更前保留可回滚配置，并在实际执行前重读比较，避免覆盖并发修改；执行后分别验证配置、带Origin的请求与真实浏览器。

## 验证证据与边界

2026-11-11：一个真实会话的8份加密原图经CLI读取均HTTP 200且可解密为PNG；应用描述符响应允许跨域，对象响应对临时来源未返回许可，桶白名单不含该来源。后续用户明确批准，写入前重读原规则语义一致；PutBucketCors后读回整份配置与精确候选相同。两份对象对当前Origin返回准确许可且可解密，实际App以解密blob正常显示两张原图，没有图片错误。结论覆盖当前来源和实测附件，不推广为所有图片异常。

实际桶名、来源、会话、文件和配置留在原目标私有报告。精确来源修复已验证；回滚、其他来源、缓存满期行为未测试，不属于已完成范围。

## 坑与恢复

CLI直读绕过浏览器CORS，不得据此关闭图片错误。配置写入是整份覆盖，准备的精确补丁也须在执行时复核前置快照。规则不因临时域名到期自动删除；清理需明确目标和授权。本轮配置已按批准执行并验证，回滚文件保留但未执行。CLI默认GetBucketCors输出可能为XML，应根据实际格式解析后语义比较，不因扩展名为json直接JSON.parse。

## 成功标准

定位的真实附件可在已授权预览页面正常解密显示，配置读回只包含约定变更且原规则保留；没有公开原图、密钥或绕过账号边界。本轮已通过配置、对象响应和真实App三层验证，达到该修复标准。

## 来源

本机OSS CLI的get-bucket-cors与put-bucket-cors帮助及真实读回；帮助引用的官方接口：[GetBucketCors](https://www.alibabacloud.com/help/en/oss/developer-reference/getbucketcors)、[PutBucketCors](https://www.alibabacloud.com/help/en/oss/developer-reference/putbucketcors)。未进行新的官方网页浏览，不刷新能力的docs_checked。


2026-11-11同目的替换补验：在用户持续授权的临时预览替换中，先定位已关闭候选的精确Origin，再保持其他规则原样替换为新Origin；写前第二次读回与baseline一致，写后整份配置等于候选，两份签名对象返回准确新Origin且可解密。此轮仅配置及对象层复验，不重复宣称新origin已做图片浏览器全验；早前真实App显示证据保留原范围。


同日CLI文件参数补验：配置路径含空格时，本机ossutil将百分号编码的file URI判为失败；使用参数数组传入`file://`加原始绝对路径后成功。失败后先重新Get确认未改变，再写入；最终规则与候选语义相同。该结论只覆盖当前CLI文件输入形式，不推广为所有SDK的URI规则。当前预览精确来源和两个解密对象已读回，本轮未重复图片浏览器全验。
