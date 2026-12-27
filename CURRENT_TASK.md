# CURRENT_TASK（阶段：整改剩余 R7–R10 · 追加 R11 导出后缀）

- **状态**：**九批全部完成**——`R2`（CI 截图路径，`ecfe418`）、`R9`（CHANGELOG 分卷 + 协作入口，`be9c32f`）、`R10`（三类导出 + 弹层键盘可达性，`4080a82`）、`R7`（拆分超大组件，`98b986f`）、`R8`（记录级合并同步，2026-12-27）、`R11`（壳内导出后缀修正，2026-12-27）、`R12.1` / `R12.2` / `R12.3`（云同步卡片收口、表单精简与观感二次微调，2026-12-27，追加批）。本文件已转**收尾档**（阶段结论 + 归档索引 + 下一版入口）。
- **基线**：`0.4.0` / `versionCode 166`；R8 收口后 `npm test` **335**、`npm run check` 0 违规（72 个 JS 文件）。
- **目标版本**：不设；本档只在 dev 累积，`package.json` 保持 `0.4.0`。发版直到你说「发布」并本人真机验收（TASK §6.1）再由你定。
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
| `R7` | 拆分超大组件 | P2 | 落点：`js/components/sheet-reader.js`（4062 行）、`js/components/metronome.js`（2589 行）。改法三步分开做：①CSS 模板串 → `js/components/styles/*-styles.js`，纯函数 → `js/services/score/`；②手势 / 页段拆分 / 页级书签拆成 `reader-gestures.js`、`reader-split.js`、`reader-bookmarks.js`，组件类只留渲染与绑定；③`metronome.js` 样式 + 调度 / 拍点计算进 `js/services/audio/` | 拆分前后 `check` / `test` / 四组回归全绿且行为零变化；`sheet-reader.js` 与 `metronome.js` 均降到 **< 1500 行**（确实拆不动可放宽到 < 2000，须在当批执行记录写明原因）；无循环引用 | 已完成（`98b986f`，放宽 < 2000，归档 `…-comp-split-R7.md`） |
| `R8` | 记录级合并同步 | P2 | 落点：`js/services/storage/db.js`（`DB_VERSION = 6`）、`js/components/cloud-sync.js`、`js/services/storage/backup.js`、`sync-state.js`。改法：先 DB v7 给 `logs` / `scores` 补稳定 `uid` 并迁移；再写幂等合并纯函数（并集、同键取 `updatedAt` 较大、**只增改不传播删除**）；同步面板加「合并同步」模式，保留「上传备份 / 覆盖本地」兜底 | 两台设备各加一条记录，合并后两边都有；同一份数据连合两次结果不变；同 `uid` 冲突按 `updatedAt` 取值可解释；本机已删记录不会被合并拉回（删除只由整包覆盖承担） | 已完成（2026-12-27，归档 `…-merge-sync-R8.md`） |
| `R11` | 壳内导出后缀修正（`R10` 真机回归发现的漏项） | P1 | 落点：`android/app/src/main/java/com/guitarshell/SaveBackupPlugin.java`（`MIME_JSON` 写死）、`js/components/practice-log.js`（`saveFilesNative()`）。改法：插件 `save` 增加可选 `mimeType` 参数并按扩展名兜底（`.csv → text/csv`、`.txt / .md → text/plain`、其余 `application/json`），`MediaStore.DISPLAY_NAME` 与 `MediaScanner` 都用该值；JS 侧按文件扩展名传 `mimeType`。备份 JSON 不传该参数、行为不变 | 真机点一次导出：`Download/GuitarShell` 里出现 `…-logs.csv` / `…-plans.csv` / `…-planLib.csv` / `…-README.txt`（**不再带 `.json` 后缀**）；WPS / Excel 双击能直接按 CSV 打开、中文不乱码；备份 JSON 导出仍是 `.json` 且可恢复 | 已完成（2026-12-27，自验通过，待你复验 Excel 直开） |
| `R12.1` | 云同步卡片收口（滚动条形变 + 重复状态 + 上次失败） | P2 | 落点：`js/components/settings.js`（`.body` 滚动容器、云同步卡片标记）、`js/components/cloud-sync.js`（`refreshStatus` / `renderState` / `paintStatus` / `lastFailureSuffix`）。改法：① `.body` 加 `scrollbar-gutter: stable` 并把滚动条做细，展开卡片时不再因滚动条出现而整列变窄；② 删掉折叠头下的 `cloudDetail`，状态只写在「测试连接」下方的 `cloudSyncState`，收起态的摘要仍由折叠头右侧 `cloudStatusText` + 圆点承担，失败原因（含下一步）并入 `cloudSyncState`，不丢信息；③ 删掉常驻的「上次失败 时间：原因」后缀（当轮失败已有原因 + 重试），圆点变红即表示最近失败过 | 320 / 360 宽下展开云同步前后卡片 `width` 不变；同一状态不再出现两行相同文案；失败时「测试连接」下方能读到原因与下一步、摘要行显示「上传失败」、圆点变红；正常态下无「上次失败 …」这种常驻长句 | 已完成（2026-12-27，真机自验：卡片恒宽、状态只一行） |
| `R12.2` | 云同步表单精简 + 应用密码提示前置 | P2 | 落点：`js/components/settings.js`（云同步表单标记与样式）、`js/components/cloud-sync.js`（`loadForm` / `readForm` / `forgetPassword`）。改法：① 页首 hint 只留「坚果云 WebDAV · 手动上传 / 下载」，「使用应用密码，不填登录密码」改到应用密码输入框下方、用强调色 + 加粗 + 图标，placeholder 写「应用密码（不是登录密码）」；② 备份路径 / 同步通道收进二级折叠「高级」，默认收起，收起时行尾显示当前值摘要（路径 · 自动/自定义通道）；③ 已保存凭据时账号与密码区收成一行摘要（脱敏账号 + 已记住密码 + 「更换」），点「更换」才展开两个输入框；未保存时照旧直接展开；④ 记住密码与「清除」并进账号行右侧；折叠态下四个 `input` 仍留在 DOM（用 `hidden` 隐藏），`readForm()` 取值路径不变 | 已记住密码时展开只看到 1 行账号摘要 + 「高级」折叠 + 动作按钮，比改前少约 100px；点「更换」能编辑、改完「测试连接」走新值；「清除」后摘要消失、输入框重新展开；高级折叠展开能改路径与通道，收起后摘要同步刷新；应用密码下方提示是强调色且能一眼看到 | 已完成（2026-12-27，真机自验：摘要一行 + 高级折叠 + 提示前置） |
| `R12.3` | 云同步观感二次微调（滚动条粗细 / 状态行去框 / 删提示 / 三处分隔线） | P2 | 落点：`js/components/settings.js`（`.body` 滚动条覆盖、`.cloud-state`、`.cloud-rule`、云同步卡片标记）、`js/components/cloud-sync.js`（`syncRememberHint` / `setHint`）。改法：① 删掉自写的 `width: 8px` 与 `-track` 规则，粗细回到 `base-sheet` 全局档（与书架同一条规则），仅保留滑块颜色 `--shadow-rgb .28`；② `.cloud-state` 去背景、去边框、去圆角，`padding` 收到 2px，保留 `min-height` 防状态换行时下方按钮跳动；③ 删 `#cloudRememberHint` 整行与 `syncRememberHint()` 里的三档文案（`setHint` 已无调用者一并删除），只留行显隐与「清除」按钮逻辑；④ 三处插 `<hr class="cloud-rule">`（`1px` + `--line-soft`）：页首 hint 与账号区之间、账号区与「高级」之间、「高级」折叠体与「测试连接」之间 | 展开云同步：滚动条粗细与书架一致、不是 8px 宽块；状态行是纯文字、无框；记住密码下无任何提示句；三处淡分隔线可见，「高级」收起时第三处仍在；卡片宽度在展开前后不变 | 已完成（2026-12-27，`gs_023` 191/191，真机自验：浅色 / 深色两主题下滚动条与书架同粗、状态行无框、无提示句、三条淡线可见） |

