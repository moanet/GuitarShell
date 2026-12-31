# CURRENT_TASK-0.4.3-dev-run-timing-copy-board-radar-4.4-01-4.4-05

- **状态**：**阶段任务表已落盘，未开工**。本档是 `0.4.4` 的整版任务书，五批：`4.4-01` 执行台条目目标时长倒计时 + 「＋5 分」延长、`4.4-02` 计划复制、`4.4-03` 记录页练习榜按谱名聚合、`4.4-04` 番茄钟、`4.4-05` 分享卡五维雷达。2026-12-31 只立项写档，未动代码；开工等你明确指令（TASK 维护规则 11 / 15）。
- **基线**：`0.4.3` / `versionCode 169`（最新已发布，tag `v0.4.3` → 版本提交 `317d030`，Release `503846244`）；`main` = `dev` = `3fd54e6`；`npm test` **338**、`npm run check` 0 违规（72 个 JS 文件，SW 缓存键 `ha0ae161c`）。
- **目标版本**：`0.4.4` / `170`（末位 +1；`0.4.3` 已发布，不再续档）。本档只在 `dev` 累积，`package.json` / `build.gradle` 保持 `0.4.3` / `169` 不动；bump、合 `main`、打 tag、发 Release 一律等我说「发布」并完成本人真机验收（TASK §6.1）。
- **上一档**：`0.4.3` 两档已发布并归档 —— 执行台续跑 + GP 浮层嵌入（`4.3-01`–`4.3-08`，归档 `docs/archive/0.4.X/CURRENT_TASK-0.4.2-dev-plan-run-embed-4.3-01-4.3-08.md`）与随手练选内容（`4.3-10`，归档 `…-CURRENT_TASK-0.4.2-dev-quick-pick.md`）。
- **依据**：`TASK.md §4.1` 暂缓池 `#2`（番茄钟）、`#3`（延长 +5 分）、`#7`（练习榜聚合键）、`#16`（计划复制部分）、`#6`（原六板块 + 六星雷达，本档改为五维雷达进分享卡）。**本文件即方案**，不另建方案专档。
- **本档由来**：2026-12-30 `0.4.3` 发布收口后，2026-12-31 讨论从 §4.1 点名三件（倒计时 + 延长 / 计划复制 / 番茄钟），当场定「到点只提示、继续计」「记录记实际用时」；同轮核对代码后确认：导出已存在（记录页 `btnExport`，`logs.csv` / `plans.csv` / `planLib.csv` 或 zip，`js/services/export/csv-export.js`），计划导入不做；六星维度作废、雷达改落分享卡；练习榜按谱名聚合并入本版；模板 C 继续挂。

## 本档范围与迭代目标

> **迭代目标**：把「练多久 / 练什么 / 练得偏不偏」三件事补齐 —— 执行台按条目目标分钟给出到点提示并允许一次 +5 分延长，休息节奏用累计工作分钟提醒（番茄钟）；计划可以一键复制出变体；记录页「累计 TOP5」按曲目（绑谱名）合并计数，不再同曲分散；分享卡加一张五维雷达，把当天练习结构画成形状。

**做**

- `4.4-01` 执行台按条目 `minutes` 倒计时（显示「当前 / 目标」），到点只提示不打断、记录仍记实际用时；`＋5 分` 延长把提示点后移 5 分钟，可反复点。
- `4.4-02` 首页「我的计划」行内加「复制」：整份计划含模块与条目全字段深拷贝、id 全换新、名字加「副本」、`current` 置 `false`，原计划一字不动。
- `4.4-03` 记录页「累计 TOP5」聚合键改 `scoreName || name`；计划执行台与随手练写记录时补 `scoreName`（取 `bindName || book`）；`logs.csv` 补 `scoreName` 列。
- `4.4-04` 番茄钟做成「累计连续工作分钟 ≥ `workMin` 就在条目边界提示休息」的提醒器 + 休息倒计时；休息段条目计时暂停，休息结束自动继续；`workMin` / `restMin` 可在计划里调。
- `4.4-05` 分享卡画五维雷达（今日口径、按占今日总时长比例归一、有效类 `< 2` 不出图改一行文字）。

**不做**

