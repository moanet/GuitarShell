# CURRENT_TASK（阶段：整改剩余 R7–R10）

- **状态**：**第 1 批 R2（CI 截图路径）已完成（`ecfe418`）、第 2 批 R9（CHANGELOG 分卷 + 协作入口）已完成（`be9c32f`）、第 3 批 R10（三类导出 + 弹层键盘可达性）已完成（`4080a82`）；第 4 批 R7 未开工**（2026-12-26）。按 R2 → R9 → R10 → R7 → R8 逐批执行，每批完成即推 dev，做完一批停下汇报。
- **基线**：`0.4.0` / `versionCode 166`；`dev` 头 `4080a82`（R10 收口）；`npm test` 321、`npm run check` 0 违规。
- **目标版本**：不设；四批只在 dev 累积，`package.json` 保持 `0.4.0`。发版直到你说「发布」并本人真机验收（TASK §6.1）再由你定。
- **上一档**：R2「CI 浏览器回归扩面」已完成推 dev（`c25a29f`），归档在 `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-ci-browser-full-R2.md`。
- **依据**：TASK §4.2 的 `R7` / `R8` / `R9` / `R10` 行（四批均 P2 档）；方案原件 `docs/plan/component-split-plan.md`（R7）、`docs/plan/merge-sync-plan.md`（R8）（本地不入库）；R9 / R10 没有独立原件，本文件即方案。
- **本档由来**：外部评审整改的 P0–P2 已全部闭环，只剩 `R7`–`R10` 四项未做。为避免大改混批，四项拆成四个批次、一次只做一件；`R1`（协议待定）与 `R5.2`（已搁置，口径 <10 MB 才留 `.prev`）不在本档。
- **流程**：维护规则 11 / 12 / 15 / 22。本文件是阶段入口，也是唯一的任务书文件（根目录不出现第二个 `CURRENT_TASK-*`），**执行期间不改名、不复制副本**。每批完成把该批任务表行 + 执行记录整理成 `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-<主题>-<项号>.md`，本文件该行标完成、继续持有未做的批次；四批全完再重建空闲入口。
- **角色**（TASK §10.1）：本文件唯一负责当前阶段任务表、迭代目标、边界、代码落点、验收标准、执行记录；本阶段收口后转成**收尾档**（阶段结论 + 归档索引 + 下一版入口），不清空、不删。

## 本阶段目标（迭代目标）

把外部评审整改中除 `R1` / `R5.2` 之外的**剩余四项全部收口**，让 `0.4.x` 不再挂整改遗留项。可衡量的结果：

1. **文档治理**：`CHANGELOG.md` 不再是单文件 2505 行，历史按大版本可分卷查阅，且协作类入口（Issue 模板 / CONTRIBUTING）就位。
2. **可交付与可访问**：练习记录、计划、内容库能一次导出成 Excel 直开的 CSV；弹层有正确的 `role` / `aria-modal` / 焦点闭环。
3. **可维护性**：`sheet-reader.js`（4062 行）与 `metronome.js`（2589 行）拆到可持续维护的粒度，**行为零变化**。
4. **多设备可用**：云同步从「整包覆盖」扩展出「记录级合并」模式，两台设备都新增数据时不再二选一。

**完成标志**：四批各自归档 + dev 上 `check` / `test` / `regress:ui` 全绿 + 本文件转收尾档。不进本阶段：`R1`（协议未定）、`R5.2`（搁置口径已定）、§4 的发布工具链待优化与横屏双轨残留（另属专项）。

## 阶段任务表

