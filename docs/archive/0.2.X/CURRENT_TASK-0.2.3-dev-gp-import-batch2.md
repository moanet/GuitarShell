# CURRENT_TASK-0.2.3-dev-gp-import-batch2

> 状态：M5–M7 已完成并归档（2026-12-04）
> 基线：`0.2.3` / `versionCode 144`
> 当前批次：`M5–M7` GP 导入 v2 第二批
> 编号：本轮统一用 `M5`、`M6`、`M7`；第一批 `M1–M4` 已归档到 `docs/archive/0.2.X/CURRENT_TASK-0.2.3-dev-gp-fixes.md`。
> 关联方案：[docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)

## 当前阶段

`0.2.3` dev 继续。第一批 `M1–M4` 已收口；第二批把琶音从“未识别”补到可听可看，用自动化断言守住和弦图，再补真实样本缺口。第二批 `M5–M7` 已完成并推送 `dev`。

`M5 → M6 → M7` 已按顺序完成；每项完成即提交并推送 `dev`。M5 的 60 ms 琶音听感已由用户真机确认“可以”，不再保留为边界。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| M5 | 琶音识别与音效 | P1 | GPIF `Arpeggio` 进入谱面与播放，方向可辨，报告不再算未识别 | 已完成 |
| M6 | 和弦指法图自动化专项断言 | P0 | 解析 `DiagramCollection`，断言和弦名、弦位、品位、`start_tick` / `end_tick` | 已完成 |
| M7 | 真实样本缺口补齐 | P0 | 双附点、混合 tuplet、真实 PalmMute / Staccato、真实 3/4、trailing ending、多行歌词 Offset、Slide Flags 8/64/128 逐项有样本与测试或书面豁免 | 已完成 |

执行顺序按 `M5 → M6 → M7`。`M5` 是用户可感知的听感与谱面变化，`M6` 是测试信任，`M7` 是覆盖收口。三项均已完成。

## 收口记录（2026-12-04）

- M5：`gpif.js` 读入 Beat 直下 / `Property` 两种 `Arpeggio`，`kind.strum.technique` 区分扫弦与琶音；音频按 60 ms 逐音展开；谱面画波浪箭头。提交 `7bf110e`，已推送 `dev`。真实样本 `还是会寂寞.gp` 解析 63 小节、`arpeggio=18`、`strum=0`；真机报告显示“琶音 18”，第 6 小节波浪箭头正常，播放推进到 20 s / m6–m7。真机听感已确认：60 ms 自然、可接受。
- M6：`parseChordDiagram()` 解析 `DiagramCollection` 的 `stringCount` / `fretCount` / `baseFret` / `Fret` / `Fingering`，支持 GP8 的 `Index` / `Middle` / `Ring` / `Pinky` 枚举指法与高把位 `baseFret`；`chordEvents` 与 `measure.chords` 带 `diagram`。真实 GP7 夹具 `gp-lite/engine/tests/fixtures/gp7-chord-diagrams.gpif` 覆盖 C / Cm / D / Dm 与 `baseFret=5`。提交 `011ae84`，已推送 `dev`；专项 3/3，全量 82/82。
- M7：18 份真实曲谱审计见 [docs/GP_REAL_COVERAGE-0.2.3.md](docs/GP_REAL_COVERAGE-0.2.3.md)。`6,610` 音符，报告四类合计已映射 `8,549`、降级 `16`、忽略 `7`、不支持 `0`，`0 Error`；4 条 `Warning` 为既有 `voice_conflict`。混合 tuplet 与跨小节结尾有真实样本；双附点、Note 级 PalmMute / Staccato、真实 3/4、repeat close 后多小节第 2 结尾、多行歌词 Offset、Slide Flags `8/64/128` 书面豁免。新增双附点、3/1 + 3/2 混合 tuplet、Slide `8/64/128` 结构守卫；全量 85/85，`npm run check` 通过。

## M5–M7 验收口径

### M5 琶音识别与音效

