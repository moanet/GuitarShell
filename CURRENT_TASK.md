# CURRENT_TASK-0.3.9-dev-prebeat-picker

- **状态**：进行中（S1 待开始）。节拍器设置「音频跟练与测速」的两个原生 `<select>`（预节拍小节、预节拍模式；全 App 仅这 2 个，Android WebView 弹系统选择器）改为应用内底部 option sheet，复用调音器 note-picker 已验收范式；不抽通用组件。本专项为阶段三 S5.5 遗留的②，排在 Palette Lab 之前。
- **基线**：`0.3.9` / `versionCode 160`（2026-12-15 已发布，tag `v0.3.9`；Release ID / asset 与 APK 哈希见 [TASK.md](TASK.md) 基线表与 [CHANGELOG.md](CHANGELOG.md)）；dev 累积默认末位 +1 为 `0.3.10`，本专项不 bump 版本号，构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-style-base-sheet.md](docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-style-base-sheet.md)（阶段三 base-sheet S0–S6 + S5.5，已真机验收并归档；本专项即其 S5.5 遗留的②预节拍选择器）
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)（§2.6 控件 / §2.9 样式分层归属）、[TASK.md](TASK.md) §4、tuner.js `note-picker` 范式（CSS 约 L257-265 / HTML 约 L422-432 / JS 约 L825-888）、[js/services/ui/ui-layer.js](js/services/ui/ui-layer.js)

> 本档为②预节拍选择器专项任务书（2026-12-16 立项）。方案在阶段三 S5.5 真机反馈讨论中已定：metronome 内轻量底部 option sheet，复用 tuner note-picker 的 mask + 底部 sheet 视觉 / 交互，不抽通用组件；单独 CDP + 打包真机验收。

## 本档目标

把节拍器设置里「预节拍（小节）」「预节拍模式」两个 Android 系统选择器替换为应用内底部选项 sheet，消除系统弹窗的割裂感、统一 App 内选择交互；选中值、禁用 / 显隐联动、持久化与音频调度行为保持不变。目标版本随 dev 累积进入下一个稳定版（默认 `0.3.10`），本专项不单独发版。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S1 | metronome 两 select 改应用内 option sheet（HTML/CSS/JS） | P0 | 系统选择器消失，交互 / 视觉对齐 tuner note-picker | 两字段均可点 trigger 开 sheet、选后即关并回填；shadow 内无原生 select 残留；check 规则 1/2 不新增违规 | 待开始 |
| S2 | CDP 专项 + 门禁回归 | P0 | 自动化覆盖开合 / 选中 / 层级 / 键盘 / 禁用 | 专项断言全过、无 console 异常；`npm run check` 与 gp-lite `node --test` 绿；360×900/deep 一组截图无视觉回归 | 待开始 |
| S3 | dev APK 真机验收 | P0 | 用户本人真机确认 | 装机 ca14b16 后由用户本人操作验收通过（助手 ADB/CDP 不算） | 待开始 |
| S4 | 归档收口 | P1 | 任务档归档、空根重建、TASK 同步 | 归档 `docs/archive/0.3.X/`、根档重建空闲模板、TASK §2/§4 移出本专项并把 Palette Lab 提为下一活跃、提交推送 dev、清 TEMP | 待开始 |

> 「验收」列只写一两句可观察现象 / 关键断言；完整选择器、行号、CDP 输出、截图与踩坑放表后「执行记录」。

## 执行记录（紧凑）

> 每完成一个任务追加一小节：关键断言 + 异常 + 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。无异常写「无」。

（待填）

## 已定口径

