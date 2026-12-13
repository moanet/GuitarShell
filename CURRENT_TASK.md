# CURRENT_TASK-0.3.5-dev-theme-wood-b1-shell

- **状态**：**2026-12-13 立项；任务 1 验证件已完成并经用户本人拍板（底栏几何 A / 调音器渐变改平 / 四枚线性图标 / 乐谱筛选栏并入 bg0 + 控件描边，详见「已定口径」第 8 条）；任务 2「B1 全局 token 落地」已完成并提交 `2dad6ca`（CDP 真实页面全绿、check + 253 单测通过，证据与对比度甄别见后文「执行记录」任务 2）；任务 3「外壳三位置统一 bg0 + 底栏顶线 + 筛选栏描边」已完成并提交 `7365180`（CDP 深/浅×四 Tab 全绿、check + 253 单测通过，证据见后文「执行记录」任务 3 行）；任务 4「底栏线性图标 + 文字 + 主色短杠 A 版」已完成并提交 `6afd4c3`（CDP 深/浅×四 Tab + 320 + 沉浸隐藏全绿、check + 253 单测通过，证据见后文「执行记录」任务 4 行）；任务 6「谱面 token 最小联动」已完成并提交 `31b69eb`（深谱纸 `#1C1409` 与深色 accent 金 `#E8B96A` 同源对齐，浅色砖红 `#C8562A` 按播放页 2026-12-08 例外保留；253 单测 + probe-v4-03 + CDP 12 项全绿，证据见后文「执行记录」任务 6 行）；任务 5「原生壳状态栏 / 导航栏 / 启动屏同步 bg0」已完成并提交 `60dedcc`（MainActivity 系统栏与 splash WebView 背景改 B1 bg0 深 `#171108` / 浅 `#F4F1EA`、styles.xml 冷启动 starting window 改深 bg0、splash.html 背景层同步 bg0/bg1 且品牌装饰色保留；check + Gradle 资源 / Java 编译通过、splash 深 / 浅截图目检协调，系统栏与冷启动真机效果留任务 7 出包由用户本人验收，证据见后文「执行记录」任务 5 行），任务 7 助手侧回归与 dev 包已完成（提交 6012562、包 GuitarShell-dev-20261213-2125-6012562.apk），待装机与用户本人真机验收，详见后文「执行记录」任务 7**。本档由配色讨论（用户上传「木吉他结构图」参考 + token 对比板 + A/B1/B2/C 五套样片，用户拍板 **B1**）与外壳/底栏统一诉求立项。任务 1 为真实 App CDP 注入验证件（`%TEMP%\guitarshell\theme-wood-b1\`，14 张截图，未改源码）；立项文档与上一档归档见提交 `d47f4a4`。
- **基线**：`0.3.5` / `versionCode 156`（2026-12-12 已发布，tag `v0.3.5`，Release `479598492`，asset `870701705`）
- **目标版本**：`0.3.6`（默认末位 +1，**构建前锁定、不预占**；若范围再变按 VERSIONING.md 决定是否进 0.4.x）
- **版本范围（2026-12-13 用户明确，合并发布）**：本档与已归档的上一档 `0.3.5-dev-ui-unify-dial-sound` **同属 `0.3.5` 稳定版之后的 dev 累积，统一随 `0.3.6` 发布**——`0.3.6` 不仅含本档配色/外壳/底栏/原生壳/谱面改动，还包含上一档全部已由用户本人真机验收通过的 dev 改动（任务 1–6 + 齿轮音量 `7f50475`、顶栏去线 `7e5a38f`、节拍器底色 `b1a4f8e`，最新包 `GuitarShell-dev-20261213-1747-b1a4f8e.apk` / code 156）。Release Note 与 CHANGELOG 以 `0.3.5` 为基线，按「新增 / 修复 / 变更」三段覆盖**两阶段**，不得只写本档。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-ui-unify-dial-sound.md](docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-ui-unify-dial-sound.md)（本地归档，`docs/` 被 `.gitignore` 忽略、不入库）
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节；配色讨论稿与对比板在 `%TEMP%\guitarshell\token-compare\`（阶段末清理，权威 B1 色值已抄录到本档[附录 A](#附录-a-b1-讨论稿色值落地前-cdp-实测微调)，不依赖 TEMP）。

> `docs/GP_AUDIO_ISSUES.md` 已于 2026-12-12 冻结，只作历史口径参考；新的音频改动另起任务档，并把口径写进本文件。

## 本档目标

把讨论拍板的一组「木色主题 + 外壳统一 + 底栏导航升级」落地，共五件事：① 全局主题 token 切换到 **B1 参考式双强调**（深色木铜金 + 蜂蜜金、浅色玫瑰木棕 + 近白卡），全套 `--*-rgb` 与派生值同步，**保留语义色与调音器红色指针**；② 三位置外壳（顶栏 logo 栏 / 中间页面宿主 / 底栏）底色统一到 `--bg0`，不再用不同颜色区分位置——顶栏维持无下边框，**底栏恢复顶部 1px `--line` 细线**作为唯一通栏分隔，页面内卡片仍保留 surface 填充 + 圆角描边分层；③ 底栏由「纯文字 + 16×2 居中短横」升级为「线性图标 + 文字 + 主色短杠」，几何先出真实 App CDP 对比图拍板；④ 原生壳状态栏 / 导航栏 / 启动屏同步 `--bg0`，消除真机系统栏色差带；⑤ 谱面 token 最小联动（`--score-paper` + `tab-render-svg.js` 的 `THEMES.surface` + 深色 accent 金）。横屏双轨 / 连音线专项**不进本档**，仍在 [TASK.md](TASK.md) §4 单独登记、单独开档；五线 / 音符整体暖化与浅色砖红 `#C8562A` 留播放页 / 横屏专项。

