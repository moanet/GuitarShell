# CURRENT_TASK-0.3.7-dev-theme-neutral-orange

- **状态**：**2026-12-14 立项并经用户确认开工；T2/T3 已完成（`e286e6d`，`npm run check` + CDP 自检全绿）并经用户本人真机验收通过（2026-12-14「实测可以，继续」）；T4 已完成（`7d06de4`，元数据 / 胶囊 / 原生壳 / splash，check + Gradle 编译过）；T5 已完成（`b150dc7`，谱面同源 + gp-lite 重建，253 单测 + probe-v4-03 过）；T6 已完成（`c689157`）；T7 自动化回归全绿（T7 CDP 回归 0 failure、gp-lite probe 全 ok、253 单测通过），dev 包 `0.3.7-dev.20261214-2159`（`c689157`，code 158）已 `adb install -r` 装到 ca14b16，**待用户本人真机验收**，通过前不发布**。用户调整验收节奏：T2/T3 完成后**不发中间 CDP 对比图**，自检跑通后直接出 dev 包；T4–T7 待真机确认核心方向后继续。本档由 v0.3.7 发布后的配色方向重构讨论发起：用户对 B1 木色方案用一天后不满（深色太暗沉闷、整体灰蒙蒙土气；浅色大众、AI 味重），经 A/B/C 三方向真实 App CDP 注入对比（`%TEMP%\guitarshell\theme-direction-ac\`，第一批 8 张五方案拼图、第二批 8 张四列拼图、第三批圆盘弧三态），用户拍板**深色选 A 中性暗室金、浅色选 A 中性底 + C1 橙红强调、12 处主 CTA 按钮去渐变改纯色**；圆盘弧渐变保留但记录待优化、C2 乌木银存档不做、红指针不变。对比稿阶段零源码改动，权威定稿 token 已抄录到本档[附录 A](#附录-a-定稿-token落地权威值)，不依赖 TEMP。
- **基线**：`0.3.7` / `versionCode 158`（2026-12-14 已发布，tag `v0.3.7`，Release `481451815`，asset `879069676`）；当前 `dev` 代码基线 `c689157`（T6；dev 包 `0.3.7-dev.20261214-2159` 基于此）、工作区干净，`main` 在 `c8e3ffe`。
- **目标版本**：不预占；默认末位 +1 为 `0.3.8`，构建前按 VERSIONING.md 锁定。本档只出 `apk:dev` 开发包，未获用户本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.6-dev-ui-consistency.md](docs/archive/0.3.X/CURRENT_TASK-0.3.6-dev-ui-consistency.md)（本地归档，`docs/` 不入库）
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md) §2.1 / §6、[docs/Standard/palette/palette-guide.md](docs/Standard/palette/palette-guide.md)、[docs/Standard/BRAND.md](docs/Standard/BRAND.md) §3.1–3.2、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

> 本文件开发期间文件名保持 `CURRENT_TASK.md`、仅 H1 写阶段名；完成归档时重命名为 `CURRENT_TASK-0.3.7-dev-theme-neutral-orange.md` 移入 `docs/archive/0.3.X/` 并重建空模板（TASK.md 规则 11/12/15）。

## 本档目标

把拍板的新配色落地到主 App 四 Tab：① 全局主题 token 从 B1 木色切换到**深色 A 中性暗室·木色点睛**（中性炭灰底 + 暖金强调）与**浅色 A 中性暖白底 + C1 日落橙红强调**，全套 `--*-rgb` 与派生值同步，**品牌 logo 三色、语义色、调音器红指针显式排除**；② 12 处主 CTA 按钮的 `accent→primary` 纵向渐变统一改纯色 `--primary`，同色系功能 / 表面微渐变保留；③ 主题色元数据（meta / manifest / theme.js）、设置外观胶囊、Android 系统栏 / 冷启动 / splash 背景层、谱面同源色（`--score-paper` + `tab-render-svg.js` THEMES）同步，消除新旧色混杂的色差带；④ 文档（UI 规范渐变口径、palette 色板、BRAND 主题表、CHANGELOG、TASK）同批更新。

**推进顺序（2026-12-14 用户调整）**：先做 **T2 全局 token + T3 主按钮纯色**，自检（`npm run check` + CDP 断言，不发对比图）跑通后**立即出 dev 包交用户本人真机验收核心配色**；真机确认方向后再继续 T4 元数据 + 原生壳 → T5 谱面同源 + gp-lite 重建 → T6 文档 → T7 全量回归与完整包。代码按批次完成即提交推 `dev`，不攒批量；本档触及主题 token，回归升级为深 + 浅 × 四 Tab + 320 边界。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 1 | 立任务书 + 定稿 token 附录 + C2 存档 + 圆盘弧记录 | P0 | 动代码前把拍板口径、权威值、范围边界、验收写清，不依赖 TEMP | 本文件含附录 A/B/C；用户 2026-12-14 确认开工并调整为 dev 包真机验收。 | 已完成（`8c46c08`） |
| 2 | 全局主题 token 落地（`css/layout.css` 深 / 浅两块，全套 rgb / 派生） | P0 | 深 A、浅 A+LC 全套替换，品牌三色 / 语义色 / 红指针不动 | CDP computed 25 项 token 与附录 A 一致；品牌 / 语义 / 指针不变；`npm run check` 过；用户真机确认。 | 已完成（`e286e6d`，真机通过） |
| 3 | 12 处主 CTA 按钮去渐变改纯色 `--primary`（8 个文件） | P0 | 主按钮统一纯色，保留其余声明与暖色投影；保留的微渐变不误伤 | 12 处渐变清零、保留微渐变仍在；CDP 可见按钮 `background-image:none` 且底色＝`--primary`；check 守护清单同步；用户真机确认。 | 已完成（`e286e6d`，真机通过） |
| 4 | 主题元数据 + 外观胶囊 + Android 原生壳 / splash 背景同步 | P1 | meta / manifest / theme.js / 设置胶囊 / 系统栏 / 冷启动 / splash 背景层全部对齐新 bg0 / primary | 三处 meta 色一致；胶囊两段＝新 bg0+primary；Gradle 资源 / Java 编译过；splash 深 / 浅背景无色差（装饰色保留，真机冷启动待验）。 | 已完成（`7d06de4`） |
| 5 | 谱面同源最小联动 + 重建 gp-lite | P1 | 深谱纸 / 深 accent 与新 token 同源，重建 player/editor，探针断言同步 | `tab-render-svg.js` dark surface/accent 同步、浅砖红例外保留；gp-lite 单测全过（基线 253）、probe 过；`build:gp-lite` 产物注入新 token；播放页深 / 浅核查无阻断色差。 | 已完成（`b150dc7`） |
| 6 | 文档同批同步（UI 规范 / palette / BRAND / CHANGELOG / TASK） | P1 | 规范、色板、品牌表、变更日志、长期手册与代码一致 | UI 规范渐变口径改纯色；palette 对照表 / 对比度 / 资产更新并归档旧 B1 色板；BRAND §3.1 更新；CHANGELOG `[Unreleased]` 变更段（正式 Release 再按三段式）；TASK 当前阶段 + 圆盘弧待办精简。 | 已完成（`c689157`） |
| 7 | 回归 + dev 包 + 用户本人真机验收 | P0 | 深 / 浅 × 四 Tab + 320 + 弹层 / 播放页回归通过，出 dev 包交真机 | `check` + 253 单测 + CDP 回归全过；`apk:dev` 出包（code 158、不碰正式版本字段）；明确告知开始真机验收，用户本人通过前不发布。 | 自动化全绿（`c689157`），dev 包 2159 已装机，待真机验收 |

> 规则：验收列只写一两句可观察现象 / 关键断言；完整验收标准原文、CDP 断言、对比度、截图清单、踩坑、真机结论放表后「执行记录」；状态列只写简短结论 + 提交 hash。

## 已定口径

1. **（2026-12-14，方向定稿）** 深色选 **A 中性暗室·木色点睛**（`A_DEEP`，中性炭灰底 + 暖金 primary/accent）；浅色选 **A 中性暖白底（`A_LIGHT`）+ C1 日落橙红强调（`LC_ACCENT` 覆盖）**。否决 B1 木色全局铺底（深底被棕化、层次压平、muted 与强调同家族导致闷 / 灰 / 土；浅色沉灰咖啡 + 浊赭金显大众 AI 味）；B 暖棕数值手术改善有限、用户排最低，不采用；C2 乌木银本次不做、存档（附录 B）。
2. **（2026-12-14，按钮渐变范围）** 只把 **12 处主 CTA 按钮**的 `linear-gradient(180deg, var(--accent), var(--primary))`（含无空格变体）统一替换为纯色 `var(--primary)`，保留 `color:var(--on-primary)`、`box-shadow`、`border-radius` 等其余声明。**保留**同色系功能 / 表面微渐变：节拍器计时 / 渐强进度条（90deg）、TAP 键表面（`--tap-a→--tap-b`）、记录页 `.top-fill`、调音器仪表槽 `.meter-wrap` 与两个底部弹层表面、设置抽屉背景、body 左下 success 径向光晕、分享裁剪参考线、分享卡 Canvas 渐变。
3. **（2026-12-14，圆盘弧）** 节拍器圆盘弧（`metronome.js` `drawKnob`）与乐谱迷你播放器圆盘弧（`sheet-reader.js` `drawMmKnob`）的 **Canvas 三停渐变（`--heading → --accent → --primary`）保留现状、本次不改**；用户认为「原渐变需要优化」，仅记录为后续专项（附录 C + TASK.md §4 待办），不在本档动绘制逻辑。
4. **（2026-12-14，红指针 / 语义色）** 调音器红指针 `--tuner-needle: var(--danger)` 不变；`--success / --success-text / --danger / --danger-text / --on-success / --on-danger` 全套语义色保持现值（深 `#6B8E23/#9FB86A/#B54A42/#D98D86/#1E1B18/#F3E8D6`，浅 `#506E1B/#506E1B/#A63E36/#8E332C/#F3E8D6/#F3E8D6`），不被新主题带偏。
5. **（2026-12-14，C2 存档）** C2 乌木银（C2A 纯银 / C2B 银 + 钢青）本次不实现，完整 token 与启用条件存附录 B；未来若做第三主题，需改 `js/services/app/theme.js` 白名单（当前仅 deep/light）+ 设置外观切换 UI + meta/manifest 色 + 全套派生 / rgb。
6. **（2026-12-14，品牌 logo 排除项）** 品牌 logo 三色 `--brand-tile / --brand-mark / --brand-cream` 按 0.3.5 F2 真机验收硬约束**不随主题 token 切换**，本次保留 layout.css 现值（深 `#131216 / #B0763F / #FBEACE`，浅 `#FFFFFF / #A46B40 / #FBEACE`）；对比脚本注入的 `brandMark #C98A4B / #C25A24` 是注入副作用，**不落地**。若真机上 logo 与新配色不协调，另出 logo 对比专项，不擅自改。
7. **（2026-12-14，gp-lite 播放页范围）** 本档只改主 App 四 Tab 全局 token + 12 处主按钮；**GP-lite 播放页独立浅色砖红例外 `#C8562A`（`player.template.html` L31–36，UI_DESIGN_SPEC §6 已验收例外）与播放页 4 处同类主按钮渐变（L334 / L395 / L412 / L580）本档不改**，留待「GP-lite 外壳统一」专项（TASK.md §4 已登记）。但 `build-player.mjs` 会把新 layout.css token 原样注入播放页，播放页底色 / 文字 / 深色 accent 自动跟随，T5 需 CDP 核查无阻断性色差；播放页浅色 accent 仍被砖红例外覆盖（同特异性后定义胜出）。
8. **（2026-12-14，主题官方名暂留）** 设置页主题名「深夜琴房 / 暖纸日光」（`settings.js` L27–28）、BRAND §1.3 / §2.4 名词表本次**暂不改名**（新配色已弱化「木质 / 暖纸」意象，是否改名为「中性暗室 / 橙红日光」之类由用户定）；仅改色值，不擅自改产品命名。
9. **（2026-12-14，splash 边界）** 启动屏 `splash.html` 只同步背景层 3 变量（深 `--icon-bg/--bg2→#161412`、`--panel→#1E1B18`；浅 `--icon-bg/--bg2→#F6F3EC`、`--panel→#FDFBF6`），消除冷启动 starting window → splash → 主界面的色差带；蜗牛 / 轨道 / 脉冲 / 光晕 / 文字等品牌装饰色（深 `#A46B40/#D99E6A`、浅 `#8F552C/#C7863F` 等）沿用 B1 任务 5 先例保留。中性底 + 暖棕装饰是否协调留真机冷启动目检，违和再单独调整。
10. **（2026-12-14，流程）** 每完成一个任务立即提交并推 `dev`；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（基线 253 项，以实际运行为准）必须通过；只在用户明确要求时出 dev 包；未经用户本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。

