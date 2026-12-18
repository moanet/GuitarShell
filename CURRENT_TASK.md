# CURRENT_TASK-0.3.12-dev-p4-width

- **状态**：P4-1…P4-5 引擎改造与本地回归已收口，待独立 dev 包本人真机验收；本批次为引擎排版专项，未出 dev APK、未碰 main/tag/Release。`0.3.12` 为当前已发布稳定版（2026-12-18，versionCode `163`）。
- **基线**：`0.3.12` / `versionCode 163`（2026-12-18 已发布，tag `v0.3.12`；Release 证据见 TASK.md 基线表与 CHANGELOG）；dev 累积默认末位 +1 为 `0.3.13`，不预占版本号，进 `0.4.x` 需单独决定；构建前按 VERSIONING.md 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.12-dev-wide-container.md](docs/archive/0.3.X/CURRENT_TASK-0.3.12-dev-wide-container.md)（宽屏容器适配：外层容器限宽居中 + 标题栏口径对齐，已随 dev 提交 `7bc6944`，本地归档，`docs/` 不入库）。
- **依据**：[TASK.md](TASK.md) §4 / §5、[docs/plan/score-width-plan.md](docs/plan/score-width-plan.md)（本地 ignored）、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)。

## 本档目标

排版引擎内部按符号真实占用算宽、按真实宽度装箱分行：替代「列数 × 固定 pitch」的估宽，横屏密集小节一行 3–4 个而非硬塞 5 个；rest 按附近窗口各弦音符动态选最空弦间。**只动引擎估宽 / 装箱 / 选带**，外层容器宽度口径已随宽屏档收口，本档不回退。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| P4-1 | 量化复现与问题定位 | P0 | 浏览器三视口 + 样谱量化密排 / 窄 box 现象，区分估宽偏差还是装箱上限，冻结方案 | 有可复现基线（视口 / 样谱 / 现象）；结论指明改动面在 `naturalWidthOf` / `packedLinePlans` / rest 选带 | 已完成（`00880fe`） |
| P4-2 | 真实列宽估宽 | P0 | `naturalWidthOf` 按音符 / 品数字位数 / 装饰音 / 箭头 / rest / 歌词 / 和弦图真实占用累加，替代列数 × 固定 pitch | 各类型符号估宽与实际绘制宽度偏差在阈值内；疏 / 密小节不再整体偏密 | 已完成（`c001f23`） |
| P4-3 | 装箱分行重写 | P0 | `packedLinePlans` 按真实宽度定每行小节数；横屏密集小节一行 3–4 而非硬塞 5 | 横屏密排 box 明显放宽、不再拥挤；行宽利用合理，无多余换行 / 孤行 | 已完成（`597ea5f`） |
| P4-4 | rest 动态垂直选带 | P1 | rest 按附近窗口各弦音符选最空弦间，替代固定上移 B/G 弦间 | rest 不与附近音符贴叠；横 / 竖屏 rest 落位合理 | 已完成（`71a7ddd`） |
| P4-5 | 多谱回归 + 门禁 | P0 | 疏 / 密 / 双轨 / 横屏多谱回归，三视口 × 深浅主题，`npm test`、`npm run check` 通过 | 无横滚 / 拆行回归；测试与 check 全绿；竖屏 B 口径不回归 | 已完成（`b00bc35`） |

> 规则：一行一个可独立验收的任务；「验收」列只写一两句可观察现象或关键断言；「状态」列只写简短结论 + 提交 hash。完整选择器 / 行号、阈值、用例与踩坑放表后「执行记录 / 技术落点」。

## 执行记录（紧凑）

> 每个任务完成后追加一小节：关键断言 + 异常 + 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。