**推进顺序**：任务 1 验证件（真实 App CDP 注入对比图，不改主代码）先行拍板 → 任务 2 全局 token → 任务 3 外壳底色 → 任务 4 底栏图标短杠 → 任务 5 原生壳 → 任务 6 谱面联动 → 任务 7 回归 + dev 包真机验收。代码按任务完成即推 `dev`，不攒批量；UI 改动跑 360×900/deep 固定组回归，因触及主题 token / 外壳 / 原生壳升级深 + 浅 × 四 Tab + 320 边界；出 dev 包后由用户本人真机验收，未当轮明确「发布」不推 main / 不打 tag / 不建 Release。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 1 | 验证件先行（不改主代码）：真实 App CDP 注入 B1 + 外壳统一 + 底栏图标短杠对比图 | P0 | 动主代码前由用户在**真实 App DOM** 上拍板图标 / 短杠几何与外壳范围，避免返工；不直接照搬 mock 像素 | 深/浅×四 Tab 整页 + 底栏几何/筛选栏/红指针的真实 App CDP 注入对比图，用户拍板图标、短杠几何与外壳范围后才动主代码。 | 已完成（`ae514c6`） |
| 2 | B1 全局主题 token 落地（含全套 rgb / 派生，保留语义色与红指针） | P0 | 深 / 浅两套主题切到附录 A 的 B1 值，所有 `rgba(var(--x-rgb),α)` 同步，语义色不被木色带偏 | 深/浅 token computed 与附录 A 一致、全套 rgb/派生同步；红指针与语义色不变；check + 253 单测过。 | 已完成（`2dad6ca`，文档 `58cb7c6`） |
| 3 | 外壳三位置统一 `--bg0` + 底栏恢复 1px 顶线 | P1 | 顶栏 / 页面宿主 / 底栏同色，消除通栏色块差；仅底栏一条细线分隔，卡片层次靠 surface + 描边 | header/宿主/tabbar 同 bg0、仅底栏 1px 顶线；调音器渐变改平、筛选栏并入 bg0 且搜索/排序控件有描边；深/浅×四 Tab 截图核对。 | 已完成（`7365180`，文档 `aaa90db`） |
| 4 | 底栏导航升级为线性图标 + 文字 + 主色短杠 | P1 | 四 Tab 有统一线性图标，选中主色 + 短杠，几何按任务 1 拍板，不破坏既有切换 / 全屏隐藏 / 安全区 | 四枚线性图标 + 文字 + 主色短杠 A 版；320 宽不溢出、沉浸隐藏/恢复正常；深/浅 CDP 计算样式全过。 | 已完成（`6afd4c3`，文档 `5f3411f`） |
| 5 | 原生壳状态栏 / 导航栏 / 启动屏同步 `--bg0`（用户明确纳入） | P1 | 真机顶部系统栏与 logo 栏、底部系统导航栏与 tabbar 同色，冷启动无跳色，深浅图标明暗正确 | 系统栏/导航栏/启动屏同步 B1 bg0、深浅图标明暗正确；真机无色差带与台阶、冷启动无跳色（助手编译/截图不算真机验收）。 | 代码已完成（`60dedcc`/`6012562`），真机待任务 7 验收 |
| 6 | 谱面 token 最小联动：谱纸底 + 深色 accent 金（用户明确纳入） | P1 | 谱面纸色与 B1 同源，深主题强调金对齐；不碰五线 / 音符整体配色与渲染算法 | 深谱纸 #1C1409 + 金播放头、浅白纸 + 砖红播放头；播放跟随/滚动/双轨不回归，253 单测过。 | 已完成（`31b69eb`，文档 `28c9d3a`），双轨真机待验 |
| 7 | 全量回归 + dev 包真机验收 + 0.3.6 合并发布口径 | P0 | 深 / 浅 × 四 Tab + 320 回归通过，出 dev 包由用户本人验收；发布时两阶段内容都进 0.3.6 | 深/浅×四 Tab + 320 + 谱面 393dp 回归全过；出 dev 包交用户本人真机验收；未当轮明确「发布」不推 main/tag/Release。 | 进行中：助手侧回归 + dev 包已完成（`6012562` / `2125-6012562`），待装机真机验收 |

> 规则：一行一个可独立验收的任务；验收列只写一两句可观察现象 / 关键断言（不写「优化一下」「看着顺」），状态列只写简短结论 + 提交 hash；**完整验收标准原文与完成证据（CDP 断言 / 对比度 / 截图清单 / 踩坑 / 真机结论）统一放表后「执行记录」章节，不塞进表格单元格**。

## 已定口径

1. **（2026-12-13，方向）** 选 **B1 参考式双强调**，不选 A / B2 / C；浅色卡片用「近白卡浮起 + 灰米描边」（`surface-deep #FBF8F1` / `line #E2DDD2` / `line-strong #CFC6B4`），不用暖卡略深于纸底。
2. **（2026-12-13，红指针硬约束）** 调音器红色指针保持不变：`--tuner-needle: var(--danger)`（`css/layout.css` 约 L177），B1 不覆盖 `--danger` / `--success` / `--tuner-needle` / `--tuner-needle-shadow`；调准变绿、停止按钮与音高偏差提示的语义红一并保留，不被木色带偏。
3. **（2026-12-13，外壳三位置同色）** 顶栏 logo 栏 / 中间页面宿主 / 底栏统一到 `--bg0`，不再用不同颜色区分位置；顶栏维持无下边框，底栏恢复 1px `--line` 顶线作为唯一通栏分隔；页面内卡片仍保留 surface 填充 + 圆角描边分层（用户确认此理解一致）。
4. **（2026-12-13，底栏导航）** 吸收对比板样片的「线性图标 + 文字 + 主色短杠」；先在真实 App 出 CDP 对比图、由用户拍板图标选型与短杠几何（跟文字居中 vs 贴底），不直接照搬 mock 像素。
5. **（2026-12-13，范围）** 原生壳与谱面 token 联动**纳入本阶段**；谱面只同步谱纸底 + 深色 accent 金，五线 / 音符整体暖化与浅色砖红留播放页 / 横屏专项。
6. **（2026-12-13，版本与合并发布）** 阶段独立、目标 `0.3.6`（构建前锁定、不预占）；**0.3.6 合并包含已验收的 `0.3.5-dev-ui-unify-dial-sound` 档全部 dev 改动**（任务 1–6 + `7f50475` / `7e5a38f` / `b1a4f8e`，最新包 1747）；Release Note 以 `0.3.5` 为基线、三段覆盖两阶段；横屏专项仍按 [TASK.md](TASK.md) §4 单独开档，不并入本档。
7. **（2026-12-13，流程）** 验证件先行、未拍板不改主代码；每完成一个任务立即提交并推 `dev`，不攒批量；UI 回归 360×900/deep 固定组起步，触及主题 token / 外壳 / 原生壳升级深 + 浅 × 四 Tab + 320；出 dev 包后由用户本人真机验收，未当轮明确「发布」不推 main / 不打 tag / 不建 Release。
8. **（2026-12-13，任务 1 拍板结论，任务 2–4 落地依据）** ① **底栏几何选 A**：四枚线性图标（乐谱音符 / 节拍器 / 调音器音叉 / 记录柱状图，`viewBox="0 0 24 24"`、`fill=none`、`stroke=currentColor`、`stroke-width=1.8`、圆头圆角），图标 21×21 在上、文字 11.5px/600 在下（选中 800、`--heading`），短杠 22×3 圆角 2、`--primary`，绝对定位 `left:50%;bottom:-11px;transform:translateX(-50%)` 浮于文字下方、贴近底栏下缘；tabbar `padding:8px 12px calc(13px + env(safe-area-inset-bottom))`；不采用 B（短杠贴最底 `bottom:0`）/ C（图标文字横向一排）。② **调音器宿主渐变改平**：`js/components/tuner.js` `:host`（约 L63）的 `linear-gradient(180deg,var(--bg2),var(--bg0))` 改为纯 `var(--bg0)`。③ **乐谱库筛选栏并入外壳统一**：`js/components/sheet-reader.js` `.filter-bar`（约 L95）背景由 `var(--surface-deep)` 改 `var(--bg0)`（与 logo 栏同色、消除近白亮条）；`.search-inp`（约 L112）与 `.sort-btn`（约 L118）默认边框由 `1px solid transparent` 改 `1px solid var(--line-strong)`（深 `#543D1B` / 浅 `#CFC6B4`，与既有 `.tag-chip` L154 / `.manage-btn` L158 描边统一，**深/浅都加**），`:focus` 与 `.sort-btn[aria-expanded="true"]` 仍为 `var(--primary)`；标签胶囊与管理按钮本就有 `--line-strong` 边框，不动。④ 红指针与语义色在注入验证中确认保留（见任务 1 状态证据），落地时继续显式排除 `--danger` / `--success` / `--tuner-needle`。⑤ 浅色「全部」选中态偏柔（`rgba(var(--primary-rgb),.20)` 叠近白呈灰棕）留任务 2 对比度实测校准。

