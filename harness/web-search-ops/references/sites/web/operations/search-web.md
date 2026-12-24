---
id: web-search-ops:web/search-web
site: web
operation: search-web
status: verified
last_verified: 2026-12-23
---

# 全网关键词搜索

2026-12-23：宿主内置搜索读回 Docker 官方 macOS FAQ、备份与恢复文档及构建缓存清理参考，核对磁盘映像位置、按应用支持流程迁移、实际分配与逻辑上限的区别。安装宿主的运行容器、计划的中断与迁移状态以本机取证为准。未单独计时。

2026-12-16，宿主搜索核对阿里云[公网带宽计费](https://help.aliyun.com/zh/ecs/public-bandwidth)和[域名核验](https://help.aliyun.com/zh/icp-filing/basic-icp-service/user-guide/prepare-and-check-the-domain-name)。区分通用要求和域名实际备案状态。未单独计时。

2026-12-16，宿主搜索按 macOS 桌面电脑能源设置和 Cua Driver 的 screen_locked 分别检索，定位 Apple 支持与 Cua 的工具参考。平台支持和具体显示器断电后的行为分开核实。未单独计时。

2026-12-15，使用宿主检索核对 [AGY 登录](https://antigravity.google/docs/install/?tab=cli)、[自定义代理](https://antigravity.google/docs/subagents/?app=cli)及[无交互调用](https://antigravity.google/docs/cli/headless/)。在线说明与本机版本分别验证，原生登录成功不能推定临时 HOME 可用，初始化工具注册表也不能单独证明自定义代理的实际工具权限。未调用浏览器。

2026-12-14，人物和动作素材检索。用原论文确认动作的合成方式，用 Zenodo 文件名及 MD5 选取独立动作包，避免下载体量大的配套视频。对照商品页、FAQ 与正式许可，单独核实视频渲染、源模型分发和平台例外。宿主检索和公开下载验证，未调用浏览器。

2026-12-14，复查三维作品中的人物实现。用作者名、建筑名和作品编号核对两个公开提示词索引。网页正文直读失败时，检索摘要只能确认用户想要的效果，不能推出人物资产、动作捕捉或流体实现。播放器时点观察归 Ego 的 agentplugins/inspect-video-showcase。

2026-12-14，圆明园西洋楼图像检索。用建筑中文名与英文旧称定位管理处介绍及 MIT Visualizing Cultures，再用 curl 获取公开 PDF，以 PDFKit 核对图 10、14、15。印刷图号和 PDF 页码须分别记录。部分官网单页正文读取失败，改用北京旅游网注明园方来源的文章和图版互证。使用宿主内置检索，未调用浏览器。

2026-12-14，宿主内置搜索以作者、建筑原名和模型名交叉查到苏特罗浴场展示页，搜索结果可读到提示词来源说明，直接读取页面失败。搜索摘要、截图转写、实际播放与原始工程分开标注。播放器抽查见 Ego 的 agentplugins/inspect-video-showcase。未使用 Tavily 或 Exa。

2026-12-13：宿主内置 web 搜索验证 Apple 开发者资料入口。区分应用数据容器、完全磁盘访问和服务登录环境三个问题，优先查对应平台版本的开发文档与 WWDC 文字稿。 未调用外部搜索 API 或浏览器。

2026-12-11：宿主内置 web 搜索返回 Tailscale 官方连接类型、SSH 与性能文档，随后读取一手正文。SSH 登录协议与 Tailscale 网络连接须分层比较，速度结论须限定直连或中继及相同网络路径；本次仅文档核对，未测用户设备，也未调用 Tavily/Exa。

2026-12-09：宿主内置 web 搜索返回 Midjourney 官方风格参考、灵感板及 Niji 最新发布页；版本判断继续核对一手正文，风格参考建议不等于已实测生成，也不能由作品风格反推作者所用模型。本次未调用 Tavily/Exa。

2026-12-08：宿主内置web搜索返回Google开发者论坛地区错误讨论与Antigravity官方资料入口；技术判断继续核对官方正文及本机请求，不把论坛回复者或其他用户的恢复经验直接称为官方裁定。本次没有Tavily/Exa调用。

## 目标与方法

通过现有 helper search 查询；模型能力、比较、套餐、额度和费用意图先进入 ModelDial 公开只读 provider，其他关键词先 account-pool-ops 内存取用 Tavily，未配置或失败后单次回退官方 Exa。实际 backend 及 attempts 判断命中的渠道，不能把 Exa 当 Tavily 或 ModelDial 成功。

```bash
node "$OPS_DIR/scripts/web-search.mjs" search '关键词' --limit 3 --timeout 20
node "$OPS_DIR/scripts/web-search.mjs" modeldial 'Kimi 和 Claude Code 的费用' --limit 3 --timeout 30
```

当前宿主若实际暴露 `search_service_web_run`，也可用其 `system2_search_query` 搜索，再用 `open` 核对官方正文；参数以当次工具说明为准。这是宿主内置搜索渠道，不计为 Tavily 或 Exa 成功，也不需要为此取用账号池密钥。

## 成功标准与证据范围

有本次真实返回内容及可核对来源，空结果、错误或只发现工具不算成功。试用时注明实际渠道和已有计时证据。

已有 Tavily 基础查询经账号池真实通过；仅支持该次搜索范围，不外推余额和所有端点。 本操作从原 Web Search 方法和历史真实证据迁入，日期保留原记录；本轮目录改造不代表重做业务验证。原始机器回执留在 ignored 本机记录，不复制到共享知识。

2026-11-27：通过账号池内存取用的Tavily basic查询返回官方产品资料，未回退；商业官方博客可验证其公开说明，不能把宣传延迟或横评概述当作独立实测。具体任务证据沿原任务保存。

2026-12-02：动作迁移研究的Tavily查询取得专用动作控制、角色替换与白模思路线索，继续回到原生GitHub和官方文档核对输入；未用营销摘要证明Jackie效果。

2026-12-07：宿主内置搜索返回金融模型官方发布与模型卡线索，并经公开正文核对。金融检索、财务分析或表格任务的评测成绩，不能外推成短窗口行情预测胜率；资料核对不算模型调用或交易实测。此次未调用 Tavily/Exa。

2026-12-07：通过 Ego 核对 ModelDial `/agent` 的公开只读入口、OpenAPI 3.1、Skill 说明和 CC BY 4.0 数据许可；公开 `/data/overview.json` 提供当前模型精确配置与五轴证据，`/subscriptions` 服务端页面提供月费、Token 和 API 等值。overview 行未按发布排名排序，订阅 API 等值不是账单；解析失败回退 Tavily → Exa。

## MakeHuman 皮肤资产核对

2026-12-14 · 宿主关键词检索先找到 MakeHuman 官方素材下载说明，用站内 asset packs 定位 Skins 02 和素材作者。包级标签不证明素材采用何种扫描工艺。 未使用浏览器，未单独计时。

## 浴场动作时码核验

2026-12-15，按作者、作品编号和作品名用宿主检索找到 motif 提示词转录，另查 US Masters Swimming 换气与手部入水指导。技术动作对照与作者的实现说明分开，前者不能证明使用过何种动作包。

## 圣诞树与拱顶尺度参考

2026-12-15，宿主图片检索合并查询时结果集中在米兰，拆出车站单查后取得第二组。按返回的公开图片链接以 CLI 读取并目检 [米兰拱廊](https://youmedia.fanpage.it/gallery/aa/5490b45ae4b0bcaa689d0286)与[伦敦圣潘克拉斯车站](https://www.cynic.org.uk/photos/London/StPancras/index2.html)照片，分别比较穹顶冷暖和铁拱、行人比例。仅作构图参考，未将照片传给生成工具。无浏览器操作，未单独计时。

2026-12-15，宿主搜索用 MeteringInternetTX 定位[阿里云计量指标](https://help.aliyun.com/zh/oss/user-guide/access-monitoring-data)，与[流量费用](https://help.aliyun.com/zh/oss/traffic-fees/)区分上传、下载和回源。计费核对方法归 aliyun-ops 的 billing/explain-oss-charges。未用浏览器，未单独计时。

## 核对开源替代品的宣传范围

2026-12-15，宿主检索找到 [OpenAI 对 Skydive 输入和执行方式的说明](https://openai.com/index/meet-skydive/)和[转述 Freefall 作者说法的报道](https://www.neowin.net/news/openais-skydive-reverse-engineers-itself-to-create-a-free-open-source-alternative/)。用官方说明核对原产品，用提交历史区分首版与后续功能。转述不能独立验证开发时长、使用的模型或技术来源。源码核查归 [GitHub 操作](../../github/operations/query-source.md#按入口核对语音桌面助手的提前执行条件)。未启用浏览器，未单独计时。

## 视频生成模型的开放范围

2026-12-16，宿主检索按版本和日期命中[可灵发布说明](https://kling.ai/release-note/release-notes/Kling_4_5_Preview)与 [API 更新](https://kling.ai/document-api/updates/api)。站点直读仅有标题，搜索正文可读到 12 月 15 日的接口公测说明。API 开放、客户端代码与模型权重分别核对。未单独计时。


## Antigravity 技能发现

2026-12-17，宿主内置检索按 `site:antigravity.google/docs`、`skills.json` 和 `include_only` 命中 [Customization discovery](https://antigravity.google/docs/customization-discovery/)。核对全局路径时区分 App 与 CLI 共用目录和额外的 CLI 搜索目录。区分直接条目、嵌套白名单与继承的清单。页面未证实固定的重复计费或 token 消耗量，需另行取证。未使用浏览器或外部搜索密钥，未单独计时。
