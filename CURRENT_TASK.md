# CURRENT_TASK-0.3.14-dev-plan-s1

- **状态**：M1–M6 与 M8（真机验收整改 13 条）代码已落地并跑通回归（2026-12-24），M7 收口进行中（待整改后复验）。走 **dev 分支**，收口前不进 main、不出正式版号。
- **基线**：`0.3.14` / `versionCode 165`（2026-12-23 发布，tag `v0.3.14` → `fdca629`）；dev = main = `5ae928c`。
- **目标版本**：`0.4.0` / `versionCode 166`（**构建前锁定**；未过你本人真机验收前一律 dev 号）。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.13-dev-ui-tightening.md](docs/archive/0.3.X/CURRENT_TASK-0.3.13-dev-ui-tightening.md)（UI 收敛 T-01～T-07，已随 0.3.14 收口）。
- **依据**：
  - **UI 事实源**：`lab/plan-v4-lab/index.html`（练习计划 v4 原型，迭代十轮，CDP **79 条断言全绿**）。它只提供**视觉与交互的对照**——长什么样、点什么、出什么结果照它；**怎么实现不照它**（见「本档口径」1、2）。
  - **实现口径**：[docs/plan/0.4.0-练习计划实施口径.md](docs/plan/0.4.0-练习计划实施口径.md)（本地不入库：数据模型、存储升级、token 映射、断言清单）。
  - **不做清单与预留锚点**：[TASK.md](TASK.md) §4.1（长期登记，不在本档复述）。
  - [docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) §4。
- **起点事实（与现有工程的真实接缝）**：计划板块在产品里**不存在**——无 `js/components/plan.js`、无 `js/services/plan/`，`db.js` 停在 **v4**（`scores`/`logs`/`assets`，无 plans），底栏 **4 项**，`index.html` 单一样式源 `css/layout.css`。旧 M1–M5 首版在本地归档分支 `archive/0.4.0-plan-m1m5` = `e74fc7e`，**只作 DB 升级写法 / 备份接线的参考**。

## 本档范围：0.4.0 = 计划板块 v4 重建

七批，每批独立可验收。M1–M5 是**计划编排本体**（原型已定稿的部分），M6 是「开始一趟」最小闭环，M7 收口。

**本档只求「把原型那套界面按真工程落地」**：预设计划只留 A、B 两个模板（C《热身与节奏》本轮不补，留注释锚点），内容库只做本机库、**不接云同步**，执行台不设准备台。原型的 UI 与交互是唯一验收基准，功能增补一律推到 0.4.1 之后；本轮不做的功能清单与「以后回来做」的条件，统一登记在 [TASK.md](TASK.md) §4.1，本档只按锚点埋 `RESERVED(0.4.x)` 注释。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M1 | 板块入口与视图骨架 | P0 | 底栏第 5 项「计划」+ `view-plan` + home / edit / detail / quick 四视图骨架；首页随手练置顶、三段切换、底部内容库条、空态一行字 | 底栏 5 项可切、`regress:ui` 扩表后全过；三段互斥；空态只一行提示；进出板块无残留浮层 | 已完成（`d097dc8`） |
| M2 | 数据层与模板种子 | P0 | DB v6 增 `plans` / `planLib`；模板 A / B 种子（C 留锚点不补）；草稿—保存—脏退出契约；备份 / 恢复带 plans（须同时扩 `clearAllData()` 与 `bulkImport()`） | 新建未保存退出不落库；保存后计数 +1；v4→v6 升级后旧谱与记录条数不变；导出→清库→恢复后计划与库条目数一致；旧备份（无 plans）恢复后本机计划不被清空 | 已完成（`d097dc8`） |
| M3 | 编辑页 | P0 | 模块卡收拢、序号按位置、模块设置（改名 / 上移 / 下移 / 删除）、条目弹层、「＋ 添加模块」固定底栏上方 | 连加 6 模块序号连续；收拢行高 44 且为 `N 条 · N / N 分`、箭头是 SVG 不是 `▸`；计划名输入高 44；360 宽底栏两钮同一行；条目时长只能 5 的倍数 | 已完成（`d097dc8`） |
| M4 | 内容库 + 标签规格迁移 | P0 | 底部弹层（90%/最大 400/圆角 18）+ 5 类型方块标签（32/8/11，选中实心）+ 行卡片 + 已加入绿字 + 底部固定新增 + 库管理模式；**同批把书架筛选 `.tag-chip` 迁到同一规格**（`sheet-reader.js` 218–221 行内联 CSS） | 库内新增不动任何计划、库计数 +1；只选中才着色；时长 12 落 10；条目名超过 10 字以 `…` 截断且不压到右侧时长 / BPM；抽屉退出走 `←` 与返回键两条同一路径；**书架筛选条高 32 / 圆角 8 / 字号 11、选中实心、320 宽不溢出、筛选结果行为不变** | 已完成（`d097dc8`） |
| M5 | 我的计划 / 预设计划 / 详情 | P0 | 计划行三段 + 行内删除（二次确认）+ 次按钮「开始」（44/14）；预设计划只 A / B 两张卡，「加入我的计划」去重；只读详情可收拢、底栏「开始」限宽 240 | 模板页只有两张卡、无 C 空壳；同模板不能加两次；详情无编辑入口；删除后计数同步；「开始」44 高、左右留白对称 | 已完成（`d097dc8`） |
| M6 | 开始一趟最小闭环 | P0 | 直接在计划行 / 详情点「开始」进执行台（**不设准备台**）：逐条计时、跳过、完成；记录逐项落 `logs`；随手练独立记一条不带 planId | 跑完一条记录出现在记录页；随手练记录无 plan 关联；中断退出有确认；切 Tab 再回来计时连续 | 已完成（`d097dc8`） |
| M7 | 收口 | P1 | 三视口 × 深浅冒烟、CDP 断言扩表、`npm test` / `npm run check` / `npm run regress:ui`、真机自检、文档回填、dev 包 | 门禁全绿、0 控制台错误、dev 包真机可用 | 进行中 |
| M8 | 真机验收整改（13 条） | P0 | 计划图标回旧版、三段选中实心、底栏去分隔细线、条目右列右对齐、性质两互斥勾选、时长步进、BPM 双框联动、内容库 80% + 标题/按钮、新建起步二选一 | 深浅两档断言全绿；点库底部「新增内容」被弹窗遮住；编辑条目显示「编辑条目 / 保存」；新建默认零模块 | 已完成（`7085967` / `b470b4e`） |
| M9 | 真机复验整改（10 条 + 复验 7 条） | P0 | 行内按钮对齐记录页、三段与卡片层级、随手练卡与底栏、条目弹窗头部返回、BPM 空值落「谱面」、计划标题点击才编辑、行动作统一绿、删 `--primary-dim` | 深浅两档断言全绿；标题默认无框且失焦即退；随手练结束任何时刻可点；行动作绿实心、行内与弹窗保存绿字透底 | 已完成（`0aa546d` / `772b549`） |

