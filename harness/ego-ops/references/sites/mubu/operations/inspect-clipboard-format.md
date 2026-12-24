---
site: mubu
operation: inspect-clipboard-format
title: 只读探测幕布大纲与导图的剪贴板格式
risk: low
last_verified: 2026-12-13
---

# 只读探测幕布大纲与导图的剪贴板格式

## 目标

在已获授权的测试文档中只读复制大纲、思维导图和局部文本，核实幕布写入 text/html 与 text/plain 的结构化协议。

## 前置条件与授权

仅在本次明确授权范围内执行；对象不唯一、影响范围扩大或不可逆时停止并确认。

## 入口

已获授权的测试文档（大纲与思维导图视图）

## 已验证步骤

1. 进入测试文档，确认切换至大纲或思维导图视图后，在页面注入只读 DataTransfer.setData 观测器，不修改文档内容。
2. 分别在大纲视图全选节点复制、选中局部文字复制，以及在思维导图视图全选复制，并粘贴至空白隔离标签页核对实际系统剪贴板。

## 检查点

- 区分大纲（data-type=outline, type=nodes）、导图（data-type=minder, type=define）和局部文本（span, type=text）三种 data-json 结构。

## 成功标准

捕获完整的 text/html（含 .mm-editor-clipboard[data-json]）和 text/plain（4 空格缩进与全角 ｜ 备注行），测试文档零修改。

## 失败模式与恢复

尚未记录经证实且可复现的失败模式；结果不明时回到检查点，不更新验证日期。

## 验证证据

- 实测大纲复制输出 ul.mm-editor-clipboard[data-type=outline][data-json]，内含 JSON 节点树（text、note、taskStatus、finish、heading、children）；导图复制输出 data-type=minder 与 data.nodes；局部文本复制输出 span.mm-editor-clipboard 且 type=text。text/plain 采用 4 空格层级缩进，备注行以全角 ｜ 开头；高亮类为 highlight-yellow/red/grey/olive/blue/pink/cyan，文字色类为 text-color-red/yellow/green/blue/purple。