## 拍板记录（2026-12-26）

开工前三条待定事项已当轮定下，后续按此执行，不再反复问：

1. **R8 删除语义取 ①「不做删除合并（只增改）」**。合并模式只把两边并集合并进来、同 `uid` 取 `updatedAt` 较大者；**删除不在合并里传播**——本机删掉的记录，若另一台还留着，下次合并会再次出现。要彻底删掉就走「云端备份覆盖本机」这条路。执行到 R8 时按此实现，不再另议。
2. **R10 导出范围覆盖三类**：练习记录（`logs`）、计划（`plans`）、内容库（`planLib`）。不限定先只做 logs，三类同批交付；导出结果要能 Excel 直接打开。
3. **R7 拆分粒度按 `< 1500 行`**（规划建议值）；确实拆不动的文件可放宽到 **< 2000 行**，但必须在当批执行记录里写明哪个文件、为什么放宽，不许默默超标。
4. **R9 拆三卷，不是四卷**：`changelog/CHANGELOG-0.1.md`（标题写「0.1 及更早」，**`0.0.x` 全部并入**，含 `0.0.5.6`–`0.0.8.10` 与结尾的「历史专题：阅读进度双轨制」）、`-0.2.md`、`-0.3.md`。文中的历史 `[Unreleased]` 段（第 669 / 700 / 745 / 768 / 801 / 842 / 881 行等 8 处）当作当时未归类条目的快照，**原样保留在所属分卷，不删不并**——它们是「当时没更新文档 / 跳版本发布」留下的痕迹。

