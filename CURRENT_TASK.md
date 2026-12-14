# CURRENT_TASK-0.3.6-dev-browser-regression-debt

- **状态**：**2026-12-14 v0.3.6 发布后按方案 B 以 0.3.6 为基线重建，仅规划、不开工**。来源为上一档 `0.3.5-dev-theme-accept-fixes` F6 全量浏览器回归定性：27 项矩阵 14 PASS / 13 FAIL，经 `git worktree` 检出 F1–F5 之前基线 `01a1ad7` 复跑 7 个失败脚本全部 rc=1 且现象逐字一致，证明 13 项 FAIL 全为前两档 dev 遗留的**测试脚本 / 规格债务**、非本档引入；用户 2026-12-14 拍板**方案 A**：不阻断 `0.3.6` 发布、另立本档清理。发布前曾以 0.3.5 基线把本档草稿提交为 `989c8e0`，因「先建档会让债务档提交进入 v0.3.6 tag」，用户改选**方案 B**：撤下 `989c8e0`（`reset --hard b77abf1` + `force-with-lease` 回退 dev，草稿备份于 `%TEMP%\guitarshell\release-0.3.6\CURRENT_TASK.debt-draft-0.3.5.md`），让 `v0.3.6` tag 保留 accept-fixes 完成档；`v0.3.6` 发布（tag `v0.3.6`=`e4205fd`，Release `480662018`，asset `875716758`）后再以 0.3.6 为基线重建为本档。**用户看过本档并明确指示开工前，不写代码、不跑修复**。
- **基线**：`0.3.6` / `versionCode 157`（2026-12-14 已发布，tag `v0.3.6`，Release `480662018`，asset `875716758`）。本档为 v0.3.6 发布后的首个 dev 档，按 VERSIONING.md「起始稳定版＝建档时最新已发布稳定版」记为 `0.3.6-dev-*`；根文件名始终保持 `CURRENT_TASK.md`，归档时再重命名为 `CURRENT_TASK-0.3.6-dev-browser-regression-debt.md`。
- **目标版本**：待定（默认末位 +1 为 `0.3.7`，**构建前锁定、不预占**）。本档以浏览器测试脚本与本地文档为主、**不改 App 运行时代码**，是否随下一个功能版合并发布或仅作 dev 累积，开工前再定。
- **版本范围**：仅 `tests/browser/` 回归脚本、`tests/browser/README.md` 与本地 `docs/Standard/UI_DESIGN_SPEC.md`（docs 不入库）；不碰 `js/`、`css/`、`android/`、`gp-lite/` 等运行时与构建产物，不影响 APK 功能与版本号。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-theme-accept-fixes.md](docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-theme-accept-fixes.md)（2026-12-14 归档，F1–F7 全部经用户本人真机通过、随 `0.3.6` 发布；F6 执行记录含本档债务的完整证据）。
- **依据**：上一档 F6 执行记录与 `%TEMP%\guitarshell\theme-accept-fixes\f6-regression\f6-regression.log` / `f6-summary.md`、`docs/Standard/VERSIONING.md`、`TASK.md` §6.1 与规则 15；v0.3.6 发布证据见 [CHANGELOG.md](CHANGELOG.md) `[0.3.6]` 段。

> 本档只清理「测试脚本 / 规格与实现不同步」的债务，**不借清理之名改产品行为**；凡发现脚本断言与现行规格冲突，先核对 `UI_DESIGN_SPEC.md` 与真机结论，再决定改脚本还是改规格，产品代码改动须另立任务并走真机验收。

## 本档目标

把 F6 回归中定性为「预存测试债务」的 7 个脚本（gs_016 / gs_025 / gs_026 / gs_028 / gs_029 / gs_030 / gs_031）与 2 项文档债（README 漏列、规格旧 hex 注释）清掉，使浏览器回归矩阵在不改变产品行为的前提下恢复全绿或形成明确豁免清单；清理后重跑 27 项矩阵核对，剩余失败须能逐条归因到真实产品缺陷（届时另立修复档），不得用放宽断言 / 删用例的方式「假绿」。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| D1 | gs_025 版本号断言动态化 | P2 | 不再硬编码 `v0.1.27`，随当前版本 | 断言改读 `package.json` / `version.js` 当前版本；脚本 rc=0、圆盘几何断言不变 | 已完成（`b76e3b6`） |
| D2 | gs_026 调音器布局 / 仪表断言对齐新规格 | P1 | 对齐「设置沉底左下 + 流式仪表」新布局，可选补 F7 居中断言 | 设置键左下 72×44、开始调音留 `.action-row` 居中；仪表按流式布局重写旧几何断言；可选加「0.0 Hz 小数点居中」断言 | 已完成（`6bb0fb0`） |
| D3 | gs_028 记录页模块间距期望改 12 | P2 | 对齐卡片化「模块间距统一 12」新规格 | 间距期望由旧值改为 12.0，脚本 rc=0 | 已完成（`90a5b9d`） |
| D4 | gs_029 阅读器工具栏规格 / 断言同步 | P1 | 顶栏 `#readerToolbar`（44/8/40）与 `#readerMore` 更多菜单口径一致，修选择器 null 崩溃 | 先核对 `UI_DESIGN_SPEC.md` L338 旧五段规格与实现谁滞后并同步；断言对齐顶栏 + 更多菜单；脚本不再 `parameter is not of type 'Element'` 崩溃 | 已完成（`62e6cc6`） |
| D5 | gs_030 外壳选择器修复 | P1 | 按重构后 DOM 修 null `getBoundingClientRect` 崩溃 | 脚本可跑完全部检查并出齐截图，无 null 崩溃；截图目检书架 / 头部 / 底栏正常 | 已完成（`307a042`） |
| D6 | gs_031 选择器修复 | P1 | 修内联 JS L100 `getComputedStyle` 作用于 null | 脚本可跑完；先核对其覆盖模块与选择器是否仍存在 | 已完成（`019db01`） |
| D7 | gs_016 PDF 拆分命中判定改 closest / contains | P2 | 消除按钮内 svg / span 子元素导致的误报 | 命中判定由严格 `id===` 改为 `closest('#btnSplit')` / `contains`；真机已确认拆分功能正常，脚本应转绿 | 已完成（`850acf4`） |
| D8 | 测试 / 规格文档债 | P3 | 补 README 漏列、刷新规格旧色值注释 | `tests/browser/README.md` 补列 gs_027 / gs_031；`UI_DESIGN_SPEC.md` 正文 B1 前旧 hex 注释统一刷新（色值以 `css/layout.css` 为准） | 已完成（README `f76a086`；最终矩阵 27/27、flaky 加固 `10bab6b`；spec 本地不入库，见执行记录） |

