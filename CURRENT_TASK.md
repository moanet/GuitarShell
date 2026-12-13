# CURRENT_TASK-0.3.5-dev-ui-unify-dial-sound

- **状态**：**任务 1–6 代码全部完成并推 dev；dev 包 1647 经用户本人真机验收「任务 1–6 总体通过」，反馈 3 项修复（齿轮音音量偏小、三页顶栏通栏线未统一、节拍器底色偏浅）；①②已修复并在 1713 包经用户复测「两个都对」（UI `7e5a38f`、音量 `7f50475`），③节拍器底色按推荐方案 B 修复（宿主统一平 `--bg0`，`b1a4f8e`）；最新 dev 包 `GuitarShell-dev-20261213-1747-b1a4f8e.apk`（versionName `0.3.5-dev.20261213-1747` / code 156 / 4.98MB）已于 2026-12-13 17:47 覆盖安装到用户真机（小米 23049RAD8C / Android 13，`adb install -r` 保留数据），待用户复测节拍器底色；未当轮明确「发布」不推 main / 不打 tag / 不建 Release**。新阶段「三页 UI 统一 + 节拍器旋钮齿轮音」，任务 1–6 见下表，真机反馈修复见下文「真机验收反馈修复」；横屏双轨适配 / 谱面拥挤与连音线专项**不进本档**，已移至下一阶段并写入 [TASK.md](TASK.md) 第 4 节。
- **基线**：`0.3.5` / `versionCode 156`（2026-12-12 已发布，tag `v0.3.5`，Release `479598492`）
- **目标版本**：`0.3.6`（默认末位 +1，**构建前锁定、不预占**；若阶段范围变化再按 VERSIONING.md 决定是否进 0.4.x）
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.4-dev-score-playback-ui.md](docs/archive/0.3.X/CURRENT_TASK-0.3.4-dev-score-playback-ui.md)
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

> `docs/GP_AUDIO_ISSUES.md` 已于 2026-12-12 冻结，只作历史口径参考；新的音频改动另起任务档，并把口径写进本文件。

## 本档目标

把真机讨论定下的一组「三页 UI 统一 + 一个微交互」收掉：① 节拍器 / 调音器 / 记录三页的边框细线与间隔线按 F2 原则统一；② 记录页「练习趋势 / 记录练习 / 练习列表」从三套表面 + 重复横线改为方案 A 全卡片化（列表用 A2：趋势与记录表单为卡，练习列表保留统一小标题 + 独立小卡流，不做卡中卡），解决与顶部 logo 栏层次不分的问题；③ 节拍器与调音器的「设置」按钮统一到同一左下位置与底距（先出 20 vs 16 截图对比再定最终值）；④ 顶部版本胶囊仅在 release 正式壳隐藏、网页与 dev 壳保留；⑤ 节拍器圆弧旋钮转动时加齿轮 / 棘轮音效（无震动、开关默认开，先在试音台出 3 个音色原型试听选定）。横屏双轨显示不全与连音线问题移到下一阶段专项（TASK §4），本档不碰播放页横屏布局与谱面渲染算法。