## 拍板记录（2026-12-27）

5. **`R1` 不补 LICENSE**：不新增 LICENSE 文件、不改 `package.json` 的 `license` 字段；TASK §4.2 表里这一行继续保留（不当作完成移出）。
6. **`R5.2` 继续留在 TASK**：云端 `.prev` 轮转仍按搁置处理，口径不变（备份 < 10 MB 才留 `.prev`，不设界面开关）。
7. **`R10` 导出入口维持现状**：不迁移到「数据与备份」、不合并两个导出入口、不改文案；理由是 CSV 只对人有用（对 App 无内部数据源价值），低频动作不值得为它重构 UI 与断言。
8. **`R11` 现在修**：`R10` 真机复验发现壳内导出的四份文件被 MediaStore 追加成 `xxx.csv.json` / `xxx.txt.json`（`SaveBackupPlugin` 的 `MIME_TYPE` 写死 `application/json`），证明确属验收漏项；按「保留导出功能就让它真能用」处理，作为本任务书第 6 批执行，含一次 dev 包真机验证。
9. **`R12` 云同步卡片按建议落地、拆两批**（2026-12-27 你逐条确认）：`R12.1` = 滚动条形变（`scrollbar-gutter: stable` + 细滚动条）+ 删 `cloudDetail` 只留 `cloudSyncState` + 删常驻「上次失败」后缀；`R12.2` = 应用密码提示贴到输入框（强调色 + 占位文案）+ 路径/通道收进「高级」折叠 + 已记住密码时账号区收成一行摘要 + 记住密码并入账号行。理由：`R12.1` 是 CSS / 文案 / 状态写入，改动集中、断言好写；`R12.2` 改交互态（摘要 / 编辑两态），单独一批、返工不牵连。折叠态四个 `input` 必须留在 DOM（`hidden` 隐藏），否则 `readForm()` 读空。
10. **`R12.3` 云同步观感二次微调**（2026-12-27 你拍板）：① 滚动条粗细对齐书架——删掉 `R12.1` 自写的 `width: 8px`，回到 `base-sheet` 全局档（插件与书架同一套 `*::-webkit-scrollbar` + `scrollbar-width: thin`），只保留滑块颜色覆盖（`--shadow-rgb .28`），颜色不动；② 「上次同步」状态行去框（去背景、去边框、去圆角，`padding` 收到 2px，保留 `min-height` 防跳动）；③ 记住密码下方提示整行删除（勾选态的 AES 长句与未勾选态的「只在本次填写中有效」一起去掉，`syncRememberHint()` 只留行显隐与「清除」按钮逻辑）；④ 三处分隔线用 `--line-soft`（淡的，你选的），位置：页首 hint 与账号区之间、账号区与「高级」之间、「高级」折叠体与「测试连接」之间，统一 `<hr class="cloud-rule">`，保证「高级」收起时第三处线仍在。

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
| `js/components/sheet-reader.js` | 4062 → 1910 行（已完成） | R7 主目标 |
| `js/components/metronome.js` | 2589 → 1905 行（已完成） | R7 第 ③ 步 |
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
### R7 · 拆分超大组件（已归档）

- 执行记录（Step 1 / 2 / 2a / 2b / 2c / 3a）与批次结论已随批次移入 `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-comp-split-R7.md`。
- 结果：`sheet-reader.js` 4063 → 1910、`metronome.js` 2589 → 1905（均 < 2000，放宽原因见归档）；提交链 `27f1224 → c3091be → ef90276 → a086c00 → 98b986f`。

### R8 · 记录级合并同步（2026-12-27，本阶段最后一批）

