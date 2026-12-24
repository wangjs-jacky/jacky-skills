---
platform: github
operation: delete-repository
status: verified
last_verified: 2026-11-24
---

# 删除指定 GitHub 仓库

## 目标

永久删除用户明确指定的 GitHub 仓库，不修改其他仓库。

## 前置条件与授权

- 明确 owner/repo 完整名称，并取得删除该仓库的明确授权。
- 当前账号必须对仓库有 admin 权限。
- 使用 API/CLI 删除时，经典 OAuth token 需含 `delete_repo` scope；仅有 `repo` scope 时，删除请求会返回 403。

## 流程与检查点

1. 先读回仓库身份、fork 与 parent；确认完整名称后再执行不可逆操作。
2. 优先检查 `gh auth status` 的 scope。含 `delete_repo` 时，可用 `gh repo delete <owner>/<repo> --yes`。
3. token 缺少 scope 时，可进入 `https://github.com/<owner>/<repo>/settings` 的 Danger Zone，点击 `Delete this repository`，依次确认两步影响说明，再输入完整 owner/repo。
4. GitHub 可能要求 sudo 验证；可使用密码、Passkey、GitHub Mobile 或验证器。Passkey 可能失败，改选密码并避免记录明文。
5. 删除后读回 API 返回 404，并确认其他目标仓库仍然存在；移除本地已失效的对应 remote。

## 成功标准

- 目标仓库 API 返回 404，页面出现成功删除提示。
- 其他仓库的 owner/repo、默认分支与远端 SHA 未受影响。
- 本地失效 remote 已清理。

## 失败模式与恢复

- `HTTP 403: Must have admin rights... delete_repo` 可能表示 token 缺 scope，不一定是账号没有 admin；先核对 scope。
- 设备授权码可能过期；重新发起并当场完成，不复用旧码。
- Web UI 的 Passkey 失败不等于不能删除；回到 `Use your password` 并完成 sudo。

## 验证证据

2026-11-24：在 `wangjs-jacky` 账号下删除 `wangjs-jacky/hongguo-drama`。Web UI 显示成功删除提示，GitHub API 随后对旧仓库返回 404；独立仓库 `wangjs-jacky/hongguo-player` 仍存在且 `fork:false`，本地 `origin` 未受影响。浏览器最终状态截图已上报。
