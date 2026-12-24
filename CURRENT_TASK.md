# CURRENT_TASK-0.3.14-dev-ui-system-s2

- **状态**：U1–U4 **已完成**（2026-12-24），U5 收口进行中（门禁与回归已全绿，待真机验收）。走 **dev 分支**，收口前不进 main、不出正式版号。
- **基线**：`0.3.14` / `versionCode 165`（2026-12-23 发布，tag `v0.3.14` → `fdca629`）；dev 头 = `8bdead0`。
- **目标版本**：`0.4.0` / `versionCode 166`（**构建前锁定**；未过你本人真机验收前一律 dev 号）。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.14-dev-plan-s1.md](docs/archive/0.3.X/CURRENT_TASK-0.3.14-dev-plan-s1.md)（练习计划板块 M1–M9 落地 + 三轮真机整改，已归档）。
- **依据**：UI 事实源 [docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)（§1.2 主角 / §2.2 字号 / §2.3 间距 / §2.4 圆角 / §2.6 控件尺寸 / §2.9 分层归属）；长期边界 [TASK.md](TASK.md) §1、§4、§4.1；版本规则 [docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)。
- **本档由来**：0.4.0 计划板块功能已齐（M1–M9 全绿），但真机整体观感「乱、别扭、没有美感」。逐条量完代码后确认：**不是缺设计标准，是标准里的档位没有落到可执行层**——规范写着「主操作 46 / 次操作 44 / 密集行 36」「圆角按容器绑定不得取中间值」「辅助信息 11/400」，组件却各写一套（`.btn-submit` / `.btn-toggle` / `.btn-del` / `.btn.primary·ghost·act·stop·text·big·dashed·danger`），同一语义在不同页面长四个样子。本档做的是**把规范档位变成 token 与共享角色类，让组件只能引用档位、不能写数值**。

## 本档范围

只做「**档位事实源 + 计划板块对齐**」。计划板块是刚落地的新板块、改动面封闭，先在它身上把机制跑通；其它七个组件本轮**只读不改**，迁移登记到 [TASK.md](TASK.md) §4 作为后续批次。

不做的事（明确）：不改任何色相的值、不动 `gp-lite/`、不动数据层、不重建原生 checkbox、不给其它板块做迁移。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| U1 | 档位事实源（token + 角色类） | P0 | `layout.css` 补控件尺寸/字号/圆角 token（只放变量、不改现有值）；`base-sheet.js` ② 层建按钮角色类（主 / 次 / 文字 / 危险 / 幽灵 / 虚线 / 密集行），数值只取自 token | 同一角色在任意页面 `height`/`border-radius`/`font-size` 三值全等；`check.mjs` 规则 1/2 仍 0 命中；`sw.js` 缓存版本已升档 | 已完成（`aee0942`） |
| U2 | 计划板块微差清零 | P0 | `plan.js` 删掉 10 个自造按钮变体与 `.dlg-acts .btn` 覆盖链，全部改引角色类；行高收敛到 48（裸行）/ 64（卡）两档；辅助字统一一档；区块间距补 24 | 弹窗并排两钮 height/radius/font-size 完全相等；页面内按钮 height 集合 ⊆ {46,44,36}；辅助字无 11/600 混用；卡片间距 12 与配区间距 24 分离 | 已完成（`e7c1d23`） |
| U3 | 强调色层级收敛 | P1 | 按拍板结论把「一屏一个实心强调」落地：`q-ico` 底 / `cur-pill` / `item-add` / `addmod-bar` / `lib-act` / `.btn.text.accent` 六处金色逐一定级或降级；类型色只留 chip 与 dot | 每个视图内实心强调元素 ≤1；金色不再同时出现在「选中块 + 行内文字动作 + 装饰底」三类；类型色不外溢到按钮 | 已完成（`e7c1d23`） |
| U4 | 规范回填 + 门禁固化 | P1 | `UI_DESIGN_SPEC` 按结论改 §2.2 辅助字档、§2.4 角色绑定、§2.6 三档与「每屏一个主操作」；`check.mjs` 加一条「组件层 `.btn` 变体不得写 height/radius/font-size」规则（先告警） | 规范 5 处条目不互相打架、与代码取值一一对应；新规则能报出违反项且存量 0 条 | 已完成（`a1d020b`；规范本地不入库） |
| U5 | 收口 | P1 | 门禁 + `npm test` + 深浅两组 + 三视口冒烟 + 真机自检 + 文档回填 + dev 包 | 门禁全绿、0 runtime error、深浅两档截图逐屏复核、真机可用 | 自检完成（`7f9692b`）：门禁 0 硬失败、277 pass、回归 0 failure；真机待你复核 |
| U6 | 内容库入口同级化 | P1 | 固定底条改「我的计划」列表尾行；撑满 / 48 高 / 圆角 16 / raised 面，标题 14-700、说明 11-400，与随手练、三段同级 | 入口与随手练、三段同宽；高 48；不再固定在底部；只在「我的计划」tab 出现 | 已完成（`c23b608`） |
| U7 | 「脏面」收敛 | P0 | 计划板块页面内卡 / 输入 / 标签填充统一 `--bg1`（与三段同面）+ 1px 边框表达层次；深色 `--surface-raised` 由 #2E2922 收到 #262220（比 bg1 亮 16→9、R-B 差 12→6） | 随手练 / 计划卡 / 模块卡 / 内容库条填充与三段一致；深色屏上不再出现大面积中亮暖褐块 | 已完成（`b05c62b`） |