- **Step 1 · DB v7 + uid**：新增 `js/services/storage/uid.js`（`newUid()` 时间戳式；`deriveUid(kind, parts)` 双种子 FNV-1a 32 位，同内容在任何设备算出同键；`scoreUidOf()` = `uid || deriveUid('score',[fileHash,name,createdAt])`；`logUidOf()` = `deriveUid('log',[name,minutes,bpm,createdAt,scoreId])`）。`db.js` 升 `DB_VERSION 6 → 7`，`onupgradeneeded` 末尾用 `openCursor` 逐条回填 `uid`；`addScore` / `addLog` 写 `newUid()`；`bulkImport` / `replaceAll` 写 `scoreUidOf(item)` / `logUidOf(item)`。`backup.js` 导出带 `uid`、恢复写 `scoreUidOf(item)`；`sw.js` 缓存 +`uid.js`；新增 `tests/uid-merge-key.test.mjs` 5 条。CDP 手测：先在同源静态页建 v6 老库（legacy scores / logs 无 uid），再打开 App 触发升级 → `dbVersion 7`、legacy score uid `score-3ab90833df0d22f7`、legacy log uid `log-ed883e259c739899` 与 `deriveUid` 期望值逐字一致，全库有 uid、无重复、零异常；走 UI 打卡新增的记录拿到时间戳式 uid（非派生态）。
- **Step 2 · 合并纯函数**：新增 `js/services/storage/merge-sync.js`（`MERGE_RULES` 四表口径、`mergeList` 返回 `{merged, stats}`、`mergeSnapshot` 一次合四表、`describeMergeStats` 出中文摘要；同键时间相等保留本机、缺键跳过）；新增 `tests/merge-sync.test.mjs` 9 条（并集 / 取新 / 本机较新不被覆盖 / 连合三次幂等 / 不传播删除 / 旧备份无 uid 派生同键不重复 / plans 缺 id 跳过 / 四表合并 / 摘要文案）；`sw.js` 缓存 +`merge-sync.js`。
- **Step 3 · 接线**：`db.js` 新增 `mergeAll()`（四表同一事务，`onReadDone` 计数在 `onsuccess` 同步回调里就绪，避免事务提前提交；无同键 → `add` 并剥 `id`、同键较新 → `put` 保留本机 id、否则计 `kept`，`tx.oncomplete` 回 `{stats}`）；`backup.js` 抽出 `decodeScoreEntries()` 供恢复与合并共用（解码失败一条都不写），新增 `mergeBackup(payload)` → `{stats, keptLocalPlans}`（`schema >= 4` 才认云端的 plans）；`settings.js` 云同步卡片在「覆盖本地 / 上传备份」之后加「合并同步」按钮；`cloud-sync.js` 绑按钮、`renderState()` 禁用清单加 `btnCloudMerge`、`taskLabel()` 加「正在合并」、新增 `merge()`（`readForm` → `stat`（云端无备份则提示先上传）→ `download` → `validatePayload` → 确认弹层（明写「只新增和更新，不删除本机已有的数据」+ 本机 / 云端 / 备份时间）→ `mergeBackup` → `writeSyncState` → 派发 `gs-data-changed` / `log-updated` → toast 摘要；失败走 `fail('merge', …)` 带重试）。
- **验证**：`npm run check` 通过（**72 个 JS 文件**，规则 1 色值 0、规则 2 剩余基线 0 + 豁免 4、规则 3 控件尺寸 0）；`npm test` **335/335**（R7 收口 321 + 14）；`npm run regress:ui` 同 profile 连跑两次 **0 failure / 0 runtime-error**；CDP 手测合并链路——本机 2 条记录（本机A / 共同B）+ 1 份乐谱，云端 2 条记录（其中一条与本机「共同B」**同 uid**）+ 1 份乐谱 + 1 个计划：第一次 `scores added 1 / logs added 1 + kept 1 / plans added 1`，第二次四表 **全 kept、计数不变（3 记录 / 2 乐谱 / 1 计划）**，本机独有的「本机A」与「本机乐谱」未被删；UI 侧空表单点「合并同步」提示「请先填写账号」，填假 WebDAV 时进入「正在检查云端文件…」忙态、按钮禁用，`stat` 失败后落到「云端还没有备份，先上传一次再合并」并正常收忙，全程零未捕获异常。
- **异常与踩坑**：① `about:blank` 上下文调 `indexedDB.deleteDatabase` 抛 `SecurityError`，改在同源静态页建 / 删库；② Service Worker 与浏览器磁盘缓存会继续供旧的 `backup.js` / `cloud-sync.js`，手测里先后出现 `mergeBackup is not a function` 与 `ctrl.merge is not a function`，最终靠「unregister SW + 清 caches + 关 CDP 缓存 + 重载」才拿到新代码——**下次验证线上同步前先清一次站点缓存**。
- **未覆盖**：真实 WebDAV（坚果云）端到端「下载 → 合并」只有代码审读 + `mergeBackup` 层手测，需你真机用真实云端备份验证一次。
- **提交**：`cdb3a69`（代码 + 单测 + SW 缓存），文档回填另一次提交。

### R11 · 壳内导出后缀修正（2026-12-27，追加批次）

