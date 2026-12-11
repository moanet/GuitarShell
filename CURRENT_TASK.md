# CURRENT_TASK-0.2.7-dev-ui-beams

- **状态**：已完成（P1、P2、P3 均已推 dev，待你集中真机验收）
- **基线**：`0.2.7` / `versionCode 148`（已发布）
- **上一档**：[docs/archive/0.2.X/CURRENT_TASK-0.2.6-dev-gp-lite-ui.md](docs/archive/0.2.X/CURRENT_TASK-0.2.6-dev-gp-lite-ui.md)
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

**已确认口径（2026-12-10）**

1. 本批三项：主按钮去边框、GP-lite 告警条收进「更多」底部（Error 另配一次性 toast）、节奏符杠专项。用户说明「不着急」，本文件只作任务书。
2. P3 短梁按间距 45%、下限 5、上限 12；真机若糊则降到 35%。
3. P2 toast 文案：多条 `Error` 合并为「载入有 N 处错误，详情见「更多」」，只有 1 条时直接显示原文。

**发布授权硬门禁**：本轮只做 dev；未经用户当轮明确说“发布”且本人真机验收通过，不改正式版本号、不推 `main`、不打 tag、不建 Release。助手 ADB / 截图 / 自动化不算验收。

**工作区边界**：临时截图、探针脚本放 `%TEMP%\guitarshell\ui-beams\`，任务结束整目录删除；新增样谱只放 `gp-lite/samples/`；构建产物 `gp-lite/player.html` 由 `npm run build:gp-lite` 生成，不手改。

## 当前阶段

三段按 P1 → P2 → P3 推进，每段单独提交推 `dev`，可随时停下：

1. **P1 主按钮去边框**：纯样式，改 8 处配方 + 2 处尺寸补偿，不涉及逻辑。
2. **P2 告警条移入「更多」**：播放页 DOM 与 `showIssues()` 搬家 + 新增一次性 toast。
3. **P3 节奏符杠**：只动 `tab-render-svg.js` 的符杠分组与绘制，不动拍格、列宽、行高。

P1 与 P2 互不依赖，先做哪个都可以；P3 放最后，因为它是唯一改引擎几何的一项，前面两项不碰几何，回归口径更干净。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| -- | --- | --- | -- | -- |
| P1 | 渐变主按钮去 1px 边框 | P1 | 浅 / 深色下所有暖金渐变主按钮顶边不再出现深色细线，按钮尺寸不变 | 已完成，已推 dev（0ec1f13） |
| P2 | 谱面告警条移入「更多」底部 | P1 | 谱面区不再出现告警块、不挤占视口；`Warn` / `Error` 收进「更多」底部，`Error` 另给一次性 toast | 已完成，已推 dev |
| P3 | 节奏符杠分组修正 | P0 | 前八后十六、前十六后八、附点八分 + 十六分正确连梁；休止不再被跨过；组内主梁连续 | 已完成，已推 dev |

## 审计基线（2026-12-10）

以下为已核实的现状，作为改动起点，不重新排查。

### P1 主按钮顶边深色线

用最小页面复现（`data-theme="light"` + 真实 `css/layout.css` + 照抄配方），无头 Edge 4× 截图后对按钮中心列做像素采样：

- 现用配方 `border: 1px solid rgba(var(--secondary-rgb), .10)`：按钮最上 4 个物理像素（= 1 CSS px）为 `#9A653D`，紧随其下的主体为 `#C6853E`。
- `border: 1px solid transparent`：顶边 `#8F552C`，正好是渐变末端色 `--primary`。
- `border: 1px solid rgb(243,232,214)`（不透明实色）：顶边 `#F3E8D6`，正常。
- `border: 0`：顶边 `#C6853E`，与主体一致。
- 深色主题同配方：顶边 `#BE865A`、主体 `#D99E6A`；透明边框时 `#B87B4C`。**问题同样存在，只是对比减半。**

