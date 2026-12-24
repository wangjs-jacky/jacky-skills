---
platform: sub2api
operation: issue-owner-key
status: verified
last_verified: 2026-11-19
---

# 自用不限额 Key

条件：用户明确指定自己使用、不限制额度；不得沿用到朋友/共享账号。原生服务持久化凭据是该次配置的必要步骤，本机副本优先只进 Keychain。确有客户端原生保存要求时按当前授权处理。

先核实owner、分组和已有同名Key，避免重复创建。专属exclusive分组即使管理员也需正确授权group访问；没有授权先精确补入目标owner，保留其余组和restrict设置。

quota=0、窗口限额0、expires_at=null不一定足以绕过standard余额检查。沿既有simple owner路由模式，备份受控反代配置，只把这把Key加入现有三种鉴权精确allowlist，nginx -t后graceful reload；不改朋友路由或将全服务切为simple。

密钥仅经SSH输出管道被本地父进程接收并导入Keychain，不打印原始stdout或配置。管理API登录会话用后退出。检查公网原生模型调用、模型限制、owner余额与旧客户权限/额度均符合目标。若分享给其他人，应重新创建受限standard Key，不交owner Key。

不限额仅指本层预算，不取消上游额度/费用、资源并发或模型限制。simple模式可能不累计Key额度，使用记录与供应商账单不能互相替代。

本机证据从local/index.md进入Sub2API平台档案和原接入记录；不在共享方法中复制个人实例或依赖某次私有文件名。
