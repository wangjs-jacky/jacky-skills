---
id: ssh-connect.connect
title: 连接与身份核对
summary: 复用身份，区分本机、公网和 Tailscale 目标。
operation: connect
status: documented
last_verified: null
---

# 连接与身份核对

核对服务器别名、HostName、User、密钥引用及停用状态，必要时用 ssh -G 检查有效配置，仅取需要的字段。没登记再定向查现有 SSH 配置，不重复索要已保存的信息。

目标等于当前执行机时直接本机执行。Tailscale 目标核对 Self/Peer/DNSName/地址；公网主机不要求 Tailscale。idle/offline 不能替代实连，也不能证明另一同名设备的状态。

按已有 host-key 策略做一次有界实连：ssh -o BatchMode=yes -o ConnectTimeout=5 <alias> 'hostname; whoami'。新指纹用可信来源核对，变化时先查重建/换机或错误目标，不关闭校验或自动删信任。

| 现象 | 检查方向 |
| --- | --- |
| 超时 | 地址/端口、网络路径、防火墙、目标在线状态 |
| publickey 拒绝 | User、IdentityFile、IdentitiesOnly 和授权公钥 |
| 无法解析 | Host 别名、DNS；跳板和目标解析分开 |
| host key 变化 | 目标身份、重建证据、可信指纹 |

成功是身份与预期一致且实际命令返回，不是配置存在。失败后按证据诊断，不盲试。权限沿任务和已有授权，历史验证只在相应私有操作声明。
