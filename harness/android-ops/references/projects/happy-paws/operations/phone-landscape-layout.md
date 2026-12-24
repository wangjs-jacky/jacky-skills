---
project: happy-paws
operation: phone-landscape-layout
status: partial
last_verified: null
---

# 手机横屏布局与旋转连续性

2026-11-29：原生手机的drawer沿用竖屏slide与卡片缩放，横屏侧栏仍有独立标题/新建行，导致列表可读区偏小、会话整体移出。设备类型本来按对角线判断，不是手机误判平板。

横屏复用front覆盖抽屉与紧凑标题行；既有新建按钮文本可收缩、省略，关闭不收缩。CardStackScene显式复位translate/scale/radius，保留同一Animated宿主，避免切View导致输入和滚动重挂载。drawer宽度须扣根宿主已消费的左右safeArea，底部安全区由统一容器负责。原生方向判断同时核对screen与window，防竖屏键盘短窗误用横屏；Web沿视口。

API36真实组件、合成数据/本地回调：正常横屏、抽屉打开中往返旋转、唯一编辑草稿与非零scroll、ginghamDark、第20条及左轨末端、320×240dp/fontScale2关闭均通过。129相关自动回归通过。独立代码及交互评审通过，连续原生视频已通过Happy私下交付，实体手机播放未确认。完整真实账号App、实体手机、iOS和正式OTA加载另验，故整体partial/null。实现/Case见工程docs/validation/android-landscape.md；精确媒体/版本/发行从安装根projects.local.md的本轮指针读取。

失败证据更正：Expo开发壳Tools浮钮会遮挡关闭或主题，出现dev-menu会隐藏底层无障碍树；不能把close节点消失当成功。仅在独占测试AVD关闭showFab后重验，并确认主输入可见、菜单不存在及真实像素。本次开发壳重启后还观测到旋转锁复位，须在配置稳定后核对PNG宽高、实际dp和目标按钮是否在横屏header内。

临时候选TS文件即使在ignored test-results也会进入tsc的include；先归档到工程外，再恢复普通index及真实路由生成环境。仅使用已有repair-router-types重建ignored声明，不放宽产品类型契约。原生与发布成功分开，不能以制品HTTP或模型回合替代手机加载。

发布补记：PR preview和main production的既有CI已成功，双频道固定制品/来源/主包hash与正式Web主次版本核对通过；无native/runtime变更，无需重建APK。手机实际加载仍未验，partial/null保持。精确回执从既有本机指针读取。
