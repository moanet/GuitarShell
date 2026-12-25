# CURRENT_TASK-0.4.0-dev-ui-comp-slot-s3

- **状态**：**V0–V7 全部完成，规则 3 已转硬失败，dev 包已出，等你真机统一验收**（`52e9b25` / `7cb5be4` / `77b27aa` / `bb2e60c` / `a9682b1`）。
- **基线**：`0.4.0` / `versionCode 166`（2026-12-24 发布，tag `v0.4.0` → `1051743`）；`dev` = `main` = `4914d3c`。
- **目标版本**：下一正式版号从 `0.4.1` / `167` 起（**仅在你当轮说「发布」且本人真机验收后**才动）；本档只在 dev 累积，`package.json` 保持 `0.4.0`，dev 包 `versionName` 带 `-dev.<时间>`。
- **上一档**：s2「UI 体系收口」U1–U18 已归档 → [docs/archive/0.3.X/CURRENT_TASK-0.3.14-dev-ui-system-s2.md](docs/archive/0.3.X/CURRENT_TASK-0.3.14-dev-ui-system-s2.md)（本档沿用它的机制，不重做）。
- **依据**：UI 事实源 [docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md) §2.4 圆角六档 + 工具栏 12 例外、§2.6 控件尺寸、§2.9 分层与规则 3、§6 已验收例外、§7 现状偏差表；长期边界 [TASK.md](TASK.md) §1、§4、§9；版本规则 [docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)。
- **本档由来**：s2 只把「档位事实源 + 计划板块」跑通，**其它七个组件仍是各写一套**（量化见下节）。同一语义在不同板块长不同样子，`check.mjs` 规则 3 只按 `.btn*` 起头统计，所以只报出 5 条存量、掩盖了同一问题的真实规模。本档做的是**把七个组件按 s2 已验证的机制逐批迁到档位层**，不新建机制、不改色相。

## 本档范围

做：`--ctl-*` / `--r-*` / `--fs-*` 档位补齐 → 节拍器 / 调音器 / 记录 / 书架（`sheet-reader`）/ 设置 / 分享两组件 / 通用弹层逐批迁移 → 规则 3 扩面并最终转硬失败 → `plan.js` 残留裸值收尾。

