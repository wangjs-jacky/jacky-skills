---
capability: warp
updated: 2026-12-01
docs_checked: 2026-12-01
---

# WARP 按应用代理

## 能力与边界

官方 Linux 客户端可使用 local proxy 模式，仅让显式使用回环代理的应用进入 WARP。它不同于接管系统流量/DNS的默认连接模式，也不同于创建Zero Trust组织或Mesh拓扑。注册会创建设备身份；按当前任务授权处理官方应用条款，不把排障试验变成持续注册/付费授权。

官方包源提供 cloudflare-mesh headless flavor（daemon和CLI，去掉GUI依赖）；本轮核对Debian Bookworm包与实际CLI。安装前仍须核实当前包、依赖、主机资源及既有注册，不能把文件存在当成服务可用。

## 限制与额度

- consumer有免费WARP档，不自动购买WARP+或创建Zero Trust组织。出口国家、IP及上游服务地区判定不是承诺。
- 当前Cloudflare One local proxy文档要求MASQUE/HTTP3/UDP，并说明不支持WireGuard或MASQUE回退HTTP2/TCP443。consumer文档未逐项重述这些限制，按实际客户端条件验证。
- One文档原句将local proxy请求超时写为10秒，未定义首包、空闲或总时长计时点。consumer是否完全相同尚未实测；不能自行解释成idle。需要长回复的应用必须单独验证，短请求成功不等于可投产。
- CLI配置、Connected、trace为warp=on，只证明各自环节；业务服务仍可能拒绝地区资格。

## 操作目录

| operation | status | last_verified | reference |
| --- | --- | --- | --- |
| test-local-proxy | partial | — | [隔离试验、业务验证与回滚](operations/test-local-proxy.md) |

## 已知坑

当前CLI要求先注册才能设置proxy模式：先明确disconnect，仅注册，随后设proxy并读回，确认后才connect。不能照抄默认模式入门直接connect。软件依赖也可能升级原有包，回滚应比较完整版本清单。

## 资料来源

- [官方Linux包源](https://pkg.cloudflareclient.com/)
- [consumer连接模式](https://developers.cloudflare.com/warp-client/warp-modes/)
- [官方Linux入门](https://developers.cloudflare.com/warp-client/get-started/linux/)
- [Cloudflare One客户端模式与local proxy限制](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/configure/modes/#local-proxy-mode)
- [应用条款](https://www.cloudflare.com/application/terms/)
