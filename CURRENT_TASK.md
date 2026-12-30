# CURRENT_TASK-0.4.2-dev-quick-pick

- **状态**：**进行中**。本档是 `0.4.3` 内按内容另开的续档（不跳版本）：原 `4.3-09` 准备台按 2026-12-30 拍板**整体撤回、不做**；`4.3-10` 随手练选内容（修订版）开发完成（`a8584e8`，待真机验收）。
- **基线**：`0.4.2` / `versionCode 168`（最新已发布，tag `v0.4.2` → `e0a32bf`）；`dev` 已累积 `0.4.3` 前八批（`4.3-01`–`4.3-08` 完成并经真机验收，**未单独发布**；代码头 `a1a96fc`，其后仅文档与 `4.3-10` 提交）；`npm test` **338**、`npm run check` 0 违规（72 个 JS 文件）、`regress:ui -- --serve` 四组 0/0。
- **目标版本**：`0.4.3` / `169`（不跳版本：`dev` 累积的都是下一个版本 `0.4.3` 的内容，本档只是内容上区分，不另开版本号）。本档只在 `dev` 累积，`package.json` / `build.gradle` 保持 `0.4.2` / `168` 不动；bump、合 `main`、打 tag、发 Release 一律等我说「发布」并完成本人真机验收（TASK §6.1）。
- **上一档**：`0.4.3` 前半档 `执行台续跑 + GP 嵌入式无缝跳转`（`4.3-01`–`4.3-08` 全档完成并经真机验收，未单独发布）；归档 `docs/archive/0.4.X/CURRENT_TASK-0.4.2-dev-plan-run-embed-4.3-01-4.3-08.md`。
- **依据**：`TASK.md §4.1` 暂缓池 `#15`（随手练「选内容」流程，原案 `docs/plan/archive/任务书-练习计划-v3.md` §6.5）；原同批点的 `#1` 准备台已在验收讨论后撤销。2026-12-30 讨论定：准备台与编辑页重复、不做，本档只交付 `4.3-10` 修订版。**本文件即方案**，不另建方案专档。
- **本档由来**：`0.4.3` 前八批收口归档后，2026-12-30 从 §4.1 暂缓池点了 `#1`（准备台）与 `#15`（随手练选内容），同一 `0.4.3` 版本下按内容另开本档（项号从 `4.3-09` 顺延，不跳版本）。`4.3-10` 初版验收后拍板：① 准备台整体撤回，详情 / 编辑页已可直接编辑条目，再点「开始」进准备台是重复环节；② 随手练去掉「选乐谱」组，只留「最近练过 / 我的内容库」；③ 内容库里绑定了乐谱的条目同步提供开谱跳转，选内容行尾与计时页标题各一个「谱」入口，行为与计划里的 `openItemScore` 保持一致。

## 本档范围与迭代目标

> **迭代目标**：让「随手练」在计时前先选清练什么、记录能写出具体内容名；内容库绑谱条目在选内容页与计时页都能直接打开绑定乐谱，与计划里的开谱行为一致；不再提供准备台，计划详情 / 编辑页点「开始」直接进入执行台。

**做**

- `4.3-10` 随手练选内容（修订版，闭合 §4.1 #15）：首页「随手练」卡先进选内容页，只保留「最近练过 / 我的内容库」两组 → 选中即开始计时 → 结束记录写所选内容的真实名称与 `type` / `itemId`；内容库绑谱条目（有 `refHash`）在选内容行尾有「谱」按钮、选中后计时页标题有「谱」徽标，点开直接进乐谱阅读态（复用计划 `openItemScore` 的 `gs-plan-run-v1` 锁定写法），不打断 / 不进入计时，返回仍回原页。

**不做**