> 规则：一行一个可独立验收的任务；验收写成可观察现象或可跑断言；完成即在状态列写「已完成」并附提交 hash。

## 本档拍板记录（2026-12-24）

三条待定事项当轮定下，后续不再反复：

1. **准备台不做** —— M6 从「开始」直接进执行台，单段计时，结束回首页 + toast 汇总，进度不回退。
2. **内容库不进云同步** —— `js/services/storage/sync-state.js` 与 `js/components/cloud-sync.js` **一行不改**，`getLocalChangeStamp()` 不纳入 `plans` / `planLib`。将来要同步，先改这两处再谈。
3. **模板 C 不补** —— 预设计划只有 A、B 两张卡，C 只在 `templates.js` 留锚点注释。
4. **备份要能带走计划（M2 范围，不是新增功能）** —— 现状：`dbService.clearAllData()` 只清 `scores` / `logs` / `assets` 三张表（`db.js` 第 332–335 行硬编码这三张），`bulkImport(scores, logs)` 也只写这两张。所以两种做法要分清：**不扩这两处**，旧备份恢复时计划天然不受影响（但也永远备份不进去）；**要备份带走计划**，就必须把 `plans` / `planLib` 加进 `clearAllData()` 与 `bulkImport()`，并把 `BACKUP_SCHEMA` 3 → 4。本档按后者做：导出 / 恢复 / 统计三处带表，`bulkImport` 增第三、四参数，旧备份（schema 3，无 plans）走「不清 plans、不写 plans」分支并提示。

## 本档口径

1. **原型是规格，不是成品**：`lab/plan-v4-lab/index.html` 只当视觉与交互的对照物——布局、文案、间距、按钮宽度以它为准，有疑问回原型截图核对，不自行发挥。**落地是在 `js/components/plan.js` 里用项目原生的 customElement 重写一遍**，不是把那个 html 搬进产品。明确禁止：iframe 包一层、把原型 html 整份丢进 `www/` 或 `js/`、`<link>` 引入原型自己的 `<style>`、`<script>` 引原型脚本、把原型 `:root` 变量整套复制进 `layout.css`（只按 §5 映射表取**值**，写进产品既有 token）。
2. **原型的 79 条 CDP 断言不进口**：那是跑在 `lab` 文件上的脚本（headless Edge、端口 9423、`localStorage.clear()`），只作“这些行为我验过”的证据。产品侧断言要按同一批现象重写进 `scripts/regress-ui-cdp.mjs` 的 5 Tab 表里，不复用、不拼接。
3. **内容库入口只在首页底部**：主工程顶栏是 logo 栏 + 右上角全局设置，没有 `⋯` 的位置；板块内部页的 `←` 放内容区顶部。
4. **单按钮不撑满**：详情「开始」限宽 **240 居中**（2026-12-24 拍板保留，真机不合再回退）；新建「创建并开始编辑」同为 240。「开始」按**次按钮**做——高 44、圆角 14、字号 14/700、最小宽 72，不用主按钮 46（它不是每屏唯一主操作）。虚线「＋ 添加 / ＋ 添加模块 / ＋ 新增内容」通栏为有意设计。
5. **五个类型标签用方块**（2026-12-24 拍板，规范同改）：高 32、圆角 8、字号 11、`padding: 0 12px`；未选中 `--line-strong` 边 + `--surface-raised` 底 + `--muted` 字，选中为类型色实心 + 对应 `--t-*-on` 前景；热区靠 `::before` 上下外扩 6 补到 44。`--t-*` / `--t-*-on` 是**新增颜色角色**：先在 `layout.css` 补深浅两套 token，再把条目写回 `UI_DESIGN_SPEC` §2.1，最后进 `token-spec.md`；token 落地前组件里不得写死 hex。**`UI_DESIGN_SPEC` 已同步改 6 处**：§2.1 登记类型色角色、§2.2 给底栏 11.5 立例外、§2.3 边距表加「练习计划 16」、§3.1.1 四 Tab → 五 Tab（320 宽断言同改）、§3.2 `.tag-chip` 胶囊改方块、§7 偏差表登记「书架 chip 仍是胶囊」。书架筛选条**并入本档 M4 同批迁移**（2026-12-24 你拍板顺手改）：它在 `js/components/sheet-reader.js` 第 218–221 行的内联 CSS 里，与内容库标签共用一套规格，改这三行即可；不得借机动书架的其它样式或筛选逻辑。
6. **尺寸一律按标准走，不照原型的散值**：输入框高 44 / 圆角 10；分段控件 36（外框 10 / 段内 8）；模块收拢行 44；条目行 48（按选择行，不是列表卡 64）；首页内容库条 44；底部动作区离安全区 ≥12；对话框宽 92vw / 最大 380、圆角 18、内边距 20。原型的 43 / 42 / 34 / 30 / 26 / 圆角 3·4·6·12 一律不沿用。
7. **收拢箭头用内联 SVG**：`chevronRight`，收起朝右、展开转 90°；禁止 `▸` / `▾` 文本三角。字重只用 400 / 600 / 700（原型里的 750 落 700）；字号只用 10 / 11 / 14 / 16 / 20 / 34 / 72（原型的 12 / 15 / 17 / 54 分别落 11 或 13 / 14 / 16 / 34）。
8. **草稿不落库**：`createPlan` 只造内存草稿，保存 / 保存并返回才写；脏退出三选一（保存并返回 / 直接退出 / 取消）。
9. **序号不落库**：只存模块业务名，渲染拼 `模块一 · 热身`；上移 / 下移 / 增删后自动重排。
10. **记录逐项即时写**，`elapsed > 0` 才写，`planId + itemId` 去重；随手练 `planId = null`。
11. **不引入框架、不新增构建步骤、不拆 CSS 文件**（仍单 `css/layout.css`，末尾追加分节）。
12. **不接云同步**：`db.js` 的 `getLocalChangeStamp()`、`sync-state.js`、`cloud-sync.js` 零改动；`plans` / `planLib` 只进本机库与备份文件，不进同步戳。
13. **模板只两条**：`TEMPLATES` 数组长度为 2，模板页按数组长度渲染，不写死三张卡。
14. **底栏字号沿用 11.5**：`archive/0.4.0-plan-m1m5` 那版五个 tab 用的就是现在的 `11.5px / 600`（该分支只加了第 5 个按钮，字号没动），保持不动，不改成 11。

