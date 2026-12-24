---
site: karakeep
operation: collect-tag-and-find
title: 收藏来源并按中文标签检索
risk: medium
last_verified: 2026-11-29
---

## 目标

从Karakeep网页收藏公开来源，添加中文标签，检索并打开收藏预览。

## 前置条件与授权

用户授权自己的收藏库写入；确认当前实例、账号和来源URL。下载展示图仅用于私人收藏，不称为原始上传文件。

## 入口

收藏首页的New bookmark输入区、卡片More options菜单及全局搜索框。

## 已验证步骤

1. New bookmark粘贴来源URL；非空后按钮为Save (⌘ + Enter)，提交后等卡片出现。
2. More options → Edit tags，输入新标签并Enter创建；本轮中文标签三项保存成功。用对话框关闭按钮退出，并确认主卡片可操作。
3. Edit details可设置便于检索的标题和Note，保留来源URL。
4. 全局搜索输入中文关键词并Enter，等目标卡片出现；打开其标题进入Preview，读回Tags、Note与View original链接。
5. Replace banner可向现存图片文件输入框setInputFiles上传已核对的展示图；读回本地资产URL及图片解码尺寸。

## 检查点

保存链接、自动抓取、缓存图片、可读正文与完整页面归档分别判断。保存详情会异步刷新卡片；关闭浮层、按钮变化和检索结果都要等待对应状态。

## 成功标准

收藏在目标设备真实检索可见，来源、中文标签和备注保留，预览可打开；本轮本地展示图可解码。

## 失败模式与恢复

自动抓取超时不否定已保存的链接与标签。按当前服务日志调整超时后用Recrawl显式重试并检查结果；Pinterest即使crawlStatus成功，readerViewStatus仍可能not_readable。不能据此称完整网页或原图归档。

## 验证证据

2026-11-29，在MacBook Air完成公开Pinterest Pin收藏、卡通/海报/动物标签、中文搜索和Preview打开；735×1319展示图经Air上传并在Mini找到相同SHA-256文件，来源链接及三标签经备份数据库读回。自建服务停止/启动后Air再次打开同一收藏通过。