```markdown
### P4-1 量化复现与问题定位（已完成 `00880fe`）
- **探针**：`lab/p4-probe/probe.mjs`（本地试验台，不入库）；直接 import `layoutTab` / `layoutTabPair`，跑构造样本（单轨疏 4 四分 / 单轨密 8 八分 / 双轨密）+ 真实内置 GTM，三宽度 1200 / 760 / 360，提取每小节 cols、box 宽、natural 估算、列距、行宽利用率。
- **现状两条路径**：
  - 单轨 `layoutTrack`：`naturalWidthOf` 估自然宽 → `packedLinePlans` 贪心装箱 → 整行 natural 等比 scale 放大填满 tools（两端对齐，行利用率恒 100%）。
  - 双轨 `layoutTabPair`：不按 natural 装箱；`maxPerLine` = `hasStrum||densest≥6 ? 1 : min(measuresPerLine(width), floor(tools/(48×1.35×maxBeats)))`，小节均分进行，列宽按拍数（capacity/480）均分。
- **量化结论**：
  1. **估宽区分度不足**：`natural = pad(40) + cols×columnPitch`，pitch 为固定常量（max(13, 字号×0.62+3.5)）；实测疏 4 列 natural=92、密 8 列 natural=144。未计入两位数品数、和弦图、扫弦箭头、装饰音/rest/歌词、同列多弦双音。natural 偏小 → 装箱判断偏松。
  2. **装箱上限不按真实内容宽**：单轨贪心受偏小 natural 影响，真实 GTM 1200 宽一行塞 7 小节、box 压到 158、列距 14.8；双轨 `measuresPerLine` 纯按宽度分档（<600→1 / <1024→2 / ≥1024→3），1200 宽双轨密只放 2 小节（box 576、列距 67 偏宽），行内列宽按拍数均分、不看小节内符号多少。
  3. **孤行**：真实 GTM 1200 宽首行 7 小节、第 8 小节独占整行（box 1152、列距 158.9），长尾留白；行数均分在 natural 偏差下产生尾行孤行。
  4. **窄屏密排偏紧**：360 宽密排列距 13.9，刚够一位数字（一位数半宽约 5.2，列距阈值 ≈13.4），两位数品数不够。
- **改动面定位**：`naturalWidthOf` 改真实符号占用累加；`packedLinePlans` 与双轨 `maxPerLine` 按真实自然宽装箱、每行小节数随密度收放，`measuresPerLine` 宽度分档降为参考；双轨列宽在拍数均分上叠加自然宽权重；装箱分行避免尾行独占。rest 选带归 P4-4。
- **异常 / 未覆盖**：内置 GTM 偏疏，本机探针未覆盖用户库真实密排 GP 谱，密排极端样本留 P4-5 多谱回归；双轨 A/B 各成一行 system 是正常上下轨布局，非重复 bug。


### P4-2 真实列宽估宽（已完成 `c001f23`）
- **改造口径**：`naturalWidthOf` 由「列数 × 固定 columnPitch」改为逐列真实占用累加——每列取该列最宽符号全宽（`2×columnHalfWidth`），相邻列留 3px 呼吸缝（与 `buildColumnAnchors` 避让口径一致）；`eventTicks` 从 `columnCount` 抽出复用；自然宽挂到 box 产物 `natural` 字段供回归断言。
- **实测 natural（1200 宽，4 列基准）**：一位数字 / 切音 96、扫弦 113、两位数 126；密排 8 列 156。natural 随符号类型与列数单调增大，与避让需求 `minNeed` 同向（一位 14.8 / 扫弦 19 / 两位 22.3）。
- **不计入横向 natural 的符号**：和弦图纵向悬浮小节上方、不占横向列空间；歌词对齐音符、不超小节宽；grace 装饰音挤在主音前，列间避让走 `graceGaps`；rest 列不额外占宽。
- **踩坑**：弱起小节补足列宽最初误用「一位数字基准列宽」，扫弦小节的弱起会比完整小节窄（宽度比 0.879，破 b7b 容差）；改为按该小节自身真实列宽（扫弦 / 两位优先）补足到 `referenceColumns` 列，弱起与完整小节宽度比回到 1.0。
- **快照同步**：`tab-gp-chord-diagram.svg` 小节线 / 小节号 / 符干 x 坐标随估宽口径重排，结构断言不变（8 个 chord-diagram group、和弦名 C/Cm/D/Dm、base-fret、5fr、横按 rect 全保留）；差异仅坐标数值，无结构回退、无 NaN。
- **新增回归**：`sheet-estimate-width.test.mjs` 4 例（两位 > 一位、扫弦 > 一位、密排 > 疏排、切音 ≈ 一位）。
- **门禁**：`npm test` 265 pass / 0 fail；`npm run check` 绿（0 硬编码色值 / 0 剩余基线 / SW 一致）。
- **未覆盖**：双轨列宽仍按拍数均分，自然宽权重归 P4-3；装箱每行小节数本轮未动，密排是否放宽到一行 3–4 个待 P4-3 落地后观感复核。

### P4-3 装箱分行重写（已完成 `597ea5f`）
- **单轨**：`packedLinePlans` 贪心初分行后，末行只剩 1 小节（孤行）且至少两行时，用 `balancePlans` 把小节均匀分到已有行数，消除长尾整行留白；上行随之少放、box 放宽。
- **双轨**：每小节自然宽取 A/B 两轨较大值（两轨共用 x/width）；分行规则——扫弦 / 极密排（densest≥6）/ 竖屏窄宽（`width<600`）每行 1 小节保护窄屏口径，中宽屏按自然宽容量反推行数再均衡；列宽由「按拍数均分」改为「按每行小节自然宽占比分配」，密小节多分宽、疏小节少分宽。弃用 `measuresPerLine` 纯宽度硬分档与 `48×1.35×maxBeats` 拍数公式。
- **复用抽函数**：`measureNaturalWidth`（小节自然宽纯函数，单轨 / 双轨共用）、`balancePlans`（均衡分行）抽到文件级。
- **实测对比**：
  - 单轨真实 GTM 宽屏：旧 7+1 孤行（box 158、列距 14.8）→ 新 4+4 均衡（box 287、列距 30.9）；760 / 360 分行不变。
  - 双轨密排：1200 旧 2 小节/行（box 576 偏宽）→ 新 4 小节/行（box 288、列距 31）；760 旧 2 → 新 4（box 178、列距 17.3）；360 保持 1 小节/行（box 312、列距 34）。
- **踩坑**：初版双轨分行误把窄屏也按自然宽容量放开到一行 2 小节，破 `gpif-multitrack` 锁定的竖屏每行 1 小节口径（33 小节应 33 行）；补 `width<600` 每行 1 保护后恢复。
- **新增回归**：`sheet-packing.test.mjs` 3 例（单轨密排 8 小节宽屏无孤行；双轨窄屏每行 1；双轨宽屏每行 ≥3）。
- **门禁**：`npm test` 268 pass / 0 fail；`npm run check` 绿。
- **未覆盖**：长短小节混排均衡后单行 natural 累加是否超 tools，本机均匀样谱未触发；极端混排留 P4-5 多谱回归观感复核。

### P4-4 rest 动态垂直选带（已完成 `71a7ddd`）
- **改动**：`drawRests` 中四分 / 八分折线休止不再固定 B/G 弦间；抽出 `occupiedStrings`（±240 tick 半拍窗口内 note/pluck/strum 占用弦集合）与 `restLaneY`（5 个弦间按相邻两弦占用评分取最空，平分退回中间 D/A 弦间）。全休止 / 二分休止长休止仍落谱面中线。
- **关键断言**：高音弦 1/2 占用 → rest 落中间 3/4 弦间；中间 3/4 占用 → 落上侧 1/2 弦间；空集退回中间；窗口外音符不参与避让。
- **新增回归**：`sheet-rest-lane.test.mjs` 4 例。
- **门禁**：`npm test` 272 pass / 0 fail；`npm run check` 绿。
- **异常**：无。

### P4-5 多谱回归 + 门禁（已完成 `b00bc35`）
- **回归探针**：`lab/p4-probe/regression.mjs` 覆盖疏 / 密 / 长短混排 / 双轨密 / 真实 GTM，三视口 1200 / 760 / 360；断言无 NaN 宽、行宽 ≤ tools（无横滚溢出）、双轨窄屏每行 1 小节。
- **正式回归**：`sheet-packing.test.mjs` 补长短混排 1 例（全音符休小节 × 八分密排小节交替，8 小节全排入、宽为有限值）；`sheet-rest-lane.test.mjs` 4 例（P4-4）。
- **门禁**：`npm test` 273 pass / 0 fail；`npm run check` 绿（0 硬编码色值 / 0 剩余基线 / SW 一致）。
- **规范同步**：`TAB_RENDER_SPEC.md` §3 列宽 / 自然宽 / 装箱改为 P4 真实口径，§7.5 补 rest 动态选带。
- **未覆盖**：用户库真实密排 GP 谱本机无样本，密排极端观感留独立 dev 包真机验收。
- **异常**：无。

### 真机反馈补丁：长音小节撑整行宽（`266e3a2`）
- **现象**：「难忘的一天 尾奏solo」末行末小节（全音符单音）占大半行宽，相邻两小节密排被挤窄。
- **根因**：旧 `isSparseLongMeasure` 把长音小节 natural 直接设成整行 `tools`，末行等比放大时按占比吞掉过大宽度。
- **改动**：取消该特判，长音 / 全音符小节同样按真实列占用累加；删除 `isSparseLongMeasure`；`TAB_RENDER_SPEC.md` §3.2 同步口径；`sheet-estimate-width.test.mjs` 补全音符不撑整行 1 例。
- **门禁**：`npm test` 274 pass / 0 fail；`npm run check` 绿。
- **未覆盖**：真实密排 GP 谱观感仍待本 dev 包真机复核。

### 真机反馈补丁：全音符圈 + 末行底对齐（已完成 `3678c70`）
- **现象**：①全音符品数字未套 GP 式椭圆圈；②横屏播放到最后一行，谱表底未与界面底齐平，末行偏下。
- **改动**：
  - `tab-render-svg.js` `drawNotes`：复用 `isWholeNoteAttack` 判定全音符，品数字外补椭圆圈（fill=none、stroke=color.fret、rx=halfW+2.5、ry=size·0.62+1.5）。
  - `score-viewport.js` `followScrollTopForSpan`：末行 span 改底对齐（谱表底贴视口底），中间行保持居中；夹取 `[0, maxScrollTop]` 不变。
- **测试**：`sheet-whole-note.test.mjs` 新增全音符出圈 / 四分音符不出圈断言；`sheet-b5.test.mjs` 双轨末段口径更新为底对齐 810，补「非末段仍居中」用例。
- **探针复核**：`lab/p4-probe/verify-lastline.mjs` 真实谱末行谱表底距视口底 0；全音符圈 1 个。
- **门禁**：`npm test` 275 pass / 0 fail；`npm run check` 绿。
- **未覆盖**：圈的尺寸 / 竖椭圆比例与末行贴底观感待本 dev 包本人真机复核。

### 真机反馈二轮：圈聚合弱化 + 末行扣预留（已完成 `0bd1ed7`）
- **现象**：①全音符圈偏亮；B轨和弦全音符逐弦画成一堆圈，与琶音箭头重叠；GP 口径单音一圈、和弦整组一圈。②横屏末行仍偏下、与悬浮面板重合，未贴底。
- **改动**：
  - `tab-render-svg.js`：单音全音符在数字外套细圈（color.muted、0.9 线）；和弦（同 tick 多弦）整组聚合，小节末补一个包住最高 / 最低弦的大圈，不再逐弦画。
  - `score-viewport.js`：末行底对齐改贴可视区底（扣悬浮条预留），夹取上限按可视高；`followSpanTarget` 读 stage padding-bottom 算可视底。
- **测试**：`sheet-whole-note.test.mjs` 补和弦整组一圈断言；`sheet-b5.test.mjs` 补横屏扣预留末行用例（贴可视底 252）。
- **探针复核**：`lab/p4-probe/verify-lastline.mjs` 横屏末行谱表底距悬浮条上沿 0；圈 2（单音 1 + 和弦整组 1）。
- **门禁**：`npm test` 276 pass / 0 fail；`npm run check` 绿。
- **未覆盖**：圈弱化程度、和弦大圈比例与末行贴底观感待本 dev 包本人真机复核。

### 真机反馈三轮：末行滚到内容上限（已完成 `801c8bb`）
- **现象**：二轮末行已不与悬浮面板重合，但手指仍能把谱子再往上拖，说明谱面未滚到底、留有可滚余量。
- **根因**：前两轮末行目标取「贴可视底」，小于内容滚动上限，末行没滚到 maxScroll，底部空层仍可被上拖。
- **改动**：
  - `player.template.html` `followSpanTarget`：末行 span 直接对齐 DOM 最大滚动位 `stage.scrollHeight - stage.clientHeight`；中间行保持居中口径。
  - `score-viewport.js` `followScrollTopForSpan`：末行 target 改取内容上限 `maxScroll`，不再贴可视底；纯函数与主路径口径一致。
- **测试**：`sheet-b5.test.mjs` 横屏扣预留、双轨末段 / 非末段用例断言同步为上限口径（2748 / 4400 / 5400）。
- **探针复核**：`lab/p4-probe/verify-lastline.mjs` 横屏末行 DOM 上限与纯函数上限一致；谱表底距悬浮条上沿 16px。
- **门禁**：`npm test` 276 pass / 0 fail；`npm run check` 绿。
- **未覆盖**：末行贴底观感、和弦大圈比例待本 dev 包本人真机复核。
```