## 技术落点（只列本档会动的）

**M1 入口与骨架**

- `index.html`：`.app-tabbar` 加第 5 个 `.tab-btn`（`data-target="view-plan"`，放「记录」之后，保持前四项顺序）；按钮内需**新画一枚 `.tab-ico`**（21×21、`viewBox 0 0 24 24`、`stroke-width 1.8`、`currentColor`，风格对齐现有四枚线性图标）+ `<span class="tab-label">计划</span>`；`<main>` 加 `<section id="view-plan" class="view-section"><guitar-plan></guitar-plan></section>`。
- `js/main.js`：`loadComponents()` 加 `plan.js`；**`resolveInitialTab()` 不动**。
- `js/components/plan.js`（新建）：`guitar-plan` customElement；监听 `app-tab-changed` 判断是否激活；四视图 + 抽屉 + 弹层在单文件内分节。
- `js/services/ui/ui-layer.js`：抽屉 / 弹层用 `registerLayer({ id, close })` 注册进层栈，物理返回走 `gs-back-request → closeTopLayer`；scope 由 `main.js` 现有的 `setLayerScope(targetId)` 自动跟随（第 35 行）。**不复用 `app-dialog.js`**——它的 `.btn` 是 `flex: 1` 整行、`.btn.confirm` 还被 `check.mjs` 第 83 行盯着，与本档「单按钮限宽 240」和 2×2 四钮布局冲突；`plan.js` 自渲染弹层，但要落同一层栈、走同一个返回键路径。
- `css/layout.css`：`.app-tabbar .tab-btn` **已经是** `flex: 1 1 0; min-width: 0`（第 333–337 行），底栏五等分**不需要改规则**，只需在 320×720 下断言五格不截字（最长的「节拍器」11.5px × 3 字 ≈ 34.5px，格宽约 59px，放得下）；安全区沿用 `.app-tabbar` 现有的 `env(safe-area-inset-bottom)`，**不新造 `--nav-height`**。
- `scripts/regress-ui-cdp.mjs`：**三处都要改**，改漏一处回归必挂——第 31 行 `TABS` 加 `['view-plan', '计划']`；**第 190 行、第 249 行 `nav.length === 4` 的可见性断言改成 5**（分别对应 900 高与 720 高两档）。
- `sw.js`：`ASSETS_TO_CACHE` 是显式清单 → 新增 `js/components/plan.js` 与 `js/services/plan/*` 必须登记，`CACHE_NAME` 的 `-r12` 升 `-r13`，否则覆盖安装命中旧缓存。
- `README.md`：第 65 行「四个 Tab 依次为 乐谱 / 节拍器 / 调音器 / 记录」同批改为五个（加计划），否则文档与 App 不一致。

**M2 数据与模板**

