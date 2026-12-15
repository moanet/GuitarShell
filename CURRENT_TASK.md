# CURRENT_TASK-0.3.8-dev-stage2-appearance

- **状态**：阶段二「外观视觉定稿」**2a/2b/2d 经两轮真机反馈修复并由用户本人真机验收通过，2c（README 6 图重拍＋文案）已提交 dev（`20bd5d3`）**（2026-12-15）：2a（`e84fc30`＋一轮 `ba75abb`＋二轮 `ac357dd`/`3434427`）、2b（`b34ae51`＋一轮 `debf677`＋二轮定稿 `21f47b6`）、2d（`4ca8f22`）均已推 dev；2c 见执行记录。下一步按方案 A 在 main 切 v0.3.9/code160 出唯一 release 包，由用户本人真机验收＋核收 README 后再决定发布。dev 基线 `20bd5d3`。
- **目标版本**：**v0.3.9**（2026-12-15 用户锁定为阶段二目标发布版，仅写进文档头；按 VERSIONING.md §2.1/§3，验收前不 bump 版本字段、dev 包仍为 `0.3.8-dev.<时间戳>` / code 159，正式 0.3.9 待验收 + 发布指令后才 bump 四处 / code 160）。
- **基线**：当前已发布稳定版 `0.3.8` / `versionCode 159`（2026-12-14，tag `v0.3.8`，Release `481799802`）。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.8-dev-stage1-ux-quickfix.md](docs/archive/0.3.X/CURRENT_TASK-0.3.8-dev-stage1-ux-quickfix.md)（阶段一 1a–1e，本地归档，`docs/` 不入库）
- **依据**：[TASK.md](TASK.md) 第 4 节、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)（本地不入库）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、本档「技术落点」2026-12-15 调研

> 本文件为阶段二任务书；`docs/` 下规范与归档仅本机保留、不随 git 同步（TASK.md 规则 17），文中 docs 链接只在本机有效。

## 本档目标

把外观设置从两按钮网格升级为「跟随系统 / 浅色 / 深色 / 其他占位」下拉并把主题名改直白；统一节拍器「重-次-常-静」四档在节拍块与灯条两载体、深/浅两主题下的语义配色；修复节拍器圆盘弧渐变沿弧颜色杂乱（改为跟随主题 token 的沿弧单调渐变，新外观补 token 即自动跟随）；出 v0.3.9 dev 包真机验证后，用浏览器/安卓模拟器重拍 README 6 图并刷新文档，经用户真机验证 + 核收 README 后再决定发布。

## 版本与交付时序（2026-12-15 用户拍板，严格按 VERSIONING.md）

1. **代码**：完成 2a/2b/2d，`npm run check` + 深/浅 360×900 回归 + gs_023/gs_027 通过，每段立即推 dev。
2. **出包装机**：`npm run apk:dev` 出 `dist/dev/GuitarShell-dev-<YYYYMMDD-HHmm>-<hash>.apk`（versionName `0.3.8-dev.<ts>`、code 159，**不 bump 四处**）；ADB 装到真机 `ca14b16`（装前告知「开始」、结束交还设备），由**用户本人**真机验收，助手 ADB/截图/CDP 不算验收。
3. **README（2c，装机后做，与真机验证并行）**：先 `npm run www` 构建最新 www，**截图用 Edge CDP/headless（优先，360×900 基线）或安卓模拟器，不用真机截屏**；同名替换 `docs/screenshots/` 6 图，刷新图注/主题文案/功能表/badge 配色。README 版本徽标 `0.3.9` 与四处版本字段留到发布 bump 时同步（除非用户当轮要求提前）。
4. **验收与发布**：用户本人真机验证 App **且**核收 README（截图/文案）均通过，并**当轮明确说「发布 / 发正式版 / 可以发」**后，才按 VERSIONING.md §5 走 v0.3.9 稳定快照（切 CHANGELOG、bump 四处 + code 160、提交、`apk:release`、draft Release、上传 asset、tag、publish、main 合并 dev）。缺任一条件停在 dev。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 2a | 外观设置下拉化＋跟随系统＋主题改名 | 高 | 外观改自定义下拉（跟随系统/浅色模式/深色模式/其他置灰，每项前双色胶囊）；主题名改「浅色/深色」；新增跟随系统（新用户默认跟随、老用户保留，手动选固定即退出跟随） | 下拉四项与胶囊/置灰正确；跟随系统随系统深浅实时切换、手动选固定即退出；gs_023/gs_027/tests README 同步通过 | 已完成（`e84fc30`；一轮 `ba75abb`；二轮 `ac357dd`/`3434427`） |
| 2b | 节拍器四档语义配色统一（节拍块×灯条×深/浅） | 高 | 重/次/常/静共用一套语义 token；节拍块点亮与灯条拍点闪光同档同色；表现层按载体/主题分层（明度/透明/发光） | 深/浅下四档可区分、节拍块点亮与灯条闪光同色；灯条计时/变速进度功能色不变；lab 对比板视觉确认后冻结 HEX | 已完成（`b34ae51`；一轮 `debf677`；二轮定稿 `21f47b6`） |
| 2d | 圆盘弧渐变主题化（主节拍器＋迷你节拍器两处） | 高 | 对角线渐变改沿弧分段插值（不用 conic，兼容老 WebView）；新增 `--dial-grad-0/1/2` 同色系 token；手柄与弧端对齐；新外观补 token 即跟随 | 弧色沿弧单调无折返、起端不用 `--heading`；切主题两处即时重绘且一致；Android 5.1 WebView 兼容；lab 对比板确认 | 已完成（`4ca8f22`） |
| 2c | README 6 图重拍＋文案/badge/图注刷新 | 中 | dev 包装机后，用浏览器/安卓模拟器截图同名替换 6 图，同步主题文案、4 枚 badge、3 条图注、功能表漏项 | 6 图为当前 UI 且同名替换（浏览器/模拟器出图）；文案与新主题/功能一致；README 经用户核收；未引用的 `0.1.14a-backgrounds.png` 不动 | 已完成（`20bd5d3`，6 图＋文案已推 dev）；待 v0.3.9 包后核收 README |

