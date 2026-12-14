# CURRENT_TASK-0.3.6-dev-ui-consistency

- **状态**：2026-12-14 立项建档（承接 v0.3.6 发布后用户提出的 5 项 UI 改进 + 2 项已拍板遗留）；**UI-1~UI-5 + M1 已由用户本人真机 / 浏览器验收通过（2026-12-14，dev 包 `0.3.6-dev.20261214-1723`，用户原话「真机，1-5 都没有问题。m1 也没有问题」）**；T1 为入库测试脚本（`f4967a5`，gs_032 跨页冒烟 26/26），无需视觉验收。真机验收时用户另发现 **UI-6**（普通阅读器阅读区底色与标题栏不一致；经「先讨论、对齐意见、不改代码」后拍板方案 A，「页面底色」指阅读区背景 viewer 而非 PDF / 图片纸张本身），代码已完成并推 dev（`72fab5b`，CDP 96/96）；**UI-6 已由用户本人真机验收通过（2026-12-14，dev 包 `0.3.6-dev.20261214-1757`，用户原话「没有问题，都验证通过了」）**。至此本档 8 项（UI-1~6 + M1 / T1）全部收口；用户当轮明确授权发布 **v0.3.7**（正式包装机后不再安排真机复测、直接发布），发布按 VERSIONING.md 走 dev→main / tag / GitHub Release 流程。每任务完成立即提交推 dev。
- **基线**：`0.3.6` / `versionCode 157`（2026-12-14 已发布，tag `v0.3.6`=`e4205fd`，Release `480662018`）；建档前 dev HEAD `3270e56`（dev/main/origin 四 ref 一致，D1–D8 归档重建提交）。
- **目标版本**：不预占（0.3.6 已发布，本档为其后 dev 累积；达到规划节点再按 VERSIONING.md 定 0.3.7 / 0.4.0）。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.6-dev-browser-regression-debt.md](docs/archive/0.3.X/CURRENT_TASK-0.3.6-dev-browser-regression-debt.md)（D1–D8 浏览器回归债务，2026-12-14 归档本地、合 main `c08f1bc`；docs 不入库）。
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节、2026-12-14 用户 UI 反馈与拍板（推进顺序 + 两个拍板点）。

> 本档收 5 项 UI 反馈（UI-1~UI-5）+ 2 项已拍板遗留（M1 meta theme-color、T1 gs_032 跨页冒烟），真机验收时追加 **UI-6**（普通阅读器阅读区底色对齐标题栏）；其中 **UI-2 合并遗留 c 的顶栏部分**（GP-lite 外壳对齐 bg0）。不碰播放 / 音频 / 双轨 / 谱面渲染算法 / 原生壳；横屏双轨 / 连音线专项仍在 TASK.md §4 待立项、不并入。

## 本档目标

把用户 2026-12-14 提出的 UI 改进与遗留按依赖顺序收口：① 修书架排序下拉二次点击不收回；② GP-lite（gp/gt/cho）顶栏与原生状态栏、meta 行统一 bg0，消除异色条带（=遗留 c 的顶栏部分）；③ 普通阅读器（pdf / 图片 / txt / md）标题栏去细线、去按钮细框并对齐 GP-lite；④ GP-lite 顶部 BPM 条紧凑化（未调速时「原速」不占位）；⑤ 调音器 A4 校准恢复标准卡片；顺带同步 meta theme-color（M1）并补 gs_032 跳转 / 草稿加载冒烟（T1，作为 GP-lite 改动的安全网）。

**推进顺序（用户 2026-12-14 认可）**：第 0 波主 App 小修 `UI-1 / UI-5 / M1`（独立、低风险，浏览器四抽一）→ 第 1 波 GP-lite 专项 `T1`（先铺回归网）→ `UI-2` → `UI-4`（同模板一次 build / 真机）→ 第 2 波 `UI-3`（依赖 UI-2 顶栏定稿，避免对齐未定稿基准返工）。每完成一个任务立即提交推 dev，不攒批量；代码提交同批补 CHANGELOG `[Unreleased]`（TASK 规则 13）；视觉类用户本人真机验收，未明确「发布」不推 main / 不打 tag / 不建 Release。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| UI-1 | 〔第0波〕书架排序下拉二次点击收回（修 scrim/按钮 toggle 穿透） | P1 | 菜单打开后再点触发钮、点遮罩、选选项都能可靠关闭，不闪关重开 | 深/浅 360×900：三种关闭方式均正常、无重开；`aria-expanded` 与 `hidden` 同步；320 宽不溢出 | 真机通过（`40ed590`，2026-12-14） |
| UI-5 | 〔第0波〕调音器设置 A4 校准恢复标准卡片 | P2 | A4 区块与相邻设置项同款卡片（底/边/圆角/内边距） | 深/浅设置弹层 A4 与相邻 `.sheet-section` 视觉一致；步进器 + 440/442 chip 不溢出、功能不变 | 真机通过（`e968949`，2026-12-14） |
| M1 | 〔第0波〕meta theme-color 同步新 bg0（遗留 b） | P2 | 浏览器/PWA 地址栏色与 App bg0 一致 | theme.js 常量 + index.html 静态/内联 meta + manifest 同步为 `#171108/#F4F1EA`；浏览器/PWA 目检；真机状态栏由原生控制 | 浏览器/PWA 通过（`b5ba141`，2026-12-14） |
| T1 | 〔第1波前置〕补 gs_032 gp-lite 跳转/草稿加载冒烟（遗留③） | P1 | 书架 GTM 卡 → GP-lite 草稿播放页整页跳转与渲染有自动化回归 | 新增 `tests/browser/gs_032.py` 可独立跑通：写 localStorage + 跳 `player.html?draft=1` + 读草稿渲染无报错；README 列入口 | 已完成（`f4967a5`，26/26） |
| UI-2 | 〔第1波〕GP-lite 顶栏/安全区统一 bg0（合并遗留 c 顶栏部分） | P1 | gp/gt/cho 顶栏与原生状态栏、meta 行同色，无色带 | `build:gp-lite` 后真机：状态栏→安全区→`#topbar`→meta 无明显色带、顶栏无下边框；深/浅 + 393dp 样张 | 真机通过（`5245482`，2026-12-14） |
| UI-4 | 〔第1波〕GP-lite 顶部 BPM 条紧凑化（最小改法） | P2 | 未调速时「原速」不占位，整条更短不拥挤 | 未调整无「原速」空位、文本宽度贴合；调速后「原速」出现可复位；与「更多」面板 BPM 状态同步；gp-lite 单测过 | 真机通过（`bfa8895`，2026-12-14） |
| UI-3 | 〔第2波〕普通阅读器标题栏对齐 GP-lite（去细线/去按钮框） | P2 | pdf/图片/txt/md 标题栏与 GP-lite 同款干净样式 | `#readerToolbar` 去下边框、返回/更多 icon-only 去框去底，底色与 UI-2 定稿一致；393dp 四类格式样张 + 真机目检 | 真机通过（`ace4af3`，2026-12-14） |
| UI-6 | 〔第3波〕普通阅读器阅读区底色对齐标题栏（.viewer / 全屏 host 统一 --bg0） | P2 | 标题栏与下方阅读区、全屏底同色，无色带 | 深/浅 × pdf/图片/txt/md：toolbar/viewer/host 三底色均=--bg0 且两两相等、间隙 0；纸张投影 / 章节高亮 / 悬浮钮不回归 | 真机通过（`72fab5b`，2026-12-14） |

