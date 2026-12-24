---
capability: access
operation: protect-private-http-tunnel
status: verified
last_verified: 2026-11-06
---

# 保护独立HTTP隧道入口

## 目标

为单个HTTP hostname建立本人访问边界，验证匿名拦截及本人浏览器访问；不扩大到其他应用。

## 适用状态与前置条件

用户已授权目标域名接入；Zero Trust已开通，目标hostname空闲，已核实精确本人身份策略。源站为loopback HTTP服务，保留原数据和其他入口。未知计费、新增身份提供方授权等另行确认，不以域名授权代替。

## 设计与执行

1. 在发布DNS前建立整域self-hosted Access应用，设置明确会话时长并关联精确本人策略；复用策略时不修改共享策略本体。
2. 从新应用实际读回AUD，独立Tunnel ingress的originRequest.access设置required=true、团队名及唯一audTag；connector验证Cf-Access-Jwt-Assertion后才转发源站。
3. 先确认connector启动与配置读回，再创建唯一代理CNAME；保留原入口作为回退。
4. 匿名根页和私有API应进入Access登录；在真实浏览器通过已配置的身份提供方登录，验证干净应用地址、私有API和SSE响应。
5. connector关闭自动升级检查，凭据限制本机权限；启动只随用户操作或进程生命周期，不新增状态查询循环。上游应用的既有业务轮询单独审查和报告。

## 坑与恢复

CLI账户授权与浏览器控制台权限可能不同；空资源列表不能证明账号无资源。仅保护页面或仅信任邮箱头都不足。认证回调可能携带可重放材料，不输出完整回调URL，不导出浏览器凭据。失败保留原私网入口；按精确资源移除新增路由，不删共享身份策略或业务数据。

## 成功标准

Access覆盖目标整域，允许策略与会话时长读回正确，connector配置按唯一应用AUD验证JWT；匿名首页和私有API被拦截，本人真实登录后工作台、私有API与SSE连接可用。

## 验证证据与边界

2026-11-07：一个私人Mac HTTP工作台的独立hostname完成配置和DNS读回；connector healthy，整域Access与精确本人策略生效。匿名根页及两个私有API均302，真实本人浏览器登录后工作台显示，API200、SSE200且Content-Type为text/event-stream。未测本业务生成写入、完整到期/注销矩阵、实体手机或整机重启，不外推这些条件通过。具体实例只存本机记录。

官方依据：[Access JWT校验](https://developers.cloudflare.com/tunnel/reference/origin-parameters/#access)、[应用API与hostname保护](https://developers.cloudflare.com/workers/configuration/cloudflare-access/#protect-a-specific-hostname-custom-domain-or-path)。
