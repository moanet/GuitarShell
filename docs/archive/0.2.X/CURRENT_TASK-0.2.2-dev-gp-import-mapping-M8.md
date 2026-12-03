# CURRENT\_TASK-0.2.2-dev-gp-import-mapping-M8

> 状态：M8 已完成（2026-12-03，已归档）
> 基线：`0.2.2` / `versionCode 143` dev
> 目标版本：未定，不预占版本号
> 更新：2026-12-03
> 关联方案：[docs/GP_IMPORT.md](docs/GP_IMPORT.md)
> 前档：
>
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M4.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M4.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M5.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M5.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M6.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M6.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M7.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M7.md)

## 本档目标

收口 M8 滑音与循环边界：`Slide Flags` 的滑入 / 滑出按位映射，循环起点落在 tie 目标时目标音独立起音，循环加速后长音与 bend 按当前 tempo 重算，且不改变已冻结的 h / p / slide 听感。

本档不 bump 版本、不发 Release。只有 7.1 直接映射没有 “待验 / 部分实现 / 缺实现”，且 M9 批次验收通过后，才讨论 `v0.2.3`。

## 当前结论

* M7 已完成并归档：`1 3` 结尾、repeat count > 2、跨小节结尾组进入 `metadata.play_order` 与 `report.structure`；双声部同弦冲突改 `Warning · voice_conflict` 并计入 `report.degraded`；全量 `node --test` 71/71，`npm run check` 通过，M7 dev 包已构建但尚未真机验收。

* M8 代码已写入：`Slide Flags` 增加滑入位 16/32 与滑出位 1/2/4/8/64/128 的按位解析；循环起点 tie 目标不再被源音吞掉；`materializeEventForTempo()` 在每遍播放前按当前 tempo 重算长音、bend 与 slide，并在循环边界截断跨遍长音。

* `gpif-slide-loop.test.mjs` 7 条已全部通过；全量 `node --test` 78/78 通过，`npm run check` 通过（46 个 JS 文件），`npm run build:gp-lite` 已重生成 `player.html` / `editor.html`。

* 真实样本核对：`难忘的一天 尾奏solo 原速.gp` 现为 `slide = 11`、`slideIn = 6`、`technique_target = 0`；`Marooned` 仍为 `slide = 28`、`technique_target = 1`；`白色公路.gp` 为 `slide = 12`。截图 `m8-slide-720.png`、`m8-slide-player-360x900.png` 已入档。

* M8 文档已回写 `docs/GP_IMPORT.md` 的 `7.1.1` 与 `16.15`、`CHANGELOG.md`。

* M8 统一 dev 包：`dist/dev/GuitarShell-dev-20261203-2147-b4251c8-dirty.apk`，`5,084,791` 字节，SHA-256 `7DD92B86EBADF0E603997D7D847C9480C6900689DFC1FE7B83191E28D45019D9`，`versionName 0.2.2-dev.20261203-2147` / `versionCode 143`，已包含 M2–M8，尚未真机验收。

* 版本保持 `0.2.2` / `143` dev；未 bump、未发 `v0.2.3`、未发 Release。

## 阶段任务表

