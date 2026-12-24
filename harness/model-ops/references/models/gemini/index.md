---
id: model.gemini
title: Gemini 音频理解
summary: 使用明确支持音频输入的入口提炼声音特征，并核对推断边界。
---

# Gemini 音频理解

用于从真实音频输入提炼节奏、音色、编配与情绪，输出带依据和不确定项的文字报告。它与本库供应商命名的 Gemini Omni 视频生成路由分别登记，不凭名称推定能力互通。

2026-11-26 已验证官方网页对话中的 MP3 附件、带原文件引用的分析回复，以及一次结构化复核回复的读取与保存。网页显示的模式标签是调用条件，不能推断实际后端型号或版本。此结果不代表API权限已通，也不证明音乐听辨的每条结论正确。

- [analyze-music：分析参考音乐并形成创作约束](operations/analyze-music.md)。
- 浏览器控制从已安装的 Ego OPS 进入 `gemini/review-audio-analysis`，再由 ego-browser 执行；本家族只维护模型输入、分析要求和验证边界。
- 当前模式、原文件、账号权限与原任务证据从 `local/index.md` 进入 `local/models/gemini.md`；本库不保存完整音频、账号身份或对话全文。

官方音频理解说明：[Audio understanding](https://ai.google.dev/gemini-api/docs/audio)，包含音频内容、音乐情绪及带时间点的片段分析能力。官方能力、选定入口可用性、实际输入和报告质量须分别核实。
