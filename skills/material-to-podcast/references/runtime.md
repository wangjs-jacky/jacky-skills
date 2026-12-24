# 运行与数据约定

生成器使用Node.js 22+标准库、ffmpeg/ffprobe及本机BreezeCast API。PDF单独使用成熟的pypdf处理字体编码，这是Python的特定格式例外；依赖安装在ignored `local/python`，不改全局环境。DOCX使用系统unzip读取正文。链接正文获取由Agent现有网络工具负责。

模型运行经验与服务就绪方法统一由 `model-ops` 管理；本生成器保留节目执行配置和原调用接口。修改模型部署时核对原配置引用，不复制两份服务真相源。

## 本机配置

`local/settings.json` 保存实际设备设置，不分享：

- `output_root`：任务输出绝对目录。
- `volume.root`、`volume.uuid`：外盘真实挂载点与预期UUID，写入前复核；盘未挂载不回退创建同名目录。
- `voice_library_config`：声音素材OPS的唯一库配置文件，生成器读取其library_root。
- `tts.base_url`：无凭据的本机HTTP回环地址，当前适配器为BreezeCast。
- `profiles.solo`与`profiles.duo`：分别1人和2人的列表，每项id、voice_id、version。候选是否认可仍由素材库及任务记录维护，不伪造认可。

按实际加载的Skill路径定位依赖。首次只配置已有授权工具，不自动购买、接入另一服务或克隆真人。

## 数据合同

ingest生成sources.json、去重原文sources/*.txt、完整material-packet.md、brief.json和state.json。JSON用于跨进程与确定性校验，原文及方法用Markdown。

episode.json必需字段：

| 字段 | 约定 |
|---|---|
| version / title | 数字1、完整标题 |
| mode / format | 与brief一致：solo配explain，duo配qa或cohost |
| source_manifest_sha256 | 从brief复制当前资料索引摘要 |
| speed | 可选，0.8–1.5，默认1.2 |
| speakers | 固定声音列表，每项id、voice_id、version |
| outline | 每项id、title、goal、source_ids |
| turns | 每项id、speaker_id、section_id、text、kind、source_ids、pause_after_ms，可选delivery |
| omitted_sources | 确需舍弃时每项id、reason，不能默默漏材料 |

kind为fact或transition。事实台词至少对应一份实际来源；纯开场、连接、结束可为空。text只含真正台词，不带角色名或舞台指示。每段1–400字，按完整意思拆分，不为交替而拆碎。delivery默认留空，使用固定参考的声线；必要表演指导会改变风格/身份平衡，需试听验证。pause_after_ms是0–3000整数。

review-draft.json由Agent实际审稿后写：status为reviewed，issues为问题列表（severity为error或warning及说明），notes记录审稿范围和未独立核实事项。seal-review将记录绑定到当前episode哈希；改稿后重新审稿。结构校验不证明事实和朗读绝对准确。

## 缓存与交付

缓存指纹含台词、参考哈希、引擎ID、模型包、表演与采样参数。失败返回非零并保存failed_turn，重跑由Agent或用户动作触发。来源/稿件变化不能交付旧音频。

stdout为操作产生的JSON事件，无周期请求。status仅单次本地读取。manifest记录实测时长、版本、片段、哈希与自动检查。delivery初始为staged_not_sent；只有实际发送工具成功才保存发送完成证据。失败状态即使留有旧音频也不能交付。

## 流式输出能力边界

当前BreezeCast的 `POST /api/v1/speech/stream` 支持SSE音频事件，audio含sample_rate=24000和pcm16_base64，done返回保存后的clip。本机已对两份固定参考各做一次短句测试并收到多个音频块和done；具体首块延迟只记录在ignored local，不外推并发或冷启动性能。

本Skill的render仍调用完整片段接口并合成成品；另有[个人实时语音服务](service.md)供已授权的个人App调用，提供鉴权、限长队列、MP3分块流及PCM事件。底层源码用单引擎busy锁串行处理，不能把流式支持视作多人并发服务能力。客户端播放缓冲和实际App播放仍须分别实现与验收。公开服务还须核对模型及合成参考输出的授权，不能直接开放含素材管理等操作的原生API。
