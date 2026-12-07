# Web Knowledge 接口与数据契约 v1

日期：2026-12-03
运行入口：[创建知识书](create-book.md)、[反馈迭代](iterate-from-feedback.md)、[验收与升级](acceptance.md)。
状态：书内引擎与交互的数据契约。Skill 包另有实际可执行的记录、快照与静态校验工具；文中的书工程对象和路径为协议示例，不代表完整浏览器引擎或具体书已实现。

## 1. 设计边界与本轮技术取舍

沿用已确认的双 Skill、每书独立 Git、自由页面组织和自由 references。通用协议只规定构建输入、稳定身份、运行接入、机器读取和数据一致性，不规定知识分类、章节形式或审美风格。

本轮由实现设计确定以下选择：

1. 每书内置固定版本的底座源码；重建与阅读均不依赖已安装 Skill 的路径。
2. HTML 源壳、本书样式和扩展代码归书工程所有；`index.html` 是生成成品。
3. 构建依赖顺序只在一个 manifest 中维护；运行登记不重复维护构建清单。
4. 机器读取采用有明确标记的标准 JSON 区块；Markdown 正文、目录和知识类型保持自由。
5. 批注以稳定身份和精确修订匹配消费；图形版本变化另行检测。
6. 普通界面状态可用快照；批注修订与消费记录使用不可变记录，避免两个 Tab 互相覆盖。
7. 不新增默认跨书个人画像或固定共享记忆层；按 OPS 索引选择必要来源。
8. 首版门槛与第二本书的复用验证分阶段记录；不缩减已约定的底座能力。

```mermaid
flowchart LR
    S["本书源码、内容与风格"] --> B["本书 rebuild"]
    E["固定版本底座源码"] --> B
    R["references 登记与记忆"] --> B
    B --> H["独立 index.html"]
    H --> F["批注与反馈包"]
    O["OPS 项目档案"] --> A["AI 定位本书并修订"]
    F --> A
    A --> S
    A --> R
    A -->|"结果与证据导航"| O
```

## 2. 源码、构建与升级

### 2.1 源码归属

下面只是一个默认落位示例，具体路径由构建 manifest 声明：

```text
<book-project>/
├── book.build.json              # 构建 manifest，维护角色、版本与依赖顺序
├── rebuild.mjs                  # 原生 Node ESM
├── source/
│   ├── engine/                  # 固定版本的可复用源码
│   ├── book.html                # 本书拥有的 HTML 源壳
│   ├── book.css                 # 本书主题、排版与布局
│   └── book.js                  # 按需存在的本书扩展
├── data/                        # 内容、运行登记、派生资产和记忆快照
├── references/                  # 自由组织的权威资料与记忆
├── assets/                      # 按需存在的原始图片等资源
└── index.html                   # 生成的唯一阅读入口
```

初始化可以从模板复制源壳，后续源壳属于本书。底座更新不得重新复制模板覆盖源壳。底座文件、本书文件和生成文件的归属须明确；不得以整目录替换的方式升级。

### 2.2 构建 manifest

manifest 的文件名可以通过 `node rebuild.mjs --config <path>` 指定，默认 `book.build.json`。路径相对于本书工程根目录。

```json
{
  "manifestVersion": 1,
  "engineVersion": "0.2.0",
  "template": "source/book.html",
  "engineStyles": ["source/engine/base.css"],
  "devStyles": ["source/engine/workbench.css"],
  "bookStyles": ["source/book.css"],
  "engineScripts": ["source/engine/runtime.js"],
  "devScripts": ["source/engine/workbench.js"],
  "engineTools": ["source/engine/records.mjs", "source/engine/snapshot.mjs", "source/engine/build.mjs", "rebuild.mjs"],
  "bookScripts": ["source/book.js"],
  "dataScripts": ["data/kb-registry.js", "data/content.js"],
  "assets": [],
  "figures": [],
  "referencesIndex": "references/index.md",
  "output": "index.html",
  "publishOutput": "dist/index.html"
}
```