- **准备台（原 `4.3-09`）整体撤销**：不留 `prepare` 视图、不留 `planBudget` 与准备台单测；详情 / 编辑页点「开始」直接 `startRun`；不设固定热身、不做开练前调顺序 / 改分钟 / 总时长校验。
- 随手练不再有「选乐谱」组：不调 `getAllScores()` 列全部谱面，只对内容库里已绑谱的条目给「谱」跳转入口。
- 随手练不改计时口径、不改记录页打卡表单、不改记录页聚合 / 六星 / 练习榜逻辑。
- 番茄钟（#2）、延长 +5 分与打卡补录（#3）、小结与回写计划（#5）、六板块 + 六星雷达 / 练习榜 / 分享卡角标（#6 #7 #8）、选做组 N 选 M（#11）、教学站点内容库（#14）、计划导入导出 / 复制（#16）、模板 C 条目内容（#17）、预设计划改稿（`P4`）——全部仍留 §4.1 / 原处，本档不动。
- `R5.2` 云端 `.prev`（搁置）、`R1` LICENSE（已拍板不补）。
- 双轨播放指针未解 bug 的主动排查、`gp-lite` 的任何改动。
- 发版（是否发 `0.4.3`、何时 bump / 打 tag，等我说「发布」再定）。

## 编号约定

1. **格式** `<版本>-<批次>.<次序>`，如 `4.3-10.01` = 「0.4.3 第 10 批第 1 项」；批号即执行序，项号紧接前八批顺延，不跳版本、不另起前缀。沿用 TASK 维护规则第 24 条，禁用字母系列。
2. **池编号与批次编号不同层**：§4.1 的 `#1` / `#15` 是「尚未做的能力」；本档 `#1` 已改记为「已撤销 / 不做」，`#15` 在池表写「闭合 `4.3-10.01`–`.04`」。日常说话用批名（「随手练选内容」），落笔用 `4.3-10`。
3. **旧档引用带版本**：`0.4.2 · F4`（编辑页拖拽）、`0.4.3 · 4.3-06.04`（分段切换回滚）等，不裸写。

**批索引**（扫一眼建全局，不用逐行看表）

