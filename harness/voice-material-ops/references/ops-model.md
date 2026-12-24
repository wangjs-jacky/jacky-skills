# 分类与操作范围

## 当前方案与确认状态

状态：已确认（2026-11-13）。

依据：最初确认“声音库＋作品角色档案”。2026-11-13 用户进一步明确采用“通用和专用，专用就是针对《我真是大明星》设计的”，并要求实际调整。据此将声音卡按用途分成通用、作品专用；作品角色档案继续维护人物与声音版本的引用。后续同范围素材统一经本 Skill 管理。

2026-11-24 范围补充已确认：音频旁白包含教程、软件实操讲解；用户后续提供本人录音时，参考素材与声音版本共用本 OPS。此决定不改分类主键，也不授权任意第三方声音克隆。当前未收到本人参考，不代表已完成导入、克隆或可用性验证。

服务范围为有声书、AI 播客及实操讲解等音频旁白的人物音色、参考语音和作品角色绑定。主键 `library` 有两个有限对象：

- `voices`（声音库）：通用及作品专用声音卡，来源可为合成参考或用户明确授权的本人录音；每张卡拥有稳定 voice_id 和不可覆盖的版本，卡上用 scope 标明用途和所属作品。
- `casts`（作品角色档案）：以 work_id＋character_id 标识具体人物，绑定 voice_id＋version，并记录别名、原文依据和表演要求。

路由为 `references/libraries/`。这两个对象共用同一个资产库，不是两份音频副本。合成或本人录音是来源属性，不新增 library 或 scope。软件、机器、音频格式和章节是条件或实例；名称相同不意味着同一人物。人物更名保留身份并补别名；同一音频哈希可去重复用，但语义上不同角色不合并身份。

## 面向素材的分类树

```text
声音库 voices
├── 通用 general
│   └── 独立声音卡 → v1、v2… → 参考音频、文本、设计与来源
└── 专用 dedicated
    └── 所属作品 work_id
        └── 专用声音卡（可按人物命名） → v1、v2…

作品角色档案 casts
└── 作品 work_id
    └── 人物 character_id → 声音卡 voice_id + version
```

通用卡服务跨作品选角；专用卡围绕指定作品的人物、旁白或系统设计。年龄、性别、声线和口音保留为检索标签，不强制建目录。分类只更新目录元数据，原音频路径、身份和绑定不变。

新人物可以选已有卡，也可以生成新专用卡，不要求先凑成通用音色。重做已有角色声线时给原卡追加版本，明确改绑后才用于后续制作。专用转通用需明确指令或已确认的同范围规则；其他作品明确借用专用卡时可直接绑定，不自动复制或改变卡的归属。旧卡缺少scope时列为待分类，不从名字或被引用的作品倒推归属。

## 常用 operations

| library | operation | 用户目标 |
|---|---|---|
| voices | [register](libraries/voices/operations/register.md) | 保存可恢复合成参考和来源，导入已有合成音色 |
| voices | [register-authorized-reference](libraries/voices/operations/register-authorized-reference.md) | 复用已有本人声音版本，或将录音、逐字稿和授权证据一起入库 |
| voices | [classify](libraries/voices/operations/classify.md) | 维护通用/作品专用分类，保留声音身份与版本 |
| voices | [select](libraries/voices/operations/select.md) | 检索已有素材、匹配人物，必要时生成试读候选 |
| casts | [bind-reuse](libraries/casts/operations/bind-reuse.md) | 固定人物与声音版本，跨章节复用 |
| voices | [version](libraries/voices/operations/version.md) | 调整声音并保留旧版及原作品绑定 |
| voices | [backup-restore](libraries/voices/operations/backup-restore.md) | 完整备份与恢复参考、文本和绑定 |

实际可信度和验证日期只维护在各 operation，不在这里复制状态表。未确认的扩大范围留在本模型，不建立假成功操作。

## 扩展与唯一归属

按已确认分类自动增加同类素材、别名及真实经验；改变分类轴、拆并归属或扩展到图片/视频/音乐等媒体前重新确认。实操视频的配音可复用音频旁白素材，视频、字幕与成片验收继续归原任务。本人参考的流程补齐不扩大到未获授权的第三方声音；资产入库、声音生成、用户认可和公开发布是不同范围。

共享规则与工具无关的操作方法在 references；机器路径和执行证据在 ignored local；素材文件及机器可解析目录在独立私有资产库；整章成品和完整原文继续归原任务。Task-id只记录使用关系，不成为声音唯一标识。用户资料、音频和完整业务响应不纳入可分享 Skill。