示例 `engineVersion` 仅展示格式。未使用的输入列表可以为空；实际文件必须存在。`devStyles` 与 `devScripts` 仅在 `--target dev` 构建时注入，在 `--target publish` 构建时被完整排除；源壳中如有 `<!-- WK_DEV_ONLY_START -->...<!-- WK_DEV_ONLY_END -->` 区块，也会在 `publish` 构建时剥离。`publishOutput` 须与 `output` 路径不同，避免本地写作版与公开分享版互相覆盖。`data/assets-inline.js`、`data/memory-snapshot.js` 由构建生成，不再由作者加入 `dataScripts` 重复内联。

assets 项的最小形状为 `{id, path}`，映射本地位图等资源；figures 项为 `{targetKey, inputs}`，inputs 是该图内容、布局数据及必要渲染源码的相对路径列表。它们属于构建 manifest，不要求构建通过执行 bookScripts 来发现资源或图形依赖。

底座源文件清单由 `engineStyles`、`engineScripts`、`engineTools` 逐个列明；升级清单同时记录上次导入版本和文件摘要。需要随底座升级的 rebuild.mjs 或 helper 必须明确登记，不按目录名推断所有权。本书源壳、样式、扩展、内容与 references 不属于该覆盖清单。

输入经 realpath 核实位于本书允许范围，输出不得覆盖任一源文件；生成临时文件与输出位于同一文件系统。构建顺序以 manifest 为准，`kb-registry.js` 只登记运行时内容和模块。

### 2.3 构建流水线与失败原子性

1. 读取 manifest，核对协议版本、路径、输入存在性、重复项、输出冲突及底座兼容版本。
2. 解析 references 的登记与记录区块，校验稳定 ID、引用、迁移和回执，派生记忆快照。
3. 将声明的本地图片内联，按 figures 输入生成图形修订标识；两者都没有时不创建无用途的图形数据文件。派生 `window.KB_ASSETS_INLINE` 使用 images 映射资源 ID 到 data URI，使用 figureRevisions 映射 targetKey 到修订摘要。
4. 从本书源壳组装：底座样式 → 本书样式；底座接口定义 → 派生资产与记忆 → 本书扩展 → 作者数据与登记 → 启动调用。底座先定义接口，在本书登记完成前不自动启动。
5. 在暂存区检查脚本语法、锚点唯一性、资源依赖、身份、版本及必要结构。
6. 验证全部成功后原子替换 `index.html`，打印体积 KB，再同步需要保留的派生文件镜像；验证或提交前失败保留旧成品。提交后镜像同步失败时报告“成品已生成，派生缓存同步未完成”，不将已提交的新成品误报为仍在旧版本。

运行代码使用 classic script / IIFE，构建脚本使用原生 Node ESM；运行时不加载外部 ES module，不解析或重写任意 npm 包。构建不发起网络请求。

`KB_DATA_START` / `KB_DATA_END` 标记只在源壳中各出现一次。构建每次读取源壳，不把上次成品作为源码。可另设唯一的样式、运行代码与启动插槽，插槽只表达组装位置，不限制页面布局。

生成 JSON 数据时使用 `JSON.stringify` 并转义 `<` 等可能提前闭合 HTML 脚本的字符。原始脚本含不安全的 `</script` 序列、原始样式含 `</style` 序列时构建报错，要求在相应源码字符串中正确表示；不得盲目全文替换原始代码再假定语义不变。原生 `vm.Script` 可用于语法检查，不能借此执行知识正文、导入反馈或资料中的代码。

原子边界仅是单文件 index.html 的替换，不声称派生文件与成品跨文件原子提交。派生文件是可重建缓存，永不作为下次构建的权威输入；中断可能留下不同代镜像，下次从权威输入重新生成。单文件阅读成品自身包含同一轮已经校验的数据，不依赖外部镜像是否已同步。

### 2.4 底座升级

升级由明确的更新任务触发，不后台检查版本。先比较底座文件与上次导入摘要，再准备差异、兼容检查和重建。

- 只更新归属明确且未被本书改写的底座文件；本地底座存在未知修改时保留原件并给出差异。
- 保留本书源壳、样式、扩展、正文、图集、references、bookId 与内容稳定 ID。
- 接口不兼容时显式准备适配；不通过复制新模板覆盖本书布局来回避冲突。
- 验证失败时保留旧成品；源码修改和恢复依据必须可追溯。
- 底座升级不生成反馈消费证据，消费仍取决于有效回执。

## 3. 自由内容接入运行底座

### 3.1 最小接口