> 规则：一行一个可独立验收任务；「验收」列只写一两句可观察现象或关键断言，完整根因 / CDP 断言 / 截图 / 踩坑 / 真机结论放表后「执行记录」；「状态」列只写简短结论 + 提交 hash。

## 已定口径

1. **（2026-12-14 立项，顺序）** 不按「先 UI 还是先遗留」二选一：UI-2 与遗留 c 的顶栏部分是同一件事（合并）；M1 极小插队第 0 波；T1 是 GP-lite 改动安全网、置于第 1 波最前；UI-3 依赖 UI-2 定稿、排第 2 波。
2. **（UI-2/c 顶栏色，用户拍板按建议）** GP-lite 顶部安全区渐变（`player.template.html` L60-64）与 `#topbar`（L66-77，现 `--surface-deep`）统一改 `--bg0`（deep `#171108` / light `#F4F1EA`），与原生状态栏（配色专项任务 5 已同步 bg0，见 `css/layout.css` L210-213 注释）、`.meta` 行、主 App 顶栏连成一体；**顶栏不设下边框**（对齐主 App 口径），靠 meta 胶囊 `--panel`(bg1) 与间距分层；底部 transport 悬浮胶囊（bg1 + border + 圆角 14）是有意的悬浮控件，保持不动。本任务仅覆盖顶栏 / 顶部安全区这一已拍板项；GP-lite 外壳若另有统一项，仍留 TASK.md §4「GP-lite 外壳统一」专项，不在本档扩范围。
3. **（UI-4 范围，用户拍板按建议）** 先做最小改法：顶部「原速」按钮未激活由 `visibility:hidden`（仍占 26px）改为不占位（`display:none` 或切 `hidden`，与「更多」面板 `.bpm-reset[hidden]{display:none}` 一致），`#meta-bpm-text` 固定宽 50px 按实际内容（tabular-nums）收紧；保留顶部「原速」复位。**不做**「顶部只留数值 + ±、原速 / 精确输入收进更多面板」的彻底重构；真机仍嫌长再另议。
4. **（UI-3 对齐基准）** 等 UI-2 顶栏色 / 高 / 按钮 / 分隔定稿后再做：`#readerToolbar` 去 `border-bottom`（`sheet-reader.js` L49）、标题栏 `#btnBack/#btnMore`（`.tool-btn.icon-only`，L51-57 / L71）去 `border` 与 `background`、对齐 GP-lite `.icon-btn`（template L225-242：无框透明、44×44、radius12）；底色统一到 UI-2 定稿 token；限定 `#readerToolbar` 作用域，不影响 `.reader-more` 展开行按钮（L86-90 已去框）与 PDF / 图片 / 文本渲染。
5. **（UI-1 修法）** 复用 `js/services/ui/ui-layer.js` `bindBackdrop`（L109-143）的「pointerdown + pointerup 都在遮罩、click 阶段才关闭」范式，或等价的「本次手势已被遮罩处理则抑制随后按钮 click」标志位；消除 `sortScrim.onpointerdown`（L1577-1580）立即移除遮罩导致 click 穿透到 `sortBtn` 重开（L1573-1576）；不改排序功能、`aria-haspopup/expanded/controls` 与选项逻辑。
6. **（UI-5 卡片）** 去掉 `.a4-section`（`tuner.js` L207）的 `padding:0;border:none;background:transparent` 归零，恢复 `.sheet-section`（L182：`surface-deep` 底 / `--line` 1px 边 / radius12 / padding9 / gap6）；内部 `.a4-line`（L208-214）在卡片内复核间距与不溢出；不动 A4 算法、`localStorage` 与 440/442 快捷逻辑。
7. **（M1 三处同步）** 共 3 个代码位置：`js/services/app/theme.js` `META_COLORS`（L12-15）+ 运行时 `setAttribute`（L61）、`index.html` L9 静态 `<meta name="theme-color">`、`index.html` L24 首屏内联脚本三元；deep/light 两套旧色 `#121110/#F3EDE3` 统一替换为 `#171108/#F4F1EA`。`theme.js` 运行时会覆盖静态 meta，漏改则首屏后被旧色覆盖；改后浏览器 / PWA 地址栏目检，真机状态栏由原生 `MainActivity` / `ThemeBarsPlugin` 控制、不受影响。
8. **（T1 脚本）** 新增 `tests/browser/gs_032.py`（现有最大 gs_031，无 gs_017，顺延 032）；覆盖 `openGpLiteDraft`（`sheet-reader.js` L2534-2543：写 3 个 localStorage key + `URLSearchParams({draft:1,scoreId})` + `appendNativeAppParam` / `appendGpLiteBuildHint` + `location.href` 整页跳 `gp-lite/player.html?draft=1`），播放页读草稿渲染、无 console 错误；整页导航后 CDP 需在同一 target 监听 `frameNavigated` 再 evaluate（参考 gs_016/027/029 的就绪等待加固，避免 flaky）；同步 `tests/browser/README.md` 端口 / 脚本表；GP-lite 引擎另有单测，不重复。
9. **（版本与发布）** 本档为 `0.3.6` 发布后 dev 累积，不预占版本号；不发版、不打 tag、不建 Release、不构建正式 APK；dev 包仅在用户明确要求时出（`npm run apk:dev`）；正式发布仍需用户本人真机验收 + 当轮明确「发布」，助手 ADB / 截图 / CDP 不算验收。
10. **（流程与文档）** 每任务完成立即提交推 dev、不攒批；代码提交同批补 `CHANGELOG.md` `[Unreleased]`（规则 13）；任务表保持精简、细节进执行记录；`docs/` 整个 gitignore、归档与 spec 仅本地；本档完成后按规则 15 归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.6-dev-ui-consistency.md` 并重建空模板，同时按规则 4 把 TASK.md §4 中已收口的 M1 / T1 / UI-2(c) 待办同次移出（未完成的 GP-lite 外壳其余项、横屏专项保留）。

## 技术落点

- `js/components/sheet-reader.js`：UI-1（`.sort-scrim` L144、`.sort-menu` L127-134、`closeSortMenu/openSortMenu` L1546-1558、`sortBtn.onclick` L1573-1576、`sortScrim.onpointerdown` L1577-1580、`trackLayer` L1002-1011）；UI-3（`.toolbar` L49、`.tool-btn` L51-71、`readerHTML` L545-554、`.reader-more` L78-91）；T1 跳转源 `openGpLiteDraft` L2534-2543、调用点 L2564 / L2750。
- `js/components/tuner.js`：UI-5（`.sheet-section` L182、`.a4-section/.a4-line` L207-221、A4 HTML L358-368、A4 状态 L461-490）。
- `js/services/app/theme.js` + `index.html`：M1（L12-15 / L61；L9 / L24）。
- `gp-lite/engine/pages/player.template.html`：UI-2（shell 渐变 L55-65、`#topbar` L66-77、`.meta` L90-106、`<header id="topbar">` L1223-1230）；UI-4（`.meta-bpm*` CSS L148-206、顶部 BPM HTML L1235-1240、更多面板 BPM L1273-1279 与 `.bpm-reset` L860-870）；改后 `npm run build:gp-lite` 生成 `gp-lite/player.html`（产物入库、不手改）。
- `tests/browser/gs_032.py`（新增）+ `tests/browser/README.md`（登记）：T1。
- `js/services/ui/ui-layer.js`：`bindBackdrop` L109-143 为 UI-1 范式参考（不改）。
- `css/layout.css`：仅 token 事实源（deep `--bg0 #171108` / `--surface-deep #221809`，light `#F4F1EA` / `#FBF8F1`；顶栏统一 bg0 注释 L210-213），本档原则上不改，除非真机发现需新增 token。

