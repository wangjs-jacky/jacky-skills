---
site: google-one
operation: inspect-ai-plan-and-benefits
title: 查看 Google One 方案与 AI 权益
risk: low
last_verified: 2026-12-09
---

# 查看 Google One 方案与 AI 权益

## 目标

只读核对当前已登录 Google 账号的 Google One / Google AI 订阅方案等级、存储占用情况、家庭共享提示及可用福利清单（含 Google Flow 等子福利说明）。

## 前置条件与授权

- 浏览器中已登录目标 Google 账号，且当前网络可访问 `one.google.com`。
- 仅限只读查看；禁止点击“订阅”“升级”“降级”“取消会员资格”“更改付款方式”或领取/激活绑定类写操作按钮，除非获得用户本次明确授权。

## 入口

- 福利清单：`https://one.google.com/benefits`
- 首页总览（当前方案、开通日期、存储已用占比与家庭共享提示）：`https://one.google.com/home`
- AI 方案对比：`https://one.google.com/ai`
- 会员资格明细（精确区分档位倍率与月费）：`https://one.google.com/manage-membership`（自动跳转至 `https://one.google.com/settings?expand=upgrade`）

## 已验证步骤

1. 在单个任务空间内复用页面 `p1`，先导航至 `https://one.google.com/benefits`，捕获可能出现的 `load` 超时并在页面进入 `interactive` 后读取 `page.snapshot({ scope: "full_page" })`，获取“您当前的福利”总数与逐条卡片摘要。
2. 导航至 `https://one.google.com/ai` 与 `https://one.google.com/manage-membership`，在“更改您的 Google One 方案”区域的“当前方案”区块核对精确方案名、倍率档位、总存储空间与月费。
3. 导航至 `https://one.google.com/home`，核对“当前方案”“存储空间已使用比例”和“与您的家人共享”卡片状态。
4. 如需查看某项具体福利（如 Google Flow）的可用状态和说明，按稳定链接语义进入对应福利详情页，只读提取正文说明，不触发任何订阅或变更按钮。

## 检查点

- `/benefits` 页面可见“您当前的福利”标题及可获享福利数量与列表项。
- `/settings?expand=upgrade`（由 `/manage-membership` 跳转）可见“当前方案”标题、具体方案档位与月费，且页面处于未提交任何变更的只读态。
- `/home` 页面可见当前方案名称、存储已使用量与总容量以及家庭共享说明。

## 成功标准

- 能够从页面读回当前订阅方案的完整档位与月费、存储空间已用占比以及全部当前可用福利条目标题与说明。
- 全程未触发升级、降级、取消或付款修改操作。

## 失败模式与恢复

- `page.goto()` 等待 `load` 超时（`PageNavigationTimeoutError`），提示 `navigation committed ... with document.readyState="interactive"`：页面已经渲染可用，无需重复打开新页，直接短等页面稳定后读取 `snapshot({ scope: "full_page" })` 或 `document.body.innerText` 即可。
- 未登录或跳转到登录页时停止自动化，按 `ego-browser` 规则交由用户手动登录。

## 验证证据

- 2026-12-09 通过真实浏览器只读验证了 `one.google.com/benefits`、`one.google.com/ai`、`one.google.com/manage-membership`（跳转 `/settings?expand=upgrade`）、`one.google.com/home` 及 Google Flow 福利详情页的完整 DOM 快照与正文读回，成功确认当前方案档位、存储占用与福利条目清单。