- 不做严格番茄状态机（不自动跳条目、不自动结束、不按段序号计时）、不做锁屏系统通知（切后台只做「回前台补提示」）。
- 不做计划导入 / 批量管理 / 顶栏 `⋯` 收纳位；不做内容库导入（导出已有，导入由全量备份兜底）。
- 不做六板块体系：不新增 `item.block` 映射、不定义 `phrase` 维度；维度只用现有五类（机能 / 技巧 / 节奏 / 曲目 / 乐理）。
- 不改记录页五维横条（`A1` 类型分布）与趋势图；不改分享卡既有排版块（今日 / 统计 / 主练名 / 语录 / 蜗牛）。
- 不做准备台（已撤销）、模板 C 条目（等清单）、`P4` 预设计划改稿、`#8` 分享卡「计划 X/Y 项」角标、`#11` 选做组、`#14` 教学站点。
- 不动 `R5.2` 云端 `.prev`（搁置）、`R1` LICENSE（已拍板不补）、GP-lite 双轨指针未解 bug。
- 不主动出包、不 bump 版本号、不推 `main`、不打 tag（TASK §6.1）。

## 编号约定

1. **格式** `4.4-<批次>.<次序>`，如 `4.4-01.02` = 「0.4.4 第 1 批第 2 项」；批号即执行序，本版新开 `01` 起，不接 `4.3-xx`（TASK 维护规则 24）。
2. **池编号与批次编号不同层**：§4.1 的 `#2` / `#3` / `#6` / `#7` / `#16` 是「尚未做的能力」，批次完成时在池表写「闭合 `4.4-0x.xx`」。
3. **旧档引用带版本**：`0.4.3 · 4.3-01.01`、`0.4.2 · B1`，不裸写。

**批索引**