## 风险与回退

- **UI-1 事件竞争**：修法须同时保住「点外部关闭」「选项选择关闭」「aria 状态」；优先复用 `bindBackdrop` 成熟范式，改完深/浅 + 320 宽 + 真机点按验证；纯前端事件改动，可 git 回退。
- **UI-2 原生衔接**：浏览器看不到原生状态栏，色带是否消除必须真机 `ca14b16` 目检；只改 GP-lite 模板外壳硬编码色、不动 `layout.css` token 源；`build:gp-lite` 产物 `player.html` 须随代码提交。
- **UI-3 基准依赖**：必须等 UI-2 顶栏定稿再动，避免对齐后返工；样式限定 `#readerToolbar`，勿波及 `.reader-more` 与内容区。
- **UI-4 双控件同步**：顶部 meta 胶囊与「更多」面板精确 BPM 是两套控件、状态需同步；改占位方式时核对 JS 同步与 `gp-lite/engine/tests` 单测，不做功能重构。
- **M1 覆盖顺序**：`theme.js` 运行时 `setAttribute` 会覆盖静态 meta，三处必须同批改，否则首屏后回退旧色。
- **T1 跨页导航 flaky**：整页跳转后 CDP target 切换需等 `frameNavigated` / 新 target 就绪，参考 gs_016/027/029 启动等待加固；脚本失败先判 flaky 还是真缺陷，不静默 skip。
- 本档全部为 UI 样式 / 交互、测试脚本与文档改动，无播放 / 音频 / 数据 / 原生壳逻辑变更，回退成本低。

## 边界