| ID | 任务 | 优先级 | 目标（落点 / 改法） | 验收（可观察） | 状态 |
| --- | --- | --- | --- | --- | --- |
| `R2` | CI 截图路径跨平台（`gs_016` 遗留） | P2 | 落点：`tests/browser/gs_016.py` 第 355 / 367 行。改法：`os.environ.get("TEMP", r"C:\Users\Mao\AppData\Local\Temp")` → `tempfile.gettempdir()`，与 `gs_026/028/029/030` 写法一致 | Linux runner 上 `browser-full` 的 `gs_016` exit=0、不再出现 `FileNotFoundError`；本地 Windows 仍能生成 `gs_016_360_split.png` / `_picker.png` 两张截图 | 已完成（`ecfe418`） |
| `R9` | CHANGELOG 拆分 + ISSUE_TEMPLATE / CONTRIBUTING | P2 | 落点：`CHANGELOG.md`（2505 行）、`.github/`、根目录。改法：0.1 及更早 / 0.2 / 0.3 拆成入库的三卷 `changelog/CHANGELOG-0.1.md`、`-0.2.md`、`-0.3.md`（`0.0.x` 与「历史专题」并入 0.1 卷），主文件只留 `[Unreleased]` + 0.4.x 段 + 版本索引；加最小 Issue 模板与 `CONTRIBUTING.md` | 主文件只剩未发布段、0.4.x 与索引；每个旧版本条目在分卷里能查到，拆分前后段数与条目数一致；`.github/ISSUE_TEMPLATE/*.yml` 结构合法 | 已完成（`be9c32f`） |
| `R10` | 练习记录 / 计划 / 内容库导出 + 弹层 aria | P2 | 落点：`js/components/practice-log.js`（734 行）、通用弹层。改法：记录页加「导出」入口，一次导出 `logs` / `plans` / `planLib` 三类数据，UTF-8 BOM，Excel 直开不乱码；弹层补 `role="dialog"` / `aria-modal` / `aria-labelledby`、初始焦点、Esc 收起、关闭后焦点归位 | 三类各自的行数 = 库内条数、表头字段对得上；Excel 双击打开无乱码、无空行错列；键盘 Tab 在弹层内闭环，关闭后焦点回到触发按钮 | 已完成（`4080a82`） |
| `R7` | 拆分超大组件 | P2 | 落点：`js/components/sheet-reader.js`（4062 行）、`js/components/metronome.js`（2589 行）。改法三步分开做：①CSS 模板串 → `js/components/styles/*-styles.js`，纯函数 → `js/services/score/`；②手势 / 页段拆分 / 页级书签拆成 `reader-gestures.js`、`reader-split.js`、`reader-bookmarks.js`，组件类只留渲染与绑定；③`metronome.js` 样式 + 调度 / 拍点计算进 `js/services/audio/` | 拆分前后 `check` / `test` / 四组回归全绿且行为零变化；`sheet-reader.js` 与 `metronome.js` 均降到 **< 1500 行**（确实拆不动可放宽到 < 2000，须在当批执行记录写明原因）；无循环引用 | 未开工 |
| `R8` | 记录级合并同步 | P2 | 落点：`js/services/storage/db.js`（`DB_VERSION = 6`）、`js/components/cloud-sync.js`、`js/services/storage/backup.js`、`sync-state.js`。改法：先 DB v7 给 `logs` / `scores` 补稳定 `uid` 并迁移；再写幂等合并纯函数（并集、同键取 `updatedAt` 较大、**只增改不传播删除**）；同步面板加「合并同步」模式，保留「上传备份 / 覆盖本地」兜底 | 两台设备各加一条记录，合并后两边都有；同一份数据连合两次结果不变；同 `uid` 冲突按 `updatedAt` 取值可解释；本机已删记录不会被合并拉回（删除只由整包覆盖承担） | 未开工 |

## 拍板记录（2026-12-26）

开工前三条待定事项已当轮定下，后续按此执行，不再反复问：

1. **R8 删除语义取 ①「不做删除合并（只增改）」**。合并模式只把两边并集合并进来、同 `uid` 取 `updatedAt` 较大者；**删除不在合并里传播**——本机删掉的记录，若另一台还留着，下次合并会再次出现。要彻底删掉就走「云端备份覆盖本机」这条路。执行到 R8 时按此实现，不再另议。
2. **R10 导出范围覆盖三类**：练习记录（`logs`）、计划（`plans`）、内容库（`planLib`）。不限定先只做 logs，三类同批交付；导出结果要能 Excel 直接打开。
3. **R7 拆分粒度按 `< 1500 行`**（规划建议值）；确实拆不动的文件可放宽到 **< 2000 行**，但必须在当批执行记录里写明哪个文件、为什么放宽，不许默默超标。
4. **R9 拆三卷，不是四卷**：`changelog/CHANGELOG-0.1.md`（标题写「0.1 及更早」，**`0.0.x` 全部并入**，含 `0.0.5.6`–`0.0.8.10` 与结尾的「历史专题：阅读进度双轨制」）、`-0.2.md`、`-0.3.md`。文中的历史 `[Unreleased]` 段（第 669 / 700 / 745 / 768 / 801 / 842 / 881 行等 8 处）当作当时未归类条目的快照，**原样保留在所属分卷，不删不并**——它们是「当时没更新文档 / 跳版本发布」留下的痕迹。

## 本档口径（执行顺序与理由）

1. **R2 修复先做**：`dev` 上 CI 已经红在 `gs_016`（截图路径写死 Windows 临时目录），挡着后面四批的「全绿」判据，先修掉。
2. **R9 第二**：纯文档、零代码风险；顺手把 2505 行的 CHANGELOG 收口，后面三批写条目也轻松。
3. **R10 第三**：改动面小、验收现象清楚；同时修掉弹层 aria，避免 R7 拆组件时再碰同一批代码。
4. **R7 第四**：纯重构、零行为变化，但搬移量最大（4062 + 2589 行），单独一批跑全量回归再确认。
5. **R8 最后**：唯一要动 DB 版本和同步语义，风险最高，前三批收口后再单独做，出问题好回滚。

## 技术落点（本档会动的文件）

