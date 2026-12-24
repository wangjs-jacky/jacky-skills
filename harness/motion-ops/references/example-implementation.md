# 摄影页面：具体适配与接口

[页面](../assets/examples/photography/index.html) · [接入JS](../assets/examples/photography/page.js) · [样式](../assets/examples/photography/page.css)

本例将first-03、first-08和web-05用于摄影作品页：桌面在已存在的侧栏查看图片，窄屏使用底部非模态查看区；分类真实改变作品集合；收藏按钮维护真实页面内的收藏状态。照片来自包内已有自制雪山素材。

三项适配器均为本版根据既有机制改写的原生DOM实现，不依赖旧演示Motion/setup全局。它们是有边界的可读实现，不承诺任意框架直接挂载。

## 图片查看

`createImageInspector({target, closeButton, onChange, duration=360})`返回`open(image,{from})`、`close()`、`destroy()`及只读`phase`/`image`。open/close返回Promise；open对未加载图片或已有查看返回false。`onChange({phase,image})`同步通知closed/opening/open/closing；在opening通知中让目标布局可见，随后才测量。

来源图片必须在稳定尺寸的槽位中，target是调用者拥有且具有稳定矩形、position:relative的空图片承载区。进入时同一img经过短暂固定图层移到target，关闭回到占位；目标使用cover和原object-position。target的标题、业务内容和是否呈现为侧栏/底部区域由页面控制。

与历史全屏模块相比：没有body滚动锁、全页inert、固定遮罩或全局Escape劫持。Escape仅在查看区/关闭按钮拥有焦点时关闭；其他位置由页面处理。视口变化或滚动中止正在进行的几何补间并落到对应稳定态，避免用过时坐标继续运动。减少动态直接到稳定态。

边界：非模态、稳定来源槽位和当前原生DOM。body整体变换、旋转容器、框架卸载、来源在打开时被删除等未作为通用接口实现；宿主在筛选前先等待close，以保留返回目标。并发open由宿主序列化，模块不会为任意列表自行建立业务队列。

## 按压

`attachPressFeedback(button,{visual=button,scale=0.96,shadow})`返回`destroy()`。示例传入独立`.button-visual`，button的命中框不缩小；保留原生click/键盘与aria-pressed。scale和shadow是实际支持的参数，持稳、释放和取消由适配器管理；时序与轻微超调为本版拟合。

边界：适配器独占visual的scale/boxShadow且基准scale为1。不要把它同时挂到另一个已经控制这些属性的效果上；使用额外视觉层或合并控制。destroy恢复接入前的内联样式和临时属性。

## 导航

`attachNavIndicator({container,items,indicator,getCurrent,duration=240})`返回`update()`和`destroy()`。indicator为已有绝对定位视觉块，container建立定位上下文；items是现有链接/按钮，`getCurrent()`返回真实当前元素。hover/focus只临时移动底块；宿主更新业务后调用update。适配器不改变href、不建立虚假的路由状态。

使用实际矩形并换算容器缩放和边框偏移，监听尺寸、容器滚动与字体就绪。边界是当前单行导航；旋转、复杂换行或动态增删items需要新的接入判断。

## 证据解释

原方法的来源证据与历史库存迁移范围保留在各自方法文档。本页面是新增的适配样例，验证记录单独维护；阅读代码或通过链接检查不会自动获得浏览器验证结论。

2026-10-23在本机Chromium中完成[浏览器验证](example-verification.json)，该记录绑定本样例与三个适配器的SHA256：桌面鼠标/键盘、390×844触摸模拟、减少动态、进入中关闭、打开时切换分类、改变视口以及销毁恢复。收藏业务仍由原生click/toggle驱动，导航临时预览不提交分类，同图返回保持节点及焦点，查看过程没有全页滚动锁。

视觉检查曾发现桌面查看区比原卡片小，已调整分栏；1280px视口下实际卡片宽约305px、查看区约442px，并加入放大结果检查。样例验证仅支持这些具体条件，不代表实体手机、其他浏览器、框架路由卸载或任意业务页面已通过。