**推进顺序**：任务 1 验证件（效果图 / 截图 / lab 原型）先行，未拍板不改主代码；任务 2 最小独立可先做；任务 3–5 为同一轮 UI 视觉统一，按截图结论落地；任务 6 待试听选定后集成。代码按任务完成即推 `dev`，不攒批量；音频原型先过 lab，UI 改动跑 360×900/deep 固定组回归，出 dev 包后由用户本人真机验收，未验收不发正式版。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 1 | 验证件先行（不改主代码）：1.1 记录页 A 方案效果图；1.2 调音器设置键 20 vs 16 截图对比；1.3 齿轮音 3 音色 lab 原型 | P0 | 视觉与音色在动主代码前由用户拍板，避免返工 | ① 1.1 出 360×900 深 / 浅效果图，记录页三模块卡片化、列表按 A2（趋势 / 表单为卡，列表小标题 + 独立 `.log-card` 流），并附 A1 卡中卡对照；② 1.2 出调音器现状 20 与统一 16 的深 / 浅对比，含与节拍器设置键同屏左缘 / 底距对齐、底部安全区实测；③ 1.3 在 `lab/audio-lab` 出 A 金属齿轮 / B 塑料棘轮 / C 轻刻度嗒三个可试听原型 + 连续拖动节流模拟，用户亲耳选定；④ 效果图 / 原型放 `%TEMP%\guitarshell\ui-unify-dial\` 或 lab，不污染 `dist/` 与正式目录 | 已完成（6f504b3）：用户拍板 ①记录页 A2 整体通过、列表小标题沿用 x32 现方案；②调音器设置键 16+沉底对齐节拍器，「开始调音」按钮保持原 action-row 原位不动；③齿轮音选 A 金属齿轮、开关默认开。验证件：A2 深/浅 + A1 对照样机、调音器 20/16/节拍器三栏深/浅对比、lab A/B/C + 节流模拟（lab 提交 6f504b3） |
| 2 | 版本胶囊仅 release 正式壳隐藏（原讨论④） | P1 | 手机正式包不再显示版本胶囊，网页与 dev 包保留构建号识别 | ① 判定 `isNativeShell() && !isDev` 时 `#appVersion` 隐藏（`display:none` 或不绘制），网页 / WinPC 浏览器（非壳）始终显示；② Android dev 壳（`BUILD_STAMP` 非空、`isDev=true`）保留 `dev HHmm` 胶囊，release 壳（`BUILD_STAMP=''`、`isDev=false`）隐藏；③ release 壳同时跳过 `readLiveVersion()` 静默检查，dev / 网页行为不变；④ 隐藏后品牌行布局不塌（齿轮 `margin-left:auto` 仍贴右），设置→关于页 `v<APP_VERSION>` 不变；⑤ 触原生壳判定，回归升两组（360×900/deep + 浅色或 320 边界） | 已完成（`2a7f4c6`，已推 dev）：`isNativeShell() && !isDev` 时隐藏 `#appVersion`，dev 壳 / 网页 / WinPC 保留；release 壳同时跳过 `readLiveVersion()`；品牌行齿轮 `margin-left:auto` 不塌，关于页版本行不变。`npm run check` 过；原生壳判定待 dev/release 包真机复核 |
| 3 | 节拍器 / 调音器 / 记录三页边框与间隔线统一（原讨论①，F2 原则延伸） | P1 | 三页与乐谱库 F2 同一套描边语言：实心填充控件不叠描边、选中 / 聚焦才留主色边；通栏重复分隔线改间距 / 底色差；浮层线与浅色低对比边界线保留 | ① 先出逐元素审计表（元素 / 现状线色填充 / 保留·去线·改底色差）+ 360×900 深 / 浅截图；② 节拍器 `.knob-step`、`.bottom-settings/.tap-btn`、设置弹层 `.ts-btn/.timbre-btn/.pattern-chip` 等填充控件默认去 `--line-strong/--line-warm` 描边，选中 / 激活留 `--primary` 边；③ 调音器 `.string-btn` 默认去线（选中保留 primary 边 + 下沉面）、`.step-btn` 的 `--scroll` 线色归并到标准 token、`.ref-btn/.feedback-btn/.settings-btn` 同口径；④ 记录页 `.trend-box/.form-box` 通栏 `border-bottom` 与顶栏底边重复的部分改间距 / 底色差（与任务 4 联动）；⑤ 列表卡 `.log-card`、日历格 `.heat-cell`、筛选触发条、设置底弹层 `.settings-head/.settings-footer/.sheet-head` 等边界 / 浮层线保留；⑥ 不新增线色 token，统一用 `--line/--line-strong/--line-warm`；⑦ `npm run check` + 253 单测过，360×900/deep 固定组 + 三 Tab 切换截图核对 | 已完成（`157e4c6`，已推 dev）：先出逐元素审计表（`%TEMP%\guitarshell\ui-unify-dial\task3-audit.md`）+ 深/浅注入预览，用户拍板 **C 方案＝深色去默认边、浅色保留边界**，且**底部暖边保留**（任务书②字面含 `.bottom-settings/.tap-btn` 去 `--line-warm`，2026-12-13 决策 2 改判保留，以用户拍板为准）。落地：节拍器 `.knob-step/.ts-btn/.sub-btn/.timbre-btn/.accent-btn/.timer-chip/.pattern-chip/.follow-btn` 与调音器 `.string-btn/.mini-chip/.step-btn/.note-option` 在 `html[data-theme="deep"]` 下 `border-color:transparent`（只改色、保留 1px 透明边占位防位移），用 `:not(.on/.active/.t-accent/.t-sub/.t-mute)` 排除选中/状态格，选中态继续走 primary/accent；`.step-btn` 误用的 `--scroll` 归并为 `--line-strong`；`.follow-btn.ghost` 冗余边框声明删除（边框交基类+主题覆盖）；底部 设置/TAP/调音器设置 暖边 `--line-warm` 保留；输入框/开关轨道/弹层框头脚/完成钮/卡片/记录卡/热力格/字段触发钮等结构边保留；记录页任务 4 已卡片化、本任务无改动；`.ref-btn/.feedback-btn/.a4-box/.tools-row` 为全仓无引用死样式，本次不动；不新增线色 token。证据：`npm run check` + 253 单测过；`verify3.mjs` 枚举全部实例计算边色（深色未选透明、选中 primary/accent、暖边与结构边保留；浅色全部维持 `--line-strong/--line`），并出深/浅×三 Tab＋弹层滚动区（定时/节奏型/跟练）＋调音器自定义编辑/音高弹层＋320 宽截图（`shots/v3-*.png`）。UI 规范 §2.1 主题感知细则随文档更新 |
| 4 | 记录页方案 A 全卡片化，列表用 A2（原讨论②） | P1 | 趋势 / 记录练习 / 练习列表三模块层次清晰，不再与顶部 logo 栏糊成一条；列表不做卡中卡 | ① 页面底色 `--bg0`，趋势、记录练习统一为左右 12–16 外边距、圆角 14、`--surface-raised` 填充 + 1px `--line`（浅色保留作边界）的卡片，折叠态为 48 高卡片头（图标 + 标题 + peek + 箭头，趋势卡右侧保留「分享卡片」），展开为卡内 body；② 练习列表用 A2：统一 14/700 小标题（图标 14、间距 6、文字起点对齐）+ 右侧筛选，下方保留现有独立 `.log-card` 小卡流（不把列表项收进大卡、不做卡中卡）；③ 模块间距统一 12，logo 栏与第一张卡之间留 12 呼吸；趋势图展开时横向内边距补偿，图表不被压窄；④ 趋势 / 表单不再用通栏 `--bg2`/`--surface-deep` 条 + 下边框，去掉与顶栏同色造成的「第二条顶栏」；⑤ 折叠 / 展开、分享、筛选、日历 / 趋势双视图、日期下钻、删除等既有交互不回退；⑥ 深 / 浅 360×900 + 393 宽截图核对，更新 `UI_DESIGN_SPEC.md` §5.4（修订 L443「不合并外框」、L450 标题 x=36 等）与 §2.3 间距 | 已完成（`74b215c`，已推 dev）：A2 卡片化落地——`.trend-box/.form-box` 改 bg0 上 raised 卡（左右 16、圆角 14、1px `--line`、48 高折叠头），去掉通栏 `border-bottom`；练习列表用 A2：统一 14/700 小标题（图标列 x32 / 文字 x52，与趋势/表单卡标题、日志卡标题同网格）＋右侧筛选，下方保留独立 `.log-card` 小卡流（不做卡中卡）；模块间距统一 12、logo 栏与首卡留 12；折叠/展开、分享、筛选、日历/趋势双视图、日期下钻、删除等交互未回退。深/浅 360×900 + 393 宽截图核对过；`UI_DESIGN_SPEC.md` §5.4/§2.3 文档更新待补（本地 docs，随任务 3/5 一起补） |
| 5 | 节拍器 / 调音器「设置」按钮统一到左下（原讨论③，方案 A + 截图对比） | P1 | 两页设置键同一屏幕左缘、同一底距、同一 72×44 规格，与各自页面内容对齐 | ① 已拍板（2026-12-13）：调音器 `.container` 左右内边距 20→16（与节拍器 / 记录一致），设置键与节拍器同 x16 / y764 / 72×44 / 底 808；「开始调音」主按钮保持原 action-row 位置不动（见已定口径 9）；② 统一底部动作行几何：左缘 = 页面内容边距、底距口径一致（理顺底栏为流式子项后视图内 `env(safe-area-inset-bottom)` 是否重复叠加，按实测）、行高 44/46、设置键 72×44 / 圆角 14 / `--line-warm` + `--surface-raised` + `--accent-text` / 14·700；③ 节拍器保留底行 `[设置 / TAP]` 与圆盘内主播放，调音器保留居中主按钮 + 左侧设置，不强行改结构；④ 调音器表盘 / 弦位行 / 标题行在 16 边距下不挤、不跳，320 宽边界回归；⑤ 更新 `UI_DESIGN_SPEC.md` §2.3 间距表 L163、§5.2 L416-417、§5.3 L430/L436 | 已完成（`7a056a3`，已推 dev）：调音器 `.container` 左右内边距 20→16，设置键移出 `.action-row`、单独沉到左下 `.bottom-area/.bottom-row`，与节拍器同 x16 / 72×44 / 圆角 14 / `--line-warm`+`--surface-raised`+`--accent-text` / 底距 28＋安全区；「开始调音」`#btnToggle` 留在原 `.action-row`（弦位行下方居中）原位不动；节拍器底行 `[设置 / TAP]` 结构不变。320 宽回归不挤不跳；`UI_DESIGN_SPEC.md` §2.3/§5.2/§5.3 文档更新待补（本地 docs，随任务 3 一起补） |
| 6 | 节拍器旋钮齿轮音效集成（原讨论⑤，待 1.3 试听选定） | P2 | 转动圆弧旋钮 / 点 ± 时发出克制的齿轮棘轮声，可开关、默认开、无震动，不与节拍器点击音混淆 | ① `audioEngine` 新增 `dialTick()`，复用同一 AudioContext + master gain（不新建上下文）：极短带通噪声脉冲（约 2.5–4 kHz、Q 较高、衰减 8–12 ms）+ 更轻高频短「嗒」（约 1.6–2.2 kHz、衰减约 10 ms），音量约为节拍声 0.15–0.25 倍；② 仅用户手势来源（拖拽 / ± / 输入，`isSync===false`）且 BPM 整数实际变化时触发，外部同步（`isSync=true`）与变速 ramp 自动变化不响；高速拖动节流约 25–35 ms 且值确实 +1；③ 节拍器设置弹层加「旋钮音效」开关，默认开，无 `navigator.vibrate`；± 按钮点击同响，键盘输入仅提交时一声；④ AudioContext 不可用 / 未解锁时静默降级，视觉数字 + 旋钮仍是主反馈；⑤ 音色以 1.3 试听选定为准，先过 lab 再进 dev 包；`npm run check` + 253 单测过 | 已完成（`c73c9ea`，已推 dev）：`audio.js` 新增 `dialTick()`（A 金属齿轮：3.6kHz 带通噪声 Q7/衰减 12ms/峰值 0.075 + 3150/4750Hz 两个非谐和金属泛音、无主体音；复用单例 ctx/master，走 master 不进节拍 bus，停节拍不被掐断；AudioContext 不可用静默降级；专用 `getDialNoise` 平直白噪声缓冲）。`metronome.js` 在唯一入口 `setBpm(v,isSync,opts)` 加触发：仅 `!isSync` 用户手势且整数 BPM 实际变化、30ms 节流（`requestDialTick`，跳过的步不排队），覆盖拖拽 / ± / TAP，外部同步 / ramp / 音频分析（`isSync=true`）不响；键盘逐键 `input` 走 `silentDial` 静默更新表盘、`change` 提交按 `_dialLastTickedBpm` 去重补一声。设置弹层「重音与反馈」新增「旋钮音效」开关（默认开、持久化 `dialSound`、旧档缺省保持开、开启时试听一声、无 `navigator.vibrate`）。证据：`npm run check` 过、253 单测全过；CDP 探针 `verify6.mjs` 16 项断言全过（默认开 / 用户变化响 / 30ms 节流 / 同值不响 / isSync 不响 / 开关关闭持久化且静音 / 开启试听 / 键盘逐键静默 + change 一声 / 同值提交不响 / 多键输入 / 刷新恢复关闭 / 无未捕获异常），截图 `shots/v6-dial-switch-{deep,light}.png`。音色以 lab A 为准，真机听感待 dev 包验收 |