## 技术落点

**T2 全局 token（`css/layout.css`）**

- 深块 `:root, html[data-theme="deep"]`（约 L1–90）、浅块 `html[data-theme="light"]`（约 L92–171）：按附录 A 逐变量替换；**选择器文本 `:root, html[data-theme="deep"] {` 必须原样保留**（`build-player.mjs` 的 `extractBlock` 用 `indexOf` 精确匹配，改选择器会导致 gp-lite 构建失败）。
- 同步全套 `--*-rgb`（bg1 / bg2 / deep←surface-deep / primary / accent / secondary / heading / txt / muted / danger / success / shadow）与 `--card-bg / --mask / --shadow-color / --page-glow-*`；`--tint-rgb` 固定白。
- 品牌三色（L35–37 / L125–127）、语义色（L41–44 / L131–134）、调音器指针块（L176–186）、body 左下光晕（L192–194）不动。

**T3 主按钮纯色（`js/components/`，12 处）**

| 文件 | 行 | 选择器 |
| --- | --- | --- |
| `app-dialog.js` | 46 | `.btn.confirm` |
| `metronome.js` | 93 | `.play-in-knob`（无空格写法） |
| `practice-log.js` | 34 | `.btn-submit` |
| `settings.js` | 125 | `.act.primary` |
| `share-bg-crop.js` | 77 | 主按钮 |
| `share-preview.js` | 135 | 主按钮（同文件 L263 `linear-gradient(135deg, ${bg.top}, ${bg.bottom})` 是分享卡 Canvas，**勿改**） |
| `tuner.js` | 134 | `.btn-toggle.start` |
| `tuner.js` | 247 | `.editor-actions .btn-save` |
| `sheet-reader.js` | 106 | `.import-btn` |
| `sheet-reader.js` | 284 | `.empty-action.primary` |
| `sheet-reader.js` | 366 | `.mm-btn` |
| `sheet-reader.js` | 400 | `.modal-btn.confirm` |