| 批 | 批名 | 项数 | 一句话 | 状态 |
| --- | --- | --- | --- | --- |
| `4.4-01` | 执行台目标时长与延长 | 4 | 时钟显示「当前 / 目标」，到点只提示；`＋5 分` 把提示点后移 | 未开工 |
| `4.4-02` | 计划复制 | 3 | 首页行内「复制」，整份深拷贝换新 id，原计划不动 | 未开工 |
| `4.4-03` | 练习榜按谱名聚合 | 4 | TOP 榜按 `scoreName \|\| name` 合并；写记录补 `scoreName`；`logs.csv` 补列 | 未开工 |
| `4.4-04` | 番茄钟（累计工作提醒） | 3 | 累计工作到 `workMin` 在条目边界提示休息，休息段暂停计时 | 未开工 |
| `4.4-05` | 分享卡五维雷达 | 4 | 今日五类占比画成雷达；单类 / 零数据不出图 | 未开工 |

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 | 来源 |
| --- | --- | --- | --- | --- | --- | --- |
| `4.4-01.01` | 条目目标时长与到点提示 | P1 | `js/services/plan/run.js` 的执行态新增 `targetSec`（缺省 = 当前条目 `minutes * 60`）与 `targetPrompted`；`js/components/plan.js` 执行台时钟区渲染 `当前 / 目标`（如 `03:12 / 05:00`，目标部分 `--fs-aux` + muted）；当前秒数 ≥ `targetSec` 且 `targetPrompted === false` 时：时钟数字转 accent、`showToast('目标 5 分钟到了，继续练')`、置 `targetPrompted = true`；**不自动完成、不打断、不改记录口径**（`finishCurrent` 仍写 `elapsedSec` 实际秒数）；`item.minutes` 为 0 / 非数字时不出目标、不提示 | 建 1 份计划含 1 分钟与 5 分钟两条：练 61 秒 → 时钟 `01:01 / 01:00`、数字为 accent、toast 只出现 1 次；再停 30 秒不出现第二次 toast、秒数继续走；点「完成」写记录 `durationSec ≈ 91`（±3），非 60；`minutes = 0` 的条目只显示正计时、无目标段、无提示；360×900 与 320×720 深 / 浅执行台无横向溢出 | 未开工 | §4.1 #3 |
| `4.4-01.02` | 「＋5 分」延长 | P1 | 执行台新增工具栏槽 `.run-tools`（代码里原先没有 `run-tools`，TASK §4.1 `#3` 记的锚点与实际不符，本批顺手更正）：位置在 `.run-clock` 下一行，先只放一个「＋5 分」按钮（`data-act="run-extend"`，`.btn-sub`，热区 ≥44）；点一次 `targetSec += 300`、`targetPrompted = false`，目标小字立即显示新值并 toast `目标延长到 10 分钟`；可反复点；换条目时 `targetSec` 按新条目 `minutes * 60` 重算、`targetPrompted` 复位；`4.4-04` 上线后同一槽位右侧追加番茄钟入口（本批不预留占位元素） | 1 分钟条目：练 61 秒后提示 1 次 → 点「＋5 分」→ 目标变 `06:00`、toast 出现、再练到 6:00 才再提示 1 次；连点两次 → 目标 `11:00`；点「完成」进第 2 条后目标回到第 2 条的 `05:00` 且 `targetPrompted = false`（到点再提示）；按钮不进底部两键行、不压缩「跳过 / 完成」宽度；320×720 下 `.run-tools` 不换行、无溢出 | 未开工 | §4.1 #3 |
| `4.4-01.03` | 执行态落盘兼容 | P1 | `saveRunState` 的 payload 增 `targetSec` / `targetPrompted` 两字段；`loadRunState` 读到缺字段（老落盘数据）时按当前条目 `minutes * 60` 派生 `targetSec`、`targetPrompted = false`，不判 stale；`isRunStateStale` 判据一行不改；恢复后已到点且未提示则补一次提示、已提示过不重复弹 | 先在旧版结构（无 `targetSec`）手写一份 `gs-plan-run` 落盘 → 进执行台能恢复原条目、目标按 `minutes` 显示、无报错；在 3 分钟条目练 3 分钟后杀进程重开 → 恢复后补提示 1 次、再切后台回来不重复；`npm test` 现有 `run.js` 单测不改仍全绿（新增字段为附加，不破坏既有断言） | 未开工 | §4.1 #3 |
| `4.4-01.04` | 边界与回归 | P2 | 边界：条目 `minutes` 为 0 / 非法 → 无目标；只有 1 条的计划到点后正常「完成」收工页无目标残留；跳过（`run-skip`）不触发到点提示；跨页开谱（`run-score`）回来秒数与目标连续；切主题（深 / 浅）目标小字与 accent 态沿用 token 不写死色值 | 上述边界逐条走一遍通过；`npm run check` 0 违规、`npm test` ≥338 全绿、`npm run regress:ui -- --serve` 四组 0 failure / 0 runtime-error；`CHANGELOG.md` `[Unreleased]` 同批写入（TASK 维护规则 13） | 未开工 | §4.1 #3 |
| `4.4-02.01` | 首页行内「复制」 | P1 | `js/components/plan.js` `minePanel()` 计划行加第三个动作按钮「复制」（`data-act="copy-plan"`，排在「删除」与「开始」之间）；点击 → 深拷贝：`id = newId('p')`、每个模块 `newId('m')`、每个条目 `newId('it')`，`name = 原名 + ' 副本'`（超 40 字截断）、`current = false`、`fromTpl = null`、`createdAt / updatedAt = Date.now()`；`dbService.putPlan(copy)` 落库 → 重读 `getAllPlans()` 刷新列表 → toast「已复制，可点开改」，不自动进编辑页、不改动 `p.current` 标记 | 复制一份 3 模块 8 条的计划 → 列表多 1 行、名字带「副本」、无「当前」胶囊；`getAllPlans()` 里副本 `id` 不与原计划重复、模块 / 条目 id 全部不同；原计划的 `createdAt` / `updatedAt` 与复制前记录的值一致（未被写回）；复制后启动副本执行台，条目名 / 分钟 / BPM / 必做 / 要求 / 绑谱字段与原件逐字段相同 | 未开工 | §4.1 #16 |
| `4.4-02.02` | 行内三按钮不挤（320 断点） | P1 | 为容纳三键，`.btn-row.row-act` 的 `min-width` 由 56 收到 48（只影响计划首页行内动作，热区仍由 `.btn-row::after` 外扩 ≥44）；「删除」保留 `tone-quiet-danger`、「复制」用 `tone-quiet`、「开始」保留 `tone-go`；行高、`gap: 4px`、名称 `ellipsis` 规则不变 | 360×900 与 320×720 各一份 8 字以上长名计划：三键同排不换行、行高与改前一致（±1px）、行内总宽 ≤ 原宽 + 52px、名称按 ellipsis 截断不撑破卡片、无横向溢出；三键中心点各自热区 ≥44×44；深浅两套下三键字色对比达标（沿用现有 tone token，不新增色值） | 未开工 | §4.1 #16 |
| `4.4-02.03` | 字段完整性、边界与回归 | P2 | 边界：复制次数不限、连点不产生半份数据（复制期间按钮置 `disabled`）；`current` 计划被复制后副本不是 `current`；内容库未加入的条目不受影响；复制不触发内容库 / 记录 / 备份写入；`templates.js` 的 `fromTpl` 标记不继承 | 连点 3 次「复制」→ 新增 3 行、无重名 id、无残缺计划；复制「当前」计划 → 副本无 `current`、原计划仍是 `current`；复制后 `getAllPlanLib()` 条数不变、`getAllLogs()` 条数不变；`npm run check` / `npm test` / 四组回归全绿；`CHANGELOG.md` 同批写入 | 未开工 | §4.1 #16 |
| `4.4-03.01` | 写记录补 `scoreName` | P1 | 计划执行台写记录处（`plan.js` 的 `finishCurrent` → `dbService.addLog`）增字段 `scoreName: String(item.bindName \|\| item.book \|\| '').trim()`；随手练 `finishQuick` 同一规则（有 `content.bindName \|\| content.book` 就写，没有就空串）；只加字段、不动 `name / type / itemId / planId / scoreId / source / minutes / durationSec` 既有语义 | 跑一条绑谱条目（谱名「卡农」）+ 一条同名条目未绑谱：两条记录里绑谱的 `scoreName === '卡农'`、未绑的 `scoreName === ''`；随手练选绑谱内容库条目练满 60 秒 → 记录 `scoreName` 同样有值、`source === 'quick'`；记录页打卡表单（手动）不受影响（无 `scoreName` 字段） | 未开工 | §4.1 #7 |
| `4.4-03.02` | TOP 榜聚合键 `scoreName \|\| name` | P1 | `js/components/practice-log.js` 累计 TOP5 聚合键由 `l.name` 改为 `String(l.scoreName \|\| '').trim() \|\| String(l.name \|\| '未命名')`；排序（累计分钟降序）、截断（前 5）、条宽计算（`maxMin`）不变；标题文案由「累计 TOPn（全部记录）」改为「累计 TOPn（按曲目聚合，未绑谱按条目名）」，字号与位置不动 | 造 4 条记录：同谱名「卡农」两条（`name` 分别为「卡农·前奏」「卡农·整曲」，`scoreName` 同为「卡农」）+ 两条无 `scoreName` 的不同名 → 榜单 3 行：「卡农」= 两条之和（分钟数一致）、另两条各占一行；同分钟并列时排序稳定不抖动；只有 1 行时条宽 100%，无 `NaN%` | 未开工 | §4.1 #7 |
| `4.4-03.03` | 导出补 `scoreName` 列 | P2 | `js/services/export/csv-export.js`：`LOG_COLUMNS` 在「练习内容」后插入「乐谱名」，`logsCsv` 对应行取值 `log.scoreName \|\| ''`；其余两张 CSV（`plans.csv` / `planLib.csv`）列序不动 | 导出 4 条记录 → `logs.csv` 表头第 4 列为「练习内容」、第 5 列为「乐谱名」；绑谱记录该列为谱名、未绑为空；CSV 行数与记录数一致；zip 版（多文件）与单 CSV 版列序一致 | 未开工 | §4.1 #7 |
| `4.4-03.04` | 历史兼容、边界与回归 | P2 | 历史记录没有 `scoreName` 字段 → 按 `name` 聚合，不做数据迁移；空 / 全空白 `scoreName` 视同无；`scoreName` 只在绑谱条目产生，不参与类型分布、趋势、日历任何统计 | 模拟 20 条无 `scoreName` 的老记录 → 榜单与改前逐行一致（同数据跑旧逻辑对比）；`scoreName = '  '` 的记录归入 `name`；类型分布五行分钟数与改前一致（本批不动 `A1`）；`npm run check` / `npm test` / 四组回归全绿；`CHANGELOG.md` 同批写入 | 未开工 | §4.1 #7 |
| `4.4-04.01` | 番茄钟配置与入口 | P1 | `js/services/plan/model.js`：`mkPlan` 的 `pomodoro` 由 `null` 改为 `{ enabled: false, workMin: 25, restMin: 5 }`（老计划读到 `null` 时按此缺省补齐，只在内存补齐、不改写库）；`plan.js` 模块设置对话框旁新增「番茄钟」设置：开关 + `workMin`（5–90）+ `restMin`（1–30），改完随「保存」写库；未启用时执行台无任何番茄元素 | 新计划默认 `pomodoro.enabled === false`、`workMin === 25`、`restMin === 5`；老计划（`pomodoro: null`）打开设置显示 25 / 5 且不报错；开开关后保存 → 重开计划仍是启用态；`workMin` 输 200 → 收到 90；`restMin` 输 0 → 收到 1；未启用时执行台 DOM 里无 `.run-pomo` 元素 | 未开工 | §4.1 #2 |
| `4.4-04.02` | 累计工作判定与休息段 | P1 | `run.js` 执行态增 `workAccumSec`（本次连续工作秒数，暂停 / 休息时停走）与 `restUntil`（休息结束时间戳，0 表示不在休息）；计时模型由单一 `itemStartedAt` 改为 `itemBaseSec + itemStartedAt` 双字段（复用随手练 `base / startedAt` 写法），使休息段可暂停：休息期间条目秒数不走、记录不含休息时间；判定只在**条目边界**（`finishCurrent` / 进入下一条时）进行：`workAccumSec >= workMin * 60` → 进休息态（`restUntil = now + restMin * 60000`），执行台显示休息条（倒计时 + 「休息中」），休息结束自动回工作态、`workAccumSec` 归零；休息条出现时**不**自动完成 / 跳过条目，条目内部永不打断 | 条目 5 分钟 × 3 条、`workMin 10` / `restMin 1`：第 2 条完成（累计 10 分）→ 出现休息条、`restUntil - now ≈ 60s`、条目秒数停走；等 1 分钟 → 休息条消失、进入第 3 条且秒数从 0 走；结束写记录两条各 `durationSec ≈ 300`（不含休息 60 秒）；`workMin 25` 时 3 条共 15 分钟不出现休息条；条目练到一半（4 分 59 秒）不打断、不弹休息 | 未开工 | §4.1 #2 |
| `4.4-04.03` | 落盘、边界与回归 | P2 | `saveRunState` 增 `workAccumSec` / `restUntil` / `itemBaseSec`；`loadRunState` 缺字段按旧逻辑（`itemBaseSec = 0`、`workAccumSec = 0`、`restUntil = 0`）恢复；`restUntil` 已过期恢复时不进休息、直接回工作态；`workMin` / `restMin` 非法值兜底；休息期间切后台回来按真实时间补算（回前台时 `restUntil` 已过则直接回工作态）；番茄钟不改记录口径、不改记录页聚合 | 在休息段杀进程重开 → 恢复后若 `restUntil` 已过直接进下一条；`workMin` 写 `NaN` → 按 25 兜底；休息中切后台 2 分钟回来 → 休息已结束并进入下一条；`npm run check` / `npm test` / 四组回归全绿；`CHANGELOG.md` 同批写入 | 未开工 | §4.1 #2 |
| `4.4-05.01` | 今日五类分钟数与出图判定 | P1 | `js/services/share/share-card.js` 的 `getTodayPracticeSummary` 增 `typeMinutes`（`{ fitness, technique, rhythm, repertoire, theory }` 五键，今日窗口内按 `logMinutes` 累加 `log.type`；无 `type` 的记录不计入）与 `radar`（布尔：有效类 ≥ 2 且今日总分钟 > 0）；既有 `minutes / count / topName / streak` 四字段语义与数值不变 | 造今日 5 类各 10 分钟 → `typeMinutes` 五键各 10、`radar === true`、`minutes === 50`；只 1 类 → `radar === false`；无记录 → `radar === false`、五键全 0；无 `type` 的老记录只计入 `minutes`、不进 `typeMinutes` | 未开工 | §4.1 #6（改：五维雷达进分享卡，六板块作废） |
| `4.4-05.02` | canvas 五维雷达绘制 | P1 | 新增 `drawRadar(ctx, summary, p)`：画在右列统计下方（中心 `(817, 1330)`、外半径 170），五轴从 `-90°` 起每 72° 一根，轴标签为「机能 / 技巧 / 节奏 / 曲目 / 乐理」两字中文；半径值 = 该类分钟 ÷ 今日总分钟（五轴之和恒 100%），网格 3 圈；`drawShareCard` 在 `drawStatsBlock` 之后、`drawName` 之前调用；`summary.radar === false` 时不画图，在 `(817, 1330)` 处画一行文字 `今日 ${minutes} 分钟全在 ${最长类名}`（无记录时画「今天还没练」） | 五类各 10 分钟 → 五轴等长为外圈 100%、填充为正五边形；曲目 40 / 其余 2.5 → 曲目轴 100%、其余 6%，形状为尖角；单类 → 无多边形、出现「今日 40 分钟全在曲目」一行；无记录 → 出现「今天还没练」；`canvas.dataset.radar` 分别为 `'1'` / `'text'`；导出 PNG 中轴标签不截断、不与「今日主练」文字重叠 | 未开工 | §4.1 #6 |
| `4.4-05.03` | 底色与可读性 | P1 | 雷达线 / 填充一律用 `withAlpha(p.accent, 0.18)`（填充）与 `withAlpha(p.accent, 0.55)`（边线 + 网格），先垫一圈 `withAlpha(p.lineSoft, 0.9)` 底衬压住木纹 / 纸张 / 亚麻 / 毛毡 / 金属 / 颗粒六种纹理与自定义背景；标签用 `p.muted`、值不标数字（只标类名）；不新增 token、不写死色值 | 六种预置背景 + 1 张自定义深色图各出一张卡：雷达边线与标签在纹理上可辨（取轴端点与标签处三处采样，与底色对比 ≥ 3:1）；深浅两套调色板下都不出现「线被纹理吃掉」；自定义背景 + 调暗 60% 时雷达仍可辨 | 未开工 | §4.1 #6 |
| `4.4-05.04` | 预览、导出与回归 | P2 | 分享预览（`js/components/share-preview.js`）不改既有开关与布局；若需传参才加 `showRadar`，默认 `true`；导出（`canvasToPngBlob` / `saveShareCard` / `shareShareCard`）产物继续 1080×1920 PNG；`dataset` 增 `radar` 供断言 | 预览页与导出 PNG 均为 1080×1920、`dataset.radar` 正确；五种数据态（五类均匀 / 偏科 / 单类 / 全零 / 老数据无 type）各出一张图目检通过；`npm run check` / `npm test` / 四组回归全绿（分享卡回归段加 `dataset.radar` 断言）；`CHANGELOG.md` 同批写入 | 未开工 | §4.1 #6 |