> 规则：一行一个可独立验收任务；「验收」列只写可观察现象/关键断言；完整落点、候选色值、测试断言、对比板与排查过程放表后「技术落点 / 已定口径 / 执行记录」。

## 开工前置：2b/2d 色值对比板（lab，不入库）

**已完成（2026-12-15）**：对比板 `lab/stage2-appearance-board.html`（lab/ gitignore、不入库）已出并经用户看图拍板——2d 选**方案 A（沿弧分段、弧端最醒目）**，2b 四档 HEX（含浅色反向修正）同意；冻结值见下「已定口径 D2/D3」，直接进 `css/layout.css` 双主题 token 后动 2b/2d 代码，无需再出板。

## 已定口径（2026-12-15 用户拍板）

- **D1 2a 下拉形态与跟随系统（已确认）**
  - 控件用**自定义下拉**（折叠行显示当前项＋缩小双色胶囊，展开浮层选项，每项前双色胶囊＋名称＋选中勾）；不用原生 `<select>`（option 无法渲染胶囊）。
  - 「其他」为**置灰不可点占位项**，文案按用户原话 **「其他外观・敬请期待」**（实现时间隔号码位与全站现有文案统一，避免编辑器 U+00B7/U+30FB 替换噪音）；不可选、不进存储，未来新主题替换或在其上方插入。
  - 偏好三态 `auto/light/deep` 存 `gs_theme`；`getTheme()` 仍返回解析后的实际主题（auto 经 `matchMedia('(prefers-color-scheme: dark)')` 解析），新增 `getThemePreference()` 供设置选中态；监听系统主题变化实时切换并派发既有 `gs-theme-changed`（Canvas 订阅自动重绘）。
  - 迁移：`gs_theme` 无值（新用户）→ 默认 `auto`；已有 `deep/light`（老用户）→ 原样保留；auto 下手动选固定主题即写 `light/deep` 退出跟随。
  - 命名：下拉「跟随系统 / 浅色模式 / 深色模式 / 其他（置灰）」；主题显示名统一「浅色 / 深色」，替换「暖纸日光 / 深夜琴房」。
- **D2 2b 四档配色策略（按推荐）**
  - 走**同色系明度/饱和度/发光阶梯**（不引入新色相，保持暖金/橙棕统一）：重 > 次 > 常 > 静，强度递减；「次」点亮不再借用文字色 `--heading`，四档全部走语义 token。
  - 灯条**只统一拍点闪光**（`.strip-flash` 按当前拍档位取 `--beat-*` 色，与节拍块点亮同色）；计时/变速进度填充（timer=primary、ramp=accent）保留功能语义、不四档化；双轨上下两条进度色不变。
  - 候选 HEX（对比板微调后冻结）：
    - 深：重 点亮 `#F2C26E` / 未亮 `#7A5A2E`；次 `#E0A95C` / `#5C4C2F`；常 `#D29C56` / `#43351F`；静 不亮 / `#2A241C`（opacity .55）。
    - 浅（点亮方向与深底相反：浅底上越深越醒目，故重拍最深、常拍最浅；对比板修正值，待看图冻结）：重 点亮 `#9A3711` / 未亮 `#E8B79A`；次 `#B55818` / `#E5C9A9`；常 `#CE7E2C` / `#EAD3C4`；静 不亮 / `#ECE7DA`（opacity .6）。