统一把 `linear-gradient(180deg, var(--accent), var(--primary))`（含无空格变体）替换为 `var(--primary)`；同文件多处相同串用 replace_all（sheet-reader 4 处、tuner 2 处，均为主按钮，安全）。

**T4 元数据 / 胶囊 / 原生壳**

- `index.html` L9 静态 `<meta name="theme-color" content="#171108">` → `#161412`；L24 内联防闪脚本 `'#F4F1EA' : '#171108'` → `'#F6F3EC' : '#161412'`。
- `manifest.json` L9–10 `background_color` / `theme_color` `#171108` → `#161412`（manifest 静态固定深，浅色由 meta 动态覆盖，维持现状机制）。
- `js/services/app/theme.js` L12–15 `META_COLORS` → `{ deep:'#161412', light:'#F6F3EC' }`（运行时切主题更新 meta 的权威来源）。
- `js/components/settings.js` L204–207 外观胶囊四段：深 `#171108/#C98F4E` → `#161412/#D29C56`；浅 `#F4F1EA/#5E4032` → `#F6F3EC/#A83F16`；主题名 L27–28 暂留。
- `android/app/src/main/java/com/guitarshell/MainActivity.java` L144 系统栏 `Color.rgb(244,241,234)/(23,17,8)` → `rgb(246,243,236)/(22,20,18)`；L173 splash WebView 背景同改；L143 注释更新。系统栏图标明暗 flags（L150–162）按主题名判断，不动。
- `android/app/src/main/res/values/styles.xml` L24–25 冷启动 `#171108` → `#161412`；L20 注释更新。
- `android/app/src/main/assets/splash.html` 深块 L28/L32 `#171108`→`#161412`、L31 `#211809`→`#1E1B18`；浅块 L64/L68 `#F4F1EA`→`#F6F3EC`、L67 `#FCFAF4`→`#FDFBF6`；L26–27/L62–63 注释更新；装饰色与动画不动。

**T5 谱面同源 + gp-lite**

- `gp-lite/engine/proto/tab-render-svg.js` `THEMES.dark`：`surface '#1C1409'→'#1B1814'`（=新 `--score-paper`）、`accent '#E8B96A'→'#F2C26E'`（=新 `--accent`，与播放头 `var(--playhead)=var(--accent)` 同源）；浅 `surface '#ffffff'` 不动、`accent '#c8562a'` 砖红例外保留；其余五线 / 音符 / 和弦图中性色本档不整体暖化。
- `gp-lite/bench/probe-v4-03.mjs`：L155/L184 断言 `surface === '#1C1409'` → `'#1B1814'`（L155 同句 staff/fills 断言保留）；L234 焦点环 `rgb(232, 185, 106)`（旧深 accent）→ `rgb(242, 194, 110)`（新深 accent；该 probe L133 显式 `gs_theme=deep`）。
- 跑 `npm run build:gp-lite`（`build-player.mjs` + `build-editor.mjs`）重建 `gp-lite/player.html` / `editor.html`，**不手改产物**；确认产物内 token 为新值、浅砖红例外与播放页 4 处渐变仍在。

**T6 文档**

- `docs/Standard/UI_DESIGN_SPEC.md`：§2.1 L124 渐变口径改为「主 CTA 按钮统一纯色、不再用 accent→primary 纵向渐变；仅保留同色系功能 / 表面微渐变」；L316 / L336 主按钮「暖金渐变填充」措辞改「纯色 `--primary` 填充」；§6 L487 播放页砖红例外保留（复审触发仍为「主题统一改版」，本档不触发移除，留 GP-lite 专项）；L496 谱纸同源口径仍成立。
- `docs/Standard/palette/palette-guide.md`：头部版本说明、§2 主 Token 9 角色表、§3 派生表、§5 对比度表、§4.2 Android XML 参考值更新为新方案；§7 品牌 logo 固定口径保留；新增 C2 备选存档指针（附录 B）。`guitarshell-palette.html` / `-light.html` 只换色值、版式不动，Edge headless 重导 1200×1040 PNG；旧 B1 色板资产整体移入 `archive-v0.3.6-b1/`（沿用 `archive-v0.3.5-legacy/` 范式，docs 本地不入库）。
- `docs/Standard/BRAND.md` §3.1 L115–118 两主题色表更新为新值；§3.2 logo 固定口径不动。
- `CHANGELOG.md` 顶部 `[Unreleased]` 按「变更」段记录本次配色重构（不写验收 / 测试 / APK 校验）。
- `TASK.md`：基线表「当前阶段」单元格精简更新为「v0.3.7 后 dev 配色重构进行中（深 A / 浅 A+橙红、主按钮纯色），任务档 CURRENT_TASK.md」；§4 活跃待办加一条精简的「圆盘弧 Canvas 渐变观感待优化（本档保留现状，详见任务档附录 C）」；其余不动。

## 风险与回退