> 规则：一行一个可独立验收的任务；「验收」列只写一两句可观察现象或关键断言，完整失败现象、基线复跑证据、选择器 / 行号、规格核对结论放表后「执行记录」；「状态」列只写简短结论 + 提交 hash，不塞长文。

## 已定口径

1. **（来源与方案 A/B，2026-12-14 用户拍板）** 13 项 FAIL 经基线 `01a1ad7` worktree 复跑证实为预存债务，不阻断 `0.3.6` 发布；本档独立清理，不把测试修复塞进 `0.3.6` 发布提交（已兑现：`v0.3.6` tag=`e4205fd` 不含本档任何改动）。发布前草稿 `989c8e0` 按方案 B 撤下、发布后以 0.3.6 基线重建。
2. **（不改产品行为）** 本档只动测试脚本与本地文档；若清理中发现脚本断言对应的是**真实产品缺陷**（而非规格 / 选择器滞后），停止改脚本，另立产品修复档并走真机验收，不就地放宽断言。
3. **（真机结论优先于旧断言）** gs_026② 仪表垂直位置、gs_029 工具栏 / 更多菜单、gs_016 PDF 拆分三处已经用户本人真机确认正常（见执行记录），相关旧断言按真机结论与现行规格重写，不回退产品实现去迎合旧脚本。
4. **（回归口径）** 清理后重跑 F6 同一套 27 项矩阵（独立 CDP 端口 + 临时 profile），目标全绿；若个别脚本因环境 / 历史原因确需豁免，在本档执行记录逐条写明理由并经用户确认，不静默 skip。
5. **（流程与分支，2026-12-14 用户确认）** 每完成一个任务立即提交并推 `dev`，不攒批量；本档无 App 功能改动、**不产出新版本号**，原则上不单独出 dev APK / 不占稳定版本号；**D1–D8 全部完成并经用户验收后，将 `dev` 合入 `main`**（作为测试脚本 / 规格文档债务清理的收尾合并，不随版本发布、不打 tag），合并动作在阶段完成并验收后执行。

## 执行记录（债务清单与真机定性）

