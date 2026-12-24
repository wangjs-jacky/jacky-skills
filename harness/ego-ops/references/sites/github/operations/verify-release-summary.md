---
site: github
operation: verify-release-summary
title: 核验发布流程的最终摘要与源码版本
risk: low
last_verified: 2026-12-10
---

# 核验发布流程的最终摘要与源码版本

## 目标

只读核对已完成部署的摘要commit、origin与实际执行步骤，不重跑工作流或触发发布。

## 前置条件与授权

已知本次目标源码提交与其精确run URL；CI／API已读回实际发布job及关键步骤成功。拥有发布授权不等于可以操作其他run或绕过兼容检查。

## 入口

GitHub Actions中明确的run URL与Summary页面；只在本任务记录的数字任务空间、精确target和预期URL中操作。

## 已验证步骤

1. 打开明确run后核对标题、Status和源码提交，不从“最新run”猜测目标。
2. 在部署job的摘要中查找发布结果表，读取Commit与Origin并对照本次授权目标；摘要不存在时不能用整体Success替代。
3. 将摘要与CLI读回的实际上传、校验、激活、live verify步骤结果相互对应；skipped发布与成功发布分别报告。
4. 按当前项目和用户的截图约定留证。截图已询问而未获答复时不采集，以实际摘要字段和原任务记录留证；要求截图时再按会话绑定采证上报。维护经验后独立结束任务空间。

## 检查点

每轮核对空间归属、精确target及显式预期URL；读取实际摘要字段，不点击Re-run all jobs等写操作。发布摘要不能替代线上HTML／资源或真实设备验证。

## 成功标准

目标run和部署job实际执行成功，摘要Commit／Origin与预期一致；截图按已确认范围执行，已覆盖和未覆盖的线上／设备检查明确分开。

## 失败模式与恢复

整体为 Success 的 run 也可能只写出“已被较新主线取代，未激活”。先读取摘要中的 skipped commit 与承载提交，核对后者确实包含目标修复，再查看承载 run 的实际激活、live verify 和摘要；不能用旧 run 绿色状态宣称上线，也不因此手工重复部署。

本次没有验证可复用的站点失败与恢复路径。空间失效、用户接管、对象不唯一或URL改变时停止，不换空间猜测目标。

## 验证证据

2026-12-02：实际旧 run Summary 明确跳过激活，承载主线包含目标修复；在承载 run 真实摘要读回主次入口的 Commit、Origin、资源与许可验证结果，CLI关键步骤也实际成功。生产 OTA 摘要的 Update ID、频道、runtime 与固定清单来源一致。按项目截图规则未采集未获确认的图片；页面业务和用户原设备另验，具体身份与数值归原任务。

2026-10-17：实际Actions Summary显示部署成功，发布结果表的完整commit与目标origin读回一致，并与CLI关键步骤结果交叉核对；会话绑定截图上报成功。仅覆盖发布摘要，只读未重跑任务，也不据此声称手机已更新。

2026-10-19：同一授权合并的正式Web与production OTA流水线均成功，CLI读回关键发布步骤实际执行。真实Actions页面分别读回Web的完整Commit/Origin与OTA的Update ID/channel/runtime/源码；两帧均经空间和会话绑定验证并报告。额外HTTP核对正式首页/设置revision、入口1CSS/3JS最终响应及实际批注标识；OTA的latest与不可变manifest、源码和主包SHA-256对应。此处只共享只读核验方法，具体运行/地址/版本归目标档案；未据此声明生产聊天E2E或手机实际加载。

2026-11-11：同一授权合并的正式Web与production OTA已在精确run页面只读核对；实际成功摘要的Commit/Origin及Update ID/channel/runtime与目标一致，分别绑定捕获并上报。CLI读回上传、预验、原子激活与live verify均成功；HTTP与制品另行验证，未扩大为手机加载或生产聊天验收。

2026-11-14 专用运行origin发布补验：精确main的真实Actions Summary显示Success，发布表Commit、正式Web Origin及额外Bots runtime与授权目标一致，明确computers disabled；CLI的接入、原子切换、live verify和摘要步骤均完成。最终绑定截图上报成功。正式页面真实模型回复、返回/刷新和HTTP资源另行验收；OTA发布兼容跳过，未推定手机已更新。精确URL与源码标识归目标报告。

2026-11-15：正式成功Summary的commit/origin与公开版本一致，独立伴随组件的自动部署结果单独记录，不将Web成功扩成全部工作流成功。


2026-11-16：精确main发布的Actions Summary显示Success，发布表的完整Commit与Origin和本次目标一致；CLI实际上传、不可变校验、原子激活、live verify及摘要步骤成功，正式HTML/入口资源另已核验。摘要页面经会话/run绑定截图上报。真实聊天链接打开正文及OTA制品单独验收，不把本摘要验证扩成手机已更新；精确身份和回执归原任务私有记录。


- 2026-11-17 精确merged-main正式Web Summary复验：Status为Success，实际Commit与Origin对应本次目标，CLI上传、预校验、激活、live verify与summary均成功。最终摘要已通过会话/run绑定采证上报；正式页面和OTA制品另验，不扩大为手机加载成功。


2026-11-19移动文件修复：只读核对精确PR preview成功job及正式production成功Summary，目标提交、Update ID、production/runtime和实际发布job成功一致；两帧均通过绑定助手采证并报告。公开manifest/meta/主包哈希另行核对，不将上传成功说成用户手机已加载。Web发布在其他流程单独跟进；具体参数与边界归Release OPS本机原任务。

2026-12-04：精确 merged-main 的正式 Web 实际上传、预验、原子激活、live verify 与主次摘要均成功；真实 Summary 读回各自 Commit/Origin 与预期一致，绑定关键帧已上报。生产 OTA 的实际 publish、固定清单/meta/源码与主包哈希另已验证；浏览器业务复验及用户手机加载仍分别记录。导航未 commit 超时时保留旧文档，在同空间核对原目标后延长单次超时成功，不切换 provider 或新建空间。