- **全局 token 高影响面**：深 / 浅全套底色 / 线 / 文字 / 强调 + 原生壳 + 谱面 + 元数据都受影响；严格按 T2 只改 token 不碰结构，token 改动可按 `css/layout.css` 单文件 revert；T2/T3 自检跑通后直接出 dev 包交真机，T4–T7 待用户真机确认方向后继续（不再发中间对比图）。
- **派生值漂移风险**：`--*-rgb` 与 dot/tap/edge/card-bg/mask/shadow 等派生值必须与附录 A 同源，不能只改 hex 漏 rgb（会出现 rgba 半透明色偏旧）；附录 A 由对比脚本 `finalize` 导出，与用户拍板截图同一套值。
- **gp-lite 构建耦合**：`build-player.mjs` 精确匹配选择器 `:root, html[data-theme="deep"] {`，改选择器或花括号会让构建失败；改完必须跑 `npm run build:gp-lite` 验证。
- **原生壳色差带**：系统栏 / 冷启动 / splash 若漏改会在真机出现新旧色台阶；T4 必须三处（MainActivity / styles / splash）同步，真机冷启动由用户本人验收。
- **品牌 / 语义色误伤**：批量替换若全量覆盖会误改 `--brand-*`、`--danger`、`--success`、`--tuner-needle`，必须显式排除并加 CDP 断言。
- **播放页范围蔓延**：gp-lite 播放页 4 处渐变与浅砖红例外本档不改，避免与「GP-lite 外壳统一」专项耦合；若 CDP 发现 token 注入后出现阻断性色差（非渐变风格差异），停下报告用户再决定是否最小联动。
- **发布红线**：dev 包不 bump 四处正式版本字段、不打 tag、不发 Release；用户本人真机验收 + 当轮明确「发布」前停在 dev。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`（本档对比稿在 `%TEMP%\guitarshell\theme-direction-ac\`，任务结束整目录删除、不丢回收站）。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改；`lab/audio-lab.html` 由 `npm run build:audio-lab` 生成，不手改。

## 回归与发布口径

- 本档触及**主题 token**，回归从固定组升级为**深 + 浅 × 四 Tab（乐谱 / 节拍器 / 调音器 / 记录）**，含设置抽屉 / 外观胶囊 / 各弹层 / 主按钮 / 图表 / 底栏，加 320 宽边界；谱面相关按真机宽度 `393dp` 出样张。
- 提交前 `npm run check`（含 `check-workspace`）与 `node --test gp-lite/engine/tests/*.test.mjs`（基线 253 项）必须通过；T5 后额外跑 `gp-lite/bench/probe-v4-03.mjs`（CDP 探针，深 / 浅 surface + 焦点环）。
- 每完成一个任务立即推 `dev`，不攒批量；只在用户明确要求时出 dev 包（`npm run apk:dev`，versionName `0.3.7-dev.<YYYYMMDD-HHmm>`、versionCode 沿用 158，文件名带 commit / dirty 标记）。
- 未经用户本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release；未来正式发布时 CHANGELOG / Release Note 以 `0.3.7` 为基线、按「新增 / 修复 / 变更」三段，Release 标题 `vX.Y.Z`、GitHub 固定走 API。
- 本档全部完成并发布后，按 TASK.md 规则 15 归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.7-dev-theme-neutral-orange.md` 并重建空的 `CURRENT_TASK.md`。

## 执行记录（任务 1–7 验收证据）

> 阶段任务表只保留精炼验收要点与状态摘要；本节按任务承载验收标准原文与完成证据（CDP 断言、对比度、截图清单、踩坑、真机结论），随任务完成追加。

### 任务 1 · 立任务书 + 定稿 token 附录 + C2 存档 + 圆盘弧记录

- **验收标准（立项原文）**：① 动源码前把拍板口径、权威 token、范围边界、逐文件落点、验收写进本文件；② 附录 A 全套 token 与对比脚本 `shoot2.mjs` 的 `finalize('deep',A_DEEP)` / `finalize('light',{...A_LIGHT,...LC_ACCENT})` 输出逐值一致，不依赖 TEMP；③ C2A/C2B 完整值与启用条件存档（附录 B）；④ 圆盘弧现状位置与「待优化」记录在案（附录 C）；⑤ 用户过目确认后才进 T2。
- **完成证据（状态原文）**：**已完成（2026-12-14，待用户确认）**：token 由 `%TEMP%\guitarshell\theme-direction-ac\dump-tokens.mjs` 复用 `shoot2.mjs` 的 `finalize` 导出（脚本仅截断到 CDP 段前、零复制误差），全套值抄录附录 A；对比稿与脚本保留在 TEMP 至本档结束。

### 任务 2 · 全局主题 token 落地

- **验收标准**：`css/layout.css` 深 / 浅两块按附录 A 逐变量替换（含全套 `--*-rgb` 与派生值），选择器 `:root, html[data-theme="deep"] {` 原样保留（`build-player.mjs` extractBlock 依赖精确匹配）；品牌三色 / 语义色 / 红指针不动；CDP computed 关键 token 与附录 A 一致；对比度 audit 0 FAIL；`npm run check` 过。
- **完成证据（2026-12-14）**：深 / 浅两块全套 token 已替换为附录 A 定稿值（选择器、品牌色、语义色、深块旧变量别名组均保留）。`npm run check` 通过（v0.3.7，46 个 JS 文件，SW 清单与版本一致）。CDP 真实源码（清 SW/Cache 后）深 / 浅各 25 项 computed token 逐值 PASS（bg0/bg1/bg2、surface 系列、heading/txt/muted、line 系列、primary/secondary/accent/accent-text/on-*、品牌三色、danger/success）；红指针 `--tuner-needle` 解析为 danger（深 `#B54A42` / 浅 `#A63E36`）。对比度沿用 shoot2 audit 0 FAIL（深 onPrimary/primary 7.19、浅 onPrimary/primary 5.89、浅 accent-text/bg0 6.17）。

### 任务 3 · 12 处主按钮去渐变

- **验收标准**：8 个文件 12 处主 CTA 的 `linear-gradient(180deg, var(--accent), var(--primary))`（含无空格变体）统一改纯色 `var(--primary)`，保留 `color:var(--on-primary)` / `box-shadow` / 圆角等其余声明；同色系功能 / 表面微渐变不误伤；Grep 主按钮渐变清零、保留项仍在；CDP 断言按钮 `background-image:none` 且底色为 `--primary`；`npm run check` 过。
- **完成证据（2026-12-14）**：8 文件 12 处全部替换（app-dialog / metronome / practice-log / settings / share-bg-crop / share-preview / tuner×2 / sheet-reader×4）。Grep 复核 `js/components` 剩余 12 处 `linear-gradient` 全为保留项（90deg 进度条 ×3、tap-btn / meter-wrap / 两个 sheet 表面 / 抽屉背景等 180deg 微渐变、分享裁剪参考线 ×2、分享卡 135deg Canvas、1 处注释），`var(--accent),var(--primary)` 组合 0 命中。
- **check.mjs 守护清单同步（计划外配套）**：原 `gradientButtons` 清单断言 7 个主 App 选择器「必须 180deg 渐变 + border:0」，改纯色后 `npm run check` 报 7 项失败；已把主 App 清单扩为完整 12 处 `solidPrimaryButtons`，断言改为「块内不得有 linear-gradient + background 必须含 var(--primary) + 不得有可见 solid 边框（border:0/none 放行；块内未声明则继承基类、跳过）」；gp-lite 播放页 `.play-btn` 本档保留渐变，单独保留原渐变 + border:0 守护。改后 `npm run check` 全绿。
- **CDP 运行时自检**：脚本 `%TEMP%\guitarshell\theme-direction-ac\verify-t2t3.mjs`（加载真实源码、不注入 token）。首次运行浅色 `.act.primary` 曾报旧渐变，定位为 **SW/Cache Storage 缓存 race**（boot 清理见 `sw:1,caches:1`，deep 页加载后又注册 SW，light 导航被旧 Cache 拦截；服务端 `http://127.0.0.1:8123/js/components/settings.js` 实际返回已是新代码）。改为每主题导航前注销 SW + 删全部 Cache + 清 localStorage + 清 HTTP 缓存后，深 / 浅各 8 个当前渲染的主 CTA 全部 `background-image:none`、底色分别 `rgb(210,156,86)` / `rgb(168,63,22)`，无 JS 异常。其余 4 处（app-dialog `.btn.confirm`、share 两个 `.btn.primary`、`.empty-action.primary`）为弹层 / 空态条件渲染，由 check.mjs 静态守护覆盖。
- **真机缓存结论**：`js/main.js` L301–327 已内置机制——dev 构建（`BUILD_STAMP` 含 `-dev.`，`isDev=true`）启动即注销全部 SW 并删除全部 Cache Storage；原生壳正式版则不注册 SW（`!isNativeShell()` 才注册）。故 dev APK 覆盖安装无旧 SW 缓存风险，**不改 sw.js 的 `-r3` 后缀**（保持最小改动）；dev 壳版本徽标显示 `dev HHmm`，可用于确认安装的是新包。
- **gp-lite 单测与产物同步（提交门禁）**：提交前跑 `node --test gp-lite/engine/tests/*.test.mjs` 首跑 252/253，唯一失败 `sheet-u1-tokens.test.mjs` 是「layout.css 单一来源 → player.html 必须由 build-player 注入」一致性断言：T2 改了 layout.css 但未重建产物，player.html 仍为旧 B1 token。跑 `npm run build:gp-lite` 重建 player.html / editor.html 后 **253 项全过**。`gp-lite/player.html`、`editor.html` 是入库生成页（.gitignore 中两行被注释，GitHub Pages 依赖），player.html 已注入新 token（`#161412/#F6F3EC/#D29C56/#A83F16` 等）随本次提交；editor.html 重建后内容与 HEAD 一致（仅 LF/CRLF 行尾 stat 抖动，`git diff` 为空）。player.html 内残留的 1 处 `#171108` 是 `tab-render-svg.js` L33 注释文字（非色值）；其余 `#171108` 均在 T4（index.html meta/防闪、theme.js META_COLORS、settings 胶囊、splash.html）与 T5（tab-render-svg THEMES/注释）范围，本档按节奏不改。

- **真机验收（2026-12-14）**：dev 包 `0.3.7-dev.20261214-2114`（commit `e286e6d`，code 158）经 `adb install -r` 覆盖安装到 ca14b16（23049RAD8C），用户本人真机查看四 Tab + 主按钮后反馈「实测可以，继续」，核心配色方向（深 A 中性暗室金 / 浅 A 中性底 + C1 橙红 / 12 处纯色按钮）确认通过，进入 T4–T7。

### 任务 4 · 元数据 + 胶囊 + 原生壳

- **验收标准**：① 三处 meta 色一致（`index.html` 静态 meta + 内联防闪脚本、`theme.js` META_COLORS 运行时权威、`manifest.json` 静态），深 `#161412` / 浅 `#F6F3EC`；② 设置外观胶囊两段＝新 bg0 + primary（深 `#161412/#D29C56`、浅 `#F6F3EC/#A83F16`），主题官方名暂留；③ `MainActivity` 系统栏 / 导航栏 / splash WebView 背景 rgb 与 `styles.xml` 冷启动 windowBackground 同步，Java / 资源编译通过；④ `splash.html` 仅背景层 3 变量（深 `--icon-bg/--bg2 #161412`、`--panel #1E1B18`；浅 `#F6F3EC`、`#FDFBF6`）对齐，蜗牛 / 轨道 / 脉冲 / 光晕 / 文字等品牌装饰色与动画不动；⑤ 真机冷启动 starting window → splash → 主界面无色差台阶（留 T7 出包后用户本人验收）。
- **完成证据（2026-12-14）**：7 文件 10 处改动——`index.html` L9 meta、L24 防闪；`manifest.json` L9–10；`theme.js` L12–15 META_COLORS；`settings.js` L204–207 胶囊四段；`MainActivity.java` L143–144 系统栏 rgb + 注释、L172–173 splash WebView 背景 + 注释（浅 `rgb(246,243,236)`、深 `rgb(22,20,18)`）；`styles.xml` L20–25 注释 + 两个 windowBackground；`splash.html` 深块 L26–32、浅块 L62–68（仅背景层与注释，装饰色保留）。Grep 全项目旧值（`#171108/#F4F1EA/#211809/#FCFAF4/#C98F4E/#5E4032` 与旧 rgb）在 T4 七个源文件 0 残留（剩余命中仅 CURRENT_TASK / CHANGELOG 历史叙述、T5 待改的 `tab-render-svg.js` / probe 与 gp-lite 构建产物）。`npm run check` 通过（v0.3.7，46 JS，SW 一致）；`gradlew compileReleaseJavaWithJavac processReleaseResources` BUILD SUCCESSFUL（`:app:compileReleaseJavaWithJavac` 重编译、`:app:processReleaseResources` 重处理，仅既有 deprecation 提示）。真机冷启动色差留 T7 完整包由用户本人验收。

### 任务 5 · 谱面同源 + gp-lite 重建

- **验收标准**：① `tab-render-svg.js` `THEMES.dark` surface `#1C1409→#1B1814`（＝新 `--score-paper`）、accent `#E8B96A→#F2C26E`（＝新 `--accent`，与播放头 `var(--playhead)=var(--accent)` 同源），浅色 surface `#ffffff` 与砖红 accent `#c8562a` 例外保留，其余五线 / 音符 / 和弦图中性色不整体暖化；② `probe-v4-03.mjs` L155/L184 surface 断言、L234 焦点环 `rgb(232,185,106)→rgb(242,194,110)` 同步；③ `npm run build:gp-lite` 重建 player/editor（不手改产物），产物内新值就位、旧值清零、砖红例外仍在；④ gp-lite 单测 253 全过、probe-v4-03 全过。
- **完成证据（2026-12-14）**：`tab-render-svg.js` 深色块 surface/accent + L33–36 注释同步（浅色 `#c8562a` 与 `#ffffff` 未动）；`probe-v4-03.mjs` 三处断言同步。`npm run build:gp-lite` 重建 player.html（698788 B）/ editor.html（442275 B），两产物均有实质 diff（共享模块内联，各 5 增 5 删）。Grep 产物：旧 `#1C1409/#E8B96A` 0 命中，新 `#1B1814/#F2C26E` + 砖红 `#c8562a` 共 11 处。`node --test gp-lite/engine/tests/*.test.mjs` **253/253 通过**（65 个测试文件）。`node gp-lite/bench/probe-v4-03.mjs` 自启 headless Edge（端口 29403、独立 profile、file:// 加载产物）**全部 ok、exit 0**：深色 surface `#1B1814`（staff `#5A5046`、chord/lyric fills 保留）、浅色 `#ffffff`、切回深色 `#1B1814`、键盘焦点环 `rgb(242,194,110)`，音量 / 面板 / 音符总线 / ChordPro / 运行期无异常（errors=0）。
- **范围说明**：`gp-lite/bench/probe-v3-02c.mjs` L271 仍含旧浅色 `rgb(244,241,234)` 断言，但它是 README 列出的历史手动探针（v3 系列），不被 `npm run check`、`engine/tests` 单测或 v4-03 回归链路引用，本档按最小范围不维护；若日后清理历史探针另立专项。

### 任务 6 · 文档同步

- **验收标准**：① `UI_DESIGN_SPEC.md` 渐变总规则与主按钮规格 / 表格行改为「主 CTA 纯色 `--primary`、去 accent→primary 渐变」，保留功能 / 表面微渐变、Tab 胶囊实心、页面光晕，圆盘弧渐变标为待优化；② `palette-guide.md` 版本说明、§2 九角色、§3 派生、§4.2 Android XML、§5 对比度（按新 token 重算）、§6 secondary 语义、§7 surface-raised 与 C2 指针同步，品牌 logo 口径保留；③ 两个 palette HTML 只换色值（浅色 Secondary 因 token 反转为近黑，卡片文字 class 配套 on-light→on-dark），Edge headless 重导 1200×1040 PNG；④ 旧 B1 五件套（2 HTML + 2 PNG + guide）先复制归档 `archive-v0.3.6-b1/` 再改；⑤ `BRAND.md` §3.1 深浅两行同步（主题官方名按口径 8 暂留），语义色 / logo 不动；⑥ `CHANGELOG.md` `[Unreleased]` 落「变更」段、只写用户可见变化；⑦ `TASK.md` 当前阶段单元格精简、§4 增圆盘弧待办；⑧ 入库提交仅 CHANGELOG / TASK / CURRENT_TASK（`docs/Standard` 与 palette 被 .gitignore 忽略，纯本地）。
- **完成证据（2026-12-14）**：
  - 本地不入库（`.gitignore` L62 忽略整个 `docs/`）：`UI_DESIGN_SPEC.md` 3 处（L124 总规则、L316 主按钮规格、L336 表格行）；`BRAND.md` §3.1 L117–118 两行；`palette-guide.md` 全文重写（版本说明 / §2 / §3 / §4.2 / §5 / §6 / §7 + 文件清单 + C2 指针）；`guitarshell-palette.html` 8 组 hex 替换、`guitarshell-palette-light.html` 6 组 hex + `.on-dark` 文字色 + Secondary 卡片 class 翻转；两张 PNG 经 Edge headless（独立 profile、`--window-size=1200,1040`、`--force-device-scale-factor=1`）重导，均 1200×1040（72.8 / 69.7 KB），Read 目检九卡色值、文字对比、版式无错位；B1 五件套已复制到 `docs/Standard/palette/archive-v0.3.6-b1/`（5 文件，Copy 非 Move，现行文件原地改）。
  - 对比度（WCAG 相对亮度 node 实测，与附录 A audit 锚点 7.19 / 5.89 / 6.17 / 3.37 一致）：深 正文 on bg0 14.14 / on bg1 13.19、标题 16.06、muted on bg0 7.28 / on bg1 6.79、accent on bg1 10.38、on-primary 7.19、on-success 4.50、on-danger 4.31；浅 正文 on bg0 13.38 / on bg1 14.34、muted on bg0 5.05 / on bg1 5.41、accent on bg0 3.37 / on bg1 3.61、accent-text on bg0 6.17、on-primary 5.89、on-success 4.83、on-danger 5.15。色板卡片文字补充：浅 Accent 深字 on `#C2701A` 3.97（粗体标签达 3:1，保留 on-light）、深 Muted 深字 on `#ACA28F` 6.93（保留）、浅 Secondary 浅字 on `#2B2722` 14.08（故 class 翻 on-dark）。
  - 入库：`CHANGELOG.md` / `TASK.md` / `CURRENT_TASK.md` 随本档提交（T6 hash 收口回填）。CHANGELOG `[Unreleased]` 按项目 CHANGELOG 惯例（参 0.3.7 仅 `**修复**` 段）本档只落 `**变更**` 段（dev 累积草稿，无新增功能、色差消除并入变更条目）；正式发布 0.3.8 的 GitHub Release note 再严格按新增 / 修复 / 变更三段、以 0.3.7 为基线整理。
  - **遗留（交用户定夺，未擅自扩范围）**：两个 palette HTML 按任务书「只换色值、版式不动」未改卡片描述文案与副标题「木质暖调」，其中浅色 Secondary 卡片描述仍写「奶白填充」，与新近黑色块矛盾；若要同步文案 / 主题命名（口径 8 暂留）另起小改。

### 任务 7 · 回归 + dev 包 + 真机验收

- **验收标准（立项原文）**：深 / 浅 × 四 Tab（乐谱 / 节拍器 / 调音器 / 记录）+ 320 宽边界 + 三弹层（乐谱排序下拉、全局设置抽屉 / 外观胶囊、调音器设置 / A4 卡）+ gp-lite 播放页回归通过；`npm run check` + gp-lite 253 单测 + CDP 回归全过；`npm run apk:dev` 出包（code 158、不 bump 五处正式版本字段）；明确告知开始真机验收，用户本人通过前不发布。
- **完成证据（2026-12-14，自动化 + 出包装机部分）**：
  - 门禁：T6 提交前 `npm run check` 通过；gp-lite 单测 `node --test gp-lite/engine/tests/*.test.mjs` **253/253**（65 文件）；出包后 `git status` 干净（无 gp-lite 行尾 / version.js 注入抖动）。
  - T7 CDP 回归脚本 `%TEMP%\guitarshell\theme-direction-ac\regress-t7.mjs`（TEMP 不入库；复用 9422 Edge CDP + 8123 静态服务，每主题清 SW/Cache/localStorage 后注入 `gs_theme`）：360×900 深 / 浅 × 四 Tab（`data-theme`、`--bg0`/`--primary` computed、横向溢出 `sw=360`、底栏 4 Tab `bottom=887` 在视口内）+ 三弹层 + 320×720 深 / 浅 × 四 Tab（`sw=320`、底栏可见），全程 **0 runtime error**。
  - **首轮 4 FAIL 排查（踩坑，非产品回归）**：调音器设置弹层深 / 浅各 2 项 FAIL（`#settingsMask` `hidden=false` 但 `show=false`、A4 文本未检出）。CDP 结构探查（`diag2/diag3`）定位：全页仅 **1 个** `<guitar-tuner>`、其 shadowRoot 内仅 1 个 `#settingsMask`，且该 mask 已正确 `show=true / opacity=1`；另一个同名 `#settingsMask` 来自 **`<guitar-metronome>`**（`metronome.js` L391，无 `hidden` 属性、纯 `.show` 控制，默认 `hidden=false/show=false`）。穿透式 `dq('#settingsMask')` 按 DOM 顺序先命中排在前面的 metronome mask，造成误判；A4 断言还因 `textContent.slice(0,200)` 截断、关闭断言 `show===false` 被 metronome 默认态绕过。**修复**：调音器段一律限定 `document.querySelector('guitar-tuner').shadowRoot` 内 `getElementById`；A4 改断言 `.a4-line` + `#a4SheetVal`（440）+ `#settingsMain .sheet-section` 三卡标题（调弦 / A4 校准 / 调准反馈）；点 `#settingsDone` 后等 650ms（`closeSettings` L738–740 退场 220ms 后才置 `hidden=true`）严格断言 `hidden===true && show===false`。重跑 **0 failure**。
  - gp-lite `probe-v4-03.mjs` 复跑**全 ok、exit 0**：深 surface `#1B1814`（staff `#5A5046`、无蓝黑 / 白底残留）、浅 `#ffffff`、切回深 `#1B1814` 重绘；音量面板 360 宽不溢出、触控高度可用；点按滑杆无焦点环、键盘 Tab 保留暖色 2px 焦点环 `rgb(242,194,110)`；音量增益 / 持久化 / ChordPro 隐藏音量行 / 音符总线 / `errors=0`。
  - 出包：`npm run apk:dev` **BUILD SUCCESSFUL in 16s**，产出 `dist/dev/GuitarShell-dev-20261214-2159-c689157.apk`（4.98 MB；`versionName=0.3.7-dev.20261214-2159`、`versionCode=158`，未 bump 正式字段）。
  - 装机：`adb install -r` 到 ca14b16（23049RAD8C / marble / Android 13）返回 **Success**；`pm list packages` 确认 `com.guitarshell` 为 `versionName=0.3.7-dev.20261214-2159` / `versionCode=158`。**已交还设备，待用户本人真机验收**（助手 ADB / CDP 不算真机验收）。
  - **真机验收重点（交用户）**：① 冷启动 starting window → splash → 主界面深 / 浅无色差台阶（T4 遗留）；② gp-lite 播放页深 / 浅谱面底色与键盘焦点环（T5 遗留）；③ 调音器设置 / A4 校准卡在新配色下观感（结构 UI-5 已在 0.3.7 真机通过，本次只看配色）；④ 整体深 A 中性暗室金 / 浅 A 暖底 + 橙红、12 处纯色主按钮，有无灰 / 闷 / 土 / 违和；⑤ 320 小屏边界 CDP 已覆盖，真机顺带看。真机结论待回填；用户本人通过且当轮明确「发布」前停在 dev，不碰 main / tag / Release。

## 附录 A：定稿 token（落地权威值，源自 shoot2.mjs finalize）

> 下列为用户拍板的 AS（深 A 纯色）与 LCS（浅 A 底 + LC 橙红纯色）完整输出；**品牌三色不采用脚本注入值，保留 layout.css 现值**（见口径 6）。落地时 `css/layout.css` 深 / 浅两块逐变量对照。

### A.1 深色 deep（A_DEEP，品牌色除外）

```css
--bg0:#161412; --bg1:#1E1B18; --bg2:#191613;
--surface-deep:#221E1A; --surface-raised:#2E2922; --surface-sunken:#24201B;
--surface-hover:#342E26; --surface-active:#3E372D;
--viewer:#0F0D0B; --score-paper:#1B1814;
--grad-end:#161412; --drawer-a:#221E1A; --drawer-b:#161412; --drawer-border:#4E4536;
--heading:#F6EFE1; --txt:#E9E1D1; --txt-soft:#CBBFA8; --muted:#ACA28F; --muted-soft:#807868;
--line:#352F27; --line-soft:#27221C; --line-strong:#4E4536; --line-warm:#8C6B3D; --scroll:#8C6B3D;
--primary:#D29C56; --secondary:#F6EFE1;
--accent:#F2C26E; --accent-text:#F2C26E;
--on-primary:#241705; --on-accent:#241705;
--chart-current:#F6EFE1; --chart-bar:#D29C56;
--dot-accent:#6b5131; --dot-beat:#3f3221; --dot-sub:#5c4c2f; --dot-sub-line:#F2C26E;
--tap-a:#3c2f20; --tap-b:#292219;
--edge-warm:#e2af62; --edge-handle:#bf9f73;
--success:#6B8E23; --success-text:#9FB86A; --danger:#B54A42; --danger-text:#D98D86;
--on-success:#1E1B18; --on-danger:#F3E8D6;
--card-bg:rgba(34,30,26,.72); --mask:rgba(8,6,4,.6); --shadow-color:rgba(0,0,0,.5);
--page-glow-primary:.14; --page-glow-success:.05;
--bg1-rgb:30,27,24; --bg2-rgb:25,22,19; --deep-rgb:34,30,26;
--primary-rgb:210,156,86; --accent-rgb:242,194,110; --secondary-rgb:246,239,225;
--heading-rgb:246,239,225; --txt-rgb:233,225,209; --muted-rgb:172,162,143;
--danger-rgb:181,74,66; --success-rgb:107,142,35; --shadow-rgb:0,0,0; --tint-rgb:255,255,255;
/* 品牌色保留现值，不采用脚本 brand-mark #C98A4B / brand-tile #131210：
   --brand-tile:#131216; --brand-mark:#B0763F; --brand-cream:#FBEACE; */