| 批 | 批名 | 项数 | 一句话 | 状态 |
| --- | --- | --- | --- | --- |
| `4.3-09` | 准备台 | — | 原：开始前拖顺序 / 改分钟 / 对总时长，确认后进执行台 | 已撤销（2026-12-30 拍板不做；原代码 `a245a65` 已在 `a8584e8` 整体撤回） |
| `4.3-10` | 随手练选内容（修订版） | 4 | 随手练先选练什么（最近练过 / 我的内容库）；内容库绑谱条目可选内容页 / 计时页开谱；记录写具体内容名 | 完成（`a8584e8`） |

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 | 来源 |
| --- | --- | --- | --- | --- | --- | --- |
| `4.3-09` | 准备台（已撤销） | — | 原 `4.3-09.01`–`.04` 准备台（视图片段、条目拖拽、改分钟、`planBudget` 总时长校验）已于 2026-12-30 拍板整体撤回：`js/components/plan.js` 去掉全部 `prepare` / `prep-*` 路径，`js/services/plan/model.js` 回退到 `a245a65^`，删除 `tests/plan-prepare-budget.test.mjs`；详情 / 编辑页「开始」直接进执行台 | 代码中无 `prepare` 视图与 `planBudget`；详情 / 编辑点「开始」首帧即 `view = 'run'`；`npm test` 338 通过 | 已撤销（撤回于 `a8584e8`；原实现 `a245a65` 作废） | §4.1 #1（已撤销） |
| `4.3-10.01` | 随手练选内容页与两组来源 | P1 | 首页「随手练」卡（`quick-open`）不再直接进计时，先进 `state.view = 'quick-pick'` 视图：顶栏 `←`（回首页）+ 标题「随手练」。两组来源：**最近练过** = `dbService.getAllLogs()` 按 `createdAt` 倒序去重 `name` 取前 5（每条带出历史 `type`）；**我的内容库** = `dbService.getAllPlanLib()` 全量（内部纵向滚动，名称 + 类型色点）。**不再有「选乐谱」组**，不调用 `getAllScores()`；内容库条目若带 `refHash`，行尾渲染独立「谱」按钮（`data-act="quick-pick-score"`，`aria-label/title="打开绑定乐谱"`），未绑谱条目无该按钮；列表项命中区 ≥44px；空组（无记录 / 空库）显示空态提示不报错；`quick-pick` 注册 `ui-layer`（`setViewLayer('plan-quick-pick', …)`），硬件返回与 `←` 同路 | 造 2 条 log（同名去重后 1 条）+ 1 条绑谱内容库 + 1 条未绑谱内容库：只显示「最近练过 / 我的内容库」两组、无「选乐谱 / 书架还没有乐谱」文案；最近练过最多 5 条且同名只出现一次；绑谱条目有「谱」按钮、未绑谱条目没有；空库两组显示空态不报错；360×900 / 320×720 无横向溢出、长列表在组内滚动；硬件返回与 `←` 都回首页；从首页再点「随手练」重进选内容页不残留上次选择 | 完成（`a8584e8`） | §4.1 #15 |
| `4.3-10.02` | 选中内容即进计时；绑谱条目可开谱 | P1 | 点任一来源的主按钮 → 记录所选内容快照到 `state.quick.content`：内容库条目 `{ name, type, itemId }`，绑谱时附带 `refHash / bindKind / bindName / page / gpRange`；最近练过 `{ name, type? }`；随即进 `quick` 计时视图并立即开始计时（`running = true`、`startedAt = Date.now()`）。计时页标题显示 `随手练 · {name}`，绑谱条目在标题后多一个「谱」徽标按钮（`data-act="quick-score"`）；点它复用 `openItemScore` 打开绑定乐谱（写 `PLAN_RUN_KEY = 'gs-plan-run-v1'`，`itemId` 兼容 `item.id || item.itemId`），切到乐谱 Tab 阅读，**计时继续不中断**，关闭阅读后回原随手练计时页。在选内容页点行尾「谱」只开谱、不进入计时，`PLAN_RUN_KEY` 写 `{ planId: '', itemId, scoreRef }`；暂停 / 继续 / 结束沿用现逻辑；`←` 或硬件返回走 `closeQuick`（直接退出、不写记录，保持现行为），并清掉 `quick.content` | 选内容库绑谱条目 → 计时立刻在走、标题有内容名和「谱」徽标；点徽标 → 打开绑定谱且 `activeTab = view-reader`，计时仍 `running`、秒数继续走；关谱返回后仍是 `quick` 且秒数连续；未绑谱条目无徽标；选内容页点行尾「谱」→ 打开绑定谱但不进计时，锁内容 `{ planId: '', itemId: 'lib_bound', scoreRef }`；暂停后秒数停、继续接着走；`←` 回首页再进不残留上次选择 | 完成（`a8584e8`） | §4.1 #15 |
| `4.3-10.03` | 结束记录写所选内容 | P1 | `finishQuick` 写 `dbService.addLog` 时：`name` = 所选内容名；`source: 'quick'` 不变；不写 `planId`（保持不绑计划）；内容库条目带 `type` + `itemId`（绑谱条目也不额外写 `scoreId`，保持库默认空值，不把乐谱当记录来源）；最近练过沿用该条历史 `type`（没有则不带）；`minutes` / `durationSec` 与 <60 秒不记的口径不变。记录页按 `logs.type` 聚合（`practice-log.js`）不改：带 `type` 的进对应分类，无 `type` 归「未分类」 | 选内容库 `fitness` 绑谱条目练满 1 分钟结束 → 记录页出现该条目名、归「机能」行，记录里 `source === 'quick'`、`planId` 缺省空、`type === 'fitness'`、`itemId === 'lib_bound'`、`scoreId === ''`；最近练过选中的记录沿用原 `type`；<60 秒结束仍不写库只 toast；记录页打卡表单照旧可用 | 完成（`a8584e8`） | §4.1 #15 |
| `4.3-10.04` | 随手练边界与回归 | P2 | 边界：选内容页是随手练唯一入口（不提供跳过选内容直接计时）；所选内容只存快照，之后库 / 谱改名删除不回写旧记录；未绑谱条目点计时正常且无谱入口；空库、只有 1 条记录、同名去重均正常；计时中切 Tab 或开谱再回来秒数连续、`quick.content` 不丢；`finishQuick` / `closeQuick` 结束都要清 `quick.content` 与 `running`；长内容库 10 条在组内滚动 | 上述边界逐条走一遍通过；硬件返回顺序：计时页返回 → 首页（不经过选内容页）；`npm run check` / `npm test`（338） / `npm run regress:ui -- --serve` 四组全跑 0 failure / 0 runtime-error；360×900 与 320×720 深 / 浅无横向溢出 | 完成（`a8584e8`） | §4.1 #15 |

## 拍板记录（2026-12-30）