- **触发**：`R10` 真机复验发现导出四份文件被存成 `guitarshell-export-20261227-logs.csv.json` / `…-plans.csv.json` / `…-planLib.csv.json` / `…-README.txt.json`（字节数正确、后缀多一段），Excel 双击按 JSON 解析失败。属 `R10` 验收漏项（当时只核了「目录里有 4 个文件」与 toast 文案，没核后缀、没用表格软件真开）。
- **根因**：`SaveBackupPlugin.java` 把 `MIME_TYPE` 写死 `application/json`（`writeWithMediaStore` 的 `MediaColumns.MIME_TYPE` 与 `writeToPublicDownloads` 的 `MediaScannerConnection.scanFile` 两处）；MediaStore 见 `DISPLAY_NAME` 的 `.csv` / `.txt` 与实际 MIME 不符，按 MIME 追加 `.json`。JS 侧文件名本身是对的。
- **改法**：① `SaveBackupPlugin` 新增 `MIME_CSV` / `MIME_TEXT` 与 `resolveMime(fileName, requested)`（显式 `mimeType` 优先，否则按扩展名兜底：`.csv → text/csv`、`.txt / .md / .cho → text/plain`、其余 `application/json`）；`save()` 与 `storagePermissionCallback` 取 `call.getString("mimeType")`，`writeBackup` / `writeWithMediaStore` / `writeToPublicDownloads` / MediaScanner 全链路用该值。② `practice-log.js` 新增 `mimeOfFile(name)`，`saveFilesNative()` 逐个文件带 `mimeType`。备份 JSON 调用不传该参数，走 `application/json` 默认，行为不变。
- **验证**：`npm run check` 通过（72 个 JS 文件、规则 1/2/3 全 0 + 豁免 4）；`npm test` **335/335**；`npm run regress:ui` 同 profile 连跑两次 **0 failure / 0 runtime-error**（干净 profile 首跑仍有 1 条已知 `EXCEPTION: Uncaught (in promise) @:9:58` 噪声）。
- **真机自验（助手通过 adb 操作，待你复验）**：装 `dist/dev/GuitarShell-dev-20261227-1645-659868b-dirty.apk`（`versionName 0.4.0-dev.20261227-1645`、`versionCode 166`），先清掉旧的四份 `.json` 残留，再在记录页点导出：`Download/GuitarShell` 得到 `…-README.txt`（360 B）/ `…-logs.csv`（1170 B）/ `…-planLib.csv`（978 B）/ `…-plans.csv`（224 B），**后缀不再带 `.json`**、字节数与修前一致；`adb pull` 回读 `logs.csv` 首四字节 `EF BB BF E6`（UTF-8 BOM 在）、表头 `日期时间,时长(分钟)…` 中文正常。
- **未覆盖**：WPS / Excel 双击开表由你真机确认；旧版 Android（`SDK <= P`）走 `writeToPublicDownloads` 分支未单独验（手上设备为 Android 13）；备份 JSON 导出未再点一遍（该路径不传 `mimeType`，代码未变）。

### R12.1 · 云同步卡片收口（2026-12-27，追加批）

- **背景**：你 2026-12-27 提三条真机观感——① 展开云同步瞬间所有卡片变窄（滚动条出现挤占布局宽度）；② 折叠头下的状态说明与「测试连接」下方那行内容重复；③ 常驻的「上次失败 时间：原因」太长、占地方。
- **改法**：`settings.js` 的 `.body` 加 `scrollbar-gutter: stable`，滚动条收细到 8px（轨道透明、滑块用 `--shadow-rgb` 半透明）；删掉 `<p class="fold-note" id="cloudDetail">`；`cloud-sync.js` 的 `paintStatus` 去掉 detail 参数、`refreshStatus` 只写 `cloudSyncState`、`renderState` 失败态写 `failureNote()`（原因 + 下一步）而不是只写标题；删掉 `lastFailureSuffix()` 与 `readCloudFailure` 导入（当轮失败已有原因 + 重试，圆点变红表示最近失败）。
- **验证**：`npm run check` 通过（72 个 JS 文件、规则 1/2/3 全 0 + 豁免 4）；`npm test` 335/335；`npm run regress:ui` 同 profile 连跑两次 0 failure / 0 runtime-error（全新 profile 首跑仍是已知 1 条 `EXCEPTION @:9:58` 噪声）；`gs_023` 360 宽 187/187（新增「展开云同步后卡片宽度不变」「折叠头下不再有独立状态说明行」「正常态不再有上次失败常驻长句」三条断言；旧 `cloudDetail` 断言全部改指 `cloudSyncState`）；`gs_015` 通过（`detailRemoved: true`、失败态 `state` 含「不可达」）。
- **真机自验**：装 `GuitarShell-dev-20261227-1735` 后在设置抽屉展开云同步——卡片宽度稳定、右侧只出现 overlay 滚动条且不挤内容；状态只出现一行「上次同步 12月27日 16:01 · 本机已是最新」；无「上次失败」长句。

### R12.2 · 云同步表单精简 + 应用密码提示前置（2026-12-27，追加批）