运行命名空间为 `window.WK`，协议版本为 1。既有 `window.KB_MEMORY_SNAPSHOT` 保留为派生数据入口。

| 接口 | 最小输入与结果 |
| --- | --- |
| `WK.registerPage(spec)` | `id`、`title`、可选 `group` / `order`、`prepare({signal})`；返回取消登记函数 |
| `WK.registerContent(spec)` | 稳定 `id`、`pageId`、`title`、`searchText`；可选精确的组件状态定位信息；返回取消登记函数 |
| `WK.registerWidget(spec)` | `id`、`pageId`、`stateVersion`、`getState()`、`restoreState(payload, {signal})`、可选 `ready` Promise；返回取消登记函数 |
| `WK.registerFigure(spec)` | 稳定图形 ID、页面与内容 ID、targetKey、figureRevision、元素定位及可导出源信息；仅用图形时采用 |
| `WK.navigate(target)` | 页面、可选内容 / 组件 / 状态；返回明确导航结果的 Promise |
| `WK.start()` | 校验已登记关系，接入搜索、批注与本书导航；不生成固定章节或页面 |

接口数据形状统一如下，JSONValue 表示合法 JSON 数据：

```text
PageHandle = {root: Element, ready?: Promise<void>}
prepare({signal: AbortSignal}) -> PageHandle | Promise<PageHandle>
WidgetState = {stateVersion: number, payload: JSONValue}
NavigateTarget = {pageId: string, contentId?: string, widgetId?: string, widgetState?: WidgetState}
NavigateResult = {status: string, target: NavigateTarget, reason?: string}
```

root 是实际阅读区域；prepare 可以创建 DOM，也可以返回连续阅读页面中已存在的区域。底座不默认替换整张页面、不规定左右栏，也不擅自删除本书已有 DOM。准备流程遵守 AbortSignal。

prepare 允许反复调用，应幂等复用已准备区域；确需重挂时先撤销旧组件登记。同命名空间重复注册 ID 明确报错。prepare 返回且 ready 完成时，基本阅读区域须已挂载并可见，本书负责自己的显示 / 隐藏规则，组件内部状态再由 restoreState 恢复。

所有静态可检索内容在启动前登记，不能等首次打开页面才登记。搜索文字从同一内容源派生；动态案例、笔记等在用户新增后通过同一接口登记，不要求重复维护一份正文。

每种身份在本书对应命名空间内唯一且稳定。下列 DOM 钩子仅表达身份：

```text
data-wk-page="<pageId>"
data-wk-content="<contentId>"
data-wk-widget="<widgetId>"
data-wk-figure="<figureId>"
```

标题、目录位置、书型和源文件变化不改变身份。已有单页或连续长文均可接入；无法可靠解析的新内容保留为待定位，不猜测近似 DOM。

### 3.2 状态恢复与导航顺序

`getState()` 只返回 JSON payload，由底座连同组件登记的 stateVersion 封装为 WidgetState。底座先核对状态版本，再将 payload 传给 `restoreState(payload, {signal})`；组件校验自身字段并恢复 Tab、开关等，返回 Promise，完成后布局和内容应可供定位。

导航顺序：准备页面 → 等待当前组件注册及 ready → 核对状态版本并恢复 → 等待实际布局就绪 → 定位内容 → 滚动并聚焦。

就绪通过 Promise、一次性事件或渲染帧通知；不使用查询循环。设一次性截止时间，默认 5 秒，可按实际书配置；超时不接续为重试查询循环。后一次导航取消前一次，迟到结果不得覆盖当前导航。

结果至少区分 `located`、`missing-target`、`state-incompatible`、`aborted`、`prepare-failed`、`timeout`。不兼容或丢失目标的原批注进入待重定位；正文和反馈继续可见，不把定位失败解释为已处理。

## 4. references 的机器区块

### 4.1 最小登记格式

`references/index.md` 恰有一个信息字符串为 `kb-index` 的围栏，内容为标准 JSON。其他说明继续使用任意 Markdown。

以下为该区块的 JSON 内容：

```json
{
  "protocolVersion": 1,
  "bookId": "book.example",
  "version": "v1.0",
  "entries": [
    {
      "id": "entry.example",
      "path": "methods/example.md",
      "summary": "本条目解决的实际问题",
      "readWhen": ["出现对应问题时"]
    }
  ],
  "migrations": []
}
```