> 本档尚未开工；以下为建档 / 重建时从上一档 F6 记录与回归日志整理的背景，供开工时直接定位。完整原始证据见 `docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-theme-accept-fixes.md`「任务 F6」与 `%TEMP%\guitarshell\theme-accept-fixes\f6-regression\`。

### 建档背景：13 项 FAIL 的基线铁证

- F6 矩阵 `run_f6.py` 串行 27 项（16 默认组 + 7 个 light360 + 4 个 320 边界，独立 `GS_CDP_PORT` 9501+ 与临时 profile）：**14 PASS / 13 FAIL**，13 个 FAIL 行对应 7 个脚本（部分在 light / 320 组合重复）。
- 用 `git worktree add` 检出 F1–F5 之前的建档基线 `01a1ad7`（独立 8124 静态服务、独立端口、同批脚本）复跑 7 个失败脚本，**全部 rc=1 且失败现象与 HEAD 逐字一致**；本档 diff（`01a1ad7..HEAD`，9 文件）仅涉及 `metronome.js / settings.js / sheet-reader.js / layout.css`（仅 3 个 `--brand-*` 变量）/ `gp-lite/player.html`（F2 重建）/ `gs_024.py / gs_027.py / README / CURRENT_TASK`，未碰失败模块。结论：**F1–F5 零新增回归，13 项 FAIL 全为预存测试债务**。

### 七脚本债务明细（开工定位）

1. **gs_025（节拍器圆盘）→ D1**：唯一失败是硬编码版本号断言 `version=="v0.1.27"` vs 当时实际 `v0.3.5`；圆盘 anchors / samples 单调、center ±、播放钮位置、overflow 全正常。改动态读取当前版本即可。
2. **gs_026（调音器）→ D2**：①「设置按钮位于开始调音左侧」为旧同行布局，新规格 `UI_DESIGN_SPEC.md` L434/L439 明确设置沉底左下 `.bottom-area`（实测 `{left:16,top:752,72×44}`）、开始调音留 `.action-row` 居中（`{left:110,top:579,140×46}`），产品符合新规格、断言过时；②「仪表盘回到视觉中心 仪表中心 404 / 屏幕中心 450」为旧几何居中断言，新流式布局（标题→音名→仪表→频差条→弦位→动作行＋沉底设置）仪表自然偏上。**真机结论（2026-12-14 用户本人）**：仪表垂直位置「布局自然」，疑点关闭；仅初始「0.0 Hz」读数视觉不正，已由 accept-fixes 档 **F7（`cb827a3`）** 修复（左侧等宽隐形占位平衡 Hz，小数点对齐中轴，真机通过）。D2 重写布局 / 仪表断言时可顺带补 F7 居中几何断言。
3. **gs_028（记录页）→ D3**：「趋势与记录练习相邻」期望旧间距，实测 **12.0** 正是记录页卡片化「模块间距统一 12」新规格（ui-unify 档任务 4，提交 `74b215c`）；改期望为 12。
4. **gs_029（阅读器工具栏）→ D4**：期望旧尺寸总高 46–48 / padding 12 / 按钮 46，实际紧凑化 **44 / 8px / 40**（等分、不溢出、与阅读区同底无缝、文字同色均 PASS）；`UI_DESIGN_SPEC.md` L338 仍写工具栏按钮 46 / 标签 12，**规格与实现不一致，需先核对谁滞后**；脚本后半段另有 `parameter 1 is not of type 'Element'`（选择器 null）崩溃。**真机结论（2026-12-14 用户本人）**：「阅读器工具栏」＝打开谱子后屏幕最顶 `#readerToolbar`（左返回 / 中谱名 / 右 `···`，高 44）；旧版五段带字按钮（打卡 / 书签 / 拆分 / 存进度 / GP-lite）已重构收进 `#readerMore` 更多菜单（txt 谱显示「打卡 / 存进度」，PDF 才额外显示「书签 / 拆分」，按谱型显隐），gs_029 仍按旧五段断言故报尺寸不符，属**测试 + 规格滞后、非 bug**；用户用 `···` 成功拆分 PDF，验证菜单正常；右下浮动 `+/−/锁` 用户明确「不遮挡」。
5. **gs_030（外壳）→ D5**：内联 JS 早期对 null 元素 `getBoundingClientRect` 崩溃（仅出 drawer / header 两张截图）；截图目检书架 / 头部 / 底部 4 Tab 视觉正常，属外壳重构后选择器失效。
6. **gs_031 → D6**：内联 JS L100 `getComputedStyle` 作用于 null 元素崩溃，**选择器失效**（脚本较新，需先核对其覆盖模块与目标选择器是否仍存在）。
7. **gs_016（PDF 拆分）→ D7**：`#btnSplit` visible 且 inViewport，但中心点 `elementFromPoint` 命中非按钮本身（`hit=False`），其余 modal / 分页 / 预览 / 确认钮全正常；疑似「更多」菜单未展开时测量隐藏菜单项、或严格 `id===` 未考虑按钮内 svg / span 子元素（应改 `closest('#btnSplit')` / `contains`）。**真机结论（2026-12-14 用户本人）**：「pdf 拆分入口可以点开，也可以拆分」，**功能正常**，脚本为误报。

### 文档债 → D8

- `tests/browser/README.md` 运行清单漏列 `gs_027`（F4 色板）与 `gs_031`（外壳），需补。
- `UI_DESIGN_SPEC.md` 正文若干 hex 注释仍是 B1 重构前旧 token 举例值（如 §3.1 头部 `#181512/#F8F2E8`、§5.2 节拍器 `#1E1B18/#121110/#F3EDE3` 等），属配色档遗留文档债；色值以 `css/layout.css` 为准，本档统一刷新注释（不改规格结论）。

### 开工基线重跑（2026-12-14，HEAD `5e315cc`）

