---
site: ascii-magic
operation: inspect-effect-controls
title: 只读核对免费效果参数与视觉比较边界
risk: low
last_verified: 2026-11-11
---

# 只读核对免费效果参数与视觉比较边界

## 目标

比较在线编辑器与本地效果时，先核对实际控件和实现范围，区分功能通过与视觉还原。

## 前置条件与授权

用户授权只读效果核对。查看免费效果不扩展为登录、购买、外传私有图片、提取 Pro 或改写本地实现的授权。

## 入口

https://www.ascii-magic.com/app

## 已验证步骤

1. 在 Studio 读取 Realtime/Generative、样式列表与当前效果属性区。
2. 通过当前效果选择器切到 Characters，读取 Font Size、Character Set、自定义 Chars、Blend Mode、Char Opacity、Coverage、Brightness、Contrast 和 Backdrop。
3. 免费 Characters 的 Backdrop 存在 Blurred Image、Solid Black、Original Image、Transparent；可见混合选项包括 Normal、Overlay、Color Dodge、Screen、Lighter。
4. Dither 面板存在多种 Bayer 阵列、调色板、Chroma、Pixel Size、Effect Strength、Contrast、Threshold。控件可见不等于每一项处理与导出均验证。

2026-11-11 增补：实际页面的属性分类会随模式变化。Characters 可见 Characters、Depth、Animation、Lights、Color、Post FX、Mask；Dither 则以 Dither Engine 为入口，并不保留相同的全部分类。先观察当前语义，不沿用上一个模式的按钮名称。

5. 开启动画的实际开关后再读取 Type、Style、Speed、Intensity、Randomness；Characters 可见 Signature / Shimmer 与多种方向样式。点击邻近文字不等于切换成功。
6. Color 存在预设、Photo Filter、Tint、十一种 Blend、Vibrance 与 Gradient Map；Post FX 的列表对部分行标注 Pro，不能把公开客户端里的全部字段视为免费，也不能把列表可见当成逐项处理通过。
7. Add text 打开可编辑文字层；本轮将默认品牌文字替换为自定义短词，并在画布看到相应内容。可见字体、字重、对齐、位置和阴影控件；未验证所有字体、拖动、阴影及导出。默认品牌文字不能直接判为不可删除水印。
8. Visualize 是 region，而非对话框；完整缩略图目录与右侧效果面板并存。原模板含示例文案，不能由其存在推断提供了任意内部字段编辑。
9. Dither Engine 实际可见多算法、Custom palette、Chroma、Pixel Size、Effect Strength、Contrast、Threshold及 Blur Type；条件字段须切换对应值后再核验，不能只查初始控件。

## 检查点

- 确认 URL 与当前属性区属于预期效果；同名 ASCII、Dots、Dither 不保证相同算法、输入精度或预设。
- 比较视觉前须验证原图、裁剪、输出尺寸与实际生效参数一致；不得用不同示例图判定相似度。
- 组件名称和参数标签只证明界面能力，不能据此推断闭源算法或 GPU 性能。

## 成功标准

实际读取免费 Characters 与 Dither 的相关控件，明确哪些事实来自界面、哪些需要同图基准。该操作的成功不覆盖图片导入、视觉还原、导出或 Pro。

## 失败模式与恢复

尚未记录根因和恢复均证实的站点失败模式。图片导入未验证生效时，不能继续把画面当同图对照；回到已确认范围，保留未完成项。

## 验证证据

- 2026-11-10：Ego 实际观察官网 Dither，切换并读回 Characters 属性区；Dither 初始帧经会话绑定校验上报 Happy Skills。Characters 参数有语义读回；未完成同图同参数基准，未验证官方导出。

- 2026-11-11：实际复验 Characters、Dither Engine、属性分类、动画展开、Color、Post FX、可编辑文字层和 Visualize 目录；关键状态以会话绑定截图上报。已完成指定范围的控件比较，不覆盖所有后期处理、全部布局画质、导出、离线或 Pro。