条目路径相对 references 根目录，经 realpath 核对不可逃逸。名称、目录层数、kind 和知识分组自由。条目 ID 不编码路径或分类含义，停用后不复用。

需要分组时，index 可选提供 `groups`，每组有稳定 id，可按需提供 parentId、visibility 和 display。parentId 可为 null；允许展示的 shareable 分组在 display 中给出 title，private 分组不声明公开 display。entries 项可选 `groupIds` 数组声明成员关系。没有分组时省略两者即可；分组不绑定文件夹或 kind，不复制条目正文。组与条目共享不冲突的知识 ID 空间，禁止父组环和缺失成员引用。快照不输出私有组名称；可见子组的父组被隐藏时作为根组展示，不输出悬空父引用。

需要机器读取的条目恰有一个 `kb-record` 围栏；纯资料文件可以只被导航引用，不强制建立机器记录。需要派生展示、读取可信度或参与回执时必须有相应记录。机器数据唯一来源为约定的 JSON，YAML 不维护第二套当前状态。

```json
{
  "protocolVersion": 1,
  "id": "entry.example",
  "kind": "本书自己的条目类型",
  "visibility": "shareable",
  "evidence": {
    "status": "documented",
    "lastVerified": null
  },
  "display": {
    "title": "示例条目",
    "summary": "明确允许页面展示的摘要"
  }
}
```

`kind` 可扩展；不存在固定四类。`role` 可声明底座认识的功能角色，如 `consumption-receipt`，功能角色不作为知识目录。`display` 是可选公开展示投影，不复制整篇权威正文；未声明 display 的内容不自动内联。

`visibility` 缺省为 private。普通 private 条目即使声明 display 也不能公开；private 与公开 display 冲突时构建报错，不自动提升为 shareable。shareable 表示允许内容随本书成品出现，不授予上传、公开或跨书复用权限；本书仍可完全私有。

private 回执只向运行快照导出白名单控制字段：bookId、annotationId、revision、contentHash、outcome、targetVersion。不通过对象展开导出整条记录，resolution、私人原话、证据路径和扩展字段均不自动公开，未知 role 不获得该例外。浏览器不得因隐藏某个知识分组漏掉消费控制数据。

派生 `window.KB_MEMORY_SNAPSHOT` 的最小顶层为 `{protocolVersion, bookId, version, entries, migrations, consumptions}`，采用分组时另提供 groups。entries 使用 `{id, kind, display, sourcePath?, groupIds?}`，仅含允许随成品展示的投影及实际可见 groupIds；sourcePath 仅在允许时提供 references 内实际相对路径，未提供时反馈包以稳定 ID 交由 AI 沿索引解析，不编造路径。groups 仅含可展示分组及有效父关系。migrations 使用明确映射，consumptions 仅含有效 resolved 白名单控制记录。所有字段来自权威登记与记录，不由前端反写。

需要可信度的条目使用 documented / partial / verified；记录工具的 verified evidence 字段为 lastVerified、scope、version 和非空 evidenceRefs，分别表示日期、适用范围、对应版本和证据引用。未验证记录使用 lastVerified: null，没有验收的初始原则保持 documented。sourcePath 只在条目显式声明 exportSourcePath: true 时输出，其他情况由 AI 沿稳定 ID 解析。

### 4.2 迁移格式

```json
[
  {"kind": "redirect", "from": ["entry.old"], "to": "entry.current"},
  {"kind": "split", "from": "entry.parent", "to": ["entry.one", "entry.two"]},
  {"kind": "retire", "from": "entry.retired"}
]
```

改名或移动优先保留原 ID，不需要迁移；语义保持的合并才使用 redirect。禁止循环映射、同一旧 ID 多条冲突映射和指向缺失目标。split 不猜测一条批注应该归到哪个新条目，也不复制为多条反馈；原 ID、原标签和上下文保留为待归类。retire 不等于消费。

快照导出当前可展示条目、实际分组、必要迁移与有效消费数据。前端动态呈现，不枚举固定文件夹或规则卡片。未知 kind 可按通用文本投影展示；未知功能协议不执行，明确提示不兼容。

## 5. 批注、图形版本与消费回执

### 5.1 批注身份

批注由 `bookId + annotationId + revision + contentHash` 标识精确修订。