- **D3 2d 圆盘弧渐变（按推荐）**
  - 沿弧长分段插值（约 48–64 段，段间重叠防缝、端点圆头），不用 `conic-gradient`（兼容 Android 5.1 老 WebView）；抽共用 helper，两处复用。
  - 新增 `--dial-grad-0/1/2`（起/中/终，同色系、不用 `--heading`），Canvas 经 `themeColor` 读取，切主题由既有 `onThemeChange` 自动重绘；新外观补这三个 token 即跟随。
  - 推荐「弧端最醒目」单调方案：深 起 `#7A5326` → 中 `#C9934F` → 终 `#F2C26E`；浅 起 `#D9A98A` → 中 `#C2701A` → 终 `#A83F16`。备选「中段峰值」：深 `#8A5E2E → #F2C26E → #D29C56`、浅 `#C98A63 → #C2701A → #A83F16`。
  - 手柄：推荐保留 `--heading` 高对比填充（保证可拖拽辨识度），描边/光晕改用弧端色 `--dial-grad-2` 对齐；备选手柄填充直接用弧端色（更整体、拖拽辨识度略降）。

## 技术落点（2026-12-15 调研，行号以当前 dev 为准）

- **2a**
  - `js/services/app/theme.js`：`THEME_KEY`/`THEME_DEEP`/`THEME_LIGHT`/`DEFAULT_THEME` L7-10、`isTheme` L28、`readStoredTheme` L30-37（无值兜底 deep 需改为 auto 迁移）、`getTheme` L39-42、`applyTheme` L78-93、`setTheme` L95-106、`initTheme` L108-115、`onThemeChange` L117-121、`themeColor` L124-127；新增 auto 偏好、`matchMedia` 监听、偏好值/实际主题分离。
  - `js/components/settings.js`：`THEME_OPTIONS` L27-28、`themeChoicesHTML` L31-32、样式 `.theme-grid/.theme-choice` L186-196、外观卡 HTML L250-260（`#themeSummary` L253、`#themeNote` L256、`.theme-grid` L258）、`syncThemeUI` L398-412、点击绑定 L420-425；下拉模板/样式/渲染/绑定均改。
  - 测试：`tests/browser/gs_023.py` L244-257（网格两项/摘要/切换）、`tests/browser/gs_027.py` L178-201（摘要/说明/命名 L192/切换）、`tests/browser/README.md` L185。
  - 文档：`README.md` L25（主题文案）、L53（图注「暖纸日光」）、`theme.js` L3 注释；`docs/Standard/UI_DESIGN_SPEC.md`（本地不入库）。
- **2b**（仅主节拍器；迷你节拍器 `sheet-reader.js` 无 dots/strip，Grep 0 匹配）
  - `js/components/metronome.js`：样式 `.beat-strip` L54-71（容器 L54-59、`.strip-track/.strip-fill` L60-67、`.strip-flash` L68-71）、`.dot` 四态 L72-79（未亮 L72-76、点亮 L77-79）；HTML `#beatStrip` L358；引用 L638；显隐/双轨/进度 L912-914；闪光 L940；`buildDots` L1051-1073（`classOf` L1054）。
  - `css/layout.css`：深块 token L7-60（`--dot-accent/beat/sub/sub-line` L51-54、`--line-warm/--scroll` L30-31、主色 `--primary/--accent/--heading` L33/38/21）；浅块 L98-150（`--dot-*` L141-144、`--line-warm/--scroll` L120-121、主色 L123/128/111）。
- **2d**（两处旋钮）
  - `js/components/metronome.js`：`drawKnob` L981-1049（对角线渐变 L1000-1003、手柄 L1036-1047、订阅 L612、调用 L978/1246/1694）。
  - `js/components/sheet-reader.js`：`drawMmKnob` L3553-3569（渐变 L3561-3564、手柄 L3567-3568、订阅 L909、调用 L3551/3573）。
  - `css/layout.css` 深/浅两块新增 `--dial-grad-0/1/2`（与 `--dot-*` 同区）。
  - 共用 helper：两文件均 import `themeColor/onThemeChange` from `js/services/app/theme.js`（metronome L10、sheet-reader L7）；优先在 `theme.js` 内加 `drawDialArc`（零新增文件、不动 SW 计数），若新建 `js/components/dial-arc.js` 须同步 `sw.js` 预缓存清单与 `scripts/check.mjs` 的 46 JS 计数。
  - 勿误改：`js/services/share/share-card.js` L374/414/464（分享导出画布，阶段三豁免色值门禁）、`js/lib/pdf.js` L8537（PDF 库内部）。