```

### A.2 浅色 light（A_LIGHT + LC_ACCENT，品牌色除外）

```css
--bg0:#F6F3EC; --bg1:#FDFBF6; --bg2:#F2EFE6;
--surface-deep:#FBF9F3; --surface-raised:#FDFBF6; --surface-sunken:#ECE7DA;
--surface-hover:#F1EDE2; --surface-active:#E8E1D0;
--viewer:#E2DCCB; --score-paper:#FFFFFF;
--grad-end:#F6F3EC; --drawer-a:#FBF9F3; --drawer-b:#F6F3EC; --drawer-border:#CFC7B5;
--heading:#2B2722; --txt:#2B2722; --txt-soft:#5C554A; --muted:#6E675B; --muted-soft:#8E877A;
--line:#E4DFD3; --line-soft:#EFEAE0; --line-strong:#CFC7B5; --line-warm:#C06A2E; --scroll:#C06A2E;
--primary:#A83F16; --secondary:#2B2722;
--accent:#C2701A; --accent-text:#9E3A14;
--on-primary:#FFF8F0; --on-accent:#2A2520;
--chart-current:#2B2722; --chart-bar:#C2701A;
--dot-accent:#d3a28c; --dot-beat:#e5cbbd; --dot-sub:#e5c9a9; --dot-sub-line:#C2701A;
--tap-a:#e6cfc1; --tap-b:#eee1d7;
--edge-warm:#b55818; --edge-handle:#8b5339;
--success:#506E1B; --success-text:#506E1B; --danger:#A63E36; --danger-text:#8E332C;
--on-success:#F3E8D6; --on-danger:#F3E8D6;
--card-bg:rgba(253,251,246,.9); --mask:rgba(42,37,32,.38); --shadow-color:rgba(74,52,24,.18);
--page-glow-primary:.08; --page-glow-success:.04;
--bg1-rgb:253,251,246; --bg2-rgb:242,239,230; --deep-rgb:251,249,243;
--primary-rgb:168,63,22; --accent-rgb:194,112,26; --secondary-rgb:43,39,34;
--heading-rgb:43,39,34; --txt-rgb:43,39,34; --muted-rgb:110,103,91;
--danger-rgb:166,62,54; --success-rgb:80,110,27; --shadow-rgb:74,52,24; --tint-rgb:255,255,255;
/* 品牌色保留现值，不采用脚本 brand-mark #C25A24：
   --brand-tile:#FFFFFF; --brand-mark:#A46B40; --brand-cream:#FBEACE; */
