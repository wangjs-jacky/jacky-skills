---
capability: configuration
operation: connect-remote-mcp
status: verified
last_verified: 2026-12-07
---

# 接入带 OAuth 的远程 MCP 和插件

## 目标与前置

按服务商官方说明安装插件或远程 MCP，在目标用户配置中完成授权，并以一次真实业务调用验收。先确认设备、宿主、作用域、端点和调用费用。浏览器操作遵循当前环境的 Ego OPS 与 Ego Browser 规则。

## 流程

1. 读取服务商的安装说明，检查已有同名服务器与插件。相同端点复用；端点冲突先明确对象，不能直接覆盖。
2. 区分当前宿主的会话配置根与持久用户配置根。Happy 等宿主可能使用隔离的临时 home；只安装到临时 home 不能证明未来会话可用。备份实际目标配置，保留无关设置和其他服务器。
3. 按当前二进制帮助使用原生安装命令。HotRepo 提供 `codex plugin marketplace add hotrepo-ai/hotrepo` 与 `codex plugin add hotrepo@hotrepo`，同时包含服务器和 Skill。成功安装插件后不要再重复添加独立服务器或复制 Skill。
4. 使用 `codex mcp get hotrepo` 核对启用状态、传输方式和公共端点。需要由 Ego 打开网页时，使用登录命令的 `--no-browser`，避免 CLI 启动其他浏览器。
5. OAuth 注册方式必须以错误与服务端元数据为依据。若授权页明确拒绝默认 CIMD client ID，且元数据提供动态注册端点、当前帮助支持该参数，可取消本次未完成登录，使用 `codex mcp login hotrepo --no-browser --oauth-client-registration dcr`。这只选择本次登录的客户端注册方式，不扩大授权范围。
6. 在原浏览器任务空间中导航并观察授权页。需要本人登录、验证码或人工验证时交出控制权；不得猜测身份或凭据。授权 URL、请求签名、回调码与 Token 不写入经验文件。
   - 用户无法操作执行端屏幕时，可使用原生 `--no-browser` 流程：由用户在其当前设备打开该次 CLI 给出的授权链接，登录并批准后，将最终回调 URL 交回仍在等待的 CLI。异机的 `127.0.0.1` 页面打不开不等于授权失败；以 CLI 接收该次回调后的结果判断。回调 URL 只用于本次 CLI 输入，不写入配置、经验或诊断输出。2026-12-07 已通过异机授权、CLI 接收与原生业务查询验证。
   - 保留同一次请求的客户端、state 与 PKCE 绑定。CLI 已超时时，旧链接不能完成已结束的登录进程；在用户要求继续时重新发起一次，不自动循环注册或反复查询。
   - 交互 PTY 的隐藏输入需要按终端提交键结束。当前实测仅写入 LF 后没有提交，追加 CR 后 CLI 才完成输入并报告登录成功；不能将已写入字符当作已认证，也不要因为暂时无输出就重新注册。
7. 通过新原生进程的 `skills/list` 核对 Skill 的真实路径、用户作用域和启用状态；通过限定 `serverName` 的 `mcpServerStatus/list` 区分已配置、未登录与工具已发现。无需创建模型回合即可检查这些层次。
8. 本人授权成功后，执行服务商要求的最小业务调用。HotRepo 要求一次 `get_trending` 并展示前五项；每次业务调用消耗积分，避免逐个项目追加查询。既有会话未重载时不能宣称工具已在该会话中可调用。
   - 当前原生 app-server 可通过 `mcpServer/tool/call` 调用工具，该方法需要 `threadId`。可创建临时只读 thread，核对该 thread 的工具清单后发起一次调用，无需创建模型 turn。此证据验证所选配置根下的原生客户端，不替代其他宿主热加载验收。

## 成功标准

- 目标持久配置中插件或服务器存在、端点正确，无同名冲突。
- 原生宿主实际发现并启用 Skill。
- OAuth 完成，工具清单可用，一次真实业务调用返回数据。
- 分别报告当前设备、安装、宿主发现、授权和业务调用的证据。

## 已观察到的边界

2026-12-06，HotRepo 的元数据声明支持 CIMD，但授权页对 Codex 默认 client ID 返回 `invalid_request` 和 client ID 不存在。显式 DCR 已进入正常的 HotRepo 登录页；初次等待本人操作的 CLI 最后超时。

2026-12-07，用户无法操作执行端屏幕，改用当前设备完成新一次授权。原生 CLI 接收同次回调并报告登录成功；独立原生进程发现已启用的用户级 Skill，MCP 认证状态为 `oAuth`，列出 14 个工具；一次 `get_trending(period=daily)` 返回中文项目数据，前五项已读回。已验证范围为目标 Mac 的持久用户级 Codex 安装、异机 OAuth 回调与业务查询；既有 Happy 会话热加载未单独验证。

## 来源

- [HotRepo 接入说明](https://hotrepo.ai/SKILL.md)
- [OpenAI 插件打包与市场配置](https://developers.openai.com/plugins/build/plugins)
- 本次 Codex CLI 的 `plugin`、`mcp login` 帮助及原生 app-server 协议 Schema。
