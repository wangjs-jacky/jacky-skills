# 平台索引

这里只路由平台与别名，不保存 Key 值或个人条目清单。`account_pool.py` 会直接读取下表的 `platform` 与 `别名` 列完成规范化映射。

| platform | 别名 | 当前用途 | 档案 |
| --- | --- | --- | --- |
| minimax | minmax、MiniMax、mini-max、minimaxi | 密钥保管、只读鉴权与明确预算内的单次模型实测 | [MiniMax](minimax/index.md) |
| bblabu | BBLABU | 密钥保管、模型目录、聊天／音乐验证及图片／视频／3D 接入 | [BBLABU](bblabu/index.md) |
| sub2api | Sub2API、自建网关 | 下游Key的安全保管与自用权限验证 | [Sub2API](sub2api/index.md) |
| tavily | Tavily | 搜索API密钥保管、内存取用与有限真实搜索验证 | [Tavily](tavily/index.md) |
| paws-card-studio | 原话卡片、Paws任务网站 | 任务触发与程序回传凭据，按用途分离 | [Paws任务网站](paws-card-studio/index.md) |
| typesafe | TypeSafe、Jev | 密钥保管、模型列表与明确授权的最小决策请求验证 | [TypeSafe](typesafe/index.md) |
| tripo | Tripo、Tripo3D 官方 | 官方 API 密钥保管与余额鉴权 | [Tripo](tripo/index.md) |
| paws | Paws App | 明确授权的正式环境登录测试恢复码 | [Paws App](paws/index.md) |
| vultr | Vultr | 官方 API v2 密钥保管、只读余额鉴权与明确授权的 VPS 实例管理 | [Vultr](vultr/index.md) |