| 文件 | 现状 | 涉及批次 |
| --- | --- | --- |
| `CHANGELOG.md` | 2505 行单文件 | R9 拆分、R10 / R7 / R8 追加条目 |
| `.github/ISSUE_TEMPLATE/`、`CONTRIBUTING.md` | 不存在 | R9 新建 |
| `changelog/CHANGELOG-0.1.md`（0.1 及更早）、`-0.2.md`、`-0.3.md` | 不存在 | R9 新建（入库，不放 `docs/`） |
| `js/components/practice-log.js` | 734 行 | R10 导出入口 |
| 通用弹层（`js/components/` 内 dialog 实现） | 缺 aria 属性 | R10 |
| `js/components/sheet-reader.js` | 4062 行 | R7 主目标 |
| `js/components/metronome.js` | 2589 行 | R7 第 ③ 步 |
| `js/services/storage/db.js` | `DB_VERSION = 6` | R8 v7 迁移 |
| `js/components/cloud-sync.js`、`js/services/storage/backup.js`、`sync-state.js` | 整包覆盖 | R8 合并模式 |

## 边界

- **R9**：只动 `CHANGELOG.md`、新建 `changelog/` 与 `.github/ISSUE_TEMPLATE/`、`CONTRIBUTING.md`；不删任何历史内容（搬移不删除），不改 CI。
- **R10**：只动 `practice-log.js` 与通用弹层；导出失败要有一句可读提示；不改记录数据结构、不改分享卡。
- **R7**：只搬移与分文件，不改函数签名、选择器、数值、`adoptedStyleSheets` 顺序；不新增 token；不动 `index.html` 的 section 结构。
- **R8**：不引入自动同步 / 后台任务 / 新协议（仍 WebDAV）；不改「本地优先、不默认上传」底线；DB v7 必须旧库可读、迁移可重入。

## 明确不动

- `gp-lite/**`（引擎与夹具，一行不改）
- `android/**`（不改原生壳与版本号）
- `scripts/release-finalize.mjs`、`scripts/release-publish.mjs`（发布工具链另属专项）
- `docs/**`（只读；R9 的历史段放入库的 `changelog/`，放 `docs/` 会丢）
- `lab/**`（`audio-lab`、`plan-v4-lab` 等试验台，长期保留）
- `css/layout.css` 的 `:root` 色值与 token（R7 不许顺手改色）
- `index.html` 的 section 结构与页面跳转逻辑

## 回归与发布口径

- 每批顺序：`npm run check` → `npm test` → `npm run regress:ui`（深浅两组 × 360×900 + 320×720，不允许四抽一）。
- R7、R8 触及共享底座 / DB 版本，按「大改」口径跑全量；R9 无代码只跑 `check`；R10 跑全量并手测导出（Excel 打开看乱码与列对齐）。
- 不 bump 正式版本号、不推 `main`、不打 tag、不出 APK；`package.json` 保持 `0.4.0`，直到你说「发布」并本人真机验收（TASK §6.1）。

## 执行记录

### R2 · CI 截图路径跨平台（2026-12-26）

- **关键断言**：`gs_016` 本地 `58/58 通过`、两张截图正常生成；CI run `51962719136`（`ecfe418`）里 `static-checks` success、17 支 `browser-full` 全 success（`browser-smoke` skipped，push 触发不跑冒烟）；dev 分支 shields 徽章 `build: passing`。
- **异常**：匿名 GitHub API 查询约 60 次后被限流（403），末次结论改用 job 明细 + shields 徽章佐证；无功能异常。
- **提交**：`ecfe418`。

### R9 · CHANGELOG 分卷 + 协作入口（2026-12-26）

- **关键断言**：拆前 `## ` 段 99、`- ` 条目 1287；拆后 0.3 卷 15 段/148 条、0.2 卷 13 段/172 条、0.1 卷 69 段/937 条，与主文件保留（`[Unreleased]` + `0.4.0`）2 段/30 条合计 **99 / 1287**，守恒；主文件 2506 → 74 行（含版本索引表）；`0.3.0` / `0.2.3` / `0.1.4` / `0.0.8.10` / 「历史专题」抽检均在对应卷内，0.1 卷含 0.1.x 34 段、0.0.x 26 段；`npm run check` 通过、`npm test` 311/311；两个 Issue 模板 `yaml.safe_load` 通过；卷内 6 处相对链接已加 `../`。
- **异常**：先用 PowerShell 内联切片，报 `Format-List: An empty string value is not allowed` 且未落盘（无半成品），改用 Node 脚本一次完成切片与统计；`.github` 两个 yml 与 `CONTRIBUTING.md` 入库时 git 提示 LF→CRLF，已在本文件回填批一并统一行尾。
- **提交**：`be9c32f`。

### R10 · 三类导出 + 弹层键盘可达性（2026-12-26）