> 规则：一行一个可独立验收的任务；验收列必须写成可观察的现象或可跑的断言，不写「优化一下」「看着顺」；完成即在状态列写「已完成」并附提交 hash 与关键证据。

## 真机验收反馈修复（2026-12-13 晚，dev 包 1647 验收后）

用户本人真机验收 `0.3.5-dev.20261213-1647`：**任务 1–6 总体通过**，先后提出 3 项修复，均属本阶段验收循环、不另开新阶段；①②在 1713 包经用户复测「两个都对」，③节拍器底色在 1747 包待复测。

| 反馈 | 修复提交 | 改动与证据 |
| --- | --- | --- |
| ① 节拍器旋钮齿轮音音量太小，可调大但**不能大过节拍器声音**（对应任务 6） | `7f50475` | `audio.js` `dialTick()` 整体抬升约 2.7 倍、保持已拍板 A 金属齿轮音色比例：噪声峰 0.075→0.20、金属泛音 0.034/0.020→0.09/0.055（约 +8.5dB）。CDP AnalyserNode 接 master 实测真实输出峰值：齿轮 0.133 vs 普通节拍点击（level 0.55）0.492 / 重音（0.8）0.695，占 27% / 19%；RMS 0.0075 vs 0.071 / 0.101（约普通拍 1/10），且时长短得多，不盖节拍器。`npm run check` 过、253 单测全过。最终听感以用户真机复测为准；若仍偏小，可在不超普通拍前提下继续上调（噪声峰上限约 0.30）。 |
| ② 节拍器 / 调音器 / 记录三页顶部 logo 栏与下方之间的通栏「间隔线」没处理，要统一成乐谱页那样（无该线）（对应任务 3 / 外壳） | `7e5a38f` | `css/layout.css` `.app-header` 删 `border-bottom:1px solid var(--line)`、改 `border-bottom:0`；删除仅服务该线的 `body.tab-reader .app-header` 规则、`js/main.js` 的 `tab-reader` toggle、`index.html` 默认 `class="tab-reader"`（全仓仅这三处引用，无其他依赖）。四 Tab 统一无 header 底边，靠 `--surface-deep` 与各页宿主底色差 + 内容卡片自身圆角描边分层（同底栏去顶线口径），节拍器信息卡 / 记录卡 / 调音器仪表卡等结构边保留。360×900 深 / 浅 × 四 Tab CDP 截图 + 计算样式复核：8 组 `headerBorderWidth=0px`、`bodyClass` 为空；重点核对调音器宿主顶部 `--bg2` 与 header `--surface-deep` 色差最弱，去线后靠「标准调弦」标题留白与下方仪表卡分层、不糊。`npm run check` 过、253 单测全过。 |
| ③ 节拍器主界面底色偏浅、与其他 Tab 明显不同；用户指定「正确底色＝拍速/拍号/细分栏的底色」（对应任务 3 / 外壳） | `b1a4f8e` | 排查：节拍器宿主 `:host` 用 `linear-gradient(var(--bg1), var(--grad-end))`，起点 `--bg1` 是最亮表面色（深 `#1E1B18` / 浅 `#FCF8F1`），而乐谱 / 记录为平 `--bg0`（深 `#121110` / 浅 `#F3EDE3`）、调音器为 `--bg2→--bg0`（深 `#171411→#121110` / 浅 `#F7F0E4→#F3EDE3`），节拍器顶部被提亮一档形成浅带；信息栏 `.info-cell` 底色为 `--surface-deep`（深 `#181512` / 浅 `#F8F2E8`）。先 CDP 注入 A 整页 `--surface-deep`（字面同信息栏色）/ B 平 `--bg0`（对齐记录乐谱，推荐）/ C 调音器同款 `--bg2→--bg0` 三候选深 / 浅对比，用户「按推荐」选 **B**。落地：`metronome.js` `:host` 背景改平 `var(--bg0)`（删渐变），信息栏仍为 `--surface-deep` 填充卡、靠底色差分层，设置底弹层 `--bg1` 表面不变。CDP 复核深 / 浅 host 计算背景均为 `--bg0`（`rgb(18,17,16)` / `rgb(243,237,227)`）、信息栏仍 `--surface-deep`；`npm run check` 过、253 单测全过。 |

