---
project: happy-paws
operation: lazy-tool-originals
status: partial
last_verified: null
---

# 工具原文按需读取与共享历史重放

## 目标与边界

复用现有会话 Blob 加密通道保存大工具 JSON，详情按需还原；共享历史窗口复用已规范化行。仅共享 JS/协议，无原生依赖、包名、频道或 runtime 调整。本次没有新 APK；既有CI已发布preview/production OTA并核对不可变清单、当前生产指针与主包哈希，用户手机加载仍未验。

## 已复现问题与修正

Web 平台文件须单独接入读取 Hook；原生 Codex 详情原有摘要组件不会展示完整输出，Blob 字段应进入完整通用展示。完整 JSON 的 null/false/0/空字符串和取消结果不能按 truthiness 丢掉。主调用及侧链待批准输入必须取执行宿主的权威 arguments，不使用轻量预览构造 allow-for-session。旧历史未知可选引用保留 inline 预览，不拒绝整条消息。

## 验证与待验

2026-12-04：实际 secretbox 格式为24字节nonce＋16字节认证标签，JSON UTF-8字节数及SHA-256与CLI一致；原生详情实际Hook组件回归、乱序结果、权限参数、账号/会话失效、取消与显式重试均有JS回归。共享窗口遵守原生现有条数契约；Web内部虚拟视口有平台文件，原生仍沿原映射路径。

这些是源码、组件及加密回归证据，不是Android原生运行或用户设备验收。先交付App reader，再按授权激活新CLI；发行继续交给Release/Happy OPS。原任务权威报告从Ego OPS的会话滚动诊断本机记录导航，不复制私有回执。

2026-12-04发行补验：preview与production均由既定CI发布，source与已检查源码对应；不可变主包字节数、SHA-256/MD5、metadata和生产latest一致。没有原生依赖或runtime改变，无需重建APK。具体回执归原任务；此operation仍为partial，不把制品通过写成实体Android运行成功。配套Mac执行端已单独按授权激活，并由真实新worker与正式Web完整原文验收；实体Android reader仍未验。