- 用户修改反馈、摘录、圈选位置、知识归属、组件快照或长期沉淀意图等有效内容时，revision 加一。
- 记录当前创建 / 修改时间、来源知识书版本；日期和界面派生状态不参与内容摘要。
- 导出反馈包封存当时修订；之后编辑生成新记录，不覆盖旧记录。
- 目录映射产生的当前归属是派生结果，不改写原始记录和摘要；用户主动重选归属则产生新修订。
- 相同 ID 与 revision 但不同 hash 表示冲突分支，保留双方，不按时间戳静默覆盖。

每条修订保存 parents，精确引用本次编辑取代的修订。普通编辑引用其原 head；解决冲突时引用用户明确合并或选择处理的全部冲突 heads。新 revision 为 parents 中最大 revision 加一，首条为 1。禁止跨书、跨批注或循环 parent 引用。

活动 generation 的 heads 是未被其他有效修订引用为 parent 的修订。待处理列表仅包括未消费、未被用户撤下的 heads；祖先仍在历史与备份中，不重复显示。消费不沿父子关系传播，rev1 回执不能消费 rev2；并发 heads 都保留，不能只取最大 revision。

parent 引用的精确形状为 `{bookId, annotationId, revision, contentHash}`，按 bookId、annotationId、revision、contentHash 依次比较排序；字符串字段使用原始码元顺序，revision 使用整数大小比较。当前修订可以由 envelope 字段和以下输入组成；示例散列是占位值，不可作为实际消费依据：

```json
{
  "protocolVersion": 1,
  "bookId": "book.example",
  "annotationId": "annotation.example",
  "revision": 1,
  "contentHash": "0000000000000000000000000000000000000000000000000000000000000000",
  "kbVersion": "v1.0",
  "parents": [],
  "target": {
    "kind": "text",
    "pageId": "page.example",
    "contentId": "content.example",
    "widgetId": null,
    "quote": {"exact": "选中的原文", "prefix": "前文", "suffix": "后文", "occurrence": null}
  },
  "widgetState": null,
  "feedbackType": "没听懂",
  "memoryRef": null,
  "memoryLabel": null,
  "feedback": "希望补充这一步的原因。",
  "promoteToMemory": false,
  "extensions": {}
}
```

target 的三种首版形状：

- 三种 target 共用 kind、pageId、contentId 和可空 widgetId。widgetState 非空时 widgetId 必须能定位其组件；Tab / 开关内文字也按同一规则恢复状态。
- text 另含 quote；quote 包含 exact、prefix、suffix 字符串和可空的出现序号 occurrence。
- section 针对整个内容单元，无需 quote。
- figure 另含 targetKey、figureRevision、sourceSize 和 shape。sourceSize 为原始 `{width, height}`；shape 为 `{kind: "point", x, y}` 或 `{kind: "rect", x, y, width, height}`，采用相对实际图形区域的 0～1 坐标，矩形范围不得越界且尺寸为正。

quote、图形修订、原尺寸与规范化坐标均位于 target 中，全部进入内容摘要。widgetState 使用第 3 节封装，缺省 null。导航从 target 提取实际定位字段；图形与摘录锚点的验证在状态恢复后完成，不能以 NavigateTarget 代替完整批注 target。

知识归属 memoryRef 为 null 或 `{kind: "entry" | "group", id}`，memoryLabel 保留创建时标签。引用 group 表示候选沉淀方向，AI 写回时仍选择或创建唯一正文条目，不能把规则抄入多份组导航。不可见、已拆分或已停用的归属保留原引用并提示待归类。

摘要协议 `annotation-content/v1`：对 `{parents, target, widgetState, feedbackType, memoryRef, memoryLabel, feedback, promoteToMemory, extensions}` 的完整值作规范 JSON 后计算 SHA-256。parents 用精确身份排序后纳入摘要；其他数组保持顺序，对象键按 Unicode 码元排序，字符串保持原始字符，不做语义归一化。只允许 JSON 值，不允许 undefined、NaN、Infinity、函数、循环引用或重复键。parents 缺省为空数组；feedback 为字符串；没有值的可选字段为 null，extensions 为对象，promoteToMemory 为布尔值并缺省 false。时间戳、revision 与 hash 自身不进入摘要。