- 规范同步（本地 `docs/` 整个 gitignore，不入库）：`UI_DESIGN_SPEC.md` §3.1 头部下边框条款改为「四 Tab 统一无通栏线」并记录 `tab-reader` 机制移除与调音器弱色差注意事项、宿主底色枚举更新为「乐谱 / 记录 / 节拍器平 `--bg0`、调音器 `--bg2→--bg0`」；§0 决策摘要 D1 补一句；§5.2 旋钮音效补电平上限实测值，并新增「节拍器宿主统一平 `--bg0`」条款。
- 新包：最新 `dist/dev/GuitarShell-dev-20261213-1747-b1a4f8e.apk`（4.98MB，versionName `0.3.5-dev.20261213-1747` / code 156），2026-12-13 17:47 `adb -s ca14b16 install -r` 成功（同签名同 code 覆盖、数据保留），dumpsys 核对 versionName / lastUpdateTime 正确；构建后 `gp-lite/player.html`、`editor.html` 又现 LF/CRLF 纯行尾漂移（`git diff --numstat` 为空），已 `git restore` 还原、未提交。上一版 1713（`7f50475`）用户已确认齿轮音与顶栏线「两个都对」。
- 待用户真机复测：仅节拍器页底色是否与其余 Tab 一致、信息栏卡片层次是否正常（深 / 浅各看一眼）；齿轮音音量与四页顶栏线已在 1713 包确认通过。复测通过且当轮明确「发布」后才走正式版流程。

