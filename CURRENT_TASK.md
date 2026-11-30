# CURRENT_TASK — 0.1.29 dev：分享卡与箭头收口

> 状态：`0.1.29` 已发布（2026-11-29）。新改动先进 `dev` 累积，达到节点再更新正式版。
> 起点：`0.1.29` / `versionCode 139`；开发分支：`dev`；稳定分支：`main`。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)；发布清单：[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)。
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.29.md](docs/archive/CURRENT_TASK-0.1.29.md)。

## 1. 当前状态

`0.1.29` 已发布，GitHub Release [`v0.1.29`](https://github.com/moanet/GuitarShell/releases/tag/v0.1.29)。本版交付：记录页筛选与顺序收口、分享卡 D2 与预览去黑边、PDF 超长文件名导入兜底、Tab 胶囊、调音器指针与 Hz 读数、Android 竖屏锁定。

## 2. dev 累积

### 0.1.29 dev 分享卡第 5 套背景替换为「蜗牛爬吉他」

- 目标：把默认六套中从左起倒数第二个 `brass`（炭黑黄铜）替换为 B 版图片背景「蜗牛爬吉他」，保留 `brass` id 兼容旧选择。
- 边界：只换第 5 套；不动 D2 坐标、字号、预览尺寸、保存 / 分享流程；原图与 PSD 保持不动，改稿已存 `docs/share-card-backgrounds/bg-snail-guitar-02b.png`。
- 代码落点：`js/services/share-card.js` 增加图片预设加载、`42%` 压暗与统计区局部补暗；`js/components/share-preview.js` 色板显示图片缩略图；`scripts/build-www.mjs` 与 `sw.js` 收录 `share-bg-snail-guitar.jpg`。
- 验收：`360×900 / deep` 单组跑 `gs_023.py`，六套背景仍可切换且画面互异；第 5 套 `canvas.dataset.photoBg === '1'`；色板、预览、导出无 404 或回退渐变。
- 验收记录：2026-11-29 17:03，`npm run check` 通过；`gs_023.py` `360×900 / deep` 171/171 通过；新增“页脚蜗牛规则”六套预设、`custom`、`custom2` 与回退预设断言；实际 Canvas 预览已更新为无页脚蜗牛版本。未做真机。
- 补充（2026-11-29）：第 5 套「蜗牛爬吉他」和两套自定义背景出卡时不再绘制 `drawFooterSnail`；其他 5 套默认预设保留。页脚横线固定 `x=400 → 984`、长 584，不因蜗牛移除而左移或延长。

### 0.1.29 dev 展开箭头统一为线性 SVG

- 目标：全站展开 / 折叠 / 下拉箭头只保留内联 SVG chevron，移除 `▸` / `▾` 文本三角。
- 范围：记录页「练习趋势」「记录练习」与筛选下拉；全局设置四张折叠卡。
- 规则：记录页与趋势行收起右箭头、展开转 90° 向下；设置折叠卡收起下箭头、展开转 180° 向上；筛选收起向下、展开向上。
- 代码落点：`js/components/practice-log.js`、`js/components/settings.js`；回归断言补在 `tests/browser/gs_028.py` 与 `gs_027.py`；`docs/UI_DESIGN_SPEC.md` 2.7 增补箭头规则。
- 验收记录：2026-11-30 13:00，`npm run check` 通过；`gs_027.py` `360×900 / deep` 50/50、`gs_028.py` `360×900 / deep` 通过；未做真机。