结论：边框那一圈没有按透明度叠在渐变上，而是被填成渐变末端色 `--primary`；顶部本该最亮，突然变成最暗，于是出现一条深色描边。底部本来就接近 `--primary`，所以底边看不出来。`box-shadow`（向下）、圆角、渐变方向都不是成因。

受影响的配方（全部含 `linear-gradient(180deg, var(--accent), var(--primary))` 且边框宽度 > 0）：

| 位置 | 选择器 | 现状 |
| --- | --- | --- |
| 乐谱页顶栏「导入」 | `js/components/sheet-reader.js:97` `.import-btn` | `border: 1px solid rgba(var(--secondary-rgb),.10)` |
| 空态「导入」主按钮 | `js/components/sheet-reader.js:271` `.empty-action.primary` | 同上 |
| 阅读页迷你节拍器圆钮 | `js/components/sheet-reader.js:354` `.mm-btn` | `border: 1px solid rgba(var(--secondary-rgb),.12)` |
| 记录页「保存本次练习」 | `js/components/practice-log.js:34` `.btn-submit` | `border: 1px solid rgba(var(--secondary-rgb),.10)` |
| 节拍器「开始」 | `js/components/metronome.js:90` `.play-in-knob` | `border: 1px solid rgba(var(--secondary-rgb),.10)` |
| 设置「备份到文件」「上传备份」 | `js/components/settings.js:119-125` `.act` + `.act.primary` | 继承 `.act` 的 1px，`.primary` 只换 `border-color` |
| 调音器自定义调弦「保存」 | `js/components/tuner.js:240-241` `.editor-actions button` + `.btn-save` | 继承 1px，`.btn-save` 设 `border-color: transparent` |
| GP-lite「播放」 | `gp-lite/engine/pages/player.template.html:548` `.play-btn` | `border: 1px solid transparent` |

已经正确的对照项（本轮不动）：`app-dialog.js:45` `.btn.confirm`（`border: none`）、`sheet-reader.js:387` `.modal-btn.confirm`、`share-preview.js:134` 与 `share-bg-crop.js:76` 的 `.btn.primary`、`tuner.js:128` `.btn-toggle`、`player.template.html:303` `.sheet-done`。

### P2 告警条位置

- 样式：`player.template.html:899-909` `.issues`（左 3px `--warn-line` 竖条 + `--warn-bg` 底 + 12px 字）。
- DOM：`player.template.html:1198` `<div class="issues" id="issues" hidden></div>`，位置在 `.toolbar#transport` 之后、`.viewer` 之前，所以一旦显示就把谱面往下推。
- 逻辑：`player.template.html:1993-2009` `showIssues()`；正式版过滤掉 `Info`，保留 `Warn` / `Error`。
- 调用点：`applyTabScore()`（3985，切变调夹 / 音色会重跑）、ChordPro 载入（4494）、GP 导入失败（4582）、`renderTabScore` 等。
- 「更多」面板结构：`1208-1266`，`.sheet-body` 结束于 `1262`，`.sheet-foot` + 「完成」在 `1263-1265`。0.2.7 已删掉原来的 `.more-hint` 信息行（`sheet-u5-sheet.test.mjs:70` 有断言守住），本批是**新开一行**，不复用旧标记名。
- 播放页当前**没有任何 toast 机制**，全页只有 `#status` 行内文字（`setStatus()`，1977）。主应用的 `js/services/ui/toast.js` 不适用于此页（独立构建）。

### P3 符杠现状

`tab-render-svg.js:630` `drawRhythmStems()` 现在的分组条件是「同一拍组 + `prev.beams === attack.beams`」，不相等就 `flush()`；`collectAttacks()`（691）只收集 `note` / `pluck`，休止符不入表，因此**休止不会断开梁**。

2026-12-10 用 `layoutTab` + `renderTabSVG` 直接跑 4/4 探针（单位 tick，四分 = 480）：

