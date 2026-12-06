# GP 导入专项方案 v3

> 状态：已冻结（2026-12-06）；M16–M20 已完成，随 `0.2.5` 发布
> 基线：`0.2.4` / `versionCode 145`（已发布）
> 发布：`0.2.5` / `versionCode 146`
> 冻结说明：本文件后续不再维护；新需求另开 v4 或独立专项，音频 A1–A6 不进 v3。
> 上一版：[GP_IMPORT v2.md](GP_IMPORT%20v2.md)，已冻结（2026-12-04）
> 音频专项：[GP_AUDIO_ISSUES.md](GP_AUDIO_ISSUES.md)，独立版本，不进 v3
> 定位：接续 v2 的非音频缺口；只排任务与验收，不预占版本号，不改代码。
> 更新：2026-12-06。

## 1. 结论与范围

v2 已冻结。v2 的可用性 / 解析 / 导入报告与 M13–M15 已收口；v3 接三个非音频缺口：前两个从 v2 转出，第三个是用户新定的双轨能力：



1. **M16 装饰音本音显示**：`drawGraces()` 目前只画斜线小音符，没有显示装饰音本音的品数；真实样本 `白色公路.gp` 首轨 18 处 `Grace` 需要逐个可见。

2. **M17 和弦图自动化 golden 补强**：M6 已有 `DiagramCollection` 解析与 SVG 结构断言，但缺少针对自定义 Voicing 的独立 SVG golden；补一个稳定快照，或书面豁免后关闭。

3. **M18 双轨导入与二选一播放**：同一份 GP 保留两条 6 弦非打击乐轨；播放页只显示、只播放当前选中的 A 或 B，切换轨时保留播放位置。**M19 双轨同屏**在 M18 数据之上增加 A/B 上下两套谱表、共享播放线与每轨 M/S，已完成并归档。**M20 双轨控制面板**把 M/S 操作集中到独立面板，并补每轨音量与每轨音色。

音频 A1–A6 不在 v3：M8–M12 的听感 / 音高问题统一留在 [docs/GP\_AUDIO\_ISSUES.md](GP_AUDIO_ISSUES.md)，作为独立音频版本集中开发。

## 2. 非目标



* **音频听感 / 音高**：A1 推弦、A2 揉弦、A3 Let Ring、A4 Ghost、A5 震音、A6 泛音，全部不进 v3。

* **v2 已冻结内容**：M1–M15 不重开；已随 `0.2.4` 发布的行为不做返工。

* **v2 既有非目标继续有效**：3 轨以上、非吉他轨、GP 编辑 / 回写、标准五线谱、音频 / MIDI 导出、GP 文件生成，继续不做或悬置。

* **七弦 / 八弦**：不做；M18 双轨只接受两条 6 弦非打击乐轨。

* **GP3–GP5**：暂不排期；仍按现有口径拒绝，不用旧格式换取 v3 范围膨胀。

* **曲中变速**：暂不排期；仍按初始 BPM 播放，并在导入报告里标记 “曲中变速未播放”。

* **三轨以上 / 混音台**：M19 只做两条 6 弦轨上下同屏；M20 只补双轨面板的每轨音量 / 音色，不做声像、EQ、伴奏轨或三轨以上。

* **不做音色 / 音源整体优化**：留给独立音频版本。

## 3. 任务表



| ID  | 批次  | 任务                   | 优先级 | 状态                |
| --- | --- | -------------------- | --- | ----------------- |
| M16 | 第一批 | 装饰音本音显示（含同弦连续装饰音）    | P1  | 已完成               |
| M17 | 第一批 | 和弦图自动化 golden 补强     | P2  | 已完成               |
| M18 | 第二批 | 双轨导入与二选一播放           | P1  | 已完成               |
| M19 | 后续  | 双轨同屏（上下两套谱表）         | P3  | 已完成并归档            |
| M20 | 后续  | 双轨控制面板（M/S/ 音量 / 音色） | P3  | 用户验收通过，随 0.2.5 发布 |