- **2c**：`docs/screenshots/` 6 张被引用图（`reader/metronome/tuner/practice-log/metronome-light/0.1.14c-settings.png`）用浏览器/安卓模拟器出图、同名替换；`0.1.14a-backgrounds.png` 未被 README 引用、本地不入库、不动。`README.md` L14/L17/L19/L20 四枚 badge、L25 主题文案、L31-36 功能表（补 GP 导入/双轨等漏项）、L43/L48/L53 三图注；版本徽标 L19 随发布 bump 同步。

## 执行记录（紧凑）

> 任务完成后按任务追加小节（关键断言＋异常＋提交 hash）；完整 CDP/对比度/截图/真机原话随档归档 `docs/archive/`（本地不入库）。立项调研见上「技术落点 / 已定口径」。

- 2026-12-15 出 lab 对比板 `lab/stage2-appearance-board.html`（lab/ 已 gitignore 不入库；Edge 无头截图存 `%TEMP%\guitarshell\stage2-appearance\`）：2d 深/浅各画「现状对角线 / 推荐 A 沿弧分段·弧端最醒目 / 备选 B 中段峰值」；2b 深/浅各画「现状 `--dot-*` vs 推荐 `--beat-*`」未亮＋点亮＋灯条闪光。**修正**：浅色点亮原排「重 `#C2701A`→常 `#A83F16`」在浅底上常最深、反让普通拍最跳，改为浅底反向「重 `#9A3711`（最深）/ 次 `#B55818` / 常 `#CE7E2C`（最浅）」，灯条闪光同步；深色不变（重 `#F2C26E` 最亮）。待用户看图选 A/B、确认色值后冻结进 `css/layout.css` 双主题 token。
- 2026-12-15 **2a 完成**（`e84fc30` 已推 dev）：外观改自定义下拉（折叠行＝缩小双色胶囊＋短名，展开四项含置灰「其他外观·敬请期待」），主题显示名统一「浅色/深色」；`theme.js` 拆偏好 `gs_theme=auto/light/deep` 与实际主题、新增 `getThemePreference()`，auto 经 matchMedia 解析并监听系统变化实时切换，无值默认 auto、老用户固定值保留、手动选固定即退出跟随。
  - 验证：gs_023 176/176、gs_027 57/57（含干净 profile 默认 auto、单选唯一、选项名 U+00B7 间隔号）；临时 CDP 探针 11/11（系统深浅实时跟随／固定不跟随／切回恢复，脚本在 `%TEMP%\guitarshell\stage2-appearance\auto-follow-check.py` 不入库）；`npm run regress:ui` 深浅 360×900 四 Tab＋三弹层＋320 边界 0 failure／0 runtime-error（外观断言改 4 项·3 可选·active=当前主题）；`npm run check` 过（46 JS、SW 一致）、引擎单测 253/253；深色展开/浅色收起截图自查通过。
  - 备注：间隔号全站统一 U+00B7「·」（U+30FB「・」仅 D1 用户原话引用处）；旧 `--dot-*` 保留不删（`gp-lite/player.html` 有内联副本），2b 另起 `--beat-*`；`getTheme()` 仍返回解析后实际主题，调用方仅 main.js/settings.js。
