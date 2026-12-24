---
project: against-the-gods-reader
operation: configure-ota
status: verified
last_verified: 2026-11-15
---

# 当前阅读App的OTA

共性设计先读[通用OTA](../../../general/operations/self-hosted-ota.md)，不复制Happy的runtime或频道。该项目从1.0关闭更新的底座升级到1.1，采用reader-1原生兼容边界，expo-updates29、独立FC与OSS前缀；具体端点只归工程配置和原task。

- app.json为URL/runtime/频道及图标配置源；native plugin把原书放native assets，从Metro图中移除原书数据库。保留已有reader.db。
- 首页版本入口显示真实运行JS标签、Update ID、锁定/跟随状态、历史版本和失败反馈；每次启动单次检查，用户选择后保存记录、下载并重载。离线错误不阻断阅读。
- scripts/ota.mjs管理不可变发布、频道promote/rollback与坏版本撤回；每个资源上传/复用后匿名取字节验SHA，发布前拒绝DB/TXT等资产。服务端结合频道与设备generation构造虚拟清单。

Android API36 ARM64模拟器已完成A/B/A、本机锁定B而频道A、后台切回A、重启保持Update ID、旧阅读状态逐字段一致；断网首次种子复制和阅读成功。新开发误把SQLite裸路径直接传FileSystem，源码复核发现后补file://、重新导出/构建并撤回两份未验收样本；没有把旧样本标成功。

实际日志、每轮版本/ID、截图、录屏、原书资产审计与APKRelease均从本机导航中的GFT-iew0uopm接续。用户真机、iOS和其他ABI未验证。