## 技术落点

**任务 1（验证件）**

- 真实 App 静态服务 + CDP 注入截图，临时目录 `%TEMP%\guitarshell\theme-wood-b1\`（任务结束清理）；可复用 `%TEMP%\guitarshell\token-compare\shot-preview.mjs` 的 CDP 范式（Edge headless、端口、DSF2、元素 clip + `captureBeyondViewport`）与 `build-preview.mjs` 的 B1 色值；旧 `ui-unify-dial/serve.mjs` 端口可能已失效，需重启或新起。
- 注入方式：页面加载后向 `document.documentElement` 写入 B1 变量覆盖（或注入一段 `<style>` 覆盖 `:root` / `[data-theme]`），不改磁盘源码；底栏图标 / 短杠候选同样以注入 DOM + CSS 实现，截图后丢弃。

**任务 2（全局 token）**

- `css/layout.css`：深色 token 块（`:root, html[data-theme="deep"]`，约 L4–9 起）、浅色块（`html[data-theme="light"]`，约 L94–98 起）；调音器指针 `--tuner-needle-width/left/needle/shadow` 约 L175–179（**不动**）。
- `--*-rgb` 同步映射见附录 A 末；`card-bg` / `mask` / `shadow-color` / `page-glow-primary` 等非 hex 派生值按附录 A 同步。

**任务 3（外壳底色）**

- `css/layout.css`：`.app-header` 约 L204–215（现 `background:var(--surface-deep)`、`border-bottom:0`）、`.app-tabbar` 约 L257–263（现 `--surface-deep`、`padding` 含安全区、当前无顶线）、`.view-section` 约 L308–311。
- 调音器宿主渐变在 `js/components/tuner.js` 的 `:host`（`--bg2→--bg0`）；乐谱库 `.filter-bar` 在 `js/components/sheet-reader.js` 内联样式；节拍器宿主已在 `b1a4f8e` 改平 `--bg0`（`js/components/metronome.js`），记录页宿主为 `--bg0`（`js/components/practice-log.js`）。

**任务 4（底栏图标短杠）**

- `index.html` 约 L67–72：`<nav class="app-tabbar tabs">` 内 4 个 `<button class="tab-btn" data-target="view-reader|view-metronome|view-tuner|view-log">`，现仅文字、无图标。
- `js/main.js` 约 L13–46：`querySelectorAll('.tab-btn')` 切 active，不注入图标（图标需在 HTML 或本任务新增渲染）。
- `css/layout.css`：`.tab-btn` 约 L273–286（透明底、`--muted` 14px/500；`.active` 透明底、`--heading` 700）、`.tab-btn::before` 约 L290–294（`content:'';order:1;flex:none;width:16px;height:2px;margin-top:3px;border-radius:1px;background:var(--primary);visibility:hidden`，`.active::before` 可见，作为 flex 子项随文字居中）。
- 全屏隐藏：阅读沉浸 `reader-immersive` 与 GP-lite 播放页对 `.app-tabbar` 的 `display:none` 规则，改动后必须回归。

**任务 5（原生壳）**

- `android/app/src/main/java/com/guitarshell/ThemeBarsPlugin.java`（状态栏 / 导航栏颜色与图标明暗）、`MainActivity.java`、`android/app/src/main/res/values/styles.xml`、`res/layout/activity_main.xml`、`android/app/src/main/assets/splash.html`；`android/app/build/intermediates/assets/{debug,release}/splash.html` 为构建产物，不手改。

**任务 6（谱面）**

- `gp-lite/engine/proto/tab-render-svg.js`：`const THEMES` L15 起，浅 `surface:'#ffffff'` L17、深 `surface:'#171411'` L33；`surface` 用于谱纸底 rect（L72）、播放头 / 标签衬底等（L192/L200/L1062/L1215）。
- `css/layout.css` 的 `--score-paper`（现深 `#171411` / 浅 `#FFFFFF`，F1 引入）；`gp-lite/player.template.html` 经 `npm run build:gp-lite` 生成 `player.html`，不手改产物。

## 风险与回退