- 2026-12-15 **2b 完成**（`b34ae51` 已推 dev）：`css/layout.css` 深/浅各新增 `--beat-*` 四档 token（重/次/常各 on/off/line/rgb/glow，静 off/line/opacity；浅底反向：重拍最深、常拍最浅）；`metronome.js` 灯条 `.strip-flash` 由旧 `--accent`/`.accent{--heading}` 改为 `.flash-accent/sub/beat` 三档、与节拍块点亮共用 `--beat-*-on`，dot 未亮四态与点亮三态全切 `--beat-*`（mute 无点亮规则，drawLoop 给 mute dot 加 `.on` 也保持暗色），`flashStrip` 按 `ev.style` 映射三档、**mute 静拍短路不闪**、非法值兜底常拍。
  - 决策：mute 灯条不闪——冻结色无 mute-on，且 mute 不发声/不震动/dot 不亮，三载体一致静默（留待真机验收定夺）；灯条不加 box-shadow（`.beat-strip{overflow:hidden}` 会裁外阴影），发光走 `rgba(var(--beat-*-rgb),var(--beat-*-glow))` token（深 .55/.40/.35、浅 .32/.30/.24）；旧 `--dot-*` 保留不删（`gp-lite/player.html` 有内联副本）。
  - 验证：`npm run check` 过（46 JS、SW 一致）、gs_023 176/176、gs_027 57/57；`npm run regress:ui` 深浅 360×900 四 Tab＋三弹层＋320 边界 0 failure／0 runtime-error；临时 CDP 探针 `%TEMP%\guitarshell\stage2-appearance\beat2b-shot.py`（不入库）用真实 `.dot.m-*`/`.strip-flash.flash-*` class 注入对照板，深/浅各一张自查：四档未亮/点亮阶梯、灯条与点亮同色、浅底重最深方向、mute 不亮不闪均符合冻结值，无溢出。
  - 踩坑：探针首次失败因 Tab 选择器误写 `metronome`（实际 `data-target="view-metronome"`，index.html L72），`?.click()` 静默跳过；全新 profile 冷启动 `boot()` 先 `seedBuiltinSamples()`＋`resolveInitialTab()`（1.2s 超时）＋顺序 `import()` 五组件，早期点击会被初始化覆盖或 `isNavigationBlocked()` 拦截，改为轮询内反复点击至 `#view-metronome.active` 且 shadowRoot 内 `.dots .dot`≥4 后成功（light 为 reload 热缓存故首次即过）。
  - 待真机：regress 不点「开始」，播放态 `flashStrip` 动态闪光（四档切换、mute 不闪）留待 v0.3.9 dev 包真机验收。
- 2026-12-15 **2d 完成**（`4ca8f22` 已推 dev）：`theme.js` 末尾新增共用 `drawDialArc(ctx,options)`（内部 `parseColorRgb`/`mixColor`/`sampleDialStops`），沿**当前进度弧归一化**分 72 段（段间 overlap .006 防缝、butt 线帽、起点补 grad-0 圆头），颜色按 u≤.5（stop0→1）/u>.5（stop1→2）两段插值；不用 `conic-gradient`（分段 arc，兼容 Android 5.1 API22）；始终返回 `{endColor:stop2,endRgb}` 供手柄对齐，sweep≤.002 或参数无效时不画弧但仍返回端色。`css/layout.css` 深/浅各加 `--dial-grad-0/1/2`（深 `#7A5326→#C9934F→#F2C26E` 沿弧提亮、浅 `#D9A98A→#C2701A→#A83F16` 浅底反向加深）。`metronome.js` 主旋钮 `drawKnob`、`sheet-reader.js` GP-lite 迷你旋钮 `drawMmKnob` 均换用 helper（删旧对角线 `createLinearGradient` 与 `handleEdge/accentRgb` 局部变量）；手柄 fill 仍取 `--heading` 高对比，描边改 `dialArc.endColor`，主旋钮光晕改 `rgba(endRgb,.5)`＋`shadowBlur=max(10,lineW*.9)`，迷你旋钮尺寸小不加光晕保持简洁。
  - 验证：`npm run check` 过（46 JS、SW 一致）、引擎单测 253/253、gs_023 176/176、gs_027 57/57；`npm run regress:ui` 深浅 360×900 四 Tab＋三弹层＋320 边界 0 failure／0 runtime-error。
  - 视觉自查（临时 CDP 探针均在 `%TEMP%\guitarshell\stage2-appearance\`，不入库）：主旋钮 `beat2d-shot.py` 深/浅 × BPM 60/120/200 共 6 张，弧色沿弧单调、无折返/中段发白，起端为 grad-0 而非 `--heading`，手柄 heading 填充＋grad-2 描边/光晕与弧端对齐；迷你旋钮 `beat2d-mm.py`（强制显示＋canvas clip）深/浅 ×120/200，及 `beat2d-mm-real.py`（真实打开内置「小星星.txt」进阅读视图，迷你面板由 L2783 自然 `display:flex`、按 `absolute bottom:30 left:20` 定位）深/浅全景＋clip：阅读视图隐藏全局 Tab 栏，面板完整位于左下、与右侧缩放/锁定悬浮钮不重叠，旋钮渐变与主旋钮一致；真实 clip 与强制态 clip 字节一致（绘制确定性）。
  - 说明：迷你旋钮为线性 BPM 映射 `(mmBpm-30)/220`（120 手柄在左上），主旋钮为非线性锚点（120 恰在弧顶），映射差异为既有设计、2d 未改；`drawMmKnob` 仅在展开迷你面板（点 `#mmBpmDisplay` 加 `advanced` 类触发 `initMmKnob`）后真正绘制，regress 不展开故不覆盖该绘制，已由专用探针覆盖；新外观只需补 `--dial-grad-0/1/2` 三 token 即自动跟随。