> 规则：一行一个可独立验收的任务；验收写成可观察现象或可跑断言；完成即在状态列写「已完成」并附提交 hash。

## 待拍板（U1 开工前必须定，一次定完不反复）

| # | 争点 | 现状事实 | 选项 |
| --- | --- | --- | --- |
| A | **一屏唯一实心强调给谁** | 现在同时是「选中态」（三段 / chip 实心金）和「主操作」（原绿色实心，现已改透底）；首页另有 3 处金色半透明底 | ① 给选中态（主操作一律透底）；② 给主操作（选中态改描边 + 文字色）；③ 两者都实心，但把装饰底（`q-ico` / `cur-pill`）全部去掉 |
| B | **三档按钮怎么绑定** | 规范 §2.6 写「主操作 46 / 最小宽 140」，§2.4 写「文字按钮圆角 14」；计划板块实际是主操作 46 宽 220、弹窗并排 120、文字钮 44 圆角 14 与 46 圆角 16 并存 | ① 严格照规范：主 46/16/宽≥140、次 44/14、文字 44/14；② 保留现在「行动作键 46/16」，把规范改成 46/16 并放宽最小宽到 120；③ 按角色拆表（主 46/16/140、弹窗并排 46/16/120 例外、文字 44/14） |
| C | **辅助字降到 400 还是留 600** | 规范 §2.2 写「辅助信息 11/400」；计划板块 12 处辅助字全是 11/600 | ① 照规范降 400（次要信息更弱，可能显糊）；② 规范改 600（保持现状，但同屏 6+ 处半强调仍在）；③ 分两级：真正次要 11/400、计数与单位 11/600 |
| D | **列表行统一成哪种** | 三种并存：模块内条目 48 裸行 + 细线、内容库行 52 卡 + 8 间距、首页计划行 64 卡 + 12 间距 | ① 全部卡片化（统一 64）；② 全裸行 + 细线（统一 48）；③ 保留「首页卡、页内裸行」两档语义，只把内容库行并入裸行（48） |
| E | **深浅 `--primary` 色相是否同族** | 深 #D29C56 暖金色 / 浅 #A83F16 砖红，同一控件两套主题气质完全不同 | ① 本轮不动（换性格、要重验三页外观）；② 统一到暖金一族（浅色版需重新定值 + 对比度校验）；③ 记为 0.4.x 主题色小专项（0.4.0 发布后按需排，不挂到 0.5.0） |