- **全局 token 高影响面**：B1 改的是全套底色 / 线 / 文字 / 强调，四 Tab + 弹层 + 图表 + 谱面 + 原生壳都受影响；严格按「任务 1 注入预览 → 任务 2 只改 token 不碰结构」推进，token 改动可按 `css/layout.css` 单文件 revert。
- **三位置同 bg0 后的分层风险**：原靠 `surface-deep` 与 `bg0` 色差分层的位置（调音器弱色差、乐谱筛选栏、弹层、底栏）可能糊；任务 3 必须逐 Tab 截图核对卡片描边 / 阴影是否补足，必要时微调 `surface-raised` / `--line`，**不回退到通栏色块**。
- **底栏加图标改变高度与布局**：320 宽、安全区、全屏隐藏、热区都要回归；图标风格不统一会显乱，优先复用现有线性图标系统，不新造一套。
- **原生壳与 Web 必须同源**：系统栏色值若与 Web `--bg0` 不一致，真机必出色差带；ThemeBars 对深 / 浅主题切换的监听需真机实测。
- **谱面同源与耦合**：`THEMES.surface` 必须与 `--score-paper` 同源，否则播放页 / 谱纸框回归；本档不碰渲染算法与五线颜色，避免与横屏专项（`tab-layout.js` / `score-viewport.js` / 播放页横屏媒体查询）耦合。
- **红指针 / 语义色硬约束**：token 批量替换若全量覆盖会误伤 `danger` / `success` / `--tuner-needle`，必须显式排除并加 CDP 断言（任务 2 验收③）。
- **合并发布口径**：0.3.6 含上一档，CHANGELOG / Release Note 不能只写本档；发布前确认两阶段提交都在 `dev` 历史、装机包为最新，避免漏带 `7f50475` / `7e5a38f` / `b1a4f8e`。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改；`lab/audio-lab.html` 由 `npm run build:audio-lab` 生成，不手改。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；**本档触及主题 token、外壳、底栏、原生壳**，升级到深 + 浅 × 四 Tab（含弹层 / 乐谱 / 图表 / 底栏 / 原生壳 / 谱面）+ 320 宽边界，切节拍器 / 调音器 / 记录 / 乐谱四 Tab 截图核对；谱面相关按真机宽度 `393dp` 出样张，不用窄画布判断观感。
- 提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（当前基线 **253 项**）必须通过。
- 每完成一个任务立即推 `dev`，不攒批量；只在用户明确要求时出 dev 包；未经用户本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- **0.3.6 合并发布**：发布时 CHANGELOG `[Unreleased]` 与 GitHub Release Note 以 `0.3.5` 为基线，按「新增 / 修复 / 变更」三段覆盖 `0.3.5-dev-ui-unify-dial-sound`（任务 1–6 + 三修复）与本档（B1 主题 / 外壳统一 / 底栏图标短杠 / 原生壳 / 谱面联动）；Release 标题统一 `vX.Y.Z`（如 `v0.3.6`），不加副标题或描述，note 不放验收情况、测试结果或 APK 校验信息；GitHub 操作固定走 API、网页用 Edge。
- 本档全部完成并发布后，按 TASK.md 规则 15 归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-theme-wood-b1-shell.md` 并重建空的 `CURRENT_TASK.md`；横屏专项在其后单独开档。

## 执行记录（任务 1–7 验收证据）

> 阶段任务表只保留精炼验收要点与状态摘要；本节按任务承载**验收标准原文**与**完成证据原文**（CDP 断言、对比度、截图清单、踩坑、真机待验项等），随任务完成追加，真机验收结论在任务 7 补记。

### 任务 1 · 验证件先行（不改主代码）：真实 App CDP 注入 B1 + 外壳统一 + 底栏图标短杠对比图

- **验收标准（立项原文）**：① 起 dev 静态服务，用 CDP 向真实页面注入 B1 token 与外壳 / 底栏候选样式，出深 / 浅 × 四 Tab（乐谱 / 节拍器 / 调音器 / 记录）整页截图；② 外壳三位置同 `--bg0` + 底栏 1px 顶线效果，含乐谱库搜索筛选栏是否随 header 改色、调音器宿主 `--bg2→--bg0` 渐变是否改平的对照；③ 底栏「图标 + 文字 + 短杠」2–3 个几何方案（短杠跟文字居中 vs 贴底栏下缘；4 个线性图标选型，复用现有图标风格）；④ 原生壳系统栏色差模拟条 + 谱面纸色联动预览 + 调音器红指针保持不变对照；⑤ 截图 / 探针放 `%TEMP%\guitarshell\theme-wood-b1\`，不污染 `dist/` 与正式目录；⑥ 用户拍板结论写回本档「已定口径」后才进任务 2–6
- **完成证据（状态原文）**：**已完成（2026-12-13）**：真实 App CDP 注入出深/浅×四 Tab 整页 8 张 + 底栏三几何特写 3 张 + 乐谱筛选栏特写 2 张 + 现状对照 1 张（共 14 张，`%TEMP%\guitarshell\theme-wood-b1\shots\`）；用户拍板几何 A、调音器改平、四枚图标、filter-bar 并入 bg0 + 搜索框/下拉 `--line-strong` 描边（深/浅统一），见口径 8；红指针计算色断言通过（深 `rgb(181,74,66)` / 浅 `rgb(166,62,54)`），四宿主背景统一 `rgb(23,17,8)` / `rgb(244,241,234)`

### 任务 2 · B1 全局主题 token 落地（含全套 rgb / 派生，保留语义色与红指针）

- **验收标准（立项原文）**：① `css/layout.css` 深 / 浅 token 块按附录 A 替换，CDP 枚举关键 token 计算值与附录 A 一致；② 同步 `RGB_MAP` 派生：`bg1-rgb←bg1`、`bg2-rgb←bg2`、`deep-rgb←surface-deep`（命名特殊）、`primary-rgb←primary`、`accent-rgb←accent`、`secondary-rgb←secondary`、`heading-rgb←heading`、`txt-rgb←txt`、`muted-rgb←muted`、`danger-rgb←danger`、`success-rgb←success`、`shadow-rgb←shadow-color` 的 rgb 部分；③ **显式不覆盖** `--danger` / `--success` / `--tuner-needle` / `--tuner-needle-shadow`（红指针与语义色保留），CDP 断言调音器指针仍为 `--danger` 红、调准变 `--success` 绿、停止钮 / 音高提示语义红不变；④ 对比度实测：正文 ≥4.5:1、大字 / 图标 ≥3:1，深色 `muted` 11px 与 1px 线可读性不达标则微调并记录；⑤ `npm run check` + 253 单测过；⑥ 不新增 token 命名，沿用现有变量名只改值 / 补 rgb
- **完成证据（状态原文）**：**已完成（2026-12-13，代码提交 `2dad6ca`，文档随本提交）**：① `css/layout.css` 深/浅两块全套 B1 token 落地（深：bg0 `#171108`、surface-deep `#221809`、surface-raised `#2C2110`、line `#3A2B14`、line-strong `#543D1B`、primary `#C98F4E`、accent `#E8B96A`、heading `#F7EBD2`、txt `#EBDFC6`、muted `#B39A72`、on-primary `#241705`；浅：bg0 `#F4F1EA`、surface-deep `#FBF8F1`、surface-raised `#FCFAF4`、line `#E2DDD2`、line-strong `#CFC6B4`、primary `#5E4032`、accent `#B07E35`、heading/txt `#262320`、muted `#6C655B`、on-primary `#FFFDF9`），全套 `--*-rgb` 与 card-bg / mask / shadow-color / page-glow 派生同步，未新增变量名；② CDP 真实页面（8123 静态服务、加载改后源码而非注入）枚举深/浅各 15 项关键 token computed 与附录 A 全一致，全量字面量 token 与源码块一致（深色 7 个 `var()` 旧名别名 `--bg-base/--bg-panel/--txt-main/--cyan/--amber/--green/--red` 由基础 token 解析，不计差异）；③ 语义色与红指针保留：实测指针深 `rgb(181,74,66)`=`#B54A42`、浅 `rgb(166,62,54)`=`#A63E36`（4px、opacity 1、block），`.needle.in-tune` 禁用 background 0.2s 过渡后变绿深 `rgb(107,142,35)`=`#6B8E23`、浅 `rgb(80,110,27)`=`#506E1B`；停止钮 `.btn-toggle.stop` 与音高偏差提示均引用未改的 `--danger`，变量层保证不变；④ 对比度（WCAG 2.1）文字/图标/指针全达标——深：正文 14.20、标题 15.86、muted 6.95（on 卡 6.47）、txt-soft 10.89、primary 6.72、主按钮字 6.27、accent 10.34、danger 3.59、danger-text 7.24、success 4.93；浅：正文/标题 13.86、muted 5.10（on 卡 5.42）、txt-soft 6.69、primary 8.25、主按钮字 9.16、accent 3.17（图标阈值）、accent-text 8.25、danger 5.53、danger-text 7.00、success 5.19、on-danger 5.15、on-success 4.83；3 项脚本 FAIL 经甄别均非 B1 引入的可读性回归，按「记录 + 不擅改已拍板色值」处理：(a) 深/浅 `line-strong` 按「线压 bg0」算 1.84/1.50 属评估方向误用——该变量在仓内主要作 1px 控件描边（on surface 约 1.6:1，低于 WCAG 1.4.11 严格 3:1，但控件另有 surface 填充 + 文字/图标多重识别）与取消/关闭按钮实心底（其上文字对比深约 7.7–8.6、浅约 9.2，达标），且深 `#543D1B`/浅 `#CFC6B4` 已在任务 1 真实 App CDP 截图由用户拍板（含浅色搜索框/下拉描边明确「可以」），不擅自加深，记为已知辅助边界项留任务 7 真机目视复核；弱分隔 `--line` 深 1.37/浅 1.20 为刻意弱化的装饰线；(b) 深 `on-danger` 4.31（`#F3E8D6` on `#B54A42`，差 0.19）为既有语义红组合，B1 按硬约束未覆盖 danger 故保留旧值，浅色 5.15 达标，记为既有项、不在本档改语义色；⑤ `npm run check` 通过（46 JS、SW 缓存一致），重建 `gp-lite/player.html` 后全量 253 单测通过（`sheet-u1-tokens` 7/7；player.html 已随 `2dad6ca` 提交，editor.html 重建后与 HEAD 无实质 diff、未提交）；⑥ 节拍器底色回归核查：host 仍为 `--bg0`（深 `rgb(23,17,8)`/浅 `rgb(244,241,234)`）、三栏 `.info-cell` 仍为 `--surface-deep`（深 `rgb(34,24,9)`/浅 `rgb(251,248,241)`），与 `b1a4f8e` 验收口径一致（host 平 bg0、信息卡靠底色差分层），reader/log host 同为 bg0，tuner 仍为 `--bg2→--bg0` 渐变待任务 3 改平；header/tabbar 当前仍为 `--surface-deep`（深 `rgb(34,24,9)`/浅 `rgb(251,248,241)`），属任务 3 待改的预期中间态、非遗漏；⑦ `--score-paper` 深色暂留 `#171411`（与 `tab-render-svg.js` `THEMES.dark.surface` 同源耦合，先改会造成播放页中间色差），按计划随任务 6 一并改为 `#1C1409` 并同步 THEMES

