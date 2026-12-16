# CURRENT_TASK-0.3.9-dev-prebeat-picker

- **状态**：S1/S2 已完成并经一次真机反馈返工——底部 sheet 版（`3b9e508`）真机验收被否，已改为**锚定 trigger 的轻量下拉菜单**（功能 `c69f5c7` + SW r11 `2413726` 已推 dev，下拉专项 CDP 全绿），**S3 待用户本人重新真机验收**。节拍器设置「音频跟练与测速」的两个原生 `<select>`（预节拍小节、预节拍模式；全 App 仅这 2 个，Android WebView 弹系统选择器）改为应用内下拉，交互复用调音器 note-picker 范式、形态按真机反馈改为锚定 trigger 的浮层；不抽通用组件。本专项为阶段三 S5.5 遗留的②，排在 Palette Lab 之前。
- **基线**：`0.3.9` / `versionCode 160`（2026-12-15 已发布，tag `v0.3.9`；Release ID / asset 与 APK 哈希见 [TASK.md](TASK.md) 基线表与 [CHANGELOG.md](CHANGELOG.md)）；dev 累积默认末位 +1 为 `0.3.10`，本专项不 bump 版本号，构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-style-base-sheet.md](docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-style-base-sheet.md)（阶段三 base-sheet S0–S6 + S5.5，已真机验收并归档；本专项即其 S5.5 遗留的②预节拍选择器）
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)（§2.6 控件 / §2.9 样式分层归属）、[TASK.md](TASK.md) §4、tuner.js `note-picker` 范式（CSS 约 L257-265 / HTML 约 L422-432 / JS 约 L825-888）、[js/services/ui/ui-layer.js](js/services/ui/ui-layer.js)

> 本档为②预节拍选择器专项任务书（2026-12-16 立项，同日 S3 真机反馈返工）。初版方案为 metronome 内轻量底部 option sheet（`3b9e508`），真机验收后用户明确「做成下拉菜单更合适，再次弹窗层级太多；下拉不宜太长，去掉一个只保留 无 / 1 小节 / 2 小节」，遂返工为**锚定 trigger 的轻量下拉菜单**（`c69f5c7` + SW r11 `2413726`）：透明捕获层、无标题 / ✕、单列、选中项右侧勾、与 trigger 等宽并自动上下翻转；不抽通用组件；单独 CDP + 打包真机验收。

## 本档目标

把节拍器设置里「预节拍（小节）」「预节拍模式」两个 Android 系统选择器替换为应用内锚定 trigger 的下拉菜单，消除系统弹窗的割裂感、统一 App 内选择交互；小节选项收敛为「无 / 1 小节 / 2 小节」三项（去掉 4 小节，旧存储值 4 归并到 2），模式仍为「仅第一遍 / 每次循环」两项；选中值、禁用 / 显隐联动、持久化与音频调度行为保持不变。目标版本随 dev 累积进入下一个稳定版（默认 `0.3.10`），本专项不单独发版。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S1 | metronome 两 select 改应用内下拉菜单（HTML/CSS/JS） | P0 | 系统选择器消失，轻量下拉锚定 trigger、无弹窗层级感 | 两字段点 trigger 弹出等宽下拉、选后即关并回填；bars 仅 无/1/2 三项；shadow 内无原生 select 残留；check 规则 1/2 不新增违规 | 已完成（`c69f5c7`，含真机返工；初版底部 sheet `3b9e508` 已被取代） |
| S2 | CDP 专项 + 门禁回归 | P0 | 自动化覆盖开合 / 定位 / 选中 / 层级 / 键盘 / 禁用 / 重载回填 | 下拉专项 0 失败、无 console 异常；`npm run check` 与 gp-lite 253 项绿；360 deep+light、320 截图肉眼复核通过 | 已完成（`c69f5c7`，下拉 CDP 全绿；初版 sheet CDP 47+7 项见执行记录） |
| S3 | dev APK 真机验收 | P0 | 用户本人真机确认 | 下拉版装机 ca14b16 后由用户本人操作验收通过（助手 ADB/CDP 不算）；旧底部 sheet 包（`0.3.9-dev.20261216-1817` / `24d6335`）已被否 | 返工待复验 |
| S4 | 归档收口 | P1 | 任务档归档、空根重建、TASK 同步 | 归档 `docs/archive/0.3.X/`、根档重建空闲模板、TASK §2/§4 移出本专项并把 Palette Lab 提为下一活跃、提交推送 dev、清 TEMP | 待开始 |