## 已定口径

1. **（2026-12-13，新阶段编号）**：本阶段弃用旧档 A–F（含口头提过的 G）字母序号，改用数字任务 1–6；横屏双轨 / 连音线专项不进本档，移到下一阶段并写入 [TASK.md](TASK.md) 第 4 节。
2. **（2026-12-13，① 边框总原则）**：把 0.3.5 F2 方案 A 的四条原则延伸到节拍器 / 调音器 / 记录三页——填充与描边不叠加（有 `--surface-raised` 等填充的控件默认不叠 1px 实线，聚焦 / 选中 / 展开才用 `--primary` 描边）；相邻区域底色不同优先靠底色差分层，同色或差不足才保留分隔线；浮层（设置抽屉 / 底弹 / 下拉）1px 边与阴影保留；浅色下填充面与 `--bg0` 明度差极小的（列表卡、日历格、筛选触发条、版本胶囊等）描边是边界主要来源，保留不删。先出审计表 + 深浅截图再改，不做全局去线。
3. **（2026-12-13，② 记录页方案 A + 列表 A2）**：三模块全卡片化；练习列表采用 **A2**——趋势、记录练习做成卡片，练习列表保留统一小标题 + 现有独立 `.log-card` 小卡流，**不做卡中卡**（A1 三块都收进大卡的方案仅在效果图里作对照，不采用）。
4. **（2026-12-13，③ 设置键方案 A + 先截图）**：调音器与节拍器设置键统一到同一左下位置；先出「调音器 20 现状 vs 16 统一」深浅对比与两键同屏对齐图，用户看图拍板最终边距（倾向调音器 20→16）；统一按钮规格与底距，不强行改两页底行结构。
5. **（2026-12-13，④ 版本胶囊显示规则）**：仅 **release 正式壳**隐藏，**dev 壳保留**（方便看 `dev HHmm` 构建号），网页 / WinPC 浏览器始终显示。判定 `isNativeShell() && !isDev`；release 壳同时跳过静默线上版本检查；设置→关于页版本行维持 `v<APP_VERSION>` 不变，不迁移 dev 构建号。
6. **（2026-12-13，⑤ 齿轮音口径）**：**不要震动**；节拍器设置弹层加「旋钮音效」开关、**默认开**；先在 `lab/audio-lab` 出 3 个音色原型（金属齿轮 / 塑料棘轮 / 轻刻度嗒）+ 连续拖动节流模拟，用户亲耳选定后才集成；触发只认用户手势且 BPM 整数变化，外部同步 / ramp 不响，高速拖动节流。
7. **（2026-12-13，⑥ 横屏移下一阶段）**：横屏双轨同屏显示不全与已登记的「横屏太靠下 + 《难忘的一天》19/20 小节连音线」合并为一个横屏专项，**下一阶段单独开档**，按「先量化复现 → 压缩顶部 chrome + fit-height / 紧凑度量适配 → 同专项验证连音线」两步走；本档不碰播放页横屏布局与谱面渲染。
8. **（2026-12-13，流程）**：验证件（效果图 / 截图 / lab 原型）先行，未拍板不改主代码；每完成一个任务立即提交并推 `dev`，不攒批量；音频 / 音色类先过 `lab/audio-lab.html` 试听，UI 改动跑 360×900/deep 固定组回归（触及原生壳 / 主题 token / 三页布局升级两组）；出 dev 包后由用户本人真机验收，未当轮明确「发布」不推 `main`、不打 tag、不建 Release。
9. **（2026-12-13，任务 1 拍板）**：① 记录页 A2 卡片化整体通过，列表小标题沿用现方案（图标列 x32 / 文字 x52，与趋势 / 表单卡标题、日志卡标题同一网格），不做 x16 外缘对齐；② 调音器设置键采用「左右 16 + 沉底」与节拍器同 x16 / y764 / 72×44 / 底 808，但**「开始调音」主按钮留在原 `.action-row`（弦位行下方居中）位置不动**——仅把设置键移出 action-row、单独沉到左下，开始调音仍居中于原行；③ 齿轮音选定 **A 金属齿轮**（3.6kHz 带通噪声 + 3150/4750Hz 金属泛音、无主体音），音效开关默认开、无震动；④ 任务 1 验证件与 lab 原型提交 `6f504b3` 已推 dev，样机 / 对比图在 `%TEMP%\guitarshell\ui-unify-dial\`（任务结束清理）。

## 技术落点

**任务 1（验证件）**

- 效果图 / 对比图：浏览器静态服务 + 360×900 深 / 浅（必要时 393 宽）截图，临时文件放 `%TEMP%\guitarshell\ui-unify-dial\`，任务结束删除；用浏览器自动化前先读对应 Skill。
- 齿轮音原型：`lab/audio-lab.template.html`（卡片框架为 `a`/`b` 两变体，已有 `playClick(false/true)` 节拍点击卡可参考）新增「旋钮齿轮音」分组，做 3 个音色 + 连续拖动模拟；改模板后 `npm run build:audio-lab` 生成 `lab/audio-lab.html`，**不手改产物**；`lab/README.md` 规定新实验也可放 `lab/dial-tick/`，本任务优先并入现有试听台。

**任务 2（版本胶囊）**

- `index.html:40`：品牌行 `<button class="version-chip" id="appVersion">`。
- `js/main.js`：`badge` 取值 L191、`isDev` L200、`paintBadge()` L219-234、徽标点击与静默检查 L236-290；`isNativeShell()` 定义在 L295（const 箭头，晚于 L236 的立即 `paintBadge()`，直接前置调用会撞 TDZ——执行时把定义上移到徽标逻辑之前，或用 `body.is-native` 类 + CSS 隐藏）。
- 构建注入链（确认 dev/release 判定来源）：`scripts/build-apk.mjs:86-92`（dev 包 `GS_BUILD_STAMP=<base>-dev.<stamp>`，release 为空）、`scripts/build-www.mjs:31-39`（只写打包副本 `www/.../version.js`，源码 `js/services/app/version.js` 的 `BUILD_STAMP=''` 保持不变）。
- `js/components/settings.js:382`：关于页 `#appVer` 只写 `v${APP_VERSION}`，本任务不改。

