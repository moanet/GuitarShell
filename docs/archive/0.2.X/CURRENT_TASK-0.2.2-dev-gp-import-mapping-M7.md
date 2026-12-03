# CURRENT\_TASK-0.2.2-dev-gp-import-mapping-M7

> 状态：M7 已完成（2026-12-03，已归档）
> 基线：
>
> `0.2.2`
>
>  / 
>
> `versionCode 143`
>
>  dev
> 目标版本：未定，不预占版本号
> 更新：2026-12-03
> 关联方案：
>
> [docs/GP_IMPORT.md](docs/GP_IMPORT.md)
> 前档：
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import.md)
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md)
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md)
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md)
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M4.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M4.md)
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M5.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M5.md)
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M6.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M6.md)

## 本档目标

把 GP 导入从 “能打开的只读谱” 推进到 “直接映射逐项可验收”。M1–M7 已完成矩阵、扫弦、歌词、重音、记号项、导入报告与结尾 / 反复 / 双声部；本档下一步从 M8 滑音与循环边界开始。

本档不 bump 版本、不发 Release。只有 7.1 直接映射没有 “待验 / 部分实现 / 缺实现”，且 M9 批次验收通过后，才讨论 `v0.2.3`。

## 当前结论



* GP\_IMPORT 整体验收未通过。M1–M7 已完成矩阵、扫弦、歌词、重音、M5 记号项、M6 导入报告与 M7 结尾 / 反复 / 双声部；剩余缺口是和弦指法图专项断言、真实 3/4 歌曲样本，以及 M8–M9。

* M6 已完成并归档：`parseGpif()` 返回统一 `report`，Info 改为 `Info · import_report`；已映射 / 降级 / 忽略 / 不支持四类类型与数量落地，`Marooned` 报告为 98 小节、708 音符、已映射 1176 / 降级 163 / 忽略 5，`m5-notation.gp` 为 4 小节、17 音符、已映射 26 / 降级 1 / 忽略 2；全量 `node --test` 65/65，`npm run check` 通过（46 个 JS 文件）。

* M7 已完成：`1 3` 结尾、repeat count > 2、跨小节结尾组进入 `metadata.play_order` 与 `report.structure`；`drawEndingBrackets()` 按组画连续括号并支持跨 system；双声部同弦冲突改 `Warning · voice_conflict` 并计入 `report.degraded`。新增 `gpif-repeat.test.mjs` 6 条，全量 `node --test` 71/71，`npm run check` 通过；真实反复、`白色公路`、`诗人的眼泪` 截图入档。

* 7.1.1 矩阵剩余 `部分实现` 是和弦指法图专项断言；M6 报告项已改为 `已验`，3/4、Note 级手掌闷音 / 切音仍标注合成样本证据。

* 版本保持 `0.2.2` / `143` dev；未 bump、未发 `v0.2.3`、未发 Release。

* M2–M7 已进入统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2116-02eab71-dirty.apk`（`0.2.2-dev.20261203-2116` / `versionCode 143`，5,081,365 字节，SHA-256 `8CB8AA594A5B8D5F134B5EB8C336DF1E00970C5D40E0DFAA954A6026F9086BC7`）；尚未做本轮真机验收。文件名 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`。

## 阶段任务表