执行顺序：`M16 → M17 → M18 → M19` 已完成并归档；M20 把双轨 M/S 操作集中到独立面板，并补每轨音量与每轨音色；不做三轨以上、声像、EQ 或混音台。

## 4. M16 装饰音本音显示

### 目标

装饰音不只是主音左侧一个斜线小音符，还要显示装饰音本音的品数；`BeforeBeat` / `OnBeat` 两种挂法都要成立，同一主音前连续多个装饰音按谱面顺序全部显示，不能互相覆盖。

### 实现



* `gpif.js` 的 `graceNotesOf()` 按弦返回装饰音数组，并为每个装饰音保留 `hopo_origin` / `hopo_destination`；连续多个 `GraceNotes` Beat 用 `pendingGraces` 收集后合并到下一个真实 Beat，`modifier.grace` 同时保留 `notes` 数组与首项字段，报告按实际装饰音数累加。

* `tab-render-svg.js` 的 `drawGraces()` 接收 `grace` 与 `metrics`，逐个绘制斜线小音符与本音品数；`grace-mark` 带 `data-grace-fret`、`data-grace-on-beat`、`data-grace-label-position`、`data-grace-index` 与 `data-grace-count`。

* 同一弦上前一音与主音距离小于 22 dp 时，单装饰音品数上移；多个装饰音整组左移，品数固定在斜线左侧，不再堆到音符上方。

* 多装饰音组不再沿用 “前一真实音→主音” 的连音弧；`drawGraceSlur()` 按 GP 的 `HopoOrigin` / `HopoDestination` 画 `3→5` 与 `5→主音` 两条短弧，分别标 `h` / `p`，字母抬高避免与斜线、品数相碰。

* `tab-layout.js` 的 `graceGapsOf()` 在目标音前按装饰音数量预留空隙：单装饰音 14 dp，多装饰音 `14 + 12 × n` dp；`tickToX()` 从行宽里先扣除这段空隙，`xToTick()` 用二分反查，保证音符、符干、播放线与点击定位仍共用同一套坐标。

* `audio-scheduler.js` 按 `grace.notes` 顺序生成多个短音事件，不再只取第一个装饰音。

* `gpif-trill-grace.test.mjs` 增加 `grace-fret` 文本、`BeforeBeat` / `OnBeat`、同弦连续两个装饰音、真实 `一了白了.gp` 与 360 宽横向留距断言。

### 验收



* 合成样本 1 小节 3 音符：`tr` 与装饰音本音数字同时可见，无 `NaN`。

* `一了白了.gp` 第 3 小节原谱 `3-h-5-p-3`：装饰音解析为 `[3,5]`，SVG 输出两个 `grace-mark` / `grace-fret`，连音线只覆盖 `3→5` 与 `5→主音`，并显示 `h` / `p`，不再从 `0` 画到主音。

* `白色公路.gp` 首轨 18 处 `Grace`：每个 `grace-mark` 都带本音品数，360 宽不压住主音、不越出谱面行；装饰音数字与前一个音至少留出 24 dp 中心距。

* 真机 `ca14b16` 抽查：本轮按用户要求跳过，改以单测、360 宽 SVG 预览和真实样本计数代替。

* `npm run check` 与 GP 引擎全量单测通过。

### 验收记录



* `node --test gp-lite/engine/tests/gpif-trill-grace.test.mjs`：10/10 通过，覆盖 `BeforeBeat`、`OnBeat`、同弦连续两个装饰音、真实样本与 360 宽横向留距。

