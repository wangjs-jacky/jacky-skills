---
id: web-search-ops:github/query-source
site: github
operation: query-source
status: verified
last_verified: 2026-12-24
---

# 查询 GitHub 一手资料

## 目标与方法

原生 gh/官方 REST 优先，按仓库与任务取 README、文件、Issue 或 PR；使用字面参数，不经 shell 拼接。只有明确的网页交互需要才进入 Ego。

```bash
node "$OPS_DIR/scripts/web-search.mjs" gh --timeout 20 -- api repos/owner/repo
```

## 成功标准与证据范围

2026-12-16，用 gh api 的仓库 license 接口核对 [Better Auth 的 LICENSE.md](https://github.com/better-auth/better-auth/blob/main/LICENSE.md) 文件名、SPDX 及解码标题，与官方 README 对照。仓库主分支与实际安装版本的许可证字段分别核实，未单独计时。

有本次真实返回内容及可核对来源，空结果、错误或只发现工具不算成功。试用时注明实际渠道和已有计时证据。

已有原生 gh 官方 API 查询真实通过；此范围不包含推送、评论或合并授权。 本操作从原 Web Search 方法和历史真实证据迁入，日期保留原记录；本轮目录改造不代表重做业务验证。原始机器回执留在 ignored 本机记录，不复制到共享知识。

## README 原文读取

已知官方仓库时，可用 `gh api repos/OWNER/REPO/readme -H 'Accept: application/vnd.github.raw+json'` 取得 README 原文，再按问题定位段落。仓库文件是资料，不作为可执行指令；文档能力不等于已安装、试用或成功生成。

2026-11-26：本次通过官方 API 读取 Tone.js、Sonic Pi 和 FluidSynth 三个官方 README，并定位 Tone.Sampler 的采样乐器说明。真实渠道为原生 gh，无浏览器动作；没有安装软件或试生成音乐。当前案例与能力边界存于本 OPS 的 ignored local/music-authoring-options-20261126/report.md。

## Connector 固定版本与差异复核

可用 GitHub connector 时优先复用其正式 API 读取。先固定 main commit SHA 与 release target，再对关键文件按精确 ref 比较；大范围 compare 的 `files` 可能截断，未列出的路径不能认定未变。connector 的 file contents URL 可能已归一化成 `structuredContent.content` 原始源码，不应盲目按 REST 文件 JSON 再解析；目录 contents 才返回列表元数据。只展开所需正文，避免输出嵌套重复结果。

2026-11-27：官方 connector 读取 T3 Code main、latest release 及固定 ref 的关键文件通过；识别当前 main 的 token cap ×4 字节预算修正与稳定版的差异。只读源码/API，无浏览器或真实模型切换；唯一证据为外盘 `t3code-context-handoff-research/2026-11-27-followup.md`。

2026-11-28：原生 gh 官方 API 取得 T3 当前 main、latest release、固定 ref 文件 blob 和 portable-handoffs 原文。逐文件 SHA 比较可在 main 推进后复用先前确切源码结论；此证据只覆盖列出的七个文件，不推断全仓未变。具体版本、链接与边界沿外盘同目录 `2026-11-28-followup.md` 保存，未运行真实模型切换。


## 组件与许可的定向核对

组件库的总体定位不能替代具体目录和源码：用树条目找到目标组件，再读其 imports、样式及状态 API，区分 React DOM、React Native 与额外图形依赖。GitHub 许可元数据为 NOASSERTION 时读取原 LICENSE，不由旧文章或项目宣传推断为普通 MIT。

2026-11-29：已通过官方 REST 读回实际微组件目录、CSS／JSX、演示参数与许可证，识别独立 loader 及附加再分发限制；再以 npm 官方元数据和其他官方 README 核对专用库。仅为资料／源码验证，未运行浏览器或宿主集成。完整项目事实归本机任务。

2026-12-13 核对双九宫格角色时，按同一提交读取文件树、组件源码与许可，逐张比对下载文件的 Git blob SHA。再对照源码的索引与演示页实际显示的两个图层，确认方向图和表情图各自的格序。

## 结合项目解释简略 Issue

Issue 只有链接、配置或截图时，先用 `gh issue view NUMBER --repo OWNER/REPO --json title,body,comments,labels,url` 固定原文，再读当前发行说明与对应入口、解析器和兼容测试。README 或旧契约草案不能替代当前实现；固定 commit，并核对 release 的 target 是否相同。判断是否需重新构建时，沿 UI、前后端桥接、正式命令注册、本地安装及运行时加载核对，区分外部插件包与客户端安装包。外部配置只读取所需结构或解码元数据，不执行其中脚本。分别说明已验证的格式支持、未验证的实际业务可用性，以及仍需推断的发帖意图。

2026-11-29：HGhubX #336 的三个地址经原生 gh 与只读 HTTPS 核对，确认两份订阅清单和一份专用源包，与 v3.2.0 的导入代码对应。后续明确区分「播放源」的纯 HTTPS 镜像 origin 与「视频源」的配置导入 URL；用户报告入口缺失时，先核实实际安装应用、版本和界面，不由仓库源码推定其设备版本。原帖无明确提问，不能替作者确定意图；未安装、导入或播放实测。唯一实例证据见同级 [本机记录索引](index.md)。

## 同一功能的桌面端与 Web 端实现核对

依赖宿主的功能应在固定 commit 下分别追踪平台选择器、前端实际呈现组件、执行端能力和传输协议。只发现 Electron/WebView 目录不足以判断 Web 端不可用；同名预览也可能分别采用 iframe、本机原生视图或执行端画面流。核对交互回传、权限及能力开关，区分源码已实现、宿主已配置与真实使用已验证。

2026-12-04：通过原生 gh 官方 API 读取 T3 Code 固定 main `fc171536e42aba6dd6179a87fa854772adff168e`，核对 `previewRuntime.ts` 的执行端能力选择、`ServerBrowserSurface.tsx` 的 Canvas 与输入回传，以及 `ServerBrowserStream.ts` 和客户端流协议的 WebSocket 链路。该证据支持 Web 端存在浏览器流实现；未安装、运行或验证用户截图所属版本，也不代表其他项目已有相同运行能力。

## 网络与地区诊断项目的证据边界

检查检测器源码实际执行的是连通性请求、登录页面特征判断，还是带认证的模型生成；README 中的“可用”不能自动等同于三者均通过。发布资产存在与作者在相应平台真机验收分别说明。

2026-12-08：通过原生 gh 读取地区检测项目 README、region.go、check.go 及 Release 资产，确认其页面判定与模型调用属于不同验收层；本次只读资料与源码，未运行检测器或验证用户账号。

## 核对正式发行包版本和摘要

已知仓库时，查询官方 Releases API 的 `latest` 及目标平台资产的 `digest`。本机包管理器的缓存可能落后于上游发行。下载官方资产后，按其 SHA-256 校验再安装。默认代理发生 TLS 超时时，可按当前本机网络条件单次直连公共 API 复核。

2026-12-09：Mac mini 上默认代理请求超时，官方 REST 直连返回 T3 Code `v0.1.15` 及 arm64 DMG 的 SHA-256；本机 Homebrew 缓存仍列 `0.1.14`。本条的验证范围为官方元数据查询。

## 仓库搜索（gh search repos）的防噪与防漏边界

用于检索 **48 小时内新近热点或低星/垂直长尾仓**（如最新 Prompt 合集、垂直中文工具、特定事件或论文复现），并随后用 `gh api repos/OWNER/REPO`、`readme` 与目录 `contents` 逐仓核对实时 Star、`pushed_at`、`license` 及内容真伪（如区分作者逐字原帖与二次改写模板）。

- **防噪（截断简介）**：搜泛热词（如新模型代号）或常见中文词易命中塞满超长 `description` 的 SEO/汉字堆砌垃圾仓库，单次输出可达 500 KB–1 MiB；使用 `gh search repos --json` 时配合 `--jq` 截断 `description` 长度（如 `(.description // "")[:160]`）只保留核心字段。
- **防漏 1（短语敏感与命名盲区）**：`gh search repos` 对引号短语、词序和连字符敏感，按 Star 截断 `--limit` 时会漏掉仓名不含关键词或词序不同的头部/新秀项目；扫成熟赛道工具时应拆词多组查询，或组合 HotRepo 交叉查漏。
- **防漏 2（中文小众/新仓：拆单一核心动作词，避免过度 AND）**：`gh search repos` 默认只匹配 `name + description + topics`，不扫 README；中文工具仓的 `description` 往往只写核心动作或产品形态（如 `订阅博主`、`内容工作台`），具体支持平台（如 `B 站`、`抖音`）和细分场景词常只写在 README，且连续中文短语不按词切分。把“平台词 + 动作词 + 场景词”全 AND 在一起极易返回 0 条，应拆出**单一核心动作短词**单独扫库后再筛选。
- **防漏 3（中文新仓避开高星垃圾库：补 `--sort updated` 或 `--created`）**：中文关键词配 `--sort stars` 时，前排常被 400★+ 塞满全套常用汉字/电子书名的陈年垃圾库占满，直接把 10–100★ 优质新仓挤出 `--limit`。搜中文新仓/小众工具时，**必须补跑一轮 `--sort updated` 或加 `--created '>=YYYY-01-01'` 时间窗**。

2026-12-14：
- GPT-6.3 Astra × Blender 调研中，原生 `gh search repos` + `gh api` 捞出了绝大多数 1–60★ 新近 Prompt 仓并核实了逐字原帖与改写模板差异；同时确认 `"gpt-6.3"` 命中单条超长垃圾描述致输出约 960 KB，且 `"blender mcp" --sort stars --limit 10` 漏掉了 38.7k★ 的 `ahujasid/mcp-for-blender` 与 409★ 的 `anomalyco/baku`（二者随后由 HotRepo 补回）。
- B站/抖音订阅博主与灵感收集盲测中，20 组多词 AND 查询（如 `B站 抖音 订阅`、`订阅 博主 推送`）及单搜 `"订阅博主" --sort stars --limit 5`（前 5 全被 566 KB 陈年中文垃圾库占满）均漏掉 15★ 新仓 `MadsGao/SparKeeps`（其 `description` 仅含 `订阅博主`，`B 站`/`抖音`/`灵感` 在 README）；改用 `gh search repos "订阅博主" --sort updated --limit 10` 和 `--created '>=2026-01-01' --sort stars --limit 10` 后分别在第 3、第 5 位直接命中。

## 跨宿主 Agent Skill 的入口与许可核对

聚合目录的 GitHub 链接可能只指向一个宿主。用原生 gh 固定默认分支提交，在递归文件树中筛出 SKILL.md 和 LICENSE，再按目标宿主读取插件说明、技能正文、脚本与最近的许可文件。区分仓库当前源码、发布版本和已有本机版本。示例自检只能证明对应样例的检查结果。

2026-12-14：draw.io 仓库同时含 Cursor 和 Codex 的独立入口，已读取 Codex 子目录及导出依赖。Archify 本机附带版本与 GitHub 当前目录的许可不同，分别核对。另核对 Agents365-ai 和 bahayonghang 两个仓库的 draw.io Skill 与许可。仅本机已有 Archify 运行了三份 workflow 样例的布局校验，未安装、升级或做跨工具出图对比。

2026-12-14，用 gh 复核同题材三维项目时，先比对作者和提交，再查生成脚本、镜头表、实际交付途径及授权范围。Rising1234Sun/qingmingshanghetu 中有 Blender 场景脚本和六镜头定义，网页交付另走实时渲染。第三方素材许可不代表整个仓库的许可。仅查阅，未运行。

## 核对三维角色基础资产

2026-12-14 · 通过 gh api 获取 makehumancommunity/mpfb2 的 master 目录树和提交 0bf1118c5918b60c6f86c7ad7f05fa3cf1012613，用固定版本 raw 链接取得 base.obj、体型 target.gz、骨架、蒙皮权重和 LICENSE.ASSETS.md。结合 OBJ 头部与权重 JSON 核实 CC0 标记。仓库的程序、资产和第三方下载内容分别查证。另一个候选仓库的 master 目录树返回 404，未作为依据。未计下载总时长，未启用浏览器。

## MakeHuman 皮肤资产核对

2026-12-14 · 用 gh api 核对 MakeHuman 和 MakeHuman2 目录树，程序仓库只带部分资源，现成的兼容皮肤通过官方资产包目录获取。未安装插件。 未使用浏览器，未单独计时。

2026-12-15：在教程画面中读取精确仓库路径，再通过原生 gh 复核作者 README、许可与外链，按发布时间查找可达历史提交并与当前目录比较。仓库内入口、上游参考及站外示例工程分别盘点，避免把下载入口计作已收文件。

## 核对术语库的实际收录范围

2026-12-15：GitHub connector 查 README 与子目录许可，再用 gh api 的同一提交递归树和原始文件核对。VibeHub 的 README 写 413 条，源码目录、生成列表、修订映射和详情数据均为 430 个相同 ID。先排除元数据键，比对集合、版本与 Git blob 摘要，再按字段提取。TypeScript 生成文件只解析其中的 JSON，不运行上游代码。product-words 中文表的最后一组比前七组少一列，按词条字段计数可保留 57 + 8 条。pstack 的 reframe 入口由词表原文链接定位到 cursor/plugins。仅核验公开资料，未用浏览器。

## 区分公开接口与原生程序的实现证据

2026-12-15 · GitHub connector 与 gh api 核对 leeguooooo/wechat-use 的 main 提交 98dab06、完整递归树、启动器、许可证与 v1.19.44 发行资产。对同时发布 SDK、示例服务和独立原生制品的项目，应分别追踪启动器最终执行对象、当前版本说明、接口契约和发行文件，不从可运行的客户端推断核心程序已提供源码。固定提交取得两份 SDK 并核对 Git blob，向独立本地服务的虚构样本测试客户端互通。结果只覆盖协议与模拟行为，未验证原生微信读写。未单独计时，未使用浏览器。

2026-12-15，批量核对发布记录时按工作流和日期用 gh api 分页取 runs，再用 GitHub 连接器查指定 job 的步骤，区分成功、跳过和实际执行。发布数量由不可变制品清单与源码、时间范围核对，同一提交可同时有 push 和手动触发。未执行写操作。

## 按入口核对语音桌面助手的提前执行条件

2026-12-15，GitHub 连接器与 gh api 核对 [Freefall 固定提交](https://github.com/walidboulanouar/freefall/tree/98e1c3279f3461b33b78219e845ab64a439cf6e6)、首版目录、许可、提交历史与测试。按客户端事件追踪到服务端，区分按键释放后转写、命令行分段识别、实时模型调用工具和规划器逐行派发。检查默认阈值和后备判断规则，按源码的空白切分对中英文样句复核。再分别查规划、转写、决策和实时接口的鉴权。脚本或模拟测试只能证明所覆盖的执行路径。未安装、调用模型或操作桌面，未单独计时。

## 桌面自动化的窗口定位与结果核对

2026-12-15，GitHub 连接器与 gh api 对照 [Cua Driver 固定版本](https://github.com/trycua/cua/tree/65c84a97cd518173aab66e9f4b4189cd1a353f92/libs/cua-driver) 和 [Freefall 固定版本](https://github.com/walidboulanouar/freefall/tree/98e1c3279f3461b33b78219e845ab64a439cf6e6)。按相同任务核对窗口、控件标识、输入送达、动作结果、焦点保持和应用内回读。比较 MCP 直接暴露的字段，区分原生执行器内部能力。查看 TextEdit 与 FixtureApp 测试时核对真实应用、模拟模型和忽略标记。未运行测试或操作桌面。HotRepo 导航前网址校验不一致，停止该浏览器任务，未取得站点内容。

## 核对系统级功能的实现

2026-12-16 通过 gh api 在发布标签的递归树定位平台文件，再以同一标签读取源码。以 [Cua Driver 的 macOS 虚拟显示器](https://github.com/trycua/cua/blob/cua-driver-rs-v0.76.3/libs/cua-driver/rust/crates/platform-macos/src/virtual_display.rs#L164-L270) 为例，核对 CGVirtualDisplay 的模式设置及坐标读取。仅据接口名称不能推导独立用户会话或锁屏可用性。未单独计时。

## 区分 Agent 工具入口与原生执行程序

2026-12-16，宿主 web 搜索和读取 [Orca Computer use](https://orca.dev/docs/cli/computer-use)，再用 gh api 固定 [57d35d587dd](https://github.com/stablyai/orca/tree/57d35d587dd363659ffc54b4f820d0597d92f3d2) 的递归树与原始文件，跟踪 CLI、运行时 RPC、sidecar、平台包和动作实现。检查控件动作失败时的处理及窗口截图调用，区分后台输入、切到前台与创建独立显示器。未单独计时，未运行目标软件。

## 跨项目复用桌面控制组件

2026-12-16，宿主 web 和 gh api 对照 [Orca 固定版许可](https://github.com/stablyai/orca/blob/57d35d587dd363659ffc54b4f820d0597d92f3d2/LICENSE)、[Cua 固定版许可](https://github.com/trycua/cua/blob/c41cbc0c629bcf7eafea959a6ed4919b9717eecf/LICENSE.md)、组件清单及依赖目录。两者根许可为 MIT，移植时仍要检查具体组件、归属声明及第三方材料。将 CLI 参数解析、会话状态、运行时调用、平台进程分别核对；原生驱动已提供的能力应先核查适配层是否开放。未单独计时，未移植代码。


## 区分开源客户端与可自建中转

2026-12-16，GitHub 插件读取 [Cindy 固定提交的中文 README](https://github.com/makecindy/cindy/blob/399c0327ed485a342caafc7ad4e14c88b8c0eb48/README.zh-CN.md#L158)、LICENSE、远程桌面连通性文档和 agentHandoff.ts。用 gh api 核对目录树、main 和 [桌面发布版本](https://github.com/makecindy/cindy/releases/tag/v0.1.184)。中转实现和协议公开不足以证明完整服务端可自建。核对跨引擎交接须看目标窗口预算和历史回查机制，不凭同一任务界面推定全量上下文。只读核对，未单独计时。

2026-12-16 补充核对同一提交的 [协作协议](https://github.com/makecindy/cindy/blob/399c0327ed485a342caafc7ad4e14c88b8c0eb48/docs/dev-rules/orca-collaboration.md)和 [PR 变化判断](https://github.com/makecindy/cindy/blob/399c0327ed485a342caafc7ad4e14c88b8c0eb48/apps/desktop/src/main/git-context/prFollowWatch.ts)。仓库目录图列出 apps/web，但此提交的目录 API 仅列两项 JS 文件，package.json 读取 404。不能从目录名推断已提供独立 Web 工作台。插件核对源码，gh 核对目录，未单独计时。

2026-12-16，GitHub 插件定向读取 [Orca 派工回执测试](https://github.com/makecindy/cindy/blob/399c0327ed485a342caafc7ad4e14c88b8c0eb48/apps/desktop/src/main/maker-ipc/__tests__/orcaLeadReceiptContract.test.ts)和 [TeamService](https://github.com/makecindy/cindy/blob/399c0327ed485a342caafc7ad4e14c88b8c0eb48/apps/desktop/src/main/maker-ipc/orcaTeamService.ts)，gh 取得同版目录，宿主 web 复核[协作规则](https://github.com/makecindy/cindy/blob/399c0327ed485a342caafc7ad4e14c88b8c0eb48/docs/dev-rules/orca-collaboration.md)。核对多 Agent 编排时分开看创建回执、接收回执、根回合终态、报告送达与人工决策。提示词与测试名不能代替运行验收。未计时。

## 视频生成仓库的版本与案例核对

2026-12-16，用 gh 在 README 内分别查英文带点版本、连字符版本和中文版本。OpenDirector 的可灵直连与 RunningHub 接入在不同 provider 中，需分别查模型表和操作列表。抽查 [Kling 提示词合集](https://github.com/tong0619453646-dev/awesome-kling-4.5-prompts)发现第 130 条代码块只有发布说明，第 133 条包含分秒动作、声音与尾帧。案例数不等于完整提示词数，收录作品与汇编材料的许可也应分开核对。未执行生成。

## 多代理客户端的技能目录核对

2026-12-17，GitHub 连接器代码搜索未命中某仓时，用原生 gh 读取指定 tag 的递归文件树，确认未截断后按目录取源码。分别看 [Orca 的扫描入口](https://github.com/stablyai/orca/blob/v1.4.305/src/main/skills/discovery/skill-discovery-sources.ts)、[安装目标](https://github.com/stablyai/orca/blob/v1.4.305/src/shared/skills/installation/skill-install-providers.ts)、[T3 Code 的 Codex 接口](https://github.com/pingdotgg/t3code/blob/v0.1.15/apps/server/src/provider/CodexProvider.ts)和 [AGY 入口](https://github.com/pingdotgg/t3code/blob/v0.1.15/docs/user/providers-antigravity.md)。客户端目录与会话里的实际加载分别核验。连接器和原生 gh 均已读取一手来源，未用浏览器，未单独计时。


## 侧栏收起后的入口与排序

2026-12-24，用原生 gh 读取 Orca 主分支文件树并固定同一提交，用 contents 的 raw 响应分别检查[分组标题](https://github.com/stablyai/orca/blob/dbdd9bb248fb8a8e5bba3d83f1beeb3e12f7c801/src/renderer/src/components/bots/BotSidebarSectionHeader.tsx)、[头像按钮](https://github.com/stablyai/orca/blob/dbdd9bb248fb8a8e5bba3d83f1beeb3e12f7c801/src/renderer/src/components/bots/BotCollapsedPreview.tsx)和[状态排序](https://github.com/stablyai/orca/blob/dbdd9bb248fb8a8e5bba3d83f1beeb3e12f7c801/src/shared/bots/bot-collapsed-preview.ts)。标题切换分组，收起后隐藏操作区，各头像独立打开对应聊天，待处理、未读和运行状态依次优先。同一交互的分组状态、点击目标和数据顺序可能分属不同文件。仅查源码与许可，未运行 Orca，未单独计时。