> 「验收」列只写一两句可观察现象 / 关键断言；完整选择器、行号、CDP 输出、截图与踩坑放表后「执行记录」。

## 执行记录（紧凑）

> 每完成一个任务追加一小节：关键断言 + 异常 + 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。无异常写「无」。

### S1 实现（`3b9e508`，2026-12-16，初版底部 sheet，已被 S3 返工取代）

- `js/components/metronome.js`：两个 `<select>` 直接换 `<button class="picker-trigger" id=...>`（保留原 id，内含 `.picker-value` + `.picker-chevron`，不保留隐藏 select）；在 `#settingsMask` 闭合后新增 shadow 直接子级共享 `#prebeatPickerMask`（mask > `.prebeat-picker-sheet[role=dialog][aria-modal]` > 标题 + X + `#prebeatPickerList[role=listbox]`）。
- CSS：trigger 复用原 `.follow-grid` 控件尺寸（44px 高 / 10px 圆角 / `--line-strong` 边 / `--surface-raised` 底），左值右 chevron；新增 `.prebeat-picker-*`（mask z-index 200、`var(--mask)`+blur2、18px 顶圆角 sheet、2 列选项格 min-height44、active 主色边 + `rgba(var(--primary-rgb),.14)` 底 + `--accent-text`、safe-area 底部留白）；disabled 选择器纳入 `.picker-trigger`。
- JS：`PREBEAT_OPTIONS`（bars 0/1/2/4、mode first/every）+ `syncPrebeatPickerUI()` 统一回填按钮文本与 aria-label；`open/close/render/apply` 四函数；选项即关、遮罩 `bindBackdrop`、X、document Esc、`registerLayer('metronome-prebeat-picker')` 嵌套栈；打开焦点移到选中项、关闭归还对应 trigger；`disconnectedCallback` 补 layer / Esc 注销。
- `js/services/ui/icons.js` 新增 `chevronDown`（feather `m6 9 6 6 6-6`，与 chevronUp 对称）；`sw.js` r9→r10（`APP_VERSION` 保持 `0.3.9`）。
- 数据层 / 音频调度 / 其他组件零改动；`applyPrebeat` 对两字段统一走 `updateFollowAudioUI()`（原 mode onchange 不刷新自身，新统一函数补按钮文本刷新，其余为幂等刷新，无副作用）。
- 踩坑：metronome 组件 CSS 无 `[hidden]{display:none}` 兜底（tuner L183 有），而 mask 同时用了 `display:flex` 与 `hidden`，作者样式会覆盖 UA 的 `[hidden]{display:none}`，关闭后内部选项仍可能留在 Tab 序列；补 `.prebeat-picker-mask[hidden]{display:none}`（特异性 0,2,0）解决。

### S2 CDP + 门禁（`3b9e508`，初版 sheet）

