# GP 导入专项方案 v2

> 状态：已冻结（2026-12-04）。v2 的可用性 / 解析 / 导入报告与已发布谱面收口；音频 A1–A6 转独立音频版本，非音频缺口转 [GP_IMPORT v3.md](GP_IMPORT%20v3.md)。
> 基线：`0.2.3` / `versionCode 144`（已发布）
> 上一版：[GP_IMPORT-2026-12-03.md](archive/0.2.X/GP_IMPORT-2026-12-03.md)，已冻结。
> 下一版：[GP_IMPORT v3.md](GP_IMPORT%20v3.md)，当前执行版。
> 编号规则：本轮任务表统一用 `M1`、`M2` … 连续编号，不再使用带横杠的层级编号；历史归档里的 `M1–M9` 只用于旧档追溯。
> 定位：已冻结的 GP 导入 v2 专项决策文档；只读，不再新增任务。
> 更新：2026-12-04（冻结）。

## 1. 结论与目标

`0.2.3` 已完成首版 GP 导入并发布。7.1 直接映射整体通过；和弦指法图的自动化专项断言作为已知测试覆盖缺口保留，不影响首版门禁。

v2 的目标分三层：

1. 先修用户已经遇到的可用性问题：返回按钮、三连音分组、嵌套反复、上下扫听感。
2. 再补琶音能力与测试信任：琶音识别 / 发声、和弦图自动化断言、真实样本缺口。
3. 最后做技巧扩展与可选评估：推弦、揉弦、Let Ring / Ghost、震音 / 装饰音、泛音、和弦图保真、D.S. / D.C. / Coda / Fine。

## 2. 范围与非目标

### 2.1 本版范围

- 第一批 `M1–M4`：GP 可用性修复，当前批次。
- 第二批 `M5–M7`：琶音与测试信任，第一批完成后启动。
- 第三批 `M8–M12`：技巧扩展，按优先级排。
- 第四批 `M13–M14`：可选 / 评估项，最后再定。

### 2.2 非目标 / 悬置

- 长谱性能专项：不做，不设 20 MB 专项门禁。
- 音色 / 音源整体优化：悬置，以后单独做一版音色专项，不进 v2。
- 摇把颤音 `VibratoWTremBar`：不做；普通揉弦保留在 `M9`。
- 点弦 / Slap / Pop：不做，保持现状降级为普通音符并报告。
- 完整曲中变速速度图：不做；当前初始 BPM + 小节变拍够用。
- Info 折叠 / 摘要：不做；Info 只允许在 dev 出现。
- GP3–GP5：悬置，不排期。
- 多轨：悬置，不排期。
- 7/8 弦、非吉他轨：不做，保持拒绝。
- GP 编辑 / 回写、标准五线谱、音频 / MIDI 导出、GP 文件生成：永久不做。

## 3. 批次与任务表

| ID | 任务 | 优先级 | 批次 | 状态 |
| --- | --- | --- | --- | --- |
| M1 | GP 播放页返回按钮 | P0 | 第一批 | 已完成 |
| M2 | 三连音分组修正 | P0 | 第一批 | 已完成 |
| M3 | 嵌套反复解析修正 | P0 | 第一批 | 已完成 |
| M4 | 上扫 / 下扫音频差异 | P1 | 第一批 | 已完成 |
| M5 | 琶音识别与音效 | P1 | 第二批 | 已完成 |
| M6 | 和弦指法图自动化专项断言 | P0 | 第二批 | 结构断言完成；golden 补强转 v3 M17 |
| M7 | 真实样本缺口补齐 | P0 | 第二批 | 已完成 |
| M8 | 推弦 / 预推弦 / 释放 | P1 | 第三批 | 谱面 / 报告完成；音频转独立音频版本 A1 |
| M9 | 普通揉弦（`Vibrato`） | P1 | 第三批 | 谱面 / 报告完成；音频转独立音频版本 A2 |
| M10 | Let Ring / Ghost | P1 | 第三批 | 谱面 / 报告完成；音频转独立音频版本 A3 / A4 |
| M11 | 震音 / 装饰音 | P1 | 第三批 | 谱面 / 报告完成；震音转独立音频版本 A5；装饰音本音转 v3 M16 |
| M12 | 人工泛音 / 复杂泛音 | P1 | 第三批 | 谱面 / 报告完成；音频转独立音频版本 A6 |
| M13 | 和弦指法图保真 | P2 | 第四批 | 已随 0.2.4 发布 |
| M14 | D.S. / D.C. / Coda / Fine | P1 | 第四批 | 已随 0.2.4 发布 |
| M15 | 和弦图 / 三连音重叠与休止附点 | P1 | 0.2.4 | 已随 0.2.4 发布 |