不做：不改任何色相的值（深浅 `--primary` 色相同族留给 0.4.x 主题色专项）、不碰 `gp-lite/`、不动数据层与行为、不重建原生 checkbox / 步进 / 开关为自绘控件（单列一批）、不动图标库、不拆 CSS、不加构建步骤。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| V0 | 档位补齐 + 规则扩面 + `plan.js` 收尾 | P0 | `layout.css` 补 §2.4/§2.6 里**已有但还没 token 化**的四档：`--r-pill: 999px` / `--r-float: 18px` / `--r-icon: 12px` / `--ctl-h-chip: 32px`（不改任何既有值）；`check.mjs` 规则 3 从「只认 `.btn*` 起头」扩到**控件白名单**并按文件白名单计存量；`plan.js` 残留裸值转 token | `npm run check` 规则 3 报出「其它组件存量 N 条（按文件列出）、`plan.js` 0 条」；`plan.js` 内 `border-radius` 与 `font-size` 裸 px 0 处；规则 1 / 2 仍 0 命中 | 已完成（`52e9b25`） |
| V1 | 节拍器迁移 | P0 | `metronome.js` 12 处自造控件改引角色类 / token（`.play-in-knob` / `.tap-btn` / `.bottom-settings` / `.ts-btn` / `.sub-btn` / `.timbre-btn` / `.pattern-chip` / `.follow-btn` / `.timer-chip` / `.accent-btn` / `.knob-step` / `.switch`）；`input.knob-num` 与 `input.pattern-name` 两条 `base-override` 保留 | 节拍器页按钮 `height` 集合 ⊆ {46, 44, 36}，`border-radius` 集合 ⊆ {16, 14, 10, 8, 999, 50%}；与计划板块同名角色 `height`/`borderRadius`/`fontSize` 三值全等；预备拍选项按拍板 E 取值 | 已完成（`7cb5be4`） |
| V2 | 调音器迁移 | P0 | `tuner.js`：`.btn-toggle` → `btn-main`、`.settings-btn` / `.string-btn` → `btn-sub`、`.step-btn` / `.icon-btn` / `.mini-chip` / `.preset-option` / `.note-field-btn` 改 token；仪表 18 / 频差条 12 登记 §6 例外；`.editor-actions` 与 `input.custom-name` 保留 `base-override` | 主操作 46 / 16 / 16；设置键 44 / 14 / 14；仪表圆角 18；弦位行 ≥ 44；`editor-actions` 仍 9 / 13（例外不变） | 已完成（`77b27aa`） |
| V3 | 记录迁移 | P1 | `practice-log.js`：`.btn-submit` → `btn-main`、`.btn-del` → `btn-text` + danger、`.log-filter-option` 10 → 14、`.seg-btn` 30 / `.day-chip` 30 / `.share-btn` 32 按拍板 B 处理 | 记录页常规按钮 44 / 14；趋势行 30 / 32 观感不变或统一到档位 token（以拍板 B 为准）；分段外框仍 10 | 已完成（`bb2e60c`） |
| V4 | 书架与阅读器迁移 | P1 | `sheet-reader.js`：`.tool-btn` 40 / r12 → `--r-icon`、`.import-btn` 36 与 `.card-edit-btn` 22 与 `.mm-btn` 36 按拍板 C 补热区、`.mm-step` / `.mm-timesig` / `.action-sheet .action-btn` / `.modal-btn` / `.tag-mode-btn` / `.split-page-btn` 改 token、`.tag-chip` 已是标杆不动 | 阅读器顶栏三钮 40 / r12 且与 GP 顶栏同高；导入 / 编辑 / 迷你节拍器钮视觉不变但热区 ≥ 44；书架筛选 chip 仍 32 / 8 / 11 | 已完成（`bb2e60c`） |
| V5 | 设置迁移 | P1 | `settings.js`：`.act` 40 / 12 / 12 与 `.theme-option` 38 / 9 / 12.5 与 `.theme-select` 28 / 11 按拍板 D 处理；`.cloud-f` 的 D2-2 例外保留 | 设置卡内动作钮高度统一（44 或 40，以拍板 D 为准）；外观下拉选中仍只靠右侧对勾 | 已完成（`bb2e60c`） |
| V6 | 分享两组件 + 通用弹层迁移 | P1 | `share-preview.js`：`.swatch` 28 圆 → `--r-pill`、`.swatch.custom` 9 → `--r-chip`、`.custom-tools` / `.custom-action`；`share-bg-crop.js` 同步；`app-dialog.js` `.extra` 按拍板 D 处理 | 分享页色板 / 工具圆角与档位一一对应；导出画布颜色仍固定（规则 1 豁免不变） | 已完成（`bb2e60c`） |
| V7 | 收口：规则3 硬失败 + 规范回填 + 全跑 | P0 | 规则 3 转硬失败（全组件 0 条）、规范 §7 偏差表回填、`CHANGELOG` 补三段、深浅两组全跑、逐板块真机复核 | `STYLE_BTN_LITERAL_STRICT = true` 后 `npm run check` 全绿；`regress-ui-cdp` 深浅两组 0 failure / 0 runtime-error；你本人逐板块看一遍 | 已完成（`a9682b1`） |

> 规则：一行一个可独立验收的任务；验收写成可观察现象或可跑断言；完成即在状态列写「已完成」并附提交 hash。**每个 V 批做完立即推 dev，等你看过再开下一批**（一批一事）。

## 待拍板（V0 开工前一次定完，不反复）

