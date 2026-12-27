# CURRENT_TASK（阶段：UI 收敛 U1–U2 · ui-tightening 残项）

- **状态**：**U1 已完成（只读核对 + 形态定案），U2 待 T-07 一句话**（2026-12-27 立项并完成 U1）。U1 结论：7 条里 T-01–T-06 全部已吻合（无需改动），T-07 唯一差异 `.tag-chip.active` 实心是 0.4.0 M4 口径而非遗漏，是否改浅底等你最终一句。
- **基线**：`0.4.1` / `versionCode 167`；`npm test` **335**、`npm run check` 通过（72 个 JS 文件）。
- **目标版本**：不设；本档只在 dev 累积，`package.json` 保持 `0.4.1`。发版直到你当轮明确「发布」并本人真机验收（TASK §6.1）再动。
- **上一档**：R7–R10 + R11 / R12.1–R12.3 九批已随 `0.4.1` 发布（2026-12-27，tag `v0.4.1` → `8e96b90`），阶段汇总档在 `docs/archive/0.4.X/CURRENT_TASK-0.4.1-dev-remediation-R7-R10-R11-R12.md`。
- **依据**：`docs/plan/ui-tightening-plan.md`（T-01–T-07 已拍板条目、H-1–H-5 不纳入结论；本地不入库）；建议态对比板 `lab/ui-tightening-board/index.html`。TASK §4 没有对应行，本文件即批次方案。
- **本档由来**：2026-12-27 整理 `docs/plan/` 时确认 ui-tightening 是唯一真待办（0.4.0 的 UI 专项 s1–s3 做的是 token 档位下沉与计划 / 云同步板块，不是这 7 条）。只读核查后发现 7 条里 5 条已在此后批次顺带落地（代码里有 `T-01` / `T-03` / `T-05` 标记），所以本档先核对判定、再改残项，不重做已完成的。
- **流程**：维护规则 11 / 12 / 15 / 22。本文件是根目录唯一任务书，执行期间不改名、不复制副本；每批完成把该批行 + 执行记录整理成 `docs/archive/0.4.X/CURRENT_TASK-0.4.1-dev-ui-tighten-U<n>.md`，全阶段收口后再重建空闲入口。
- **角色**（TASK §10.1）：本文件唯一负责当前阶段任务表、迭代目标、边界、代码落点、验收标准、执行记录。

## 本档范围

**做**：`docs/plan/ui-tightening-plan.md` 已拍板的 T-01–T-07 七条，逐条核对现状；判定为「未吻合」的按定案形态改到「技术落点」列出的文件；改完跑门禁与 UI 回归。

**不做**：H-1–H-5（清单已拍板不纳入：版本胶囊迁移、外观选择器「黑胶囊」误判、节拍器四档层级、调音器双刻度、乐谱卡盒中盒暂议）；不换配色色相；不动布局骨架与组件结构。

## 阶段任务表

| ID | 任务 | 优先级 | 目标（落点 / 改法） | 验收（可观察） | 状态 |
| --- | --- | --- | --- | --- | --- |
| `U1` | T-01–T-07 现状核对与形态定案 | P2 | 只读：对着 `lab/ui-tightening-board/index.html` 建议态逐条比对，输出「已吻合（带证据行号）/ 未吻合（差在哪）」；对 4 个清单里写「开工二选一」的形态（T-02 实心 vs 顶部标记、T-04 弱按钮常驻 vs 收进更多、T-05 单行 vs 两行、T-07 选中态主色浅底 vs 中性深底）对照现状给出建议并请你拍板 | 七条各有一行结论 + 证据（文件:行号 或 computed 值）；4 项形态各有一句建议与理由；本档「现状核对」表按核对结果更新；不改任何代码 | 已完成（`ee923f9`） |
| `U2` | 残项落地（按 U1 结论） | P2 | 只改 U1 判定为「未吻合」的项。U1 结论：T-01–T-06 已吻合不动，**仅剩 `.tag-chip.active`**（`sheet-reader-styles.js:156`）一处形态；待你确认「维持实心（M4 口径）」或「改主色浅底」后再动 | 若改：给出改前 / 改后 computed 值（底 / 字 / 边）；`npm run check` 0 违规（规则 2 豁免仍 4 条）、`npm test` 335、`npm run regress:ui -- --serve` 深浅两组 × 360×900 + 320×720 全绿；你肉眼复核书架筛选 chip 选中态 | 待你一句话 |

## 现状核对（U1 输入，2026-12-27 只读核查）