- 用 F6 runner 副本（`%TEMP%\guitarshell\browser-debt\run_f6_baseline.py`，OUT 改到 `browser-debt\baseline\`，不覆盖原始 F6 证据）重跑 27 项：**13 PASS / 14 FAIL**；7 个债务脚本在 default/light360/320 组合上的失败分布与 F6 一致，default 段已逐脚本提取到 `browser-debt\dN-*-before.log`。
- 新增一项 `default/gs_027` FAIL（F6 时 PASS）：崩溃在脚本截图阶段 L310 单行 ev（`guitar-settings.shadowRoot` 瞬时为 null，24.9s；异常退出致 stdout 块缓冲丢失）；单独复跑 gs_027 50/50 PASS、`w320deep/gs_027` 亦 PASS，定性为串行高负载 flaky，**不在 D1–D8 范围**，最终全量重点观察，若稳定复现再单独排查。
- 基线后残留 Edge / http.server 进程已确认清空。

### D1 执行记录（2026-12-14，gs_025 版本断言动态化）

- 现象：gs_025 仅版本断言失败（硬编码 `v0.1.27` vs 页面实测 `v0.3.6`），圆盘 anchors / 单调采样 / 中心 ± 步进 / 标签像素 / 溢出等几何断言全过（`d1-gs_025-before.log`）。
- 改法：`gs_025.py` 顶部读 `package.json` 的 `version`（`split("-")[0]`）得 `EXPECT_VERSION`，断言改 `== f"v{EXPECT_VERSION}"`，与 gs_026 L36 同范式；未动任何几何断言。
- 验证：360×900/deep 复跑 rc=0、7 条 PASS 全过（`d1-gs_025-after.log`）；fix 提交 `b76e3b6`。

### D2 执行记录（2026-12-14，gs_026 调音器布局 / 仪表 / F7）

- 规格核对：`UI_DESIGN_SPEC.md` §5.3 L434/L439 已是新规格（设置键任务5 起移出动作行、单独沉左下 `.bottom-area/.bottom-row`，x16、底距 28+安全区；开始 140×46 留 `.action-row` 弦位行下方居中；顺序 标题→音名/读数→主仪表→频差条→弦位→动作行），旧「设置与开始同行」「仪表回屏中心」断言均无规格依据，属断言滞后、非产品缺陷；规格本身不改（D8 仅处理色值注释）。
- 改法：JS 补 `actions` 左对齐 / 沉底间隙（按 `container` padding + `.bottom-area` margin 实算期望）/ 开始底→设置顶间隙 / 中心距，新增 `flow`（读数→仪表→频差条顺序 + 视口边界）与 `freqDot`（Range 取 `0.0` 中小数点字符中心 x）；Python 侧 L471 拆为「沉左下且垂直分离（间隙≥40）」「贴近容器底部（实测=期望，容差 2）」两条，L474 改为流式顺序 + 视口内，新增 F7 小数点中轴断言，删除过时 `actionsSameRow` 派生；其余 50+ 条（含全部功能 / 数据层）不动。
- 验证：360×900/deep 复跑 rc=0、**57 项全 PASS / FAIL=0**（`d2-gs_026-after.log`）；关键实测：小数点 `dotCenterX=180=screenCenterX` offset 0、设置左对齐差 0、开始底→设置顶间隙 127 / 中心距 172、沉底实测 44=期望 44（padding-bottom 16 + margin-bottom 28）、仪表 363–445 夹在 display 底 351 与 cents 顶 457 之间；fix 提交 `6bb0fb0`。

### D3 执行记录（2026-12-14，gs_028 卡片间距 12）

- 现象：仅 L202「趋势与记录练习相邻」失败（旧期望 `<2`，实测 12.0）；L203「记录练习与列表相邻」折叠态实测 0.0 仍 PASS，不动。
- 规格核对：§5.4 L446 卡片化后趋势卡 / 记录练习卡为独立卡片、模块间距统一 12（提交 `74b215c`），旧 `<2` 断言过时，非产品缺陷。
- 改法：L202 期望改 `|gap-12|<=2`（即 10–14，抗亚像素），check 名改「趋势与记录练习卡片间距 12」；其余 67 项不动。
- 验证：360/deep 复跑 rc=0、**68 项全 PASS**（`d3-gs_028-after2.log`）；首次单独运行冷启动偶发「练习记录组件未就绪」（TEST 切 tab 后固定等 600ms、未轮询 shadowRoot），换新端口重跑即过，定性时序 flaky，最终全量重点观察；fix 提交 `90a5b9d`。

### D4 执行记录（2026-12-14，gs_029 阅读器工具栏）

- 现象：基线 4 项 FAIL（工具栏高 44≠46–48、左右 padding 8≠12、按钮数/热区）并在 L163 对纯图标钮取 `.tl` 崩溃 `parameter 1 is not of type 'Element'`，L168–175 未跑。
- 规格核对：`UI_DESIGN_SPEC.md` L338/L283/L411/L480 等仍是旧「五段等分 46 / 标签 11」；实现（`sheet-reader.js` L545-576、L49-91、L2584-2609）与真机口径③均为新结构——顶栏 `#readerToolbar` 三段（返回 / 谱名 / 更多，44 高、左右 8、图标钮 40 视觉 / `::after` 补 44 热区、纯图标无标签），五段动作收进 `#readerMore` 下拉菜单（TXT 显打卡/存进度；非文本加书签、PDF 再加拆分、GP-lite 谱加播放）。**规格滞后、非产品缺陷**；本地 spec 已同步 L191/L283/L304/L338/L411/L480/L481（`docs/` 被 `.gitignore` 忽略，不入库）。
- 改法：重写测量/断言为顶栏几何 + 三段位置 + 热区图标、菜单收起→展开（aria-expanded）→贴合/右对齐→TXT 显隐（恰 2 项）→菜单行样式（42/9/row/图标18/标签13）→再点收起闭环；所有选择器 null 兜底；浮动组按实际由 4 个改 3 个（+/−/禅定锁，进入即全屏、无独立全屏钮）；保留翻页/缩放/迷你节拍器/进度条/Toast/溢出/无异常断言。PDF 专属的书签/拆分显隐由 gs_016 拆分用例覆盖，本脚本保持 TXT 主场景，不重复注入 PDF。
- 验证：360/deep 复跑 rc=0、**28 项全 PASS**（`d4-gs_029-after.log`），截图 `gs_029_360_deep_reader.png` 目检顶栏三段与浮动组正常；fix 提交 `62e6cc6`。

### D5 执行记录（2026-12-14，gs_030 外壳）