### 任务 3 · 外壳三位置统一 `--bg0` + 底栏恢复 1px 顶线

- **验收标准（立项原文）**：① `.app-header` / `.app-tabbar` 背景由 `--surface-deep` 改 `--bg0`，CDP 断言 header / 宿主 / tabbar 三者计算背景同为 `--bg0`（深 `rgb(23,17,8)` / 浅 `rgb(244,241,234)`）；② header 维持 `border-bottom:0`（沿用 `7e5a38f`），tabbar 恢复 `border-top:1px solid var(--line)`（0.3.5 F2 曾去线，本档按用户最新拍板加回，作为唯一通栏分隔）；③ 页面宿主统一：乐谱 / 记录 / 节拍器已平 `--bg0`，**调音器 `--bg2→--bg0` 渐变按口径 8② 改平为纯 `--bg0`**；**乐谱库 `.filter-bar` 按口径 8③ 改 `--bg0`，且搜索框 / 排序钮加 `--line-strong` 描边（深/浅统一）**；④ 页面内卡片（节拍器信息卡 / 设置·TAP / 记录卡 / 调音器仪表卡 / 各弹层）surface 填充 + 圆角描边不动，截图确认层次不糊；⑤ 320 宽与安全区不塌，与任务 4 底栏同屏不挤；⑥ 深 / 浅 × 四 Tab 截图 + 计算样式复核
- **完成证据（状态原文）**：**已完成（2026-12-13，代码提交 `7365180`，文档随本提交）**：① `css/layout.css` 的 `.app-header`/`.app-tabbar` 背景 `--surface-deep`→`--bg0`（深 `rgb(23,17,8)`/浅 `rgb(244,241,234)`），header 维持 `border-bottom:0`，tabbar 恢复 `border-top:1px solid var(--line)`（深 `rgb(58,43,20)`/浅 `rgb(226,221,210)`）作唯一通栏分隔；② `js/components/tuner.js` `:host` 背景 `linear-gradient(180deg,var(--bg2),var(--bg0))` 改平为纯 `var(--bg0)`（CDP `backgroundImage=none`）；③ `js/components/sheet-reader.js` `.filter-bar` 背景→`--bg0`，`.search-inp`/`.sort-btn` 默认边框 `transparent`→`1px solid var(--line-strong)`（深 `rgb(84,61,27)`/浅 `rgb(207,198,180)`），`:focus`/`[aria-expanded=true]` 仍为 `--primary`；④ CDP 真实页面（`verify-shell.mjs`，8123 源码、端口 9422）深/浅×四 Tab 断言全过：header/tabbar/四宿主（reader/metronome/tuner/log）computed 背景全等于 bg0、tabbar 顶线 1px solid line、header 下边框 0px、tuner 无渐变、filter-bar bg0、搜索/排序控件描边 line-strong；⑤ 深/浅×四 Tab 共 8 张截图目检：三位置同色无割裂、底栏淡线克制、浅色搜索框/下拉描边清晰解决「分不清」、调音器红指针保留、页面内卡片（信息卡/谱卡/仪表卡/按钮）surface 填充+描边层次不糊；⑥ `npm run check` 过（46 JS、SW 一致）、全量 253 单测过；⑦ 320 宽与安全区留待任务 4 底栏同屏一并验；底栏顶线为刻意弱化的 `--line`（深/浅压 bg0 对比约 1.37/1.20），真机若觉过淡再反馈加深，不擅改已拍板色值