| ID | 任务 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- |
| M1 | 直接映射验收矩阵 | 把 7.1 全项拆成逐行矩阵，列含项目、GPIF 字段、当前映射、期望谱面、期望播放、样本、验收方式、状态、证据 | 每项都有状态与证据；没有证据不能写 “已验”；矩阵可作为发布门禁 | 完成（2026-12-03，4 条新测 + 真实样本统计） |
| M2 | 扫弦 | 确认 GPIF 扫弦字段，映射为 `kind.strum`；方向、弦范围、闷扫、重音；谱面箭头；播放顺序；报告计数 | 下扫 / 上扫 / 闷扫至少各 1 个样本；不重复拨弦；360×900 可见；单测与报告通过 | 完成（2026-12-03，3 条新测 + 真实样本 32 扫弦 + 360×900 截图） |
| M3 | 歌词 | 确认 GPIF 歌词节点，写入 `measure.lyrics`；按 tick / 音符对齐；播放器可见；报告计数 | 至少 1 份真实带歌词样本；歌词位置正确；无歌词谱不产生空行或错位 | 完成（2026-12-03，3 条新测 + 真实样本 A/B/C/D + 播放器截图） |
| M4 | 重音 | 确认 `Accent` 字段，接 `modifier.accent`；谱面标记；播放力度或明确降级；报告计数 | 重音样本谱面可见；播放有可辨差异，或按 7.2 / 7.3 明确降级并计数 | 完成（2026-12-03，3 条新测 + 真实样本 12 重音 + 合成单音 + 360×900 截图） |
| M5 | 其余待验项收口 | 休止、附点、三连音、3/4 与 6/8 拍号、自然泛音（视觉与发声决策）、闷音 / 切音 | 每项至少 1 条单测或 1 张截图；泛音与切音的支持口径写进 GP\_IMPORT | 完成（2026-12-03，3 条新测 + 合成样本 + 真实泛音 / 6/8 + 360×900 截图） |
| M6 | 导入报告统一口径 | 输出已映射 / 降级 / 忽略 / 不支持的类型与数量；导入报告与 Info 可见 | 满足 11.2；报告数字能与矩阵、`buildNoteEvents()` 统计对上 | 完成（2026-12-03，报告对账测试 + `Marooned` / 合成样本 + 360×900 截图） |
| M7 | 结尾、反复、双声部 | 结尾跨度、`1 3`、repeat count > 2、真实双声部冲突样本 | 跨小节结尾画成完整括号；`1 3` 与 3/4 遍顺序正确；冲突样本有警告且不静默丢音 | 完成并归档（2026-12-03，6 条新测 + 真实反复 / 白色公路 / 诗人的眼泪 + 截图 + dev 包） |
| M8 | 滑音与循环边界 | `Slide Flags` 滑入 / 滑出、循环起点落在 tie 目标、循环加速后的长音 / bend 重算 | 每项有最小样本；播放时间与音高不漂移；不影响已冻结的 h / p / slide 听感 | 完成并归档（2026-12-03，7 条新测 + 全量 78/78 + check / bundle + 真实样本截图 + dev APK；真机验收并入 M9 批次） |
| M9 | 批次验收与版本 | 360×900/deep 回归、Android 13 真机、GP3/4/5 样本补齐、文档与 CHANGELOG 同步 | 全量测试、`npm run check`、真机路径通过；再决定是否发 `v0.2.3` | 待开始 |

## M8 收口口径

* `Slide Flags` 16 / 32 只表示滑入，不得再配对下一个音；1 / 2 / 4 / 8 / 64 / 128 才表示滑出，其中 1 / 2 由前后品数决定方向，4 / 8 强制 Down / Up。

* 滑入与滑出分开计数：`report.mapped.slideIn` 与 `report.mapped.slide`；报告总项数变化需同步 `docs/GP_IMPORT.md`。

* 循环起点落在 tie 目标时，目标音必须独立起音；循环外源音不得把目标音 `claimed` 掉。

* 循环变速后，长音、bend、slide 一律按当前遍的 tempo 重算；长音在循环边界截断，避免跨遍叠音。

* 滑入音频先偏移 2 个半音，在 `min(0.05s, duration * 0.25)` 内滑到目标；最终听感需真机确认。

## 首版范围外

多轨切换、7/8 弦、GP3–GP5、编辑回写、自定义和弦图、D.S. / D.C. / Coda / Fine 仍不做。它们不进入 M1–M9 的完成定义，只在报告或文档中保留说明。

## 当前状态

* M7 已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M7.md`。

* M8 修改文件：`model.js`、`gpif.js`、`tab-render-svg.js`、`audio-scheduler.js`、`tone-voices.js`、`player.template.html`，新增 `gpif-slide-loop.test.mjs`；已提交 `c82302a`，文档提交 `b4251c8` / `24c7afc`，均已推送 `origin/dev`。

* 测试：`gpif-slide-loop.test.mjs` 7/7，全量 `node --test` 78/78，`npm run check` 通过，`npm run build:gp-lite` 已重生成页面。

* 已回写 `docs/GP_IMPORT.md` 的 `7.1.1` 与 `16.15`、`CHANGELOG.md`；截图 `m8-slide-720.png`、`m8-slide-player-360x900.png` 已入档。

* 待办：M8 dev 包真机验收并入 M9 批次；M9 另行处理 Accent 位掩码、小节级拍号与 GP3–GP5 拒绝路径。

* 和弦指法图仍缺专项断言；真实 3/4 歌曲样本、Note 级手掌闷音 / 切音真实样本仍缺。

## 归档结论

M8 的代码、测试、文档与 dev APK 已收口，滑入 / 滑出、循环起点 tie 目标、循环变速重算三项均保留为后续样本回归项。M8 不再单独开档，真机验收与新的样本口径进入 M9。
