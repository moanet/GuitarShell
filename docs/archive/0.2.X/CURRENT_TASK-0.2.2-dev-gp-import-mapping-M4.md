# CURRENT\_TASK-0.2.2-dev-gp-import-mapping-M4

> 状态：已归档（M4 完成，2026-12-03）；下一档 M5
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
>
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import.md)
>
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md)
>
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md)
>
> [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md)

## 本档目标

把 GP 导入从 “能打开的只读谱” 推进到 “直接映射逐项可验收”。M1 已建立 `7.1.1` 验收矩阵并补齐证据，M2 已补扫弦，M3 已补歌词；本档从 M4 重音开始，继续补其余待验项，收口导入报告口径；结尾跨度、双声部、滑音与循环边界放在后半段。

本档不 bump 版本、不发 Release。只有 7.1 直接映射没有 “待验 / 部分实现 / 缺实现”，且 M9 批次验收通过后，才讨论 `v0.2.3`。

## 当前结论

* GP\_IMPORT 整体验收未通过。M1 已完成矩阵证据，M2 已完成扫弦映射，M3 已完成歌词映射，M4 已完成重音映射；S5 只完成 tie / h / p / slide 的发声与听感收口，不等于导入范围验收完成。

* M4 已完成：普通音符 `<Accent>` 写入 `modifier.accent`，扫弦拍首重音保留 `kind.strum.accent` 并加粗箭头；播放在 `velocity 1.25 / 1` 上可辨，`makeNote()` 已把力度接入 `createToneNote()`；真实样本 `三套二节奏练习.gp` 的 `techStats.accent = 12`。

* 7.1 直接映射仍有真缺口：切音、手掌闷音；自然泛音既不显示品数也不发声，闷音只覆盖 `Muted` 死音，手掌闷音未分开。

* 11.2 的报告要求未完全满足：当前已统计 tie / hammer / pull / slide / 扫弦 / 歌词 / 重音，仍未按全部映射与降级类型计数。

* 版本保持 `0.2.2` / `143` dev；未 bump、未发 `v0.2.3`、未发 Release。

* M2 / M3 / M4 已进入统一 dev 包 `dist/dev/GuitarShell-dev-20261203-1949-f203d59.apk`（`0.2.2-dev.20261203-1949` / `versionCode 143`）；尚未做本轮真机验收。

## 阶段任务表

| ID | 任务        | 目标                                                          | 验收                                             | 状态        |
| -- | --------- | ----------------------------------------------------------- | ---------------------------------------------- | --------- |
| M1 | 直接映射验收矩阵  | 把 7.1 全项拆成逐行矩阵，列含项目、GPIF 字段、当前映射、期望谱面、期望播放、样本、验收方式、状态、证据    | 每项都有状态与证据；没有证据不能写 “已验”；矩阵可作为发布门禁               | 完成（2026-12-03，4 条新测 + 真实样本统计） |
| M2 | 扫弦        | 确认 GPIF 扫弦字段，映射为 `kind.strum`；方向、弦范围、闷扫、重音；谱面箭头；播放顺序；报告计数   | 下扫 / 上扫 / 闷扫至少各 1 个样本；不重复拨弦；360×900 可见；单测与报告通过 | 完成（2026-12-03，3 条新测 + 真实样本 32 扫弦 + 360×900 截图） |
| M3 | 歌词        | 确认 GPIF 歌词节点，写入 `measure.lyrics`；按 tick / 音符对齐；播放器可见；报告计数   | 至少 1 份真实带歌词样本；歌词位置正确；无歌词谱不产生空行或错位              | 完成（2026-12-03，3 条新测 + 真实样本 A/B/C/D + 播放器截图） |
| M4 | 重音        | 确认 `Accent` 字段，接 `modifier.accent`；谱面标记；播放力度或明确降级；报告计数      | 重音样本谱面可见；播放有可辨差异，或按 7.2 / 7.3 明确降级并计数          | 完成（2026-12-03，3 条新测 + 真实样本 12 重音 + 合成单音 + 360×900 截图） |
| M5 | 其余待验项收口   | 休止、附点、三连音、3/4 与 6/8 拍号、自然泛音（视觉与发声决策）、闷音 / 切音                | 每项至少 1 条单测或 1 张截图；泛音与切音的支持口径写进 GP\_IMPORT      | 待开始       |
| M6 | 导入报告统一口径  | 输出已映射 / 降级 / 忽略 / 不支持的类型与数量；导入报告与 Info 可见                   | 满足 11.2；报告数字能与矩阵、`buildNoteEvents()` 统计对上      | 待开始       |
| M7 | 结尾、反复、双声部 | 结尾跨度、`1 3`、repeat count > 2、真实双声部冲突样本                       | 跨小节结尾画成完整括号；`1 3` 与 3/4 遍顺序正确；冲突样本有警告且不静默丢音    | 待开始       |
| M8 | 滑音与循环边界   | `Slide Flags` 滑入 / 滑出、循环起点落在 tie 目标、循环加速后的长音 / bend 重算       | 每项有最小样本；播放时间与音高不漂移；不影响已冻结的 h / p / slide 听感      | 待开始       |
| M9 | 批次验收与版本   | 360×900/deep 回归、Android 13 真机、GP3/4/5 样本补齐、文档与 CHANGELOG 同步 | 全量测试、`npm run check`、真机路径通过；再决定是否发 `v0.2.3`    | 待开始       |