- `js/services/storage/db.js`：`DB_VERSION` 4 → 6（**v5 已被归档废案 `archive/0.4.0-plan-m1m5` 占用且 `plans` 为 autoIncrement、无 `planLib`，故跳号并在升级里先 `deleteObjectStore` 再重建**）；`onupgradeneeded` 里只补建 `plans` / `planLib`（keyPath `id`、**不 autoIncrement**），既有三表不动、**不清库**。
- 新建 `js/services/plan/model.js`（默认五模块、`modLabel`、统计、`clamp5`、id、草稿复制）/ `store.js`（plans + planLib 读写、当前计划、模板去重）/ `templates.js`（**仅 A 14 条 130 分 / B 5 条 50 分**，末尾留 `RESERVED(0.4.1): 模板 C`）/ `library.js`（默认 14 条库种子）。
- `js/services/storage/backup.js`：`buildBackupPayload()` / `restoreBackup()` / `getDataStats()` 带上 `plans` + `planLib`；`js/services/app/version.js` 的 `BACKUP_SCHEMA` 3 → 4。
- `js/services/storage/db.js`：**同步扩两处签名**——`clearAllData()` 的事务表清单加 `PLAN_STORE_NAME` / `PLAN_LIB_STORE_NAME`；`bulkImport(scores, logs)` 增 `plans` / `planLib` 两参并写入。旧备份（schema 3、无 plans 字段）走「不清 plans、不写 plans」分支，恢复后本机计划原样保留。
- **`db.js` 的 `getLocalChangeStamp()`（第 298 行，只遍历 `scores`/`logs`）不改，`sync-state.js` 与 `cloud-sync.js` 也不改**（拍板记录 #2）。注意这个函数在 `db.js` 里，不在 `sync-state.js`。

**M3 编辑页**

- `js/components/plan.js`：`renderEdit` 分节、模块卡收拢（`FOLDED` 按 module id，内存态；箭头用内联 SVG `chevronRight`，收起朝右、展开转 90°）、模块设置弹层（四钮 2×2 等宽等高，各 44 高）、条目弹层（名称 / 类型 / 时长 5 倍数 / BPM / 必做勾选 / 要点 / 书目）、底栏「保存 / 开始」、底栏上方 `addmod-bar`。
- `css/layout.css`：模块收拢行 **44**、条目行 **48**（按选择行）、计划名输入 **44 / 圆角 10**、类型分段 **36**（外框 10 / 段内 8）、弹层 `.acts` 成对按钮 44 等宽、底部动作区 `padding-bottom` 离安全区 ≥12。

**M4 内容库与标签规格迁移**

- `js/components/plan.js`：`renderSheet`（`sheet.moduleId === null` 为库管理模式）、chip 选中态、行卡片、`＋ 新增内容` 固定底部、新增后 `scrollTop = scrollHeight`。
- `css/layout.css`：`--t-*` / `--t-*-on` 深 / 浅各 10 个 token（新增颜色角色，M4 同批补并回填规范）；方块标签 `.chip` 高 32 / 圆角 8 / 字号 11 / `padding 0 12`、`::before` 外扩 6 补热区、`.chip.on` 唯一实心着色规则；条目名 `flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis`；底部弹层宽 90% / 最大 400 / 顶部圆角 18。
- `js/services/plan/library.js`：库 CRUD，与计划条目是**拷贝关系**（库改不回写已加入计划）。
- `js/components/sheet-reader.js`（**只改三行内联 CSS**，第 218–221 行）：`.tag-chip` 由 `height 32 / padding 0 15px / 999px / 13px / 500` 改为 `height 32 / padding 0 12px / 8px / 11px / 600`；`.tag-chip.active` 由 `rgba(--primary-rgb, .20)` 浅底 + 主色边改为**实心 `--primary` + `--on-primary` 字**（对齐内容库标签的选中语言）；`::before` 保持 `top/bottom -6px` 补 44 热区不动。连同第 1776 / 1778 / 1781 / 1789 行的 `.tag-chip` 类名与筛选逻辑**一行不动**。
- `scripts/regress-ui-cdp.mjs`：M4 补两条样式断言——计划页内容库标签与 `view-reader` 书架筛选条各量一次 `height === 32`、`border-radius === 8px`、选中态背景是**实心 token 色**（不是 `rgba(...)` 叠加）；320 宽下两处都不横向溢出。

**M5 三个 tab 与详情**

- `js/components/plan.js`：`planRow`（删除 + **次按钮「开始」44/14**）、`tplRow`（「加入我的计划」/ 绿字「已加入」）、`renderDetail`（只读、无 `⋯`、底栏单「开始」限宽 240）、三选一脏退出弹层。
- `js/services/plan/store.js`：`fromTpl` 去重、`currentId` 单标记。

**M6 执行台**

- 新建 `js/services/plan/run.js`：执行态（当前项 / 开始时间戳 / 已完成项）、时间戳差值计时（不 tick 累加）、落盘恢复位（本期不绑谱可只存内存，但接口留 `saveRunState / loadRunState`）。注意：`createPracticeTimer` 只在 `gp-lite/engine/proto/practice-record.js` 的播放壳 bundle 内，主 App 无副本，本档**自带计时器**，不改 `build-www.mjs` 的 proto 复制清单。
- `js/components/plan.js`：`run` 视图（条目卡、计时、跳过、完成、中断确认）。
- `js/services/storage/db.js`：`addLog()` 传扩展字段（`planId` / `itemId` / `type` / `block`(null) / `source: 'plan'|'quick'`），**不改 logs 表结构**。

**M7 收口**：三视口 × 深浅、`npm test`、`npm run check`、`npm run regress:ui`、真机、文档。

## 边界（不做 / 不碰）

