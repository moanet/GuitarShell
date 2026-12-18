# CURRENT_TASK-0.3.12-dev-wide-container

- **状态**：代码完成，门禁全绿，Edge 最大化宽屏四类容器 + 两标题栏一致性复核通过；本批次为桌面 / 网页侧容器宽度口径调整，不构建 dev APK、不走真机装机；待提交 dev。`0.3.12` 为当前已发布稳定版（2026-12-18，versionCode `163`）；本批次「宽屏容器适配」只调外层容器宽度口径，不改排版引擎。
- **基线**：`0.3.12` / `versionCode 163`（2026-12-18 已发布，tag `v0.3.12`；Release ID `487705963` / asset `900499526` 与 APK 哈希见 TASK.md 基线表与 CHANGELOG）；dev 累积默认末位 +1 为 `0.3.13`，进入 `0.4.x` 需单独决定，构建前按 VERSIONING.md 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.11-dev-track-mixer.md](docs/archive/0.3.X/CURRENT_TASK-0.3.11-dev-track-mixer.md)（B 组音轨控制 + 双轨显示重构，已随 0.3.12 发布，本地归档，`docs/` 不入库）。
- **依据**：[TASK.md](TASK.md) §4 / §5、[docs/plan/score-width-plan.md](docs/plan/score-width-plan.md)（本地 ignored）、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)。

## 本档目标

桌面 / 浏览器宽屏下，外层内容容器不再挤在固定窄宽度或被无上限拉伸：GP 播放壳放宽上限后居中、阅读器图片 / PDF 加合理上限居中，谱面与图片都不被拉变形；两侧留背景。**只调外层容器宽度口径**，谱面一行塞几小节、每个 box 多宽仍由引擎装箱决定（归 P4 宽度根治，本批次不碰）。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| W1 | GP 播放壳宽屏容器放宽 | P0 | `.shell` 上限 960→1200 居中，桌面宽屏两侧留背景，不再压在 960 窄框 | 宽屏下壳内容居中、左右为背景色；竖屏 / 窄屏壳宽与间距不回归；谱面不变形 | 已完成（待提交） |
| W2 | 阅读器 PDF / 图片容器限宽居中 | P0 | `.content-container` / `.page-box` 加合理上限居中，止住图片 / PDF 横向拉伸变形 | 宽屏下图片 / PDF 居中等比、不拉伸；纵向 A4 与横向谱页都不变形；文本谱不受影响 | 已完成（待提交） |
| W3 | 三视口回归 + 门禁 | P0 | 360 / 320 深浅主题回归，`npm test`、`npm run check` 通过 | 无横滚 / 拆行回归；测试与 check 全绿；CSS 字号 / 圆角规范不破坏 | 门禁绿 + 宽屏复核通过；窄屏静态判定无回归；本批次不出 APK，窄屏 / 深浅主题留待后续顺带复核 |
| W4 | 阅读器标题栏收进 1200 居中 | P0 | `.toolbar` 限宽 1200 居中、内边距对齐 GP `#topbar`，两页标题栏宽度口径一致 | 宽屏下阅读器标题栏与 GP 顶栏同宽居中、返回 / 更多左右对齐；不再通栏贴屏边 | 已完成（待提交） |

> 规则：一行一个可独立验收的任务；「验收」列只写一两句可观察现象或关键断言；「状态」列只写简短结论 + 提交 hash。完整选择器 / 行号、CDP 原始输出、截图清单与排查过程放表后「技术落点 / 执行记录」。

## 执行记录（紧凑）

> 每个任务完成后追加一小节：关键断言 + 异常 + 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。