**任务 3（三页边框 / 间隔线）**

- 节拍器 `js/components/metronome.js`（Shadow DOM 内联样式）：`.knob-step` L83、`.bottom-settings/.tap-btn` L95-99、设置弹层 `.ts-btn` L153、`.timbre-btn` L181、`.pattern-chip` L188、拍号 / 细分等选择格 L202-224；`.info-bar/.info-cell` L42-43（分段轨道，外框与内缝保留但可简化）；浮层 `.settings-head/.settings-footer` L119/L129 保留。
- 调音器 `js/components/tuner.js`：`.string-btn` L90（选中态 L92）、`.step-btn` L114（误用 `--scroll` 线色，归并）、`.ref-btn` L117-118、`.feedback-btn` L123-125、`.settings-btn` L144；浮层 `.sheet-head/.settings-footer` L166/L171 保留。
- 记录 `js/components/practice-log.js`：`.trend-box` L102（`background:var(--bg2);border-bottom`）、`.form-box` L19（`background:var(--surface-deep);border-bottom`）、`.seg` L122、`.log-card` L88（保留）、`.heat-cell` L146（保留）、`.stats-line` L16（`border-top`，展开内分隔，可保留或改间距）。
- 全局 token / 外壳：`css/layout.css` 主题 token L4-9（深）/ L94-98（浅）、`.app-header` L204-213（`--surface-deep` + 下边框，`body.tab-reader` 去线 L216）、`.view-section` L308-311。
- 规范：`docs/Standard/UI_DESIGN_SPEC.md` §2.1 描边四原则（约 L126）、§2.3 间距表 L161-168、§5.2/5.3/5.4 三页细则。