本档只做上面七批；**本轮不做但已留位的功能**（准备台、番茄钟、绑谱跳转、内嵌节拍器、小结回写、六星雷达、练习榜、分享角标、模板 C、随手练选内容、导入导出等）全部登记在 [TASK.md](TASK.md) §4.1，含各自锚点与回来条件，这里不复述。

1. **不碰 `gp-lite/`**：绑谱、抑制自记、播放壳、引擎全部零改动。
2. **不碰既有四板块组件**：`metronome.js` / `tuner.js` / `practice-log.js` 不改；`sheet-reader.js` **只允许改第 218–221 行 `.tag-chip` 的三行内联 CSS**（M4 标签迁移），其余一律不动。
3. **不改默认落点**、不改 `sw.js` 的注册策略，只加缓存清单条目。
4. **不加产品顶栏入口**、不写「退出」文字、不做右上角「退出」与左上角「退出」并存。
5. **不建 `planRuns` 表**、不做周期计划 / 跳过统计 / 周完成率 / 排行榜 / 红点。
6. **不引入前端框架、不新增构建脚本步骤、不拆 CSS 文件、不动 `dist/` 用途**（只放 APK 与 7z）。
7. **不改 `--nav-height` 等全局让位机制**，沿用现状。
8. **不把原型当成品**：不开 iframe、不把 `lab/plan-v4-lab/index.html`（或它的 CSS / JS 片段）整份搬进 `www/`、`js/`、`css/`；原型文件长期留在 `lab/`，只作对照。界面一律在 `js/components/plan.js` 用原生 customElement + 产品 token 重写。

## 回归与发布口径

- **门禁顺序**：`npm test` → `npm run check`（脚本会 walk 所有 js，新文件自动纳入）→ `npm run regress:ui`（**先扩到 5 Tab**，否则必挂）→ 三视口冒烟。
- **UI 回归分层**：小修按「四抽一」只跑 `360×900 / deep`；**本档触及底栏、新增 Tab、主题 token、DB 升级、备份恢复 → 必须两组**（`320×720` + `360×900`）× 深 / 浅，并核对五项底栏不截字、不横向溢出。
- **书架页不掉队**：因 M4 迁了书架筛选条，两档回归都要**打开乐谱页量筛选条**（高 32 / 圆角 8 / 字号 11 / 选中实心 / 320 宽不溢出），并确认筛选结果与「全部」复位行为不变——不许只在计划页量。
- **三视口冒烟**：360×800（窄）/ 393×873（常规）/ 838×358（横屏，列表限宽居中、不溢出；不做双列版式）。
- **数据安全**：DB v4 → v6 升级后（跑过废案 dev 包的机器要从 v5 重建 plans） `scores` / `logs` / `assets` 条数必须不变；旧备份（`BACKUP_SCHEMA 3`，无 plans）恢复不得清空本机计划。
- **真机**：每批完成告知你 → 装机自检 → 明确交还；**正式版号必须你本人真机验收后才可改**，助手 ADB 验收不算。
- **提交**：一批做完就 `git commit` + `push dev`，不攒批量；文档改动与代码改动同批提交，提交前 `git status --short` 确认基线仍是 `5ae928c`（除本档自己的改动）。
- **打包**：不主动出 APK，只在你说「出包」时构建；`dist/` 只放 APK 与 7z。
- **版本**：`0.4.0` / `versionCode 166` 构建前锁定；代码只进 dev，发版走 [VERSIONING.md](docs/Standard/VERSIONING.md) 与 [TASK.md](TASK.md) §9 协作约定。
- **文档同步清单**：`README.md`（Tab 数量、目录、快速上手、截图）/ `TASK.md` §4 / `CHANGELOG.md`（新增·修复·变更三段）/ `docs/Standard/VERSIONING.md`（DB v6 + `BACKUP_SCHEMA 4`）/ `docs/Standard/UI_DESIGN_SPEC.md`（M4 补 token 后回填 §2.1 类型色实际色值；五 Tab 与 chip 方块随 0.4.0 真机验收后推进 App 基线）/ `docs/Standard/palette/token-spec.md`（新增 `--t-*` 10 对）/ `scripts/regress-ui-cdp.mjs` / `sw.js`。
- **归档**：本档收口后归档为 `docs/archive/0.4.X/CURRENT_TASK-0.3.14-dev-plan-s1.md`（文件名版本位取**基线** `0.3.14`，与 `CURRENT_TASK-0.3.13-dev-ui-tightening` 同一规则；目标版本 `0.4.0` 只写在头部字段）。

## 执行记录

### M1 板块入口与视图骨架

- `index.html` 底栏补第 5 项（checklist 图标，`viewBox 24`、`stroke-width 1.8`）+ `<section id="view-plan"><guitar-plan>`；`main.js` 懒加载 `plan.js`，失败只 `console.error`。
- `sw.js` 缓存名 `-r13`、登记 6 个新文件；`regress-ui-cdp.mjs` 的 `TABS` / `nav.length` 一并改 5，`freshLoad` 加二次 reload（旧 SW cache-first 会把上一版 js 喂给首屏）。
- 视口：320×720 与 360×900 深浅四组底栏 5 项全可见、无横向溢出。

### M2 数据层与模板种子