## 直接映射矩阵规则

矩阵放在 `docs/GP_IMPORT.md` 的 `7.1.1`，本档只维护任务与证据索引。

状态只允许五种：

* **已验**：有单测、截图或真机记录，能看到具体证据。

* **部分实现**：已有映射，但子项缺失；必须写清缺哪一项。

* **待验**：代码已存在，但没有专项断言或真实样本核对。

* **缺实现**：解析器、渲染或音频层还没有对应能力。

* **首版不做**：只允许 7.2 / 7.3 已明确降级或忽略的项。

发布门禁：7.1 直接映射不得留下 “待验 / 部分实现 / 缺实现”。如果决定不补，必须先改 `docs/GP_IMPORT.md` 的范围，把它正式移入 7.2 / 7.3，并在报告中计数。

## 重音验收口径

重音不能只画记号、不发声，也不能静默忽略。首版要么给可辨的力度差异，要么按 7.2 / 7.3 明确降级并在报告中计数。

M2 已把 Note `<Accent>` 写入 `kind.strum.accent`，但 `tab-render-svg.js` 尚未消费，普通音符也还没有 `modifier.accent`。M4 要同时覆盖普通音符与扫弦拍首重音。

## 首版范围外

多轨切换、7/8 弦、GP3–GP5、编辑回写、自定义和弦图、D.S. / D.C. / Coda / Fine 仍不做。它们不进入 M1–M9 的完成定义，只在报告或文档中保留说明。

## 当前状态

* 旧档已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import.md`。

* M1 已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md`；`docs/GP_IMPORT.md` 的 `7.1.1` 已是证据版。

* M2 已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md`；扫弦行已从 `缺实现` 改为 `已验`。

* M3 已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md`；歌词行已从 `缺实现` 改为 `已验`。

* M4 已完成：新增 `gpif-accent.test.mjs` 3 条，全量 `node --test` 61/61 通过，`npm run check` 通过（46 个 JS 文件）；真实样本与合成截图见 `dist/gp-import-samples/extracted/render/accent-player-360x900.png`、`accent-note-360x900.png`。

* M3 新增 `gpif-lyrics.test.mjs` 3 条，全量 `node --test` 58/58 通过，`npm run check` 通过（46 个 JS 文件）；真实样本与播放器截图见 `dist/gp-import-samples/extracted/render/lyrics-player-360x900.png`。

* 切音、手掌闷音仍未实现；导入报告已增加扫弦、歌词与重音计数，但未按全部类型计数。

## 下一步

1. M5：收口休止符绘制、附点 / 三连音记号、自然泛音、手掌闷音与切音。

2. M6：统一导入报告计数。

3. M7–M9：结尾 / 双声部、滑音 / 循环边界、批次验收与版本决定。