| 用例 | 现状输出 | 问题 |
| --- | --- | --- |
| 前八后十六（240 / 120 / 120） | `beams=2, flags=1` | 八分被拆成孤立符尾，两根十六分自己成对；三者不连 |
| 前十六后八（120 / 120 / 240） | `beams=2, flags=1` | 同上，尾端八分孤立 |
| 附点八分 + 十六分（360 / 120） | `beams=0, flags=3` | 完全没连，十六分多出一根符尾 |
| 拍内夹休止（120 / 休止 120 / 120 / 120） | `beams=4` | 跨过休止连成一片，错误 |
| 四个十六分（120×4） | `beams=6` | 可用，但是 3 段双梁拼接，接缝在放大下有 0.5px 级不齐 |

既有测试里 `sheet-s2-beat-grid.test.mjs:77` 断的是「6/8 连梁 rect 数量 = 4」，`:84` 与 `:103` 断的是八分对与孤立八分；改几何后这些数量断言需要同步改为按位置断言，不算回归失败。

## 产品口径

### P1 去边框

1. 上表 8 处一律改为 `border: 0`，保留 `border-radius`、`box-shadow`、渐变方向与现有字号 / 内边距。
2. **不用** `background-clip: padding-box`：那会在按钮外圈留一圈页面底色细缝，浅色下变浅描边、深色下变深描缝，比现在更脏。
3. **不用**「边框改成不透明实色」：底部会露出比主体更亮的环。
4. 尺寸守恒（全局 `* { box-sizing: border-box }`，固定高度的按钮不受影响；两处按 padding 撑高，必须补回来）：
   - `.play-btn` 必须仍是 `48×30`，与「从头」`.ghost-btn` 完全同尺寸——改 `border: 0` 的同时给 `height: 30px; padding: 0 11px;`（或等价的 flex 居中），否则会矮 2px。
   - `.btn-save` 与同排的 `.btn-reset` 等高——`.btn-save` 去边框后补 `padding: 12px 11px`。
5. 非渐变按钮的边框（`.act` 常态、`.ghost-btn`、`.danger`、`.btn.secondary` 等）一律不动。
6. 深色与浅色走同一套配方，不写主题分支。

### P2 告警条移入「更多」

1. 删掉 `.issues` 的样式与 DOM（`899-909`、`1198`），`showIssues()` 改名并改为写面板底部；保留 `DEV_DIAGNOSTICS` 的 `Info` 过滤口径：正式版不显示 `Info`，dev 参数下显示。
2. 在「更多」`.sheet-body` 末尾（`1262` 之前）新增 `.more-issues` 块：
   - 无条目时整块 `hidden`，**不占高度、不留空白**；
   - 有条目时作为最后一个 section：`border-top: 1px solid var(--line)` + `padding: 10px 0 12px`；
   - 每行 `11px / 1.5`，`Warn` 用 `--muted`，`Error` 用 `--err`；
   - 行格式沿用现有 `级别 · CODE · 消息`，不加图标，不加折叠。
3. `Error` 级另给一次性 toast：
   - 只在**新谱载入**时触发一次（GP 导入、文件打开、ChordPro 载入、draft 首帧），切换变调夹 / 音色 / 循环重跑 `applyTabScore()` 时**不重复弹**；
   - 多条 `Error` 合并成一条「载入有 N 处错误，详情见「更多」」；只有 1 条时直接显示该条消息（已确认）；
   - 时长 2.6s，可被后一条覆盖；
   - 新增 `#page-toast`（`role="status"`、`aria-live="polite"`），视觉参照主应用 `.app-toast`（`css/layout.css:227-234`）：居中偏下、`--surface-raised` 面、`1px var(--line)` 边、圆角 14、14px 字、`0 10px 30px` 投影；
   - **z-index 必须高于面板与遮罩**：用户可以从「更多」里点「打开 .gtm」，此时面板是开着的，toast 不能被压在面板后面。
4. 面板内这一行不再承担「信息说明」职责，不写固定文案，只显示真实 issue。

### P3 符杠

