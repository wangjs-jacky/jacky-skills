---
name: skill-index
description: "检索已设手动或封存的 80+ 专用 Skill（Obsidian/滴答清单 TickTick/微信聊天记录/播客音视频/抖音/架构图/动效/翻译英语/润色教程/辩论思考/排障脚手架/评测/Cloudflare 套件）。遇到专用任务且常驻清单无精确匹配时，先读本索引再按需加载。"
---

# skill-index

集中检索已关闭自动注入（`disable-model-invocation: true` / `allow_implicit_invocation: false`）或已移出全局封存的本地 Skills，避免每轮上下文常驻大量低频描述，同时保留按自然语言随时找回的能力。

## 工作流

1. 读取本 Skill 目录下的 `local/catalog.md`。
   - 若 `local/catalog.md` 不存在，或用户刚增删、封存、切换了 Skill 的触发模式，先运行：
     ```bash
     node scripts/rebuild_catalog.mjs
     ```
2. 按用户的中文或英文意图在索引表中匹配最相关的 1–2 个 Skill。
3. 直接读取命中 Skill 的 `SKILL.md` 执行任务；**禁止**一次加载多个无关 Skill。
   - 若命中项位于已封存目录（如 `skills-parked/`），直接读取其 `SKILL.md` 即可参考执行；若用户希望在当前项目中持续自动触发，可提示将其软链到项目的 `.agents/skills/`。
4. 若索引表也没有命中，如实告知未找到对应本地 Skill，再按常规能力处理。

## 维护索引

本机私有目录与清单始终落在被 `.gitignore` 忽略的 `local/catalog.md`，不要把个人绝对路径写入可分享文件。刷新索引只需重跑 `node scripts/rebuild_catalog.mjs`。
