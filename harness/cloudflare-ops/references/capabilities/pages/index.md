---
capability: pages
updated: 2026-12-17
docs_checked: 2026-12-17
---

# Cloudflare Pages

## 能力与边界

2026-12-17 核对官方预览部署文档。预览环境有独立网址，默认公开。Pages 托管的内容不依赖上传机器的本地 HTTP 服务。发布器的到期时间与删除责任需单独核实。

## 限制与额度

本次未核对平台套餐、时长或请求配额。应用给出的有效期只属于该应用的托管约定。

## 操作目录

| operation | status | last_verified | reference |
| --- | --- | --- | --- |
| publish-managed-preview | verified | 2026-12-17 | [通过宿主发布静态预览并验证公开内容](operations/publish-managed-preview.md) |

## 已知坑

部署列表在本次实测拒绝每页 100 条，返回 8000024。每页 10 条成功，不能据此推断所有接口的最大值。

## 资料来源

- [预览部署与公开访问边界](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
- [Wrangler 认证命令](https://developers.cloudflare.com/workers/wrangler/commands/general/)
