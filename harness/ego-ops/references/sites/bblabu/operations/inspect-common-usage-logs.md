---
site: bblabu
operation: inspect-common-usage-logs
title: 查看常规使用日志与分组渠道计费
risk: low
last_verified: 2026-12-10
---

# 查看常规使用日志与分组渠道计费

## 目标

在已登录的比比拉布控制台只读查询指定时间窗口内的常规模型调用日志（时间、令牌、分组、模型、耗时/首字延迟、输入/输出/缓存读写用量与平台配额扣费），并结合模型广场定价与渠道状态核对对应分组属性。

## 前置条件与授权

- 仅限用户明确授权的只读查询，不修改密钥、分组或充值配置。
- 需要目标域名（`api.bblabu.cn` 或 `api.bblabu.ai`）下的已登录会话。若页面跳转至 `/sign-in` 并触发 Geetest 滑块验证，立即交还用户完成验证，用户确认后接回原任务空间，不得尝试求解或绕过验证码。

## 入口

- 常规使用日志：`https://api.bblabu.cn/usage-logs/common`（同产品另一域名为 `https://api.bblabu.ai/usage-logs/common`）
- 关联只读页面：顶部导航“渠道状态”（`/channel-status`）、“智商监测”（`/intelligence-monitor`）、“模型广场”（`/pricing`）

## 已验证步骤

1. 在任务空间内打开 `/usage-logs/common`，核对当前 URL 与页面标题；若被重定向至 `/sign-in?redirect=%2Fusage-logs%2Fcommon`，确认是否需要用户接管登录及完成 Geetest 滑块验证。
2. 登录后回到 `/usage-logs/common`，先读取页面表格列头（时间、令牌、模型、耗时 / 首字延迟、用量、费用、详情）与首屏记录，确认页面已正常加载消耗明细。
3. 需要核对连续时间窗口的多页明细时，在已登录页面上下文内调用同源只读接口 `GET /api/log/self`（按 `start_timestamp`、`end_timestamp`、`p`、`page_size`、`query_mode=page` 分页）并从前端会话状态读取用户标识写入 `New-Api-User` 请求头，提取每条记录的 `created_at`、`group`、`model_name`、`prompt_tokens`、`completion_tokens`、`quota` 以及 `other` JSON 中的缓存读写与倍率字段。
4. 如需核对分组定位、倍率说明与智商/健康监测覆盖范围，继续只读查询同源 `/api/pricing`（关注 `data` 与 `usable_group` / `group_ratio`）、`/api/notice`，并打开 `/channel-status` 与 `/intelligence-monitor` 核对页面展示。

## 检查点

- 登录后 URL 停留在 `/usage-logs/common` 且日志表返回对应时间段内的消耗行，而非停留在登录页或空列表。
- 平台计费栏显示的 `$` 金额为站内平台刀配额（`quota / 500000`），须对照站内公告的充值单价折算，不能直接等同于实际美元扣款。
- 分页查询日志后，对比时间戳与本地代理日志一一对齐，确认覆盖完整目标窗口。

## 成功标准

页面日志表与同源只读接口返回目标时间窗口内的完整调用记录（含分组、模型、缓存读写、倍率与扣费），并核实对应分组定价说明、渠道健康状态和智商监测覆盖范围；所有实例明细仅交付当前业务分析，不写入共享站点知识。

## 失败模式与恢复

- 直接调用 `GET /api/log/self` 返回 HTTP 401（`Unauthorized, New-Api-User header not provided`）：根因是 New-API 后端要求同源接口携带当前登录用户的 `New-Api-User` 请求头。恢复方式是在已登录页面上下文中读取前端本地会话存储的用户标识并附带该请求头后重试只读请求，且不在日志或知识库中记录该标识值。
- `api.bblabu.ai` 与 `api.bblabu.cn` 之间登录态不互通：访问其中一个域名重定向至登录页时，按用户指定的域名完成登录后继续，不跨域名假设已登录。

## 验证证据

- 2026-12-08 于 `api.bblabu.cn` 完成用户协助滑块登录后的只读复核：成功读取 `/usage-logs/common` 表格与 `GET /api/log/self` 分页日志、`/api/pricing` 分组倍率说明、`/channel-status` 渠道列表以及 `/intelligence-monitor` 监测范围页面；所有账号凭据、会话标识及个人消费明细均已脱敏排除。
- 2026-12-10 于 `api.bblabu.cn` 复用既有已登录会话再次只读复核账户配额、令牌汇总、`/api/log/self` 与 `/api/task/self`（按 `New-Api-User` 鉴权），并确认账户余额低于单次视频预扣额度时接口会返回 `insufficient_user_quota`（文案提示无活跃订阅）而非余额归零；具体余额与消费明细未写入共享知识。