* GP 引擎全量单测：131/131 通过；`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。

* `一了白了.gp` 第 3 小节：装饰音 `[3,5]`，两个装饰音都带 `HopoOrigin` / `HopoDestination`，SVG 输出两个 `grace-mark`、两条 `grace-slur`（`h` / `p`）与左侧品数，主音前不再出现 `0→3` 长弧。

* 360 宽预览 `dist/m16-grace-360x1700.png`、放大图 `dist/m16-grace-zoom.png` 与 6 倍细节图 `dist/m16-grace-detail.png`：第 3 小节显示 `3 h 5 p 3`，`h` / `p` 与斜线、品数无重叠；`白色公路.gp` 原 18 处装饰音仍正常。

* 真机验证：已构建并安装 dev `0.2.4-dev.20261206-1527`（versionCode 145，`adf5c10`），M16 真机复看仍待用户本人确认。

### 边界

只改谱面显示与同一主音前的装饰音解析；不改装饰音提前量、主音 tick 与报告降级口径；不做装饰音编辑器。

## 5. M17 和弦图自动化 golden 补强

### 目标

给 `DiagramCollection` 自定义 Voicing 增加独立 SVG golden，避免只靠结构断言或人工看图；覆盖高把位 `baseFret=5`、横按、`data-source="gp"` 与 `5fr` 标签。

### 现状



* `gpif-chord-diagram.test.mjs` 已断言和弦名、弦位、品位、`start_tick` / `end_tick`、SVG 结构与高把位横按。

* `proto/snapshots/tab-chord-beat.svg` 是和弦拍位 golden，但使用的是内置和弦库，不是 `DiagramCollection` 自定义 Voicing。

* 因此 M6 的 “SVG / 截图 golden” 仍缺一个针对 GP 原图的稳定快照。

### 代码落点



* `gp-lite/engine/tests/gpif-chord-diagram.test.mjs`：新增 `M17 golden` 用例，先断言 8 张图、C / Cm / D / Dm 四种和弦名、`baseFret=5` 的 D / Dm、`data-source="gp"`、`5fr` 与横按胶囊，再与快照逐字对比。

* `gp-lite/engine/proto/snapshots/tab-gp-chord-diagram.svg`：新增 1200 宽完整 SVG 快照；读取时按 CRLF → LF 归一化，写入快照保持 LF。

* 使用现有 `fixtures/gp7-chord-diagrams.gpif`，不新增真实样本依赖。

### 验收



* golden 覆盖 C / Cm / D / Dm 与 `baseFret=5` 的 D，包含 `data-source="gp"`、`data-base-fret="5"`、横按胶囊与 `5fr`。

* 快照按 CRLF 归一化后稳定；渲染器无意改动时测试失败。

* 专项与全量测试通过，360 宽无 `NaN`。

### 验收记录



* `node --test gp-lite/engine/tests/gpif-chord-diagram.test.mjs`：6/6 通过，其中 M17 golden 断言 8 张图、四种和弦名与高把位 D / Dm 的 `5fr` / 横按胶囊，完整 SVG 与 `tab-gp-chord-diagram.svg` 一致。

* GP 引擎全量单测：120/120 通过；`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。

* 快照文件为 LF；读取测试会归一化 CRLF，跨平台检出不会因换行差异误报。

* 边界：只补测试与快照，未改和弦图渲染行为。

### 豁免口径

如果评审认为现有结构断言已足够，必须在本节写明 “豁免 golden” 的理由与范围，并把 M17 标为 “已豁免关闭”；不得只口头跳过。

### 边界

只补测试与快照，不改和弦图渲染行为；不扩大到任意 Voicing 搜索或和弦编辑器。

## 6. M18 双轨导入与二选一播放

### 目标

同一份 GP 中导入并保留两条 6 弦非打击乐轨；播放页只显示、只播放当前选中的 A 或 B，导入后可切换 A/B。切换轨时保留当前播放位置；不把两套谱表上下叠在一起。

### 首版范围



* 只支持两条轨；第 3 条及以后不进入 `score.tracks`，导入报告列明 “未采用轨”。

* 两轨都必须 6 弦、非打击乐；7 / 8 弦跳过并记入报告，不因某条 7 弦轨拒绝整份文件；两条 6 弦都找不到时才按现有错误处理。

* 默认 A = 第一条可用 6 弦非打击乐轨，B = 下一条；导入时可指定默认轨，或只保留一条。

* 同一时刻只显示、只播放一条轨；不做 A+B 同时发声，不做 A/B 静音 / 独奏，不做上下同屏。

