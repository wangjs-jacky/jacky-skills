---
site: racknerd
operation: create-verify-vps-ip-change-invoice
title: 生成并核对 VPS 换主 IPv4 账单
risk: medium
last_verified: 2026-12-01
verification_source: parent-agent-browser-observation
---

# 生成并核对 VPS 换主 IPv4 账单

## 目标
在 RackNerd Client Area 为明确选定的活动 VPS 生成一次主 IPv4 更换账单，核对目标、账单明细、金额及未付款状态，然后交接用户。此操作不包含付款、工单完成或实际更换 IP。

## 前置条件与授权
使用已有认证会话，用户已明确授权为目标 VPS 生成换 IP 账单。先确认具体产品和主机，不能把查询政策的许可扩展为生成账单或付款。登录、本人验证或目标不唯一时停止；不得切换账号、填写支付资料或提交付款。真实账号、主机、IP、产品与账单标识仅留原任务，不进入共享知识。

## 入口
https://my.racknerd.com/clientarea.php

服务列表：https://my.racknerd.com/clientarea.php?action=services

从当前页面的实际链接进入产品详情与 Change IP；其余 URL 含运行时对象参数，不硬编码。

## 已验证步骤
1. 在同一已认证 Client Area 标签页打开 Services 服务列表，以活动状态、主机标识和原主 IPv4 核对目标 VPS。
2. 从目标产品进入 Product Details，在 Actions 中打开 Change IP。
3. 阅读当前 Guidelines，确认该产品的适用条件、费用与后续交付方式。本次页面对超过 72 小时的情形显示一次性 $3，并说明付款后通过工单获发新 IP；这是本次页面条件，复用时重新读取，不能当作永久价格保证。
4. 目标及条件明确且已获生成账单授权后，仅点击一次 Proceed，等待本次请求生成的账单页面；不把按钮派发成功当成已生成账单。
5. 核对该账单的条目为 Change VPS IP Request，条目指向所选原主机，并分别读取 Total、Balance 与付款状态。本次实际读回 Total 和 Balance 均为 $3.00，状态 UNPAID。
6. 账单核对完成后 handOff 给用户处理付款；不点击支付按钮，不将未付款账单描述为已经换址。

## 检查点
- 服务列表、产品详情与账单条目归属同一目标，活动状态和原主 IP 已核对。
- Guidelines 中的时限、一次性费用及付款后工单流程在当前产品页面真实可见。
- Proceed 仅执行一次，以实际到账单页面及明细读回作为结果证据。
- Total、Balance、UNPAID 分别读取；金额符号与具体数值按当前页面记录，不按历史经验代填。
- 付款、工单交付、新 IP 分配和业务恢复是后续独立结果，不由账单生成推定。

## 成功标准
本次生成的唯一目标账单已读回：更换主 IPv4 的条目、目标主机、Total、Balance 及 UNPAID 状态相互一致；用户获得付款交接，Agent 未付款、未提交后续账号或网络变更。原任务保留动态账单入口与浏览器证据，本知识只保留可复用方法。

## 失败模式与恢复
尚无失败现象、根因与恢复方式均经复现验证的模式。若目标、请求结果或账单归属不明，保留现场并报告，不再点击 Proceed、不生成替代账单，也不把页面等待或按钮回执记为成功。

## 验证证据
2026-12-01：执行主代理在同一已认证 RackNerd Client Area 标签页实际完成 Services 目标核对、Product Details → Actions → Change IP、Guidelines 阅读、单次 Proceed，以及唯一账单的 Change VPS IP Request 条目、目标主机、Total、Balance、UNPAID 核对，并 handOff 用户。当前文件由受委派代理依据该已验证交接写回，未再次操作浏览器。未付款，未验证工单完成、IP 更换或更换后的业务可用性；真实 ID、IP、账号及动态证据由原任务保留。