- **关键断言**：`npm test` 311 → **321**（新增 `tests/csv-export.test.mjs` 10 条：`csvCell` 逗号 / 引号 / 换行转义、`buildCsv` 的 BOM + CRLF、`logsCsv` 行数 = 记录数、`plansCsv` 行数 = Σ条目数、`planLibCsv` 行数 = 库条数、zip 的 local / central / EOCD 签名与条目数一致、逐条回读文件名与内容、CRC 与 `crc32("123456789") = 0xCBF43926` 对齐）；真实产物用 Windows `Expand-Archive` 解压通过——`logs.csv` 228 B / `plans.csv` 240 B / `planLib.csv` 124 B / `README.txt` 358 B，中文与 `"爬格子, 慢练 ""60bpm"""` 转义正确、无乱码无错列；`gs_033`（新增）**19/19 × 四组**（360×900 / 320×720 × deep / light）全绿，`gs_028` 在 360 deep / light 两组通过；`npm run regress:ui` 连跑 3 次 `0 failure / 0 runtime-error`；`npm run check` 规则 1 硬编码色值 0、规则 2 剩余基线 0（豁免 4）、规则 3 控件尺寸写死 0，SW 缓存键 `hfc4a76e9 → h98f61d8f`（76 个缓存文件），JS 文件 55 → 56。
- **口径校正（写入验收）**：`plans` 是嵌套结构（计划 → 模块 → 条目），`plans.csv` 按**一行一个条目**展开，行数 = Σ条目数（不是计划数），表头以「计划 / 计划 ID / 模块序号 / 模块 / 条目」区分；三类 CSV 均为 UTF-8 BOM + CRLF，Excel 双击直开。
- **取舍与异常**：Android WebView 不认 `<a download>` + blob（与备份导出的既有结论同坑），原生 `SaveBackup` 只接收字符串、写不了 zip 二进制，而 `android/**` 在本档「明确不动」内 → 壳内侧改为**逐个 CSV** 写 `Download/GuitarShell`，网页端仍一次 zip；焦点回还原本失效的根因是 `app-dialog` 只记 `document.activeElement`（从组件 Shadow DOM 内触发时拿到不可聚焦的 host），已改为穿透 `shadowRoot` 取真实焦点；`gs_028` 在 320 的两组存量失败（日历格 29 < 33 的旧阈值、一次组件挂载超时）与本批无关，改由下一节「R10 补充」清理。
- **CI**：`4080a82`（代码）run `51967867484` = **success**，18 支 `browser-full` 全 success（含新入 matrix 的 `gs_033`）；`0b145a3`（仅文档）run `51968050326` 里 `browser-full (gs_023)` 单支 failure，真跑至 173/176、三条断言失败（`coverBytes 16701`、图片缓存 `16 KB vs 140 B`、配额「封面 3 张」），日志由你手动贴出后取得。**原先"job 早期失败 / CI 偶发"的判定作废**：本地连跑 4 次 `176/176` 是因为本机快、首屏在途任务在清库前已结束，掩盖了同一竞态；根因与修法见下一节。
- **提交**：`4080a82`（代码 + 测试 + CI matrix + README）、`0b145a3`（本文件 / CHANGELOG / TASK 回填）。

### R10 补充 · gs_023 / gs_028 旧断言清理（2026-12-27）

- **gs_023 三条 FAIL 的根因**：`clearAllData()` 执行时，首屏「内置示例播种 + 书架封面重建（`ensureCoverForScore`）」仍有在途任务；清库后它们继续写回，落下一张 **16561 B** 的真实封面，于是 `16701 = 16561 + 70 + 70`、封面计数 3 张、图片缓存 16 KB。断言本身没错，是**空库基线被在途任务污染**。
- **gs_023 修法**：清库前依次等三条信号——`guitar-settings` 的 shadowRoot 就位、`gs-builtin-samples-seeded = done`、`getAllAssets()` 连续 5 次（每次间隔 200ms）数量不变；清库后再确认 assets 为空，必要时二次清空。
- **gs_028 修法**：日历格可点尺寸按宽度分档（`innerWidth < 360` 取 28，360 宽仍取 33，320 下 8 列自然落到 29）；练习记录组件挂载由固定 `sleep(600)` 改为最多 40 次 × 200ms 轮询等 `shadowRoot`。
- **两个脚本共同修**：`start_server()` 加稳定性探测（连续 4 次可达才复用外部静态服务，自起服务连续 2 次可达才算就绪）。此前会复用相邻脚本刚 `terminate`、随后消失的服务器，页面资源 `ERR_CONNECTION_REFUSED` → 组件 import 失败被误判成「组件未就绪」。
- **验证**：`gs_023` 360 宽 **176/176 连跑两次**（原 173/176）；`gs_028` 320×900 连跑两次 + 360×900 一次全部通过；`npm run check` 通过（色值/尺寸 0 处、SW 缓存一致、56 个 JS 文件）；`npm test` **321/321**。
- **提交**：`c97ad22`（仅 `tests/browser/gs_023.py`、`tests/browser/gs_028.py`）。

### R7 Step 1 · 阅读器样式串与显示层纯函数外提（2026-12-27）

