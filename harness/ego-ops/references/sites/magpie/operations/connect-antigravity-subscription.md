---
site: magpie
operation: connect-antigravity-subscription
title: 接入 Antigravity 会员
risk: high
last_verified: 2026-11-14
---

# 接入 Antigravity 会员

## 目标

在 Magpie 中添加已有 Antigravity 会员账号，并通过界面确认账号、套餐及模型已出现。请求连通性作为单独的最小验证，不能从模型目录推断所有模型均可调用。

## 前置条件与授权

用户已授权配置本机 Magpie。Antigravity 卡片会提示账号可能被暂停，按钮为 Sign in anyway；继续前必须复核本任务已经取得的明确风险决定，已有同范围决定不重复询问。Google 重新认证、验证码、人机验证和系统权限提示仍由用户本人完成，不绕过。

仅使用 Ego 管理浏览器；本地 Web 管理服务限制在回环地址，启动输出与登录凭据私有保存。使用 Sign in 表单输入本轮本地管理密钥，避免把密钥留在页面 URL 或证据中。

## 入口

Magpie 本地 Web 管理页 → Providers → ＋ Add provider。页面地址与端口按当前启动实例取得，不在知识中固定端口或保存含密钥的链接。

## 已验证步骤

1. 进入 Providers 并点击 ＋ Add provider，在 Find a vendor… 中搜索 Antigravity。
2. 选择 Antigravity 订阅卡片，核对账号可能暂停的警告；仅在已有本次明确风险决定时点击 Sign in anyway。
3. 在同一任务空间中处理由此打开的 Google 授权页。复核其为 Google Antigravity，使用目标账号的既有登录态；账号不明确或需要本人验证时交接。
4. 完成 Google 授权后，本地回调页显示 You're signed in，说明账号已加入 Magpie。截图前可在已验证的成功页面移除回调查询参数，避免把一次性授权材料写进证据。
5. 回到原管理页的 Providers，核对新增 Antigravity 卡片；打开详情后，读取实际套餐、账号使用状态、额度窗口及模型目录。
6. 如任务包含连通性验证，用既有本地网关凭据发送一条极短请求，验证所选模型及响应；凭据只在进程内读取，不写入日志或知识。

## 检查点

添加卡片后先出现风险提示。Google 回调页的成功提示与 Providers 新卡片分别证明授权返回和账号持久化。供应商详情展示套餐与额度窗口；目录中的模型数量可能在拉取完成后变化，应以最后一次读回为准。

## 成功标准

回调成功且 Providers 出现 Antigravity 账号，详情显示实际订阅套餐与模型。如已测试请求，报告精确测试模型及结果；其他模型保持未逐一测试状态。不得把登录成功当作所有 Agent 默认模型已切换。

## 失败模式与恢复

本轮没有验证可归因的登录故障。遇到 Google 重新验证或账号选择不明确时交给用户，未完成不得刷新此操作的成功日期。成功回调不应保留带授权参数的 URL 作为共享知识。

## 验证证据

2026-11-14，在 Magpie 0.1.3587 Web 界面观察到 Google 回调 You're signed in、Providers 新增 Antigravity 卡片、Google AI Pro 套餐和账号使用状态。详情显示 Gemini 与 Claude/GPT 的五小时和七天额度窗口，模型目录包含 Gemini 与 Claude。另经本机 Magpie 网关对 Gemini 4 Argon 单次最小请求获得 HTTP 200 和预期短响应；未逐一测试其他模型。关键成功页面已通过 Happy 的绑定回执截图报告。未保存邮箱、管理密钥、OAuth 参数或完整业务响应。