## 已定口径

1. **边界**：只改引擎内部估宽 / 装箱 / 选带；外层容器限宽居中已随宽屏档收口，不回退、不重复调。
2. **竖屏口径不变**：不横滚、不拆行、保留一行多完整小节预读；P4 改动不得破坏竖屏 B 口径。
3. **方案冻结**：P4-1 量化定位后再冻结实现细节，不预设 pitch 替换值或每行小节数上限；横屏目标「一行 3–4 密集小节」为方向，具体以回归观感为准。
4. **验收**：独立 dev 包交本人真机验收；助手 ADB / 截图 / 自动化不算验收。

## 技术落点

> 以 `0.3.12` 为准，行号会漂移；本档进引擎布局逻辑，改动面以 P4-1 定位结论为准。

- **`gp-lite/engine/proto/tab-layout.js`**
  - `naturalWidthOf`（L364–390）：P4-2 起逐列 `2×columnHalfWidth` + 列缝 3 累加；弱起按自身真实列宽补足、长音小节特判保留。
  - `packedLinePlans`（L393–421）：贪心初分行；末行孤行（1 小节）时 `balancePlans` 均衡重排。
  - 双轨分行（L205–236）：`pairNatural` 取 A/B 较大值；扫弦 / 极密 / `width<600` 每行 1，中宽屏按 natural 容量反推行数；`columnWidths` 按 natural 占比分配。
  - 宽度常量：`measurePadLeft/Right`、`measureGap`（L356–358）、`columnGap=3`（L359）；纵向 `laneGap=10` / `pairGap=18`（L243–244）。
  - 主入口 `layoutTabPair`（L150）；rest 事件列等距（L871–877）。
- **`gp-lite/engine/proto/layout.js`**：`measuresPerLine(width)`（L141–145）纯宽度分档，tab-layout 已不再导入，仅 layout.js 内部使用。
- **`gp-lite/engine/pages/player.template.html`**：`currentWidth()` 行宽取值、双轨渲染调用处。
- **`gp-lite/engine/proto/tab-render-svg.js`**：列宽避让 / 符号绘制相关。
- **回归测试**：`sheet-b2.test.mjs`、`sheet-b5.test.mjs`、`sheet-e2e.test.mjs`、`tab-render-tuplet.test.mjs`、`tab-render-tie-dense.test.mjs`、`sheet-layout-spacing.test.mjs`、`sheet-estimate-width.test.mjs`、`sheet-packing.test.mjs`；按改动面补密排估宽 / 分行用例。
- **规范同步**：`TAB_RENDER_SPEC.md` 列宽 / 装箱章节。
- **回归基线**：浏览器三视口（横 838×358 / 竖 393×873 / 窄 360×800）× 深 / 浅主题；门禁 `npm test`、`npm run check`；UI / 排版改动补本人真机复核。