- `npm run check` 绿：规则1 硬编码色值 0、规则2 剩余 0（base-override 豁免仍 4 条，未新增）、SW 缓存与版本一致（r10）；`node --test gp-lite/engine/tests/*.test.mjs` 全绿（exit 0）。
- 专项 CDP（`%TEMP%\guitarshell\prebeat-picker\cdp-prebeat.mjs`，临时不入库）：360×900 deep 全量 47 项 + light 精简全过，0 运行时异常。覆盖：两 id 为 BUTTON、shadow 内 `select` 数=0、节点齐全、初始 hidden/aria；默认 off 禁用 + 初始文本「无 / 仅第一遍」+ modeRow 隐藏；切 follow 后启用；bars/mode 开合、选项文案与选中态、aria-expanded/selected、dialog/modal/labelledby、sheet 不溢出；选后即关 + `followAudio` 状态 + trigger 文本/aria-label + 焦点归还 + 栈深度回 1；loop 勾选后 modeRow 显隐；持久化 `localStorage['guitar_metronome_settings'].followAudio`（bars=2/every=true/loop=true）；遮罩真实 pointer 序列点击关闭；Esc 关闭；`gs-back-request` 嵌套返回（深度 2→1→0，第一次只关 picker、settings 仍在，第二次关 settings）。
- 320×720 deep 边界快检（`cdp-prebeat-320.mjs`）7 项全过：sheet 288 宽居中（left16/right304）、文档无横向滚动、picker 内无越界元素、两字段选项文字均无截断。
- 截图 7 张（`%TEMP%\guitarshell\prebeat-picker\`）：deep-1 bars 打开、deep-2 联动后 settings、deep-3 mode 打开、light-1/2、320-1/2；肉眼核对深浅色 token、选中态、chevron、遮罩模糊压暗、窄屏比例均正常。
- 备注：picker mask 与 `#settingsMask` 同为组件容器内 `absolute inset:0`（实测 top=45，即全局 App 顶栏之下），顶部 App 栏不被遮罩覆盖，与 tuner note-picker 同范式；底部导航位于遮罩层之下。

### S3 真机反馈返工：底部 sheet → 锚定下拉（`c69f5c7` + SW r11 `2413726`，2026-12-16）

- 背景：底部 sheet 版 dev 包 `0.3.9-dev.20261216-1817`（`24d6335`，code160）装机 ca14b16 后，用户真机反馈「做成下拉菜单更合适吧，再次弹窗，层级感觉太多了。下拉菜单也不宜太长，可以去掉一个，只保留三个选项就够，『无』『1 小节』『2 小节』」。
- 形态返工（`js/components/metronome.js`，+76/−55）：
  - 结构：删除 sheet 标题 / ✕ 关闭钮 / `.prebeat-picker-head` 与 2×2 网格；`#prebeatPickerMask` 改为**透明全屏捕获层**（`background:transparent`、无 blur、无 opacity 过渡，仅 `.show` 时 `pointer-events:auto`）；`#prebeatPickerSheet` 改为 mask 内 `position:absolute` 的锚定卡片（去掉 `role=dialog/aria-modal/tabindex`，list 仍 `role=listbox`）；选项改单列纵向，选中项右侧 `check` 勾（非选中项用 `.is-placeholder` 占位对齐，避免文字抖动）。
  - 定位：新增 `positionPrebeatSheet(field)`，用 trigger 与 mask 的 `getBoundingClientRect()` 相减；先设 `sheet.style.width = trigger 宽` 再读 `offsetWidth/offsetHeight`（避免首次宽度未定导致测高不准），默认贴 trigger 下方 6px、左对齐、与 trigger 等宽，横向 clamp 到 mask 内 8px 边距，下方空间不足时自动向上翻转（`upTop>=8` 用之，否则贴底）；删除原 `min-width:160px`（避免 320 窄屏窄 trigger 时菜单反超 trigger 宽度）。
  - 选项收敛：`PREBEAT_OPTIONS.bars.options` 由 0/1/2/4 四项改为 0/1/2 三项（无 / 1 小节 / 2 小节）；加载旧存储时 `prebeatBars` 经 `Math.min(2, Math.max(0, Math.round(...)))` 收敛，旧值 4 归并到 2，且仅当结果在 `[0,1,2]` 才采用、否则回 0；mode 仍 first/every 两项。
  - 健壮性：`openPrebeatPicker` 开头加可见性守卫（trigger `getBoundingClientRect()` 宽高均为 0 时直接 return，防止 modeRow 隐藏时被程序化触发把菜单定位到 0 尺寸角落）；其余 registerLayer 嵌套栈 / Esc / 焦点归还 / aria / 持久化 / 音频调度全部沿用。
  - SW：`sw.js` r10→r11（提交 `2413726`，`APP_VERSION` 仍 `0.3.9`）。fetch 为 cache-first（命中即返回）、activate 清理非当前 CACHE_NAME 旧缓存并 `skipWaiting()+clients.claim()`，bump 修订号 + 重装 + 彻底划掉重开可让新代码生效（r9→r10 已真机验证同一机制）。