```

> 对比度（shoot2 audit，0 FAIL）：深 `on-primary #241705` on `primary #D29C56` ≈ 7.19:1；浅 `on-primary #FFF8F0` on `primary #A83F16` ≈ 5.89:1、`accent-text #9E3A14` on bg0 ≈ 6.17:1、`accent #C2701A` on bg0 ≈ 3.37:1（图标 / 大字阈值）。浅 `--secondary` 随 heading 取深色，全仓仅 `tuner.js:78` 仪表槽 `rgba(var(--secondary-rgb),.04)` 一处使用（极淡内阴影），无填充用途。

## 附录 B：C2 乌木银备选存档（本次不实现）

> 来源：第二批对比 `shoot2.mjs` 的 C2A / C2B，用户 2026-12-14 拍板「本次先存档」。C2 原始暖琥珀 accent（深 `#E0A458` / 浅 `#9C7028`）已被用户否决（暖琥珀点缀违和），下列为去暖琥珀后的冷调定稿值。

**C2A 纯银（零彩色硬件感）**

- 深：bg0 `#141518`、bg1 `#1B1D21`、bg2 `#17191D`、sd `#202329`、raised `#2B2F37`、sunken `#24282F`、hover `#353A44`、active `#404652`、viewer `#0D0E11`、paper `#1A1D22`、heading `#EEF1F5`、txt `#DDE2E9`、soft `#B4BCC8`、muted `#98A1AF`、muted2 `#6E7785`、line `#2E323A`、line2 `#23262D`、lineStrong `#454B56`、lineWarm `#4A515D`、primary `#B9C1CD`、accent `#D7DDE7`、accentText `#D7DDE7`、onPrimary `#141518`、onAccent `#141518`、chartBar `#B9C1CD`、chartCurrent `#EEF1F5`、brandMark `#C7CDD8`。
- 浅：bg0 `#F3F5F8`、bg1 `#FFFFFF`、bg2 `#EDF0F4`、sd `#F7F9FB`、raised `#FFFFFF`、sunken `#E4E9F0`、hover `#EDF1F6`、active `#DDE4EC`、viewer `#DCE2EA`、paper `#FFFFFF`、heading `#20242C`、txt `#20242C`、soft `#525B68`、muted `#646D7B`、muted2 `#8A93A1`、line `#DDE3EB`、line2 `#EAEFF4`、lineStrong `#C2CAD6`、lineWarm `#AEB7C4`、primary `#2E333C`、accent `#5B6675`、accentText `#46505E`、onPrimary `#FFFFFF`、onAccent `#FFFFFF`、chartBar `#5B6675`、chartCurrent `#20242C`、brandMark `#3A414D`、shadow `rgba(30,34,44,.16)`。