| # | 争点 | 现状事实 | 选项 |
| --- | --- | --- | --- |
| A | **批次粒度** | 七个组件体量差很大：`metronome` 122 KB、`sheet-reader` 207 KB、`settings` 49 KB，`share-bg-crop` 只有 16 KB | ① 一个组件一批（共 8 批，含 V0/V7），每批独立真机验收；② 合并成 3 批（节拍器+调音器 / 记录+设置 / 书架+分享），验收次数少但单批改动面大、回归失败难定位 |
| B | **已验收例外怎么处理** | 规范 §6 已书面批准：记录趋势分享 32、范围分段 30、列表时间筛选 30、节拍器选择格 36、开关 44×26 | ① 原值不动，只把字面数值换成对应档位 token（观感零变化）；② 全部拉到 44 / 36 统一档，观感会变、需重看三页 |
| C | **P0 触控热区是否本轮补** | 规范 §7 P0 列明：20 删除 / 36 导入 / 32 关闭 视觉不变、热区补 44；实际 `card-edit-btn` 22、`import-btn` 36、`tool-btn` 40、`mm-btn` 36 | ① 本轮用 `::after` 外扩把热区补到 44，视觉尺寸一律不变；② 只迁 token，热区另开一批 |
| D | **紧凑弹层 9 / 13 与 `.act` 40 / 12 怎么办** | `app-dialog .extra`、`tuner .editor-actions`、`sheet-reader .modal-btn`(8) / `.tag-mode-btn`(9)、`settings .act`(40/12) 都是已批准的「密集操作」写法（D2-2 / D3-3） | ① 保留观感，登记进 §6 例外表，能 token 的部分只引 `--r-chip` / `--fs-row`，不新增中间档；② 升到次操作 44 / 14，观感变、需真机复看 |
| E | **节拍器预备拍选项与练习 HUD 高度** | `.prebeat-option` 40 / r8、`.practice-hud` 42 / r8 都不在 46 / 44 / 36 档内 | ① 预备拍选项收 44（它是全宽选择行）、HUD 收 44；② 两者都收到密集行 36（更紧凑，但点击目标变小） |

> 推荐：**A①** 一组件一批（失败好定位、每批可独立回退）；**B①** 例外原值不动只 token 化；**C①** 本轮 `::after` 补热区、视觉不变；**D①** 保留观感并登记例外；**E①** 两处都收 44。等你一句话或「按建议」即开工。

## 技术落点（逐批的真实文件与接线点）

**V0**
- `css/layout.css`：`@:root` 控件档位块（现 L16–31）追加 `--r-pill: 999px` / `--r-float: 18px` / `--r-icon: 12px` / `--ctl-h-chip: 32px`，只加变量、不改既有值（§2.9 ① 层）。
- `js/ui/base-sheet.js`：角色层（现 L85–99）不动；若拍板 C① 需要，补一个 `.hit-44::after` 公共类（`inset: -4px` 外扩、`border-radius: inherit`），供 `.tool-btn` / `.import-btn` / `.card-edit-btn` / `.mm-btn` 复用，避免四个组件各写一遍。
- `scripts/check.mjs`：规则 3（现 L243–246）把选择器判定从「以 `.btn` 起头」扩为「`.btn*` 起头 **或** 命中控件白名单（`-btn` / `-chip` / `-opt` / `-toggle` / `-step` / `-act` / `-tab` / `-tool` / `-switch` / `-seg` / `-fld` / `-in` 结尾）」，并按文件维护一张「已迁移白名单」：名单内文件必须 0 条，名单外只统计存量。这样每迁完一个组件就能把它从「存量」移到「0 条」，进度可量化。
- `js/components/plan.js`：`border-radius` 裸值 13 处（`.seg-btn` 8 / `.icon-btn` 10 / `.fld .txt-in` 10 / `.chip` 8 / `.step-col` `0 9px 9px 0` / `.bottom.tight` 等）与裸 `font-size: 11px` 10 处、`10px` 1 处改 `var(--r-*)` / `var(--fs-*)`；**只换取值来源，不改显示值**。
- `sw.js`：`CACHE_NAME` 由 `-r27` 升 `-r28`（每批各升一档）。

