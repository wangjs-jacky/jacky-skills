---
id: web-search-ops:youtube/read-channel-feed
site: youtube
operation: read-channel-feed
status: verified
last_verified: 2026-11-25
---

# 读取 YouTube 官方频道 Feed

## 目标与前置

发现已知频道的近期作品。先有可核对的 channel_id，再向 `https://www.youtube.com/feeds/videos.xml?channel_id=<channel_id>` 发一次公开 GET；不从名字猜频道身份，不导出 Cookie，不经私有站内接口补充。

## 方法

1. 请求官方 Atom XML，使用 HTTP 超时；不同频道可批量并行，每频道一次。
2. 按 Atom 命名空间 `http://www.w3.org/2005/Atom` 读取 entry 的 title、published、link；Media RSS 命名空间 `http://search.yahoo.com/mrss/` 可读 group/description。
3. 以实际 published 字段筛选“近期”，不要把抓取时间当发布日期。按用户时区显示时先转换；无法确认时注明 UTC。
4. 保留每个作品的官方链接及证据范围。标题、日期、简介可用于候选推荐，不代表看过全文、已核对字幕、测得时长或排名热度。
5. XML 错误、登录验证、空结果或网络失败按真实阶段报告，停止该路径，不反复重试或绕过验证。

## 成功标准与本次证据

2026-11-25，三个官方频道 Feed 分别返回可解析的近期 entry，包括 Veritasium、3Blue1Brown 和 Marques Brownlee；视频发布时间在 2026-11-17 至 2026-11-23，包含直接 watch/shorts 链接和简介。仅核实元数据，未观看完整视频、读取字幕或登录账号。

通用关键词搜索可能返回旧资料；不能因查询含当前日期就把搜索结果称为近期作品。对已知频道的“最近更新”，官方 Feed 更直接。本 helper 的现有 `feed` 子命令仅封装 Product Hunt，不能臆造 `feed youtube` 命令；本次用 Python 标准库公开 GET 和 XML 解析执行。