## 拍板记录（2026-12-31）

1. **本版点名五批**：执行台目标时长倒计时 + 「＋5 分」延长（`4.4-01`）、计划复制（`4.4-02`）、练习榜按谱名聚合（`4.4-03`）、番茄钟（`4.4-04`）、分享卡五维雷达（`4.4-05`）；模板 C 继续挂（缺条目清单）、`P4` 不动。
2. **到点口径**：目标时长到点**只提示、继续计**，不自动完成、不打断；**记录一律记实际用时**（`finishCurrent` 写 `elapsedSec`），倒计时不参与记录计算。
3. **番茄钟实现形态**：不做严格段状态机，做成「**累计连续工作分钟 ≥ `workMin`，在条目边界提示休息**」的提醒器；条目内部永不打断。理由：段计时器与条目 / 模块编排必然留零头，强行对齐等于让番茄绑架编排。
4. **休息段计时**：休息期间**条目计时暂停**（记录不含休息），休息结束自动继续；这是本档为「休息不该算进练习时长」新定的口径——若真机上认为该继续计，一句话即可改回（改回只动 `run.js` 一处暂停开关）。
5. **后台提示**：不做系统通知；切后台 / 锁屏的提示按「回前台补提示」处理（WebView `setInterval` 节流是已知限制，不上后台服务）。
6. **六星作废**：维度只用现有五类（机能 / 技巧 / 节奏 / 曲目 / 乐理），不再定义 `item.block` 与 `phrase`；记录页保留五维横条（精确读数），雷达只进分享卡（一眼形状），一处数据两种看法。
7. **雷达出图口径**：今日窗口、按占今日总时长比例归一（五轴之和 100%）、有效类 < 2 不出图改一行文字；不混「近 7 天」数据配今日数字。
8. **练习榜聚合**：聚合键 `scoreName || name`，写记录补 `scoreName`（`bindName || book`）；**不迁移历史数据**，老记录按 `name` 回落，接受过渡期新旧并存；`logs.csv` 同批补列。
9. **不做计划 / 内容库导入**：导出已有（记录页右上角 `btnExport` → `logs.csv` / `plans.csv` / `planLib.csv` 或 zip），导入由全量备份兜底。
10. **本档只立项不开发**：2026-12-31 只写任务表，未动代码、未出包、未推远端；开工等当轮指令。