**V1**
- `js/components/metronome.js`（CSS 串自 L13 起）：`.play-in-knob`(L99) → `btn btn-main tone-solid`；`.tap-btn` / `.bottom-settings`(L106) → `btn btn-sub`；`.ts-btn`(L163) / `.timbre-btn`(L191) / `.timer-chip`(L303) / `.accent-btn`(L346) → `btn btn-row`（颜色类保留各自 tone）；`.sub-btn`(L180) / `.pattern-chip`(L196) / `.follow-btn`(L223) → `btn btn-sub`（`min-height:44` 保留为热区）；`.knob-step`(L89) / `.pattern-chip .p-del`(L204) → `--r-pill` + 28 / 20 视觉 + 热区补 44；`.switch`(L289) / `.switch::after`(L294) 保持 44×26 / 20 但引 `--r-pill`；`.prebeat-option`(L269) 按拍板 E；`.practice-hud`(L319) 按拍板 E；`.follow-grid input` / `.ts-custom input` / `.timer-custom input` / `.num-grid input`（L167 / L236 / L313 / L357）→ `--ctl-h-sub` / `--r-input` / `--fs-sub`。
- 保留：`input.knob-num`(L93，34px 大数字) 与 `input.pattern-name`(L211) 的 `base-override` 注释与取值。

**V2**
- `js/components/tuner.js`（CSS 串自 L58 起）：`.btn-toggle`(L127 / L161) → `btn btn-main`；`.settings-btn`(L145) → `btn btn-sub`；`.string-btn`(L91) 保留 44 / 14，字号 16 → `--fs-main` 或维持（拍板时一并定）；`.icon-btn`(L175) 32 圆 → 视觉不变 + `.hit-44`；`.step-btn`(L115 / L213 / L221) 28 / 26 / 24 圆 → `--r-pill` + 热区 44；`.mini-chip`(L216) 引 `--r-pill` / `--fs-aux`；`.preset-option`(L195) r8 → `--r-chip`；`.note-field-btn`(L244) 40 / 9 → 按拍板 D；`.note-option`(L263) 40 / 9 / 13 → 同上；`.editor-actions button`(L249) 与 `input.custom-name`(L237) 保留。
- 仪表 18（`.ref-btn` / `.feedback-btn` L118 / L124）与频差条 12 登记 §6 例外后引 `--r-float` / `--r-icon`。

**V3**
- `js/components/practice-log.js`（CSS 串自 L10 起）：`.btn-submit`(L34) → `btn btn-main`；`.btn-del`(L98–99) → `btn btn-text` + `tone-quiet-danger`；`.log-filter-option`(L62) 10 → `--r-list`；`.seg`(L123) / `.seg-btn`(L124) / `.day-chip`(L74) / `.share-btn`(L106) 按拍板 B；`.heat-cell` / `.heat-key` 圆角引 `--r-chip` / `--r-input`。

**V4**
- `js/components/sheet-reader.js`（CSS 串自 L73 起）：`.tool-btn`(L99) 40 / 12 → `--ctl-h-sub`? 不：保持 40 视觉 + `--r-icon`；`.tool-btn.icon-only`(L119) 40×40 圆角 12；`.import-btn`(L149) 36 / r8 + `.hit-44`；`.sort-btn`(L167) 44 / 10 → `--ctl-h-sub` / `--r-input`；`.sort-opt` / `.view-opt`(L186 / L198) 44 / 10；`.manage-btn`(L223) / `.batch-btn`(L371) / `.empty-action`(L405) 44 / 14 → `btn-sub`；`.empty-action.primary`(L410) 46 / 16 → `btn-main`；`.card-edit-btn`(L294) 22 圆 + `.hit-44`；`.zoom-btn`(L423) 44 圆 → `--r-pill`；`.mm-btn`(L495) 36 圆 + `.hit-44`；`.mm-step`(L505) 32 / 10；`.mm-timesig`(L507) 30 / 9（T1 已验收例外，登记后引 `--r-chip`）；`.action-sheet`(L532) 顶角 18 → `--r-float`；`.action-sheet .action-btn`(L534) → `btn-sub`；`.modal-btn`(L547) / `.tag-mode-btn`(L565) / `.split-page-btn`(L653) 按拍板 D。
- 不动：`.tag-chip`(L217–221)、`.tag-badge`、书架三视图卡片结构。