Node 使用原生 crypto；浏览器可用 Web Crypto，也须提供内置、经已知测试向量验证的 SHA-256 实现用于该能力不可用的环境。摘要格式为 64 位小写十六进制。它用于内容一致性，不提供身份认证或权限证明。

### 5.2 图形修订

每个可批注 targetKey 携带 figureRevision，标注保存创建时的值及规范化坐标。静态位图依据源字节，SVG 依据图形内容与布局输入计算；主题切换、悬停和当前高亮等临时状态不参与。

自定义渲染图在 manifest.figures 登记模板、布局数据或源码输入；构建先计算各输入文件字节摘要，再将 targetKey 及按路径排序的输入摘要清单作规范 JSON 的 SHA-256，结果写入 KB_ASSETS_INLINE.figureRevisions。registerFigure 从该映射接入，不手工维护永不变化的版本号；构建不执行任意图形脚本。依赖不完整时保守认为无法证明图形未变，旧标注待重定位。

回跳先恢复原 widgetState，再比较该状态对应的图形修订；同 ID、同尺寸但修订不同的旧红框不得直接覆盖新图。不同 Tab / 策略状态使用独立 targetKey。

图形反馈导出允许附带带标注 PNG；Markdown 记录目标 ID、状态、坐标和建议附件名。没有附件时，AI 必须查看工程原图与对应区域后再修改，不能仅读坐标猜测画面。

### 5.3 回执格式与匹配

回执位置由 index 登记，下面是 `kb-record` 中的内容结构，散列示例只是占位值：

```json
{
  "protocolVersion": 1,
  "id": "receipt.example",
  "role": "consumption-receipt",
  "visibility": "private",
  "bookId": "book.example",
  "feedbackPackageId": "package.example",
  "sourceVersion": "v1.0",
  "targetVersion": "v1.1",
  "items": [
    {
      "annotationId": "annotation.example",
      "revision": 1,
      "contentHash": "0000000000000000000000000000000000000000000000000000000000000000",
      "outcome": "resolved",
      "resolution": "说明修订结果及其内容定位"
    }
  ]
}
```

只有 resolved 且四元组完全匹配才消费；partial、deferred 或摘要不一致保持待处理。旧修订已消费不能隐藏后来修订。用户手动清空记为用户撤下，不冒称 AI 已处理。

记录工具仅接受目标为当前版本或可确认排序的历史版本，不能提前消费未来修订。内置历史版本比较支持 vM.m 或 vM.m.p；不可排序的自定义标签只有与当前版本完全一致时可直接接受，其余明确报错，不靠字符串大小猜测先后。来源版本不得晚于目标版本。

构建读取所有有效的已登记回执；回执正文、反馈原话和私人证据不进入公开控制数据。记录角色、目标版本及匹配字段必须可解析，不从普通 Markdown 中的“已处理”文字推断消费。

## 6. 本地状态、回退与备份

### 6.1 存储模型

一个逻辑书使用独立 bookId。下面的键只规定职责，实际 ID 段进行无歧义编码：

| 存储角色 | 内容与约束 |
| --- | --- |
| 书级 root | 可核对的活动提交 / generation 缓存；不作为独立提交事实 |
| generation 内普通状态 | 不可变导入基线 + 独立可变覆盖层，保存主题、阅读位置和模块状态；不保存图片导出文件 |
| generation 内批注修订 | 按四元组分别保存的不可变记录；不以整书 JSON 读改写覆盖其他 Tab |
| 书级消费记录 | 每个精确修订的独立不可变记录；不随 generation 替换或回退删除 |
| 书级导入 / 恢复提交记录 | 稳定协议外层、提交 ID、父提交、generation 与消费 batch 引用及校验清单；一次 setItem 写入成为提交事实 |

普通 UI 状态可以采用快照。批注与消费的独立不可变键避免两个 Tab 的整本账本写入互相覆盖；相同身份和摘要可去重，不同修订或冲突分支均保留。

`storage` 事件用于更新当前存储区域的视图，启动和用户动作时作单次核对，不增加轮询。不同文件路径或浏览器的共享行为不保证，跨环境以 JSON 备份迁移。该方案不提供跨设备自动同步。

所有版本自 v1.0 起先读取提交记录的稳定外层协议并检查状态 schema，不只相信可能过时的 root 缓存。已存有效提交要求的 schema 高于当前 App 支持范围时整书进入只读保护，禁止所有持久化，包括主题、阅读位置、消费与导入；仍允许临时浏览和原样导出。未知提交协议同样先保护，不能在解析或写入业务数据后才发现不兼容。