1. **不抽通用组件（2026-12-16）**：在 metronome 内实现一个共享 picker（一个 `#prebeatPickerMask` / sheet / list，用 `_prebeatPickerField` 区分 `bars` / `mode` 两字段），不新建通用 picker 组件；视觉与交互复用 tuner `note-picker` 已验收范式（`var(--mask)` + blur2 遮罩、18px 顶圆角底部 sheet、40px 选项格、active 主色、safe-area 底部留白）。
2. **控件替换、不保留隐藏 select**：两个 `<select>` 直接换成 `<button class="picker-trigger">`（保留原 id `followAudioPrebeat` / `followAudioPrebeatMode`，禁用逻辑与定位沿用）；真值唯一来源仍是 `this.followAudio.prebeatBars`（number，0/1/2/4）与 `prebeatEveryLoop`（boolean），新增 `syncPrebeatPickerUI()` 统一回填按钮文本与 `aria-expanded`；存储结构（dbService）、加载兼容、音频预节拍调度（`prebeatSec`）零改动。
3. **嵌套 sheet 层级**：picker mask 作为 shadow root 直接子级、与 `#settingsMask` 同级且在其后（`position:absolute;inset:0` 相对 `:host` 的 `position:relative`），z-index 200（settings-mask=100）；打开时 `registerLayer({ id:'metronome-prebeat-picker' })` 压栈，Android 返回 / `gs-back-request` 经 `closeTopLayer` 先关 picker，picker 关闭后设置 sheet 仍在；遮罩用 `bindBackdrop`（pointerdown/up/click 同点才关，防穿透）；picker 不接 `bindSheetSwipe`（选项少，避免与下层设置 sheet 下拉手势冲突）。
4. **关闭路径 + 焦点 / aria**：选项点击即选即关（同 tuner）、遮罩点击、右上角 X（`icon('close')`）、Esc（打开期间监听 document keydown，仅关 picker）；Android 返回键走 layer 栈。打开时焦点移到当前选中项（无则 sheet 容器 `tabindex="-1"`），关闭后焦点归还对应 trigger；`role="dialog" aria-modal="true" aria-labelledby`、list `role="listbox"`、选项 `role="option" aria-selected`、trigger `aria-haspopup="dialog" aria-expanded` 与含当前值的 `aria-label`。
5. **视觉对齐**：trigger 与原 select / 数字输入同尺寸（44px 高、10px 圆角、1px `--line-strong` 边、`--surface-raised` 底、14px、左对齐值 + 右侧 `chevronDown` 线性图标）；焦点仅 primary 边框（base-sheet D2-1，不叠 outline 外环）；picker 选项格 40px 高、9px 圆角，active 为 primary 边 + `rgba(var(--primary-rgb),.14)` 底 + `--accent-text`；`icons.js` 新增 `chevronDown`（与 `chevronUp` 对称，feather path `m6 9 6 6 6-6`）。
6. **禁用与显隐联动不变**：非跟练模式两 trigger 随原数组 `el.disabled = !isFollow` 禁用（button 原生 disabled 兼容），补 `.picker-trigger:disabled` 透明度（沿用 L302 口径）；`#followAudioPrebeatModeRow` 仍按 `audioMode==='follow' && loop && prebeatBars>0` 显隐。
7. **反馈与保存**：选中后沿用原 toast（运行中且有 buffer：bars「预节拍将在下次开始生效」、mode「预节拍模式将在下次开始生效」），并走原 `saveSettings()`；mode 选中后同步自身按钮文本（原 onchange 未调 updateFollowAudioUI，新统一函数会刷新）。
8. **范围与版本**：仅改 `js/components/metronome.js` 与 `js/services/ui/icons.js`（新增图标），并 bump `sw.js` 缓存修订号 r9→r10（`APP_VERSION` 保持 `0.3.9`，不 bump package.json / version.js / build.gradle 版本字段）；不动数据层 / 音频调度 / 其他组件；不 bump 正式号、不推 main/tag/Release、不发版。
9. **验证方式**：TEMP Node CDP 专项脚本（`%TEMP%\guitarshell\prebeat-picker\`，不入库，任务结束删）+ `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`；小修回归固定 360×900/deep 一组（四抽一），触及深浅主题 / 320 边界再升级；本专项为已验收范式的确定性复用，不另起 lab 原型（若真机前想先看静态预览可补）。

## 技术落点

- `js/components/metronome.js`
  - HTML（metronomeHTML）：L510-515、L519-522 两个 `<select>` 改 `<button class="picker-trigger" id=...>`（值 span + chevron）；在 L532 `#settingsMask` 闭合后新增 `#prebeatPickerMask`（mask > `.prebeat-picker-sheet[role=dialog]` > `.sheet-head`（标题 + `#prebeatPickerClose` X）+ `#prebeatPickerList[role=listbox]`）。
  - CSS（metronomeCSS）：L235-241 `.follow-grid` 控件选择器纳入 `.picker-trigger` 并补 trigger 布局（flex / space-between / 左对齐 / chevron）；L302 disabled 选择器纳入 `.picker-trigger`；新增 `.prebeat-picker-mask/-sheet/-list/-option` 与 trigger / chevron 样式（对齐 tuner L257-265 与 metronome `.settings-*` 壳）。
  - JS（initLogic 闭包）：L684-685 元素引用改 trigger，新增 picker mask/list/title/close 引用与 `_prebeatPickerOpen/_prebeatPickerField/_prebeatPickerLayerOff/_prebeatPickerBackdropOff/_prebeatPickerEscOff` 状态；L1327 禁用数组（button 兼容，复核）；L1406-1407 回填改 `syncPrebeatPickerUI()`；L1577-1587 两个 onchange 改为 trigger onclick → `openPrebeatPicker('bars'|'mode')`，选项选中走统一 `applyPrebeat(field,value)`（写状态 + sync + 行显隐 + saveSettings + toast）；新增 `openPrebeatPicker/closePrebeatPicker/renderPrebeatOptions/syncPrebeatPickerUI`（参照 tuner L825-888）；init 末尾 `bindBackdrop(mask, close)`、close 按钮、Esc 监听；`disconnectedCallback`（L626-635）注销 layer / backdrop / Esc。
- `js/services/ui/icons.js`：在 `chevronUp` 旁新增 `chevronDown`（对称 SVG path，currentColor 描边）。
- `sw.js`：`CACHE_NAME` 修订号 r9→r10（`APP_VERSION` 仍 `0.3.9`），并在 r9 注释下补 r10 说明；提交前 `npm run check` 确认 SW 一致性校验通过。
- 不改：`js/services/storage/db.js` 持久化、`startFollowAudio` 预节拍调度（约 L1430-1437）、其他组件、`package.json` / `js/services/app/version.js` / `android/app/build.gradle` 版本字段。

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