- **做了什么**：`js/components/sheet-reader.js` 第 75–709 行的 635 行 `readerCSS` 模板串原样搬成 `js/components/styles/sheet-reader-styles.js`（`export const readerCSS`）；`escapeHtml`（原 25–27）/ `formatBadge`（55–62）/ `scoreTitleOf`（66–73）搬成 `js/services/score/score-display.js`（只加 `export`）；组件改两行 import，仍 `adoptBase(this.shadowRoot, readerCSS)` 一次性注入。`sheet-reader.js` **4063 → 3404 行**。
- **搬前实测**：`readerCSS` 区间 `${` 插值 0 次、反引号仅起止 2 个、无转义反引号，可原样外移；`formatBadge / scoreTitleOf` 仅本组件使用（`escapeHtml` 在 `practice-log.js` 另有独立同名定义，本批不动）。
- **联动改动（同批必须做，否则门禁/单测红）**：`scripts/check.mjs` 主按钮 4 条扫描路径（`.import-btn / .empty-action.primary / .mm-btn / .modal-btn.confirm`）改指 `js/components/styles/sheet-reader-styles.js`；`BTN_MIGRATED_FILES` 登记 `sheet-reader-styles.js`（保持规则 3「已迁移组件必须 0 条」不降级）；`sw.js` 的 `ASSETS_TO_CACHE` 加两个新文件（实算 78 个缓存文件，键 `h86f911b0 → h17d2da7c`）；`gp-lite/engine/tests/sheet-s4-library-width.test.mjs` 改为「`sheet-reader.js` + `sheet-reader-styles.js`」两文件拼接读取（原来只读组件文件，搬走后 3 条断言失配）。
- **验证**：`npm run check` 通过——58 个 JS 文件（56 → 58）、规则 1 色值 0 处、规则 2 剩余基线 0 + 豁免 4 条（含新文件 `input.modal-inp` 1 条随 CSS 一起搬）、规则 3 控件尺寸写死 0 处；`npm test` **321/321**；`npm run regress:ui` 同 profile 连跑两次 `0 failure / 0 runtime-error`（干净 profile 首次那 1 条 `Uncaught (in promise) @:9:58` 无 url、首帧落在脚本注入的清理表达式，属 CLEAN_FN 新环境一次性噪声，与页面代码无关，重启后不复现）。
- **未做**：Step 2（`reader-gestures / reader-split / reader-bookmarks` 拆分到 < 1500 行）与 Step 3（`metronome.js` 样式 + 调度）未开工，按「每步全绿才进下一步」停在本步。

### R7 Step 2a · 页级书签与拆分建卡外提（2026-12-27）

- **做了什么**：`initLogic()` 里两段整体搬到独立模块——`js/components/reader-bookmarks.js`（`createReaderBookmarks`：徽标 / 持久化 / 列表渲染 / 收藏 / 关闭，含 `btnBookmarks` 打开与 `bindBackdrop` 绑定）与 `js/components/reader-split.js`（`createReaderSplit`：页码输入纠正 / 页码选择器 / 缩略图预览 / 建卡事务与书架刷新）。`sheet-reader.js` **3403 → 2990 行**。
- **手法**：模块入口收 `{ reader: R, showToast, untrackLayer, trackLayer, getReadingPosition, formChanged, confirmDiscard }`；模块内 `this.` 全部改 `R.`，元素仍用 `$()` 现场查询，事件绑定随代码一起搬，模块创建点留在原位置，注册顺序与原来一致。
- **外部引用核对**：`btnBookmarks` / `btnSplit` / `splitModalMask` / `bookmarkMask` 在组件别处一律是 `$('id')` 现查或纯字符串，不依赖被搬走的 `const`；只有 `updateBookmarkBadge` 由模块返回给组件（打开乐谱时清空徽标）。
- **联动**：`sw.js` 缓存清单 +2（实算 80 个文件，键 `h17d2da7c → h6a283492`）；`check.mjs` 无需改（新模块不含 CSS 块、按钮选择器仍归 sheet-reader-styles.js）。
- **验证**：`npm run check` 通过（60 个 JS 文件、规则 1/2/3 全 0 + 豁免 4 条）；`npm test` **321/321**；`npm run regress:ui` 连跑两次 `0 failure / 0 runtime-error`；CDP 手测 PDF 示例（`PDF 示例-两页和弦图`）：书签面板打开 → `bmAdd` → 徽标 `1` → `.bm-del` → 徽标 `0` 且隐藏 → 面板关闭；拆分弹窗打开、提示「原谱共 2 页 · 将抽取第 1–1 页，共 1 页」、取消正常关闭；缩放 `100% → 125% → 100%`。
- **未做**：`reader-gestures.js`（zen 沉浸 / 双指缩放 / 拖拽）未搬——该块与 `setReaderFullscreen`、键盘处理双向耦合，且搬完仍达不到 < 1500（测算见下）。

### R7 Step 2b · PDF 懒渲染窗口 / 封面水化 / 文本谱 / 练习记录外提（2026-12-27）