**V5**
- `js/components/settings.js`：`.act`(L127) 40 / 12 / 12 → 按拍板 D；`#btnToggleData`(L109) 40 高；`.theme-option`(L224) 38 / 9 / 12.5 → 按拍板 D；`.theme-select`(L199) 28 / 11；`.cloud-f`(L157) 的 D2-2 例外保留并复核注释是否仍成立；`.theme-pill` / `.theme-pill-mini` 固定示意色不动。

**V6**
- `js/components/share-preview.js`：`.swatch`(L93) 28 圆 → `--r-pill`；`.swatch.custom`(L103) 9 → `--r-chip`；`.custom-tools`(L109) 10 → `--r-input`；`.custom-action`(L120) 12 → `--fs-row`。
- `js/components/share-bg-crop.js`：12 / 18 / 50% 三处按档位替换（颜色固定值全部保留）。
- `js/components/app-dialog.js`：`.extra`(L32) 按拍板 D；`.mask` / `.dlg` 基线不动。

**V7**
- `scripts/check.mjs`：`STYLE_BTN_LITERAL_STRICT` 由 `false` 转 `true`（现 L159）。
- `docs/Standard/UI_DESIGN_SPEC.md`：§7 偏差表「按钮圆角 9 / 10 / 12 / 14 并存」「开关 42×24 与 44×26 并存」「20 删除 / 36 导入 / 32 关闭热区」三行改「已迁移」；§6 例外表补 V1–V6 登记的条目（本地不入库）。
- `CHANGELOG.md` 的 `[Unreleased]` 按「新增 / 修复 / 变更」补三段（每批同批追加，不攒到 V7）。

## 量化证据（2026-12-25 实测，脚本扫各组件 CSS 串）

| 组件 | 控件高度实际取值（出现次数） | 圆角实际取值 | 字号 |
| --- | --- | --- | --- |
| `metronome.js` | 44×10、36×4、46×2、42×1、40×1、28×1、26×1 | 16、14、10×13、8×5、999、50% | 16、14×24、11×12、10×7 |
| `tuner.js` | 46×3、44×2、40×2、32×1、28×1、26×2、24×1 | **18×4**、14×3、12×3、10×2、9×5、8、999、50% | 16×7、13×9、11×6、10×9 |
| `practice-log.js` | 46、44、32、30×3 | 16、14×4、10×4、8×5、6、2、999 | 16、14×9、11×15、10×4 |
| `sheet-reader.js` | 44×4、42×2、40×2、36×3、32×3、30 | **18×2**、16×3、14×8、12×3、10×13、9×4、8×11、7×2、5 | 16×5、14×21、13×9、12×12、11×12、10×6 |
| `settings.js` | 44、40×3、38、36、32、28 | 16、12×3、10×2、9×3、8×2、999 | 13×2、12.5、12×3、11×14、10×4 |
| `share-preview.js` | 32、28、22 | 18、14、10、9、999 | 18、16、15、12×3、11×2 |
| `share-bg-crop.js` | 30 | 18、12×2、50% | 18、15、12、11×2 |
| `app-dialog.js` | —（只有 `padding`） | 18、10、9 | 16、13×2、12 |

结论：**问题不是缺取值，是同一种语义在七个组件里有 5–10 种写法**；`check.mjs` 规则 3 只认 `.btn*` 起头，故只报 5 条（`practice-log` 3 + `tuner` 2），真实存量是这张表。

## 边界