- 验证：`npm run check` 绿（规则1 硬编码色值 0、规则2 剩余 0、豁免仍 4、SW 一致、47 个 JS 文件）；gp-lite `node --test` **253/253** 全过；`node --check` 0。新专项 CDP `%TEMP%\guitarshell\prebeat-picker\cdp-dropdown.mjs`（临时不入库）**0 失败 / 0 运行时异常**：360 deep 全量（结构、3 选项文案与无 4、选中勾、几何定位、透明层无 blur、卡片底/边/影、单列、焦点、栈 2→1→0、外部真实鼠标点击 / Esc / 返回键、持久化、**保留 localStorage 重载回填**）+ light + 320 窄屏；6 张截图（`dd-360-bars/mode`、`dd-light-bars/mode`、`dd-320-bars/mode`）肉眼复核通过。关键几何：360 bars 菜单 L183/R312 宽 129 与 trigger 等宽、gap=6；360 mode 整行 L48/R312 宽 264；320 bars 宽 111、mode 宽 228，均不越界、选项文字无截断。
- 踩坑：首跑 light-mode 3 项 FAIL（`sheet.l=8, trig.l=0`、宽 10 vs 0），根因是脚本 light 阶段只选了小节、未勾「单曲循环」，modeRow 仍 `display:none` 致 mode trigger 矩形为 0（真实用户点不到隐藏控件，非产品 bug）；修脚本补勾 loop 后全绿，并据此给 `openPrebeatPicker` 加上述可见性守卫。
- 待办：重新构建 dev APK（含 `c69f5c7` + `2413726`）装机 ca14b16，交用户本人真机复验；重点看下拉形态 / 仅 3 选项 / 选中勾与 chevron 翻转 / 点外部·Esc·返回键（先关下拉再关设置）/ modeRow 联动 / 深浅色与窄屏 / 持久化；若打开仍是旧底部 sheet，把 App 彻底划掉重开一次让 r11 SW 生效。

## 已定口径

> **S3 返工覆盖（2026-12-16，权威）**：下列条目里关于「底部 option sheet / 标题 + ✕ / `role=dialog aria-modal` / bars 四选项含 4 小节 / SW r10」的描述已被真机反馈推翻，**最终以本档「执行记录 · S3 真机反馈返工」小节为准**——锚定 trigger 的轻量下拉、透明捕获层、无标题 / ✕、`role=listbox`、bars 仅 无/1/2、SW r11。未变的口径：不抽通用组件、两 trigger 保留原 id 与真值来源 / 持久化 / 音频调度、registerLayer 嵌套栈与 Android 返回链路、禁用与 modeRow 显隐联动、选中 toast、版本与发布边界。