- **改法**：① 页首 hint 只留「坚果云 WebDAV · 手动上传 / 下载」，应用密码提示改成 `cloud-field-warn`（`--accent-text` + 字重 600 + `⚠`）挂在输入框下方，placeholder 改「应用密码（不是登录密码）」；② 备份路径 / 同步通道收进「高级」二级折叠（`btnToggleCloudAdv` / `cloudAdvBody`，默认收起，行尾 `cloudAdvSummary` 显示路径，配了 `gs_dav_base` 时追加「自定义通道」）；③ `renderCred()` 在「已记住密码 + 有账号」时把账号区收成一行脱敏摘要（`maskAccount()` → `cu***@163.com · 已记住密码`）+「更换」按钮，`showCredFields()` 展开；④ 折叠态四个 `input` 仍留在 DOM（`#cloudCredFields` 只 `hidden`），`readForm()` 取值路径不变；`forgetPassword()` 后 `renderCred()` 自动回到展开态。
- **踩坑**：`.cloud-cred-summary { display: flex }` 会盖掉 `[hidden]` 的 `display: none`，第一次真机点「更换」时摘要行不消失；补 `.cloud-cred-summary[hidden] { display: none; }` 并在 `gs_023` 加 `getComputedStyle(...).display === 'none'` 断言防复发。另外「高级 · 路径 / 通道」这个标签把摘要挤到省略号，改成只写「高级」。
- **验证**：`npm run check` 通过；`npm test` 335/335；`npm run regress:ui` 同 profile 连跑两次 0/0（首跑 1 条已知噪声）；`gs_023` 360 宽 187/187（新增应用密码提示加粗、占位文案、高级折叠默认收起/可开可收、摘要脱敏、点「更换」真正隐藏五条断言）；`gs_027` 的 `['cloudAccount','cloudSecret','cloudPath','cloudBase']` 存在性断言仍成立（input 未移除）。
- **真机自验**：装 `GuitarShell-dev-20261227-1749`——展开云同步直接看到「cu***@163.com · 已记住密码 + 更换」一行、「高级」行尾「GuitarShell/backup.json · 自定义通道」；点「更换」摘要消失、账号/密码展开、应用密码下方橙色 ⚠ 提示可见；点「高级」展开能看到路径与通道两个输入框（`https://dav.noamet.ccwu.cc/dav/`）；状态行仍只有一行。
- **未覆盖**：未勾选「记住密码」的新用户路径（无摘要、直接展开）只在浏览器侧覆盖，真机未走；深色主题下的 `--accent-text` 提示对比度未单独截图核对。

### R12.3 · 云同步观感二次微调（2026-12-27，追加批）

- **起因**：`R12.2` 真机复验后你提四条——滚动条太粗（要求对齐书架）、「上次同步」不要框、记住密码下的提示文字（含 AES 一句）去掉、账号区 / 高级 / 测试连接三处之间加细线。
- **滚动条**：`settings.js` 删掉自写的 `.body::-webkit-scrollbar { width: 8px }` 与 `-track` 两条，只留 `.body::-webkit-scrollbar-thumb` 覆盖颜色；粗细回到 `base-sheet.js:118-121` / `layout.css:455-458` 的全局档（`scrollbar-width: thin` + `*::-webkit-scrollbar: 4px`），与书架 `.shelf-view` 同一条规则，颜色仍是原来的 `rgba(var(--shadow-rgb), .28)`。
- **状态行**：`.cloud-state` 去 `background` / `border` / `border-radius`，`padding` 收到 `2px`，`margin-top: 8px` 与 `min-height: var(--ctl-h-chip)` 保留（防止状态由长句变短句时下方按钮上下跳）。
- **删提示**：删 `#cloudRememberHint` 元素；`syncRememberHint()` 只留「记住密码行」显隐与「清除」按钮显隐，三档文案（AES 长句 / 只在本次有效 / 非 HTTPS 说明）全部去掉；`setHint()` 失去唯一调用者，一并删除。
- **分隔线**：新增 `.cloud-rule`（`display:block; height:1px; margin:4px 0 0; background: var(--line-soft)`），三处插 `<hr class="cloud-rule" aria-hidden="true">`：页首 hint 之后 / `.cloud-cred` 之前、`.cloud-cred` 之后 / `btnToggleCloudAdv` 之前、`cloudAdvBody` 之后 / `btnCloudTest` 之前。第三处不挂在 `cloudAdvBody` 上，保证「高级」收起时线仍在。
- **验证**：`npm run check` 通过（72 个 JS 文件、规则 1/2/3 全 0 + 豁免 4）；`npm test` 335/335；`npm run regress:ui` 同 profile 连跑两次 0/0；`gs_023` 360 宽 **191/191**（新增 4 条：滚动条槽 ≤ 5px、状态行 `borderTopWidth 0px` 且底色透明、`cloudRememberHint` 已删除、`.cloud-rule` 恰好 3 条且每条高 ≤ 1.5px / 宽 237px）。
- **口径说明**：Edge headless 用 overlay 滚动条，实测 `.body` 槽宽 0px，只能证明「不再有自写的 8px 占位」；真机（经典滚动条）以截图为证。
- **真机自验**（`GuitarShell-dev-20261227-1815`，装机 `20261227-1815`）：浅色下右侧滚动条为细条（约 4px 视觉、金棕半透明，与书架一致），展开卡片宽度稳定；三处淡线均可见（浅色 `#EFEAE0` 很淡、深色 `#27221C` 略清楚）；「上次同步 12月27日 16:01 · 本机已是最新」为纯文字、无灰框；记住密码摘要行下无任何提示句；切深色 / 切回浅色往返一次，云同步卡片默认收起、数据未受影响。


