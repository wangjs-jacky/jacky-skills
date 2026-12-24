---
project: happy-paws
operation: native-abortsignal-file-read
status: verified
last_verified: 2026-11-19
---

# 原生任务文件读取的AbortSignal兼容

## 问题与根因
2026-11-19用户Android任务文件页点击index.md后显示undefined is not a function。源码与实际依赖复核：RN0.83.1的setUpXHR安装abort-controller的AbortController，signal只有aborted，没有throwIfAborted。文件控制器给任务读取传入signal，而读取前后直接调用缺失方法。

## 修复与验证
按signal.aborted检查，取消时保留现代浏览器reason（包括显式null）；旧原生signal无reason时使用普通Error。不仅将方法改成可选调用，否则会静默丢失取消保障。没有全局polyfill、原生依赖或runtime变化，属于JS OTA。
真实RN依赖的AbortController+实际FileWorkspaceController回归修复前返回phase:error及缺失方法TypeError，修复后为ready且UTF8正文一致；原生预先取消零请求、在途取消停止后续chunk、浏览器Error/null原因均验证。文件/controller共40项、runtime契约7项和类型检查通过；独立复核无剩余问题。测试使用本地受控RPC，不等于真实执行机或原生手机点击成功。

## 已排除与边界
此前只读通用projectFileHash.ts曾怀疑WebCrypto，但同名.native.ts使用expo-crypto，因此不能将通用文件视为原生根因。正式移动Web曾能读正文，亦不能替代原生API兼容测试。
当前状态为代码/回归及preview、production OTA发布与制品核验完成，用户手机加载和真实点击另验。精确源码、PR、CI及运行证据从Release OPS对应本机发布记录导航，不在共享文档复制私有内容。

发布补验：正常PR及main CI发布，两个渠道的不可变manifest/meta/精确来源和实际主包SHA-256均核对通过；正式Web首轮被后继主线保护替代，后继公开版本已核对包含本修复。当前partial仅保留用户手机实际加载/点击尚未确认的边界，不把Node原生polyfill回归或制品下载当作手机操作。

2026-11-19用户明确复测文件已经可以打开，原手机点击缺口关闭。实际Update ID未读取，不能推断精确手机版本。后续导航/滚动反馈属于独立布局任务。
