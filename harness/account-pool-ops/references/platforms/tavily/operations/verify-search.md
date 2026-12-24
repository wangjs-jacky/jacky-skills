---
platform: tavily
operation: verify-search
status: verified
last_verified: 2026-12-06
---

# 验证 Tavily 取用与搜索

## 目标与条件

已安全保存选定条目，用户要求在其 Web Search 中使用 Tavily。真实搜索可能消耗平台搜索额度，只执行当前授权的一次有限查询。

## 方法

1. 被动检查只报告 Tavily 是否配置；它不证明鉴权成功。
2. 沿现有 Web Search CLI 的 `search` 入口做一次 basic 搜索，结果限制为少量条目。由账号池在内存中取 Key，直接传入官方 API 请求，不另写明文配置。
3. 核对返回 `ok=true`、`backend=tavily`、Tavily attempt 成功及真实结果 URL。返回 Exa 只能证明兜底成功，不能标为 Tavily 验证通过。
4. 只保存条目引用、时间、范围、成功状态、结果数量、耗时和脱敏错误；不得记录请求头、Key、完整响应或进程环境。
5. 在账号池锁内更新对应条目的 verification，写前核对条目指纹未变；不切换默认项、不自动尝试其他 Key。

## 成功标准与限制

已从 Keychain 读回并通过官方 Tavily 完成真实查询；鉴权、业务和安全保存分别有证据。仅凭 configured、CLI 存在、HTTP 连通或搜索兜底均不满足该标准。

搜索失败后保留已安全保存的 Key，记录准确阶段；不得为刷新成功日期重试、循环测试或轮换其他条目。不外推余额、全端点权限或长期稳定性。

## 证据范围

2026-11-25：现有 Web Search CLI 通过账号池 Keychain 桥完成一条 basic 查询，直接由 Tavily 返回 3 条结果，约 2 秒，未回退 Exa。脱敏业务回执及注册表验证记录保存在 local。

## 只读执行环境的诊断边界

元数据可读、Keychain可取用和搜索API可调用应分阶段核实。当前Pool构造会创建目录并执行chmod；只读执行器可能在访问Keychain前就失败。不得把此类失败描述为密钥丢失、鉴权无效或Keychain已经拒绝。

取用桥若只返回通用不可用，应保留诊断未知项；修复方向是让读取不修改目录，写入时再准备权限，并传递白名单化的阶段、errno/OSStatus。局部只读探针只证明初始化缺陷，不能替代原定时任务恢复或真实搜索验收。本机证据沿experience.local.md进入。