```markdown
### W1 GP 播放壳宽屏容器放宽（待提交）
- 关键断言：`.shell` `max-width:960px→1200px`、`margin:0 auto` 保持；Edge 1920 宽屏实测壳约 1180px 居中、两侧背景，谱面等比不变形；横屏 media 已有 `max-width:none` 铺满，不受默认上限影响。
- 异常：无。

### W2 阅读器 PDF / 图片容器限宽居中（待提交）
- 关键断言：`.content-container` 加 `max-width:1200px; margin:0 auto`；宽屏图片 / PDF 居中等比、两侧留背景，文本谱 900 居中不受影响。
- 异常：根因是旧规则 `min-width:100%`（=父宽）按 CSS 优先级顶掉 `max-width`，已移除；排查期曾误判为阅读态 `:host(.reader-fullscreen) .content-container` 重置 `max-width:none`，git 基线核对确认该规则本就无 `none`，早期 `maxW:none` 来自 8000 端口旧模块 DiskCache；起 8001 新端口绕开缓存后复测通过。

### W3 三视口回归 + 门禁（待提交）
- 关键断言：`npm test` 261 pass / 0 fail；`npm run check` 47 JS、硬编码色值 0、基线重复 0、SW 版本一致；Edge 宽屏复核书架（自适应铺满不动）、GP 壳、图片 / PDF、文本谱四类容器。
- 异常：窄屏（视口 <1200）`max-width` 不触发、`width:100%` 铺满，静态判定无横滚 / 拆行回归；本批次为桌面 / 网页侧口径调整，不构建 dev APK、不走真机装机，窄屏与深浅主题留待后续浏览器或真机顺带复核。本环境 DevTools 被策略拦截无法 GUI 打开，运行时数值以 console 早期一次性读取为准。

### W4 阅读器标题栏收进 1200 居中（待提交）
- 关键断言：`.toolbar` 加 `width:100%; max-width:1200px; margin:0 auto`，与 `.content-container` 同口径；宽屏标题栏收进 1200 居中，返回 / 更多左右分布，与 GP `#topbar` 宽度一致；内边距 `8px→12px` 对齐 GP topbar 内容内缘。
- 异常：flex 列容器子项只加 `max-width+margin:auto` 而不显式 `width:100%` 时，宽度会收缩到内容宽并整体挤在中线，已补 `width:100%` 修正；`.reader-more` 是独立绝对定位浮层（`right:8px`），不受 toolbar 限宽影响。
```

## 已定口径

1. **形态（2026-12-18 拍板）**：居中限宽、两侧留背景；内容给合理上限后居中，谱面 / 图片不被拉变形（不取「尽量铺满全宽」方案）。
2. **覆盖范围（2026-12-18 拍板）**：GP 壳放宽上限；阅读器 PDF / 图片加合理上限居中；文本谱 900、GP 文本 / 说明页 760 维持现状；书架网格已自适应铺满，不动。
3. **边界**：只调外层容器宽度口径；不改排版引擎估宽 / 装箱（P4 独立专项）；不改竖屏既有口径（不横滚、不拆行、一行多完整小节预读）。

## 技术落点

> 以 `0.3.12` 为准，行号会漂移；本批次只动外层容器 CSS，不进引擎布局逻辑。

- **GP 播放壳**：`gp-lite/engine/pages/player.template.html`
  - `.shell`（L67–74）：`max-width:960px` → `1200px`，`margin:0 auto` 保持，`--shell-pad-x:10px` 不变；对齐 `currentWidth()`（L2362–2366）横屏内置上限 1200。
  - 横屏 media（L1194 起）已 `max-width:none` 铺满，不受默认上限改动影响。
  - `.cp-sheet`（L973，GP 文本 / 说明页）`max-width:760px` 维持。
- **阅读器 PDF / 图片**：`js/components/sheet-reader.js`（shadowRoot 内联样式）
  - `.content-container`（L373）：加 `max-width:1200px; margin:0 auto;`（`align-items:center` 已有）；移除旧规则 `min-width:100%`——其值等于父宽，按 CSS 优先级顶掉 `max-width`，是限宽失效的根因。
  - `.page-box`（L374）：宽度跟随容器限宽，不另设拉伸。
  - `.content-container img, .content-container canvas`（L377）：保持 `width:100%; height:auto` 等比，`max-width:none` 不变；PDF `cssWidth` 取 `container.clientWidth`（L2106），限宽后按比例等比渲染。
  - `.text-sheet`（L417–418）`min(900px,100%)` 维持。
- **阅读器标题栏**：`js/components/sheet-reader.js`
  - `.toolbar`（L87）：加 `width:100%; max-width:1200px; margin:0 auto`；左右 padding `8px→12px` 对齐 GP `#topbar` 内容内缘；flex 列子项须显式 `width:100%`，否则 `max-width+margin:auto` 下宽度收缩到内容宽、整体挤中线。
- **书架**：`.shelf-view`（L221）`width:100%` 自适应列，不动。
- **回归基线**：浏览器三视口（横 838×358 / 竖 393×873 / 窄 360×800）× 深 / 浅主题；门禁 `npm test`、`npm run check`；UI 改动补本人真机复核（助手 ADB / 截图 / 自动化不算验收）。