1. **本档原计划 `#1`（准备台）+ `#15`（随手练选内容）**；`4.3-10` 初版验收后，用户提出：准备台与编辑页重复——点开计划即可直接编辑条目，再点「开始」进准备台多此一举；随手练基本没问题，但去掉「选乐谱」组，并把内容库可开谱跳转的条目加进来，与计划里功能保持一致。结论：**准备台整体撤回不做；`4.3-10` 按修订版交付**。
2. **准备台整体撤回（原 `4.3-09`）**：原 `4.3-09` 的 `prepare` 视图、条目拖拽 / 改分钟 / 总时长汇总与 `planBudget` 全部移除；详情 / 编辑页「开始」直接进执行台；不再保留相关测试与定时校验。后续不把准备台作为待办。
3. **随手练保留两组**：只保留「最近练过」与「我的内容库」；去掉「选乐谱」组及对应 `getAllScores()` 读取。最近练过仍按 `createdAt` 倒序、按 `name` 去重、取前 5。
4. **内容库绑谱条目开谱跳转**：仅对带 `refHash` 的内容库条目显示入口；选内容页行尾独立「谱」按钮直接进阅读态且不进计时；选中条目后计时页标题栏「谱」徽标可再打开，计时不中断；两处都复用计划 `openItemScore` 的 `PLAN_RUN_KEY` 锁定与开谱流程。阅读页与 `sheet-reader.js` 不改。
5. **随手练记录契约**：`source: 'quick'`、不写 `planId`；内容库条目写 `name` / `type` / `itemId`，不额外写 `scoreId`（保持默认空）；最近练过沿用历史 `type`；记录只存名字快照，不存对库 / 乐谱行的引用；记录页打卡表单与聚合逻辑不动。
6. **同一 `0.4.3` 版本内按内容续档**：2026-12-30 拍板把 `0.4.3` 前八批（`4.3-01`–`4.3-08`）任务档归档、同一版本下另开本档；**新档依旧 `0.4.3` 打头、编号顺延，不跳版本**——`dev` 里累积的都是下一个版本 `0.4.3` 的内容，开新档只是内容上区分，不是分版本。发版时点等我说「发布」再定。

## 本档口径

1. **执行台入口保持原样**：`run` 仍由 `startRun` 进入；详情 / 编辑页「开始」直接进 `run`，不再有准备台中间态；`restoreRun` 的续跑恢复路径不动消息与弹窗，条数校验保持原样（不再有热身项）。
2. **随手练记录契约**：`source: 'quick'`、`planId` 缺省 / 空；内容库条目带 `type` / `itemId`（绑谱条目仍不写 `scoreId`）；最近练过带历史 `type`（如有）；不改老字段语义，记录只存名字快照。
3. **开谱入口只在内容库绑谱条目出现**：判定以 `item.refHash` 为准；未绑谱条目无按钮 / 无徽标；选内容页点「谱」不进计时，计时页点「谱」不打断计时；两处都走 `openItemScore`，不改 `sheet-reader.js` 的阅读器流程。
4. **交互态沿用 `0.4.3 · 4.3-06` 结论**：选中态「去填充底、留框 / 菜单项只留 accent 字 + ✓」；分段切换保留实心底（`4.3-06.04` 回滚结论），不要改短杠；五类类型色不降饱和。
5. **不新开 `CURRENT_TASK-*` 副本**：根目录只有 `CURRENT_TASK.md` 一个任务书文件，执行期间不改名（TASK 维护规则 11 / 12 / 15）。
6. **临时文件**：只落 `D:\guitarshell-tmp\<批号>\`（如 `D:\guitarshell-tmp\4.3-10-rework\`），收尾整目录删除，不落 `%TEMP%`、不落项目目录（TASK 维护规则 16）。
7. **真机申请**：拖拽手感、横竖屏、返回键、计时连续等结论由我本人真机给出；未获许可只用本地 headless 探针 + 单测 + dev 包与验收清单（TASK §9 第 5 条）。

## 技术落点

| 批 | 文件 | 改动性质 |
| --- | --- | --- |
| `4.3-09`（已撤销） | `js/components/plan.js` / `js/services/plan/model.js` / `tests/plan-prepare-budget.test.mjs` | 整体回退准备台：`plan.js` 移除 `.prep-*` CSS、`state.prepare` / `prepareFrom`、`prepareHTML` / `prepareItemRow`、`prep-*` 动作与跳转；`model.js` 移除 `planBudget`；删除准备台单测 |
| `4.3-10.01`–`.04` | `js/components/plan.js` | `quickPickHTML()` 只渲染「最近练过 / 我的内容库」两组；内容库行改为 `.qp-row-wrap` 包裹主按钮 `.qp-row` 与右侧独立 `.it-score.qp-score`「谱」按钮（仅 `item.refHash` 存在时）；`quickHTML()` 标题后有 `.run-score-badge.qp-score-badge` 音乐图标按钮（仅 `state.quick.content.refHash` 存在时）；新增 `quick-pick-score` / `quick-score` 动作；`openItemScore` 写锁时 `itemId` 兼容 `item.id || item.itemId`；`finishQuick` 保持写 `name/type/itemId/source:'quick'`、不写 `planId` / `scoreId` |
| `4.3-10` 回归 | `scripts/regress-ui-cdp.mjs` | 随手练回归段改为先选内容再计时：等待 `.qp-group .qp-row`、点 `.qp-row[data-kind="lib"]`、断言自动计时 / 暂停 / 返回；选内容组标题断言改为 `最近练过 / 我的内容库` 两组 |
| `4.3-10` 服务 | 复用现有服务（不改） | `dbService.getAllLogs()`、`dbService.getAllPlanLib()` 只读调用；不再调用 `getAllScores()`；不改 `db.js` 表结构与 DB 版本 |
| 文档 | `TASK.md §4.1` `#1` / `#15` 两行 | `#1` 记为已撤销 / 不再做；`#15` 记为已完成（闭合 `4.3-10.01`–`.04`，`a8584e8`），锚点按实写明 |

