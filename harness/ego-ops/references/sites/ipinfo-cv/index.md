---
site: ipinfo-cv
domains:
  - ipinfo.cv
aliases:
  - IPinfo.CV
updated: 2026-11-06
---

# ipinfo-cv

## 平台特征

网络检测工具站。Claude 检测页分别展示出口画像、CV 安全分、时区和语言、DNS、WebRTC 与可用性探测。完整 IP 画像可能要求人机验证；初始分数和总体结论会随异步数据改变。

## 操作目录

| 操作 | 标题 | 风险 | 最近验证 | 参考文档 |
|---|---|---|---|---|
| [diagnose-claude-environment](operations/diagnose-claude-environment.md) | 检测环境并验证 WebRTC 防泄漏 | medium | 2026-11-06 | [操作](operations/diagnose-claude-environment.md) |

## 站点级陷阱

页面显示“暂未加载”时的零分不能作为真实评分；完成人机验证并加载画像后才可读取有效分数。刷新可能再次要求验证，不能把未加载的总体结论当作完整验收。
