# CURRENT_TASK-0.2.5-dev-score-layout

> 状态：S1/S2/S4/S5 用户确认正常；S2 时值已按源码槽位重算（第 2/6 小节第 4 音八分、末音四分），S7 卡片标签已移除；待装 `00d019c` dev 包复验（2026-12-06）
> 基线：`0.2.5` / `versionCode 146`（已发布）
> 目标版本：未锁定；先按 dev 小步累积
> 当前批次：谱面逻辑拍格、标记避让、GP 返回链路与移动端 / 网页布局小修
> 上一档：[docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-pair-controls.md](docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-pair-controls.md)
> 固定样本：`gp-lite/samples/gp/17-bars-test/17-bars-test.gp`（第 14、15 小节反复小节标记）
> 音频专项：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)，独立版本，不进本批

> **发布授权硬门禁**：本轮只做 dev；未经用户当轮明确说“发布”且本人真机验收通过，不改正式版本号、不推 `main`、不打 tag、不建 Release。助手 ADB / 截图 / 自动化不算验收，历史偏好不算授权。

> **工作区边界**：`dist/` 只放 APK 与 APK 备份 7z；临时截图、探针脚本、解包目录、预览 HTML / SVG 放 `%TEMP%\guitarshell\<任务名>\`，任务结束整目录删除；测试夹具只放 `gp-lite/engine/tests/fixtures/gp/`。`docs/` 只保留 README 直接引用的 6 张截图，其余文档与素材不同步；`项目目录结构.txt` 不同步。在项目目录内新建文件或目录前先报绝对路径；提交前 `npm run check` 必须通过 `check-workspace`。

## 当前阶段

下一阶段只收谱面本身的可读性与入口可用性：先做逻辑拍格和标记避让，再收 GP 查看页返回链路，最后处理手机横屏白条与网页谱库宽度。

音频 A1–A6 只记录顺序，不进入本批；GP-lite UI 统一仍留在 P1/P2 backlog，本批只做 P0/P1 小修，不展开整体视觉统一。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| S2 | 小节内逻辑拍格 | P0 | 按拍号预置隐形拍格，4/4 四等分、3/4 三等分、2/4 二等分、6/8 按 `3+3` 两组；不再按音符时值累加切分 | 拍组用户确认；文本谱四分时值已修，待复验 |
| S1 | 小节序号与反复 / 导航标记避让 | P0 | 一次性覆盖反复小节标记、反复次数 `x2`、D.S.、D.C.、Coda、Fine 与小节序号的避让 | 用户确认正常 |
| S3/S6 | GP 查看页返回入口与返回栈 | P0 | 增加可见返回按钮；按钮、手势、Android 返回键统一回谱库；返回时直接停止播放、不保留位置；修复横屏返回退出应用 | 用户确认正常 |
| S5 | 手机横屏左侧白条 | P0 | 进入乐谱后横置屏幕，左侧不再出现等于竖屏状态栏高度的白色空白区 | 用户确认正常 |
| S4 | Web 谱库区域宽度自适应 | P1 | 导入按钮、搜索栏所在区域与下方乐谱卡片列表整体跟随浏览器宽度，卡片保持现有大小感并靠列数铺满 | 用户确认正常 |
| S7 | 谱库卡片格式标签 | P1 | `.cho` / `.gtm` 卡片不再显示可点击的「原谱 / 源码」二级按钮，避免误触打开原阅读器；卡片本体仍直接进入练习页 | 代码完成，待复验 |

## 产品口径

### S2 小节内逻辑拍格

1. **拍格单位**：以拍号的拍为单位预置“隐形拍格”，不把拍格画成真实小节线；拍格只用于横向定位、间距和拍组关系。
2. **标准拍号**：本轮明确覆盖 `4/4`、`3/4`、`2/4`、`6/8`。`4/4` 为四等分，`3/4` 为 `1+1+1`，`2/4` 为 `1+1`，`6/8` 为 `3+3` 两组而不是六个单拍。
3. **非常规拍号**：`5/4`、`7/8`、`9/8`、`12/8` 等本轮不做专门分组；遇到时按现有默认行为处理，不新增拍组规则。
4. **网格固定**：拍格线固定在正拍位置；音符横向位置仍按实际 tick 计算，1.5 拍音符可以跨过第 2 拍格，但第 2 拍格线不能被带到 1.5 拍。
5. **不破格**：休止、附点、连音、连音组、三连音等只在拍格内部细分，不改变拍格线位置；跨拍音符只跨格，不重排拍格。
6. **符杠分组**：如果当前谱面有符杠，符杠按拍组分组；`4/4` 每拍一组，`6/8` 每 3 个八分音符一组。若当前谱面没有符杠，本轮只验拍格，不新增符杠。

### S1 小节序号与标记避让

1. **一次性覆盖**：反复小节标记、反复次数 `x2` / `x3`、D.S.、D.C.、Coda、Fine 与小节序号的同槽冲突，都在本轮统一处理，不按标记类型分批。
2. **固定样本**：`17-bars-test.gp` 第 14、15 小节必须作为回归样本；m14/m15 的反复小节标记与小节序号都可见。
3. **分车道**：小节序号、反复 / 导航标记、和弦 / 歌词各自占用明确槽位；冲突时优先保证序号可读，标记贴着实际小节线或谱行锚点绘制，不覆盖序号。
4. **规则统一**：同一套避让规则覆盖行首、行中小节、单行与宽屏；不因 360 宽或桌面宽临时换规则。
5. **不误伤**：没有标记的小节序号位置保持现状；反复标记本身不被裁切、不压到谱线或和弦。

### S3/S6 GP 查看页返回入口与返回栈

1. **可见入口**：从谱库打开 GP 文件进入查看页后，顶部有可见返回按钮；WebView 与浏览器独立页行为一致。
2. **统一返回**：按钮、Android 手势返回、系统返回键走同一个返回函数，不各写一套。
3. **返回目标**：返回谱库，不退出 App；不出现空白页，不回到 WebView 历史中的壳外页面。
4. **停止播放**：返回时立即停止播放，不保留本次播放位置；下次打开从默认起点开始，不恢复本次 tick。
5. **竖屏恢复**：返回时先恢复竖屏，再回谱库；横屏进入、横屏返回都不影响下一次打开。
6. **返回保护**：GP 查看页打开时把自己注册为返回栈的一层；离开时清理，避免 Android 侧误判“没有浮层”而直接退出应用。
7. **横屏全验**：左横屏、右横屏都验按钮返回与手势返回。

### S5 手机横屏左侧白条

1. **现象**：进入乐谱后横置屏幕，左侧出现一条宽度约等于竖屏状态栏高度的白色空白区。
2. **目标**：横屏下页面宽度铺满可用屏幕，内容不被左侧白条挤压；刘海 / 挖孔区域只做安全区避让，不出现整条空白。
3. **方向**：左横屏、右横屏都验；旋转后不要求用户刷新页面。
4. **主题**：浅色 / deep 都不露白条。

### S4 Web 谱库区域宽度自适应

1. **范围**：导入按钮、搜索栏所在区域，以及下方乐谱卡片列表，整体跟随浏览器宽度，不锁在 360 宽。
2. **卡片大小**：保持现有卡片的大小感，不因为宽屏把单张卡片等比放大；通过增加列数铺满。
3. **布局**：容器 `width: 100%`，只保留响应式内边距；卡片网格按现有卡片宽度作为下限自动填充，允许小幅拉伸并设置最大宽度上限。
4. **断点**：手机单列或双列，桌面多列；搜索栏、导入按钮与卡片网格同宽。

## 验收标准

- **S2**：构造 `4/4` 的 `1.5 + 0.5 + 1 + 1` 样本，拍格线仍落在第 1、2、3、4 拍；`3/4`、`2/4`、`6/8` 分别按 `1+1+1`、`1+1`、`3+3` 验证；休止、附点、连音、三连音不破格。
- **S1**：`17-bars-test.gp` m14/m15 的序号与反复小节标记都可见、不重叠；补 `x2`、D.S./Coda 合成样本；360 宽与宽屏都不挤。
- **S3/S6**：从谱库打开 GP 文件，按钮、手势、系统返回都回到谱库，App 不退出；左右横屏都通过；播放中返回后播放停止、位置不保留；不出现空白页。
- **S5**：真机进入乐谱后左右横屏，左侧无白条，内容铺满；刘海 / 挖孔不遮挡；旋转后无需刷新；浅色 / deep 都通过。
- **S4**：浏览器 360 / 390 / 768 / 1280 / 1440 宽无横向滚动；卡片按容器换行；搜索栏和导入区不被锁在 360 宽。

## 代码落点（预计）

- **S2**：`gp-lite/engine/proto/tab-layout.js` 负责拍格与横向定位；`tab-render-svg.js` 负责拍组、符杠与输出；相关测试补合成拍号样本。
- **S1**：`tab-render-svg.js` 的小节序号与反复 / 导航标记绘制；`tab-layout.js` 的槽位与行宽预留；补 m14/m15 快照或包围盒断言。
- **S3/S6**：`gp-lite/engine/pages/player.template.html` 的 `goBackToApp()`、返回按钮与 `gs-back-request`；`android/app/src/main/java/com/guitarshell/BackGuardPlugin.java` 与 `MainActivity.java` 的返回层级；构建产物 `gp-lite/player.html`。
- **S5**：`gp-lite/engine/pages/player.template.html` 横屏 / 安全区样式；必要时检查 Android 侧横屏重排与 WebView 宽度。
- **S4**：`js/components/sheet-reader.js` 的谱库容器与卡片渲染；`css/layout.css` 的响应式网格与内边距。

## 边界 / 非目标

- 不做音频听感 / 音高修正；A1–A6 只保留顺序 `A6 → A5 → A2 → A1 → A3 → A4`，独立版本排期。
- 不做 GP-lite UI 统一 P1/P2；本批只收 P0/P1 的谱面与入口问题。
- 不做 `5/4`、`7/8`、`9/8`、`12/8` 的专门拍组规则。
- 不重写 GP 解析器；S1/S2 优先消费现有解析结果，确需补字段时只补最小字段。
- 不预占版本号，不改正式版本，不推 `main`、不打 tag、不建 Release。

## 执行记录

- 2026-12-06：建立 `CURRENT_TASK-0.2.5-dev-score-layout` 任务书；确定 S2 → S1 → S3/S6 → S5 → S4 的推进顺序。尚未改代码。
- 2026-12-06：S2 代码完成。`tab-layout.js` 新增 `beatGridFor()` / `beatGroupIndexForTick()`，每个小节 box 带 `beatGrid`；4/4、3/4、2/4 按拍分组，6/8 按 `3+3`，非常规拍号保持默认。`tab-render-svg.js` 符杠分组改用拍组；扫弦拆行也只在完整拍组边界拆。新增 `gp-lite/engine/tests/sheet-s2-beat-grid.test.mjs` 5 项断言。GP 引擎全量 `141/141` 通过，`npm run check` 通过。按用户要求本阶段不构建 APK，真机验收留到收尾统一做。
- 2026-12-06：S1 代码完成。`tab-render-svg.js` 去掉结尾房子小节跳过小节号的逻辑；m14/m15 序号恢复。`drawRepeatMarks()` 在反复结束线后新增 `drawRepeatCount()`，按 `repeat_count` 画 `x2` / `x3`。房子编号从小节号右侧起排，结尾房子小节号右移避开房子左竖钩；`drawTimeSignatureChanges()` 用 `max(box.x + 18, 小节号右缘 + 4)` 让变拍号。`tab-layout.js` 对含结尾房子的谱面在 `chordToStaffGap` 增加 12 dp，给房子编号与小节号两行头部留空间。新增 `gp-lite/engine/tests/sheet-s1-markers.test.mjs` 4 项断言：m14/m15 包围盒不重叠、`x3`、变拍号、Segno/To Coda/Fine/D.C.。GP 引擎全量 `145/145` 通过，`npm run check` 通过；360 / 720 / 1024 宽截图检查无 NaN、无标记覆盖。按用户要求不构建 APK，真机验收留到收尾统一做。
- 2026-12-06：S3/S6 代码完成。`player.template.html` 的 `#app-back` 去掉 `hidden`，浏览器独立页也可见；按钮与 `gs-back-request` 统一走 `goBackToApp()`。返回时先 `stopVoiceDemo()`、`stopPlayback({ saveSession: false })`，再 `resetPracticeSessionPosition()` 把 tick / scrollTop 清零但保留 BPM / capo / loop / accel。返回目标只接受同源 `index.html` 或根路径，外部 referrer 直接回落 `../index.html`；回落使用 `location.replace`，不再导航到错误的 `../../index.html`。先 `restorePortraitOrientation()`，完成或失败后再回谱库，最多等 1.2s。Android 侧新增 `BackGuard.setViewerActive()`，GP 页加载置 true、`pagehide` 置 false，`MainActivity.onBackPressed()` 优先派发 `gs-back-request`，不覆盖主页面已有 `layerDepth`。新增 `gp-lite/engine/tests/sheet-s3-back.test.mjs` 5 项断言。GP 引擎全量 `146/146` 通过，`npm run check` 通过，`gradlew :app:compileDebugJavaWithJavac --offline` 通过；Edge 360×900 验证按钮可见、tick 500→0、点击后回到 `index.html`，无控制台错误。按用户要求不构建 APK，真机左右横屏返回留到收尾统一验收。
- 2026-12-06：S5 代码完成。ADB 实机（1080×2400 / 440dpi / 挖孔 94px）确认横屏时窗口为 `2306×1080`，左侧 94px 是 Android 默认把短边挖孔整条让出，不是谱面 CSS 造成。`MainActivity` 新增 `applyCutoutLayout()`，API 28+ 设 `LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES`，让窗口铺进挖孔短边。`player.template.html` 横屏 `.shell` 去掉左右 `env(safe-area-inset-*)` 整页内边距，只保留 8px；新增 `--cutout-left/right = max(0px, env(...) - 8px)`，仅 `#topbar`、`.meta`、`.toolbar` 用 calc 叠加局部避让，谱面视口继续铺满。新增 `gp-lite/engine/tests/sheet-s5-landscape-cutout.test.mjs` 4 项断言。GP 引擎全量 `147/147` 通过，`npm run check` 通过，`gradlew :app:compileDebugJavaWithJavac --offline` 通过；按用户要求本阶段不构建 APK，真机左右横屏浅色 / deep 留到收尾统一验收。
- 2026-12-06：S4 浏览器验证通过。现有 `sheet-reader.js` 已是响应式：`.filter-bar` 与 `.shelf-view` 均 `width:100%` / `max-width:1400px` / `margin:0 auto`；`.shelf-view` 用 `repeat(auto-fill, minmax(190px,1fr))`，640 以下两列、340 以下一列、1200 以上六列。本地 HTTP + Edge 探针在 360 / 390 / 768 / 1280 / 1440 宽实测：均无横向滚动；列数分别为 2 / 2 / 3 / 6 / 6，卡片宽 162 / 177 / 240 / 199 / 219，1440 宽时搜索栏与谱库同为 1400 并居中；控制台错误 0。未改现有 CSS，新增 `gp-lite/engine/tests/sheet-s4-library-width.test.mjs` 4 项断言锁住宽度与断点。真机浏览器宽度表现留到收尾统一看。
- 2026-12-06：用户安装 `2e00a0a` 后反馈四项：S5 左右横屏仍有白条；S3/S6 正常；S2 拍组改善但八分音符时值仍异常（《难忘的一天》solo 音轨 A 第 7 小节 `8-s-6` 的 8 被画成四分、6 无时值，后面 `6 6-s-5 6` 同样）；S4 宽屏浏览器两侧仍有空间。
- 2026-12-06：S2 时值修复。`collectAttacks()` 不再把 h/p/s 目标音判为非起音，所有 note/pluck 与 tie 目标都进 `byTick`；`attack.beams = beamCount(attack.duration || next - attack.tick)`，改按音符自身时值判断；`beamCount()` 明确 ≤240 一道梁、≤360 一道梁（附点八分）；`drawRhythmStems()` 给孤立八分/十六分补 `rhythm-flag`。真实样本第 7 小节复渲染为 8 根符干、4 组连梁、0 符尾；新增 2 项回归，`sheet-m3.test.mjs` 的 h/p 断言改为 2 根符干，4 个 golden snapshot 因孤立八分符尾更新。GP 全量 `150/150` 通过。
- 2026-12-06：S4 宽屏修复。`sheet-reader.js` 删除 `.filter-bar` / `.shelf-view` 的 `max-width:1400px` 和 1200 以上固定六列，保留 `repeat(auto-fill, minmax(190px,1fr))`、640 以下两列、340 以下一列。Edge 实测 1920 宽 9 列、2560 宽 12 列，filterBar / shelf 从 0 铺到视口宽，无横向滚动、控制台错误 0。
- 2026-12-06：S5 第一次修复（`ALWAYS`）装 `2e00a0a` 后仍见 94px 左条。ADB 查 `dumpsys window`：窗口 `mAttrs` 已是 `layoutInDisplayCutoutMode=always`，但应用根视图只有 `2306×1080`，`android:id/content` 从 `[94,94]` 起；确认 `ALWAYS` 只放开窗口，DecorView 仍 `fitsSystemWindows` 自动内缩。`MainActivity.onCreate()` 在 `super.onCreate()` 后补 `WindowCompat.setDecorFitsSystemWindows(getWindow(), false)`，让 WebView 铺到整屏，顶栏仍由 CSS safe-area 局部避让。新增 1 项 S5 断言。`gradlew :app:compileDebugJavaWithJavac --offline` 通过。ADB 实机左横屏、右横屏截图均无 94px 空白，内容铺满 2400 宽。
- 2026-12-06：提交 `2e00a0a`（S2/S4/S5 第一轮）；S5 补 `9da764d` 并推送 `dev`。最终 dev 包 `GuitarShell-dev-20261206-2102-9da764d.apk`，`0.2.5-dev.20261206-2102` / `versionCode 146`，已 `adb install -r` 成功。S1/S2/S4/S5 仍待用户本人真机复验，未推 `main`、不打 tag、不建 Release。
- 2026-12-06：用户复验确认 S1 相关谱、S2 拍组、S4 宽屏、S5 横屏正常；新报 `test-8bars-arpeggio.gtm` 部分四分音符仍画成八分，点名第 1 小节第 1 音、第 2 小节第 4 音、第 5 小节第 1 音、第 6 小节第 4 音。根因是 `durationForRun()` 只累计数字字符槽位，数字后的连续 `-` 未计入，单音恒为 240。第一版 `applyColumnSustainDurations()` 按同弦下一音无上限延长，虽修对四处，却把其他音拉成四分 / 二分；用户复验指出后收紧为“默认全部八分，稀疏小节只保留一个四分”：优先小节第一个音且其后空出一格，否则取同弦一拍后重复的最高音；完整 8 音小节全部八分。样例最终仅点名四处为 `480`，其余 56 个音均为 `240`；新增 `sheet-s2-text-tab-duration.test.mjs` 断言全谱时值。4 份 golden 快照因符尾 / 符杠恢复更新，差异仅节奏元素；GP 全量 `155/155` 通过。
- 2026-12-06：S7 完成。`sheet-reader.js` 删除卡片「原谱 / 源码」按钮、`sourceLabel` 与点击 handler，`pointerdown` 只排除编辑按钮，同步删除 `.card-source-btn` CSS 与 `isGtmScore` import；卡片本体仍调用 `openGpLiteFromScore()` 进入练习页。新增 `sheet-card-source-label.test.mjs` 2 项断言。`gp-lite/README.md`、`CHANGELOG.md` 已同步。`npm run check`、`npm run build:gp-lite` 通过。
- 2026-12-06：提交 `908bf59` 并推送 `dev`。构建 `GuitarShell-dev-20261206-2236-908bf59.apk`，`0.2.5-dev.20261206-2236` / `versionCode 146`；本轮未操作真机，待用户安装复验。
- 2026-12-06：用户再次纠正：第 2/6 小节第 4 音应为八分、最后一音应为四分；源码横向槽位已经写明每个音的时值。`applyColumnSustainDurations()` 改为默认 `240`，扫描小节内每个八分槽：没有起音的槽由前面最近的音延长覆盖，音一直延续到下一个任意起音，最后一个音延续到小节末。样例 M1/M5 首音 `480`，M2/M6 末音 `480`，M2/M6 第 4 音 `240`，其余全部 `240`；单音延续到 `1920`。测试逐音断言八小节。4 份 golden 快照恢复为仅保留必要符尾，GP 全量 `155/155` 通过。提交 `00d019c` 并推送 `dev`，构建 `GuitarShell-dev-20261206-2300-00d019c.apk`，`0.2.5-dev.20261206-2300` / `versionCode 146`；未操作真机，未推 `main`、不打 tag、不建 Release。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；涉及布局与横屏时，补 360 宽浅色 / deep、768 / 1280 宽与真机横屏。
- 每个阶段性任务完成立即推送 `dev`，不攒批量；代码完成后跑 `npm run check` 与 GP 引擎全量测试。
- 只在用户明确要求时出 dev 包；未经用户本人真机验收与当轮明确“发布”，不推 `main`、不打 tag、不建 Release。
- 阶段结束把本文件归档为 `docs/archive/0.2.X/CURRENT_TASK-0.2.5-dev-score-layout.md`，再重建新的 `CURRENT_TASK.md`。
