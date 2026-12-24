---
project: against-the-gods-reader
operation: system-reading-aloud
status: verified
last_verified: 2026-11-15
---

# 本机朗读与二级菜单

通用原理先读[系统朗读](../../../general/operations/system-text-to-speech.md)。当前工程1.2原生底座/runtime reader-2增加本地reader-speech Expo module及原生Slider；原reader-1历史保留，不推不兼容JS。

- 原生直接使用系统TextToSpeech，过滤已安装中文离线voice；语速/跟随系统/音色在独立SharedPreferences保存，原SQLite不迁移。
- App.tsx朗读入口进入SpeechPanel二级菜单；播放/暂停/停止、段/章、音色、语速和1—120分钟定时。native事件驱动进度/高亮与跨章，不轮询。
- 原生保存UTF-16offset续读，utterance代际隔离；MediaSession＋mediaPlayback service承接后台/锁屏，焦点/耳机中断暂停并释放资源。

API36 ARM64模拟器Google系统引擎已断网合成真实中文WAV、实际播放/暂停(offset21)及续读、语速改变、后台/锁屏原生1分钟定时停止和服务退出。短章832播放结束后自动进入源顺序下一章833，SQLite位置真实变更，旧书签/阅读设置保持。已打开系统TTS设置和本机音色选择。精确APK、版本、源码、日志与媒体归本机导航中的朗读任务；最终Release回执以该task为准。

Gradle设备测试自动卸载导致首次音频cache丢失；通过定向安装测试APK/运行/导出再清理拿到真实WAV。新native runtime需清除旧runtime OTA pin，而非复制旧锁定。模拟器验证不涵盖用户真机、所有OEM、蓝牙实物或缺包完整下载流程。