1. **不抽通用组件（2026-12-16）**：在 metronome 内实现一个共享 picker（一个 `#prebeatPickerMask` / sheet / list，用 `_prebeatPickerField` 区分 `bars` / `mode` 两字段），不新建通用 picker 组件；初版视觉 / 交互复用 tuner `note-picker` 的底部 sheet 范式，S3 真机反馈后改为锚定 trigger 的轻量下拉（透明捕获层、无标题 / ✕、单列、选中勾、等宽并自动翻转）。
2. **控件替换、不保留隐藏 select**：两个 `<select>` 直接换成 `<button class="picker-trigger">`（保留原 id `followAudioPrebeat` / `followAudioPrebeatMode`，禁用逻辑与定位沿用）；真值唯一来源仍是 `this.followAudio.prebeatBars`（number，最终 0/1/2，旧值 4 加载时归并到 2）与 `prebeatEveryLoop`（boolean），新增 `syncPrebeatPickerUI()` 统一回填按钮文本与 `aria-expanded`；存储结构（dbService）、加载兼容、音频预节拍调度（`prebeatSec`）零改动。
3. **浮层层级与返回栈**：picker mask 作为 shadow root 直接子级、与 `#settingsMask` 同级且在其后（`position:absolute;inset:0` 相对 `:host` 的 `position:relative`），z-index 200（settings-mask=100）；S3 起 mask 为透明捕获层（无压暗 / blur），sheet 为其内部锚定 trigger 的绝对定位卡片；打开时 `registerLayer({ id:'metronome-prebeat-picker' })` 压栈，Android 返回 / `gs-back-request` 经 `closeTopLayer` 先关 picker，picker 关闭后设置 sheet 仍在；遮罩用 `bindBackdrop`（pointerdown/up/click 同点才关，防穿透）；picker 不接 `bindSheetSwipe`（选项少，避免与下层设置 sheet 下拉手势冲突）。
4. **关闭路径 + 焦点 / aria**：选项点击即选即关（同 tuner）、点透明捕获层外部关闭、Esc（打开期间监听 document keydown，仅关 picker）；S3 起**无右上角 ✕**（下拉无弹窗头）；Android 返回键走 layer 栈。打开时焦点移到当前选中 option（无则首个 option），关闭后焦点归还对应 trigger；list `role="listbox"`、选项 `role="option" aria-selected`、trigger `aria-haspopup="listbox" aria-expanded` 与含当前值的 `aria-label`（S3 起不再用 `role=dialog/aria-modal/labelledby`）。
5. **视觉对齐**：trigger 与原 select / 数字输入同尺寸（44px 高、10px 圆角、1px `--line-strong` 边、`--surface-raised` 底、14px、左对齐值 + 右侧 `chevronDown` 线性图标，展开时 chevron 旋转 180°）；焦点仅 primary 边框（base-sheet D2-1，不叠 outline 外环）；下拉选项 min-height 40px、8px 圆角，active 为 `rgba(var(--primary-rgb),.14)` 底 + `--accent-text` 加粗 + 右侧 `check` 勾（菜单卡片无边框选中态，区别于底部 sheet 的格子）；`icons.js` 新增 `chevronDown`（与 `chevronUp` 对称，feather path `m6 9 6 6 6-6`），`check` 复用既有图标。
6. **禁用与显隐联动不变**：非跟练模式两 trigger 随原数组 `el.disabled = !isFollow` 禁用（button 原生 disabled 兼容），补 `.picker-trigger:disabled` 透明度（沿用 L302 口径）；`#followAudioPrebeatModeRow` 仍按 `audioMode==='follow' && loop && prebeatBars>0` 显隐。
7. **反馈与保存**：选中后沿用原 toast（运行中且有 buffer：bars「预节拍将在下次开始生效」、mode「预节拍模式将在下次开始生效」），并走原 `saveSettings()`；mode 选中后同步自身按钮文本（原 onchange 未调 updateFollowAudioUI，新统一函数会刷新）。
8. **范围与版本**：仅改 `js/components/metronome.js` 与 `js/services/ui/icons.js`（新增图标），并 bump `sw.js` 缓存修订号（初版 r9→r10，S3 下拉返工 r10→r11，`APP_VERSION` 保持 `0.3.9`，不 bump package.json / version.js / build.gradle 版本字段）；不动数据层 / 音频调度 / 其他组件；不 bump 正式号、不推 main/tag/Release、不发版。
9. **验证方式**：TEMP Node CDP 专项脚本（`%TEMP%\guitarshell\prebeat-picker\`，不入库，任务结束删；最终下拉版为 `cdp-dropdown.mjs`，初版 sheet 为 `cdp-prebeat.mjs` / `cdp-prebeat-320.mjs`）+ `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`；小修回归固定 360×900/deep 一组（四抽一），本专项触及新弹层定位与 320 窄屏，已覆盖 360 deep+light 与 320；本专项为已验收范式的确定性复用，不另起 lab 原型。

## 技术落点

> 下列行号为立项 / 初版时参考，**经 S3 返工后已漂移，以符号 Grep 与磁盘现状为准**（`prebeatPickerMask|prebeatPickerSheet|prebeatPickerList|positionPrebeatSheet|openPrebeatPicker|PREBEAT_OPTIONS|prebeat-option`）；结构 / 样式 / 行为以「执行记录 · S3 真机反馈返工」为准。

- `js/components/metronome.js`
  - HTML（metronomeHTML）：两个 `<select>` 改 `<button class="picker-trigger" id=...>`（值 span + chevron）；在 `#settingsMask` 闭合后新增 `#prebeatPickerMask`（mask > `.prebeat-picker-sheet#prebeatPickerSheet` > `#prebeatPickerList[role=listbox]`；S3 起无标题 / 关闭钮 / head）。
  - CSS（metronomeCSS）：`.follow-grid` 控件选择器纳入 `.picker-trigger` 并补 trigger 布局（flex / space-between / 左对齐 / chevron 展开旋转）；disabled 选择器纳入 `.picker-trigger`；`.prebeat-picker-mask`（透明捕获层）/ `-sheet`（绝对定位锚定卡片、圆角、边、影、max-height 滚动）/ `-list`（单列 flex）/ `-option`（含 `.active` 与 `.prebeat-option-check` 勾占位）。
  - JS（initLogic 闭包）：元素引用含 `prebeatPickerMask/Sheet/List`（S3 起无 title/close 引用）与 `_prebeatPickerOpen/_prebeatPickerField/_prebeatPickerLayerOff/_prebeatPickerEscOff` 状态；禁用数组（button 兼容）；回填走 `syncPrebeatPickerUI()`；两 trigger onclick → `openPrebeatPicker('bars'|'mode')`（含可见性守卫 + `positionPrebeatSheet` 定位），选项选中走统一 `applyPrebeat(field,value)`（写状态 + sync + 行显隐 + saveSettings + toast）；`open/close/render/position/sync` 函数；`bindBackdrop(mask, close)`、document Esc、`registerLayer` 嵌套栈；`disconnectedCallback` 注销 layer / Esc。
