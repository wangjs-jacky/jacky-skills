---
scope: general
operation: build-and-release
status: documented
last_verified: null
---

# 构建、签名与安装包发布

## 从已有项目继承的做法

1. 先核对工程根、真实路径、版本与工具链；命令cwd必须与脚本约定一致。相对路径ENOENT先查cwd，不先归咎于磁盘或Gradle。外盘身份/挂载先验证。
2. Expo先安装SDK兼容依赖；native配置或图标/更新模块改变后重跑prebuild，保留既有签名及原生定制。构建命令用工程wrapper，不混用全局Gradle。
3. 版本名、versionCode、包名、ABI、minSdk、签名和runtime一起记录。可安装测试包不等于商店正式签名；同包升级必须保持签名。
4. 从真实APK解包核对图标、权限、OTA配置、内容归属与签名，再安装和操作。构建成功不能替代原生验收。
5. GitHub仓库/Release交给release-ops；核对源码提交、制品版本、哈希及认证下载。私有仓库附件可能需要登录；仅上传成功或打印本机路径不算用户可取。APK与OTA分别交付，不把OTA当原生资源更新渠道。

## 现有证据

提炼自[阅读工程构建](../../projects/against-the-gods-reader/operations/build-apk.md)及[私有安装包交付](../../projects/against-the-gods-reader/operations/deliver-apk.md)。这是跨项目方法归纳，不把一次Expo/ARM64成功推广为所有Android组合成功；具体Java/SDK版本及下载证据仍归专用记录。
