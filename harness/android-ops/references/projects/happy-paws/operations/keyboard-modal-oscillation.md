---
project: happy-paws
operation: keyboard-modal-oscillation
status: partial
last_verified: null
---

# 键盘展开后打开弹窗持续抖动

2026-11-29首轮，正式完整App/API36已复现权限弹窗持续二十多秒往返；键盘收起对照稳定，49秒录像已交付。空QA无机器，首轮型号列表未验，QA已精确清理。

同日接续真实型号/权限组件及原生计算观察确认：透明系统栏Dialog的全屏高度与Activity键盘事件坐标不一致，核心height避让把height=0的隐藏事件继续用于遮挡计算。实测full923.429dp、initial/screenY845.333dp，bottom在0/78.095dp切换，容器在923.429/767.238dp循环；截取日志含349轮。一条隐藏事件触发持续重排，不能当作反复唤起键盘。

最终候选只改NativeComposerSelectorSheet：Android普通flex根View复用useKeyboardHeight，以show/hide事件设置/清零底部padding，iOS沿原padding避让。仅取消全部避让的中间版虽止抖，但搜索被键盘盖住，已排除。最终方案实际搜索框/第28项在键盘上方，选择、返回设置层、显式关闭、重开、末项滚动和草稿保持通过。普通BaseModal对照无持续循环，未批量修改其他KAV。

候选范围为API36/runtime24开发壳的真实组件与28项合成目录，未登录或发模型请求；和首轮正式App复现分开。型号/权限约20秒持续观察、真实交互、97项组件、674文件/6629项全量与恢复入口后的类型检查通过，40.53秒前后录像已交付。临时入口/探针/生成类型/Metro/reverse/独占AVD已恢复清理。候选后续已正常合并并由现有CI发布双频道OTA；固定清单/meta、来源和实际主包核验通过，preview未覆盖共享latest。独立API36完整正式包实加载本次production，公开更新库两次成功启动/零失败及设备主包hash一致；键盘打开后权限弹窗四帧约23秒bounds和内容像素相同，显式返回与草稿通过，录像已交付，唯一QA和独占AVD已清理。完整App空QA无机器，型号按钮禁用，型号/搜索仍沿原真实组件壳证据；用户实体手机、iOS及其他Android/方向/字号未验，因此仍partial/last_verified:null。

方法：超过常规键盘过渡时长继续观察；同时记录触发前IME、实际打开、持续画面与计算输入输出。先验证主表面真的返回，再读取当前bounds，idle失败不复用旧XML。止抖后仍须实际搜索、检查结果在键盘上方、点选/重开及草稿保持。通用方法归[原生验收](../../../general/operations/verify-native-data.md)。

唯一当前工程报告为Happy sibling的 `docs/validation/android-keyboard-modal-root-cause-20261129.md`，导航首轮报告和原始证据；精确本机路径从安装根projects.local.md读取。不以模拟器候选通过声称用户手机已修复。