执行顺序：`M1 → M2 → M3 → M4 → M5 → … → M15`。第一批 `M1–M4` 已完成，第二批 `M5–M7` 已完成，第三批 `M8–M12` 已完成并归档，音频问题 A1–A6 另立专项；第四批 `M13` / `M14` 已完成合并真机抽查，与 `M15` 一并随 `0.2.4` 发布。

## 4. 第一批 M1–M4 · GP 可用性修复

### M1 GP 播放页返回按钮

- 目标：native 从书架打开 GP 记录后，左上角返回按钮可见，点击回到书架。
- 代码落点：`js/components/sheet-reader.js` 的 `openGpLiteRecord()` / `openGpLiteDraft()`；`gp-lite/engine/pages/player.template.html` 的 `APP_MODE` / `app-back`。
- 根因方向：`openGpLiteDraft()` 会给 native 设置 `app=1`，`openGpLiteRecord()` 当前没有，导致 `APP_MODE` 不成立、`app-back` 不显示。
- 验收：真机 360×900 从书架打开 `.gp` 记录，左上角返回按钮可见；点击回到书架；草稿入口和普通阅读器返回不回归。
- 当前结果：`npm run check` 通过；dev APK `GuitarShell-dev-20261204-1229-efa384b.apk` 已构建并覆盖安装到 Android 13 真机 `ca14b16`。真机从书架打开 `17 bars test.gp` 后左上角返回按钮可见，点击回到书架；GT 草稿入口返回按钮正常；无头 Edge 360×900 模拟 native 得到 `?app=1`、返回按钮可见，非 native 不带 `app=1`、返回按钮隐藏。
- 证据：`dist/gp-import-samples/extracted/render/m1-gp-back-real-1080x2400.png`、`m1-gp-return-real-1080x2400.png`、`m1-draft-back-real-1080x2400.png`。
- 边界：只修 GP 记录入口参数与返回显示，不改全局层级栈。

### M2 三连音分组修正

- 目标：连续三连音按每 `num` 个音一组，不再合并成一条跨 6 个音的括号。
- 代码落点：`gp-lite/engine/proto/tab-render-svg.js` 的 `drawTuplets()`。
- 根因方向：当前会把连续相同 `num/den` 的 tuplet 合并成一条括号，导致 6 个三连音八分只画一条 `3`。
- 验收：17 bars 第 6 小节显示两条 `3` 括号，每条覆盖 3 个音；普通单组三连音、非连续 tuplet 不回归。
- 边界：只改分组与括号绘制，不改节奏解析和播放 tick。
- 已完成：`drawTuplets()` 每累计 `num` 个音就收口，连续三连音不再合并。新增 `gp-lite/engine/tests/tab-render-tuplet.test.mjs`，17 bars 第 6 小节断言 6 个 tuplet 音、2 个 `tuplet-mark`、无 `NaN`；全量单测 `73/73` 通过，`npm run check` 通过。
- 真机结果：dev APK `GuitarShell-dev-20261204-1240-38948ce-dirty.apk` 覆盖安装到 `ca14b16`；第 6 小节两条 `3` 括号，第 10 小节连续三组也按组显示。
- 证据：`dist/gp-import-samples/extracted/render/m2-m6d.png`、`m2-m6e.png`、`m2-tuplet-m6-720.png`、`m2-tuplet-m6.svg`。

### M3 嵌套反复解析修正

- 目标：正确展开共享起点的内外两层反复，`play_order` 与真实演奏顺序一致。
- 代码落点：`gp-lite/engine/proto/gpif.js` 的 `buildGpPlayOrder()` / `collectEndingGroups()`；`gp-lite/engine/proto/play-plan.js` 的 `buildPlayPlan()` 读取结果。
- 复现样本：`gp-lite/samples/gp/17-bars-test/17-bars-test.gp`。
- 原始结构：
  - `m11`：`Repeat start`
  - `m12`：内层 `Repeat end count=2`
  - `m14`：外层 `Repeat end count=2` + `AlternateEndings 1`
  - `m15`：`AlternateEndings 2`