> **2026-12-24 已按推荐一次拍板**（你「先按推荐定，我看后再决定是否要改」）：**A①** 唯一实心强调给选中态、主操作一律透底、装饰底去主色；**B③** 按角色拆表（主 46/16/≥140、弹窗并排 46/16/120 记例外、文字 44/14）；**C③** 辅助字分两级（说明 11/400、计数 11/600）；**D③** 保留「首页卡 / 页内裸行」两档语义，内容库行并入裸行 48；**E①** 深浅 `--primary` 色相本轮不动，**记为 0.4.x 主题色小专项、暂无排期**（不挂到 0.5.0；0.4.0 都还没发，新概念一律不进 0.4.x 以外的版本号）。

## 技术落点（逐批的真实文件与接线点）

**U1**
- `css/layout.css`：`:root` / `html[data-theme="deep"]` / `html[data-theme="light"]` 三段各补一组**控件档位 token**（`--ctl-h-main` / `--ctl-h-sub` / `--ctl-h-row` / `--ctl-h-touch` / `--r-card` / `--r-list` / `--r-input` / `--r-chip`），只放变量、**不改任何既有 token 的值**（§2.9 ① 层规矩）。
- `js/ui/base-sheet.js`：`BASE_CSS_TEXT` 第 3 节（现第 64–80 行 `.btn`）之后追加角色类——`.btn-main` / `.btn-sub` / `.btn-text` / `.btn-danger` / `.btn-ghost` / `.btn-dashed` / `.btn-row`（密集行 36），全部 `var(--ctl-*)` 取值，无裸数值。
- `sw.js`：`CACHE_NAME` 升一档（base-sheet 内容变更必须刷新缓存），`ASSETS_TO_CACHE` 不需新增文件。

**U2**
- `js/components/plan.js`：CSS 常量串第 248–301 行十个按钮变体（`.btn.primary` / `.btn.ghost` / `.btn.act` / `.btn.stop` / `.btn.text` / `.btn.text.danger` / `.btn.text.big` / `.btn.text.accent` / `.btn.dashed` / `.btn.danger`）与第 405–410 行 `.dlg-acts .btn` 覆盖链一并删除，改为角色类；`itemRow` / `lib-row` / `mod-card` 的行高与间距按 D 拍板结论归位；`.row-meta` / `.it-right` / `.mod-sum` / `.lib-meta` / `.q-note` / `.run-prog` / `.run-meta` / `.head-meta` / `.tip` / `.hint` / `.dlg-sub` / `.s-tag` 共 12 处辅助字按 C 拍板统一。
- `scripts/regress-ui-cdp.mjs`：计划段断言加「角色一致性」一组——跨 home / edit / detail / quick 四视图取同名角色元素，比对 `height` / `borderRadius` / `fontSize` 全等；再加「按钮高度白名单」（集合 ⊆ `{46,44,36}`）。

**U3**
- `js/components/plan.js`：`q-ico`（第 72–76 行）、`cur-pill`（111–115）、`item-add`（220–225）、`addmod-bar`（228–233）、`lib-act`（380–382）、`.btn.text.accent`（292）六处按 A 拍板逐一定级。
- `scripts/regress-ui-cdp.mjs`：每个视图统计「实心强调元素数」≤1。

**U4**
- `docs/Standard/UI_DESIGN_SPEC.md`：§2.2 辅助字档、§2.4 圆角按角色绑定表、§2.6 三档与「每屏最多一个主操作」的落地写法、§1.2 主角在各页面的判定口径。
- `scripts/check.mjs`：规则 3（新）——组件 CSS 模板串内 `.btn*` 选择器出现 `height` / `border-radius` / `font-size` 即告警（先 `STYLE_BTN_LITERAL_STRICT = false`，存量清零后再转硬失败）。