### 任务 4 · 底栏导航升级为线性图标 + 文字 + 主色短杠

- **验收标准（立项原文）**：① `index.html` 约 L67–72 四个 `.tab-btn` 内加线性 SVG 图标（乐谱 / 节拍器 / 调音器 / 记录，21–22px、描边风格与现有图标一致），图标直接写 HTML 或由 `js/main.js` 渲染二选一、全仓一致；② `js/main.js` 约 L13–46 的 tab 切换同步 active 图标态，不改变切换逻辑；③ `css/layout.css` `.tab-btn`（约 L273–286）改图标 + 文字纵向排列，`.tab-btn.active` 用 `--heading`/`--primary`，`::before` 短横（约 L290–294，现 16×2 随文字居中）按**口径 8① 的 A 版几何**改为 22×3 / 圆角 2、绝对定位浮于文字下方贴近底栏下缘（`bottom:-11px`），图标 21×21、文字 11.5px；④ 热区 ≥44px、`env(safe-area-inset-bottom)` 保留、320 宽四格单行不溢出、阅读全屏 / GP-lite 播放页隐藏底栏与返回恢复逻辑不变；⑤ 深 / 浅截图 + CDP 计算样式，切 Tab / 全屏沉浸 / 底部弹层不冲突
- **完成证据（状态原文）**：**已完成（2026-12-13，代码提交 `6afd4c3`，文档随本提交）**：① `index.html` 四个 `.tab-btn` 内联 21px 线性 SVG（乐谱音符 / 节拍器 / 调音器音叉 / 记录柱状图，viewBox `0 0 24 24`、fill none、stroke currentColor、stroke-width 1.8、round 线帽拐角）+ `.tab-label` 文字，图标 currentColor 随按钮色自动变色，纯静态 HTML 不依赖 JS 注入，`main.js` 仅切 `.active` 类、无需改；② `css/layout.css` 按口径 8① A 版落地：`.app-tabbar` flex/align-stretch/gap0、padding `8px 12px calc(13px + env(safe-area-inset-bottom,0px))`，`.tab-btn` 纵向 column/align-center/justify-flex-start/gap3/padding0、文字 11.5px/600、选中 `.active` 用 `--heading` 加粗 800，新增 `.tab-ico` 21×21；`::before` 由旧 16×2 流内短横（order:1/margin-top）改为 22×3、圆角 2、`--primary`、绝对定位 `left:50%;bottom:-11px;transform:translateX(-50%)` 浮于按钮下缘（落在 tabbar 13px 底部内边距区内、距视口底约 2px），未选中 visibility:hidden 不占流；窄屏 media 由 `.tabs{gap:6px}` 改为 `.app-tabbar{gap:0}` 消除同特异性覆盖；③ 保留 `.tab-btn::after` 外扩 4px 热区、`body.reader-immersive .app-tabbar{display:none}` 全屏隐藏、safe-area 适配、focus-visible 描边；④ CDP 真实页面（`verify-tabbar.mjs`，8123 源码、端口 9423）深/浅×四 Tab 断言全过（ALL TABBAR CHECKS PASSED）：bar flex/stretch/gap0/padding 8·12·13/bg0/顶线 line，四枚图标 21×21+viewBox+stroke 解析=按钮色、标签文字正确、图标底与文字顶间距 3px、::after 热区存在，选中 heading/800 + 短杠 visible 22×3 r2 primary bottom-11，非选中 muted/600 + 短杠 hidden，逐 Tab 点击 active 转移正确且其余三杠全隐藏，320 宽四格等宽 74px、标签不换行不溢出、无横向滚动，reader-immersive 时 display:none、退出恢复 flex；⑤ 深/浅×四 Tab 整页 8 张 + 底栏特写 2 张 + 320 截图 2 张目检：四枚线性图标风格统一、选中亮金/近黑加粗 + 主色短杠贴下缘、未选中 muted 无杠，与 B1 木色主题及三位置统一底色融合；⑥ `npm run check` 过（46 JS、SW 一致）、全量 253 单测过；⑦ 底部弹层冲突留任务 7 真机/回归一并复核（CDP 已覆盖沉浸隐藏）

### 任务 5 · 原生壳状态栏 / 导航栏 / 启动屏同步 `--bg0`（用户明确纳入）

