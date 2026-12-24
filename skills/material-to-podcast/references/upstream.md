# 来源与底座取舍

本Skill借鉴开源项目的职责划分，不声称掌握Google NotebookLM内部提示词。编排和渲染代码为当前实现，保留当前Agent写稿及固定声音素材支持。

- [Open Notebook](https://github.com/lfnovo/open-notebook)：MIT。参考[大纲](https://github.com/lfnovo/open-notebook/blob/main/prompts/podcast/outline.jinja)、[分段稿](https://github.com/lfnovo/open-notebook/blob/main/prompts/podcast/transcript.jinja)、前文衔接和节目/声音档案分离。
- [podcast-creator](https://github.com/lfnovo/podcast-creator)：MIT，Open Notebook调用的Python库，含单/多人配置与大纲→台词→配音→合并。当前会话负责写稿，现有BreezeCast使用另一HTTP协议，因此默认执行不额外依赖库内部的LLM API与Esperanto适配层。安装和协议探测结果在本机经验记录，源码可读或安装成功均不等于完整生成链已验证。
- [Podcastfy](https://github.com/souzatharsis/podcastfy)：Apache-2.0。参考总结者/澄清者、节目结构和TTS后端分离。部分提示词从LangChain Hub拉取，不把配置文件视为提示词全集，不照搬所有题材的热情和幽默默认。

程序许可不自动覆盖语音模型、参考素材和输出。Breeze TTS 2自托管模型及输出使用研究/非商业许可，商业化需按[官方许可](https://huggingface.co/BreezeBlue/Breeze-TTS-2/blob/main/LICENSE)另行处理；Skill不自动购买授权。