* 两轨共享拍号、初始 BPM、反复 / 结尾 / 导航、循环、预备拍与节拍器；切轨时保留当前小节 /tick。

* 两轨各自保留调弦、capo、和弦图、歌词；切轨时按目标轨重新布局和发声。capo 控件显示当前轨的值。

* 不做每轨独立音量、声像、伴奏轨、三轨以上；不做七弦 / 八弦；不做 GP3–GP5；不做曲中变速。

### 原现状（M18 已完成）



* `gpif.js` 的 `parseGpif()` 已经接受 `trackIndex`，但一次只构建一条轨；`makeScore()` 把 `tracks` 固定为 `guitar-1` 一条。

* `player.html`、`tab-layout.js`、`tab-render-svg.js`、`tab-timeline.js` 和 `audio-scheduler.js` 多处直接取 `score.tracks[0]`，默认单轨。

* 导入 UI 只调用 `inspectGpFile(file)`，没有轨列表；`gpMeta` 只存一个 `trackIndex`。

* 真实样本 `难忘的一天 尾奏solo 新修指法 练习.gp` 有两条 6 弦轨：A “音轨 1”、B “Steel Guitar”；B 轨有 261 处 `LetRing`，当前只读 A 轨，B 轨完全看不到。

### 落地



* `parseGpif()` 自动采用前两条 6 弦非打击乐轨，也接受 `trackIndexes` 指定顺序；`makeScore()` 接受 `tracks` 数组，轨 id 固定 `guitar-1` / `guitar-2`。

* `score.metadata` 写入 `track_count` / `track_ids` / `track_names` / `selected_track_id`；导入报告新增 `used_tracks` / `unused_tracks` 与逐轨原因。

* `tab-layout` / `tab-render-svg` / `tab-timeline` / `play-plan` / `audio-scheduler` 均显式接收 `trackIndex`；播放页用当前轨视图渲染，任一时刻只有一套六线谱。

* 播放页顶部 `track-select` 显示 `A · 轨名` / `B · 轨名`；单轨谱隐藏。切轨停止播放并保留 tick，选择写回 `gpMeta.selectedTrackId`，重新打开恢复上次选择。

* 新增 `gpif-multitrack.test.mjs` 9 条；GP 引擎全量 129/129、`npm run check` 通过；Edge 360×900 探针覆盖合成与真实双轨导入、A/B 切换、播放中切轨、deep 主题、单轨隐藏与恢复选择。

* 真实双轨样本 `I:\吉他\经典弹唱歌曲学习\难忘的一天 尾奏solo 新修指法 练习.gp` 解析为 A「音轨 1」/ B「Steel Guitar」；B 轨 33 小节、261 个音符全部带 `LetRing`、`capo 1`。B 轨 360 宽与 deep 预览正常；真机反馈的 “一小节两行” 已修，`segCount()` 只拆真正含 `strum` 的小节，B 轨恢复 33 个 system、一小节一行。`Capo 1 品` 胶囊已提前到首屏首位，切轨状态文案也带 `Capo 1 品`。dev `0.2.4-dev.20261206-1508` 已装到 `ca14b16`，真机抽查 B 轨首屏可见 `Capo 1 品`、一小节一行。

### 分阶段



1. **D1 解析 / 模型 / 报告**

* 把 `parseGpif()` 的单轨构建主体抽成 `parseTrack(trackIndex)`，支持一次返回 1–2 条轨。

* `makeScore({ tracks })` 接受多条轨，保留 `guitar-1` / `guitar-2` 稳定 id；单轨调用保持兼容。

* `score.metadata` 增加 `track_count`；`gpMeta` 增加 `trackIds`、`trackNames`、`trackCount`、`selectedTrackId`。

* 导入报告增加 “已采用轨 / 未采用轨 / 未采用原因”，不再只给一个 “非采用轨” 计数。

* 导入 UI 增加轨列表：显示轨名、弦数、是否打击乐；默认选第一条 6 弦非打击乐轨，允许指定默认 A / B 或只保留一条。