- **验收标准（立项原文）**：① 同步 `ThemeBarsPlugin.java`（状态栏 / 导航栏底色与图标明暗）、`android/app/src/main/res/values/styles.xml`（启动主题 / 状态栏底色）、`MainActivity.java`（window 背景 / 系统栏）、`res/layout/activity_main.xml`、`android/app/src/main/assets/splash.html` 与 splash WebView 背景（`android/app/build/intermediates/...` 为构建产物，不手改）；② 深 / 浅主题切换时系统栏跟随 B1 `--bg0`（深 `#171108` / 浅 `#F4F1EA`），浅底深图标、深底浅图标；③ 真机（用户本人）核对顶部无系统栏色差带 / 台阶、底部导航栏与 tabbar 同色、冷启动 splash→主界面无跳色；④ 不影响 BackGuard / KeepAwake / Orientation / GalleryPicker 等既有插件；⑤ 助手 CDP / 截图 / 日志不算真机验收，最终以用户本人真机为准
- **完成证据（状态原文）**：**已完成（2026-12-13，代码提交 `60dedcc`，文档随本提交）**：① 先核实验收①列出的 5 处中 `ThemeBarsPlugin.java`（仅 `setTheme` 转发给 MainActivity、无颜色常量）与 `res/layout/activity_main.xml`（仅全屏 WebView、无背景色）零改动，实际改 3 个文件；② `MainActivity.java` `applyThemeSystemBars` 系统栏色由旧 `#181512/#F8F2E8`（rgb 24,21,18 / 248,242,232）改为 B1 bg0 深 `#171108`（rgb 23,17,8）/ 浅 `#F4F1EA`（rgb 244,241,234），状态栏 + 导航栏同色，浅底深图标 / 深底浅图标 flags（L150–162）与 `setNavigationBarContrastEnforced(false)` 不变；`showSplashOverlay` 的 splash WebView 原生背景同步同色，避免 splash.html 加载前露旧色；③ `styles.xml` 中 MainActivity 实际使用的 `AppTheme.NoActionBarLaunch`（parent Theme.SplashScreen，Manifest L16）冷启动 starting window 的 `windowBackground` / `background` 由 `#181512` 改 `#171108`（默认 deep，与 `readStoredTheme` 默认 THEME_DEEP 一致）；`AppTheme`（application 默认、被 Activity 主题覆盖）与 `NoActionBar`（`android:background=@null` 透明、由 WebView 填充）不动；④ `splash.html` 深 / 浅两套背景层变量同步 B1——深 `--icon-bg` 与 `--bg2` = `#171108`（bg0：body 兜底、.phone 渐变末端、徽章凹底）、`--panel` = `#211809`（bg1：.phone 渐变顶端），浅 `--icon-bg` 与 `--bg2` = `#F4F1EA`（bg0）、`--panel` = `#FCFAF4`（bg1）；蜗牛 / 轨道 / 脉冲 / 文字等品牌装饰色（深 `#A46B40/#D99E6A/#FBEACE`、浅 `#8F552C/#C7863F` 等）与几何 / 时长 / 动画 / 结构全部保留，仅换背景层；⑤ 验证：`npm run check` 过（46 JS、SW 一致、dist 规范），Gradle `:app:processDebugResources`（AAPT2 校验 styles.xml / Manifest；过程中发现并修正 XML 注释内非法双连字符 `--`）+ `:app:compileDebugJavaWithJavac`（MainActivity 编译）BUILD SUCCESSFUL（仅既有 deprecation 提示），Edge headless 393×900 截 `%TEMP%/guitarshell/theme-wood-b1/shots/task5-splash-deep.png` 与 `task5-splash-light.png` 目检两版背景均落 B1 bg0 系、装饰色协调无冲突；⑥ 已知机制局限（留任务 7 真机由用户本人核对）：静态 launch 主题无法读 SharedPreferences 主题偏好，浅色用户冷启动最前几帧 starting window 仍为固定深 bg0，随后由 `gs_theme=light` 的浅色 splash WebView 覆盖（旧版固定 `#181512` 同样存在此现象）；运行时深 / 浅切换系统栏跟随、底部系统导航栏与 tabbar 同色、冷启动 splash→主界面无跳色均以任务 7 出包后用户本人真机验收为准，助手 CDP / 截图 / 编译不算真机验收；⑦ BackGuard / KeepAwake / Orientation / GalleryPicker / ShareCard / SaveBackup 等插件注册与逻辑未触碰

### 任务 6 · 谱面 token 最小联动：谱纸底 + 深色 accent 金（用户明确纳入）

- **验收标准（立项原文）**：① `--score-paper`（深 `#1C1409` / 浅 `#FFFFFF`，见附录 A）与 `gp-lite/engine/proto/tab-render-svg.js` 的 `THEMES`（L15 起，浅 `surface #ffffff` L17 / 深 `#171411` L33）同步为 B1 谱纸底，二者同源一致；② 深主题谱面强调（播放头 / 当前行 / 谱面 accent 金）随 B1 `--accent #E8B96A` / `--primary #C98F4E` 对齐；③ **本档不做**五线 / 音符整体暖化、不改浅色砖红 `#C8562A`（留播放页 / 横屏专项）；④ `gp-lite/player.html`、`editor.html` 由 `npm run build:gp-lite` 生成，不手改；⑤ 深 / 浅谱面截图确认纸底与 App `--bg0` 层次正确（深谱纸略亮于底、浅谱纸纯白浮于米纸底），播放跟随坐标 / 滚动 / 双轨不回归，253 单测（含谱面渲染断言）过
- **完成证据（状态原文）**：**已完成（2026-12-13，代码提交 `31b69eb`，文档随本提交）**：① `css/layout.css` 深色 `--score-paper` 由 `#171411` 改 `#1C1409`，与 `tab-render-svg.js` 的 `THEMES.dark.surface` 同源（深谱纸略亮于 bg0 `#171108`）；② `THEMES.dark.accent` 由 `#D99E6A` 改 `#E8B96A`，与播放页动态播放头 `var(--playhead)=var(--accent)`（深色注入 `#E8B96A`）同源，静态 SVG 播放头 / 当前行 / 导航记号与动态播放头无色差；`THEMES.light.surface #ffffff` 与浅色 `--score-paper #FFFFFF` 本就一致、未动；**浅色砖红 `#C8562A` 按 2026-12-08 用户指定的播放页例外保留**（`player.template.html` L198–201 `html[data-theme="light"]{--accent:#C8562A}`，见 UI_DESIGN_SPEC §6 与 CHANGELOG 播放页条目），与 `THEMES.light.accent #c8562a` 同源，浅色播放头 / 谱面记号统一砖红；③ `npm run build:gp-lite` 重建 `player.html`（697752B）/ `editor.html`（442243B，仅 THEMES 同步），产物 Grep 确认新值生效、旧值 `#171411`/`#D99E6A` 已清除；④ 同步 `gp-lite/bench/probe-v4-03.mjs`：surface 断言 2 处 `#171411→#1C1409`，键盘焦点环期望色由旧 `rgb(58,42,28)` 同步为 B1 accent `rgb(232,185,106)`（任务 2 token 连锁，焦点环 CSS 本就 `var(--accent)`）；⑤ 验证：全量 253 单测过（含 sheet-u1-tokens 7/7）、`probe-v4-03.mjs` 全绿（深 / 浅 surface 切换、播放 notes=82、持久化、ChordPro、零异常）、新写 `%TEMP%\guitarshell\theme-wood-b1\verify-score-tokens.mjs`（8123 源码、端口 29406、393×900）12/12 过——深 token `--accent #E8B96A`/`--score-paper #1C1409`/`--bg0 #171108`、深播放头 computed stroke `rgb(232,185,106)` 且 x1 随时间移动、y 由 86–186 滚到 298–398（自动跟随滚动正常），浅 token `--accent #C8562A`/`--score-paper #FFFFFF`/`--bg0 #F4F1EA`、浅播放头 `rgb(200,86,42)`，零运行时异常；截图 `%TEMP%\guitarshell\theme-wood-b1\shots\task6-{deep,light}-play-*.png` 目检深谱纸略亮于底 + 金播放头、浅白纸浮于米纸底 + 砖红播放头；⑥ 双轨：本次为纯颜色常量改动、零轨道 / 几何 / 播放逻辑变更，双轨与单轨共用同一 THEMES 与渲染管线，双轨渲染由 253 单测双轨断言覆盖，双轨同屏 393dp 视觉样张并入任务 7 全量回归（GPX 需经 IndexedDB `GuitarShellDB/scores` 导入，任务 7 统一出样张）