- 背景：当前 `beatStrum()` 只读 `Brush`，`Arpeggio` 没有进入 `kind.strum` / 音频事件；`layout.js`、`render-svg.js` 有旧琶音分支，但 GP 导入链路没接上。
- 代码落点：`gp-lite/engine/proto/gpif.js` 的 `beatStrum()` 与 `kind.strum` 生成；`model.js` 的 `kind.strum`；`tab-render-svg.js` 的 `drawStrumArrows()`；`audio-scheduler.js` 的 `collectStrumEvents()`。
- 目标：GPIF Beat 的 `Arpeggio` 读入方向 `Up` / `Down`，与 Brush 区分；谱面显示琶音标记；播放按方向逐音错开，琶音间隔明显长于扫弦；`techStats` / 报告不再把 Arpeggio 当未识别。
- 验收：合成 GPIF 同时含 Brush 与 Arpeggio，断言 `kind.strum.technique`、方向、弦范围；调度器断言起音顺序与间隔；真实样本至少一份琶音可听；360×900 谱面不出现 `NaN`。
- 边界：不改音源，不做 Rasgueado，不做 GP 自定义琶音速度曲线；琶音先固定一个可听间隔，后续按真机听感再调。

### M6 和弦指法图自动化专项断言

- 背景：和弦图当前只靠截图人工核对，没有自动化 golden；GP `DiagramCollection` 只取名称，不校验弦位、品位与和弦持续时间。
- 代码落点：`gpif.js` 的 `DiagramCollection` / `ChordCollection` 读取；`chord-resolve.js`、`chord-diagram.js`、`tab-render-svg.js`；新增 `gpif-chord-diagram.test.mjs` 或扩展 `gpif-import.test.mjs`。
- 目标：按真实样本结构与弦名、弦位、品位、`start_tick` / `end_tick`；补 SVG 结构断言或 golden，关闭“只能靠人工看图”的测试缺口。
- 验收：至少一份真实 GP 样本的 `DiagramCollection` 被正确读取；和弦名、弦位、品位与 `start_tick` / `end_tick` 有测试；SVG 含对应和弦图结构；内置库回退不回归。
- 边界：M6 只做保真断言，不强制所有和弦都用 GP 原图；内置库回退保留。是否用 GP 自定义 Voicing 渲染，留到 `M13` 评估。

### M7 真实样本缺口补齐

- 背景：当前能力地图仍列着多处真实样本缺口，合成样本只能证明代码分支，不能证明真实 GP 文件覆盖。
- 清单：双附点、混合 / 跨小节 tuplet、真实 Note 级 PalmMute / Staccato、真实 3/4 歌曲、repeat close 后多小节 trailing ending、多行歌词 Offset、Slide Flags `8/64/128`。
- 代码落点：`gpif.js` 的节奏、Note 技巧、歌词、反复、滑音解析；对应 `gpif-*.test.mjs`。
- 目标：每项至少一份真实样本 + 单测，或书面写明无样本豁免；报告四类计数与真实样本对账。
- 验收：清单逐项有结论；新增测试进入全量；真实样本解析报告无新增 `Warning` / `Error`；360×900 与真机抽查通过。
- 边界：不扩大到 GP3–GP5、多轨、7/8 弦；没有真实样本的项必须书面豁免，不拿合成样本冒充真实覆盖。

## 回归与发布口径

- 小修回归固定先跑 360×900/deep 一组（四抽一）；触及边界再升级。
- `M5` 已真机复核；`M6` 以 SVG / 结构断言与 360×900 截图为主，`M7` 以真实样本审计与 360×900 渲染为主。M6 / M7 未改用户可见运行时，未另出 APK。
- 代码批次完成后跑 `npm run check` 与 GP 引擎单测；每个阶段性任务完成立即推送 `dev`。
- 未经真机验证的构建保持 dev 版；验证通过后才可改正式版号。
- 第二批不预占版本号，是否进入下一个稳定版在批次收口时再定。本批已于 2026-12-04 归档，第三批从 `M8` 开始。

## 后续批次

| 批次 | 包含 | 状态 |
| --- | --- | --- |
| 第三批 `M8–M12` | M8 推弦 / 预推弦 / 释放；M9 普通揉弦；M10 Let Ring / Ghost；M11 震音 / 装饰音；M12 人工泛音 / 复杂泛音 | 未开工 |
| 第四批 `M13–M14` | M13 和弦指法图保真；M14 D.S. / D.C. / Coda / Fine | 未开工 |