## 风险与回退

- **R9**：纯搬移，单个提交，出问题整体 `git revert` 即可；拆分文件与主文件同批复核条目数，防止搬漏。
- **R10**：导出入口与 aria 各自独立提交；导出异常只影响该入口，不阻断记录页其它操作。
- **R7**：三步各自提交，**每步 `check` / `test` / 四组回归全绿才进下一步**；一旦出现行为差异，`git revert` 该步提交回退，不做就地修补。
- **R8**：动库前你先导出一份本机备份；迁移写成幂等、旧库可读，迁移失败即中断、不写库；若上线后发现数据异常，回退到 v6 代码并保留旧库不动，由你本机数据自证。
- **R11**：只改原生插件写文件的 MIME 取值与 JS 传参，不动文件名规则、不动导出内容；出问题 `git revert` 该提交并装回上一个 dev 包即可，已导出的文件本身不受影响。
- **R12.1**：纯 CSS + 状态写入收敛，不动任何数据；`scrollbar-gutter` 若在某端不生效只是回到旧观感，不会更差；状态行只剩一处，断言已同步改指。
- **R12.2**：新增「摘要 / 编辑」两态，四个 `input` 始终留在 DOM、`readForm()` 未改签名；风险点是 `display:flex` 与 `[hidden]` 打架（已补规则 + 断言）；出问题 `git revert` 后输入框恢复常显。
- **R12.3**：纯样式与文案，零逻辑改动；滚动条粗细回退到全局档后若真机仍显粗，只影响观感不影响布局（`scrollbar-gutter: stable` 仍在）；删提示后用户少了解释文案，若有人问「记住密码存哪」再按需补一行极短说明。

## 收尾档 · 整改剩余 R7–R10（2026-12-27 收口，含追加批 R11 / R12.1 / R12.2 / R12.3）

八批全部完成并推 dev，本阶段不再有整改遗留项（`R1` 拍板不补 LICENSE、`R5.2` 搁置口径已定，二者不在本档）。本文件转**收尾档**：保留阶段结论与归档索引，不清空、不删除。

### 阶段结论