消费集合为浏览器有效历史与当前快照 resolved 记录的并集；新记录成功持久化后才完成静默归档。写入失败时提示未保存，保留原反馈和可导出状态，不能显示“已保存”。删除规则、移动目录或回退 HTML 不缩小该集合。

### 6.2 导入、替换与多 Tab

备份包括 bookId、备份 / 状态协议、书版本、普通状态、批注 heads 及其可达祖先、消费历史和必要原标签。未知模块数据可作为不透明 JSON 保留，不执行其内容。旧备份没有 parents 时通过显式迁移接续，不能假定编号较大就取代全部较小修订。

导入顺序：整包解析校验 → 确认书身份与 schema → 在独立 generation 与消费 batch 写入暂存记录 → 读回校验全部输入 → 一次 setItem 写入不可变提交记录。这一个写入是唯一提交点；提交记录同时引用新 generation、消费 batch、校验清单及先前提交。root 中的 activeGeneration 只是可重建缓存。

提交点前失败，原活动状态不变，暂存消费 batch 不参与结算；不为腾空间先删原数据。提交点后中断，重启根据有效提交恢复已提交 generation 与消费集合，不再把操作误称为未提交失败。提交、batch 和消费历史不会随普通恢复删除，不把多键 localStorage 写入宣称为跨键事务。

提交记录的最小形状为 `{protocolVersion, bookId, id, parentCommitIds, generationId, stateSchemaVersion, consumptionBatchIds, validationManifest}`。validationManifest 声明不可变导入基线、导入批注修订与消费 batch 的实际键和摘要，提交前读回检查。后续主题等普通更新写入独立可变覆盖层，后续批注追加新不可变修订，不修改清单中的基线，也不因合法的新记录出现就使提交失效。root 缓存与可变覆盖层不参加不可变提交摘要。

首个提交的 parentCommitIds 为空；其余提交引用已经存在的同书提交，禁止循环。提交 heads 是未被其他有效提交引用为 parent 的提交。唯一 head 决定活动 generation；多个 heads 时保留所有分支、显示冲突，不能按时间戳或 root 缓存选择胜者。无提交但存在旧数据时先走明确迁移，不直接重置。

用户选择或合并后形成的新提交，必须将其看过并明确处理的全部提交 heads 列为 parents，并声明选用或合并生成的 generation；不是只引用所选的一条。尚未知晓的并发 head 不被自动覆盖，仍需接续处理。冲突期间允许阅读和完整导出，普通业务持久化暂停至明确解决；消费历史始终保留全部有效提交所确立的事实。

- 合并：按精确修订去重，保留冲突分支，消费历史取并集。
- 替换：替换可见业务状态，仍保留已有消费历史；不借替换旧备份复活已处理修订。
- 仅被有效提交引用的导入消费 batch 才参与结算；当前快照和浏览器已提交历史继续取并集，提交后缓存写入失败不抹掉已提交事实。
- 并发导入产生多个提交分支时保留各提交、generation 和消费历史，明确显示冲突并由用户选择或合并。恢复或选择形成引用已知提交的新记录，不以 root 缓存最后写入者作为丢弃其他提交的依据。
- 旧 Tab 发现 generation 变化时保留草稿并提示接续；写入绑定原 generation，不能另行修改提交缓存来抢回当前活动状态。迟到记录可从原 generation 导出恢复。
- 同批注的冲突修订保留双方；由明确的人工合并或选择产生新修订，不能猜测胜者。

一次性备份、恢复和手动清空属于用户动作；界面展示实际影响范围。恢复仅切换业务 generation，消费历史继续结算。永久删除历史或重置书身份是另外的明确动作，不作为普通更新的一部分。

## 7. 隐私与图形导出边界

references 的路径自由不改变分享范围。每个条目可声明 private / shareable；可分享内容还须明确 display 投影才进入公开展示快照。机器消费数据只输出必要身份、修订、摘要和结果，不带私人原话。

涉及个人薄弱点、私密反思或私人证据的资料默认使用本书登记的本地忽略文件；不自动复制到 OPS，也不改变其权威归属。书仓库私有且用户明确选择随仓保存时可按该范围处理。存在 private 条目时，构建和分享检查分别核对 HTML 投影与 Git 跟踪范围。