## 本档口径

1. **倒计时是软目标**：`targetSec` 只用于显示与提示，不参与 `finishCurrent` 的记录计算，也不阻塞任何动作；`targetPrompted` 保证每条只提示一次，延长后重置。
2. **延长可反复点**：每次 `+300s`，无上限；目标小字实时更新；换条目重算。
3. **番茄钟只挂条目边界**：判定发生在完成 / 跳过 / 进入下一条时，条目内部不打断；休息条不自动结束条目。
4. **休息暂停用双字段计时**：`itemBaseSec + itemStartedAt`，与随手练 `base / startedAt` 同一写法；休息结束仅恢复 `itemStartedAt`，`itemBaseSec` 累加休息前的实际秒数。
5. **复制是纯数据操作**：不写记录、不碰内容库、不改 `current`，只 `putPlan` 一份新计划。
6. **榜单口径写清在标题里**：小标题文案「按曲目聚合，未绑谱按条目名」，避免以后自己看榜单误判。
7. **雷达归一化用占比**：不用「相对最大值」（否则每张卡都有一根轴顶格），不用固定上限（需要用户设目标）。
8. **不新开任务书副本**：根目录只有 `CURRENT_TASK.md` 一个任务书文件，执行期间文件名不改（TASK 维护规则 11 / 12 / 15）；每批完成把该批行 + 执行记录整理进 `docs/archive/0.4.X/CURRENT_TASK-0.4.3-dev-<该批主题>-<项号>.md`。
9. **临时文件**：只落 `D:\guitarshell-tmp\<批号>\`（如 `D:\guitarshell-tmp\4.4-01`），收尾整目录删除，不落 `%TEMP%`、不落项目目录（TASK 维护规则 16）。
10. **真机申请**：休息段手感、返回键、计时连续、分享卡目检等结论由我本人真机给出；未获许可只用本地 headless 探针 + 单测 + 三视口回归出结论，并给「dev 包 + 验收清单」（TASK §9 第 5 条）。

## 技术落点

| 批 | 文件 | 改动性质 |
| --- | --- | --- |
| `4.4-01` | `js/services/plan/run.js` / `js/components/plan.js` | `run.js`：`createRun` 加 `targetSec` / `targetPrompted`、`saveRunState` 增两字段、`loadRunState` 缺字段派生；`plan.js`：`runHTML()` 时钟区加目标小字（现 1286 行 `.run-clock`）、`startTimer` 的 tick（现 1611 行）加到点判定、底部上方新增 `.run-tools` 与 `run-extend` 动作 |
| `4.4-02` | `js/components/plan.js` | `minePanel()`（1030–1045 行）行内加「复制」；动作分发加 `case 'copy-plan'`（现 1721 行 `open-plan` 附近）；`.btn-row.row-act` 的 `min-width` 56 → 48（现 359 行）；复用 `model.js` 的 `clone()` 与 `newId('p'/'m'/'it')`；落库 `dbService.putPlan`（现 1750 行同 API） |
| `4.4-03` | `js/components/plan.js` / `js/components/practice-log.js` / `js/services/export/csv-export.js` | `plan.js`：`finishCurrent` 的 `addLog`（现 2449 行）加 `scoreName`、`finishQuick` 同规则；`practice-log.js`：TOP 聚合键与标题（现 861–870 行）；`csv-export.js`：`LOG_COLUMNS` + `logsCsv` 行（现 44–61 行） |
| `4.4-04` | `js/services/plan/run.js` / `js/components/plan.js` / `js/services/plan/model.js` | `model.js`：`mkPlan` 的 `pomodoro` 缺省对象（现 75 行）；`run.js`：`workAccumSec` / `restUntil` / `itemBaseSec` 与恢复兜底；`plan.js`：番茄钟设置对话框（复用 `mod-set` 同款 dialog 管线）、执行台休息条与「暂停 / 恢复」切换（`startTimer` 与 `finishCurrent` 接线） |
| `4.4-05` | `js/services/share/share-card.js`（必要时 `js/components/share-preview.js` 传参） | `getTodayPracticeSummary`（154–175 行）加 `typeMinutes` / `radar`；新增 `drawRadar` 并在 `drawShareCard`（668 行）`drawStatsBlock` 之后调用；`dataset.radar` |
| 文档 | `TASK.md §4.1` `#2` / `#3` / `#6` / `#7` / `#16` 五行、`CHANGELOG.md` `[Unreleased]` | 池表按批次闭合；`#3` 的 `run-tools` 锚点按实更正（代码里原本不存在，本档新建）；`#6` 记为「六板块作废、五维雷达进分享卡」 |