- 正确顺序：`m1–m10 → m11–m12 ×2 → m13 → m14 → m11–m12 ×2 → m13 → m15 → m16–m17`。
- 目标数据：`play_order` 24 步，总 tick `45120`；`repeatBlocks` 至少表达内层 `[11–12]` 与外层 `[11–14]`；第一遍落 `m14`，第二遍落 `m15`。
- 当前错误：`buildGpPlayOrder()` 从 `m11` 只找到第一个 `repeat_end`（`m12`）就结束，把 `m14` 当普通第一结尾，生成 20 步 / `37440` tick，漏掉外层反复。
- 验收：17 bars 按 24 步逐遍播放；简单反复、count > 2、一二结尾不回归；报告结构不再只报内层反复。
- 边界：只补共享起点的嵌套反复，不扩大为完整 GP 反复语义重写；不把当前 20 步结果当正确基线。
- 已完成：`buildGpPlayOrder()` 对每个 `|:` 收集到下一个 `|:` 之前的全部 `:|`，最后一个作外层、前面作共享起点内层；播放时递归展开内层，外层每遍先展开 body 再附对应结尾。17 bars 得到 `repeatBlocks` 外层 `[11–14]` + 内层 `[11–12]`，`endings` 为 m14 `[1]`、m15 `[2]`，`play_order` 24 步、总 tick `45120`。
- 测试：新增 `gp-lite/engine/tests/gpif-nested-repeat.test.mjs`，直接读 17 bars 样本断言完整 24 步顺序、`45120` tick、内外层块与两个结尾；全量单测 `74/74` 通过，`npm run check` 通过。
- 真机结果：dev APK `GuitarShell-dev-20261204-1305-f27b7f0-dirty.apk` 覆盖安装到 `ca14b16`；播放页总时长 60.6 s，38.6 s 在 1 结尾 m14，41.6 s 回到 m11 第二遍，外层反复生效。
- 证据：`dist/gp-import-samples/extracted/render/m3-player.png`、`m3-m14-follow.png`、`m3-m11-back-follow.png`、`m3-follow-on.png`。

### M4 上扫 / 下扫音频差异

- 目标：上扫高音弦先出，下扫低音弦先出，A/B 能听出方向差异。
- 代码落点：`gp-lite/engine/proto/audio-scheduler.js` 的 `collectStrumEvents()`；`gp-lite/engine/proto/gpif.js` 的 `beatStrum()`。
- 现有基础：方向排序与 `offsetSeconds` 消费链已正确；原固定 `12 ms` 在手机上听感偏弱，问题不在方向数据。
- 验收：同一和弦做上 / 下扫 A/B；单测断言起音顺序；真机听感能分辨。
- 边界：不改扫弦采样音源，不做音色专项；音色整体优化仍悬置。
- 已完成：`STRUM_STEP_SECONDS` 从 `0.012` 改为 `0.018`，新增 `STRUM_LEVEL_SWING = 0.1`，起手弦 `velocity` 约 `1.05`、收尾约 `0.95`。`gpif-strum.test.mjs` 增加力度递减断言与调度器级 `when` 断言，Down `[6,5,4]`、Up `[1,2,3]` 均按 `18 ms` 错开；`gpif-accent.test.mjs`、`sheet-p3.test.mjs` 同步更新。扫弦专项 `4/4`、全量单测 `75/75` 通过，`npm run check` 通过。
- 真机结果：dev APK `GuitarShell-dev-20261204-1324-33e4e4b-dirty.apk` 覆盖安装到 `ca14b16`；17 bars 第 3–4 小节听感确认上下扫有方向差异，`18 ms` 速度合适，力度差略生硬但可接受。
- 证据：`dist/gp-import-samples/extracted/render/m4-m3-ready.png`。

## 5. 第二批 M5–M7 · 琶音与测试信任

### M5 琶音识别与音效