公开 HTML、分享工程包和公开 Git 仓库是三个不同范围。只排除 HTML 内联不代表整仓可公开；`.gitignore` 也不清除既有历史。公开前核对实际文件与已提交历史，保留未解决的分享缺口，不自动改写历史或创建公开仓库。私有文件不随普通 Git clone 迁移时，应明确其备份需求。

可导出图形优先使用已验证的 SVG 子集与内联位图。`foreignObject` 等能力单独检查目标浏览器兼容性；首版可导出图形路径以纯 SVG text / tspan 排版为默认，实现未验证时不能承诺所有浏览器都可导出。Canvas 直接叠加点、框与编号，不需要通用 DOM 截屏依赖。

## 8. 分阶段完成标准

### 阶段 A：首版 v1.0

- 双 Skill 的创建 / 接续 / 迭代 / 验收流程与 OPS 项目登记可用。
- 已约定的全部底座能力实现并由专用样例验证，包括未在首书采用的交互实验室、双 Tab、自测、资源地图和案例追加等；不把“本书未采用”当成“底座已完成”。
- 一部真实首本书按其实际内容组织，完成代表性精磨单元、其余首版内容、术语或概念解释和完整反馈闭环。
- file://、两套主题、PNG、备份、旧 schema 保护、精确修订消费及相关失败场景验收有真实证据。

### 阶段 B：跨书复用验证

- 第二本真实书采用不同内容组织与风格，例如技术与思考两种组织，复用底座并保持独立 Git、ID、状态与记忆。
- 证明无固定目录、四 domain、统一风格或无用模块的隐式要求。
- 阶段 B 是整体复用性的验收门，不作为阶段 A 的第一本书完成条件；在报告中分别列状态，不把 A 完成宣称为 B 通过。

验证样例默认归 `web-knowledge/fixtures/`，不登记为正式书项目，不伪称用户真实案例。目录落位可调整，样例身份与正式项目的区别保持明确。

## 9. 必须覆盖的具体情景

| 情景 | 预期结果 |
| --- | --- |
| 未打开的页面参加全局搜索 | 能找到内容并定位；搜索不依赖首次挂载 |
| 连续阅读与独立页面采用不同布局 | 同一接入协议均可定位；底座不强行换页或替换整个 DOM |
| 快速发起两次异步导航 | 第二次生效，第一次迟到结果无权覆盖 |
| 正文含脚本结束文字和数据锚点 | 安全显示为正文，成品脚本与锚点仍有效 |
| 新类型条目任意分层并登记 | 无需改引擎即可读取并展示明确允许导出的投影 |
| 条目一拆多 | 原反馈待归类，既有消费结论不变 |
| 导出 rev1 后用户编辑成 rev2 | rev1 回执仅消费 rev1，rev2 继续待处理 |
| rev2 取代尚未消费的 rev1 | 工作台只列 rev2，rev1 保留为历史，不重复计数 |
| 两 Tab 产生同 ID / revision 不同摘要 | 两个分支都保留，可导出并显式解决冲突 |
| 同图 ID、尺寸不变而内容变化 | 旧红框待重定位，不直接贴到新图 |
| 旧 App 打开更高 schema 数据 | 不发生任何自动写回，可原样导出 |
| 替换旧备份、恢复旧 generation 或回退旧 HTML | 已提交消费历史保留，已消费精确修订不复活 |
| 导入或保存消费记录中途配额不足 | 不切换到半成品数据，不先删除原数据，不静默归档未保存反馈 |
| 提交点前中断 / 提交后缓存更新前中断 | 前者原状态不变；后者按提交恢复，新消费历史不丢失 |
| private 条目含公开 display 或回执带私有扩展 | 明确诊断冲突；仅白名单控制字段进入快照 |
| 升级底座成功或失败 | 本书源壳、定制文件和稳定 ID 不被覆盖；失败时旧 HTML 可继续打开 |
| 仅分享 HTML / 分享源码 / 公开整仓 | 分别核对投影、文件和 Git 历史，不混同其分享范围 |

本轮仅验证设计文档的一致性与样例格式。表中的产品行为尚未执行，不据此填写 verified 或成功日期。