- **只动样式与断言**：不改任何数据契约、跳转、计时、音频行为；回归通过标准是「行为断言一条不变，样式断言新增」。
- **不改色值**：`--primary` / `--success` / `--danger` / `--t-*` / `--line*` / `--surface*` 全部不动；深浅主色同族化不混入本档。
- **不动 `gp-lite/`**：含 `player.html` / `editor.html` 的 token 同步副本，一行不改（GP 播放页有自己的已验收例外表）。
- **不重建原生控件**：`.switch` / 原生 checkbox / `.step-btn` 步进保持结构，只对齐尺寸与热区；自绘开关单列一批。
- **不引框架、不拆 CSS、不加构建步骤**：样式仍走 `adoptBase` 两层注入；`share-preview` / `share-bg-crop` 的颜色固定值继续走规则 1 豁免。
- **13 / 15 字号例外保留**：只允许在既有组件里沿用，不新增、不扩散。

## 明确不动（本档一行不改）

`js/main.js`（含 `resolveInitialTab()`）、`js/services/storage/db.js`、`js/services/backup.js`、`sync-state.js`、`js/components/cloud-sync.js`、`gp-lite/**`、`js/services/share/share-card.js`（分享图画布尺寸与字段）、`js/services/audio.js`、图标库文件、`ui-regressions` 断言的行为部分。

## 回归与发布口径

- 顺序：`node scripts/check.mjs` → `npm test`（当前 277 条）→ `node scripts/regress-ui-cdp.mjs`。
- 本档**每批都触及 token 与 `base-sheet`/组件 CSS**，属高风险面：**深浅两组 × 360×900 + 320×720 全跑，不允许四抽一**。
- 每批完成立即推 dev；**不主动出 APK**，只在你说「出包」时构建；出包前后都要 `git restore gp-lite/player.html`（行尾噪音会让包名带 `-dirty`）。
- 版本号：`0.4.0` 保持不动；未过你本人真机验收前不改正式版号，dev 包 `versionName` 带 `-dev.<时间>`。
- 文档：每批改完同批回填本档「执行记录」+ `CHANGELOG [Unreleased]`；规范回填在 V7 一次做（本地不入库）。

## 执行记录

### V0（已完成，2026-12-25）

- 关键断言：
  - 规则 3 扩面后实测**其它组件存量 64 处**（`sheet-reader` 22 / `tuner` 19 / `metronome` 14 / `practice-log` 7 / `settings` 1 / `share-preview` 1），**`plan.js` 0 处**（已迁移名单内，命中即硬失败）。
  - 规则 1 硬编码色值 0 处、规则 2 剩余基线 0 条 / `base-override` 豁免 4 条；`npm run check` 通过。
  - `plan.js` 转档位：圆角 13 处（16→`--r-card` / 14→`--r-list` / 10→`--r-input` / 8→`--r-chip` / 999→`--r-pill` / 18→`--r-float`）、字号 27 处（16/14/11/10）、高度 4 处（36→`--ctl-h-row` / 44→`--ctl-h-sub` ×2 / 32→`--ctl-h-chip`）；显示值一律不变，`72 / 34 / 20` 三处展示型大字与 `.step-col` `0 9px 9px 0` 无对应档位，保持原值。
  - `npm test` 277/277 通过。
  - `npm run regress:ui` 深浅两组 × 360×900 + 320×720 全跑：**0 failure**（连跑两次均为 0）；运行时异常 1–2 条为无 URL 的 `CONSOLE.ERROR`，为 Edge 自身遥测（对照：改动前基线同样 3 条同类），非 App 抛错。
- 异常：新规则首版把「含后代选择符一律跳过」，漏掉 `.fld .txt-in` / `.sub-top .name-in` 两处，改为「只看末段复合选择器」后补上；`.it-opt` 18 高无档位，按观感登记 `base-override`。
- 提交：`52e9b25`

### V1 节拍器（已完成，`7cb5be4`）

