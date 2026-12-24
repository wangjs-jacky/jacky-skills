---
scope: general
operation: system-text-to-speech
status: verified
last_verified: 2026-11-15
---

# 系统朗读与原生生命周期

## 进入条件

应用需要阅读文字时，先明确本机TextToSpeech还是云合成，以及是否需中文离线、暂停、后台、锁屏和定时。只有需要朗读的项目才进入本操作，不要求所有Android应用都加TTS。

## 决策与实现

- 使用Android系统安装的TextToSpeech引擎。Android11+声明TTS_SERVICE的queries，区分“无引擎”“无中文离线包”“初始化中”“可用”；缺失时给系统TTS设置入口及重新检测。不能把缺包当网络/API Key故障，也不默认改用云服务。
- 本机引擎也可能提供网络音色。需要离线时检查Voice语言、isNetworkConnectionRequired及未安装feature，选择已安装中文离线语音；仍需断网合成/播放实测。声音由设备引擎/语音包决定，不跨OEM承诺相同音色。
- 简单朗读可先审查现成SDK；若SDK不暴露离线voice属性、Android暂停或需要后台可靠控制，薄原生封装应直接遵循系统能力，不用Web Speech API冒充原生。
- Android无通用pause：停止当前utterance，保存段落与onRangeStart提供的UTF-16偏移，续读时重建剩余文本。未提供range回调则从当前段落恢复；恢复要保护代理对边界，不截坏emoji等字符。
- 段落队列不能把整书塞入一次speak；遵守max input长度。用utterance/session ID隔离取消后的迟到onDone/onError，换章/变速/停止后不误推进。不把异步命令旧快照覆盖较新的native播放事件。
- 后台/锁屏需要mediaPlayback前台服务、MediaSession及通知控制，按目标SDK声明foreground service权限。管理音频焦点、耳机断开与有界唤醒锁；丢焦点/拔耳机暂停，停止/异常/任务移除释放资源，不自动复活。
- 睡眠定时由native单次任务与截止时间处理，不依赖JS后台timer。读完一段/章按事件推进，不轮询播放状态；下一章加载失败应停止并反馈。
- 语速、系统跟随和音色在本机保存；阅读位置/书签与播放游标协调。新增native模块须新APK及新OTA runtime，不把原生能力直接推给旧底座。

## 验证与本次证据

2026-11-15：Expo54/Android API36 ARM64模拟器的已安装Google系统引擎，在断网下实际朗读中文；设备instrumentation用真实引擎生成非静音PCM16/24kHz/mono的8.544秒WAV并导出，不是模拟TTS。应用实际pause在段内offset21，续播保留偏移；media session及mediaPlayback service已读回。原生1分钟定时在后台/锁屏到期停止，服务释放；真实段落/自动下一章、语速和系统入口的具体结果归阅读项目task。

未验证用户真机、所有OEM/蓝牙设备、无语音包的完整安装流程和其他Android版本；Google引擎的成功不推广为全部引擎。参考实现见通用implementations与该项目专用操作，本机路径/版本/音频和日志只归原项目。

## 实际遇到的坑

- 取消TTS后系统引擎仍可能打印合成error；先核对是否已取消的utterance和当前状态，不把被忽略的旧回调记成业务故障。
- Gradle设备测试结束可能自动卸载测试APK并删cache；需要交付的音频应在卸载前导出。本次首次只剩成功日志，重新定向安装/运行测试、导出后才清理，音频实物已取回。
- Expo SDK54的NativeModule类型有constructor/instance差异，wrapper使用声明class继承当前导出的NativeModule；不能仅凭interface扩展constructor推断addListener存在。类型检查与真实autolinking都要验。
- APK换runtime后，expo-updates extra params仍可能保留旧runtime的历史锁定。按runtime初始化锁定参数，保留用户数据库；频道/runtime边界单独验证，不将旧pin直接带到新runtime。

- 增加local native module时复核Git ignore：原工程的android/模式曾同时忽略模块内的android源码，改成仅根目录/android/，单独排除模块build/.gradle/.cxx；不能把本机能构建误当源码已完整入库。

- TTS的实际AudioTrack UID可能属于系统引擎，系统全局media key dispatch未必路由到应用。此次global dispatch没有命中ReaderSpeech；按session tag/package调用MediaController及点击真实System UI媒体卡后，暂停/继续均成功。验收通知控制应核对目标token与可见动作，不能拿全局按键命令未命中冒充应用回调失败；真实耳机按键仍需另测。
