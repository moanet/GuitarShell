# CURRENT_TASK-0.3.14-dev-ui-system-s2

- **状态**：**未开工**。先定口径（§待拍板 5 条），拍板后才动代码。走 **dev 分支**，收口前不进 main、不出正式版号。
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
| U1 | 档位事实源（token + 角色类） | P0 | `layout.css` 补控件尺寸/字号/圆角 token（只放变量、不改现有值）；`base-sheet.js` ② 层建按钮角色类（主 / 次 / 文字 / 危险 / 幽灵 / 虚线 / 密集行），数值只取自 token | 同一角色在任意页面 `height`/`border-radius`/`font-size` 三值全等；`check.mjs` 规则 1/2 仍 0 命中；`sw.js` 缓存版本已升档 | 待开工（待 §待拍板） |
| U2 | 计划板块微差清零 | P0 | `plan.js` 删掉 10 个自造按钮变体与 `.dlg-acts .btn` 覆盖链，全部改引角色类；行高收敛到 48（裸行）/ 64（卡）两档；辅助字统一一档；区块间距补 24 | 弹窗并排两钮 height/radius/font-size 完全相等；页面内按钮 height 集合 ⊆ {46,44,36}；辅助字无 11/600 混用；卡片间距 12 与配区间距 24 分离 | 待开工 |
| U3 | 强调色层级收敛 | P1 | 按拍板结论把「一屏一个实心强调」落地：`q-ico` 底 / `cur-pill` / `item-add` / `addmod-bar` / `lib-act` / `.btn.text.accent` 六处金色逐一定级或降级；类型色只留 chip 与 dot | 每个视图内实心强调元素 ≤1；金色不再同时出现在「选中块 + 行内文字动作 + 装饰底」三类；类型色不外溢到按钮 | 待开工 |
| U4 | 规范回填 + 门禁固化 | P1 | `UI_DESIGN_SPEC` 按结论改 §2.2 辅助字档、§2.4 角色绑定、§2.6 三档与「每屏一个主操作」；`check.mjs` 加一条「组件层 `.btn` 变体不得写 height/radius/font-size」规则（先告警） | 规范 5 处条目不互相打架、与代码取值一一对应；新规则能报出违反项且存量 0 条 | 待开工 |
| U5 | 收口 | P1 | 门禁 + `npm test` + 深浅两组 + 三视口冒烟 + 真机自检 + 文档回填 + dev 包 | 门禁全绿、0 runtime error、深浅两档截图逐屏复核、真机可用 | 待开工 |

> 规则：一行一个可独立验收的任务；验收写成可观察现象或可跑断言；完成即在状态列写「已完成」并附提交 hash。

## 待拍板（U1 开工前必须定，一次定完不反复）

| # | 争点 | 现状事实 | 选项 |
| --- | --- | --- | --- |
| A | **一屏唯一实心强调给谁** | 现在同时是「选中态」（三段 / chip 实心金）和「主操作」（原绿色实心，现已改透底）；首页另有 3 处金色半透明底 | ① 给选中态（主操作一律透底）；② 给主操作（选中态改描边 + 文字色）；③ 两者都实心，但把装饰底（`q-ico` / `cur-pill`）全部去掉 |
| B | **三档按钮怎么绑定** | 规范 §2.6 写「主操作 46 / 最小宽 140」，§2.4 写「文字按钮圆角 14」；计划板块实际是主操作 46 宽 220、弹窗并排 120、文字钮 44 圆角 14 与 46 圆角 16 并存 | ① 严格照规范：主 46/16/宽≥140、次 44/14、文字 44/14；② 保留现在「行动作键 46/16」，把规范改成 46/16 并放宽最小宽到 120；③ 按角色拆表（主 46/16/140、弹窗并排 46/16/120 例外、文字 44/14） |
| C | **辅助字降到 400 还是留 600** | 规范 §2.2 写「辅助信息 11/400」；计划板块 12 处辅助字全是 11/600 | ① 照规范降 400（次要信息更弱，可能显糊）；② 规范改 600（保持现状，但同屏 6+ 处半强调仍在）；③ 分两级：真正次要 11/400、计数与单位 11/600 |
| D | **列表行统一成哪种** | 三种并存：模块内条目 48 裸行 + 细线、内容库行 52 卡 + 8 间距、首页计划行 64 卡 + 12 间距 | ① 全部卡片化（统一 64）；② 全裸行 + 细线（统一 48）；③ 保留「首页卡、页内裸行」两档语义，只把内容库行并入裸行（48） |
| E | **深浅 `--primary` 色相是否同族** | 深 #D29C56 暖金 / 浅 #A83F16 砖红，同一控件两套主题气质完全不同 | ① 本轮不动（换性格、要重验三页外观）；② 统一到暖金一族（浅色版需重新定值 + 对比度校验）；③ 单列为 0.5.0 主题专项 |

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
- 首页底部三重堆叠（库条 44+12 + 动作区 46+20 + 底栏 56+）≈150px 不可滚。

## 执行记录

（U1 开工后逐批追加，一条一段：改了什么 / 断言 / 提交 hash。）