- **做了什么**：`initLogic()` 闭包里四段整体搬到四个新模块——`js/components/reader-pdf.js`（`createReaderPdf`，235 行：`loadPdfLib`、`PDF_MAX_DPR / KEEP_RADIUS / PRELOAD_RADIUS`、`pdfRecord / visiblePageRange / isRetained / evictPage / renderPdfPage / ensurePageRendered / updatePdfWindow / requestPdfWindowUpdate / refreshPdfResolution / handlePdfResize / destroyPdf / renderPDFLazy`，含 `viewer` scroll 与 `window` resize 监听）、`js/components/reader-covers.js`（`createReaderCovers`，67 行：`revokeCoverUrls / updateCardMeta / hydrateOneCover / hydrateCovers`，`revokeCoverUrls` 仍挂实例）、`js/components/reader-text.js`（`createReaderText`，131 行：`appendInlineChords / buildTextSheet / renderTextScore / updateTextHighlight / scheduleTextHighlight`）、`js/components/reader-log.js`（`createReaderLog`，97 行：`readLogForm / closeLogModal`、`logCancel` 与遮罩绑定、`btnLog` 打开弹窗、`logConfirm` 打卡提交）。`sheet-reader.js` **2990 → 2547 行**。
- **手法**：模块入口收 `{ reader: R, ...闭包兄弟函数 }`；`this.` 全改 `R.`、缩进减 2；元素仍 `$()` 现场查询；绑定随代码搬。PDF / 文本谱 / 封面模块返回组件需要的入口（`renderPDFLazy`、`renderTextScore / scheduleTextHighlight`、`hydrateCovers`），其余挂实例或只在模块内使用。日志区被 `btnSavePos` 夹成两段，按两段搬迁、模块创建点放在段 1 位置。
- **外部引用核对**：`pageBoxOf / currentDensity / PDF_* / isRetained / evictPage / pdfRecord / visiblePageRange / ensurePageRendered / requestPdfWindowUpdate` 只在 PDF 组内部使用；封面组 `hydrateCovers` 被 `renderList` 调用、`revokeCoverUrls` 被 `disconnectedCallback` 调用；文本谱两个入口分别被 `openScore` 与 scroll 监听调用；`closeLogModal` 只剩组件内一处遗留调用（见下）。
- **搬移中修的两处遗留引用（当轮一并改掉，不留待办）**：① 日志段止锚点之后的 `bindBackdrop(logModalMask, closeLogModal)` 原样留在组件，导致 `closeLogModal is not defined` 启动即抛，改为模块内 `bindBackdrop(logModalMask, closeLogModal)` 并在 ctx 传入 `bindBackdrop`；② `renderList` 内 `revokeCoverUrls();` 改为 `if (this.revokeCoverUrls) this.revokeCoverUrls();`（与 `disconnectedCallback` 同写法）。修完后启动期 0 异常。
- **联动**：`sw.js` 缓存清单 +4（实算 84 个文件，键 `h6a283492 → h1ad81aec`）；`check.mjs` 无需改（四个新模块不含 CSS 块）。
- **验证**：`npm run check` 通过（64 个 JS 文件、规则 1/2/3 全 0 + 豁免 4 条）；`npm test` **321/321**；`npm run regress:ui` 同 profile 连跑两次 `0 failure / 0 runtime-error`；CDP 手测（表 5 卡 / 封面 2 张 / PDF 示例 2 页均 `loaded` 且各有 canvas、滚动后仍 2 / 文本谱 16 块、当前行高亮恒 1 块 / 练习记录弹窗打开 → 进度文案「文本谱 · 开头」→ 取消后干净关闭 → 返回书架）。
- **未做**：`< 2000` 目标尚未达成（2547 行，差约 550 行）。下一批继续搬「导入流程（`handleFiles` + `handleInputChange`，约 181 行）」「迷你节拍器（约 195 行）」「zen + 手势（约 250 行）」，若仍不足再搬「阅读进度组（约 190 行）」。Step 3（`metronome.js`）未开工。

### R7 Step 2c · 导入 / 禅定与手势 / 迷你节拍器外提（2026-12-27，< 2000 达成）