1. **R2 · CI 截图路径跨平台**（`ecfe418`）：`gs_016` 改 `tempfile.gettempdir()`，CI run `51962719136` 里 17 支 `browser-full` 全 success，本机出图路径不变。
2. **R9 · CHANGELOG 分卷 + 协作入口**（`be9c32f`）：2506 行拆成主文件 + 0.1 / 0.2 / 0.3 三卷，拆前 99 段 / 1287 条与拆后合计守恒；新增最小 Issue 模板与 `CONTRIBUTING.md`。
3. **R10 · 三类导出 + 弹层键盘可达性**（`4080a82`，补充 `c97ad22`）：记录页一次导出 `logs` / `plans` / `planLib` 三份 UTF-8 BOM CSV（Android 壳内逐个写 `Download/GuitarShell`、网页端一次 zip）；弹层补 `role` / `aria-modal` / 初始焦点 / Tab 闭环 / Esc / 焦点回还（穿透 shadowRoot 取真实焦点）；`gs_023` / `gs_028` 旧断言与在途任务污染一并清理，`gs_033` 新增 19 条进 CI matrix（17 → 18 支）。
4. **R7 · 拆分超大组件**（`98b986f`）：`sheet-reader.js` 4063 → 1910、`metronome.js` 2589 → 1905，均 < 2000（放宽原因：`initLogic()` 是 2520 行单闭包、最大单块仅 144 行；调度器 / 拍点计算按拍板不拆）；五步纯搬移，每步 `check` / `test` / 四组回归全绿。
5. **R8 · 记录级合并同步**（本批）：DB v7 补 `uid`（新记录时间戳式、历史记录按内容派生，同内容跨设备同键）、`merge-sync.js` 幂等合并纯函数（并集 / 同键取较新 / 只增改不传播删除）、`dbService.mergeAll` 单事务写回、`backup.mergeBackup`、设置页「合并同步」按钮与 `cloudSync.merge()`；`npm test` 321 → **335**、`check` 72 个 JS 文件 0 违规、`regress:ui` 同 profile 连跑两次 0/0。**真实 WebDAV 端到端仍待你真机验证**（本机无真实云端可用，只覆盖 `mergeBackup` 层与失败分支）。
6. **R11 · 壳内导出后缀修正**（2026-12-27，追加批）：`SaveBackupPlugin` 的 `MIME_TYPE` 原写死 `application/json`，MediaStore 据此给 `xxx-logs.csv` 追加 `.json`；改为 `resolveMime()` 按扩展名兜底（`.csv → text/csv`、`.txt/.md/.cho → text/plain`、其余 `application/json`）并贯穿 `writeBackup` / `writeWithMediaStore` / `writeToPublicDownloads` / MediaScanner，JS 侧 `saveFilesNative()` 逐个文件传 `mimeType`。真机导出四份文件后缀恢复为 `.csv` / `.txt`、字节数与修前一致，`logs.csv` 回读 BOM 与中文表头正常。**Excel / WPS 双击直开待你复验**。
7. **R12.1 · 云同步卡片收口**（2026-12-27，追加批）：设置抽屉 `.body` 加 `scrollbar-gutter: stable` + 细滚动条，展开云同步卡片不再整列变窄；删掉折叠头下的 `cloudDetail`，状态与失败原因（含下一步）只写「测试连接」下方一处，收起态靠折叠头短句 + 圆点；删掉常驻「上次失败 时间：原因」后缀。`gs_023` 187/187（新增 3 条断言）、`gs_015` 通过（`detailRemoved: true`）。
8. **R12.2 · 云同步表单精简**（2026-12-27，追加批）：应用密码提示从页首下沉到字段下方（强调色 + 加粗 + ⚠），占位改「应用密码（不是登录密码）」；路径 / 通道进「高级」二级折叠，行尾摘要显示路径（配自定义通道时追加说明）；已记住密码时账号区收成脱敏摘要 + 「更换」，折叠态 input 仍留 DOM；顺修补 `display:flex` 盖掉 `[hidden]` 的问题。真机（`dev-20261227-1749`）按上述路径走通。
9. **R12.3 · 云同步观感二次微调**（2026-12-27，追加批）：滚动条粗细回到 `base-sheet` 全局档（与书架同一规则）、只留滑块颜色覆盖；「上次同步」状态行去框（纯文字）；记住密码下方提示整行删除（含 AES 长句）；三处用 `--line-soft` 的 1px 分隔线（页首 hint / 账号区 / 高级 / 测试连接之间）。`gs_023` 191/191（新增 4 条断言），真机 `dev-20261227-1815` 浅 / 深两主题自验通过。
10. **阶段末状态**：`package.json` 仍 `0.4.0`、`versionCode 166`；未 bump、未推 `main`、未打 tag、未出正式 APK（R11 / R12 dev 验证包除外）。R8 代码 `cdb3a69`、R11 `305c76c`、R12 `3aa392c` + 文档 `fb7048a`，R12.3 随后单独入库，dev 头以 `git log` 为准。下一正式版 `0.4.1` / `167` 等你发话并本人真机验收（TASK §6.1）。

### 归档索引

| 批次 | 归档文件（`docs/archive/0.4.X/`，本地不入库） |
| --- | --- |
| R2 | `CURRENT_TASK-0.4.0-dev-ci-browser-full-R2.md` |
| R9 | `CURRENT_TASK-0.4.0-dev-docs-collab-R9.md` |
| R10 | `CURRENT_TASK-0.4.0-dev-csv-aria-R10.md` |
| R7 | `CURRENT_TASK-0.4.0-dev-comp-split-R7.md` |
| R8 | `CURRENT_TASK-0.4.0-dev-merge-sync-R8.md` |
| R11 | `CURRENT_TASK-0.4.0-dev-export-mime-R11.md` |
| R12.1 | `CURRENT_TASK-0.4.0-dev-cloud-card-R12.1.md` |
| R12.2 | `CURRENT_TASK-0.4.0-dev-cloud-form-R12.2.md` |
| R12.3 | `CURRENT_TASK-0.4.0-dev-cloud-polish-R12.3.md` |

### 下一版入口

`0.4.1`（`versionCode 167`）待定：发布前需你真机验收 R8 合并同步（含一次真实坚果云合并）、R11 导出表直开、R12 云同步卡片观感（含 R12.3 的滚动条粗细 / 分隔线）；其余随你新的功能想法另开阶段。不在本档的事：`R1`（已拍板不补 LICENSE，行仍留在 TASK §4.2）、`R5.2` 云端 `.prev` 轮转（< 10 MB 阈值）、§4 发布工具链待优化、横屏双轨残留、GP-lite 双轨播放指针（TASK「暂未解 bug」处）。

收尾档不清空、不删除；下一次立项时直接在收尾档之上写新的阶段任务表，阶段结论与索引留在归档文件里。