## 边界

- 只动上表五个 JS 文件与 `share-preview.js`（仅传参必要时）；`db.js` 表结构与 DB 版本（保持 `v7`）不动，`putPlan` / `getAllPlans` / `putPlanLibItem` 只按现有 API 调用。
- 倒计时与番茄钟只改执行台计时展示与提示，不改落库记录字段语义（`minutes` / `durationSec` / `source` 全不变）。
- 榜单只改聚合键与列，不改趋势图、日历、类型分布（`A1` 五维横条）、打卡表单、删除逻辑。
- 雷达只进分享卡，不改记录页任何可视化，不改分享卡既有块的排版与字号。
- 临时文件只落 `D:\guitarshell-tmp\<批号>\`，收尾整目录删除（TASK 维护规则 16）。

## 明确不动

- `gp-lite/engine/**`、`gp-lite/player.html`、`gp-lite/editor.html`（整目录）
- `js/services/storage/db.js`（DB 版本 `v7`、不加表 / 字段 / 索引）
- `js/components/sheet-reader.js`、`js/components/styles/sheet-reader-styles.js`
- `js/components/settings.js`、`css/layout.css`、`css/tokens.css`、`js/components/base-sheet.js`
- `js/services/plan/templates.js`、`js/services/plan/library.js`
- `js/components/metronome.js`、`js/components/tuner.js`、`js/components/reader-*.js`
- `js/services/storage/backup.js`、`js/services/storage/merge-sync.js`、`js/components/cloud-sync.js`
- `.github/workflows/ci.yml`
- `sw.js` 的 `ASSETS_TO_CACHE`（不新增静态文件；若确需新增，同批改 `APP_VERSION` / `CACHE_HASH` 并重跑 `check`）

## 回归与发布口径

- 每批完成顺序固定：`npm run check` → `npm test` → `npm run regress:ui -- --serve`；五批都触及布局或数据展示，**四组全跑**（360×900 / 320×720 × 深 / 浅），不许四抽一。
- 各批额外探针（本地 headless + 独立 profile，落 `D:\guitarshell-tmp\<批号>`）：
  - `4.4-01`：注入 1 份含 1 / 5 分钟条目的计划，断言到点 toast 只 1 次、延长后目标文本、切换条目复位、恢复不重复提示。
  - `4.4-02`：复制深拷贝逐字段比对 + 三键在 320 的几何断言（同排、热区 ≥44、无横向溢出）。
  - `4.4-03`：注入同谱名 / 异名记录断言榜单合并与 `logs.csv` 列序；老数据结构回放对比。
  - `4.4-04`：`workMin` 边界与休息条出现 / 结束的时序断言（用可注入时钟或缩短 `restMin`）。
  - `4.4-05`：五种数据态各出一张 1080×1920 PNG 目检 + `dataset.radar` 断言。
- 出包与真机：每批收尾给「dev 包 + 验收清单」，装机等我说「装机」；不主动出包、不在真机上做未获许可的操作（TASK §9 第 5、11 条）。
- 发布：五批全部验收通过且我说「发布」后，才 bump `0.4.4` / `170`、合 `main`、打 tag、发 Release（TASK §6.1 三条硬门禁）。

## 执行记录

（开工后逐批回填：批号 / 提交 hash / 关键断言 / 异常与改口径原因 / 真机结论；完整证据随档归档。）

## 风险与回退

- **`4.4-01` 到点提示打扰练习**：提示只 toast + 时钟变色，不打断；若真机觉得吵，退化为「时钟变色不弹 toast」（只改一处判定，不动落盘字段）。
- **`4.4-02` 三键挤压 320 宽**：先按 `.row-act` 48 落；若 320 下仍挤（名称只剩 3 字内），退化为「复制」移入详情页顶栏右侧（`sub-top` 的 `head-meta` 位置换按钮），本批内改口径即可，不跨批。
- **`4.4-03` 榜单口径变动引起困惑**：标题写明「按曲目聚合，未绑谱按条目名」；必要时回退聚合键为 `name`（一处判断），导出列可保留。
- **`4.4-04` 计时模型改动波及续跑**：`itemStartedAt` → `itemBaseSec + itemStartedAt` 是唯一有回归风险的改动；回退方案为把「休息暂停」关掉（`restUntil` 逻辑保留但计时不暂停），恢复旧单字段语义，不丢已落盘数据（新字段读时缺省 0）。
- **`4.4-05` 雷达在纹理上糊**：分级兜底 —— 先加底衬圈；不够则改为「填充不透明度 0.10 + 边线 1.5px」；再不够则只画轴与标签、不画填充。