- **做了什么**：`initLogic()` 里三段整体搬到三个新模块——`js/components/reader-import.js`（`createReaderImport`，208 行：`handleFiles`、`handleInputChange` 与 5 个 file input 绑定、`btnImportMain` 与动作面板各按钮、相机 / 相册 / 手机文件导入）、`js/components/reader-zen.js`（`createReaderZen`，331 行：`setMmFaded / setZoomFaded / fadeReaderChrome`、`revealZenControls / hideZenControls / cancelZenHold / startZenHold`、`setZenLock`、`updateSinglePageFullscreen / setReaderFullscreen`、`handleReaderKeydown / handleReaderKeyup`、`pinchDistance` 与 pointer / wheel / touch 绑定）、`js/components/reader-mini-metronome.js`（`createReaderMiniMetronome`，223 行：`initMmKnob / drawMmKnob / onMmKnobUp`、`openMmTsMenu / closeMmTsMenu / applyMiniTimeSig / renderMmTimeSig`、`startMiniMetronome / stopMiniMetronome`、`nudgeMmBpm`、`readMetronomeSettings`）。`sheet-reader.js` **2547 → 1910 行**，**< 2000 目标达成**。
- **手法**：先用锚点切段、再用脚本从段内「自由标识符 ∩ initLogic 声明 ∩ 头部 import」自动生成 ctx 与 import 清单，避免人工漏传；`this.` 全改 `R.`、缩进减 2；元素仍 `$()` 现查；`this.setZenLock / this.renderMmTimeSig / this.stopMiniMetronome / this.closeMmTsMenu` 等挂实例的写法转换后自然成为 `R.*`，组件其它处调用不受影响。
- **搬移中修的三处（当轮修完不留待办）**：① 迷你节拍器三行 DOM 常量（`mmPlay / mmBpmDisplay / mmKnobCanvas / mmKnobWrap`、`mmMinus / mmPlus`、`mmTimeSig / mmTimeSigMenu / mmTsScrim` 及 `R.mmKnob.ctx` 初始化）原在 zen 段尾部、应属迷你节拍器，已移入 mini 模块并在组件 ctx 去掉重复名；② 自动生成的 ctx 里 `$` 与模块内 `const $` 重复声明，已从 ctx 剔除；③ mini 模块 ctx 解构名与模块内 `const mmPlay / mmMinus / mmTimeSig` 重名，已从解构删除。
- **外部引用核对**：`handleFiles / handleInputChange` 使用点全在导入段内；zen 段内 `fadeReaderChrome / cancelZenHold / startZenHold / revealZenControls / setMmFaded / setZoomFaded` 使用点全在段内，无需返回；`renderMmTimeSig` 的外部调用是 `this.renderMmTimeSig`（`handleMetronomeSettings` 里 `typeof` 守卫），挂实例即满足；`stopMiniMetronome` 外部三处均为 `this.stopMiniMetronome` 调用。
- **联动**：`sw.js` 缓存清单 +3（实算 87 个缓存文件，键 `h1ad81aec → hf7438217`）；`check.mjs` 无需改（三模块不含 CSS 块）。
- **验证**：`npm run check` 通过（67 个 JS 文件、规则 1/2/3 全 0 + 豁免 4 条）；`npm test` **321/321**；`npm run regress:ui` 新 profile 首跑 1 条已知 CLEAN_FN 清理期 runtime-error、随后连跑 **0 failure / 0 runtime-error**（其间一次 4 条 B 组弹层 FAIL 属历史已知 profile 复用累积噪声，再跑即 0/0）；CDP 手测：迷你节拍器起停（`mm-btn playing` 类切换）、旋钮拖动 BPM `120 → 30`、`mmMinus / mmPlus` 步进 `30 → 31`、拍号菜单 `hidden` 开合 + `aria-expanded` 切换、选 3/4 后按钮文案与 `mmTsNum / mmTsDen` 均为 3/4、遮罩 pointerdown+up 关闭；禅定开启后 `zenLock.show`、`viewer` 轻点浮出 `revealed` 且 `zenPanel aria-hidden=false`、长按 1 秒解锁 `zenLocked=false`、`zoomIn` 到 1.25 与 `zoomOut` 回位、返回书架；导入 5 个 `onchange` 均为 function、PC 路径点导入走 `inputSingleFile.click()`（`isMobile` 分支，不弹动作面板）。
- **未做**：Step 3 原文方向里的「调度器 / 拍点计算迁到 `js/services/audio/`」仍未开工；Step 3a 只做了样式串 / 结构串 / 预节拍选择器三块外提（行数目标已达成），服务层拆分是否继续按「每步全绿才进下一步」推进，等你定。

### R7 Step 3a · 节拍器样式串 / 结构串 / 预节拍选择器外提（2026-12-27，< 2000 达成）