1. **D2 当前轨布局 / 渲染**

* `tab-layout.js`、`tab-render-svg.js`、`tab-timeline.js` 改成显式接收 “当前轨”，不再无条件读 `tracks[0]`。

* 页面仍是一套六线谱；切轨时换轨名、调弦标签、和弦图、歌词与全部音符，不叠第二套谱表。

* 切轨保持当前小节 /tick，不清空循环；如果目标轨在该 tick 没有音符，谱面照常显示，播放从该位置继续。

* 单轨文件仍走原布局，不出现轨选择器以外的变化。

1. **D3 播放 / 切换**

* `audio-scheduler.js` 按 “当前轨” 生成事件；切轨时重建事件，不把两轨事件混在一起。

* 播放中切轨默认停止播放，保留当前 tick / 小节；用户按播放后从该位置继续。首版不做无缝热切换。

* 轨选择器放在播放页顶部或设置抽屉内，A/B 显示轨名；切换后记住当前选择。

* 播放线、当前拍高亮、循环高亮只作用于当前轨；切轨后重新映射到同 tick。

1. **D4 存储 / 迁移 / 回归**

* 旧单轨 `gpMeta` 继续可读；缺 `trackIds` 时按单轨处理。

* 新导入双轨记录写入两条轨的 id /name 与当前选择；重新打开时恢复上次选择。

* 浏览器 360×900 /deep 四抽一、GP 引擎全量单测、`npm run check`。

* 真机至少看一份双轨样本：A/B 都能打开、切轨保留位置、B 轨 `LetRing` 可见、无空谱表。

### 代码落点



* `gp-lite/engine/proto/gpif.js`：抽 `parseTrack()`；`parseGpif()` 支持 `trackIndexes`；报告加已采用 / 未采用轨。

* `gp-lite/engine/proto/model.js`：`makeScore()` 接受 `tracks` 数组，单轨回退。

* `gp-lite/engine/proto/tab-layout.js`、`tab-render-svg.js`、`tab-timeline.js`：接收当前轨，去掉 `tracks[0]` 硬编码。

* `gp-lite/engine/proto/audio-scheduler.js`：按当前轨构建事件；切轨重建。

* `gp-lite/player.html`：轨选择器、切轨保留 tick、单谱表刷新。

* `js/services/score/gp-import.js`、`js/components/sheet-reader.js`：轨列表选择、`gpMeta` 写入。

* 相关测试：新增双轨 fixture；现有单轨快照不改。

### 验收



* 合成双轨样本：A/B 内容不同、同 4/4；A/B 都能单独显示和播放，任一时刻只有一套谱表、只有一条轨发声，360 宽无 `NaN`。

* `难忘的一天 尾奏solo 新修指法 练习.gp`：导入报告显示 2 条已采用轨；选 A 时 B 的 261 处 `LetRing` 不出现；选 B 时这些 `LetRing` 在谱面可见；切轨保留当前小节 /tick。

* 三轨样本：只采用前两条 6 弦非打击乐轨，第三条在报告里列为 “未采用”，不崩溃。

* 单轨 `白色公路.gp`：行为与 0.2.4 一致，不出现轨选择器以外的布局变化。

* 7 弦样本：若后面还有 6 弦轨，跳过 7 弦并正常导入 6 弦；若整份只有 7 弦，仍拒绝。任何情况下不渲染 7 弦。

* 两轨 capo / 调弦不同：切轨后按目标轨重新布局和发声，不沿用上一轨的 capo / 调弦。

* `npm run check`、GP 引擎全量单测通过；360×900 /deep 四抽一；真机至少 1 份双轨样本。

### 边界 / 风险



* 布局、播放、时间线都假设单轨，M18 仍要触碰主链路；必须先用现有单轨 golden 锁住回归，不能把单轨改坏。

* 播放中切轨首版会停止播放；如果要求无缝热切换，另开任务，不塞进 M18。

* 双轨只解决 “同一份 GP 保留两条轨并可二选一”，不解决同屏对谱、双轨混音、A/B 静音 / 独奏。

