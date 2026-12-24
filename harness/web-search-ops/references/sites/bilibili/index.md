---
id: web-search-ops.site.bilibili
site: bilibili
title: B站
summary: 热搜、热门、榜单、精选、视频/UP主/讨论
ego_site: bilibili
---

# B站

## 按目标选择

| 用户目标 | 先选的 Ego operation |
|---|---|
| 当下大家在搜什么 | read-hot-search |
| 热门作品、分区视频榜 | read-popular-videos、read-video-ranking |
| 一期优质视频或入站精选 | read-weekly-picks、read-history-picks |
| 关键词或找 UP主 | search-public-videos、search-creators |
| 排序与筛选 | sort-search-results、inspect-search-filters |
| 作者投稿、动态、系列与合集 | read-creator-profile、read-creator-videos、sort-creator-videos、search-creator-content、read-creator-dynamics、read-creator-collections、read-collection-detail |
| 视频信息与讨论 | read-video-detail、read-video-comments、sort-video-comments、read-comment-replies、load-more-video-comments、paginate-comment-replies |
| 章节、字幕、选集与定位 | read-video-chapters、read-native-subtitles、read-video-parts、switch-video-part、seek-video-time |
| 原生字幕只能读片段，需要取得同一视频音频做已授权本地转写 | download-active-video-audio；读取当前播放器已实际加载的唯一音轨，模型调用再进入 Model OPS |

热搜词、热门作品和视频排名是不同结果。入站必刷不是个人浏览历史。日期/时长筛选存在记录过的部分约束未成立样本，先读该 operation 的实际边界；字幕只验证过指定时间点当前渲染文字，不承诺完整字幕下载。

## 浏览器目录来源

按当前安装目录定位 ego-ops，再读取 references/sites/bilibili/index.md；选中后才展开相应 operation。也可用本 OPS 的 catalog list --site bilibili 查询当前元数据，get 精确复合 ID 读取原正文。源目录增加同类案例后这里无需手抄步骤，历史验证日期继续按 Ego 原记录解释。

## RSS订阅目标

用户想追踪UP主新视频而非浏览当前页面时，可先查RSSHub官方路由资料，再选择支持RSSHub的阅读器。官方投稿路由源码 https://github.com/DIYgod/RSSHub/blob/master/lib/routes/bilibili/video.ts 当前声明 `/bilibili/user/video/:uid/:embed?`，合集另有 `user-collection.ts`。Folo官方README明确支持RSSHub。

路由存在不等于当前Feed可用。实际验证时先解析返回内容，403/503或HTTP200的验证HTML不算RSS；拿到条目后再与Ego已确认作者的最新投稿比较，不能把可读但滞后的Feed说成同步正常。Folo的RSSHub模式接受 `rsshub://bilibili/user/video/UID` 并使用内部实例，公共HTTPS实例失败不能外推其内部失败；没有实际添加时只报告步骤已核对。浏览B站页面仍按Ego OPS，不能以核对文档为由调用平台私有接口。