### 任务 7 · 全量回归 + dev 包真机验收 + 0.3.6 合并发布口径

- **验收标准（立项原文）**：① 固定组 360×900/deep 起步，因触及主题 token / 外壳 / 原生壳升级深 + 浅 × 四 Tab（含弹层 / 乐谱 / 图表 / 底栏 / 原生壳 / 谱面）+ 320 边界，谱面按 393dp 出样张；② 重点真机核对：木色整体、卡片层次、三位置无割裂、底栏图标短杠、调音器红指针与语义色不变、系统栏无色差、谱纸层次；③ `npm run check` + 253 单测过；④ dev 包 versionName `0.3.5-dev.<YYYYMMDD-HHmm>`、versionCode 156（沿用上一稳定快照，构建前不锁 0.3.6），`adb install -r` 覆盖安装并告知用户验收清单，设备接管 / 交还按偏好明确告知；⑤ 未经用户本人真机验收 + 当轮明确「发布」，不推 main / 不打 tag / 不建 Release；⑥ 发布时 CHANGELOG `[Unreleased]` 与 GitHub Release Note 以 `0.3.5` 为基线、按「新增 / 修复 / 变更」三段覆盖上一档 + 本档，Release 标题 `v0.3.6`（若最终锁定该号），note 不放验收情况 / 测试结果 / APK 校验信息
- **完成证据（状态原文）**：待开始
- **2026-12-13 晚助手侧进展（待用户真机验收）**：`npm run check` 通过（46 JS、SW 一致、dist 规范）；253 单测全过；三套 CDP 回归全绿（verify-shell 深/浅×四 Tab、verify-tabbar 深/浅×四 Tab+320+沉浸、verify-score-tokens 12/12）；dev 包 `dist/dev/GuitarShell-dev-20261213-2125-6012562.apk`（4.98MB，versionName `0.3.5-dev.20261213-2125` / code 156，release 同证书可覆盖安装）已构建并交付；`adb devices` 为空、手机 ca14b16 未连接，待连接后 `adb install -r` 覆盖安装，由用户本人按验收清单真机验收。

## 附录 A：B1 讨论稿色值（落地前 CDP 实测微调）

> 抄自讨论稿 `%TEMP%\guitarshell\token-compare\build-preview.mjs` 的 `PLANS.B1`（L107–134，2026-12-13），为**讨论预览值、非终值**；落地时以真实 App CDP 对比度 / 计算样式实测微调。未在下表列出的 token（`--danger` / `--success` / `--tuner-needle` 等语义色与指针）**保持 `css/layout.css` 现值，不被 B1 覆盖**。

| Token | 深色 deep | 浅色 light |
| --- | --- | --- |
| `--bg0` | `#171108` | `#F4F1EA` |
| `--bg1` | `#211809` | `#FCFAF4` |
| `--bg2` | `#1B1307` | `#F6F2E9` |
| `--surface-deep` | `#221809` | `#FBF8F1` |
| `--surface-raised` | `#2C2110` | `#FCFAF4` |
| `--surface-sunken` | `#261C0D` | `#EFE9DB` |
| `--surface-hover` | `#352813` | `#F4EFE3` |
| `--surface-active` | `#3D2E15` | `#EDE4D0` |
| `--viewer` | `#120D05` | `#E3DCCB` |
| `--score-paper` | `#1C1409` | `#FFFFFF` |
| `--grad-end` | `#140E06` | `#F4F1EA` |
| `--drawer-a` | `#221809` | `#FCFAF4` |
| `--drawer-b` | `#171108` | `#F4EFE4` |
| `--drawer-border` | `#3D2C12` | `#D8D0BE` |
| `--heading` | `#F7EBD2` | `#262320` |
| `--txt` | `#EBDFC6` | `#262320` |
| `--txt-soft` | `#D3C4A4` | `#5C5347` |
| `--muted` | `#B39A72` | `#6C655B` |
| `--muted-soft` | `#8A7350` | `#8C8579` |
| `--line` | `#3A2B14` | `#E2DDD2` |
| `--line-soft` | `#2E2210` | `#EFEAE0` |
| `--line-strong` | `#543D1B` | `#CFC6B4` |
| `--line-warm` | `#7A5426` | `#B08E5E` |
| `--scroll` | `#5C4522` | `#C2AC82` |
| `--primary` | `#C98F4E` | `#5E4032` |
| `--secondary` | `#F7EBD2` | `#FFFDF9` |
| `--brand-tile` | `#1A1206` | `#FFFFFF` |
| `--brand-mark` | `#C98F4E` | `#5E4032` |
| `--brand-cream` | `#F7EBD2` | `#FFFDF9` |
| `--accent` | `#E8B96A` | `#B07E35` |
| `--accent-text` | `#E8B96A` | `#5E4032` |
| `--on-primary` | `#241705` | `#FFFDF9` |
| `--on-accent` | `#241705` | `#2A2520` |
| `--dot-accent` | `#4A3517` | `#ECE4D4` |
| `--dot-beat` | `#33260F` | `#EFEAE0` |
| `--dot-sub` | `#4A3818` | `#E7E1D4` |
| `--dot-sub-line` | `#A07A2E` | `#B07E35` |
| `--chart-current` | `#F7EBD2` | `#5E4032` |
| `--chart-bar` | `#C98F4E` | `#B07E35` |
| `--tap-a` | `#33260F` | `#F4EFE3` |
| `--tap-b` | `#241A0B` | `#EFE9DB` |
| `--edge-warm` | `#A07A2E` | `#B07E35` |
| `--edge-handle` | `#A8844E` | `#8C6A44` |
| `--card-bg` | `rgba(34,24,9,.72)` | `rgba(252,250,244,.9)` |
| `--mask` | `rgba(10,6,2,.6)` | `rgba(42,37,32,.38)` |
| `--shadow-color` | `rgba(0,0,0,.5)` | `rgba(74,52,24,.18)` |
| `--page-glow-primary` | `.14` | `.08` |

**RGB 派生同步映射**（改基础 hex 后同步所有 `rgba(var(--x-rgb),α)`，源自 `build-preview.mjs` 的 `RGB_MAP`）：`bg1-rgb←bg1`、`bg2-rgb←bg2`、`deep-rgb←surface-deep`（命名特殊）、`primary-rgb←primary`、`accent-rgb←accent`、`secondary-rgb←secondary`、`heading-rgb←heading`、`txt-rgb←txt`、`muted-rgb←muted`、`danger-rgb←danger`、`success-rgb←success`；`shadow-rgb←shadow-color` 的 rgb 部分。`--tint-rgb` 等其余固定派生按 `css/layout.css` 现值保留。