**任务 4（记录页卡片化 A2）**

- `js/components/practice-log.js`：模板 `logHTML` L169-243（`.trend-box` L170、`.form-box` L201、`.list-head` L217、`.log-list` L243）；样式 L15-166（`:host` 底色 `--bg0` L15、`.form-box/.form-head` L19-29、`.list-head` L35、`.log-list/.log-card` L87-88、`.trend-box/.trend-head` L102-104、`.trend-body` L125）；交互 `setTrendOpen` L526-528、`renderTrend` L558 起、`renderLogList` L625 起。
- 现状根因：顶栏 `--surface-deep #181512/#F8F2E8`（`layout.css:210`）与 `.form-box` 同色、与 `.trend-box` 的 `--bg2 #171411/#F7F0E4` 明度差极小，三条通栏 + 两条 `border-bottom` 糊成一带；卡片化后改为 bg0 上的 raised 卡片流。
- 规范：`UI_DESIGN_SPEC.md` §5.4 L441-458（重点修订 L443「不合并外框」、L450 标题 x=36、L454-455 趋势行 / 分享按钮底色）。

**任务 5（设置键对齐）**

- 节拍器：`js/components/metronome.js` `.main-inner` L33-40（`padding:12px 16px calc(16px + safe)`）、`.bottom-area/.bottom-row` L93-94（`space-between`，设置在左、TAP 在右）、按钮模板 L364-371。
- 调音器：`js/components/tuner.js` `.container` 基础 L65（`padding:16px 20px`）被 L138 覆盖为 `padding:48px 20px max(28px, safe)`（横向 20、底部 max(28,safe)），≤340px 才降到 16（L155-158）；`.action-row` L143（`max-width:460` 居中、`position:relative`）、`.settings-btn` L144（`position:absolute;left:0`）、模板 L303-308。
- 全局：`css/layout.css` `.app-header` 左右 20（L207）、`.app-tabbar` 流式子项占位（规范 §3.1.1 L273：底栏是 body 流式子项，主区自动让位，页面内不必再加底部安全区留白——需实测 metronome/tuner/records 内 `env(safe-area-inset-bottom)` 与固定底距是否重复）。
- 规范：`UI_DESIGN_SPEC.md` §2.3 L163（页面左右边距：乐谱12/节拍器16/调音器20/记录16/设置12）、§5.2 L416-417（节拍器 x=16、底距 28+安全区）、§5.3 L430/L436（调音器 20、设置 72×44）。