| ID | 任务        | 目标                                                          | 验收                                             | 状态                                                      |
| -- | --------- | ----------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------- |
| M1 | 直接映射验收矩阵  | 把 7.1 全项拆成逐行矩阵，列含项目、GPIF 字段、当前映射、期望谱面、期望播放、样本、验收方式、状态、证据    | 每项都有状态与证据；没有证据不能写 “已验”；矩阵可作为发布门禁               | 完成（2026-12-03，4 条新测 + 真实样本统计）                           |
| M2 | 扫弦        | 确认 GPIF 扫弦字段，映射为 `kind.strum`；方向、弦范围、闷扫、重音；谱面箭头；播放顺序；报告计数   | 下扫 / 上扫 / 闷扫至少各 1 个样本；不重复拨弦；360×900 可见；单测与报告通过 | 完成（2026-12-03，3 条新测 + 真实样本 32 扫弦 + 360×900 截图）          |
| M3 | 歌词        | 确认 GPIF 歌词节点，写入 `measure.lyrics`；按 tick / 音符对齐；播放器可见；报告计数   | 至少 1 份真实带歌词样本；歌词位置正确；无歌词谱不产生空行或错位              | 完成（2026-12-03，3 条新测 + 真实样本 A/B/C/D + 播放器截图）             |
| M4 | 重音        | 确认 `Accent` 字段，接 `modifier.accent`；谱面标记；播放力度或明确降级；报告计数      | 重音样本谱面可见；播放有可辨差异，或按 7.2 / 7.3 明确降级并计数          | 完成（2026-12-03，3 条新测 + 真实样本 12 重音 + 合成单音 + 360×900 截图）   |
| M5 | 其余待验项收口   | 休止、附点、三连音、3/4 与 6/8 拍号、自然泛音（视觉与发声决策）、闷音 / 切音                | 每项至少 1 条单测或 1 张截图；泛音与切音的支持口径写进 GP\_IMPORT      | 完成（2026-12-03，3 条新测 + 合成样本 + 真实泛音 / 6/8 + 360×900 截图）   |
| M6 | 导入报告统一口径  | 输出已映射 / 降级 / 忽略 / 不支持的类型与数量；导入报告与 Info 可见                   | 满足 11.2；报告数字能与矩阵、`buildNoteEvents()` 统计对上      | 完成（2026-12-03，报告对账测试 + `Marooned` / 合成样本 + 360×900 截图）  |
| M7 | 结尾、反复、双声部 | 结尾跨度、`1 3`、repeat count > 2、真实双声部冲突样本                       | 跨小节结尾画成完整括号；`1 3` 与 3/4 遍顺序正确；冲突样本有警告且不静默丢音    | 完成（2026-12-03，6 条新测 + 真实反复 / 白色公路 / 诗人的眼泪 + 截图 + dev 包） |
| M8 | 滑音与循环边界   | `Slide Flags` 滑入 / 滑出、循环起点落在 tie 目标、循环加速后的长音 /bend 重算       | 每项有最小样本；播放时间与音高不漂移；不影响已冻结的 h /p/slide 听感       | 待开始                                                     |
| M9 | 批次验收与版本   | 360×900/deep 回归、Android 13 真机、GP3/4/5 样本补齐、文档与 CHANGELOG 同步 | 全量测试、`npm run check`、真机路径通过；再决定是否发 `v0.2.3`    | 待开始                                                     |

## 直接映射矩阵规则

矩阵放在 `docs/GP_IMPORT.md` 的 `7.1.1`，本档只维护任务与证据索引。

状态只允许五种：



* **已验**：有单测、截图或真机记录，能看到具体证据。

* **部分实现**：已有映射，但子项缺失；必须写清缺哪一项。

* **待验**：代码已存在，但没有专项断言或真实样本核对。

* **缺实现**：解析器、渲染或音频层还没有对应能力。

* **首版不做**：只允许 7.2 / 7.3 已明确降级或忽略的项。

发布门禁：7.1 直接映射不得留下 “待验 / 部分实现 / 缺实现”。如果决定不补，必须先改 `docs/GP_IMPORT.md` 的范围，把它正式移入 7.2 / 7.3，并在报告中计数。

## M7 收口口径



* 跨小节结尾必须画成完整括号，不能只标首小节。

* `1 3` 结尾与 repeat count > 2 的演奏顺序必须正确，不能进入无限循环。

* 双声部冲突样本必须有 Warning，且不静默丢音；冲突策略写进 GP\_IMPORT。

* 新增结尾 / 反复样本要同时进 `report.structure` 与播放顺序断言。

## 首版范围外

多轨切换、7/8 弦、GP3–GP5、编辑回写、自定义和弦图、D.S./ D.C./ Coda / Fine 仍不做。它们不进入 M1–M9 的完成定义，只在报告或文档中保留说明。

## 当前状态



* 旧档已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import.md`。

* M1–M6 已分别归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md` 至 `-M6.md`；`docs/GP_IMPORT.md` 的 `7.1.1` 已更新到 M7 结尾 / 反复 / 双声部版。

* M6 新增 `report` 与 `Info · import_report`，全量 `node --test` 65/65 通过，`npm run check` 通过（46 个 JS 文件）；360×900 截图见 `dist/gp-import-samples/extracted/render/m6-report-360x900.png`、`m6-report-real-360x900.png`。

* M7 新增 `gpif-repeat.test.mjs` 6 条，全量 `node --test` 71/71 通过，`npm run check` 通过；真实 `guitarpro7__repeat-close-alternate-endings.gp` 顺序 `[0,1,0,2,0,1,0,2,3,4]`，`白色公路.gp` 第一结尾 19–22 / 第二结尾 23，`诗人的眼泪.gp` 冲突 1/2/2/1 共 6 个音符且全部 `Warning`。截图 `m7-repeat-360x900.png`、`m7-voice-360x900.png`、`m7-ending-720.png`。

* 和弦指法图仍缺专项断言；真实 3/4 歌曲样本、Note 级手掌闷音 / 切音真实样本仍缺；M8 滑音与循环边界尚未开始。

* M7 统一 dev 包：`dist/dev/GuitarShell-dev-20261203-2116-02eab71-dirty.apk`，已包含 M2–M7，尚未真机验收。

## 下一步



1. M8：滑音 `Slide Flags` 与循环边界。

2. M9：批次验收与版本决定。