- `DB_VERSION` **4 → 6**（不是 5）：归档废案 `archive/0.4.0-plan-m1m5` 已把 v5 用成 `plans autoIncrement` 且无 `planLib`，不跳号就永不触发 upgrade。升级里对「有 plans 无 planLib」的旧痕迹先 `deleteObjectStore('plans')` 再重建。
- `backup.js` 导出/统计带 `plans` + `planLib`，`BACKUP_SCHEMA 4`；恢复按 schema 分流：有 plans 全清 + 全量导入，无 plans 只清三表、**不动本机计划**。`clearAllData({includePlans})` 与 `bulkImport(..., plans, planLib)` 同批扩参。
- 落库时机：新建只在内存草稿，保存才 `putPlan`；「加入我的计划」直接写库但不抢 current（修掉了「新建未保存就留下一条『新计划』」）。

### M3 编辑页

- 模块卡整块点击收拢（44 高，箭头收起朝右、展开转 90°），模块名/序号分离：数据只存业务名，序号渲染时按位置生成；模块设置四钮 2×2，首/末位自动禁用上移/下移。
- 条目行 48 高 + 细分隔线；名称原按 10 字硬截（`max-width:10em`），M8 改为按列宽自适应；「＋ 添加」虚线在模块内，`＋ 添加模块` 固定在保存/开始上方。
- 脏返回两级三选一：保存并返回整行主色，下排两钮等宽（实测 139/139）。

### M4 内容库 + 标签规格迁移

- 抽屉底部弹层 90%/最大 400/顶部圆角 18，**高度固定**（原 `max-height` 自适应会让筛选到 1 条时抽屉抽缩跳动；先 76%，M8 提到 80%）；容器内行卡片 + 底部固定「＋ 新增内容」。
- 5 类型方块标签 32/8/11/`padding 0 12`，**只有选中才显实心类型色**（未选中中性灰字灰边）；`--t-*` 深浅各 10 个 token 进 `layout.css`。
- 书架筛选 `.tag-chip`（`sheet-reader.js` 218–219 行）同批迁到 32/8/11 方块 + 实心选中；书架页回归同档量过。
- 新增条目：时长只能 5 的倍数（`clamp5`，实测填 7 → 存 5）；「性质」原为单个自绘圆勾按钮、文案随状态在「必做 / 选做」间切换，M8 改为两个互斥原生勾选。

### M5 我的计划 / 预设计划 / 详情

- 行卡片右侧只留「删除」（红字透底）+ 次按钮「开始」（44/72 最小宽），点整行进编辑页；删除走行内二次确认。
- 预设计划只有 A/B 两张卡，行上只有「加入我的计划」，重复加入被拦并变绿字「已加入」；点卡进只读详情，底栏单「开始」限宽 240 居中。
- 踩坑：`.btn.text.danger` 只写了 `color`，被同特异性的 `.btn.danger` 用 `background: var(--danger)` 抢走底色 → 首页出现「红底红字看不见的删除」。修法是文字变体显式 `background: transparent; border: 0`。

### M6 开始一趟最小闭环

- 从行 / 详情「开始」直接进执行台（无准备台）：`00:00` 大字 + 进度 `N / 总`、模块名、条目名、`时长 · BPM`，跳过 / 完成两钮；计时用 `setInterval 250ms` 只改 `[data-clock]`。
- 完成写 `addLog`（带 `planId` / `itemId` / `type` / `source:'plan'`）并 `dispatch('log-updated')`；实测完成一条后记录页出现该条；随手练 <60s 不记，独立写一条无 plan 关联。
- 修：随手练 `00:00` 时「结束」可点 → 未计时加 `disabled`。

### M7 收口

- `node scripts/check.mjs`：版本一致、53 个 JS 全在 SW 清单、样式门禁 0 违规（豁免仍 4 条）。
- `node scripts/regress-ui-cdp.mjs`：**0 failure / 0 runtime-error**，计划板块 24 条断言 + 320×720 / 360×900 深浅五 Tab 边界全绿。`CLEAN_FN` 同批改为连 `planLib` 一起清（否则「内容库 14 条」「我的计划为空」两条断言跨轮不可重复）。
- 额外脚本核对（不入门禁）：加模块 → 入条目 → 脏返回三选一 → 执行台完成/跳过 → 记录落库 → 内容库增删 → 浅色主题，13 条断言全过、0 报错。
- 同批回填：`README.md` 改「五个 Tab」并把计划页一句写进快速上手；`UI_DESIGN_SPEC.md` §3.6 / §4.4 补「底部叠动作条的页面 Toast 让位 196」「列表型弹层高度固定」，§3.2 与 §7 的书架 chip 行改「已迁移（待 0.4.0 真机验收后关闭）」；`docs/plan` 口径的 DB v5 表述改 v6 并写明跳号原因。
- 遗留（转下轮）：真机自检与 dev 包待你说「出包」再做；计划板块的执行台 / 随手练、内容库增删目前只在核对脚本里跑过，未进 `regress:ui` 断言表。

### M8 真机验收整改（13 条）

