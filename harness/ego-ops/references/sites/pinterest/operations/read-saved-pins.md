---
site: pinterest
operation: read-saved-pins
title: 读取当前已登录账号的收藏 Pin 图与图板
risk: low
last_verified: 2026-12-10
---

# 读取当前已登录账号的收藏 Pin 图与图板

## 目标

在复用当前登录态的前提下只读查看用户的收藏图板与全部已保存 Pin 图，提取标题、链接与缩略图用于视觉参考

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

https://www.pinterest.com/ 主页顶部或左侧的个人资料/图板入口（a[aria-label*='个人资料'] / a[aria-label*='Profile'] / a[aria-label='你的图板']），进入 /<username>/_boards/ 与 /<username>/_pins/

## 已验证步骤

1. 打开 https://www.pinterest.com/ 并等待页面加载，通过顶部或左侧导航识别当前登录用户的个人主页路径 /<username>/
2. 导航至 /<username>/_saved/（页面会重定向至 /<username>/_boards/）查看图板结构与未整理的点子
3. 导航至 /<username>/_pins/ 读取全部已保存 Pin 图列表（a[href^='/pin/'] 及其下 img 的 currentSrc、alt 与自然尺寸），按需滚屏补采并截图留证

## 检查点

- 核对页面顶部展示“你收藏的点子”以及“Pin 图 / 图板”标签，避免把首页推荐流误认为个人收藏；不写入个人用户名或具体 Pin ID 到共享知识

## 成功标准

已读回真实个人收藏列表与可渲染缩略图，并通过整页截图确认收藏数量与画面内容，且未执行任何增删改操作

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 2026-12-10 在 macOS Ego 复用已登录会话访问 Pinterest 个人资料并分别检查 /_boards/ 与 /_pins/，完整读回全部已保存 Pin 图并截图核验；具体个人收藏素材归属对应业务任务目录。