1. **分组**：以拍组（`beatGroupIndexForTick`）为界，组内连续发声点（`beams > 0`）并成一组；遇到 `beams === 0`（四分及更长）、休止、跨拍组、跨小节即断开。删除「`beams` 数量不同就 flush」这条。
2. **主梁**：第 0 层从组首画到组尾，一根完整矩形，不再逐对拼接（消除接缝）。
3. **次级梁**：第 n ≥ 1 层只在相邻两音都 ≥ n+1 时绘制；组首 / 组尾若自身层数高于相邻音，向组内画短梁（stub），长度取间距的 45%，下限 5、上限 12，不越过邻音。45% 已确认，真机糊则降 35%。
4. **孤立单音**：仍画符尾，数量等于自身 `beams`。
5. **休止**：作为硬边界，跨休止绝不连梁。
6. **时值**：继续用 `beamCount(duration)` 判层（8 分 1 层、16 分与附点 16 分 2 层、32 分 3 层），本批不改阈值。
7. **三十二分**：3 层叠加后不得超出 `rhythmStemLength` 的纵向预算，也不能压到下一行谱。
8. 拍格（`beatGrid`）、列宽、行高、谱面视口占比一律不动。

## 验收标准

- **P1**：8 处配方在 4× 截图下按钮顶边像素与主体一致（浅色 `#C6853E` 系、深色 `#D99E6A` 系），无色差描边；`.play-btn` 实测仍 `48×30`；`.btn-save` 与 `.btn-reset` 等高（差 ≤1px）；按钮外框尺寸与改动前一致，控制条 / 设置卡不换行；浅色与深色各验一次。
- **P2**：打开 `0-noext.gtm` 与无告警谱（`test-8bars-arpeggio.gtm`）对比，`#viewer` 的 `getBoundingClientRect().top` 差值 ≤1px；「更多」底部有 issue 行且可滚动到底，「完成」仍可见可点；无告警谱打开「更多」时该行完全不出现；`Error` 谱首次打开弹一次 toast、2.6s 消失，切变调夹 / 音色 / 循环不再弹；从「更多」内打开文件时 toast 显示在面板之上；正式版无 `Info` 行。
- **P3**：新增断言按位置锁五类：前八后十六与镜像 `flags = 0`、主梁 1 段覆盖三音、第二层只在两只十六分之间；附点八分 + 十六分 `flags = 0`、1 段主梁 + 1 段 stub；拍内夹休止跨休止零连梁；四个十六分主梁 1 段；32 分 3 层；`6/8` 三个八分仍 `3+3` 分组。既有 `sheet-s2` 与 `sheet-m3` 的数量断言按新几何同步；GP 引擎全量 183 项 0 失败。
- **通用**：`npm run check` 通过；`npm run build:gp-lite` 后 `player.html` 与模板一致；P3 另在 360×900 与横屏各截一张密集十六分样谱，确认梁不糊、不压行。

## 代码落点

- **P1**：`js/components/sheet-reader.js:97 / 271 / 354`、`js/components/practice-log.js:34`、`js/components/metronome.js:90`、`js/components/settings.js:119-125`、`js/components/tuner.js:240-241`、`gp-lite/engine/pages/player.template.html:544-556`。新增静态守护：在 `scripts/check.mjs` 里按 8 个选择器逐个断言「含暖金渐变的规则块内不出现非零边框」。
- **P2**：`gp-lite/engine/pages/player.template.html` 的 `.issues` 样式与 DOM、`showIssues()`、`#more-panel` 尾部、新增 `#page-toast` 与 `showPageToast()`；同步 `sheet-u5-sheet.test.mjs` 与新增 `sheet-p2-issues.test.mjs`（模板级断言：无 `.issues`、有 `.more-issues`、有 toast、z-index 高于 mask）。
- **P3**：`gp-lite/engine/proto/tab-render-svg.js` 的 `drawRhythmStems`、新增 `groupBeamAttacks` / `drawBeamGroup` / `drawBeamFlags` / `beamRect` / `beamStub` / `collectRestTicks`；`tab-layout.js` 未改（`beatGroupIndexForTick` 直接复用）。新增 `gp-lite/engine/tests/sheet-s3-beams.test.mjs` 7 项位置断言；既有 `sheet-s2-beat-grid.test.mjs` 的 `6/8` 分组、`sheet-m3.test.mjs` 的十六分 / 三十二分三处数量断言改为按符干 x 位置断言。**未新增样谱**：五类场景在引擎断言里已锁全，`test-4bars.gtm` 等既有样谱最小列宽就是八分，加一份 16 分样谱会让测试与样谱双份维护，真机验收改用既有样谱 + 探针图。
- **无改动**：`gpif.js`、`audio-scheduler.js`、`tone-voices.js`、`practice-*.js`、Android 原生层、`editor.template.html`。