- 当前 `gpif.js` 的 `beatStrum()` 只读 `Brush`，`Arpeggio` 没有进入 GPIF 的 `beatStrum` / 音频事件；`layout.js` 和旧 `render-svg.js` 有绘制分支，但 GP 导入链路没有接上。
- 补 `Arpeggio` 解析、谱面标记、逐音错开发声，明确上 / 下行；报告不再当作未识别。
- 需要真实琶音样本 + 单测。
- 已完成：`beatStrum()` 同时读 `Brush` 与 Beat 直下 / `Property` 两种 `Arpeggio`，`kind.strum.technique` 区分扫弦与琶音；音频按 `60 ms` 逐音展开；谱面画波浪箭头。真实样本 `还是会寂寞.gp` 解析 63 小节、`arpeggio=18`、`strum=0`；真机报告“琶音 18”，第 6 小节波浪箭头正常。提交 `7bf110e`，已推送 `dev`。真机 60 ms 听感待用户确认。

### M6 和弦指法图自动化专项断言

- 解析 `DiagramCollection`，断言和弦名、弦位、品位、`start_tick` / `end_tick`。
- 补 SVG / 截图 golden；不能只靠人工看图。
- 保留已知测试覆盖缺口的说明，修完后再关闭。
- 已完成：`parseChordDiagram()` 解析 `DiagramCollection` 的弦数、品数、`baseFret`、`Fret` 与 `Fingering`；支持 GP8 的 `Index` / `Middle` / `Ring` / `Pinky` 枚举指法与高把位。真实 GP7 夹具覆盖 C / Cm / D / Dm 与 `baseFret=5`；专项 3/3，全量 82/82。提交 `011ae84`，已推送 `dev`。

### M7 真实样本缺口补齐

- 双附点。
- 混合 / 跨小节 tuplet。
- 真实 Note 级 PalmMute / Staccato。
- 真实 3/4 歌曲。
- repeat close 后多小节 trailing ending。
- 多行歌词 Offset。
- Slide Flags `8/64/128`。
- 每项必须有真实样本 + 测试，或书面写明无样本豁免；同时核对报告四类计数。
- 已完成：18 份真实曲谱审计见 [GP_REAL_COVERAGE-0.2.3.md](GP_REAL_COVERAGE-0.2.3.md)，`6,610` 音符，报告四类合计已映射 `8,549`、降级 `16`、忽略 `7`、不支持 `0`，`0 Error`；4 条 `Warning` 为既有 `voice_conflict`。混合 tuplet 与跨小节结尾有真实样本；其余 5 项书面豁免。新增双附点、混合 tuplet、Slide `8/64/128` 结构守卫；全量 85/85。

## 6. 第三批 M8–M12 · 技巧扩展

