---
site: ascii-magic
operation: review-readme-builder
title: 核对 README 生成器的预览与代码联动
risk: low
last_verified: 2026-11-11
---

# 核对 README 生成器的预览与代码联动

## 目标

用示例信息核对 GitHub README 模拟预览、主题及嵌入代码的联动，不改真实仓库。

## 前置条件与授权

用户授权查看公开参考页；无需登录即可完成本次观察。使用中性示例信息，不填写真实凭据，不向仓库写入，不把网页预览视为 GitHub 最终验收。

## 入口

`https://www.ascii-magic.com/ascii/use/github-readme`。标题为 Animated ASCII art for a GitHub README，页面有模拟仓库预览和项目资料控件。

## 已验证步骤

1. 核对 URL 与标题，观察预览、素材、展示参数及代码标签。
2. 填写 Project name、One line about it、GitHub repo；当前稳定输入 ID 分别为 `ub-title`、`ub-tagline`、`ub-repo`，每次使用先复核。
3. 点击 GitHub light，读回选中状态，并检查模拟仓库中的项目名、简介和安装示例。
4. 切换 Dark + light 代码标签，核对其选中状态；对应代码应包含深浅主题资源及 `prefers-color-scheme`，且项目名、徽章路径反映填写信息。

## 检查点

输入应同步到模拟 GitHub 预览及对应代码；主题按钮的 `aria-pressed` 和代码标签的 `aria-selected` 需要与选择一致。页面可包含多个代码块，不能取第一个 pre 就当成当前标签输出；应按当前标签关联的内容核对。

## 成功标准

已在页面读回示例项目资料、浅色预览与选中的双主题代码，最终状态经会话绑定截图验证。仅完成预览与代码联动观察；未下载、未安装，也未在真实 GitHub README 验证。

## 失败模式与恢复

尚无经证实的业务失败与恢复方式。运行时视口应同轮读回，不用前一轮的临时设置推定截图尺寸。

## 验证证据

2026-11-11：Ego 实际填写中性示例、切换预览主题与代码标签；语义快照、选中状态和代码内容已读回，最终页面截图已按会话绑定上报 Happy Skills。页面内 Star、Fork 等数字是演示占位，不是采用效果证据。具体研究判断归本轮 Goal First 目标，不复制到通用操作。
