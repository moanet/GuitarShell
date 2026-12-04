# CURRENT_TASK-0.2.3-dev-gp-import-batch4

> 状态：第三批 M8–M12 已归档；第四批 M13–M14 待开工（2026-12-04）
> 基线：`0.2.3` / `versionCode 144`
> 当前批次：`M13–M14` GP 导入 v2 第四批
> 编号：第四批统一用 `M13`、`M14`；第三批 `M8–M12` 已归档到 `docs/archive/0.2.X/CURRENT_TASK-0.2.3-dev-gp-import-batch3.md`。
> 关联方案：[docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)
> 音频专项：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)
> 真实样本基线：[docs/GP_REAL_COVERAGE-0.2.3.md](docs/GP_REAL_COVERAGE-0.2.3.md)

## 当前阶段

`0.2.3` dev 的 GP 导入 v2 第三批已收口：M8–M12 的解析、谱面与报告完成并归档。M8–M12 的听感问题不塞回第四批，统一转到音频专项 `A1–A6`，另立一版集中处理。

第四批做两件事：先判断和弦指法图是否要改用 GP 自定义 Voicing，再补 D.S. / D.C. / Coda / Fine 的跳转语义。两项都只动解析、`play_order`、谱面与报告，不混入音色 / 包络重做。

执行顺序按 `M13 → M14`。M13 是选做，先做 A/B 与结论；M14 已有真实样本，作为第四批主项推进。每完成一项立即更新本文件、跑门禁并推送 `dev`，不攒批量。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| M13 | 和弦指法图保真 | P2 | 评估 GP 自定义 Voicing 是否还原原谱；决定继续用内置库重绘还是改用 GP 原图 | 选做，待开工 |
| M14 | D.S. / D.C. / Coda / Fine | P1 | 读取 `MasterBar/Directions` 的 `Target` / `Jump`，把跳转语义纳入 `play_order` 与谱面标记 | 待开工 |

## M13–M14 验收口径

### M13 和弦指法图保真

- 背景：M6 已能读取 `DiagramCollection` 的弦数、品数、`baseFret`、`Fret` 与 `Fingering`，但当前渲染仍以内置和弦库重绘为主；GP 自定义 Voicing 可能和原谱不同。
- 代码落点：`gpif.js` 的 `parseChordDiagram()` / `chordEvents`；`chord-resolve.js`、`chord-diagram.js`、`tab-render-svg.js` 的和弦图绘制；`gpif-chord-diagram.test.mjs`。
- 目标：用真实 GP7 样本的 C / Cm / D / Dm 与高把位 `baseFret=5` 做原图 / 当前重绘 A/B；明确哪些和弦必须用 GP 原图，哪些继续用内置库；如果改用原图，保留 `baseFret`、指序与弦位。
- 验收：真实样本的和弦名、弦位、品位、`start_tick` / `end_tick` 与 GP 原图一致；SVG 有对应结构或 golden；内置库回退不回归；360×900 无 `NaN`。
- 边界：不做和弦编辑器，不做任意 Voicing 搜索；不删除内置库回退；M13 只决定“是否采用 GP 原图”，不扩大到和弦识别。

### M14 D.S. / D.C. / Coda / Fine

- 背景：当前只解析反复 / 结尾，`MasterBar/Directions` 的 `Target` / `Jump` 没有进入 `play_order`。真实样本已出现 `Target=Coda` / `Segno` / `Fine` / `DoubleCoda`，`Jump=DaCoda` / `DaSegno`。
- 代码落点：`gpif.js` 的 MasterBar / `Directions` 读取与 `buildGpPlayOrder()`；`model.js` 的小节导航字段；`audio-scheduler.js` 的播放序列；`tab-render-svg.js` 的 `D.S.` / `D.C.` / Coda / Fine 标记；运行时内嵌解析器同步。
- 目标：读取 `Target`（`Segno` / `Coda` / `DoubleCoda` / `Fine` 等）与 `Jump`（`DaSegno` / `DaCoda` / `DaCapo` 等），生成可解释的 `play_order`；谱面画出对应记号；报告记录跳转点与采用顺序；目标缺失或语义不明确时保留线性顺序并给出 `Warning`，不静默跳错。
- 验收：合成 GPIF 覆盖一次 D.S. al Coda 与一次 D.C. al Fine；断言 `play_order` 的跳转落点、Coda 段落、Fine 截止与总 tick；真实样本至少核对 `Shape of my heart` 的 `Segno` / `Coda` / `DoubleCoda`、`雨下一整晚` 的 `DaCoda`、`诗人的眼泪` 的 `Fine`；360×900 有对应标记且无 `NaN`；无死循环。
- 边界：首版只支持单层 D.S. / D.C. 跳转，不处理多次嵌套跳转、跨曲段循环和缺失 Coda 的自动补全；真实样本语义不明时宁可保留线性并报告，不猜播放顺序。

## 回归与发布口径

- 小修回归固定先跑 360×900/deep 一组（四抽一）；触及边界再升级。
- `M13`、`M14` 都改变用户可见的谱面或播放顺序，完成后需要真机抽查；每项先出 dev 包，不直接改正式版号。
- 代码批次完成后跑 `npm run check` 与 GP 引擎单测；每个阶段性任务完成立即推送 `dev`。
- M14 的真实样本只用于解析 / 顺序验证；音频仍走 `A1–A6`，不在本批次内调音色。
- 第四批不预占版本号，是否进入下一个稳定版在批次收口时再定。

## 后续批次

| 批次 | 包含 | 状态 |
| --- | --- | --- |
| 音频专项 `A1–A6` | A1 推弦、A2 揉弦、A3 Let Ring、A4 Ghost、A5 震音、A6 泛音 | 待立项，见 [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md) |