**C2B 银 + 钢青（多一点冷色焦点）**

- 深：在 C2A 深基础上 accent `#7FA6C4`、accentText `#9CC0DA`、onAccent `#141518`、lineWarm `#46545F`、chartBar `#7FA6C4`（其余同 C2A 深）。
- 浅：在 C2A 浅基础上 accent `#3E6E8F`、accentText `#35607E`、onAccent `#FFFFFF`、lineWarm `#A9BCCB`、chartBar `#3E6E8F`（其余同 C2A 浅）。

**未来启用条件**：① `js/services/app/theme.js` 白名单从 `deep/light` 扩到第三主题（含 `META_COLORS`、favicon 路径策略）；② 设置外观主题网格加第三张胶囊（`settings.js` L27–28 / L204–207 范式）；③ `index.html` 内联防闪脚本与 `manifest.json` 主题色策略；④ 全套派生 / rgb 与 `--*-rgb` 按附录 A 同样方式补齐；⑤ 原生壳 `MainActivity` / `styles.xml` / `splash.html` 增加第三套背景；⑥ 真机验收。C2 对比图在 TEMP `shots2/compare2-*-{metronome,tuner,reader,log}.png`（任务结束随 TEMP 删除，权威值以本附录为准）。

## 附录 C：圆盘弧 Canvas 渐变现状与待优化记录（本次不改）

