# CURRENT_TASK-0.2.2-dev-gp-import-mapping-M5

> 状态：已归档（M5 完成，2026-12-03）
> 基线：`0.2.2` / `versionCode 143` dev
> 目标版本：未定，不预占版本号
> 更新：2026-12-03
> 关联方案：[docs/GP_IMPORT.md](../GP_IMPORT.md)
> 前档：
>
> - [CURRENT_TASK-0.2.2-dev-gp-import.md](CURRENT_TASK-0.2.2-dev-gp-import.md)
> - [CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md](CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md)
> - [CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md](CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md)
> - [CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md](CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md)
> - [CURRENT_TASK-0.2.2-dev-gp-import-mapping-M4.md](CURRENT_TASK-0.2.2-dev-gp-import-mapping-M4.md)

## 本档目标

把 GP 导入从 “能打开的只读谱” 推进到 “直接映射逐项可验收”。M1 已建立 `7.1.1` 验收矩阵并补齐证据，M2 已补扫弦，M3 已补歌词，M4 已补重音；本档完成 M5 其余待验项，收口休止符、附点 / 三连音记号、自然泛音、手掌闷音、切音与 3/4 / 6/8 拍号视觉补证。

本档不 bump 版本、不发 Release。只有 7.1 直接映射没有 “待验 / 部分实现 / 缺实现”，且 M9 批次验收通过后，才讨论 `v0.2.3`。

## 当前结论

* GP_IMPORT 整体验收未通过。M1–M5 已完成矩阵、扫弦、歌词、重音与 M5 记号项；S5 只完成 tie / h / p / slide 的发声与听感收口，不等于导入范围验收完成。

* M5 已完成：休止符绘制、附点 / 三连音记号、自然泛音视觉与发声、手掌闷音、切音、3/4 与 6/8 视觉补证落地；新增 `gpif-notation.test.mjs` 3 条，旧测试已改为新行为断言，全量 `node --test` 64/64，`npm run check` 通过（46 个 JS 文件）。

* 合成样本 `m5-notation.gp` 的 `techStats` 为休止 2、附点 1、三连音 3、泛音 1、手掌闷音 1、切音 1；360×900 纯渲染与播放器截图均可见对应记号。

* 真实样本 `白色公路.gp` 泛音 >= 6，解析与发声通过；真实 6/8 样本 `再见了 最爱的人.gp` 播放器 chip 为 `6/8`、2 小节、`total = 2880`、无 NaN。

* 剩余缺口：和弦指法图专项断言；真实 3/4 歌曲样本；Note 级 `PalmMute` / `Staccato` 真实样本；自然泛音听感口径与手掌闷音 / 切音真机听感仍待确认。

* 版本保持 `0.2.2` / `143` dev；未 bump、未发 `v0.2.3`、未发 Release。
* 统一 dev 包：`dist/dev/GuitarShell-dev-20261203-2022-1d7faf2.apk`，5,074,520 字节，`versionName 0.2.2-dev.20261203-2022` / `versionCode 143`，已包含 M2–M5，尚未真机验收。

## 阶段任务表