**明确不动**（本档一行不改）：`js/main.js` 的 `resolveInitialTab()`、`js/services/storage/db.js`、`backup.js`、`sync-state.js`、`js/components/cloud-sync.js`、`gp-lite/`（含 `player.html` / `editor.html` 的 token 同步副本）、`practice-log.js`、`sheet-reader.js`、`metronome.js`、`tuner.js`、`settings.js`、`share-preview.js`、`share-bg-crop.js`、`app-dialog.js`。

## 边界

- **只计划板块迁移**：其它七个组件保留各自的 `.btn-*` 写法，不因 U1 存在角色类而被动改（§2.9 ③ 层允许存量不一致，迁移另批）。
- **不改色值**：`--primary` / `--success` / `--danger` / `--t-*` / `--line*` / `--surface*` 一律不动；E 若选 ② 需单开色值批次并做对比度复核，不混在本档。
- **不重建控件**：性质行原生 checkbox、`.num-fld` 步进、`bpm-fld` 双框保持结构，只对齐尺寸与字重。
- **不引入框架、不拆 CSS、不加构建步骤**；样式仍走 `adoptBase` 两层注入。
- **不动行为**：本档只动样式与断言，不改任何数据契约、跳转逻辑、计时逻辑；回归通过标准是「行为断言一条不变，样式断言新增」。

## 回归与发布口径

- 顺序：`node scripts/check.mjs` → `npm test`（当前 277 条）→ `node scripts/regress-ui-cdp.mjs`（深浅两组 × 360×900 + 320×720）。
- 本档**触及 token 与 base-sheet**，属高风险面：**必须深浅两组全跑，不允许四抽一**；涉及底栏或安全区时补跑 320 宽。
- 每批完成立即推 dev（不攒批）；**不主动出 APK**，只在你说「出包」时构建；工作区脏即先 `git restore` 纯格式差异再出包（本次已踩过一次 `-dirty`）。
- 版本号：`0.4.0` 只在**你本人真机验收通过后**才改；未验收前 `package.json` 保持 `0.3.14`，dev 包 `versionName` 带 `-dev.<时间>` 后缀。
- 文档：每批改完同批回填本档「执行记录」+ 规范对应条目；纯文档提交单独一条。

## 依据：本次量化诊断（口径来源）

- 弹窗并排「删除」44/14 与「保存」46/16：**逐层覆盖导致的两个模子并存**（`.btn.text.big` 0-3-0 压过 `.dlg-acts .btn` 0-2-0）。
- 按钮族三套并存：高度 36 / 44 / 46，圆角 10 / 14 / 16，字号 12 / 14 / 16；宽度一串 44 / 56 / 120 / 132 / 200 / 220 / 240 / 296 / 328 全部手调。
- 「开始」四种长相：行内 12/700 36 高 56 宽；详情 16/700 240 宽；随手练 16/700 132 宽；编辑页 16/700。
- 列表行三种：48 裸行 + 细线 / 52 卡 + 8 / 64 卡 + 12。
- 辅助字 11/600 同屏 6+ 处；规范要求 11/400。
- 区块间距只有 12 / 16，缺规范 §2.3 的 24 档，页内没有节拍。
- 首页底部三重堆叠（库条 44+12 + 动作区 46+20 + 底栏 56+）≈150px 不可滚 → **已由 U6 解决**（库条移出底部、改为列表尾行）。

## 执行记录

### U1 档位事实源（`aee0942`）