- 关键断言：规则 3 存量 14 → **0 处**；预拍选项 `min-height` 40 与练习 HUD `42` 按拍板 E 收 `--ctl-h-sub`（44）；其余 `height` / 圆角 / 字号一律同值换 token，显示值零变化。
- 例外（`base-override`）：`.knob-step` 28（已有 `::before inset:-8px` 热区）、`.switch` 44×26 与 `.switch::after` 20（§6 已验收例外）。
- 异常：无。

### V2 调音器（已完成，`77b27aa`）

- 关键断言：规则 3 存量 19 → **0 处**；`.icon-btn` 32 引 `--ctl-h-chip` 并新增 `::after inset:-6px` 把热区补到 44。
- 例外（`base-override`）：`.step-btn`（28 / 15px）、`.ref-btn`（13px）、`.feedback-btn`（13px）、`.a4-line .step-btn`（26 及 320 媒体查询内 24）、`.note-field-btn`（r9 / min-h 40）、`.note-option`（r9 / 40 / 13px）、`.editor-actions button`（原有 D3-3 例外）。
- 异常：映射脚本一次误把 `.note-field-btn:active` 写成 `.note-field-btn.bg-anchor`，已按 `git diff` 原文修回。

### V3 记录（已完成，`bb2e60c`）

- 关键断言：规则 3 存量 7 → **0 处**；`.btn-submit` / `.btn-del` / `.log-filter-option` 已引角色类或档位，观感不变。
- 例外（`base-override`）：`.day-chip` 30 高（趋势日期胶囊，B① 原值不动）、`.seg-btn` 30 高 / r6（范围分段内段）。
- 异常：补丁脚本首版用 `\n` 锚点，因文件是 CRLF 匹配 0 处；改为双份锚点（LF/CRLF）后成功。写入后把 4 个文件的散行统一回 CRLF，避免行尾噪音。

### V4 书架与阅读器（已完成，`bb2e60c`）

- 关键断言：规则 3 存量 22 → **0 处**；`.card-edit-btn` 22 新增 `::after inset:-11px`，热区补到 44（与卡片点击区存在重叠，等你真机确认）。
- 例外（`base-override`）：`.tool-btn` 40 与 `.tool-btn.icon-only` 40（`::after inset:-2px 0` 已把热区补到 44）、`.reader-more .tool-btn` 42 / r9、`.zoom-btn` / `.zoom-btn.lock-btn` / `.mm-step` / `.tag-mode-btn` 的图标类字号（24 / 18 / 20 / 13px）。
- 异常：`.zoom-btn` 主块与 `.lock-btn` 分开命中，首轮漏令牌块，单独补一条注释后清零。

### V5 设置（已完成，`bb2e60c`）

- 关键断言：规则 3 存量 1 → **0 处**；`.act` 40 / 12 与 `.theme-option` 38 / r9 按 D① 保留观感，只引 `--r-chip` / `--fs-row`。
- 例外（`base-override`）：`.theme-option` 一处；`.cloud-f` 的 D2-2 例外沿用不动。
- 异常：无。

### V6 分享两组件 + 通用弹层（已完成，`bb2e60c`）

- 关键断言：规则 3 存量 1 → **0 处**（`share-preview` 的 `.custom-action` 转档位）；`share-bg-crop.js` / `app-dialog.js` 扫描未产生命中，为纯同值换 token。
- 同步动作：`check.mjs` 的 `BTN_MIGRATED_FILES` 追加 6 个文件（practice-log / sheet-reader / settings / share-preview / share-bg-crop / app-dialog）；`sw.js` 缓存键 `-r29` → `-r30`。
- 门禁：`check` 规则 3 报「其它组件存量 0 处、已迁移组件 0 处」；`npm test` 277/277；`regress:ui` 深浅两组 × 360×900 + 320×720 **0 failure**，运行时异常 1 条为 Edge 自身遥测（无 URL，与 V0 基线同类）。
- 异常：无。

### V7 收口（已完成，`a9682b1`）