- 现象：基线在 L121 选 `.brand-icon` 后对 null 调 `getBoundingClientRect` 崩溃（`parameter 1 is not of type 'Element'`），后续头部 / Tab / 抽屉断言全丢，仅出 drawer/header 两张截图；截图目检书架 / 头部 / 底栏视觉正常，属外壳重构后选择器与几何断言滞后。
- 规格核对（`index.html` L39-87、`css/layout.css` L206-311、`js/components/settings.js` L48-156/L240-339、`js/main.js` L131-142）：①品牌图标 W6 改内联 SVG，实际类名 `.brand-mark`（26×26），旧 `.brand-icon` 仅剩遗留 CSS、DOM 无元素；②Tab 已从头部移到底部 `.app-tabbar`，头部只剩单行 `.brand`（实测高 45＝padding 9×2＋最高子项设置钮 27），旧「头部两行 91.2」过时；③底栏 Tab 实际 `font-size:11.5px`、普通 weight 600、active 经后定义 `.tab-btn.active` 覆盖为 800（旧断言 14px / active700 过时），按钮内容高约 37.8（旧 37±2 仍成立），文案包在 `.tab-label` span（直接取 button.textContent 会混入换行缩进空白）；④版本胶囊 23.6 高 / 11px、设置钮视觉 27 / `::after inset -9` 热区约 45、抽屉宽 80vw≤360（360 视口实测 288）/ 左上圆角 0、h2 20、close 32 / `::after -6`、`.fold-head/.act::after inset -2px 0`、`.cloud-field input` 高 44、`.body` padding 12 均与旧断言一致，仅补 null 兜底。
- 改法：`.brand-icon`→`.brand-mark`；cs/rect/hit 全量 null 兜底（hit 判空、contains 可选链）；头部断言改为「单行约 45±3 且头部内无 .tab-btn」＋「底栏 Tab 在头部下方」两条；Tab 断言对齐 11.5px / 高 38±2 / active800·普通600，文案改取 `.tab-label`；抽屉 shadowRoot 缺失时记 FAIL 并 return（不再被外层 catch 吞成一条「脚本完成」）；`::after` inset 改分别断言 top/bottom（规避 shorthand 序列化差异）；Python 截图关闭抽屉加可选链。
- 验证：360/deep 复跑 rc=0、**17 项全 PASS**（`d5-gs_030-after.log`），实测 headerH=45.0、Tab 37.8/11.5px/800·600、抽屉 288.0/圆角 0、close 32、input 44；截图 `gs_030_360_deep_drawer.png`（抽屉四折叠卡＋关于卡）与 `gs_030_360_deep_header.png`（单行头部＋五示例谱两列书架＋底部四 Tab）目检正常；fix 提交 `307a042`。

### D6 执行记录（2026-12-14，gs_031 内置样谱）

- 现象：基线在注入行 100（Python L202）`getComputedStyle(gtmCard.querySelector('.card-source-btn'))` 对 null 崩溃（`parameter 1 is not of type 'Element'`）；TEST 无 try/catch，`cdp.ev` 整体抛错、out 不返回，L213-261 数据层五段（删除不补 / 清空重现 / 中断补缺 / 老用户不塞 / 备份恢复）与 Python 全部 assert 均未执行。
- 覆盖模块核对（`builtin-samples.js`、`backup.js`、`db.js`、`sheet-reader.js`、`score-format.js`）：①种子 key `gs-builtin-samples-seeded`、5 样谱顺序 / 标签 / 格式 / 页数与 Python 断言一致，`seedBuiltinSamples()` 返回 `{added, skipped}`（done→0/`done`、非空老用户→0/`not-empty`、否则播种）；②`clearAllData()` 只清三个 IndexedDB store、不动 localStorage 标记；③`buildBackupPayload().scores` 为数组、`restoreBackup()` 内部先 clearAllData 再 bulkImport 并返回 `{scores: 数量}`，与断言吻合；④`.card-source-btn` 在整个 `js/` 已 0 匹配——git 历史确认该按钮由 `add470b`（内置样谱）引入，后在 GP-lite V3-05 书架正式入口 `f623215` 引入 `openGpLiteFromScore`、并由 `908bf59`「移除卡片格式标签」有意移除：现行卡片 onclick（L1393-1407）对 playable 谱（`PLAYABLE_EXTENSIONS` 含 gtm/cho/chordpro/pro/gp/gpx）直接 `openGpLiteFromScore`，.gtm 走 `openGpLiteDraft`（L2534-2543）写 localStorage 后**整页跳转 `gp-lite/player.html?draft=1`**，不再经 `openScore`（故 L2585 的 `#btnGpLite` 显隐不会执行）。**属有意入口重构、测试滞后，非产品缺陷**（`gp-lite/player.html` 存在）。
- 改法：GTM 段不实际点击（整页导航会销毁本页上下文、阻断后续数据层），改为不导航的静态验证——卡片 meta=GT、`isGpLiteScore('…gtm')===true`、旧 `.card-source-btn` 确已移除；PNG/PDF 段保留并对 `#readerToolbar` 等加 null 兜底；DOM 交互段与数据层段分别 try/catch 隔离、异常入 `out.errors` 不阻断后续；Python 29 条 assert 改收集式 check（字段 `.get` 兜底、一次跑完打印全部、有 FAIL 才 `sys.exit(1)`；runner 只按 rc 判定），判定语义不变。
- 验证：360/deep 复跑 rc=0、**31/31 项全 PASS**（`d6-gs_031-after.log`，`errors=[]`）：种子 / 顺序 / 标签 / 格式 / 页数 / hash、5 卡片与封面、PNG（image/1 页、全屏单页、宿主高 800=视口、图宽 1080）、PDF（pdf/2 页、全屏非单页、顶栏 flex/44）、GTM 静态三项，以及数据层五段（noReseed 0/0、reseed 5/5、retry 1/5、existingUser 0/1 且仅用户谱、backup 5→5 名称一致且 afterRestore 0/`done`）全过；fix 提交 `019db01`。
- **覆盖缺口登记（需用户确认是否另开任务）**：旧脚本曾端到端覆盖「GTM 卡片 → 源码钮 → 阅读器内 GP-lite 按钮」，该路径已随重构移除；现行「点 GTM 卡片 → 整页跳转 `gp-lite/player.html?draft=1` 并加载草稿」的端到端跳转目前**无浏览器脚本覆盖**（gs_022/023/024 均非 GP-lite 专项，GP-lite 引擎另有 65 个单测）。本档不擅自扩范围新增跨页冒烟，是否补一个独立的 gp-lite 跳转 / 草稿加载回归，待用户定夺。