## 边界

- 只动「计划」这一个组件（`js/components/plan.js`）、`scripts/regress-ui-cdp.mjs` 与 `sw.js`（`check` 自动回填缓存键）；`js/services/plan/model.js` 仅作准备台回退，不再保留 `planBudget`；`js/services/plan/run.js` 不动；不改记录页、不改 `db.js` 表结构与 DB 版本（保持 v7）、不改 `sheet-reader.js`、不改 gp-lite、不改设置页与全局样式。
- 随手练只做「两组 + 绑谱跳转」：不改计时口径（复用现有 `quickSeconds` 时间戳算法）、不改记录页打卡表单、不改记录页聚合 / 六星 / 练习榜逻辑、不新增数据库索引或表。
- 选内容页「谱」入口只读已有库条目与乐谱引用，不新增选乐谱组、不新增 `getAllScores()` 全量列表。
- 临时文件只落 `D:\guitarshell-tmp\<批号>\`，收尾整目录删除，不落 `%TEMP%`、不落项目目录（TASK 维护规则 16）。

## 明确不动

- `js/components/practice-log.js`（记录页聚合、六星 / 分类行、打卡表单）
- `js/services/storage/db.js`（DB 版本保持 `v7`，不加表、不加字段、不加索引）
- `js/components/sheet-reader.js`、`js/components/styles/sheet-reader-styles.js`（书架与阅读器）
- `gp-lite/engine/**`、`gp-lite/player.html`、`gp-lite/editor.html`（播放页与 GP，整目录不动）
- `js/components/settings.js`、`css/layout.css`、`css/tokens.css`（全局样式）
- `js/services/plan/templates.js`（预设计划模板 A / B 内容）
- `js/services/plan/library.js`（内容库播种与 CRUD，只读引用）
- `sw.js` 的 `ASSETS_TO_CACHE`（本档不新增静态文件；若确需新增，同批改 `APP_VERSION` / `CACHE_HASH` 并重跑 `check`）
- `.github/workflows/ci.yml`

## 回归与发布口径

- 每批完成顺序：`npm run check` → `npm test` → `npm run regress:ui -- --serve`（`plan.js` 有改动，四组全跑：360×900 / 320×720 × 深 / 浅，不许四抽一）。
- `4.3-10` 额外：CDP 探针用测试库注入 2 条 log（含同名重复）/ 1 条绑谱内容库 / 1 条未绑谱内容库 / 1 份有效 PDF 绑定谱，验选内容页两组、绑谱条目「谱」入口（选内容页不进入计时 / 计时页开谱不打断计时）、选中即计时、`finishQuick` 写库字段（`name` / `source` / `type` / `itemId` / `planId` 空 / `scoreId` 空）、详情页 / 编辑页「开始」直达 `run` 无 `prepare`、长列表滚动、空态、360×900 / 320×720 深 / 浅无横向溢出；截图各一张。
- 出包与真机：每批收尾给「dev 包 + 验收清单」；**不在真机上做任何未获许可的操作**（TASK §9 第 5 条）。
- 发布：本档全部批次验收通过后，由我说「发布」才 bump、合 `main`、打 tag、发 Release（TASK §6.1 三条硬门禁）。

## 执行记录

（开工后逐批回填：批号 `4.3-0x` / 提交 hash / 验收数据 / 偏差与改口径原因；只留关键断言 + 异常 + 提交 hash。）

- `4.3-09`（准备台，原 §4.1 #1）— **已撤销**。原实现提交 `a245a65`（准备台入口、拖拽、改分钟、`planBudget` 总时长校验）在 2026-12-30 验收讨论后拍板整体撤回：`a8584e8` 回退 `js/components/plan.js` 与 `js/services/plan/model.js`，删除 `tests/plan-prepare-budget.test.mjs`；详情 / 编辑页「开始」恢复直接 `startRun`。保留此记录仅作查证，不再作为交付项。
- `4.3-10`（随手练选内容，闭合 §4.1 #15；修订版）— 提交 `a8584e8`（`js/components/plan.js` / `scripts/regress-ui-cdp.mjs` / `sw.js`；回退 `js/services/plan/model.js` 并删除 `tests/plan-prepare-budget.test.mjs`）。验证：`npm run check` 通过（72 JS / 规则 1–3 全 0，SW 缓存键 `h2de5faaa`）；`npm test` 338 通过；`npm run regress:ui -- --serve` 四组 0 failure / 0 runtime-error（首轮 C 320 deep 冷加载两断言出现一次假红，整轮重跑全绿）；本地 headless CDP 探针（独立 profile，`D:\guitarshell-tmp\4.3-10-rework`）全 PASS：选内容页只剩 `最近练过 / 我的内容库` 两组（最近练过 5 条去重；内容库 2 条中绑谱条目有「谱」按钮、未绑谱没有；无「选乐谱」文案）、空态两组提示、长内容库 10 条组内滚动、360/320 深/浅无横向溢出；点选内容页行尾「谱」→ 打开绑定谱（有效 PDF，`activeTab=view-reader`，锁定 `{ planId: '', itemId: 'lib_bound', scoreRef: 'hash-bound-1' }`）且不进计时；选中绑谱条目 → 进计时且 `content` 带 `refHash / bindKind / page`、标题有内容名与「谱」徽标；计时页点徽标 → 打开绑定谱、`reading=true`、计时 `running` 且秒数继续走、关谱返回 `quick`；`finishQuick` 绑谱条目练满 61 秒写记录 `{ name: '绑定谱机能条', type: 'fitness', itemId: 'lib_bound', source: 'quick', scoreId: '', 无 planId }`；未绑谱条目无徽标且 <60 秒不写库；详情 / 编辑页点「开始」均直接 `view='run'`、无 `prepare`；360/320 深/浅截图均完成。偏差 / 说明：探针首次用无效 fake PDF 触发阅读器 `showAlert`（正常报错弹窗，非产品问题），改用最小有效 PDF 后通过；产品文件只动 `plan.js`（及按要求回退 `model.js`），未改 `sheet-reader.js`。待真机验收。

## 风险与回退

- **随手练开谱跳转残留层 / 导航阻塞**：两处都复用 `openItemScore` → `sheet-reader.openBoundScore`，已用有效 PDF 验证关闭阅读后 `ui-layer` 只剩 `plan-quick`、可正常再开谱；若真机异常可先撤掉 `quick-pick-score` / `quick-score` 两个动作与按钮，不影响两组选内容主流程。
- **随手练老记录兼容**：旧 quick 记录名是「随手练」、没有 `type` / `scoreId`，记录页已按无 type 归「未分类」；若新写法出问题，`finishQuick` 无 `quick.content` 时回退老写法（`name: '随手练'`）。
- **记录页字段污染**：`type` / `itemId` 只增不改老字段；异常时去掉新增字段即回到现状；绑谱条目仍不写 `scoreId`。
- **准备台撤回完整性**：`model.js` 已回到 `a245a65^`，无 `planBudget`；若后续发现残留引用，直接删除残留分支并重跑 `npm run check` / `npm test`。
