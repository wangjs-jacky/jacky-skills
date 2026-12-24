---
id: web-search-ops:web/read-web
site: web
operation: read-web
status: verified
last_verified: 2026-12-17
---

# 读取普通公开网页

2026-12-16，宿主 web 读取 [WebSocket 请求计量](https://developers.cloudflare.com/network/websockets/) 和 [GraphQL 抽样](https://developers.cloudflare.com/analytics/graphql-api/sampling/)，核对升级请求、关闭后可见及抽样边界。未单独计时，未操作浏览器。

2026-12-16，宿主 web 分别读取 [Workers](https://developers.cloudflare.com/workers/platform/pricing/) 和 [D1](https://developers.cloudflare.com/d1/platform/pricing/) 公开价格，区分账号包含量与单服务增量；实际账号方案另核。未单独计时。

2026-12-16，宿主 web 直读 [Better Auth 的 Express 集成](https://better-auth.com/docs/integrations/express)与 [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/)，分别核对应用框架与公网连接方式。具体部署依赖需查本机配置。未单独计时。

2026-12-16，宿主 web 用 find 定位 [Cloudflare 1033 官方说明](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1033/)中的 healthy，核对错误含义。具体退出原因以宿主日志为准。未向搜索工具发送私有链接，未单独计时。

2026-12-16，宿主 web 用官方站点搜索和正文查找核实 [Antigravity CLI 本地 MCP 支持](https://antigravity.google/docs/cli/mcp/)和 [Cua 的窗口接口](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen)。区分协议支持、客户端实际注册和宿主调用，未单独计时。

2026-12-16，宿主 web 查找 [Apple 的 Mac 台式电脑能源设置](https://support.apple.com/zh-cn/guide/mac-help/mchle41a6ccd/mac)和 [Cua 的 screen_locked 说明](https://cua.ai/docs/cua-driver/reference/mcp-tools/apps-windows-and-screen)，核对显示器睡眠、系统睡眠和窗口可访问性。文档不能证实具体显示器断电后仍可访问桌面。未单独计时。

2026-12-15，宿主 web 读取 [Cua Driver 权限说明](https://cua.ai/docs/cua-driver/quickstart) 和 [Codex MCP 配置](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)，结合本机工具定义核对版本差异。产品资料与系统权限实际回执分开记录。未单独计时，未进行浏览器操控。

2026-12-15，宿主内置 web 读取 [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve)，沿 TCP 转发链接进入 [Serve 命令参考](https://tailscale.com/docs/reference/tailscale-cli/serve)，核对私网范围、后台模式和按端口关闭方式。官方说明不证明应用接受新地址，仍需单独验证应用的来源检查及登录。未单独计时。另据 [Tailscale 连接类型](https://tailscale.com/docs/reference/connection-types)，直连与中继均使用 WireGuard 加密。核对私网 HTTP 入口时应区分设备间的隧道加密、网页自身是否使用 HTTPS 以及远端设备是否真的完成访问。

2026-12-14：宿主内置 web 的 find 读取 [Codex 配置优先级](https://learn.chatgpt.com/docs/config-file/config-basic) 和 [App Server](https://learn.chatgpt.com/docs/app-server)，未单独计时。旧开发者文档地址重定向后可按 precedence 和 thread/start 定位正文。配置默认值与宿主显式传参需分别核对。未操作浏览器。

2026-12-13：宿主内置 web 核对 Apple [隐私说明](https://developer.apple.com/videos/play/wwdc2023/10053/)与[后台服务设计](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/DesigningDaemons.html)。按文字稿核实临时许可期限，按服务文档区分登录用户代理与系统守护进程。不能用文档推定具体机器已获永久授权。 未调用外部搜索 API 或浏览器。

2026-12-13（复核补充）：宿主内置 web 读回 Apple DTS [文件系统权限说明](https://developer.apple.com/forums/thread/678819)及 Apple 官方 [PPPC schema](https://raw.githubusercontent.com/apple/device-management/release/mdm/profiles/com.apple.TCC.configuration-profile-policy.yaml)。非 App bundle 的二进制可按安装路径识别，并结合 CodeRequirement；不能仅凭两个二进制由同一 Team ID 签名，就断言独立路径一定无法隔离权限，或断言必须自编译原生 App 壳。实际启动链的 Responsible Process 与目标授权须另行验证，不把配置 schema 当成当前设备授权实测。搜索返回 Apple FileVault 官方条目，明确 SSH 解锁要求 Apple 芯片、macOS 26 或更高版本、Remote Login 与可用网络；此次 Apple Support 正文直读失败，证据限官方搜索条目，未完成设备重启或解锁验收。Developer 文档页面可能返回仅有标题的 Markdown；应核对所需字段是否真的存在，不能把正文缺项当成完整文档。未使用浏览器或修改系统权限。

2026-12-11：宿主内置 web 真实读取 [Tailscale 连接类型](https://tailscale.com/docs/reference/connection-types)、[连接设备](https://tailscale.com/docs/how-to/connect-to-devices)及[性能建议](https://tailscale.com/docs/reference/best-practices/performance)。首屏解析主要为导航时，以 find 定位正文；确认 Tailscale 提供网络连接，SSH 可运行其上，直连通常比 DERP 中继延迟低且吞吐高，连接模式可用 tailscale status 查看。官方文档不构成用户当前两条路径的测速结果；未执行浏览器操作，也未调用 Jina/Exa。

2026-12-09：宿主内置 web 读取 [OpenClaw MCP 官方说明](https://docs.openclaw.ai/tools/mcp)，确认第三方 MCP server 定义位于 `mcp.servers`，保存定义后须独立探测可达性；工具仍受原有 policy 控制。网页正文支持接入设计核对，不能据此称目标网关已接通或实际工具调用成功。本次无浏览器执行，也未调用 Tavily/Jina/Exa。

2026-12-09：宿主内置 web 读取 Antigravity FAQ、Google Privacy & Terms FAQ 及 Gemini Apps Privacy Hub，直接确认账号关联地区要求、基于常用地区的账号区域关联，以及 IP/设备/账号地址等位置来源。网络出口固定、账号地区与产品可用性分别判断，不把独立代理端口当物理或账号隔离；不同客户端共用出口也不能保证地区资格。本次只核对文档，未执行模型推理或浏览器操作。

2026-12-09：宿主内置 web 读取真实取得 Midjourney Style Reference 与 Niji 官方发布正文。帮助中心版本对照表和最新专门发布页可能更新不同步；本次 Niji 2026-11-24 发布页明确给出 --niji 8 与风格参考支持，而 Midjourney Version 表仍列 Niji 7，不能用表格缺项断言新型号不存在。上传参考图与内部数字风格码分开解释，官方说明不支持从上传图片直接生成对应数字码；本次只核对资料，未调用生成。

2026-12-08：宿主内置web读取真实返回Antigravity FAQ、Google IP纠错说明及Gemini API地区文档。FAQ中的账号关联国家要求、IP纠错说明中的大致国家推断，以及具体运行时的地区拒绝分别解释；不从匿名网页200或第三方IP标签推断生成资格。Gemini API地区页此次重定向至aistudio.google.com，不把Developer API规则替代Antigravity consumer规则。本次未使用Jina/Exa，无浏览器控制。

## 目标与方法

对适合的公开普通网页用 Jina Reader，失败后官方 Exa 读取。抖音、小红书、B站与短链必须进入 Ego；不要向第三方读取服务传私有链接。拒绝空正文、验证页和登录页。

```bash
node "$OPS_DIR/scripts/web-search.mjs" read 'https://example.com/' --timeout 20
```

当前宿主实际提供 `search_service_web_run` 时，可用其 `open` 读取已知普通公开资料，并沿正文链接核对官方模型卡。工具返回的内部引用 ID 仅用于后续调用，对用户提供原始来源链接；该渠道与 Jina/Exa 的验证结果分别记录。

## 成功标准与证据范围

有本次真实返回内容及可核对来源，空结果、错误或只发现工具不算成功。试用时注明实际渠道和已有计时证据。

2026-12-07：宿主内置读取真实返回蚂蚁金融模型官方发布页、开源说明与 Hugging Face 官方模型卡正文。按页面正文核对评测覆盖范围，不把搜索摘要、金融专业标签或文本任务成绩当成看图和行情预测能力的验证。本次未使用 Jina/Exa。

现有 helper 已实际读回 Example Domain；全文完整性须按当次页面判断。 本操作从原 Web Search 方法和历史真实证据迁入，日期保留原记录；本轮目录改造不代表重做业务验证。原始机器回执留在 ignored 本机记录，不复制到共享知识。

2026-11-25：读取语音识别官方文档真实成功，Jina 返回可读正文；另一个官方文档的 Jina 请求超时后，仅一次回退官方 Exa 成功。正文中的具体能力按当前产品与版本解释，不能把第三方搜索摘要当成已读取的文档全文。

2026-11-27：Jina真实读回官方远程工具网络状态指南及云监控/存储文档，未回退。监控计量需区分区间流量与每秒速率，结合Period换算；产品公开连接模式不代表用户当前会话模式。具体参数与来源沿原任务保存。


2026-11-28：读取 Mintlify 官方文档时，helper 的 `ok: true` 仍可能对应 Page Not Found，正文也可能混入巨量 hydration 配置。须核对标题和实际正文，不凭传输成功判定资料有效；遇到这种情况，可从站点公开 `llms.txt` 发现权威路径，再读取该页官方 `.md` 表示。本次真实读回 ComfyUI 的 `index.md`、Partner Nodes Markdown 及公开目录；原猜测 introduction 路径的 404 不计成功。


2026-12-02：Jina真实读取Antigravity FAQ与Google IP纠错说明；Google论坛两页Jina超时后各一次Exa回退成功。论坛回复者身份未由正文核实，不将其直接称为Google官方结论；IP纠错页面明确更新可能超过一个月，不承诺即时修复。具体故障和未恢复边界沿Happy OPS同目标记录，不复制实例。


2026-12-02：公开文档真实读取进一步确认Antigravity CLI的自有Gemini API及Cloud认证路径。通过所引用的公开JSON Schema核对自定义模型上下文与字段；上下文maxTokens不等于生成maxOutputTokens，运行时的实际额度检查须另验。故障及本机实测只归原任务。


2026-12-02：Jina真实读回Google Antigravity Remote Agents及CLI专用页，只有CLI页明确列出--print限制；论坛及GitHub原始故障讨论在Jina未完成时以Exa兜底，用户自报修复和实际执行端验收分别记录。

2026-12-02：Coloso 公开课程页的 Jina 正文此次从 Intro 开始，省略顶部价格、字幕和总时长；公开 HTML 可见文本可补充核对。其 JSON-LD 报价与可见价格、不同语言局部文案的课节数出现差异时，分别记录，不据任一隐藏字段推定实际结算价；购买仍以结算为准。实例证据见 [Hurray 课程核对记录](local/hurray-popurika-blender-course-20261202.md)。

2026-12-02：Jina真实读回fal可灵动作控制接口与Wan-Animate官方项目正文，确认角色图、驱动视频、方向/时长限制和动画/替换模式；资料能力与当前账号、实际生成结果分开。

2026-12-03：Jina读回Nijijourney官方文章、BBLABU接入文档与Cloudflare524说明。文章正文的孤立版本词可能与明确参数冲突，保留笔误并按明确后缀测试；公共详情URL的HTTP200也可能只是通用SPA壳，不算读取到型号说明。页面明确限定的视频task_id建议不能推定适用于同步图片接口。原文与业务验证沿原任务保存。

## MakeHuman 皮肤资产核对

2026-12-14 · 公开 HTTP 读取 MakeHuman 官方资产包目录和 Skins 02 页面，核对作者和 CC0 声明。使用页面列出的官方镜像下载 ZIP，校验后单独抽取指定 mhmat 和三张 PNG，逐项对照文件名、尺寸及数据色彩空间。 未使用浏览器，未单独计时。

## 浴场动作时码核验

2026-12-15，宿主直接打开 X 原帖和展示页均失败。公开 HTTP 读取 AgentPlugins 展示页，核对作者、X 原帖编号、提示词截图转写声明和 video src。署名转载与第一方原帖分开标注。

2026-12-15 复核。[浴场展示页](https://agentplugins.pro/ai-videos/gpt-6-3-astra/sutro-baths-san-francisco/)由宿主 web 直读未获正文，公开 HTTP 核对播放器 src 与原帖编号，FFprobe 检查此次公开 MP4（哈希前缀 5eefda98b329）为 1920 × 1080、24 fps、1440 帧、60 秒。旧版 720P 记录不能替代本次版本核验。切镜检测在跟拍开头出现相邻的第二个候选点，连续画面核实后合并。署名展示版画面只能证明视觉表现，无法确定原作者工程实现。未使用浏览器，未单独计时。

## 桌面驱动的后台操作限制

2026-12-15，宿主检索和正文读取核对 [Cua Driver 工作方式](https://cua.ai/docs/cua-driver/concepts/how-cua-driver-works)、[平台支持](https://cua.ai/docs/cua-driver/concepts/platform-support)和[权限](https://cua.ai/docs/cua-driver/guides/permissions)。区分后台窗口、同桌面虚拟显示器与独立虚拟机。只在操作结果可回读时说明已确认，后台模式不保证所有动作可用。未单独计时，源码证据见 [GitHub 操作](../../github/operations/query-source.md#桌面自动化的窗口定位与结果核对)。


## 区分远程操作与跨设备任务迁移

2026-12-16，宿主 web 读取 [Cindy 官网](https://cindy.app/#experience)、[手机连接](https://cindy.app/docs/zh-cn/devices/mobile/)、[远程桌面](https://cindy.app/docs/zh-cn/devices/remote-desktop/)和[任务迁移](https://cindy.app/docs/en/work/tasks/)。按任务实际运行位置区分远程发消息、控制屏幕、借用另一台电脑的模型与迁移项目。迁移时单独查源任务状态和不会随迁的进程、登录态。未操作浏览器或安装客户端，未单独计时。

2026-12-16 补充，宿主 web 复核 [中文工作区指南](https://cindy.app/docs/zh-cn/work/tasks/)和 [SSH 说明](https://cindy.app/docs/zh-cn/devices/ssh/)。新建工作区时的固定提交、迁移时携带的本地改动及选择执行机分别核对，避免混用。未单独计时。

## 区分技能的发现目录和同名优先级

2026-12-17，宿主读取 [OpenAI](https://learn.chatgpt.com/docs/build-skills)、[Anthropic](https://code.claude.com/docs/en/skills) 和 [Gemini CLI](https://geminicli.com/docs/cli/skills/) 官方说明。先比对共享目录与产品自己的目录，再分别看用户级、项目级、同名优先级及链接处理。发现列表、可用命令和真实触发分开核对。未使用浏览器，未单独计时。

2026-12-17，使用宿主网页读取核对 [Pages 预览部署](https://developers.cloudflare.com/pages/configuration/preview-deployments/) 的公开访问边界。服务端列表分页取值依据实际请求单独验证。未操作文档站浏览器。