## 风险与取舍

- **`.play-btn` 的 2px**：它靠 `padding + 1px 边框` 撑到 30 高，直接删边框会矮 2px，和「从头」错位——必须同时补 `height: 30px`，否则控制条基线全变。
- **既有断言要改**：`sheet-s2` 断的是梁的数量，改成按 x 位置断之后，若未来再动几何，断言更容易误报；因此每组只断「主梁左右端点 = 组首 / 组尾 x」，不锁每一根 rect。
- **stub 的拥挤**：360 宽密集十六分时，45% 间距的 stub 可能与相邻符干糊在一起；先按 45% 做，真机看不清就降到 35% 并加下限 4。
- **告警条移走后的视口**：谱面区变高是预期，不是回归；但首屏行数变化会让「每行列数」的既有截图对不上，验收以 `layoutTab` 的固定宽度输出为准，不用截图行数当指标。
- **toast 与面板叠层**：本页有 `overlayStack` 与 `.app-mask`，toast 若挂在 `.shell` 内会被面板盖住；应挂在 `body` 下并给高于 mask 的层级。
- **P2 的 `Error` 语义**：GP 导入失败仍保留原来的 `showIssues([{level:'Error'}])` 入口，改成「面板 + toast」后不能再回到页内红条，否则同一错误两处显示。

## 边界 / 非目标

- **不改时值判定**：`beamCount` 的阈值、导入层的 duration 口径都不动；32 分也只在现有 60 tick 档内工作。
- **不动谱面几何**：音距、列宽、行高、和弦图间距、谱面视口占比、每行列数一律不动；符杠只改谱体下方那一层。
- **不做编辑器 / ChordPro 的问题区**：`editor.html` 的「问题区」是点击跳源码的定位面板，与播放页告警条不是一回事，保留原样。
- **不新增开关**：不做「显示 / 隐藏告警」设置项，也不做告警折叠。
- **不做全应用按钮扫除**：只改渐变主按钮，非渐变按钮、`.danger`、`.ghost-btn` 不动。
- **不做音频**：A1–A6 仍待排期，不进本批。
- **不顺手改其他页**：书架、阅读器其余控件、记录页其余样式、调音器其余控件都不在本批范围。
- **不预占版本号**、不改正式版本、不推 `main`、不打 tag、不建 Release。

## 执行记录

- 2026-12-10：建立 `CURRENT_TASK-0.2.7-dev-ui-beams` 任务书，未改代码。三项来自 2026-12-09～10 的 UI 收口讨论：主按钮上边深色线（方案定为去边框）、谱面告警条（方案定为收进「更多」底部 + Error 一次性 toast）、节奏符杠（原本就是 backlog 下一项）。
- 2026-12-10：P1 成因已用最小页面 + 像素采样钉死为「1px 边框被填成渐变末端色」，并核对 8 处受影响配方、2 处必须做尺寸补偿；深色同样存在、对比减半。
- 2026-12-10：P3 现状用 `layoutTab` + `renderTabSVG` 跑 4/4 探针取证（前八后十六 `beams=2/flags=1`、附点八分 + 十六分 `beams=0/flags=3`、拍内夹休止 `beams=4`），确认根因是「`beams` 不等即 flush」与「休止不入分组表」。
- 2026-12-10：用户确认两项口径——P3 短梁 45%（下限 5、上限 12，糊则降 35%）；P2 toast 多条 `Error` 合并计数、单条直显原文。已写入「已确认口径」与 P2 / P3 正文，任务书至此无待确认项。