- 关键断言：`STYLE_BTN_LITERAL_STRICT = true` 后 `npm run check` 仍全绿（规则 3 = 0 处、已迁移名单 9 个文件 0 处）；新增控件裸 `height / border-radius / font-size` 从此直接 fail。
- 规范回填（本地不入库）：`UI_DESIGN_SPEC` §6 追加 8 条 s3 例外（节拍器开关 / 旋钮步进、调音器小钮与音符字段、设置动作钮与外观选项、阅读器顶栏钮与更多菜单、卡片角标、图标类字号），§7 偏差表 4 行改「已迁移 / 已收口」。
- 门禁：`npm run check` 通过；`npm test` 277/277；`regress:ui` 深浅两组 × 360×900 + 320×720 **0 failure**，运行时异常 1 条为无 URL 的 `CONSOLE.ERROR: UnhandledError: i`（Edge 自身内部报错，与 V0 基线同类；要压到 0 需在脚本里加 Edge 内部噪声忽略名单，本轮未改脚本）。
- 异常：无。

### V7 补丁（真机反馈，已完成，`4e13d99`）

- 真机反馈：调音器「设置 → 调弦 → 自定义调弦」点任意位置即退回设置主页，6 个弦位音高都选不了。
- 根因：V2 给 `.icon-btn` 补 `::after inset:-6px` 热区时缺定位上下文，热区按最近的定位祖先（设置弹层）铺开成 410×356 的隐形圆，把整页点击都吃成「返回」。
- 修复：`.icon-btn` 补 `position: relative`，热区落回按钮自身 44px；`sw.js` 缓存键 `-r31`；`regress-ui-cdp.mjs` 调音器设置段加两条断言（弦位字段命中 / 空白处不落到返回钮）+ 返回键行为断言。
- 门禁：`check` 通过（规则 3 = 0）；`npm test` 277/277；`regress:ui` 深浅两组全跑 0 failure / 0 runtime-error，新断言四条均 PASS（首跑因冷启动 4 条旧断言失败，重跑全绿）。

### V7 补丁 2（真机反馈，已完成，`0db3278`）

- 真机反馈：调音器「设置 → 调弦 → 自定义调弦 → 选音高」时，音高弹层出现的瞬间背后整块设置面板往上蹦一下（约 125px）再回弹，约 200ms，很别扭。
- 量化定位：CDP 逐帧采样确认 `.settings-mask` 自身 rect `top` 45 → -80 → 45 回弹；host / section / `.app-main` 全程恒定 45 / 663，`transform` 恒 `none`，所有 `scrollTop` 恒 0、`docScrollH == winH`，排除滚动与 transform。
- 根因：`openNotePicker` 在 `requestAnimationFrame` 里对 `.note-option.active` 调 `scrollIntoView`，会把祖先（含弹层外壳和设置面板）一起滚动；去掉该调用后逐帧位移立即消失（对照组实测零位移）。
- 修复：改为只读 `getBoundingClientRect` 差值、仅调整列表自身 `scrollTop`，不触碰祖先滚动位置；`sw.js` 缓存键 `-r32`；`regress-ui-cdp.mjs` 调音器设置段新增「开弹层逐帧无位移」断言（采样 ~43 帧唯一值必须只有一档且等于基准 top）。
- 顺带：`regress-ui-cdp.mjs` 的 `runtime-error` 过滤掉 Edge 自身遥测上报（`edgeChromium` / app error sampling），回归噪声清零。
- 门禁：`check` 通过（规则 3 = 0）；`npm test` 277/277；`regress:ui` 深浅两组 × 360×900 + 320×720 **0 failure / 0 runtime-error**，新断言两组均 PASS（43 / 44 帧采样唯一值 `[45]`）。
- 异常：无。

### V8+（未开工）

- 同上，按任务分小节；每节只留关键断言（通过数 / 关键 computed 值 / 真机结论）+ 异常 + 提交 hash（规则 18）。