- **图标**：底栏第 5 项换回旧版日历+勾 SVG（取自 `archive/0.4.0-plan-m1m5` 的 `index.html`）。
- **三段切换**：`.seg-btn.on` 从 `--surface-raised` + 阴影改 `--primary` 实心 + `--on-primary` 字。
- **底部分隔线**：`.bottom` 去掉 `border-top`（随手练 / 详情 / 编辑 / 执行台四处一处定义，全去）。
- **随手练按钮**：开始/继续 = `.btn.primary` 实心，暂停 = 新增 `.btn.dim`（`--primary-dim` 同色相深一档实心，深浅各一枚 token），结束保持 ghost。
- **行内「开始」**：`.btn.act` 由描边改 primary 实心（44 / 最小宽 72 / 圆角 14）。
- **条目行**：名称去掉 `max-width:10em` 硬上限（按列宽自适应、真放不下才省略）；时长 + BPM 收进 `.it-right` 固定最小宽 64 的右列整体右对齐；「选做」标记移到名称与右列之间，右列始终贴右。内容库 `.lib-name`、计划行 `.row-name .nm` 同批去掉 10em。
- **性质**：改两个互斥勾选（原生 `input[type=checkbox]` 20×20、`accent-color: --primary`、44 行高，样式对齐节拍器「启用 Swing」的 `.check-row`），并把该行上移到「板块」之后保证首屏可见；数据仍只用一个 `must` 布尔。
- **时长**：输入框内右侧 `.step-col` 上下步进（±5，夹 5–120，到界自动 `disabled`），隐藏原生 spinner。
- **BPM**：拆两个框中间「–」；左格填值后右格 placeholder 跟随（只改 placeholder、不重绘以保住焦点），保存时 `bpmText()` 合并：只填一格或两格相同存单值，不同存 `起-止`；读入用 `splitBpm()`，三档旧值 `70-80-90` 只取最小与最大。
- **内容库**：`.sheet` 定高 76% → **80%**；层级重排 `.scrim` 20 / 弹窗遮罩 `.scrim-over` 26 / `.dlg` 28（原来弹窗遮罩 0 < 抽屉 24，点库底部「＋ 新增内容」会穿透成新增条目）。
- **条目弹窗**：`isEdit` 改 `itemId || libId`（内容库编辑原来显示「新增条目」）；主按钮统一「保存」。
- **新建**：计划名下方加起步二选一（全新 · 0 模块 / 5 个空模块，默认全新），按钮文案「创建并开始编辑」收成「创建」+ 限宽 240；`mkPlan(name, modDefs)` 改为显式传数组即按传入的来（空数组 = 零模块）。
- **回归**：`regress-ui-cdp.mjs` 计划段加 8 条断言（三段实心、起步二选一、默认零模块、底栏 `border-top=0`、`.it-right` 成组、`.it-name` max-width none、库内编辑标题/按钮、两互斥勾选、步进 2 个、BPM 2 框带短横、`Input.dispatchMouseEvent` 真实坐标点击验证遮罩挡住库底新增）；`planAct` 后新增 `tapAt()`（`.click()` 绕过命中测试，测不出层级）。门禁 + 两组回归 **0 failure / 0 runtime-error**。
- **M8-补（2026-12-24 用户裁决）**：① 内容库定高 80% 后筛选到只剩一两条**保留留白**，不按条数收高度；② 存量 BPM 三档值**清洗一遍**——`model.js` 新增 `normBpm`（3 段及以上收敛成「最小-最大」，单值 / 两段 / 「谱面」/ 空串原样、幂等），`loadPlans` 与 `listLibrary` 读出来即写回 `plans` / `planLib`（存量计划、内容库、导入备份都覆盖，每次启动幂等无副作用）；模板与 SEED 的 `70-80-90` 直接改 `70-90`；补 `tests/plan-bpm.test.mjs` 4 条断言。验证：注入 `70-80-90` 脏数据后重新加载，条目行显示 `5′ 70-90`，IDB 回读 `planBpm=70-90`、`libBpm=60-80`。提交 `b470b4e`。

### M9 真机复验整改（10 条）

用户看完第一轮 dev 包后给的 10 条意见，先整理成整改办法 + 4 个待拍板项（`1 照做 / 2 可以 / 3 按建议 / 4 居中 / 5 删 token`），裁决后再动代码。

- **行内按钮**：`.btn.text.danger` 对齐记录页 `.btn-del`（透明底、`--danger-text`、12/700、最小宽 44、`padding 0 4`）；新增 `.btn.act`（12/700、36 高、最小宽 56、圆角 10，`::after` 外扩 4 补 44 热区），删掉 `.btn.dim`。
- **语义键配色**：新增 `.btn.play`（深 `--primary` / 浅 `--success`，46/16/700）与 `.btn.stop`（`--danger` + `--on-danger`），用于计划行内「开始」、随手练开始/继续/暂停、编辑页与只读详情页「开始」；记录为 GP-lite 播放/停止键的取色例外。**（复验后改为深浅一律绿、行内改绿字透底，见 M9-补）**
- **限宽层级**：`.seg` 300 居中（原来撑满 720 宽屏），`.row-card` 左右各 16（比 seg 窄一档），`.quick-card` 与行卡同宽，`.new-body .fld` / `.start-opt` 296，`.cta-row .btn` 240 → 220，内容库 `.lib-entry` 左右 32。
- **底部按钮栏**：`.bottom.tight` 居中、两钮各 132；编辑页底栏与随手练、详情共用的 `border-top` 已在上轮删净，本轮确认三处都无细线。
- **计划标题**：常驻 input 改 `.name-view`（44 高、无框无底、16/700、省略号），点 `data-act="name-edit"` 才渲染 input 并聚焦光标落尾；失焦或回车退出——**只把输入框换回文本按钮、不整页重绘**（避免 focusout 抢在 click 之前把按钮替换掉），随后补一次 `setTimeout(0)` 刷新同步底栏状态。
- **条目弹窗**：头部改 `.dlg-head.bar`（`‹` 图标钮 `data-act="dlg-cancel"` + `.dlg-title`），底部去掉「取消」只留「删除」（编辑态，红字）/「保存」；`.dlg-row` 并排钮各 120 居中、单列主钮 200 居中。BPM 左格占位「起」、右格空时跟随左格、都空则「止」，保存时双空 → `bpmText() || '谱面'`。
- **删死 token**：`layout.css` 深浅两处 `--primary-dim` + 注释、`gp-lite/player.html` 同步副本 4 行、`UI_DESIGN_SPEC.md` §2.1 表行一并删除。
- **规范回填**：`UI_DESIGN_SPEC.md` 新增「播放/停止语义键取色例外」「行内动作按钮规格」「限宽容器与层级」「弹窗动作区」四条，均为 2026-12-24 定稿。
- **回归**：计划段断言同批改写——三段 300 居中、行卡窄于三段、行内开始 12/36 且填充取 `--primary`（浅色取 `--success`）、行内删除三项比对 `--danger-text`、标题点开才出输入框且失焦回文本（headless 无窗口焦点时原生 `blur()` 不派发 focusout，脚本补一发合成 `focusout` 走同一分支并标注）、弹窗头部 ‹ 与底部无取消、弹窗删除红字、BPM 双空占位「起/止」且保存后条目显示「谱面」；遮罩命中测试挪到保存之后重开弹窗再做。门禁 + `npm test` 277 条 + 深浅两组回归 **0 failure / 0 runtime-error**。

