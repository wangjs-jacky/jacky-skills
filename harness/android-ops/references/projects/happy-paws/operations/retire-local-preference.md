# 移除本地桌面布局偏好

2026-12-24 · partial · last_verified 为 null

Paws 的 LocalSettingsSchemaPartial 使用 passthrough。只移除类型和默认值仍会保留历史字段。删除禅模式时，在解析成功后仅删除 zenMode，保留其他未知字段和左右栏独立状态。同步核对顶栏宽度、Esc、输入区及面板显示条件。

remove-zen 分支的 localSettings.test.ts 覆盖旧值开启与独立偏好恢复。首次类型检查发现误删返回回调声明，已恢复。类型检查、342 项相关回归及 105 项 Android 门禁通过。仅共享 JS/UI 变更，无原生、图标、权限和 runtime 调整，无需新 APK。后续 PR1198 已合并，正式 Web 顶栏与 Android 生产 OTA 清单、最新指针、主包 HEAD 已核验。实体手机未验。