- `css/layout.css` 在跨主题固定区新增一组档位 token：`--ctl-h-main 46` / `--ctl-h-sub 44` / `--ctl-h-row 36`、`--r-card 16` / `--r-list 14` / `--r-input 10` / `--r-chip 8`、`--fs-main 16` / `--fs-sub 14` / `--fs-row 12` / `--fs-aux 11` / `--fs-micro 10`。尺寸与色相无关，故放 `:root` 一处、不分深浅两套；既有 token 一个未动。
- `js/ui/base-sheet.js` 在 `.btn` 基线后新增「3b 按钮角色层」：尺寸角色 `.btn-main` / `.btn-sub` / `.btn-text` / `.btn-row`（`.btn-row::after` 外扩 `-4px 0` 补 44 热区）、颜色角色 `.tone-solid` / `.tone-go` / `.tone-danger` / `.tone-quiet` / `.tone-quiet-danger` / `.tone-ghost` / `.tone-dashed`。全部 `var(--ctl-*)` 取值，无裸数值。
- `sw.js` `CACHE_NAME` 升 `-r14`（base-sheet 与 layout.css 内容变更必须刷缓存）；门禁规则 1/2 仍 0 命中。

### U2 计划板块微差清零（`e7c1d23`）

- **删 10 个自造变体**：`.btn.primary` / `.ghost` / `.act` / `.stop` / `.text` / `.text.danger` / `.text.big` / `.text.accent` / `.dashed` / `.danger` 整块删除，连同 `.dlg-row .btn.text.danger`（字号补丁）与 `.dlg-acts .btn{44/14}` / `.dlg-acts .btn.primary,.ghost{44/14}` 两条覆盖链——**弹窗两钮「44/14 vs 46/16」并存的根因就是这两条压过了 `.btn.text.big`**。组件层只留宽度分配（220 / 240 / 132 / 120 / 200）与主按钮暖色投影一处。
- **23 处按钮改引角色类**：行内删除/开始 → `btn-row row-act tone-quiet-danger` / `tone-go`（36/8/12，最小宽 56）；创建、开始、继续、详情开始 → `btn-main tone-go`；保存 → `btn-main tone-quiet`；暂停、删除确认、结束 → `btn-main tone-danger`；完成 → `btn-main tone-solid`；取消/退出/跳过/结束（无破坏语义） → `btn-main tone-ghost`；模块设置四钮 → `btn-sub tone-ghost` / `tone-solid`；虚线新增 → `btn-sub tone-dashed`；条目弹窗删除 → `btn-main tone-quiet-danger`。
- **行高两档**：`.lib-row` 由「52 卡片 + 8 间距」改 **48 裸行 + 底细线**（`border-bottom`、最后一行去线），与模块内 `.item` 同形态；`.row-card` 64 卡不动。
- **辅助字分级**：说明类 `q-note` / `head-meta` / `tip` / `hint` / `dlg-sub` / `s-tag` / `run-req` 降 **11/400**；计数类 `row-meta` / `mod-sum` / `it-right` / `lib-meta` / `run-prog` / `run-meta` 保持 11/600。
- **间距**：`.seg` 下边距 12 → **24**，`.cta-row` 上边距 20 → **24**，与卡片间 12 拉开层级。
- **回归**：新增三条断言——「首页按钮高度只取 46/44/36 三档」「圆角只取 16/14/8」「说明类辅助字 11/400」；并把弹窗断言补成「两钮同一模子（高 46/46、圆角 16/16）」。

### U3 强调色层级收敛（`e7c1d23`）

- `q-ico`：`rgba(primary,.14)` 金底 → `--surface-sunken` 中性底 + `--muted` 图标。
- `cur-pill`：「当前」角标金色半透明底 → 透明底 + `--line-strong` 1px 描边 + `--muted` 字。
- `item-add` / `addmod-bar`：虚线新增钮由 `--primary` 字降 `--muted`。
- `lib-act`：行尾「调整/编辑」由 `--primary` 14/700 降 `--muted` 14/600（「已加入」保留绿字）。
- `.btn.text.accent` 随变体删除一并退场；「加入我的计划」改 `tone-quiet`。
- 结果：首页只剩「三段选中」一处实心暖金，动作类强调收敛到绿（开始/创建）与红（删除/暂停）两个语义色。

### U4 规范回填 + 门禁固化（`a1d020b`；规范本地不入库）