- `js/services/ui/icons.js`：在 `chevronUp` 旁新增 `chevronDown`（对称 SVG path，currentColor 描边）；`check` 为既有图标，下拉选中勾复用。
- `sw.js`：`CACHE_NAME` 修订号最终为 r11（`APP_VERSION` 仍 `0.3.9`），r10 / r11 均有注释；提交前 `npm run check` 确认 SW 一致性校验通过。
- 不改：`js/services/storage/db.js` 持久化、`startFollowAudio` 预节拍调度（`prebeatSec`）、其他组件、`package.json` / `js/services/app/version.js` / `android/app/build.gradle` 版本字段。

## 边界

- **发布硬门槛（最高优先级）**：dev 包只用于真机验收；出包后必须由用户本人装机实测，助手 ADB / CDP / 截图不算验收；用户本人通过且当轮明确「发布」前不推 main、不打 tag、不建 Release；本专项不单独发版。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时脚本 / 截图放 `%TEMP%\guitarshell\prebeat-picker\`，任务结束删除；只清该目录，不碰项目内 `lab/` 与其他任务 TEMP。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改；`lab/` 为本地试验目录，长期保留。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；触及 320/360 布局断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级到两组。
- 主 App 综合 UI 回归用 `npm run regress:ui`（需自备 8123 静态服务与 9422 Edge CDP，见 `scripts/regress-ui-cdp.mjs` 头注释；跨 shadowRoot 必须限定 `document.querySelector('guitar-metronome').shadowRoot`，同名 `settingsMask` 勿全局穿透）。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（基线数以实际运行为准）必须通过。
- 只在用户明确要求时出 dev 包；未经本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-prebeat-picker.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`，并同步 TASK.md §2/§4。
