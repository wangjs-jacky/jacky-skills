---
capability: workers
updated: 2026-12-16
docs_checked: 2026-10-14
---

# Workers

## 能力与边界

Worker 作为请求入口、绑定调用与事件分发层。应用的持久状态若在 DO，读取成本和状态一致性应进入 [DO 档案](../durable-objects/index.md)分析。脚本名、环境、路由、绑定和版本属于本机应用实例。

Workers 套餐与域名 Zone 套餐分别核对；购买某个 Zone 套餐不等于该账户已启用 Workers Paid。

2026-10-18仅补核静态资源配置：可只配置assets.directory，不提供自定义main或ASSETS binding；关键文件由静态资源分发。当前案例的浏览器直连失败与静态文件HTTP读回成功分开记录。未重核下面的数值限额。

## 限制与额度

2026-12-16 仅复核下述 [Workers 计费](https://developers.cloudflare.com/workers/platform/pricing/)与[请求及 CPU 限制](https://developers.cloudflare.com/workers/platform/limits/)中免费请求、免费 CPU 和付费基础包含量。另据 [D1 定价](https://developers.cloudflare.com/d1/platform/pricing/)和[上限](https://developers.cloudflare.com/d1/platform/limits/)，免费每日 500 万行读和 10 万行写，付费每月含 250 亿行读及 5000 万行写。单库按顺序执行，恢复历史免费 7 天、付费 30 天。原 SQLite 应用迁移需检查交互式事务，[batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) 对同批操作保证原子性，条件更新未命中不会自动触发失败。未核实实例套餐。

2026-11-03 仅复核 [Static Assets 文件限制](https://developers.cloudflare.com/workers/platform/limits/#static-assets)：每版本免费档 20,000 文件、付费档 100,000 文件，单文件均为 25 MiB。另读[当前定价](https://developers.cloudflare.com/workers/platform/pricing/)：普通直接静态资源请求免费不限量；通过自定义 Worker 或 Workers Caching 的调用需要区分其计量，不能把“静态源文件”泛化成任意中转路径免费。未重核账号套餐和下方旧 CPU/价格快照。

以下为 2026-10-14 核对的官方文档快照；上线或套餐决策时重新核对。请求、CPU 与下游存储分别计量，不能相互替代。

| 项目 | 范围与条件 | 限制/周期 | 超限与设计影响 |
| --- | --- | --- | --- |
| Free 请求 | Workers Free 账户内的计量请求 | 100,000 次/日；00:00 UTC 重置 | Error 1027；跨脚本共享，不能按每个脚本分配一整份额度 |
| Free CPU | 普通 HTTP Worker 的单次调用 | 10 ms CPU time | CPU 限额不等于请求经过时间；DO、定时事件等另查对应口径 |
| 脚本数 | 每账户 | Free 100；Paid 500 | 规划脚本/环境时计入数量，不能靠无限拆脚本绕过账户额度 |
| 内存 | 每isolate，含JavaScript heap与WebAssembly，多个请求可能共享 | 128 MB；2026-10-24仅此项重新核对 | 大文件避免多份缓冲；该限额不能视为单文件可用容量 |

静态资源、服务绑定和不同调用方式可能有专门计量规则；估算前确认实际调用路径，不把浏览器每个请求都无条件套用上表。付费价格及当前账户可配置上限在需要时从官方来源补充，不猜测。

2026-11-15仅复核[Workers子请求限制](https://developers.cloudflare.com/workers/platform/limits/#subrequests)与[D1限制](https://developers.cloudflare.com/d1/platform/limits/)：D1单次查询最多100个绑定参数，每次Worker调用查询次数为Free 50、Paid 1000；Workers的内部服务子请求上限与普通外部请求分开。采用JSON表查询及有限对象检查，未重核其他价格、CPU或实际账户套餐。

## 操作目录

| operation | 适用场景 | status | last_verified | reference |
| --- | --- | --- | --- | --- |
| stream-on-demand-archives | 按请求流式组成原图ZIP并核验浏览器保存 | verified | 2026-11-26 | [说明](operations/stream-on-demand-archives.md) |
| bind-custom-domain | 绑定独立域名并核对既有映射、文件及浏览器下载 | verified | 2026-12-13 | [说明](operations/bind-custom-domain.md) |
| bind-worker-route-over-existing-dns | 保留代理DNS并切换既有入口到Worker | verified | 2026-10-18 | [说明](operations/bind-worker-route-over-existing-dns.md) |
| remove-custom-domain | 撤下指定入口，保留状态与执行连接 | verified | 2026-10-18 | [说明](operations/remove-custom-domain.md) |
| publish-sites-worker | 经 Sites 发布完整 Worker 应用并核对访问与真实业务 | partial | — | [说明](operations/publish-sites-worker.md) |
| deploy-static-assets | 发布独立静态文件并核对活动版本和关键文件字节 | verified | 2026-12-13 | [说明](operations/deploy-static-assets.md) |
| deploy-fixed-handoff | 既有资料API升级、独立CLI分发与完整固定媒体交接 | verified | 2026-11-16 | [说明](operations/deploy-fixed-handoff.md) |
| optimize-public-cli-delivery | 公开CLI轻量分发、缓存、续传及原子安装保护 | verified | 2026-11-19 | [说明](operations/optimize-public-cli-delivery.md) |
| verify-private-handoff | 本机workerd中验证固定清单、私有附件与独立终端读取 | verified | 2026-11-18 | [说明](operations/verify-private-handoff.md) |
| deploy-private-library | 发布D1/私有R2资料API并核验独立读取与撤销 | verified | 2026-11-11 | [说明](operations/deploy-private-library.md) |
| deploy-and-verify | 发布脚本并保留绑定、状态与事件约束 | partial | — | [说明](operations/deploy-and-verify.md) |

## 已知坑

- 上传代码成功不能证明发布到目标环境；需要核对活动版本及真实业务读回。
- 绑定名相同不代表指向相同 namespace。恢复配置时也不能把旧 bindings 整块覆盖到新部署。
- 前端使用 SSE/WebSocket 仍可能由 Worker、DO 或桥接在后台轮询；检查完整事件链。
- D1管理API授权与Worker绑定调用分别核验；受限官方私有预览的schema检查及增量迁移见deploy-fixed-handoff。预览不切生产Worker，但对原DB执行DDL仍是生产结构变更。

## 资料来源

- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)：请求、CPU、脚本数量；核对 2026-10-14。
- [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)：按具体调用路径复核计量；2026-10-24仅补核下列请求/CPU项目，其他产品计费另核。
- 2026-10-24补核同一pricing来源：Workers Paid最低US$5/月/账户，含10M请求与30M CPU毫秒/月，超额US$0.30/M请求与US$0.02/M CPU毫秒；Static Assets请求免费，但运行自定义Worker的调用须按实际路由计量。账户含量共享，不代表每个应用各有一份；当前应用账户套餐未读回。
- Limits 页无法直接读取时，本次读取了[官方文档源码](https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/workers/platform/limits.mdx)；之后仍应以当前官方版本和账户配置为准。

- [Static Assets](https://developers.cloudflare.com/workers/static-assets/) 与 [Configuration and Bindings](https://developers.cloudflare.com/workers/static-assets/binding/)：2026-10-18通过官方文档工具读取，仅覆盖本次静态配置。

- [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)：2026-10-18核对自定义域Wrangler配置；实际认证和变更边界见bind-custom-domain。

2026-10-19仅复核当前Static Assets Configuration and Bindings官方文档：独立assets.directory、可省略main和binding的纯静态配置仍适用。新增静态站点的活动版本与十个关键文件读取一致；未重新核对套餐、额度或价格。

## 文档输入可移植性补充（2026-10-24）

本轮仅核对内存、R2请求流与Python包边界，不刷新旧CPU/价格数据。Python Workers支持纯Python、PyEmscripten及Pyodide收录包；宿主原生Python库或系统文档转换器可用不表示能直接在Worker运行。外部模型若支持原生文件输入，可评估转交原件的路线，但模型文件接收与Worker真实出站、长文件质量应分别验证。

官方来源：[内存](https://developers.cloudflare.com/workers/platform/limits/#memory)、[Python包支持](https://developers.cloudflare.com/workers/languages/python/packages/)、[R2 Workers流式使用](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/)。实际应用试验仅在私有记录，不把本机结果升级为Worker部署成功。

2026-11-04 仅读取官方 [Static Assets Headers](https://developers.cloudflare.com/workers/static-assets/headers/)：重叠规则会合并同名响应头，支持以 `! Header-Name` 移除头；未复核本档案的旧套餐与数值。实际静态压缩/哈希缓存整改证据见 deploy-static-assets，不把一次 GET 的 gzip 扩展为所有 MIME 或网络均压缩。


本地静态快照存储补充（2026-11-25）：已在 Mac/APFS 核对独立共享克隆、相同构建输出不覆盖及系统属性保留；具体方法与本地/生产边界见 [静态发布操作](operations/deploy-static-assets.md)。本次不刷新既有部署成功日期。
