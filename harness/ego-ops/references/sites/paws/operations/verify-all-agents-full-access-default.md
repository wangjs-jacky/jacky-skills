---
site: paws
operation: verify-all-agents-full-access-default
title: 验证所有编程 Agent 新会话与 sub-agent 默认完全访问
risk: medium
last_verified: 2026-12-21
---

# 验证所有编程 Agent 新会话与 sub-agent 默认完全访问

## 目标

从正式 Web 新建 Codex、Claude Code 和 Antigravity 会话，核对输入区与会话元数据显示完全访问权限。每个会话执行一次无副作用的 `printf`，确认没有审批请求并最终完成。再在 Claude Code 会话中委派一个 sub-agent，确认子代理继承完全访问权限并把命令输出回传。

## 前置条件与授权

使用已登录的正式 Web 和在线 Mac Mini 执行机。本次只发送固定的 `printf` 命令，不读写业务文件，不修改既有会话。若 Claude Code 尚未启用，先在编程智能体设置中启用并读回已安装版本和默认权限，再刷新新建页。

## 入口

正式入口为 `https://47.115.228.20:8443`。从新建会话页的模型入口切换编程智能体。新会话输入区显示当前 Agent、模型和权限，发送后在同一会话正文与侧栏读取执行结果。

## 已验证步骤

1. 打开正式 Web 新建会话页，确认页面已恢复并能看到模型入口。
2. 依次选择 Codex、Claude Code 和 Antigravity。每次选择后重新读取当前 Agent、模型和权限，确认没有沿用上一个 Agent 的状态。
3. 对每个 Agent 新建会话，确认输入区和首条用户消息元数据均显示完全访问权限。
4. 分别发送只执行 `printf CODEX_FULL_ACCESS_E2E_OK`、`printf CLAUDE_FULL_ACCESS_E2E_OK` 和 `printf ANTI_FULL_ACCESS_E2E_OK` 的无副作用请求。等待同一会话返回精确输出并变为已完成。
5. 在 Claude Code 会话中发送一次 sub-agent 委派，请子代理只运行 `printf CLAUDE_SUBAGENT_FULL_ACCESS_E2E_OK` 并回传结果。读取子代理活动行、状态、工具命令、输出和父会话回执。
6. 重新读取完成后的会话页面，确认没有请求批准、Allow 或 Deny 控件，且父会话明确回执主会话和 sub-agent 均未触发批准请求。

## 检查点

- Agent 品牌和模型名称在每次切换后保持正确，未回退到其他执行器。
- 新会话输入区和消息元数据都显示完全访问权限。
- 命令执行期间只出现执行中状态，没有审批卡或待处理按钮。
- 每个会话的侧栏状态为已完成，正文包含与固定命令一致的精确输出。
- Claude Code 的活动分组显示一个子代理已完成，子任务命令为 `printf CLAUDE_SUBAGENT_FULL_ACCESS_E2E_OK`，父会话收到同样的输出。

## 成功标准

Codex、Claude Code 和 Antigravity 的新会话都默认显示完全访问权限，固定命令无需审批即可返回预期输出并完成。Claude Code sub-agent 也能在同一权限策略下完成固定命令，父会话读回结果并明确没有触发审批请求。

## 失败模式与恢复

若 Claude Code 未启用，先在编程智能体设置中启用并读回版本与默认权限，再刷新新建页，不把旧页面状态当作证据。若命令停留执行中，先读取当前会话状态一次，失败时停止该条验收并回到部署版本核对，不重复发送相同命令。若出现审批界面，停止权限验收并记录出现位置，不能把普通文字回复当作成功。不要用既有运行会话替代新会话证据。

## 验证证据

2026-12-21 通过正式生产 Web 的界面读回、三类新会话的实际命令输出、侧栏完成状态和 Claude Code sub-agent 活动分组完成状态验证。关键页面已使用与 Ego task space、目标页面和本次 Happy 会话绑定的浏览器证据回执上报。文档不保存认证信息、动态会话标识或完整响应。