- `UI_DESIGN_SPEC`：§1.2 增「落地判定」——一屏实心强调只给选中态或唯一主操作之一，装饰底一律不用主色，验收用「同视图实心强调 ≤1」；§2.2 辅助信息拆「说明 11/400 / 计数 11/600」两档并写明禁止整屏压 600；§2.4 增「按钮圆角按角色绑定（16 / 14 / 8）」；§4.1 增「角色层实现」段（类名、档位、组合写法、组件禁写 height/radius/font-size）；§2.9 增规则 3 说明。
- `scripts/check.mjs` 新增规则 3：扫组件 CSS 以 `.btn` 起头的选择器块，体内出现 `height` / `border-radius` / `font-size` 记一条，`/* base-override */` 豁免、`min-width` 不算；`STYLE_BTN_LITERAL_STRICT = false` 先告警。当前输出：**计划板块 0 处，其余组件 5 处存量**（`tuner.js` `.btn-toggle`、`practice-log.js` `.btn-del` 等），迁移完再转硬失败。

### U5 收口

- 门禁：规则 1/2 硬失败 0 命中、规则 3 告警 5 处存量（计划板块 0）；`npm test` 277 pass / 0 fail；`regress-ui-cdp` 深浅两组 + 320 边界 **0 failure / 0 runtime-error**；截图 r1–r13 复核（首页主色只剩选中、内容库裸行、弹窗两钮同模、浅色同步）。

### U6 内容库入口同级化（`c23b608`）

- **位置**：删掉 `homeHTML` 里的固定底条目，抽出 `libEntryHTML()` 拼在 `minePanel()` 末尾（空态也显示），只在「我的计划」tab 出现——切到「预设计划 / 新建」时不可见，因为内容库只服务我的计划。
- **尺寸同级**：高 44 → **48**，左右 `margin 32` → **0（撑满）**，圆角 14 → **16（`--r-card`）**，面 `--surface` → **`--surface-raised`**（与随手练同面），内边距 `0 12` → `6 16`。
- **字重同级**：`.li-name` 14/600 → `--fs-sub` **700**（同随手练标题）；`.li-count` 11/600 → `--fs-aux` **400**（说明类，按 C③ 计数/说明分级）。
- **连带**：底部固定条消失，首页底部堆叠从「库条 44+12 + 底栏」降到只剩底栏；回归脚本 `libH===44` 断言改 48，并在点开抽屉前显式回切 mine tab（入口现在不在三个 tab 都出现）；`sw.js` r15。

### U7 「脏面」收敛（`b05c62b`）

- **根因**：深色主题 `--surface-raised` 为 `#2E2922`，比 `--bg1 #1E1B18` 亮 16 且 R-B 差 12（偏褐），大面积填充时发"土/脏"；浅色主题该 token 本就是 `#FDFBF6` = bg1，所以问题只在深色。
- **计划板块两件**：(1) 7 处 `background: var(--surface-raised)` 全改 `var(--bg1)`——`quick-card` / `row-card` / `opt-btn` / `lib-entry` / `mod-card` / 输入框 `.txt-in` / 类型标签 `.chip`；(2) 层次改由 1px `--line` 边框承担，与三段同面。
- **全站一件**：`--surface-raised` 收到 `#262220`（亮差 16→9、R-B 差 12→6），其余 7 个组件的 81 处引用不逐个改、随 token 一起变干净。
- 实测：回归 0 failure / 0 runtime-error；r6 / r7 截图上首页三块与三段同面、模块卡不再发褐。
- **取舍（2026-12-24 已定，按方案 2）**：填色近背景后层次全靠边框，深色低对比下卡片边界偏弱，故把计划板块的块级描边由 `--line`（#352F27）提到 `--line-strong`（#4E4536）——`quick-card` / `.seg` / `row-card` / `lib-entry` / `mod-card` 五处同档；卡内分隔线（`.item` / `.lib-row` / `.mod-body` 顶线 / `.sheet-foot` 顶线 / 步进钮）**不动**，保持浅线避免列表看起来像网格。

