# 本地项目登记工具

使用原生 Node，零 npm 依赖。先从本 Skill 实际目录运行 `node scripts/projects.mjs --help`。

```bash
node scripts/projects.mjs list --json
node scripts/projects.mjs register --project <stable-key> --book <book-root> --json
node scripts/projects.mjs show --project <stable-key> --json
```

- `--title`：标题，缺省取实际 kb-index 的 title 或 bookId。
- `--type`：可重复的书型标签；未传时保留已有标签或取 kb-index 中 bookTypes。
- `--references-index`：相对本书根的入口；缺省取 book.build.json 的 referencesIndex，再缺省 references/index.md。
- `--relocate`：将同一 bookId 的原 project 改指已验证的新工程，不移动或删除旧工程。
- `--root`：选择已存在的 OPS 根目录，用于隔离验证或只读安装的唯一可写档案源，不同时维护多份档案。
- `register` 会自动从 `book.build.json` / `kb-index` 读取并保存可选的 `styleOrigin` 风格溯源。

key 使用小写英文数字和连字符，不接受目录分隔符或 `..`。登记前核对 Git 根就是给定工程，工程不在 OPS 内且不与 OPS 共用 Git 仓库；入口须真实位于工程内。

项目入口只替换 `wk-project` JSON 围栏，总索引只维护标记的派生导航，用户正文保留。两文件各自原子替换，不宣称跨文件事务；导航失败时重跑 register 可修复，不误报全部成功。

list 不创建空库；show 读取登记并单次观察 Git，工程不可达时保留档案并返回 unavailable。没有后台轮询或自动更新。
