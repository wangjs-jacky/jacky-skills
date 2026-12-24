# 个人实时语音服务

当前服务是仅本人使用的语音API，和资料转整集播客的批量流程分别运行。声音来自唯一素材库的固定版本，运行配置保存经过核验的快照。后台只读取内置盘运行配置及BreezeCast内部参考副本；外盘主库仍是素材真相源，更新音色时先核验主库，再刷新运行快照。

## 部署与配置

入口脚本为 `scripts/service.mjs`，默认配置 `local/service/config.json`。私有运行目录权限700，密钥文件600，不进入共享代码、日志或经验文件。配置包含loopback监听地址、上游本机地址、编码器路径、限额、声音快照和允许的网页Origin。本服务仅绑定127.0.0.1；远端入口由设备实际授权的私网HTTPS反向代理提供。具体URL、启动项和客户端密钥只在本机私有配置中。

凭用户已明确说明的个人爱好、自用场景实施，不将其当作商业许可或公开产品授权。许可对私人API的解释边界见本机已有记录；扩展使用对象和商业用途时重新核对。

macOS使用独立LaunchAgent登录加载，失败退出后由launchd事件触发恢复，没有StartInterval、定时健康查询、自动业务重试或扫描。服务启动可一次性打开已配置的BreezeCast；健康检查只在调用方请求时执行。Mac和语音引擎需要在线，整机重启、注销和休眠的可用性分别取证，不把当前启动成功升级为所有重启场景通过。

## 接口

除允许Origin的CORS预检外，接口都要求 `Authorization: Bearer <key>`。不从URL查询参数读取密钥。

| 方法与路径 | 作用 |
|---|---|
| GET /health | 单次检查当前服务与引擎 |
| GET /v1/voices | 返回female、male两种公开别名，不返回素材路径或管理功能 |
| POST /v1/audio/speech | MP3或裸PCM响应，默认HTTP分块流；stream=false等待完整字节后返回 |
| POST /v1/speech/stream | SSE音频事件，便于App自行安排播放缓冲 |

请求JSON字段：

- `input`（也接受text）：非空文字，默认最多1000个Unicode字符。
- `voice`：female或male。
- `speed`：默认1.2，支持0.8–1.5；编码器使用atempo保持音高。
- `response_format`：mp3（默认）或pcm；SSE接口固定为PCM。
- `stream`：布尔值，默认true；SSE固定为true。

接口复用常用TTS路径与部分字段，不声称实现完整的OpenAI API。PCM为24kHz、单声道、little-endian有符号16位，无WAV头。SSE事件的audio.delta携带audio（base64 PCM）、sample_rate、channels和format；成功结束必须有done，失败为error。HTTP音频流中途失败会断开连接，不能把半段字节当完整成功。

默认一个请求生成、最多两个等待；超出返回429，调用方可手动重试。用户关闭连接或AbortController取消时，服务停止下游编码并取消上游连接。未单独证明底层GPU计算立即停止，取消后的后续请求恢复要实际验收。

## App调用

私有client.json保存实际base_url和api_key。原生App需要能够访问相应私网；网页调用另需将精确Origin加入配置。不要将长期密钥放进URL或公开代码。服务日志只记录请求ID、音色、文字长度和耗时，不记录密钥与正文；底层BreezeCast仍按自身行为保存生成片段。

通用请求示例（变量由调用方私有配置提供）：

```bash
curl "$TTS_BASE_URL/v1/audio/speech" \
  -H "Authorization: Bearer $PERSONAL_TTS_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"input":"你好，欢迎收听。","voice":"female","speed":1.2,"stream":true}' \
  -o speech.mp3
```

`scripts/tts-client.mjs`可在现代浏览器或Node中导入。createTTSClient接收baseUrl、apiKey；speech返回Response，调用方可以读取body实现MP3流处理；pcm为异步迭代器，返回可用于音频引擎的PCM块，要求最终收到done。传入AbortSignal即可取消。音频播放、初始缓冲和设备音量由App负责，接口收包成功不等同于App播放链路已验收。

```javascript
import { createTTSClient } from './tts-client.mjs';
const tts = createTTSClient({ baseUrl: privateConfig.base_url, apiKey: privateConfig.api_key });
const controller = new AbortController();
for await (const chunk of tts.pcm({ input: '欢迎收听今天的节目。', voice: 'female', speed: 1.2, signal: controller.signal })) {
  // 交给App的24kHz单声道PCM播放器，按实际缓冲能力排队播放。
  enqueuePCM(chunk.pcm, chunk.sample_rate);
}
// 停止按钮触发controller.abort()；不要用定时请求检查生成进度。
```

这里的enqueuePCM由App实现；SDK不附带播放器。原生平台如未提供流式fetch，使用对应的原生HTTP流与音频API接收相同协议。

## 维护和回退

具体LaunchAgent标签、端口与入口记录在本机deployment.json，不能猜测或重置其他服务。回退只卸载本服务启动项、关闭本次建立的精确代理端口，保留素材和运行配置。重新启动后用真实语音请求验证后台读参考、编码与音频流；health或listening日志单独不能替代。

当前实现以SSE接收上游PCM并转码，认证API不转发上游任意路径。每次请求核对引擎参考文本和SHA-256，参考变化则拒绝生成，避免错误音色静默上线。

## 语气事件与教学时间线

2026-11-24 核对当前 BreezeTTS 2 文档、上游转发代码和个人 API，并完成既有固定声音版本的真实试读：

- 中文行内事件使用 `[笑]`、`[叹气]`、`[咳嗽]`、`[清嗓子]`；英文对应 `(laugh)`、`(sigh)`、`(cough)`、`(clears throat)`。个人 API 对 input 仅做首尾 trim，原文透传；中文 `[笑]` 无须先走剧本解析器。带标记的真实请求已生成可解码音频，具体表演听感仍需试听，不以解码成功代替笑声效果验证。
- `wait`、`(laughter)` 和 SSML `<break>` 不属于本轮已确认的事件语法，不能承诺自动生效。
- BreezeCast 剧本解析器识别独占一行的 `<pause 800ms>` 或 `<pause 1.5s>`，将其变为句后静音；个人流式 API 没有调用该解析器，也没有 pause_ms 字段。精确停顿应在已返回、已调速的音频之间插入；本轮实际插入24000Hz的19200个静音样本，等于800ms。
- 当前个人 API 固定 instruct 为空、guidance_scale 为1，不透传调用方任意 delivery/instruct。不要把播客批量生成器可用的表演字段等同于个人 API 能力。
- 教学录播宜先写分步骤的口播草稿和动作目标，再记录实际操作与验证事件，按真实结果生成分段配音，最后按音频时长安排镜头和停顿。等待页面就绪属于操作编排，不能由语音标签替代。流式返回音频不等同于自动写稿或自动同步画面。

本机来源、调用与交付证据保存在声音素材 OPS 的本机使用记录及原教学任务，不在共享文档复制用户稿件、声音身份或私有入口。
