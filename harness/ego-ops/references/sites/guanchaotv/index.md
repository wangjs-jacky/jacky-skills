---
site: guanchaotv
domains:
  - guanchaotv.com
aliases:
  - 观潮 TideView
updated: 2026-12-07
---

# guanchaotv

## 平台特征

页面标题为“观潮 - AI 专业交易分析工作台”，页头品牌为“观潮 TideView”。`/app/` 支持以查询参数选择标的与右侧面板。

未登录访客可看到股票日线 Canvas 图表、工具栏和自选面板；自选面板明确提示“登录后显示最新价和涨跌”。15 分与 1 小时周期按钮也标示需要登录。

应用内“观潮会员”入口可在未登录时打开“会员与 AI 积分”弹窗查看套餐；官网 `/pricing/` 提供免费/Plus/Max 功能表、计费周期与常见问题。匿名权限限制不等于免费注册账号的功能限制，应以定价页说明分别核对。

官网 `/faq/` 可按“市场与功能”等类别查看说明，`/sitemap.xml` 可发现公开教程。未登录时可打开“预警”面板；“通知渠道设置”会要求登录，不能由入口名称推断具体渠道或离线送达能力。

登录后可从回放控制条打开“K 线训练”，菜单分别提供个人训练、每日擂台及战绩入口。本次已实测免费账号的个人日线训练短回合；个人训练与有次数限制的每日擂台应分别处理。

个人随机题完整结算后，可在“我的战绩”的个人训练汇总与按题列表读回结果；本机历史另列，不计入排行。短回合验证与完整随机题结算分别由下方 operation 维护。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [run-random-training-rounds](operations/run-random-training-rounds.md) | 按预先确定的口径完成固定局数的随机个人题，核对每题结算及战绩汇总 | low | 2026-12-07 | [操作](operations/run-random-training-rounds.md) |
| [practice-kline-training](operations/practice-kline-training.md) | 登录后进入个人 K 线训练，完成虚拟开仓、逐根推进、平仓并查看战绩入口 | low | 2026-12-07 | [操作](operations/practice-kline-training.md) |
| [review-membership-pricing](operations/review-membership-pricing.md) | 比较应用内会员弹窗、官网价格和免费功能，并核对积分与取消订阅说明 | low | 2026-12-07 | [操作](operations/review-membership-pricing.md) |
| [inspect-stock-workbench](operations/inspect-stock-workbench.md) | 打开股票深链接，确认标的、周期、图表与访客可见范围 | low | 2026-12-07 | [操作](operations/inspect-stock-workbench.md) |

## 站点级陷阱

本次未发现并验证可复用的站点级故障。