#### M9-补（第二轮真机复验，2026-12-24）

- **三段回顶宽**：`.seg` 去掉 300 限宽与居中，恢复撑满内容区（360 屏 328）；只保留各段内的计划条目卡、新建表单、起步二选一窄一档（296）。
- **随手练卡**：与三段同级同宽（328），高度压到 48（padding 6/16 + 图标 32），说明小字「不绑计划 · 只记一条」移到「随手练」右侧同一行（11px muted）。
- **随手练「结束」点不动（bug）**：根因是按钮 `disabled` 按 render 时刻的秒数算，而计时 tick 只刷 `[data-clock]` 文本 → 开始后按钮一直停在 disabled，只有暂停（触发 render）才解锁。改为结束钮永不禁用，秒数不足 1 分钟时 `finishQuick()` 自己提示不记入。
- **行内「开始」**：`.btn.act` 由实心改 **绿字透底**（`--success` 字色、透明底、12/700、36 高、最小宽 56），删除仍红字。
- **弹窗「保存」**：改 `.btn text success`（绿字透底 12/700），删除保持红字；编辑页底部「保存」用 `.btn text success big`（46 高、16/700、透底），「开始」仍绿实心。
- **新建文案**：起步方式「全新 · 0 模块」→「全新」；`.start-opt` 由 flex 改 grid 两等分（`5 个空模块` 不再折行）。
- **BPM「谱面」读入**：`splitBpm` 只取数字段，「谱面」/空串一律按「还没定」→ 编辑时双框留空、占位「起 / 止」；保存双空再写回「谱面」。
- **行动作统一绿（拍板口径「只计划板块」）**：`.btn.play` / 新增 `.btn.go` 一律 `--success` + `--on-success`（深 #6B8E23 / 浅 #506E1B，深浅同规），用于创建、开始、继续、编辑页与只读详情页的开始；暂停仍 `--danger`。其它板块主 CTA 不动。
- **回归**：断言改「三段撑满整宽（vw-32）」「随手练卡同级 328 / 48 高」「行内开始绿字透底比对 `--success`」「创建绿实心」「弹窗保存绿字透底」「结束 0 秒与运行中都可点」「暂停 = `--danger`」，起步默认文案比对「全新」。门禁 + 277 测试 + 深浅两组 **0 failure / 0 runtime-error**。规范 §2.1 四条（行动作绿、行内钮、限宽层级、弹窗动作区）同批回填。

#### M9-补2（2026-12-24 截图复核反馈）

- **起步方式等宽**：`.start-opt` 由 `max-width` + `margin auto` 改 `width: 100% + max-width 296`（grid 块级 + 自动外边距会收缩到内容宽，实测 184）；两格与计划名输入框对齐，同为 296。
- **删说明小字**：「模块名、顺序、增删都在编辑页里改；序号跟着位置自动变」整行去掉。
- **行动作键再收一档**：`.btn.play` / `.btn.go` 由绿实心改**绿字透底**（创建、开始、继续、编辑页与详情开始全部如此），尺寸字号不变；暂停仍 `--danger` 实心。
- **保存不收绿**：条目弹窗与编辑页底部「保存」改 `.btn.text.big`——透明底 + 字色保持正文 `--txt`（46 高 16/700），不再用绿。
- **回归**：新增「起步二选一与计划名同宽」「新建页无说明小字」「创建/编辑页开始/详情开始 = 绿字透底」「弹窗与编辑页保存 = 透底 + 正文色」断言。门禁 + 深浅两组 **0 failure / 0 runtime-error**。规范三条同批改写。

#### M9-补3（2026-12-24 弹窗字号统一）

- **删除与保存同档**：`.dlg-row .btn.text.danger` 追加 `font-size: 16px`，弹窗底部并排的「删除 / 保存」字号字重高度统一为 16/700、46 高、透明底；「删除」仍是 `--danger-text`、「保存」仍是 `--txt`。行内（计划条目行、内容库行）的红字删除保持 12/700 不动。
- **回归**：弹窗断言改「删除字号 === 保存字号 === 16px 且都透明底，删除比对 `--danger-text`」，原「删除 12px」断言替换。
- **规范**：§2.1 弹窗动作区条重写——并排两钮同档 16/700，12/700 小号红字删除只用于单行列表；顺带合并同段一处重复行。