**任务 6（齿轮音）**

- `js/services/audio/audio.js`：`class AudioEngine` L40、`ensure()` L64-75（单 AudioContext + `this.master` gain L67-70）、`click(when,{freq,type,level,dur,bus})` L89 起（合成器参考）、`startMetronome` L360 起（lookahead 调度，L394-479）、单例 `export const audioEngine` L566；新增 `dialTick()` 复用 `this.ctx/this.master/ensure()`。
- `js/components/metronome.js`：唯一入口 `setBpm(v,isSync)` L1622-1636（clamp → `this.bpm` → `drawKnob()` → `metronomeHandle.setBpm`）；拖拽 `pointerdown/move` L2206-2235（`pointerToBpm` L2196-2203、`angleBpm` L702-709、MIN/MAX L685）；± 按钮 L2151；设置弹层模板 L375-427（加开关的位置，复用 `.switch` 与 `.settings-group` 样式）；`this.metronomeHandle` 由 `audioEngine.startMetronome` 产生。
- 原型：`lab/audio-lab.template.html`（同任务 1.3）。

## 风险与回退

- **任务 3/4/5 同属视觉统一，建议在同一轮截图结论下一起改、一起回归**，避免三页各改一版导致口径反复；纯样式改动可按文件独立 revert，不碰数据与播放逻辑。
- **任务 4 卡片化**会改变记录页首屏结构与滚动容器（趋势 / 表单固定、列表内部滚动的现状），需重点回归折叠展开、趋势图 / 日历高度、筛选浮层与删除确认；若卡片化后趋势图被压窄，优先用卡内 padding 补偿，不缩图表字号。
- **任务 5 调音器边距 20→16** 触及「v1.1 冻结的仪器页基准」，表盘 / 弦位行 / 标题行在 320 宽可能变挤，必须以 1.2 截图与 320 边界回归为准；若不成立则保留 20、改为把节拍器对齐到 20（需用户重新拍板）。
- **任务 2 触原生壳判定**：`isNativeShell` 上移 / body 类方案要保证网页与 dev 壳零行为变化；release 壳隐藏后确认品牌行与齿轮位置不塌。
- **任务 6 音频**：齿轮音与节拍器点击音频段 / 音量要错开，避免播放中调 BPM 时糊成一片；节流与「仅用户手势」是防误触发关键；音频改动先过 lab，不直接进 dev 包。
- **横屏专项（下一阶段）**风险另立：fit-height 缩放会改变播放跟随坐标，需与 `score-viewport.js` 整对居中联动；连音线问题属渲染算法，不能只靠缩放掩盖。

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

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；**任务 2 触及原生壳判定、任务 3/4/5 触及三页布局与主题 token**，升级到两组（360×900/deep + 浅色或 320 宽边界），并切节拍器 / 调音器 / 记录三 Tab 截图核对；任务 5 额外看 320 宽调音器。
- 谱面相关改动按真机宽度 `393dp` 出样张，不用窄画布判断观感（见 `TAB_RENDER_SPEC.md` §10）；本档不改编排 / 渲染算法，横屏与连音线在下一阶段专项处理。
- 音频 / 音色 / 包络类改动先到 `lab/audio-lab.html` 出 A/B（本档为 A/B/C 三音色）卡，用户亲耳通过后才出 dev 包（见上一档归档）。
- 每完成一个任务立即推 `dev`，不攒批量；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（当前基线 **253 项**）必须通过。
- 只在用户明确要求时出 dev 包；未经用户本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 本档全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-ui-unify-dial-sound.md`，再重建空的 `CURRENT_TASK.md`；横屏专项在其后单独开档。
