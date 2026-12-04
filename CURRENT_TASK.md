# CURRENT_TASK-0.2.3-dev-gp-import-batch4

> 状态：第三批 M8–M12 已归档；M13、M14 代码 / 单测 / 真实样本 / 浏览器预览 / 合并真机抽查完成，0.2.4 发版中（2026-12-04）
> 基线：`0.2.3` / `versionCode 144`
> 目标版本：`0.2.4` / `versionCode 145`
> 当前批次：`M13–M14` GP 导入 v2 第四批
> 编号：第四批统一用 `M13`、`M14`；第三批 `M8–M12` 已归档到 `docs/archive/0.2.X/CURRENT_TASK-0.2.3-dev-gp-import-batch3.md`。
> 关联方案：[docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)
> 音频专项：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)
> 真实样本基线：[docs/GP_REAL_COVERAGE-0.2.3.md](docs/GP_REAL_COVERAGE-0.2.3.md)

## 当前阶段

`0.2.3` dev 的 GP 导入 v2 第三批已收口：M8–M12 的解析、谱面与报告完成并归档。M8–M12 的听感问题不塞回第四批，统一转到音频专项 `A1–A6`，另立一版集中处理。

第四批做两件事：先判断和弦指法图是否要改用 GP 自定义 Voicing，再补 D.S. / D.C. / Coda / Fine 的跳转语义。两项都只动解析、`play_order`、谱面与报告，不混入音色 / 包络重做。

M13 已给出结论：采用 GP 自定义 Voicing，内置库只做缺失 / 非 6 弦回退。代码落在 `chord-resolve.js` 的 `entryFromDiagram()`、`chord-diagram.js` 的 `data-source="gp"` 与 `tab-render-svg.js` 的 `span.diagram` 传递；专项 5/5、全量 106/106、360 宽真实样本预览无 `NaN`。M14 已并行完成：`Directions` 的 `Target` / `Jump` 进入 `play_order`，合成与真实样本、谱面标记、报告均已覆盖；全量 114/114。两项已在同一 dev 包上完成 `ca14b16` 真机抽查，M13 和弦图与 M14 导航跳转均通过。

执行顺序按 `M13 → M14`。合并真机抽查已收口：M13 抽查和弦图弦位 / 开弦闷弦 / 把位标签，M14 抽查导航记号与播放跳转。两项真机通过后进入 `0.2.4` 发版；发版后把 M13、M14 从活跃任务移入归档。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| M13 | 和弦指法图保真 | P2 | 评估 GP 自定义 Voicing 是否还原原谱；决定继续用内置库重绘还是改用 GP 原图 | 真机通过，待 0.2.4 |
| M14 | D.S. / D.C. / Coda / Fine | P1 | 读取 `MasterBar/Directions` 的 `Target` / `Jump`，把跳转语义纳入 `play_order` 与谱面标记 | 真机通过，待 0.2.4 |

## M13–M14 验收口径

### M13 和弦指法图保真

- 背景：M6 已能读取 `DiagramCollection` 的弦数、品数、`baseFret`、`Fret` 与 `Fingering`，但当前渲染仍以内置和弦库重绘为主；GP 自定义 Voicing 可能和原谱不同。
- 代码落点：`gpif.js` 的 `parseChordDiagram()` / `chordEvents`；`chord-resolve.js`、`chord-diagram.js`、`tab-render-svg.js` 的和弦图绘制；`gpif-chord-diagram.test.mjs`。
- 目标：用真实 GP7 样本的 C / Cm / D / Dm 与高把位 `baseFret=5` 做原图 / 当前重绘 A/B；明确哪些和弦必须用 GP 原图，哪些继续用内置库；如果改用原图，保留 `baseFret`、指序与弦位。
- 验收：真实样本的和弦名、弦位、品位、`start_tick` / `end_tick` 与 GP 原图一致；SVG 有对应结构或 golden；内置库回退不回归；360×900 无 `NaN`。
- 边界：不做和弦编辑器，不做任意 Voicing 搜索；不删除内置库回退；M13 只决定“是否采用 GP 原图”，不扩大到和弦识别。

#### M13 执行记录（2026-12-04）