| 条目 | 现状证据 | 判定 |
| --- | --- | --- |
| T-01 零柱留空 | `practice-log.js:452-457`：只有 `it.value > 0` 才输出 `<rect>`，0 值分支只留 `<title>…没有记录</title>`，不画柱、不标 0（代码内注释 `T-01`） | **已吻合** |
| T-02 浅色当前柱暖橙 | `css/layout.css:265` `--chart-current: #9E3A14`（即清单候选值）；深色 `:136` `#F6EFE1` 未动；`.chart-wrap .bar.current` 用 `fill` 实心（`practice-log.js:156`） | **值已吻合、形态=实心**（清单原写「实心 / 顶部标记开工二选一」，现状已是实心，待你确认维持） |
| T-03 视图组实心 / 范围组中性 | `practice-log.js:200-207`：`#viewSeg` 无 `neutral`，`#segBtns` 带 `class="seg neutral"`；`:141-143` `.seg-btn.active` 主色实心、`.seg.neutral .seg-btn.active` 退 `--surface-active` + `--heading`（注释 `T-03`） | **已吻合** |
| T-04 删除按钮去粉底 | `practice-log.js:113-114`：`.btn-del` `background: transparent`、无边框、`--danger-text` 文字、`min-width: 44px` / `min-height: var(--ctl-h-sub)`，`:active` 仅 8% danger 底 | **方向已吻合、形态=弱文字常驻**（清单原写「弱按钮常驻 vs 收纳开工定」） |
| T-05 后缀进 meta、标题不拆词 | `js/services/score/score-display.js:24` 卡片标题剥扩展名（注释 `T-05`，后缀由 `formatDisplay` 在 meta 行承担）；`.score-name` `-webkit-line-clamp: 2` + `word-break: normal`（`sheet-reader-styles.js:204`） | **已吻合、形态=两行截断** |
| T-06 统计数字层级 | `practice-log.js:19` `.stat-val{font-weight:700;color:var(--txt-soft)}`，单位行 `:18` `color:var(--muted)`；浅色 `--txt-soft: #5C554A`（深灰）、深色 `#CBBFA8`。U1 逐字段核完：`.log-detail span` `--muted`；`settings.js:109` `.fold-value b` `--heading`；`.tag-badge` `--txt-soft`；清单里的 `.radar-leg b` **现已不存在**（记录页无雷达图）；唯一暖色文字是 `practice-log.js:26` `.form-peek b` `--accent-text`（新建 / 编辑表单的预览值），与列表 `.day-chip` 不同屏 | **已吻合，U2 不改**（「一屏一个暖色关键值」由 `.form-peek b` 单独承担） |
| T-07 次级标签统一中性 | `.tag-chip`：`--surface-raised` 底 + `--line-strong` 边 + `--muted` 字（`sheet-reader-styles.js:155`）；`.tag-badge` 中性胶囊（`:211-217`）；`.day-chip` 为「已选日期」用主色 12% 浅底 + 主色边（`practice-log.js:89-96`）；`.share-btn` 中性底 / 边 / `--txt-soft` 字（`practice-log.js:121-127`） | **次级标签已中性**；唯一差异 `.tag-chip.active` 为主色实心（`:156`）。**U1 追到源头**：`:154` 有 0.4.0 M4 口径注释「筛选 chip 与练习计划类型标签统一为方块（32 / 圆角 8 / 11px / 0 12），**选中一律实心**」且已真机验收 —— 属更晚、已验收的口径，非遗漏；改浅底等于回退 M4，故暂挂等你一句话 |

## 拍板记录（2026-12-27 立项，形态待你确认）

1. **立项**：ui-tightening 拆 `U1`（核对与定案）/ `U2`（残项落地）两批，按「一批只做一件可独立验收的事」执行；U1 不改代码。
2. **待拍板 · T-02 形态**：建议维持实心（现状 `fill` 实心，与视图组「实心=选中」语义一致；顶部标记会多一层形状语义，窄柱上不易辨认）。
3. **待拍板 · T-04 形态**：建议维持弱文字常驻（44px 热区已满足触控，收进「更多」会让单条记录多一次点击，`log-card` 行内也没有更多菜单容器）。
4. **待拍板 · T-05 形态**：建议维持两行截断（长谱名两行才放得下区分度最高的尾部）。
5. **T-07 选中态（待最终一句）**：立项时建议改**主色浅底**（`rgba(var(--primary-rgb), .12)` 底 + `--accent-text` 字，与 `.day-chip` 同一套「选中浅底」语言）。但 U1 读代码发现 `.tag-chip.active` 的实心来自 0.4.0 M4 口径「选中一律实心」（`sheet-reader-styles.js:154`，已真机验收），**改浅底等于回退 M4**。据此把建议修正为：**维持实心，并把清单 T-07 的「选中用主色浅底」按现状改写**。你若要浅底，回一句「还是浅底」。
6. **已定案（U1 收口）**：T-02 维持实心当前柱、T-04 维持弱文字常驻删除按钮、T-05 维持两行标题截断、T-06 维持现状（唯一暖色关键值 `.form-peek b`）。

## 本档口径

1. **U1 先做，只读**。核对结论写进本档「现状核对」表，形态拍板后再动 U2；U1 不动代码、不出包。
2. **只改未吻合项**。已吻合的条目一行不改，避免为「走完清单」而改动已验收的观感。
3. **形态优先从现状取值**：清单写「开工二选一」但现状已落地成其中一种的，默认维持现状，只有你明确改口径才换。
4. **一次一处视觉语言**：U2 内若同时动 `tag-chip.active` 与 T-06 的暖色关键值，先改 chips 再改统计，各自单独复跑 `regress:ui`，便于定位回归。
5. **规则 2 豁免不扩大**：`check.mjs` 的 `base-override` 豁免当前 4 条，本档不得新增豁免；需要豁免的写法一律改为正确取值。