- `M8` 推弦 / 预推弦 / 释放：`Bended` / `Bend` 的时间点与目标音高进入谱面和发声；报告不再记为降级。已支持 `BendPoint` 与 GP8 简式 `Bended`，真实样本 `guitarpro8__faulty.gp` 的 144 处推弦全部映射，真机谱面 / 报告已确认；用户反馈音频不好，音频部分后续重做，不阻塞第三批。
- `M9` 普通揉弦：只做普通 `Vibrato` 的谱面标记与周期音高变化；`VibratoWTremBar` 不做。GP8 的 `Vibrato` 可能写在 Beat 属性，解析同时检查 Note 与 Beat；普通揉弦按固定 `5.5 Hz`、`Slight 32` / `Wide 60` 音分做 LFO，谱面画 `vibrato-mark`；同一音与推弦冲突时推弦优先。合成样本 2 小节 8 音符验证“揉弦 4 / 摇把颤音 1”；真实样本 `guitarpro8__faulty.gp` 的 `VibratoWTremBar` 22 处 Beat 属性覆盖 48 个音符，全部进入“摇把颤音”降级，未被误标为普通揉弦。用户反馈听不出揉弦与普通音的差别，音频转后续重做。
- `M10` Let Ring / Ghost：`LetRing` 写 `fret.let_ring`，发声延到同弦下一次起音或本小节末（取更早者），不跨过下一次拨弦；`Ghost` 写 `fret.ghost`，力度乘 `0.45` 并画幽灵音括号，但仍发声；两者可同时成立。`白色公路.gp` 首轨 `Let Ring 2`；`难忘的一天` 的 261 处在第 2 轨，首轨读取口径下不计入 App 覆盖，只用 `trackIndex: 1` 做解析器级校验；合成样本 `m10-letring-ghost-test.gp` 验证 `Let Ring 2 / 幽灵音 2`；真实 Ghost 仍为 0，覆盖文档保留缺口。用户反馈 Let Ring 虽延长但没有自然渐弱、Ghost 弱化不够明显，音频转后续重做。
- `M11` 震音 / 装饰音：`Trill` 读 Note 直下 `<Trill>`（文本为辅助音 MIDI，按本弦空弦换算品数），生成主音 / 辅助音交替的硬切换，周期 120 tick、最多 16 次；`GraceNote` / `Grace` 读 Beat 级 `<GraceNotes>BeforeBeat</GraceNotes>` / `OnBeat`，装饰音 Beat 不占小节时间，`BeforeBeat` 提前 60 tick、`OnBeat` 提前 30 tick，主音仍按原 tick 起音；谱面分别画 `trill-mark`（`tr`）与 `grace-mark`（斜线小音符），报告移出降级。真实样本首轨 `Grace` 合计 6 份 35 处，其中 `白色公路.gp` 首轨 18 处，360 宽 18 个 `grace-mark`、无 `NaN`，真机 Info 与解析一致；`Trill` 真实样本仍为 0，只用合成夹具验证结构。用户反馈震音没有震动感、装饰音谱面只显示主音未显示装饰音本音，两项转后续重做，不阻塞 M12。
- `M12` 人工泛音 / 复杂泛音：`fret.harmonic` 改为 `{ fret, type, hfret, midi, fallback }`，区分 `natural` / `artificial` / `pinch`；人工 / pinch 优先读 `ConcertPitch` / `TransposedPitch` 的实际音高，缺失时按 `openMidi + fret + 12` 兜底并在报告标明；自然泛音继续按同品普通音高发声。谱面保留泛音菱形，人工 / pinch 额外画 `AH`。合成样本 `m12-harmonic-test.gp` 验证自然 / 人工 / pinch 三种分支、实际 MIDI `[67, 73, 73, 90]` 与 3 个 `AH`；真实 `白色公路.gp` 首轨 6 处自然泛音，真机 Info 显示“泛音 6”并按同品口径降级 6 项。真实首轨人工 / pinch 仍为 0，只用合成夹具验证；用户反馈泛音与普通音没有差别，音频转 A6。

## 7. 第四批 M13–M14 · 保真与导航

- `M13` 和弦指法图保真：已决定采用 GP 自定义 Voicing。M6 已读取 `DiagramCollection` 的弦数、品数、`baseFret`、`Fret` 与 `Fingering`；本轮 `entryFromDiagram()` 把 GP 图转成谱面条目并优先渲染，`inferBarres()` 只在同一手指同品的多个落点跨度 ≥ 2 时补横按；缺失 / 非 6 弦才回退内置库。真实 18 份 `.gp` 的 89 张图中 12 张与内置库不同、12 张原本无库，0 张超出四品窗口；`gpif-chord-diagram.test.mjs` 5/5，全量 106/106。真机 `0.2.3-dev.20261204-1913` 抽查 `一了白了` 的 `F7M` / `Em` / `Am` / `G` / `F` / `G/B` 与 `没那么简单` 的 `F(no5)` / `C/E` / `Bb` / `F/G` / `Csus2 3fr` / `F/A 5fr` / `C7M` / `Dm/C`，弦位、开弦 / 闷弦、把位标签与横按条一致，无 `NaN`。
- `M14` D.S. / D.C. / Coda / Fine：已读取 `MasterBar/Directions` 的 `Target`（`Segno` / `SegnoSegno` / `Coda` / `DoubleCoda` / `Fine`）与 `Jump`（`DaSegno` / `DaSegnoSegno` / `DaCoda` / `DaCapo` 及 `AlCoda` / `AlFine` 组合），把跳转语义纳入 `play_order` 与谱面标记。同一 `Coda` 出现两次时，第一个作 To Coda 落点、最后一个作尾段；`Coda` + `DoubleCoda` 并存时，单 `Coda` 作 To Coda、`DoubleCoda` 作尾段。`applyDirections()` 只处理一次回跳和一次 Coda 跳转，目标缺失 / 反向目标 / 嵌套跳转保留线性并给 `Warning`。真实样本 `Shape of my heart` 93 步、`雨下一整晚` 36 步、`诗人的眼泪` 61 步；`gpif-directions.test.mjs` 9/9，全量 114/114；360 宽预览无 `NaN`。谱面新增独立导航行，绘制 `Segno` / `To Coda` / `D.S.` / `Coda Ⅱ` / `→Coda` / `Coda` / `Fine`。真机 `Shape of my heart` 从 m46 播放回 m9、从 m32 播放进 m47 `Coda Ⅱ`；`雨下一整晚` 从 m34 播放直接落 m69；`诗人的眼泪` m38 `Fine` 可见且不截断。