- **现状位置**：节拍器 `js/components/metronome.js` `drawKnob`（约 L981–1048）：轨道 L996–997 用 `--line`；已播放弧 L999–1005 用 Canvas 三停渐变，色标依次为 `--heading`（L990 `handleColor`）→ `--accent`（L1002）→ `--primary`（L1003）；手柄圆点 L1036–1047 用 heading 填充 + accent-rgb 阴影 + `--edge-handle` 描边。乐谱迷你播放器 `js/components/sheet-reader.js` `drawMmKnob`（约 L3381–3397）同款（L3389–3392）。
- **主题色读取**：`themeColor()` 在 `js/services/app/theme.js` L124–127 读 computed style；重绘触发点：主题变化回调 `metronome.js` 约 L612、ResizeObserver 约 L2343、初始化约 L2342、BPM 变化约 L1246 / L1694。
- **用户结论（2026-12-14）**：圆盘弧**保留渐变**，但「原渐变需要优化」，**本次暂不修改、只记录**。第三批对比（`shoot3.mjs` 把 Canvas 渐变强制为 primary 纯色 / accent 纯色）仅用于验证、不落地。
- **后续专项可考虑方向（仅备忘，不在本档实施）**：减少 heading→accent 的明度跨度、改为更柔和的同色系过渡，或在真机上对比纯色弧 / 两停渐变后再定；改时两处 `drawKnob` / `drawMmKnob` 必须同步，并补 CDP 截图与真机验收。