- 2026-12-11 P1 完成：8 处配方改 `border: 0`；`.play-btn` 用 `padding: 9px 12px`、`.btn-save` 用 `padding: 12px 11px` 补齐 1px，外框不变；`.btn-save` 选择器提到 `.editor-actions .btn-save`，否则会被 `.editor-actions button` 的 1px 压住。无头 Edge 4× 实测 8 处 `borderTop/Right/Bottom = 0px`，顶行与下一行像素差 ≤4（渐变本身的平滑过渡），`.play-btn` 与 `.ghost-btn` 同高、`.btn-save` 与 `.btn-reset` 同高（均 41px）。`check.mjs` 新增渐变主按钮守卫，反向注入 1px 边框能被拦下。提交 `0ec1f13`。
- 2026-12-11 P2 完成：删除 `.issues` 样式与节点，`showIssues` 拆成 `setIssues`（写「更多」底部）+ `announceIssues`（按 sourceKey 去重的一次性 toast）。实测有 / 无告警时 `#viewer` 顶部都停在 139px；面板内容高 371 → 430（两条 16.5px 行）；toast z-index 80 高于面板 60 与遮罩 55，单条 Error 直显原文、多条合并计数。新增 `sheet-p2-issues.test.mjs` 9 项，引擎全量 170 项 0 失败。
- 2026-12-11 P3 完成：分组条件从「同拍组且 `beams` 相等」改为「同拍组 + 组内连续 + 不跨休止」，`collectRestTicks` 把休止当硬边界；主梁第 0 层一组一根整段矩形，次级梁按「连续够层」合并成段、孤立层向组内画 45% 短梁（下限 5、上限 12）。探针实测：前八后十六 `beams=2/flags=0`、附点八分 + 十六分 `1 主梁 + 1 段 12px stub`、拍内夹休止 `beams=2/flags=2` 且无梁跨休止、四十六分 `2 根`（原来是 3 段拼接）、32 分 3 层、`6/8` 仍两组。360 宽浅色 2× 渲染七类用例截图逐条核对无糊、不压行。引擎全量 177 项 0 失败，`npm run check` 通过，`npm run build:gp-lite` 已重出 `player.html` / `editor.html`。
- 2026-12-11 复核：用户看探针图指出「附点没画出来」「6/8 第三个、第六个被孤立画符尾」。逐条查证后确认两处都不是引擎缺陷——附点是探针手搓的 note 没带 `dotted` 修饰（真实路径里 `applyDot` 与 `gpif` 的 `AugmentationDot` 都会写 `modifier.dotted`，渲染 `dotted-mark` 正常）；那条用例本身是 4/4 八分（拍组 = 480），跨拍断开本就正确。已把 `sheet-s3-beams` 的附点用例补 `dotted` 修饰并加 `dots = 1` 断言，另渲染真正的 `6/8` 3+3 用例复核：两组各覆盖三根符干、`flags = 0`。
- 2026-12-11 密排列间距修复（用户看完附点对照图提出：三十二分音符紧邻下一拍正拍时两个品数字叠在一起）：根因是 `tickToX` 对小节内一律按 tick 线性均分，344 宽下相隔 60 tick（32 分）的两列只有 6.8px，而单个品数字底色就要 10.5px。改为在 `tab-layout.js` 里给拥挤小节做局部松弛：按「品数字底色半宽之和 + 3px 呼吸缝」算各列最小间距，只在小节内已有空档里左右借位，首尾不越出 `padLeft`/`padRight`，输出 `box.anchors` 供 `tickToX` 分段线性插值、`xToTick` 二分反算；塞不下（极密三十二分群）时退到 3.5px 下限，仍保持单调且不越界。实测 344 宽：附点八分 + 32 分、附点十六分 + 32 分的紧邻两列从 6.8px 变 13.5px，两位数品数（12 / 13）按 19.6px 让位；稀疏小节 `box.anchors` 为空、位置与改动前逐位一致。新增 `sheet-layout-spacing.test.mjs`（6 项：两类紧邻、两位数、稀疏不变、不越界、点击反算）。引擎全量 183 项 0 失败，`npm run check` 通过，`npm run build:gp-lite` 已重出 `player.html` / `editor.html`。
- 2026-12-11 附点位置调整（用户参考 TuxGuitar 截图指定）：附点从「品数右上」改造到符干层——`collectAttacks` 带出 `dots`，`drawDottedMark` 画在符干右侧 `x + 4`、自身梁 / 符尾上一层再上 `0.55 step` 处，`r = 1.2`，双附点向右并排 3dp；品数旁的上标点删除。逐图核对：附点八分 + 十六分、双附点、附点十六分 + 三十二分、附点四分（无梁）、孤立附点八分（带符尾）五种都不压梁、不压符干。`sheet-s3-beams` 的附点用例改为位置断言（`cx` 在两根符干之间、`cy` 在主梁上方且贴近梁）。
- 2026-12-11 调音器整页空白（用户真机复验新报）：`js/components/tuner.js` 第 241 行 CSS 注释里写了反引号 `` `.editor-actions button` ``，把 `const tunerCSS = ` 的模板字符串提前截断，模块抛 `SyntaxError: Unexpected identifier 'button'`，`guitar-tuner` 从未注册 → 页面只剩外壳。注释改成「」引号后，五组件导入探针全部 `OK`、五个自定义元素全部 `defined: true`，`gs_026` 回归 0 失败。
- 2026-12-11 门禁漏检根因：`scripts/check.mjs` 里逐文件语法检查用的是 `node --check <file.js>`，`.js` 在非 module 包里按 CommonJS 解析，这类「模板字符串被反引号截断」的错误会被放过（同一文件复制成 `.mjs` 或用 `--input-type=module` 传 stdin 就报错）。改为 `spawnSync(node, ['--input-type=module', '--check'], { input: src })`，并把已修好的 `gs_026.py` 里硬编码的 `版本为 v0.2.0` 改成读 `package.json`，避免每次发版都要改断言。
- 2026-12-11 三连音未连梁 + 符尾层数（用户真机复验新报：「难忘的一天 尾奏solo」A 轨第 28 小节开头三连音，第三个音没和前两个连上）：① `collectAttacks` 把 tuplet 修饰带进 attack，新增 `assignTupletRuns` 按「同一 tuplet 实例内连续 num 个音」编号，`groupBeamAttacks` 遇到同一 run 时越过拍组边界继续连梁（原来只按拍组切，第三音正好压在边界上就会被孤立成单符尾）；② `beatGridFor` 的复合拍判断从「仅 6/8」放宽到「分母 8 且分子能被 3 整除」（6/8、9/8、12/8 都按 3 个八分一组），否则 12/8 里八分三连音（0 / 160 / 320，组界 240）必然在第三音处断开。新增 4 项用例（起拍三连音、跨拍组三连音、连续两组三连音、12/8 分组与三连音）。
- 2026-12-11 符尾层数返工（真机反馈「八分三连音被画成四分三连音」）：第一版用「压缩后的 tick × num / den」反推记谱时值，遇到文件里 tick 与 NoteValue 对不上就会把八分判成四分。改为直接从导入层带原值——`gpif` 拆出 `rhythmNotatedTicks`（`NoteValue × 附点`，不含 tuplet 压缩），随事件写进 `event.notated` / `item.notated`，渲染层 `collectAttacks` 优先用它算符尾层数，只在缺失时才退回按 tuplet 比例还原。用真实 `.gp` 样谱复核：第 6 小节六个八分三连音 `duration=160 / notated=240`，渲染为 3+3 两组、各一道主梁、`flags=0`；另补「duration 缺失时靠 notated 仍判为一道梁」用例，引擎全量 188 项 0 失败。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；本批涉及浅色按钮与谱面几何，补 360 / 390 浅色、横屏、768 / 1280 宽网页。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 GP 引擎全量测试必须通过。
- 只在你明确要求时出 dev 包；未经你本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.2.X/CURRENT_TASK-0.2.7-dev-ui-beams.md`，再重建空的 `CURRENT_TASK.md`。