## 8. 验收矩阵与发布门禁

- 单元测试：GP 引擎测试 + 本批新增回归；`M3` 必须直接用 17 bars 样本断言 24 步与 `45120` tick。
- 截图：`M1`、`M2` 用 360×900/deep 复核；`M3` 需要逐遍播放位置证据；`M4` 需要真机听感记录。
- 真机：`M1`、`M3`、`M4` 必须真机复核；真机前助手明确告知开始，结束后交还设备。
- 回归：小修固定先跑 360×900/deep 一组（四抽一）；触及边界再升级。
- 工程门禁：`npm run check` 通过；每个阶段性任务完成立即推送 `dev`，不攒批量。
- 音频：M8–M12 的听感问题已汇总到 [docs/GP_AUDIO_ISSUES.md](GP_AUDIO_ISSUES.md)（A1–A6），另立一版集中处理，不混入 M13–M14。
- 发布：版本号冻结后不随意改动；未经用户本人真机验证的构建保持 dev 版，用户确认通过后才可发布。

## 9. 变更记录

| 日期 | 变更 |
| --- | --- |
| 2026-12-03 | 建立占位档；继承 v1 的只读、首轨 6 弦、GP6/7/8 边界；下一版任务待讨论。 |
| 2026-12-04 | 任务表定稿；编号统一为 M1 起连续编号；第一批 M1–M4 待开工。 |
| 2026-12-04 | M1、M2 完成并真机验收；M3 嵌套反复完成，17 bars 24 步 / `45120` tick，真机 60.6 s 验证外层反复；M4 完成并把扫弦间隔调到 `18 ms`、加入起手强收尾弱的力度差，真机确认方向可辨、听感略生硬但可接受。第一批 M1–M4 收口。 |
| 2026-12-04 | 第三批 M8–M12 归档；M8–M12 音频听感问题转 `docs/GP_AUDIO_ISSUES.md` 的 A1–A6；第四批 M13 选做、M14 升为 P1 并补充真实导航样本。 |
| 2026-12-04 | M13 决定采用 GP 自定义 Voicing：真实 18 份 `.gp` / 89 张图中 12 张与内置库不同、12 张原本无库；代码 / 单测 / 360 宽预览完成，待真机。 |
| 2026-12-04 | M14 完成 Directions 解析、单层跳转 `play_order`、独立导航行与报告；合成 / 真实样本 9 条测试、全量 114/114，360 宽预览无 `NaN`；与 M13 合并等真机。 |
| 2026-12-04 | M13 / M14 合并真机通过：M13 覆盖 `Csus2 3fr` / `F/A 5fr` 等 18 张 GP 图，M14 覆盖 D.S. 回跳、To Coda、Da Coda 与 Fine；进入 `0.2.4` 并随版发布。 |
| 2026-12-04 | 0.2.4 修复谱面排版：和弦图与三连音同时出现时增加 16 dp 间距；休止符读取 `AugmentationDot` 并绘制附点；全量 116/116，360 宽与开发侧真机《一了白了》通过，随 0.2.4 发布。 |

## 10. 冻结说明（2026-12-04）

- **冻结范围**：v2 的可用性、解析、导入报告、M13–M15 已发布谱面收口；本文件不再新增、不改写任务。
- **转出到 v3**：
  - M11 装饰音本音显示 → v3 `M16`。
  - M6 自定义 `DiagramCollection` 指法图 golden 补强 → v3 `M17`。
- **转出到独立音频版本**：M8–M12 的听感 / 音高问题 A1–A6，见 [docs/GP_AUDIO_ISSUES.md](GP_AUDIO_ISSUES.md)；不进入 v3。
- **版本状态**：v2 冻结；后续缺口只在 v3 与音频专项中维护。