- 2026-12-15 **真机验收反馈修复（2a/2b，`ba75abb`/`debf677` 已推 dev）**：用户装 `0.3.8-dev.20261215-1810-bc8571d` 真机验收，2d 圆盘弧「没有问题，很好」不动；三处反馈——
  1. **2a 外观选择器改浮层下拉**：原内联展开（`.fold-body` 文档流撑开卡片）改为对齐乐谱书架排序（用户口语「乐谱-最近添加」，代码文案「最新添加」）的点按浮层。保留整行 `#btnToggleAppearance`（含 `.ico`/`h3`、高 40、`aria-controls`，gs_027 钩子不变）与 `#appearanceBody`/`aria-expanded`/fold 互斥；右侧当前值（mini 胶囊＋短名＋箭头）做成 28px 描边下拉按钮 `.fold-value.theme-select`，箭头并入按钮；`#appearanceBody` 绝对定位 `top:calc(100% + 6px);right:0;z-index:60;width:max-content;min-width:100%;max-width:calc(100vw - 24px)`，菜单改不透明 `--surface-raised`＋`--line-strong` 描边＋阴影；新增选中即收、点外观卡外 pointerdown 捕获收起（抽屉仍开）、Esc/Android 返回先收菜单（`registerLayer({id:'theme-menu'})`，关闭即注销）、`close()`/`disconnectedCallback` 清理监听与 layer；展开时 `#themeNote{visibility:hidden}`（保留占位、卡片高度不跳）消除说明文字从菜单与按钮间隙露出的顶部残笔。
  2. **2a 双色胶囊填满**：两个 `<i>` 由 grid 两列改绝对定位 `top/bottom:0;width:50%`＋`left:0`/`right:0` 铺满（修 grid 隐式行在部分 WebView 高度不拉伸、边缘露底）；保留两个 `<i>` 以兼容 gs_027 每项 2 个 `<i>` 断言，颜色规则不变。
  3. **2b 静档改空心**：`.dot.m-mute` 由 `--beat-mute-off` 填充＋`--beat-mute-opacity`(.55/.6) 改 `transparent` 底＋`--beat-mute-line` 边框＋`opacity:1`；设置面板 `.accent-btn.t-mute` 同步改透明底＋`--beat-mute-line` 边框，与主界面空心静点统一；`--beat-mute-off/opacity` token 保留不删（`gp-lite/player.html` 有内联副本）。
  - 验证：`npm run check` 过（46 JS、SW 一致）、`node --test` 267/267、gs_027 57/57（行高 40、整行按钮、四项等宽、每项 2 个 `<i>`、fold 互斥、无横向溢出全过）、gs_023 176/176、`npm run regress:ui` 全矩阵（360 深/浅＋320 深/浅四 Tab＋三弹层）0 failure／0 runtime-error；临时 CDP 探针均在 `%TEMP%\guitarshell\stage2-appearance\`（`stage2-fix-shot.py` 深/浅/320 外观＋静档截图、`stage2-fix-interact.py` 8/8 交互断言：选中即关/外点只收菜单/Esc 先收再关抽屉）不入库。
  - 待真机：修复后重新出 dev 包再请用户本人复验 2a 下拉形态/胶囊填充与 2b 静档空心；2c 仍在真机验收通过后做；v0.3.9 发布仍需用户当轮明确授权。
- 2026-12-15 **二轮真机反馈修复（2a/2b，`ac357dd`/`3434427`/`246f249`→`21f47b6` 已推 dev）**：用户装 `0.3.8-dev.20261215-1919-c1b1eb1-dirty`（HEAD `c1b1eb1`）真机验收，确认 2a 浮层下拉「样式是对的」、2b 空心「没问题」，随后四点反馈——
  1. **2a-a 文案字数**：折叠摘要 auto 由「跟随系统」改 2 字「跟随」（菜单内仍叫「跟随系统」，light/deep 仍「浅色/深色」）；菜单第 4 项「其他外观·敬请期待」改「其他外观」，四项统一 4 字（跟随系统/浅色模式/深色模式/其他外观），仍 `disabled` 置灰不可选。`THEME_SHORT_NAME.auto`、HTML 初始 `#themeSummary`、gs_027/gs_023 摘要断言与 tests/browser/README 同步。
  2. **2a-b 菜单宽度（用户选 A 紧凑档）**：用户希望菜单与 88px 触发按钮等宽；CDP 实测 `.fold-value.theme-select` 88×28（mini 胶囊 22＋2 字＋箭头），菜单要容纳胶囊 30＋4 个中文字＋勾选＋间距，保留可读字号下最小舒适宽约 139–154px，严格 88px 会溢出/与勾选重叠（探针候选 E 反例）。用户拍板 **A 紧凑 139px**：`#appearanceBody` 去 `min-width:100%`（保留 `width:max-content`＋`max-width:calc(100vw - 24px)`），`.theme-menu` padding 6→4、radius 14→12，`.theme-option` min-h 40→38、padding 8/10→6/8、gap 10→8、radius 10→9，`.theme-option-name` 13→12.5px，`.theme-check` 16→15（svg 仍 15）；胶囊 30×20 与勾选 svg 不动，菜单右缘与触发按钮对齐。gs_027 四项等宽实测 option 129/129/129/129（menu≈139）。
  3. **2a-c 胶囊无缝**：两个 `<i>` 拼接在部分真机仍有亚像素缝、色块与边框间有间隙；改为容器单层 `linear-gradient(90deg, 色1 0 50%, 色2 50% 100%)` 硬切（同一背景层天然填满 padding box、随圆角裁剪），四套配色不变（auto `#161412→#F6F3EC`、light `#F6F3EC→#A83F16`、deep `#161412→#D29C56`、other 单色 `var(--muted)`）；`<i>` 保留 `display:none` 在 DOM，仅作 gs_027「每项恰好 2 个 `<i>`」回归钩子。
  4. **2b 静拍播放态（定稿为 on 边框高亮，非动画）**：先按「边框闪动」做 `.dot.on.m-mute{border-color:var(--beat-mute-flash);animation:beatMuteBlink .5s ease-in-out infinite}`（`246f249`），用户澄清「闪动的意思就是亮一下」「规则与其他色块一样，只不过静亮的是边框，而不是整个色块」——即与 accent/beat/sub 同一套 drawLoop `classList.toggle('on', i===ev.beat)` on/off（播放到该拍亮、下一拍移除），静拍空心故 on 时只把边框切到高亮色、不做循环/呼吸动画。遂删 `animation` 与 `@keyframes beatMuteBlink`，定稿 `.dot.on.m-mute{border-color:var(--beat-mute-flash)}`（`21f47b6`）；`--beat-mute-flash` 深 `#EAD9B8`（浅米金，区别静态 `--beat-mute-line:#3A3328` 暗灰与重拍金 `#F2C26E`）、浅 `#8A6A24`（深金棕，区别静态 `#D8D1C0` 浅米灰与重拍红赭 `#9A3711`），token 随 `246f249` 入 `css/layout.css` 双主题块；灯条 `flashStrip` 对 mute 仍短路不闪。
  - 验证：`npm run check` 过（46 JS、SW 一致、dist/docs 门禁）、`node --test` 267/267、gs_027 57/57（新文案、四项等宽 129、每项 2 个 `<i>`、无横向溢出）、gs_023 176/176（清理 headless Edge 孤儿后一次过，规避其 25s 就绪超时不报错的偶发竞态）；临时 CDP 探针在 `%TEMP%\guitarshell\stage2-appearance\`（`stage2-fix2-visual.py` 菜单 C/D/E 候选＋静拍三帧、`stage2-fix3-mute-on.py` 静拍 on/off computed＋深浅截图）不入库。CDP 同步栈内改 class 后立即 `getComputedStyle` 会滞后一帧（读到上一状态色），以截图＋「滞后映射」交叉确认：deep 静态 line `rgb(58,51,40)`/on flash `rgb(234,217,184)`、light 静态 `rgb(216,209,192)`/on `rgb(138,106,36)`，各状态 `animation-name:none`。
  - 待真机：出 `0.3.8-dev.<ts>-21f47b6` 包后请用户本人复验菜单紧凑宽度/右对齐/胶囊无缝，以及静拍播放到该拍时边框亮一下（非持续闪）；若觉得 on 边框提示偏弱可再加同色 `box-shadow` 光晕（当前刻意只亮边框、不加发光，贴合「亮的是边框」）。2c 与 v0.3.9 发布仍在真机验收＋README 核收＋当轮明确发布之后。

- 2026-12-15 **2c 完成**（`20bd5d3` 已推 dev）：headless Edge CDP＋固定临时 profile（`%TEMP%\guitarshell\stage2-readme\`，不入库、不碰真机/日常浏览器）注入 6 谱 6 练（复刻旧图曲名，近 7 天 140 分/6 次、TOP4 55/45/20/20 自洽），同名替换 `docs/screenshots/` 6 图（均 780×1688），`0.1.14a-backgrounds.png` 未引用不动。
  - 规格/构图（用户逐张拍板）：截图用 **390×844@2x**（与旧 5 图同规格、构图饱满、贴近真机约 393dp；L19 写的 360×900 是小修回归视口基线，二者分开）；书架用 **3 标签**（全部/古典/指弹/弹唱，一屏完整无横滑；5 标签版「婚礼」被裁半字弃用）、设置用**折叠态**（外观摘要「跟随」＋双色胶囊）、记录页趋势展开＋表单折叠＋2 条列表、节拍器静态未播放（深/浅各一）、调音器浅色。
  - 截图处理：CDP 递归遍历 shadowRoot 清 headless 桌面滚动条（`overflowX/Y=hidden`＋`scrollbarWidth=none`，不改布局/内容，真机滚动条静止时不常驻）；CDP 临时把页面内 v0.3.8 文本替换显示为 v0.3.9（不写源码、不提交），源码四处版本字段与 README L19 badge 留 main bump 同步。
  - README 改动：L25 主题名改「浅色/深色＋跟随系统」；L31 补 Guitar Pro（.gp/.gpx）导入、书架位置记忆/回到顶部、GP-lite 七档倍速/双轨 A/B（.gp/.gpx 点击走 `openGpLiteFromScore`，卡片 meta 标「只读」）；L36 补跟随系统＋外观下拉；L43/L53 图注同步（L53 旧「暖纸日光/外观分段切换」→「浅色/外观下拉与跟随系统」）；L48 图注删「点弦/累计」的既有工作区改动经拍板随本提交纳入；L33/L34 功能表内「点弦试听标准音」「累计统计」按用户要求保留、留待后续文案流程。
  - 验证：`npm run check` 过（pre-commit 工作区检查＋46 JS、SW 一致、docs 门禁）；6 图逐张 Read 核验尺寸/主题/标签/版本号/无滚动条；提交仅 README＋6 PNG（7 files，README 6 行 +/-）。
  - 待办：出 v0.3.9 release 包后由用户本人真机验收＋核收 README（截图/文案），通过且当轮明确「发布」才走 VERSIONING.md §5；CHANGELOG 阶段二条目与 `[0.3.9]` 切段、bump 四处＋code160、README L19 badge 均在 main 版本提交时做。

## 边界

- **发布硬门槛（最高优先级，VERSIONING.md §5）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过 + README 核收通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **版本字段**：验收前不 bump `package.json`/`version.js`/`sw.js`/`build.gradle` 到 0.3.9（VERSIONING.md §2.1/§3）；dev 包 versionName 固定 `0.3.8-dev.<ts>`、code 159；0.3.9 仅为目标版本。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除；`lab/` 为本地试验目录（gitignore、不入库），2b/2d 对比板放 `lab/`。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，均不手改；`lab/audio-lab.html` 由本机直接 `node lab/build-audio-lab.mjs` 构建（无入库 npm script，入口已于 `044adee` 移除）。
- 2b/2d 色值以 lab 对比板视觉确认为准；2c 在 dev 包装机后做、用浏览器/模拟器出图，README 经用户核收。
- 分享卡 / 裁剪器导出画布豁免本档色值门禁（阶段三裁决表），不动 `share-card.js` 渐变。
- `README.md` 图注删「点弦」「累计」的既有改动已随 2c 提交（`20bd5d3`，用户 2026-12-15 拍板纳入）；功能表 L33「点弦试听标准音」、L34「累计统计」按用户要求保留，留待后续文案流程，不在 2c 改动。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；本档触主题 token、设置弹层、Canvas 绘制，按偏好升级深/浅两组 360×900，并跑 `tests/browser/gs_023.py`、`gs_027.py` 与 `npm run check`（当前 46 JS、SW 一致）。
- 主 App 综合 UI 回归（深/浅 × 四 Tab + 三弹层 + 320 边界）用 `npm run regress:ui`（`scripts/regress-ui-cdp.mjs`，需自备 8123 静态服务与 9422 Edge CDP，见脚本头注释）；Python 单场景脚本见 `tests/browser/`（索引见其 README）。
- 2d 须验证 Android 5.1（API 22）老 WebView 无 `conic-gradient` 依赖（分段 arc 方案）。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（基线数以实际运行为准）必须通过。
- 只在用户明确要求时出 dev 包；未经本人真机验收 + README 核收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.8-dev-stage2-appearance.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`。