### D7 执行记录（2026-12-14，gs_016 PDF 拆分）

- 现象：基线仅 L263 `toolbar.hit is True` 失败（`{visible:true, hit:false, inViewport:true}`），其余 open/preview/picker 数据全对；L263 失败即中断，out2 整段（拆分建卡 / pdf-lib 页数 / 重开 / 书签 / 进度 / 二次拆分 / 图片隐藏 / 坏 PDF）基线从未执行。
- 根因核对（`sheet-reader.js` L555-575、L78-91、L981-998、L2584）：`#btnSplit` 在默认 `hidden` 的 `#readerMore` 下拉菜单内，CSS `.reader-more[hidden]{display:none}`（L85）——菜单收起时按钮不参与命中测试、rect 全 0；旧脚本在菜单未展开时用 `elementFromPoint(按钮中心)` 且严格 `btnHit.id==='btnSplit'`，既测不到隐藏菜单项，也未兼容按钮内 `<span class="ti"><svg>` / `<span class="tl">` 子元素；而 L206 `btnSplit.click()` 是 JS 直接派发、绕过可见性，故 modal 照常打开（造成「hit 假失败、功能正常」）。**真机口径③用户本人已确认拆分可点开、可拆分，属测试误报，非产品缺陷。**
- 改法：①命中判定按真实用户路径——先点 `#btnMore` 展开菜单（等 `!readerMore.hidden` + 180ms 布局），再对 `#btnSplit` 中心 `elementFromPoint`，用 `btnSplit.contains(btnHit)` 兼容 svg/span 子元素；记录 `menuHiddenBefore/menuOpen/rect/hitTag` 诊断；`visible` 拆为「按钮自身 display 非 none」「菜单已展开」「rect 非零且在视口内」三条（修正旧 `getComputedStyle` 对祖先 hidden 仍返回自身 display 的误判）。②修两个启动竞态（复跑中暴露，均为测试脚本健壮性、非产品缺陷）：a. 脚本裸 `indexedDB.open('GuitarShellDB')` 省略 version，全新临时 profile 抢建无 `scores` store 的 version-1 空库，`transaction('scores')` 抛 NotFoundError（首跑 9539）；改用 App `dbService`（`openDB` 固定 version 4 并在 upgrade 建表），并先等 `gs-builtin-samples-seeded==='done'`（App `boot()` 内 `await seedBuiltinSamples()`，main.js L99）再 `clearAllData()+addScore`，避免清空后启动播种又插回样谱。b. Python 端原只等 `shadowRoot`，冷启动慢 / 执行上下文重建时抢在 `initLogic` 同步挂 `this.loadShelf`（L1421）前执行，报 `r.loadShelf is not a function`（9540）；改为轮询等 `typeof el.loadShelf==='function'`（120×250ms=30s，超时明确报错，evaluate 异常容错）。③out1+out2 共 58 条 assert 改收集式 check（`.get` 兜底、一次跑完、有 FAIL 才 `sys.exit(1)`，runner 按 rc 判定），判定语义不变。
- 验证：320 窄屏（脚本设计宽度，验证弹窗不溢出）复跑 rc=0、**58/58 项全 PASS**（`d7-gs_016-after3.log`，PYEXIT=0）；toolbar 实测 `menuHiddenBefore=true → menuOpen=true`、rect `{left:99,top:189,206×42}`、`hitTag="button#btnSplit.tool-btn"`、hit/inViewport 均 true；out2 首次完整执行全过——建卡 2 条、原谱 3 页 / 拆分卡 2 页、标签沿用 `["练习","待练"]`、`splitHashLength=71`（`hashBlob` 返回 `sha256:`+64hex，file-hash.js L49）、toast「已建卡…2 页」、重开 2 页、书签 1、进度第 2 页、二次拆分 `P2-3 · P1` 1 页、图片谱 `splitDisplay=none`、坏 PDF 报错、最终 4 条。截图 `gs_016_320_split.png`（拆分弹窗：起止 2/2、P2 双预览、范围提示、新卡名、标签、取消/建卡）与 `gs_016_320_picker.png`（选择起始页：当前 P2、1/2/3 选中 2、返回）目检无溢出无重叠；fix 提交 `850acf4`。

