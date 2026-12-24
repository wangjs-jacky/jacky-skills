---
project: happy-paws
operation: mcp-sandbox-bundle-sync
status: partial
last_verified: null
---

# MCP 沙箱生成产物与锁定依赖

## 现象与原因

2026-11-15 的工作区全量测试发现 MCP App host shell 的生成产物与当前依赖不一致。对比生成时和当前锁文件，Zod 从 4.4.3 升到 4.6.7，而原生与 Server 两份已提交 bundle 没有重新生成；通过现有生成脚本重建后，一致性检查通过。生成物同时作用于原生适配和 Server 沙箱，不能只更新一侧。

## 本轮验证及限制

原生适配、Web适配、host shell 与 Server 路由共 84 项自动测试通过，Paws App 类型检查和 Web 导出通过；这是代码和自动测试证据，没有 Android 真机或模拟器运行证据。含锁文件的变更按当前工程规则判定 native-sensitive，自动 OTA 预览跳过；正式生产工作流结果与具体提交保存在所属目标的发布记录。未构建或发布 APK。

## 下次检查

依赖变更后运行生成脚本的 `--check`，如需重新生成同时比对两份产物并运行原生适配、Web 和 Server 路由测试；按实际 diff 评估 OTA、原生运行、渠道与回滚，不以类型检查替代设备验收。实际 Android 设备、生产部署与记录入口以项目权威任务为准。
