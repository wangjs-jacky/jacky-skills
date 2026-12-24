---
project: happy-paws
operation: inherited-history-retention
status: partial
last_verified: null
---

# 原会话删除后的继承历史与附件

适用：Paws 共享会话历史。源码与验证入口：[PR1058](https://github.com/wangjs-jacky/happy/pull/1058)、后续[PR1059](https://github.com/wangjs-jacky/happy/pull/1059)、工程 `docs/validation/inherited-history-retention.md`。真实分发、运行版本和设备结果只在 Happy OPS 本机唯一任务记录维护，本篇不复制版本表。

接续会话的完整 portable archive 与原会话的实时消息是不同数据源。页面应在逻辑根读取自身快照，并保留模型切换的 live segments；清空边界与快照校验失败不能降级为混入原会话后续消息。旧内容只作历史证据，不能恢复为可执行工具和待授权操作。

附件原始加密 key 归来源，下载授权归保存 bytes 的会话，两者不能混用。保全时复制不解密的 bytes 到目标所有权，快照记录独立 storage locator；密钥留在作用域 reader closure，不注入目标会话的全局解密状态。新执行器能力与 hostPid 绑定，旧活跃 worker 不随 daemon 升级自动获得能力；保全不成功就停止删除。

原生有界下载不能仅依赖 Content-Length 或 arrayBuffer 后验长度。本次共享 maxBytes 路径读取并累计流，超过上限立即取消；native 使用已有 Expo 的 fetch 流实现，普通路径保持原有行为。源码已核对当前安装的 Expo 实现，没有新增原生依赖、权限或 runtime 变化。Node/组件测试不代表 Android 真机已跑通流取消、文档分享或图片查看。

已通过本地完整 App 与定向 CLI/Server 检查；CI、OTA固定制品、正式Web/执行端与用户手机分别验收。当前未取得实体手机加载及原生交互证据，因此状态保持 partial，last_verified 不刷新。

局限：无快照且原件已销毁时无法重建；旧客户端/直接 DELETE 的跨客户端原子保护需要服务端依赖登记，不能把新版客户端预检描述成全局删除事务。

共享UI补充：只测附件行组件不能覆盖真实继承路径。历史附件项可能进入折叠的工作/工具组；普通附件入口在公共行层按原成员消息显示；内部工具JSON按清单身份分类后跟随工作详情收起，不能全部按普通文件外置。空正文且有manifest附件的原记录也不能被去空文本规则删除。集成回归须实际走历史hook→compose/grouping→transcript→附件按钮，并覆盖分组开/关、空正文、折叠组和点击。此方法已由源码回归及正式PC Web证据验证，仍不替代Android真机验收。

删除目录分页补充：加密metadata和agent state会令少量目录项也形成大响应。以真实最重页面体积及公网整body时间选择分页预算，不扩大deadline、遗漏归档尾或跳过失败保护来解决超时。完整目录的两次一致性检查在大账户仍可能数分钟；分发和设备验收如实记录该成本。


## 2026-12-11 工具原件入口

[PR1066](https://github.com/wangjs-jacky/happy/pull/1066)修复共享历史展示：内部工具输入/输出JSON按清单角色、完整ID及文件类型识别，入口跟随工作详情折叠；普通图片与文档仍可见，同名用户JSON不按文件名隐藏。使用会话阅读宽度，保留原下载、鉴权与租约路径，无native、权限或runtime变化。138项定向回归、类型检查及桌面组件Ego折叠/列宽通过；390px仅几何边界，不作为手机原生或完整触控验收。既有CI执行OTA，具体制品和手机未验边界沿原任务记录；本操作仍partial，未刷新原生成功日期。
