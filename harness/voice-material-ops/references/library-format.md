# 素材目录与本地命令

## 唯一资产库

本 Skill 的 ignored `local/library.json` 保存 `library_root`（绝对路径）及本机需要的卷身份、归属任务等说明。实际资产根目录由用户的存储约定决定，不在共享文件硬编码路径。

```text
catalog.json
voices/<voice-id>/v1/reference.wav
voices/<voice-id>/v2/reference.wav
history/catalog-<uuid>.json
```

catalog.json schema_version 为1：

- voices：voice_id、名称、检索tags、用途scope和不可覆盖versions。
- scope：`{ "kind": "general" }` 为通用卡；`{ "kind": "dedicated", "work_id": "example-novel" }` 为作品专用卡，必须指向已存在作品。classify同时保存reason。schema_version仍为1；旧卡缺少scope时可读，明确列为unclassified，不自动推断。
- version：版本号、reference（相对路径、对应文本、SHA-256、WAV结构）、design_prompt、engine_bindings、来源与approval。
- works：work_id、标题、来源task及characters。
- character：character_id、名字和别名、voice_id、明确version、配音说明和approval。人物原文依据可在角色中补 source_basis，注明来自哪段原文；不从音色描述反推事实。

BreezeCast导入以完整参考哈希去重，初始稳定ID由哈希前缀产生并检查冲突。后续版本沿用该voice_id，不因参考音频变化而改变身份。新版本不会自动更新任何作品绑定。工具ID在engine_bindings内，不是可迁移身份。

每次目录更新保留上一份catalog到history；音频版本不覆盖。并发写入用短时排他锁，已有锁立即报错；锁只协调遵守协议的写入者，不保证任意外部编辑器的事务隔离。目录外符号链接和越界参考被拒绝。

## 常用命令

`<cli>` 表示 `node <skill-dir>/scripts/library.mjs`。未显式指定 `--library` 时读取本 Skill 私有配置。

```text
<cli> list --query 青年
<cli> list --scope general
<cli> list --scope dedicated --work example-novel
<cli> list --work example-novel
<cli> list --scope unclassified
<cli> cast --work <work-id>
<cli> verify
<cli> import-breezecast --cast <cast.json> --work <work-id> --title <作品名> --task <task-id> --scope dedicated
<cli> import-breezecast --cast <cast.json> --work <work-id> --title <作品名> --task <task-id> --scope dedicated --apply
<cli> import-self-recording --name <名称> --scope general --audio <参考.wav> --text <逐字稿> --authorization-scope <用途> --authorization-evidence <授权证据引用>
<cli> classify --voice <voice-id> --scope dedicated --work <work-id> --reason <分类依据> --apply
<cli> classify --voice <voice-id> --scope general --reason <分类依据> --apply
<cli> bind --work <work-id> --character <角色ID> --voice <voice-id> --version 1 --reason <依据> --apply
<cli> add-version --voice <voice-id> --audio <参考.wav> --text <对应文本> --reason <原因> --apply
<cli> backup --destination <新快照目录> --apply
<cli> restore --library <备份目录> --destination <新的恢复目录> --apply
```

list的`--work`返回通用卡加该作品的专用卡；结合`--scope dedicated`只返回该作品专用卡。cast始终按真实绑定解析，即使另一作品经明确选择借用了专用卡也能正确读回。分类不改变用途之外的身份、版本、标签和角色绑定。

导入新卡时明确传入`--scope general`或`--scope dedicated`；为兼容旧调用，省略时新卡保留待分类。哈希已存在时沿用原卡及原分类，不能用再次导入悄悄改归属，需显式classify。专用的work_id是设计归属，通用测试的来源仍在provenance及原测试角色档案保留。

bind创建新作品时另给 `--title`；修改已有绑定必须显式 `--replace`，必须有本次用户要求或既有有效授权。add-version如有新BreezeCast映射可提供 `--engine-voice-id`，不能沿用旧版ID假定它已关联新参考；仅保存参考不等于工具已注册。

写操作无 `--apply` 时只返回计划，不改目录/音频。新素材入库先确认相关来源与授权；CLI不代替Agent判断。导入不会复制cast里的完整工具响应，只取必要字段；默认approval为not_reviewed。

本人录音使用 `import-self-recording`。原件已能直接作为参考 WAV 时，版本只保存一份音频。需要转换时，另传 `--original <原录音>` 和 `--conversion <工具及转换步骤>`。原件与参考音频各自保存 SHA-256，备份与恢复会带上两者。追加版本时用 `--voice <现有本人声音ID>`；授权资料按实际适用范围记录。

backup/restore都要求不存在的新目标目录，先校验源、复制全部版本和目录历史、再校验目标。restore不自动切换当前配置或重注册生成软件。应在恢复后核对人物映射，再按当前明确需求切换；同盘快照只证明恢复路径，不是异地灾备。

当前工具仅接受PCM16 WAV参考文件；其他来源先按实际工具要求转换，保留来源及转换记录。CLI验证格式与字节，不宣称完成试听或语言一致性验收。

## 同一声音版本在新引擎上的使用与试听

`record-engine-use` 只给既有版本追加使用记录，不创建新参考、不升版本、不改作品绑定或原 approval。要求核对参考哈希、明确部署与模型，以及已有证据文件；相同证据重复登记不重复写目录。

```text
<cli> record-engine-use --voice <voice-id> --version 1 --engine mlx-audio --model qwen3-tts --deployment <实例ID> --reference-sha256 <原参考哈希> --evidence <绝对产物或故障日志路径> --result generated --reason <本次依据> --apply
<cli> review-engine-use --voice <voice-id> --version 1 --use <返回的use-id> --review approved --reason <用户真实试听反馈与范围> --apply
```

记录的 review 默认 not_reviewed；只有实际用户反馈或明确委托的验收依据才更新试听状态，不能把生成成功当认可。原引擎 approval 保留，新结果只影响指定 use；失败记录不能获得 approved。list 和 cast 可读回 engine_uses。

新引擎若确有原生声音ID，可在 record-engine-use 传 --engine-voice-id；已有不同映射需明确 --replace，并有相应授权。直接使用参考音频的模型不需要虚构原生ID。所有写入仍须 --apply、排他锁、原目录哈希核对及历史快照。