### D8 执行记录（2026-12-14，README 补列 + UI_DESIGN_SPEC 刷新）

- **README（入库，`f76a086` 已 push）**：运行清单补 `gs_027` / `gs_031`；端口表补 gs_027=9371、gs_031=9411，gs_030 默认端口由误写 9399 更正为实际 9410；宽度表补 gs_027/gs_031（均默认 360），明确默认 320 仅 gs_016/018/019/020；gs_029 小节同步为顶栏三段 + `#readerMore` 菜单（28 项）、gs_030 小节同步为单行头部 45 / Tab 11.5·38·600/800 / 抽屉 80vw（17 项）；GS_THEME 表核对无误（仅 gs_020/024/025/026/028/029/030 支持）未改。
- **spec 范围（用户 2026-12-14「按推荐执行」确认，较 L61「仅刷 hex」扩展）**：遵循 spec L10「token 色值以 `layout.css` 为准、本文不复制 hex」，当前规格章节写死 hex 改为只留 token 名；外壳 / Tab 结论同步到 v0.3.6 B1 已真机验收实现；历史归档章节（§10.2 / §11 / §12 / §13）保留当时 hex 与结论原貌，仅加 B1 后口径指引。改前备份 `%TEMP%\guitarshell\browser-debt\UI_DESIGN_SPEC.before-d8.md`（`docs/` 被 `.gitignore` 忽略，spec 不入库、无 git 兜底）。
- **spec 改动清单（旧 → 新 / 依据）**：
  1. 顶部状态行新增 B1 指引（当前口径指向 §3.1/§3.1.1/§3.2，§13 为历史）。
  2. §0 D1 摘要：Tab「14/500 + 16×2 短横 + F3 居中」→「图标 21×21 + 文字 11.5/600（选中 800）+ 22×3 圆角 2 短杠绝对定位」；外壳 `--surface-deep` → 统一平 `--bg0`；底栏「F2 去顶线」→「B1 任务3 恢复 1px `--line`（用户拍板）」；头部无下边框维持。
  3. §3.1：头部底色 `--surface-deep`（旧 hex `#181512/#F8F2E8`）→ 平 `--bg0`（不复制 hex；依据 layout.css L213、MainActivity L143-146、sheet-reader.js L96）；下边框段删除「靠 surface-deep 与宿主色差分层 / 与底栏去顶线同一口径 / 调音器 `--bg2→--bg0` 渐变」等过时描述——核实 `var(--bg2)` 全项目仅用于 splash 启动屏与分享钮按压态、调音器宿主无此渐变，改为「同色后靠卡片描边 / 留白 + 底栏顶线分层」。
  4. §3.1.1：容器 padding `6px 12px calc(6px+safe)` → `8px 12px calc(13px+safe)`（layout.css L263）；「无上边框」→「顶部 1px `--line`」（L266）；底色 `--surface-deep` → `--bg0`（L265）；Tab 整段重写为图标化几何（L269-304：21×21 图标、11.5/600、active 800、`::before` 22×3 / bottom:-11px），删 F3 `order:1` 占位槽与 flex 居中旧述；320 宽删过时「实测各 70px」。
  5. §3.2 `.filter-bar` 底色 `--surface-deep` → 平 `--bg0`（sheet-reader.js L96，B1 任务3），分层改卡片描边 / 留白。
  6. §3.3 主题色板删写死 hex（`#171108/#C98F4E`、`#F4F1EA/#5E4032`），改述为 `--bg0` / `--primary` token。
  7. §5.2 节拍器删一串旧 hex（`#1E1B18/#FCF8F1/#121110/#F3EDE3/#171411/#F7F0E4/#181512/#F8F2E8`）改 token；删「顶栏 `--surface-deep` 与页面保留一档色差」过时结论。
  8. §6 例外表：`--score-paper` 删 `#171411/#FFFFFF` 改 token（注明 build-player.mjs 注入）；GP-lite `#topbar` 由「与全局头部一致」改为「仍 `--surface-deep`、未随 B1 统一 `--bg0` 的独立页例外」（player.html L245 底色、L229 注释仍写「与原生状态栏 surface-deep 一体」已过时）；`#C8562A` 砖红保留（GP-lite 组件例外色、非 layout.css token 副本、代码未漂移）。
  9. §7.1 / §10 / §13 各加一句历史归档指引，原值（§10.2 旧 muted `#91867B/#74695D` 与旧对比度、§13 E/F 批验收表 hex / 口径）保留不回溯。
