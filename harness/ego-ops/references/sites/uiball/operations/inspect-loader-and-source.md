---
site: uiball
operation: inspect-loader-and-source
title: 查看加载器与单项源码
risk: low
last_verified: 2026-11-29
---

# 查看加载器与单项源码

## 目标

为加载动效选型查看官方画廊、参数与最小源码入口

## 前置条件与授权

用户要求查看公开加载动效来源并整理特点。只浏览官网、打开示例与源码面板，不安装包、不订阅消息或修改目标业务产品。Ring 是核对入口的样本，不代表用户已经选定该效果。

## 入口

https://uiball.com/ldrs/

## 已验证步骤

1. 打开官方页面，核对 LDRS 介绍及官方仓库入口。可点击 aria-label 为 scroll down 的按钮向下浏览；以 The Loaders 标题及具名加载器按钮出现作为下一步条件，滚动点击返回不代表动画已结束。
2. 从 aria-label 为 Ring 的按钮打开示例，等待 Source 与详情参数出现。观察效果名、1 of 44 计数及 Color、Size、Speed、Stroke；显示 N/A 的参数不记成该效果支持。
3. 点击 Source，核对 Web、React、CDN、HTML & CSS 四个选择。选择 HTML & CSS 后读取可见的 SVG 片段及 CSS keyframes，不把默认 Web 注册代码当作零依赖实现。
4. 核对仍是同一官方网址与目标页，采集并上报符合当前会话协议的最终源码面板截图。其他效果在真正选用时再逐项查看。

## 检查点

- Ring 详情显示 1 of 44，源码选择包含 Web、React、CDN 与 HTML & CSS。
- HTML & CSS 面板显示 SVG 与 CSS keyframes，页面网址保持官方入口。

## 成功标准

可观看所选加载器、核对支持的参数，并读取单项 HTML/CSS/SVG 源码。

## 失败模式与恢复

没有已确认的站点缺陷。若页面导航超时但已经提交到目标网址，先检查该页是否已有目标 DOM；本轮首次 load 等待超时，继续检查同页后正常看到介绍、画廊与详情，不需要重建任务空间或反复导航。详情和滚动有过渡过程，等待 Source、源码选项或实际源码出现再观察，不把紧跟点击的旧快照当作结果。

## 验证证据

- 2026-11-29 在 macOS Ego Lite 实际打开 Ring 与 HTML & CSS 面板，最终截图经当前会话证据校验后上报；未安装组件或进行产品集成。
- 已见源码包含 SVG circle 与 CSS keyframes，官网计数为 44。该证据只覆盖画廊入口和 Ring 样本，不覆盖其余加载器、目标产品或原生平台。
