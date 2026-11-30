# CURRENT_TASK — 0.1.29 dev：字体、热力图与下钻

> 状态：`0.1.29` 已发布（2026-11-29）。`dev` 已累积分享卡第 5 套、页脚去线稿蜗牛、箭头统一（`bee04b9`）。本轮继续在 `dev` 累积，暂不打 APK、不真机、不转正式版。
> 起点：`0.1.29` / `versionCode 139`；开发分支：`dev`；稳定分支：`main`。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)；发布清单：[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)。
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.29.md](docs/archive/CURRENT_TASK-0.1.29.md)。

## 1. 当前状态

`0.1.29` 已发布，GitHub Release [`v0.1.29`](https://github.com/moanet/GuitarShell/releases/tag/v0.1.29)。本版交付：记录页筛选与顺序收口、分享卡 D2 与预览去黑边、PDF 超长文件名导入兜底、Tab 胶囊、调音器指针与 Hz 读数、Android 竖屏锁定。

## 2. dev 已累积（已完成）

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

## 3. 本轮安排

顺序固定为 A → B → C：先把字号收口，避免热力图按旧字号画完再改；热力图先只读，确认视觉后再接下钻，避免筛选状态和画布一起返工。三项都进 `dev`，不单独 bump 版本。

### 0.1.29 dev A：全局字体收口

- 目标：收掉 v1.1 之后仍残留的非规范字号与 800 字重，不重排页面，不改字号层级。
- 范围：只处理已确认的存量偏差：`9px`、`10.5px`、`11.5px`、`800`。`12px` / `13px` 历史组件不在本轮全量重排，避免牵动布局；触达时再按七档判断。
- 映射：整句说明 / 状态 `10.5/11.5 → 11`；按钮 / 可点小字 `10.5 → 11`；角标 `9 → 10`；`800 → 700`；单位、角标等微型标签保留 `10`。
- 落点：`js/components/settings.js`、`js/components/sheet-reader.js`、`js/components/tuner.js`；同步更新 `docs/UI_DESIGN_SPEC.md` 第 7 节迁移表，把已清项标为关闭。
- 验收：`rg` 在 `js/` 中不再出现 `9px`、`10.5px`、`11.5px`、`font-weight: 800`；`360×900 / deep` 与浅色下设置抽屉、阅读器、调音器无换行 / 截断 / 溢出；`npm run check` 通过；截图人工看一遍。
- 非目标：不做全站 `12/13 → 14` 的批量替换；不改组件尺寸和间距。
- 验收记录：2026-11-30，`js/` 中 9 / 10.5 / 11.5px 与 800 已清零；`scripts/check.mjs` 增加静态守卫；`npm run check` 通过；`gs_027.py` 50/50、`gs_028.py`、`gs_026.py`、`gs_029.py` 在 `360×900 / deep` 通过，`gs_026.py` / `gs_029.py` 浅色同组通过；设置抽屉、阅读器、调音器截图人工查看无换行 / 截断 / 溢出。未做真机。

### 0.1.29 dev B：练习日历热力图

- 目标：在「练习趋势」展开体新增只读日历热力图，看连续练习和空档，不替代现有柱状图与 TOP5。
- 形态：最近 16 周 × 7 天，周一开头；格子 12px、间距 3px，左侧周标签只显示一 / 三 / 五，顶部月份标签；今天加 1px 描边；底部 5 档图例“少 → 多”。
- 色阶：0 分钟为空槽；1–19 / 20–39 / 40–59 / 60+ 四档，用 `--primary-rgb` 透明度递进；不新增十六进制。
- 数据：复用 `practice-log.js` 的 `logMinutes` 与本地 `startOfDay`，按 `createdAt` 聚合到本地日期；无记录显示空态，未来日期弱化。
- 落点：`js/components/practice-log.js` 趋势展开体；`docs/UI_DESIGN_SPEC.md` 补热力图规格。
- 验收：`360×900 / deep` 与浅色下 112 格完整显示、无横向滚动、月份标签不重叠；有数据和空数据都正常；`gs_028.py` 现有断言不回归；`npm run check` 通过。
- 非目标：本轮不点击、不筛选、不做 12 个月横向滚动。

### 0.1.29 dev C：热力图下钻

- 目标：点某一天，列表只显示当天记录；只做一层下钻，不做记录详情弹层。
- 交互：点有记录的格子 → 列表按本地日期过滤，列表头出现「11月30日 ×」chip；点 chip 清除并回到原时间范围；点同一天可再次取消。时间范围筛选与日期筛选互斥：选「全部 / 近7天 / 近30天」时自动清日期。
- 状态：日期筛选不写入 `localStorage`，刷新后回到原范围；格子 `aria-pressed` 标记选中；无记录格子不可点。
- 落点：`practice-log.js` 的 `filterLogs` / `renderLogList` / 列表头；回归补在 `gs_028.py` 或新增 `gs_029.py`。
- 验收：`360×900 / deep` 下点格子后列表条数、日期 chip、空态正确；清除后恢复；切换时间范围不残留日期；`npm run check` 通过。
- 非目标：不做 TOP5 曲目下钻、不做多选日期、不做日历月切换。