| ID | 任务 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- |
| M1 | 直接映射验收矩阵 | 把 7.1 全项拆成逐行矩阵，列含项目、GPIF 字段、当前映射、期望谱面、期望播放、样本、验收方式、状态、证据 | 每项都有状态与证据；没有证据不能写 “已验”；矩阵可作为发布门禁 | 完成（2026-12-03，4 条新测 + 真实样本统计） |
| M2 | 扫弦 | 确认 GPIF 扫弦字段，映射为 `kind.strum`；方向、弦范围、闷扫、重音；谱面箭头；播放顺序；报告计数 | 下扫 / 上扫 / 闷扫至少各 1 个样本；不重复拨弦；360×900 可见；单测与报告通过 | 完成（2026-12-03，3 条新测 + 真实样本 32 扫弦 + 360×900 截图） |
| M3 | 歌词 | 确认 GPIF 歌词节点，写入 `measure.lyrics`；按 tick / 音符对齐；播放器可见；报告计数 | 至少 1 份真实带歌词样本；歌词位置正确；无歌词谱不产生空行或错位 | 完成（2026-12-03，3 条新测 + 真实样本 A/B/C/D + 播放器截图） |
| M4 | 重音 | 确认 `Accent` 字段，接 `modifier.accent`；谱面标记；播放力度或明确降级；报告计数 | 重音样本谱面可见；播放有可辨差异，或按 7.2 / 7.3 明确降级并计数 | 完成（2026-12-03，3 条新测 + 真实样本 12 重音 + 合成单音 + 360×900 截图） |
| M5 | 其余待验项收口 | 休止、附点、三连音、3/4 与 6/8 拍号、自然泛音（视觉与发声决策）、闷音 / 切音 | 每项至少 1 条单测或 1 张截图；泛音与切音的支持口径写进 GP_IMPORT | 完成（2026-12-03，3 条新测 + 合成样本 + 真实泛音 / 6/8 + 360×900 截图） |
| M6 | 导入报告统一口径 | 输出已映射 / 降级 / 忽略 / 不支持的类型与数量；导入报告与 Info 可见 | 满足 11.2；报告数字能与矩阵、`buildNoteEvents()` 统计对上 | 待开始 |
| M7 | 结尾、反复、双声部 | 结尾跨度、`1 3`、repeat count > 2、真实双声部冲突样本 | 跨小节结尾画成完整括号；`1 3` 与 3/4 遍顺序正确；冲突样本有警告且不静默丢音 | 待开始 |
| M8 | 滑音与循环边界 | `Slide Flags` 滑入 / 滑出、循环起点落在 tie 目标、循环加速后的长音 / bend 重算 | 每项有最小样本；播放时间与音高不漂移；不影响已冻结的 h / p / slide 听感 | 待开始 |
| M9 | 批次验收与版本 | 360×900/deep 回归、Android 13 真机、GP3/4/5 样本补齐、文档与 CHANGELOG 同步 | 全量测试、`npm run check`、真机路径通过；再决定是否发 `v0.2.3` | 待开始 |

## M5 收口口径

* 休止：按 `duration` 画全 / 二分横块与四分 / 八分折线，不用空白占位。
* 附点 / 三连音：`AugmentationDot@count` 与 `PrimaryTuplet@num/den` 同时供时值与 modifier 使用，谱面画附点与三连音括号。
* 自然泛音：显示菱形标记，按同品普通音高发声，不合成泛音音色、不升八度；`harmonic` 标记保留统计。
* 闷音：`Muted` 仍是 `x` 且静音；手掌闷音保留品数、画 `PM`、力度 0.55、时长上限 0.18s，两者不混用。
* 切音：谱面在品数上方标小点，力度 0.92、时长上限 0.12s。
* 3/4 与 6/8：合成样本覆盖 3/4 与 6/8 布局，真实 6/8 样本补播放器证据；真实 3/4 歌曲样本仍缺。

## 证据

* 引擎：`gp-lite/engine/proto/model.js`、`gpif.js`、`tab-render-svg.js`、`audio-scheduler.js`。
* 测试：`gp-lite/engine/tests/gpif-notation.test.mjs` 3 条；`gpif-mapping.test.mjs`、`sheet-p3.test.mjs` 旧断言已改为新行为。
* 合成样本：`dist/gp-import-samples/m5-notation.gp`。
* 截图：`dist/gp-import-samples/extracted/render/m5-notation-360x900.png`、`m5-notation-player-360x900.png`、`m5-sixeight-player-360x900.png`。
* 真实样本：`I:\吉他\吉他谱\白色公路\白色公路.gp`、`I:\吉他\弹指之间\再见了 最爱的人.gp`。
* 文档：`docs/GP_IMPORT.md` 的 `7.1.1`、`7.1.2`、`16.12`、`17` 已更新。

## 首版范围外

多轨切换、7/8 弦、GP3–GP5、编辑回写、自定义和弦图、D.S. / D.C. / Coda / Fine 仍不做。它们不进入 M1–M9 的完成定义，只在报告或文档中保留说明。

## 归档说明

* 本档完成即归档；任务表与证据保留当时状态。
* 后续 M6 起新档继续维护，不修改本档结论。
