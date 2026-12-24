# 可参考的已有实现

| 实现 | 可复用部分 | 使用前必须核对 |
|---|---|---|
| Happy/Paws自建Expo OTA | expo-updates请求；FC multipart清单协议；OSS内容寻址/不可变清单；手机定向版本与generation；频道指针回滚 | 当前源码和部署是否一致、SDK/API兼容、runtime/包名/频道隔离、身份与资产公开范围；不能照搬其runtime数字或服务归属 |
| 阅读工程的本机TTS | local Expo module封装Android TextToSpeech；离线voice过滤、UTF-16暂停、mediaPlayback服务、单次定时器 | 当前SDK与设备引擎；本机语音包可用性；前台服务/音频焦点权限；不能把模拟器声线当用户手机声线 |
| 本书原生阅读工程 | 本地SQLite按章、段落文本锚点、生命周期/错误注入、ADB截图与录屏交付 | 业务数据模型、UI状态与实际设备条件；不要求所有Android应用使用相同读书模型 |

Happy参考入口为其工程中的packages/happy-app/ota-server/code/index.js、scripts/publish-ota.js、scripts/verify-ota.mjs、scripts/rollback-ota.js、sources/hooks/useOtaTarget.ts。具体本机工程和权威发布证据从ignored导航与happy-ops定位，不把私有路径、账号或凭据写入共享文件。

查源码可证明设计与现有代码，不能自动证明当前部署、你的应用兼容或手机已切换。记录采用与不采用的部分、授权和验证范围；必要时保留上游许可与来源。