- **发布硬门槛（最高优先级，沿用模板）**：①「打包正式版」只等于出包 + 交用户，到此为止，推 main / tag / Release 一步不做；②出包后必须用户本人真机实测，助手 ADB / 截图 / CDP 不算验收（除非当轮明确免测）；③用户实测通过 + 当轮明确「发布 / 发正式版 / 可以发」才构成发布授权；④动手前复述版本号 / 验证人 / 发布指令，缺一项停在 dev；⑤发布后 asset 不可替换 / 删除 / 重传，有问题发新版本。
- **真机协作**：动真机前明确告知「开始」并获同意，结束明确交还；需接管单独请求。
- **不碰**：播放 / 音频 / 双轨 / 谱面渲染算法 / 原生壳；横屏双轨与连音线专项（TASK §4 待立项）；UI-4 顶部 BPM 彻底重构（除非真机拍板）；UI-3 不重构 reader-more 弹层与 PDF / 图片 / 文本渲染；T1 只加测试、不改产品代码（发现真缺陷另立修复档）。
- 临时文件 / 截图 / 探针放 `%TEMP%\guitarshell\ui-consistency\`，阶段末清理；`dist/` 只放 APK 与 7z；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。

## 回归与发布口径

- **第 0 波（UI-1 / UI-5 / M1）**：固定 360×900 / deep 一组（四抽一）；UI-1 交互补深/浅 + 320 边界，UI-5 深/浅设置弹层，M1 浏览器 / PWA 地址栏目检；视觉项建议用户真机过一眼。
- **第 1 波（T1 / UI-2 / UI-4）**：`npm run build:gp-lite` + `node --test gp-lite/engine/tests/*.test.mjs` + `gs_032.py` 跑通 + 393dp 样张（顶栏衔接、BPM 条、meta 横滑）；UI-2 / UI-4 真机 `ca14b16` 验收（状态栏→顶栏→meta 色带、BPM 观感），助手验收不算。
- **第 2 波（UI-3）**：393dp 样张覆盖 pdf / 图片 / txt / md 四类 + 深/浅 + 真机目检。
- 提交前 `npm run check`（含 check-workspace）必须通过；每任务立即推 dev；CHANGELOG `[Unreleased]` 同批；本档全部完成并经用户验收后，按用户指令决定是否 ff 合 main（不默认合），归档为本地 `docs/archive/0.3.X/` 并重建空模板。

## 执行记录

> 随任务完成追加：每个任务一个 `### 任务 ID` 小节，写根因、改动、CDP / 截图证据、提交 hash、真机结论；任务表只留摘要与 hash。

### 任务 UI-1：排序下拉二次点击收回

- **根因**：菜单打开时全屏 `#sortScrim`（fixed inset:0、z-81）盖在 static 的 `#sortBtn` 之上；旧代码 `sortScrim.onpointerdown` 在 pointerdown 阶段立即 `preventDefault()+closeSortMenu()` 隐藏遮罩，触摸场景浏览器随后补发的兼容 click 穿透到刚露出的 `#sortBtn`，其 onclick 见 `sortMenu.hidden===true` 又调 `openSortMenu()`，表现为闪关重开（鼠标合成事件因 pointerdown `preventDefault` 严格抑制后续兼容 click 而不复现；真机触摸必现）。
- **改动**：`js/components/sheet-reader.js` L1577-1579 删去 `sortScrim.onpointerdown` 块，改用项目统一的 `bindBackdrop(sortScrim, closeSortMenu)`（`js/services/ui/ui-layer.js` L109-143：pointerdown/pointerup 都落在遮罩、且 click target===mask 时才在 click 阶段关闭），整个手势期间遮罩保持为 click 目标，从根因消除穿透；排序功能、`aria-*`、选项逻辑不变。diff +3/−4。
- **CDP 证据（360×900/mobile/deep，真实 Input 事件；脚本 `%TEMP%\guitarshell\ui-consistency\verify_ui1.py`，临时不入库）**：
  - 旧代码 + 真实 touch：C 场景「菜单打开后再点触发钮中心 (304,75)」在 50/250/750ms 采样均为 `menuHidden=False / expanded=true`（稳定重开），C FAIL、退出码 1，与真机现象一致；B2 证明打开时按钮中心经 `shadowRoot.elementFromPoint` 命中 `#sortScrim`。
  - 修复后 + 真实 touch：C 三采样点均 `hidden=True / expanded=false` 稳定关闭；A/B/D/E/F/G 共 14 项全 PASS（含点空白遮罩不穿透进阅读器、oldest/name 选项选择后文案与 `aria-selected` 同步、运行期无异常），退出码 0。
  - 修复后 + CDP 鼠标：14 项全 PASS（鼠标路径本就不复现，作无回归对照）。
  - 踩坑：触摸 GREEN 前两次在页面就绪阶段偶发 `state not ready`（连续启动 headless Edge 的环境抖动，非代码问题——同份代码鼠标通过、清理残留进程并干净重跑后触摸全过）。
- **截图**：`%TEMP%\guitarshell\ui-consistency\shots\ui1_1_open.png`（菜单展开、按钮中心被 scrim 覆盖）、`ui1_2_closed_reclick.png`（再点后稳定关闭）。
- **提交**：`40ed590`（代码 + CHANGELOG `[Unreleased]` 修复条目；pre-commit `npm run check` 通过；已推 dev `f11838e..40ed590`）。
- **真机结论**：✅ 2026-12-14 用户本人真机验收通过（dev 包 `0.3.6-dev.20261214-1723`）。

### 任务 UI-5：A4 校准卡片化

- **根因**：A4 区块 HTML 为 `class="sheet-section a4-section"`，而 `.a4-section{padding:0;border:none;background:transparent}`（tuner.js 原 L207）把 `.sheet-section`（L182：`surface-deep` 底 / `--line` 1px 边 / radius12 / padding9 / gap6）的卡片外壳全覆盖成透明无框，导致它在「调音」「调准反馈」等卡片之间无底色、无边框、风格割裂。
- **改动**：`js/components/tuner.js` 删除该归零规则（原 L207，留一行注释说明沿用 `.sheet-section`），并把 HTML L358 的冗余 `a4-section` class 移除（全项目 grep 确认无测试 / JS 引用，仅 CSS+HTML 两处）；A4 区块完全沿用标准 `.sheet-section`，内部 `.a4-line` 布局不动。diff +2/−2。
- **CDP 证据（360×900/mobile，深+浅双主题；脚本 `%TEMP%\guitarshell\ui-consistency\verify_ui5.py`，临时不入库）**：
  - 深 / 浅各跑一次，A4 section 与相邻标准卡片（「调准反馈」）的 21 项外壳 computed style（底色 / 四边宽样式色 / 圆角 / 四向内边距 / display / flex / gap）**0 差异**；deep 底 `rgb(34,24,9)`=#221809、边 `rgb(58,43,20)`=#3A2B14，light 底 `rgb(251,248,241)`=#FBF8F1、边 `rgb(226,221,210)`=#E2DDD2，均 radius12 / padding9。
  - 无横向溢出（section 与 `.a4-line` 的 scrollWidth−clientWidth=0），`−`/`+`/440/442 均在卡片边界内（deep 卡片 x=35..325，minus 左 45、442 右 315）。
  - A4 功能冒烟：独立 profile 默认 440 且 440 chip 高亮 → 点 442 变 442 且 442 高亮 → `+` 变 443 → 点 440 复位 440；运行期无异常。
  - 现成回归 `tests/browser/gs_026.py`（调音器设置，360×900/deep 一组）EXIT=0 全过（A4 442/440、Drop D、点弦试听、自定义编辑器、返回键层级、持久化等），无 FAIL。
- **截图**：`%TEMP%\guitarshell\ui-consistency\shots\ui5_deep_settings_top.png`、`ui5_deep_a4_card.png`、`ui5_light_a4_card.png`（深 / 浅 A4 卡片与相邻卡片同款）。
- **提交**：`e968949`（代码 + CHANGELOG `[Unreleased]` 修复条目；pre-commit `npm run check` 通过；已推 dev `9f8bcdd..e968949`）。
- **真机结论**：✅ 2026-12-14 用户本人真机验收通过（同上 dev 包）。

### 任务 M1：meta theme-color 同步

- **范围补全（相对任务书口径 7）**：全局排查旧色 `#121110/#F3EDE3` 时发现任务书漏列 `manifest.json` L9-10 的 `theme_color` / `background_color`（均 `#121110`），而 `index.html` L34 以 `<link rel="manifest" href="./manifest.json">` 引用它——这是 PWA 地址栏 / 安装后启动屏色的直接来源，属本任务「浏览器 / PWA 一致」目标的必要位置，故一并同步（manifest 为静态单套，固定 deep `#171108`，不随运行时主题切换）。另：`lab/audio-lab.html` L11/L100/L111 自带一套旧 bg0 CSS 变量，但该页无 theme-color meta、属独立试验台页面配色，不在 meta / 地址栏范围，本次不改，如需对齐另立小修。
- **改动（3 文件 4 处）**：`js/services/app/theme.js` `META_COLORS` L13-14 改 `#171108/#F4F1EA`（L61 运行时 `setAttribute` 引用常量，自动生效）；`index.html` L9 静态 meta 改 `#171108`、L24 首屏内联三元改 `#F4F1EA : #171108`（避免 theme.js 加载前首屏闪旧色）；`manifest.json` L9-10 两字段改 `#171108`。
- **CDP 证据（360×900/mobile；脚本 `%TEMP%\guitarshell\ui-consistency\verify_m1.py`，临时不入库）**：全新 profile 默认 deep 首屏 `meta=#171108`（静态 meta + 内联 + theme.js 默认三处一致）；切 light 运行时 `meta=#F4F1EA`；切回 deep `meta=#171108`；`fetch('./manifest.json')` 读到 `theme_color/background_color` 均 `#171108`；运行期无异常。静态 grep 确认三文件旧色零残留、新色 6 处就位；`npm run check` 通过（SW 缓存与版本一致，manifest 改动不影响）。
- **截图**：`%TEMP%\guitarshell\ui-consistency\shots\m1_deep_top.png`（仅页面视口；headless 不渲染浏览器地址栏 chrome）。
- **提交**：`b5ba141`（代码 + CHANGELOG `[Unreleased]` 修复条目；已推 dev `d103e7c..b5ba141`）。
- **人工验收结论**：✅ 2026-12-14 用户本人浏览器 / PWA 目检通过（M1 无问题）；headless CDP 截不到浏览器 chrome，助手断言只证明 meta / manifest 取值正确；真机状态栏 / 导航栏由原生 `ThemeBarsPlugin` + `styles.xml` 控制（配色专项任务 5 已同步 `#171108/#F4F1EA`），不受本次网页 meta 改动影响。

### 任务 T1：gs_032 跨页冒烟

- **目标（补 D6 缺口）**：gs_031 刻意不点 GTM 卡（整页跳转销毁本页上下文、阻断其数据层断言），「书架 GTM/CHO 卡 → `openGpLiteDraft` → 整页跳 `gp-lite/player.html?draft=1` → 播放页读草稿渲染」这条跨页链路此前无自动化覆盖；本任务新增独立 Python CDP 回归 `tests/browser/gs_032.py`（编号顺延 gs_031，默认 CDP 端口 9412、360×900），**只加测试、不改产品代码**。
- **方案**：沿用 gs_031 自包含 CDP 框架（自动探测 Edge/Chrome、起 `http.server 8123`、独立临时 profile、收集式 check），增强三处：① `Page.enable` + `Page.addScriptToEvaluateOnNewDocument` 在每个新文档 document_start 注入错误收集器，跨页后读 player 页未捕获 error / unhandledrejection（资源 404 等无 message 错误单独记录、不判失败）；② 整页导航在同一 page target 内、WS 不断，导航瞬间旧执行上下文销毁，用 `ev_safe` 容错轮询 `location.href` 与 `window.__m1.state()` 等新文档就绪（等价等 `Page.frameNavigated` 后的就绪窗口，参考 gs_029 轮询加固）；③ 数据用仓库内已被 `gp-lite/bench/probe-v3-05.mjs` 验证的 fixture（`gp-lite/songs/first-study.gtm`、`gp-lite/samples/chordpro-8bars.cho`），先等首次播种 5 份完成再清空、注入 2 份，避免播种竞态与同名干扰。
- **覆盖断言（26 项全过）**：书架 2 卡、meta `GT`/`CHO`、id 生成；点 GTM 卡 → URL `gp-lite/player.html?draft=1`、`scoreId` 与卡 id 一致、浏览器直跑不带 `app=1`/`v=`（源码 `BUILD_STAMP` 为空，`appendGpLiteBuildHint` 不加参）；localStorage 三键 `gs-gp-lite-source/name/format` 与注入文本 / 文件名 / 格式完全一致；GTM 进 `tab` 模式、`measures=8`、标题「晨光练习曲」、8 系统；`Page.navigate` 回根后 IndexedDB 持久化仍 2 卡；点 CHO 卡同样 draft 跳转 + scoreId 透传，进 `chordpro` 模式、标题「八小节弹唱骨架」；两段 player 均无未捕获脚本异常。
- **踩坑**：① 首跑 24/26，两个 FAIL 均为测试自身类型比较——IndexedDB 自增 id 经 JS 返回为数字 `6/7`，而 `URLSearchParams.get` 恒为字符串 `"6"/"7"`，Python `6=="6"` 为假（值其实一致）；在注入脚本 `findId` 统一 `String(...)` 后一处同时修好 GTM/CHO 两条。② 修复后连续第二次启动 headless Edge 曾在 `wait_app` 超时（探针返回 false、40s 内 shadowRoot 未出现），诊断确认 8123/9412 均无监听、无残留进程，干净重跑即 26/26，定性为连续启动环境抖动（与 UI-1 验证时同款），非脚本 / 产品缺陷；脚本对导航中 context 销毁已容错，若后续复现再按 gs_029 范式加详细探针 / 导航重试。
- **README**：`tests/browser/README.md` 同步——运行命令加 gs_032、端口表加 `9412`、GS_WIDTH 默认 360 列表加 gs_032（不接 GS_THEME，与 gs_031 一致固定默认主题）、覆盖清单新增 `gs_032.py` 段，并把 gs_031 段「整页跳转端到端冒烟目前无脚本覆盖」更新为「由 `gs_032.py` 覆盖」。
- **提交**：`f4967a5`（新增 `tests/browser/gs_032.py` + README；纯测试基建，按 gs_031 `019db01` 惯例不进 CHANGELOG；pre-commit `npm run check` 通过；已推 dev `491a717..f4967a5`）。
- **真机结论**：不适用——纯浏览器 CDP 自动化回归，不涉及原生壳 / 视觉 / 音频，无需用户真机验收；作为后续 UI-2 / UI-4 改动的跨页安全网。

### 任务 UI-2：GP-lite 顶栏统一 bg0

- **现象 / 根因**：打开 gp/gt/cho 后播放页顶部标题栏（`#topbar`）与其上方系统状态栏、下方 `.meta` 功能行底色不一致，像一根异色带。gp-lite 是独立页面（`gp-lite/player.html` 由 `player.template.html` 构建，token 从根 `css/layout.css` 注入），其 `.shell` 顶部安全区内边距条用 `linear-gradient(--surface-deep → --surface-deep → transparent)`、`#topbar` 用 `background:var(--surface-deep)`（深 `#221809` / 浅 `#FBF8F1`），而 `.meta` 透明、露出 body 的 `--bg0`（深 `#171108` / 浅 `#F4F1EA`），于是 `#topbar`（surface-deep）与 `.meta`（bg0）之间、以及原生状态栏（`MainActivity.applyThemeSystemBars` 已设为纯 `--bg0`）与安全区条（surface-deep）之间各有一道色差。
- **方案（对齐主 App 已定稿范式）**：复刻 2026-12-13 配色专项任务 3 主 App `.app-header` 的处理——顶栏 / 宿主统一纯 `--bg0`、不用 `--surface-deep` 通栏色块、顶栏无下边框（`css/layout.css` L210-214）。只改 `gp-lite/engine/pages/player.template.html` 两处 CSS：① `.shell` 顶部渐变改为 `background:var(--bg0)`（shell 整体 bg0，下半部原本透明处露出的 body 也是 bg0，视觉等价）；② `#topbar` 背景 `--surface-deep` → `--bg0` 并显式 `border-bottom:0`（本就无边框，显式保持）。`.meta` 本就透明无需改；`.icon-btn` 本就 `border:0;background:transparent` 无需改；底部 `.toolbar` 悬浮 / 卡片控制条与各 `.meta-chip` 胶囊是有意的控件分层，不动。
- **原生侧事实**：真机状态栏 / 导航栏颜色由 `MainActivity.java` L141-146 `applyThemeSystemBars` 按存储主题设为 `#171108` / `#F4F1EA`（与 `--bg0` 一致，注释「任务5」），运行时由 `ThemeBarsPlugin` 同步；项目无 `@capacitor/status-bar` 插件。WebView 经 `applyWebViewInsets` 用 topMargin 避让状态栏，故真机上「原生状态栏(bg0) → WebView 顶部 shell 安全区(bg0) → `#topbar`(bg0) → `.meta`(透明 bg0)」整条同色。gp-lite 独立页 `<head>` 无 `meta theme-color`（真机状态栏不依赖它；浏览器直跑地址栏着色若需另立小项，本任务不扩范围）。
- **构建**：`npm run build:gp-lite` 重新生成 `gp-lite/player.html`（698065 字节，仅对应两处 CSS 改动，diff 14 行）；`editor.html` 被 build 重写但内容 0 差异（LF/CRLF stat 假修改），已 `git checkout` 还原、不入库。
- **CDP 自检（助手侧，不算真机验收）**：临时脚本 `%TEMP%\guitarshell\ui-consistency\verify_ui2.py`（不入库），393×852、deep/light 双主题、直接打开内置 `first-study.gtm` 样本（无 draft），18/18 PASS：deep 下 body/shell/`#topbar` computed background 均 `rgb(23,17,8)`、light 均 `rgb(244,241,234)`；`shell.backgroundImage=none`（渐变已移除）；`#topbar border-bottom-width=0px/style=none`；`.meta` 背景 `rgba(0,0,0,0)` 透明露出 shell bg0；无未捕获异常。顶部 200px @2x 截图 `ui2_deep_top.png` / `ui2_light_top.png` 目检：标题栏 → BPM / 调号 / 拍号等 meta 行连续同色、无色带，返回 / 更多图标与标题布局正常，chips 与 transport 卡片分层保留。
- **提交**：`5245482`（template + player.html + CHANGELOG `[Unreleased]` 修复条；pre-commit `npm run check` 通过；已推 dev `be4ab79..5245482`）。
- **真机结论**：✅ 2026-12-14 用户本人真机验收通过（dev 包 `0.3.6-dev.20261214-1723`），「状态栏 → 安全区 → 顶栏 → meta」无色带。

### 任务 UI-4：BPM 条紧凑化

- **现象 / 根因**：GP-lite 播放页顶部 BPM 胶囊整条偏长，未调速时不可见的「原速」按钮仍空占 26px、右侧留一截空白。0.3.5 为修「BPM 位数变化、原速出现 / 消失导致 −/+ 漂移」（CHANGELOG 0.3.5 修复条），把 `#meta-bpm-text` 定宽 50px + 等宽数字、并把 `.meta-bpm-reset` 改为 `visibility:hidden` 常驻占位 26px；占位保证了 −/+ 坐标不动，却在常态（原速隐藏）留下空槽。
- **方案（最小改法，保留防漂移核心）**：只改 `player.template.html` 三处（CSS 两处 + JS 注释，逻辑不变）：① `.meta-bpm-reset` 未激活由 `visibility:hidden` 改为 `display:none`（不占位），`.is-on` 由 `visibility:visible` 改为 `display:inline-block`（flex 子项被 blockify 为 block，渲染一致）；② `#meta-bpm-text` 固定 `width:50px` 改为 `width:4.9em`——CDP 实测 393dp / 10px / 600 字重下最长整数「240 BPM」自然宽 48.17px（4.82em），取 4.9em 留亚像素余量，`em` 随 10/11px 字号缩放（顺带修正桌面 11px 档固定 50px 偏窄）；③ 同步更新 `syncBpmControl` 内注释（逻辑仍 toggle `is-on` + `aria-hidden`，未改）。
- **防漂移论证**：DOM 顺序为 `文本 → − → + → 原速`，「原速」在 −/+ 右侧，其 `display` 切换不移动 −/+ 自身；文本框定宽（em）+ `tabular-nums` 保证 84→100 位数变化时框宽恒定。代价：调速瞬间「原速」展开会让 BPM 胶囊变宽、右侧相邻 chip 让位 26px（仅第一次调速发生一次，不影响连续点按，因为 + 按钮坐标不变）；复位后完全恢复。极端小数 BPM（加速 ramp，实测「239.9 BPM」57.2px / 5.72em）超出定宽时按旧策略在框内 `nowrap` 溢出但不推布局（顶部 −/+ 为整数步进，手动不会产生小数）。
- **构建 / 测试**：`npm run build:gp-lite` 重生成 `player.html`（698696 字节，三处改动均命中产物 L331 / L376 / L14553）；`editor.html` 再次仅 LF/CRLF stat 假修改、`git checkout` 还原不入库。gp-lite 65 个测试文件 **253/253 通过**（含读模板正则的 `sheet-u3-touch.test.mjs`，其断言的 `.meta-bpm::after` / `.meta-bpm-btn` 尺寸与热区均未改动）。
- **CDP 自检（助手侧，不算真机验收）**：临时脚本 `%TEMP%\guitarshell\ui-consistency\verify_ui4.py`（不入库，端口 9414、393×852、deep/light），**64/64 PASS**：初始（84 BPM）`reset display:none / width=0`、chip 宽 **145→118px**、相邻 `#meta-chips` 起点 160→133；定宽探针 84/99/100/240 下文本框恒 49px、`+` 按钮 x 恒 94；连点 `+` 三次到 87，每次文本框 49、`+` x=94 零漂移，首次后「原速」`display:block`（flex blockify）宽 26、chip 118→144、相邻 chip 让位 26px 后稳定；更多面板打开后 `#bpm` input=87、其 `#bpm-reset` 由 hidden 转显示（与顶部同步）；点顶部「原速」复位后文本回 84、reset 重新 none、chip 恢复 118、`+` x 仍 94、更多面板复位钮重新 hidden；全程无异常。截图 `ui4_{deep,light}_{initial,adjusted,more,reset}.png` 目检：初始胶囊无空槽、调速后「原速」金 / 棕金展开正常、深浅主题均协调。
- **提交**：`bfa8895`（template + player.html + CHANGELOG `[Unreleased]` 修复条；pre-commit `npm run check` 通过；已推 dev `8b1a203..bfa8895`）。
- **真机结论**：✅ 2026-12-14 用户本人真机验收通过（同上 dev 包），BPM 条紧凑、未调速「原速」不占位、连续点按 / 复位正常。

### 任务 UI-3：普通阅读器标题栏对齐

- **现象 / 根因**：打开 pdf / 图片 / txt / md 后，普通阅读器（`<guitar-sheet-reader>`，`js/components/sheet-reader.js`，Shadow DOM 内联 `readerCSS`）标题栏与下方内容区间有一条通栏细线，返回 /「…」两个纯图标钮也带细框与填充，与 gp/gt/cho 的 GP-lite 播放页顶栏（UI-2 定稿的干净样式）不一致。根因：`.toolbar#readerToolbar` 用 `background:var(--viewer)` + `border-bottom:1px solid var(--line)`；`.tool-btn.icon-only`（全文件仅 `#btnBack` / `#btnMore` 使用）只覆盖了 40×40 尺寸，继承 `.tool-btn` 的 `border:1px solid var(--line-strong)` 与 `background:var(--surface-raised)`，故图标钮有框有底。
- **方案（对齐 UI-2 定稿 / GP-lite `.icon-btn`）**：只改 `readerCSS` 两处，HTML 与 JS 逻辑不动：① `.toolbar` 背景 `var(--viewer)` → `var(--bg0)`（与 UI-2 的 GP-lite 顶栏、主 App `.app-header` 同色）、`border-bottom:1px solid var(--line)` → `border-bottom:0`，靠 `--bg0` 标题栏与 `--viewer` 内容底的底色差分层；② `.tool-btn.icon-only` 补 `border:0;background:transparent;border-radius:12px`，新增 `.tool-btn.icon-only:active{background:var(--surface-hover);border-color:transparent}`（特异性 0,3,0 覆盖 `.tool-btn:active` 的 0,2,0，保证按下浅底反馈），对齐 GP-lite `.icon-btn`（透明底 / 无边框 / 圆角 12 / 按下 `--surface-hover`）。视觉尺寸保留 40×40、`::after` 热区（`inset:-2px 0`）不引入布局 / 触摸回归；更多弹层 `.reader-more .tool-btn` 本就 `border:0`，不动。
- **CDP 自检（助手侧，不算真机验收）**：临时脚本 `%TEMP%\guitarshell\ui-consistency\verify_ui3.py`（不入库，端口 9415、独立 profile、393×852、deep/light 双主题、`?dev=1` 干净加载），直接调实例 `r.openScore(blob,name,id,tags,scoreData)` 打开四类内置样本（`示例-两页和弦图.pdf` 2 页 / `示例-单页和弦图.png` 1080×1440 / `示例-小星星.txt` / `samples/trial-scores/试用-送别.md`），**107/107 PASS**：deep toolbar `rgb(23,17,8)`=bg0、`border-bottom-width=0px`、rect 0,0,393×44；back/more 均透明底、四边 `0px`、40×40（back left 8 / more right 345）；hostBg=viewerBg=`rgb(18,13,5)`=--viewer（与 bg0 微差分层）；viewerTop=44=toolbarBottom（间隙 0）。light toolbar `rgb(244,241,234)`=bg0、viewer `rgb(227,220,203)`。渲染：PDF 2 页、图片 complete、txt 16 个 `.text-block`、md 22 个；更多弹层 deep/pdf 可开（`#readerMore` hidden=false、display flex、220×188，含打卡 / 存进度 / 书签 / 拆分）。
- **截图目检**：`shots/ui3_{deep,light}_{pdf,image,txt,md}_top.png`、`ui3_deep_pdf_more.png` 及全视口 `ui3b_*`：toolbar 去框去线、bg0 分层、深浅均协调，弹层卡片正常，四类内容渲染正常。PDF / 图片截图中 toolbar 下方那条全宽橙棕横条经 `elementFromPoint`（y=44–62 全为透明 `#contentContainer`，`#viewer` 自 y=44 起、`.content-container` 有 `padding:20px 0`，首个 `.page-box` 自 y=64 起）与全视口图确认为**内置样本自身的页眉装饰色带（PDF canvas / PNG 像素内容；图片样本顶部同款橙条、深浅主题颜色一致）**，非 App 分隔线 / 按钮，不在 UI-3 范围；早前 light PDF 顶部一度显灰绿为 PDF 懒渲染未完成的中间态，渲染完成后与 deep 同为样本橙条。
- **提交**：`ace4af3`（`js/components/sheet-reader.js` + CHANGELOG `[Unreleased]` 修复条；pre-commit `npm run check` 通过；已推 dev `4ddf32a..ace4af3`）。
- **真机结论**：✅ 2026-12-14 用户本人真机验收通过（同上 dev 包），四类格式标题栏去线 / 去框 / 底色 / 按下反馈 / 与 GP-lite 一致性均无问题。

### 任务 UI-6：普通阅读器阅读区底色对齐标题栏

- **现象 / 根因**：UI-3 把标题栏 `.toolbar#readerToolbar` 统一到 `--bg0`（深 `#171108` / 浅 `#F4F1EA`）后，标题栏下方内容滚动区 `.viewer`（`sheet-reader.js` L253）与全屏态 host `:host(.reader-fullscreen)`（L35）仍沿用旧 `--viewer`（深 `#120D05` / 浅 `#E3DCCB`），标题栏底边压出一条底色分界，浅色主题最明显。该问题由用户真机验收 UI-1~5 时发现，原话「普通阅读器-页面的底色与标题栏的底色不一致」，并澄清「页面底色」指**阅读区背景 viewer**，而非 PDF / 图片纸张本身（纸张像素不改色，反色 / 滤镜是另一功能）。`--viewer` 在主 App 仅这两处 `var()` 引用；`gp-lite/player.html`、`lab/audio-lab.html` 各有独立 token 副本，改局部引用不波及。
- **方案（用户拍板 A，先讨论后改码）**：只把 L35 / L253 两处 `var(--viewer)` 改为 `var(--bg0)` 并更新 L50 注释，不动 `css/layout.css` 的 `--viewer` token 定义、不碰 gp-lite / lab。分层保留：PDF 页仍由 `.page-box`（`--surface-deep` 底 + `box-shadow`）浮于统一底色；图片格式在 `openScore` 图片分支（L2652-2655）直接 `appendChild(<img>)`、本就不包 `.page-box`，靠不透明 PNG 自身纸面分层；txt / md 靠透明 `.text-block` + 章节 `.section` / `.current` 淡主色底 + `.divider` 暖橙线；悬浮 `.zoom-btn` / `.mm-panel` 用 bg1 半透明，不受影响。备选 B（直接改 `--viewer` token 值，波及 gp-lite / lab 副本与全局）、C（调近但不彻底）均不采用。
- **CDP 自检（助手侧，不算真机验收）**：临时脚本 `%TEMP%\guitarshell\ui-consistency\verify_ui6.py`（不入库，端口 9419、独立 profile、393×852、deep / light、`?dev=1`），直接调实例 `r.openScore` 打开四类内置样本，**96/96 PASS**：8 个主题×格式组合的 toolbar / `.viewer` / 全屏 host 三 computed 底色均 = `--bg0`（deep `rgb(23,17,8)`、light `rgb(244,241,234)`）且两两相等、`viewerTop−toolbarBottom=0`；PDF 2 页且 `.page-box` 仍为 `--surface-deep`（deep `rgb(34,24,9)` / light `rgb(251,248,241)`）+ 投影，图片 complete 1080×1440（直出无 page-box，属预期），txt 16 / md 22 个文本块；`.zoom-btn` / `.mm-panel` 仍为 bg1 半透明独立底色。首跑 94/96，2 个 FAIL 均为脚本对图片格式的错误假设（图片无 `.page-box`、`querySelector` 为 null），按 L2652-2655 实际结构修正断言后 96/96，非产品缺陷。
- **截图目检**：`shots/ui6_{deep,light}_{pdf,image,txt,md}_{top,full}.png`——light txt 标题栏与内容区米白同色、原卡其灰分界消失，章节高亮 / 暖橙分隔线保留；light PDF 纸张以更亮卡片底 + 投影浮于统一米白、层次清晰；light 图片不透明纸面 + 橙条边界清楚（图上方留白为单页全屏居中布局，既有行为，非本次引入）；deep txt 深暖黑统一、章节 / 当前行 / 悬浮钮层次正常。
- **提交**：`72fab5b`（`js/components/sheet-reader.js` + CHANGELOG `[Unreleased]` 修复条；pre-commit `npm run check` 通过；已推 dev `db2eb0d..72fab5b`）。
- **真机结论**：✅ 2026-12-14 用户本人真机验收通过（dev 包 `0.3.6-dev.20261214-1757`，用户原话「没有问题，都验证通过了」），pdf / 图片 / txt / md 四类阅读区与标题栏同色、无色带，纸张投影 / 章节高亮 / 悬浮控件分层正常。用户当轮授权发布 v0.3.7（正式包装机后不再安排真机复测、直接发布）。