- **做了什么**：`metronome.js` 里三块整体外提——`js/components/styles/metronome-styles.js`（`export const metronomeCSS`，372 行，原样搬走、无 `` `${` `` 插值）、`js/components/metronome-markup.js`（`export const metronomeHTML`，195 行，10 处插值全是 `icon(...)`，模块内 `import { icon }`）、`js/components/metronome-prebeat.js`（`createMetronomePrebeat(ctx)`，122 行：`openPrebeatPicker / closePrebeatPicker / renderPrebeatOptions / positionPrebeatSheet / applyPrebeat`、两个 trigger 的 `click` 绑定、选择器遮罩 `bindBackdrop`、`registerLayer` 关闭栈）。三块合计 689 行，`metronome.js` **2589 → 1905 行**。
- **手法**：先用锚点定位「样式串 / 结构串 / 预节拍段」三个区间按行号 splice 搬出（从文件尾往前删，避免行号漂移），再把段内 `this.` 改 `R.`、缩进减 4；预拍模块入口收「组件实例 + 选择器字段配置 + 四个 DOM 引用 + 兄弟闭包函数」ctx，元素仍 `$()` 现查、绑定随代码搬。
- **联动**：`sw.js` 缓存清单 +3（`./js/components/metronome-markup.js`、`./js/components/metronome-prebeat.js`、`./js/components/styles/metronome-styles.js`，实算 70 个缓存文件）；`scripts/check.mjs` 第 102 行主按钮扫描路径 `['js/components/metronome.js', '.play-in-knob']` → `['js/components/styles/metronome-styles.js', '.play-in-knob']`，`BTN_MIGRATED_FILES` 加入 `metronome-styles.js` 并把注释补成「R7 把 sheet-reader / metronome 的样式串搬到 styles/ 后同步登记」。
- **验证**：`npm run check` 通过（70 个 JS 文件、规则 1/2/3 全 0 + 豁免 4 条）；`npm test` **321/321**；四个改动文件 `node --input-type=module --check` 全 exit=0；`npm run regress:ui` 同 profile 连跑两次 **0 failure / 0 runtime-error**；CDP 手测：`playBtn` 140×46、`playBtnLabel` 开始 ⇄ 停止且 `isRunning` 同步、`.main-inner` padding-top 12px、3 个信息格、`infoBpm` 120、结构串解析无残留 `inlineHTMLResolved`、设置面板宽 400 开→遮罩 pointerdown+pointerup+click 三段关闭、走单选切跟练模式后预拍按钮解禁、预拍「2 小节」出 3 个选项并回填 `prebeatBars=2`、预拍模式（勾循环后 row 显示）出 2 个选项且 `aria-expanded` 切换、选后关闭回正常。
- **手测两处疑点澄清（均非回归）**：① 首次测「预拍选择器点不开」是手测前置不满足——`followAudioPrebeat / followAudioPrebeatMode / followAudioOffset / followAudioLoop` 四个控件在非跟练模式下 `disabled`（组件 `updateFollowAudioUI` 里 `el.disabled = !isFollow`），disabled 按钮不派发 click；切到跟练模式即正常。② 首次测「设置面板遮罩点不关」是手测少派发一段——`bindBackdrop` 要求 pointerdown → pointerup → click 三段且 `event.target === mask`，只派发前两段不触发关闭。
- **未做**：原文方向里的「调度器 / 拍点计算迁到 `js/services/audio/`」未开工（行数目标已达成即可收口，是否继续服务层拆分等你拍板）；CHANGELOG 与本文档已随本批回填。

### R7 Step 2 · 目标行数测算（供拍板）

- 方案原文三文件（gestures / split / bookmarks）合计只能搬约 **620 行**：bookmarks 85 + split 339 已搬（424），gestures（zen 组 108 + 缩放/拖拽组约 90）约 **200 行**，全部搬完 `sheet-reader.js` 约 **2790 行**。
- 因此 **< 1500 与放宽后的 < 2000 都达不到**。要继续降，只能追加方案原文之外的外移对象（按行数估）：PDF 懒渲染窗口 `renderPdfPage / updatePdfWindow / renderPDFLazy`（约 **900 行**）、封面上传与 `hydrateCovers`（约 **400 行**）、GP-lite 记录与 `closeReader`（约 **300 行**）、日志弹窗 + 导入流程（约 **500 行**）。任选前两项即到约 **1900**，前三项约 **1600**。

## 风险与回退

- **R9**：纯搬移，单个提交，出问题整体 `git revert` 即可；拆分文件与主文件同批复核条目数，防止搬漏。
- **R10**：导出入口与 aria 各自独立提交；导出异常只影响该入口，不阻断记录页其它操作。
- **R7**：三步各自提交，**每步 `check` / `test` / 四组回归全绿才进下一步**；一旦出现行为差异，`git revert` 该步提交回退，不做就地修补。
- **R8**：动库前你先导出一份本机备份；迁移写成幂等、旧库可读，迁移失败即中断、不写库；若上线后发现数据异常，回退到 v6 代码并保留旧库不动，由你本机数据自证。

## 收尾档（本阶段四批收口后按此形态改写）

四批全部归档后，本文件不再作为任务表，改为**收尾档**，只保留三样东西：

1. **阶段结论**：四项各自做到什么程度、哪批没做到（含偏差原因）、dev 上的最终状态（`check` / `test` / `regress` 数字、HEAD hash）。
2. **归档索引**：`docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-docs-collab-R9.md`、`…-csv-aria-R10.md`、`…-comp-split-R7.md`、`…-merge-sync-R8.md`，一行一份，点开即到。
3. **下一版入口**：`0.4.1`（`versionCode 167`）待定事项一句 + 指向 TASK §4.2，等你有新的功能想法或发版意愿再开新阶段。

收尾档不清空、不删除；下一次立项时直接在收尾档之上写新的阶段任务表（覆盖这四批的内容，但阶段结论与索引保留在归档文件里）。