## 技术落点

| 文件 | 现状 | 涉及 |
| --- | --- | --- |
| `js/components/practice-log.js` | 835 行 | T-01 柱图（452-457）、T-03 seg（141-143 / 200-207）、T-04 `.btn-del`（113-114）、T-06 `.stat-val`（18-19）、T-07 `.day-chip` / `.share-btn`（89-101 / 121-130） |
| `js/components/styles/sheet-reader-styles.js` | 样式串模块 | T-05 `.score-name`（204）、T-07 `.tag-chip` / `.tag-chip.active`（155-156）、`.tag-badge`（211-217） |
| `js/services/score/score-display.js` | 卡片标题工具 | T-05 剥扩展名（24 起） |
| `css/layout.css` | 470 行 | T-02 `--chart-current`（136 / 265）、T-06 `--txt-soft`（64 / 194） |
| `lab/ui-tightening-board/index.html` | 只读对比板 | U1 建议态比对基准 |

## 边界

- 只改上表四个文件；不新建 CSS 文件、不新增 token 档位（沿用 `--ctl-*` / `--r-*` / `--fs-*` / `--*rgb`）。
- 不改组件结构（不增删 DOM 节点、不改 Shadow DOM 边界与选择器命名）；`practice-log` 柱图 SVG 只允许在已有分支内调整，不新增图形元素。
- `sheet-reader.js` / `metronome.js` 等大文件不动（T-05 的标题处理在 `score-display.js` 与样式串，无需进主组件）。
- 观感类改动必须附「改前 / 改后 computed 值」，不接受「看起来更好」这类描述。

## 明确不动

- `gp-lite/**`
- `android/**`
- `scripts/release-finalize.mjs`、`scripts/release-publish.mjs`、`scripts/regress-ui-cdp.mjs`（发布与回归工具链另属专项）
- `docs/**`（只读；`docs/plan/ui-tightening-plan.md` 保持原样，结论写进本文件）
- `lab/**`（对比板只读）
- `index.html` 的 section 结构与页面跳转逻辑
- `js/components/plan*.js`、`js/components/cloud-sync.js`、`js/components/settings.js`（计划板块与云同步卡片已收口，不在本档）
- 配色 token 的色相族值（`--primary` / `--accent` / `--danger` 等 `*-rgb` 原值）
- 数据契约：DB schema、备份 JSON 格式、导出 CSV 字段
- `package.json` 的 `version` 与 `android/app/build.gradle` 的 `baseVersionName` / `baseVersionCode`（本档不发版）

## 回归与发布口径

- 每批顺序：`npm run check` → `npm test` → `npm run regress:ui -- --serve`。
- U1 只读，跑 `check` 即可；U2 触及浅色 token 观感与窄屏 chip，按**两组**跑满：360×900 与 320×720 × deep / light 全跑，不允许四抽一。
- 不 bump 正式版本号、不推 `main`、不打 tag、不出 APK；`package.json` 保持 `0.4.1`。
- 用户可见改动同批写 `CHANGELOG.md` 的 `[Unreleased]`（维护规则 13）。

## 执行记录

### U1 · T-01–T-07 现状核对与形态定案（2026-12-27）

- 关键断言：7 条逐条核完 —— **T-01 / T-02 / T-03 / T-04 / T-05 / T-06 已吻合**（证据见「现状核对」表，落点 `practice-log.js:452-457` / `layout.css:265` / `practice-log.js:142-143` / `practice-log.js:113-114` / `score-display.js:24` + `sheet-reader-styles.js:204` / `practice-log.js:18-19` + `settings.js:109`）；清单字段 `.radar-leg b` 现已不存在；**T-07 唯一差异 `.tag-chip.active` 实心**，源头是 `sheet-reader-styles.js:154` 的 0.4.0 M4 口径「选中一律实心」，非遗漏。
- 形态定案：T-02 维持实心、T-04 维持弱文字常驻、T-05 维持两行、T-06 维持现状；T-07 暂挂等你一句话（建议维持实心并把清单该句按现状改写）。
- 异常：`npm run check` 通过、0 违规（本批只读、未改代码；跑一次确认工作区干净）。
- 提交：`ee923f9`。

### U2 · 残项落地

（待你确认 T-07 形态后执行；若维持实心则 U2 无代码改动，只把清单该句按现状改写并在执行记录记「无改动」。）

## 风险与回退

- U2 都是样式 / 文案级改动，不碰数据与结构；单批回退 = `git checkout <文件>` 到 U2 前提交，无需数据迁移。
- 若你拍板把 `.tag-chip.active` 改成浅底后觉得「选中不明显」，回退只需还原 `sheet-reader-styles.js:156` 一行。
- 若 T-06 的「一个暖色关键值」需要动设置页 / 阅读器多处，单独评估，不在 U2 里顺手扩面。