* 不做三轨、七弦、GP3–GP5、曲中变速、每轨音量；这些继续留在 v3 外或后续版本。

* 音频 A1–A6 不在 M18；M18 只做轨选择与切轨，不改音色。

### 后续候选

**M19 双轨同屏（已完成并归档）**：A/B 上下两套谱表、共享播放线与独立静音 / 独奏。首版只支持两条 6 弦轨，不做三轨以上、混音台、独立缩放或轨排序；同屏用每轨自己的 `capo`，`viewMode` 与双轨 M/S 写入 `gpMeta`。详细目标、代码落点与验收见归档 `docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-dual-track.md`。

**M20 双轨控制面板（已随 `0.2.5` 发布）**：M/S 操作集中到独立 `A/B 轨` 入口 + 底部抽屉；谱面轨头只在有状态时显示不可点状态字；两轨 M/S 用 44px 按钮，每轨音量相对总音量实时生效，每轨音色独立覆盖全局；`pairVolume` / `pairVoice` 与 M/S 一起写入 `gpMeta`。不做声像、EQ、三轨以上或每轨独立速度 / 循环。详细口径见归档 `docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-pair-controls.md`。

## 7. 验收矩阵与发布门禁



* 回归：小修固定先跑 `360×900 / deep` 一组（四抽一）；触及布局边界再升级。

* 真机：M16 原计划真机看本音数字，本轮按用户明确要求跳过；M17 只跑测试与 360 宽预览，不单独占真机；M18 至少看 1 份双轨样本，确认 A/B 切换、单谱表刷新与播放位置保留。

* 工程门禁：`npm run check` 通过；每个阶段性任务完成立即推送 `dev`，不攒批量。

* 发布：版本号未锁定；未经用户本人真机验收与当轮明确发布指令，保持 dev，不改正式号、不推 `main`、不打 tag、不建 Release。

* 文档：M16 / M17 / M18 完成后回写本文件状态与 `CURRENT_TASK.md`；阶段结束立即归档任务书并新建下一份。

## 8. 变更记录



| 日期         | 变更                                                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-04 | 建立 v3；承接 v2 冻结转出的 M16 装饰音本音显示、M17 和弦图 golden 补强；A1–A6 音频留在独立音频版本，不进 v3。                                                                                   |
| 2026-12-05 | 新增 M18 双轨任务书；范围收窄为两条 6 弦轨二选一播放，不做上下同屏；双轨同屏登记为 M19 后续候选，暂不排期。                                                                                              |
| 2026-12-06 | M16 修正同弦连续装饰音：`一了白了.gp` 第 3 小节 `3-h-5-p-3` 保留 `3`、`5` 两个装饰音；M18 修正 B 轨单个 `strum` 导致整首谱拆行、`Capo 1 品` 首屏不可见。                                                |
| 2026-12-06 | M19 双轨同屏转入当前批次，任务书建立；首版只做两条 6 弦轨上下两套谱表、共享播放线与独立静音 / 独奏。                                                                                                   |
| 2026-12-06 | M19 代码完成：`layoutTabPair()` 共用列宽与交错堆叠、A/B 各自轨头与和弦图、单条播放线、双轨 `capo` 音频事件、M/S 过滤、`gpMeta` 记忆；GP 引擎 135/135、`npm run check` 与 Edge 360×900 浅色 /deep 通过，待真机复验。 |
| 2026-12-06 | M19 真机验收通过并归档；建立 M20 双轨控制面板任务书：谱面移除 M/S 胶囊，独立 `A/B 轨` 面板集中两轨 M/S、每轨音量与每轨音色，`pairVolume` / `pairVoice` 写入 `gpMeta`。                                        |
| 2026-12-06 | M20 代码与浏览器回归完成：`A/B 轨` 入口、双轨面板、每轨音量总线、每轨音色路由、`gpMeta` 恢复与旧记录兼容；GP 引擎 136/136、`npm run check`、Edge 360×900 浅色 /deep 与真实双轨样本通过，待真机验收。                       |