- **对比度重算（WCAG，新 token，Python）**：深 `--muted #B39A72` 对 `--bg0` 6.95、`--surface-deep` 6.47、`--surface-raised` 5.84、`--bg1` 6.49；浅 `--muted #6C655B` 对 `--bg0` 5.10、`--surface-deep` 5.42、`--surface-raised` / `--bg1` 5.51，均 ≥4.5:1（AA 正文）。
- **新发现、待用户拍板（本档不改运行时代码、不擅自放宽规格）**：
  1. **选中 Tab 800 字重 vs §2.2 禁令**：layout.css L294 `.tab-btn.active{font-weight:800}` 为 B1 任务4 已真机验收实现，但 §2.2 L152「禁止新增 800」、§7.1「800 已清零」仍在；已在 §0 D1 与 §3.1.1 标注「按 §0 取准顺序暂以真机效果为准」。待拍板：a) 接受并在 §2.2 给底部 Tab 选中态开明确例外；b) 后续改回 700（改 CSS + 真机复验，另立小档）。
  2. **浏览器 meta theme-color 遗留**：`js/services/app/theme.js` L12-15 与 `index.html` L9/L24 仍是更老 `#121110/#F3EDE3`，未随 B1 任务5 同步为 `#171108/#F4F1EA`；真机状态栏由原生 `MainActivity` / `ThemeBarsPlugin` 控制（已是新 bg0）不受影响，主要影响浏览器 / PWA 地址栏与 WebView 兜底。建议另立小修复档（改 2 处 meta + 浏览器目检）。
  3. **GP-lite 播放页顶栏未随 B1 统一**：见上第 8 条，是否对齐 `--bg0` 留待 GP-lite 外壳专项。
- **验证**：spec 为本地文档不入库、无自动化测试；Grep 复核当前规格章节已无残留旧 hex / 旧口径（仅历史归档 §10.2/§13 与保留例外 `#C8562A`）；对比度 Python 重算如上。README 已随 `f76a086` 提交推送。
- **D8 结论**：文档债本体完成；D1–D8 任务全部完成，最终 27 项矩阵与 `npm run check` 亦已收口（见下「最终全量回归与 flaky 加固」），待用户本人验收后再把 dev 合 main（不打 tag、不发版）。

### 最终全量回归与 flaky 加固（2026-12-14，27/27 全绿，加固 `10bab6b`）

- **三轮 27 项矩阵**（runner 副本 `%TEMP%\guitarshell\browser-debt\run_f6_final.py`，OUT `final-d8/`；首轮/二轮日志备份为 `f6-regression.25of27-before-hardening.log`、`f6-regression.26of27-gs029-flaky.log`）：首轮 25/27，`default/gs_016` 等 loadShelf 30s 超时（33.1s，旧循环吞异常无现场）、`w320deep/gs_027` 链式访问 shadowRoot 为 null 崩溃（25.0s），干净复跑分别 58/58、50/50 PASS 且 `git diff 850acf4 HEAD -- js index.html css` 为空，定性串行/冷启动 flaky、非产品回归；加固 gs_016/gs_027 后二轮 26/27，新暴露 `light360/gs_029` 同类 flaky（23.4s，TEST「乐谱组件未就绪」+ 截图前 shadowRoot null 崩溃；该脚本首轮同配置 PASS 5.3s、单独复跑 PASS）；再加固 gs_029 后三轮 **27/27 PASS（rc=0，4m35s）**，三个点分别 8.0s、8.5/8.5s、5.4/5.3s（对比首轮 33.1/25.0/23.4s）。
- **加固 `10bab6b`（仅 `tests/browser/gs_016.py`、`gs_027.py`、`gs_029.py` 的等待/容错层；不改任何断言、不 skip、不放宽阈值，60s 仅为元素就绪余量）**：三脚本统一补 `Page.enable`（对齐 gs_016，避免缺 Page domain 时 evaluate 落在导航重建前的旧上下文）；就绪等待改详细探针（readyState/href/元素/shadowRoot/CE，gs_016 另含 loadShelf 类型）并记录最后异常、超时把现场带进 RuntimeError fail-fast；TEST 内一次性 shadowRoot 快照改 12s 轮询（gs_027/gs_029）；gs_027 首个外观按钮点击改 JS 内 50×100ms 轮询、gs_029 截图前 toast 链式访问加空值短路。
- **单独验证**：gs_016 默认 320 58/58；gs_027 w320 连续两次（端口 9628/9629）均 50/50；gs_029 light360 加固前后各一次 PASS。
- **门禁与环境**：`npm run check` rc=0（v0.3.6，46 个 JS，SW 缓存一致，工作区检查通过）；清理 TEMP 下历史泄漏的 117 个 `gs-browser-*` profile（5494.5MB，各脚本 finally 只 terminate 进程不删 profile）及三轮新增 27 个（1028.8MB），当前无 headless Edge / 8123 / 95xx 残留。
- **结论**：D1–D8 任务与最终矩阵全部收口；待用户本人验收后将 dev 合入 main（不打 tag、不发版）。

### 开工前检查清单（用户确认开工后再做）

- [x] 确认本档目标版本与是否随版发布（口径 5：不产版本号，D1–D8 验收后 dev 合 main）。
- [x] 重新跑一次 F6 同套矩阵取最新失败清单（2026-12-14 已重跑，见上「开工基线重跑」；7 债务脚本与 F6 一致，另 gs_027 一次 flaky）。
- [x] 每个 D 任务先在 `%TEMP%\guitarshell\browser-debt\` 留复现脚本 / 日志 / 截图，再改 `tests/browser/`（D1–D7 留 before/after 日志；D8 为文档债，spec 改前备份 `UI_DESIGN_SPEC.before-d8.md`）。
- [x] 全部完成后重跑 27 项矩阵 + `npm run check`，更新本档状态列与执行记录，按规则提交推 dev（27/27、check rc=0；脚本加固 `10bab6b`，文档回填见本次提交）。