- 结论：采用 GP 自定义 Voicing。GP `Diagram` 存在且为 6 弦时优先按 `base_fret`、`Fret`、`Fingering` 重绘；缺失、非 6 弦或没有任何有效弦位时才回退手工库 / 生成候选。
- 实现：`entryFromDiagram()` 把相对 `base_fret` 的品位换成绝对品位，缺失弦记为 `-1`；`inferBarres()` 只在同一手指、同一品的多个落点跨度 ≥ 2 时生成横按胶囊，避免把普通多音和弦误画成横按。SVG 的 GP 图带 `data-source="gp"`，内置库 / 生成图不改变原有快照。
- 真实 A/B：扫描 `I:\吉他` 下 18 份 `.gp`，共 89 张和弦图。77 张有内置库 / 生成候选，其中 65 张相同、12 张不同；12 张原本无库（`F7M`、`F(no5)`、`F/G`、`C7M`、`Dm/C`、`C/D` 等）现在由 GP 图补上；0 张超出四品窗口。典型差异：`一了白了.gp` 的 G 为 `32003x`（GP）对 `320003`（内置库）；`没那么简单.gp` 的 Bb 为 `x1x011`（GP）对 `x13331`（内置库）；`Csus2` 为 `x35533` 3 把位、`F/A` 为 `x0x565` 5 把位，均保留 `3fr` / `5fr` 与横按。
- 验证：`gpif-chord-diagram.test.mjs` 5/5；全量 `106/106`；`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。360 宽真实样本预览 `dist/m13-real-preview-360x900.png`、720 宽高把位预览 `dist/m13-high-preview-720x900.png` 均无 `NaN`，GP 图带 `data-source="gp"`。
- 真机：`0.2.3-dev.20261204-1913` 已安装到 Android 13 `ca14b16`。`一了白了.gp` 4 小节、8 个和弦名、0 降级，第 2 小节 `F7M` / `Em`、第 3 小节 `Am` / `G`、第 4 小节 `F` / `G` / `Am` / `G/B` 均显示 GP 原图；`Em` 的 `xx2000` 三个空弦圈、`G` 的 `32003x` 高音 E 闷弦、`F` 的横按条与 `3fr` 标签可见。`没那么简单.gp` 12 小节、10 个和弦名、0 降级，`F(no5)`、`C/E`、`Bb`、`F/G`、`Csus2 3fr`、`F/A 5fr`、`C7M`、`Dm/C` 等 GP 图逐小节看过，弦位与开弦 / 闷弦标记一致；两处高把位都把位标签、横按条、按弦点正确，和弦图未压住六线谱，无 `NaN`。截图：`dist/device-m13m14-68-yiliaobai-open2.png`、`dist/device-m13m14-69-yiliaobai-chords.png`、`dist/device-m13m14-70-meiname-csus2-3fr.png`、`dist/device-m13m14-71-meiname-fa-5fr.png`。

### M14 D.S. / D.C. / Coda / Fine

- 背景：当前只解析反复 / 结尾，`MasterBar/Directions` 的 `Target` / `Jump` 没有进入 `play_order`。真实样本已出现 `Target=Coda` / `Segno` / `Fine` / `DoubleCoda`，`Jump=DaCoda` / `DaSegno`。
- 代码落点：`gpif.js` 的 MasterBar / `Directions` 读取与 `buildGpPlayOrder()`；`model.js` 的小节导航字段；`audio-scheduler.js` 的播放序列；`tab-render-svg.js` 的 `D.S.` / `D.C.` / Coda / Fine 标记；运行时内嵌解析器同步。
- 目标：读取 `Target`（`Segno` / `Coda` / `DoubleCoda` / `Fine` 等）与 `Jump`（`DaSegno` / `DaCoda` / `DaCapo` 等），生成可解释的 `play_order`；谱面画出对应记号；报告记录跳转点与采用顺序；目标缺失或语义不明确时保留线性顺序并给出 `Warning`，不静默跳错。
- 验收：合成 GPIF 覆盖一次 D.S. al Coda 与一次 D.C. al Fine；断言 `play_order` 的跳转落点、Coda 段落、Fine 截止与总 tick；真实样本至少核对 `Shape of my heart` 的 `Segno` / `Coda` / `DoubleCoda`、`雨下一整晚` 的 `DaCoda`、`诗人的眼泪` 的 `Fine`；360×900 有对应标记且无 `NaN`；无死循环。
- 边界：首版只支持单层 D.S. / D.C. 跳转，不处理多次嵌套跳转、跨曲段循环和缺失 Coda 的自动补全；真实样本语义不明时宁可保留线性并报告，不猜播放顺序。


#### M14 执行记录（2026-12-04）

- 解析：`gpif.js` 新增 `parseDirections()`，读取 `MasterBar/Directions` 的 `Target` / `Jump`，归一化 `fine`、`segno`、`segno_segno`、`coda`、`double_coda` 与 `da_capo` / `da_segno` / `da_segno_segno` / `da_coda` / `da_double_coda`；`DaCapoAlCoda`、`DaSegnoAlFine` 等组合值拆成 `jump + al`。`measure.navigation` 进入模型，`Info · direction` 记录原始方向。
- `play_order`：`navigationContext()` 收集目标并决定尾段；同一 `Coda` 出现两次时第一个作 To Coda 落点、最后一个作尾段；`Coda` + `DoubleCoda` 并存时单 `Coda` 作 To Coda、`DoubleCoda` 作尾段。`applyDirections()` 先走反复展开后的 `baseSteps`，遇到 D.S. / D.C. 先播当前小节再回跳，回跳后遇到 To Coda 或 Fine 再切尾段 / 停止；首版只允许一次回跳和一次 Coda 跳转，目标缺失、反向目标与嵌套跳转保留线性并给 `Warning`。
- 谱面：`tab-layout.js` 在有导航时增加 `navRowHeight = 14` 的独立行，`tab-render-svg.js` 新增 `drawNavigationMarks()`，绘制 `Segno`、`Segno Ⅱ`、`Coda`、`Coda Ⅱ`、`Fine`、`D.C.`、`D.S.`、`D.S.S.`、`→Coda`、`→Coda Ⅱ`；To Coda 显示 `To Coda`。标记带 `data-measure` / `data-nav`，拆行续段不重复画。
- 报告：`report.structure.directions` 输出 `measure / jump / al / target / to_coda`；摘要增加“导航 N 处（第 X 小节 jump/target…）”。
- 合成验证：新增 `gpif-directions.test.mjs` 6 条，覆盖 D.S. al Coda（`[1,2,3,4,1,2,8]`）、D.C. al Fine（`[1,2,3,4,5,1,2,3]`）、Da Coda（`[1,2,6]`）、Coda + DoubleCoda、目标缺失 Warning、导航标记布局与 `To Coda` / `D.S.` 文本。
- 真实样本：`Shape of my heart.gp` 54 小节、93 步，m46 `D.S.` 回 m9，m32 `To Coda` 转 m47 `Coda Ⅱ`；`雨下一整晚.gp` 70 小节、36 步，m34 `DaCoda` 直接进 m69 `Coda`；`诗人的眼泪.gp` 38 小节、61 步，m38 `Fine` 只作记号，不截断线性播放。三份均 `0` 条 `direction_*` Warning（`诗人的眼泪` 仍有既有 `voice_conflict`）。
- 验证与构建：`gpif-directions.test.mjs` 9/9；全量 `114/114`；`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。360 宽预览 `dist/m14-shape-preview.png`、`dist/m14-rain-preview.png`、`dist/m14-tears-preview.png` 均无 `NaN`。dev 包 `dist/dev/GuitarShell-dev-20261204-1913-0c20ef5-dirty.apk`，`5,119,071` 字节，SHA-256 `D324CD52D1675B1ABA9C5F372B02897C84CDC708E29F225552D35B8AFA716229`；未安装真机。
- 真机：`Shape of my heart` 54 小节 / 762 音符，报告导航 4 处；第 9 小节 `Segno`、第 32 小节 `To Coda`、第 46 小节 `D.S.`、第 47 小节 `Coda Ⅱ` 均可见。定位第 46 小节后播放，进度 `240.0 / 364.0 s` 自动回到第 9 小节；再定位到第 32 小节播放，进度 `336.5 / 364.0 s` 进入第 47 小节 `Coda Ⅱ`，两次跳转均成立。`雨下一整晚` 70 小节 / 888 音符，报告导航 2 处；第 34 小节上方 `→Coda` 可见，定位第 34 小节播放后进度 `104.6 / 108.0 s` 直接落到第 69 小节。`诗人的眼泪` 38 小节 / 986 音符，报告导航 1 处；第 38 小节 `Fine` 在调弦名上方可见，播放顺序 61 步未截断。三份均 0 条 `direction_*` Warning（`诗人的眼泪` 仍是既有 `voice_conflict`），真机谱面无 `NaN`。截图：`dist/device-m13m14-19-shape-after-jump2.png`、`dist/device-m13m14-24-shape-m32-tocoda.png`、`dist/device-m13m14-26-shape-coda-jump.png`、`dist/device-m13m14-47-rain-m34e.png`、`dist/device-m13m14-49-rain-after-jump.png`、`dist/device-m13m14-58-tears-end.png`。

## 回归与发布口径

- 小修回归固定先跑 360×900/deep 一组（四抽一）；触及边界再升级。
- `M13`、`M14` 都改变用户可见的谱面或播放顺序，完成后需要真机抽查；每项先出 dev 包，不直接改正式版号。
- 代码批次完成后跑 `npm run check` 与 GP 引擎单测；每个阶段性任务完成立即推送 `dev`。
- M14 的真实样本只用于解析 / 顺序验证；音频仍走 `A1–A6`，不在本批次内调音色。
- 第四批真机通过，进入 `0.2.4` / `versionCode 145` 发版；发版后本文件归档，音频专项另立任务档。

## 后续批次

| 批次 | 包含 | 状态 |
| --- | --- | --- |
| 音频专项 `A1–A6` | A1 推弦、A2 揉弦、A3 Let Ring、A4 Ghost、A5 震音、A6 泛音 | 待立项，见 [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md) |
