# GP 导入专项方案 v3

> 状态：任务池建立，待启动（2026-12-04）
> 基线：`0.2.4` / `versionCode 145`（已发布）
> 上一版：[GP_IMPORT v2.md](GP_IMPORT%20v2.md)，已冻结（2026-12-04）
> 音频专项：[GP_AUDIO_ISSUES.md](GP_AUDIO_ISSUES.md)，独立版本，不进 v3
> 定位：接续 v2 的非音频缺口；只排任务与验收，不预占版本号，不改代码。
> 更新：2026-12-04。

## 1. 结论与范围

v2 已冻结。v2 的可用性 / 解析 / 导入报告与 M13–M15 已收口；v3 只接两个从 v2 转出的非音频缺口：

1. **M16 装饰音本音显示**：`drawGrace()` 目前只画斜线小音符，没有显示装饰音本音的品数；真实样本 `白色公路.gp` 首轨 18 处 `Grace` 需要逐个可见。
2. **M17 和弦图自动化 golden 补强**：M6 已有 `DiagramCollection` 解析与 SVG 结构断言，但缺少针对自定义 Voicing 的独立 SVG golden；补一个稳定快照，或书面豁免后关闭。

音频 A1–A6 不在 v3：M8–M12 的听感 / 音高问题统一留在 [docs/GP_AUDIO_ISSUES.md](GP_AUDIO_ISSUES.md)，作为独立音频版本集中开发。

## 2. 非目标

- **音频听感 / 音高**：A1 推弦、A2 揉弦、A3 Let Ring、A4 Ghost、A5 震音、A6 泛音，全部不进 v3。
- **v2 已冻结内容**：M1–M15 不重开；已随 `0.2.4` 发布的行为不做返工。
- **v2 既有非目标继续有效**：GP3–GP5、多轨、7/8 弦、非吉他轨、GP 编辑 / 回写、标准五线谱、音频 / MIDI 导出、GP 文件生成，继续不做或悬置。
- **不做音色 / 音源整体优化**：留给独立音频版本。

## 3. 任务表

| ID | 批次 | 任务 | 优先级 | 状态 |
| --- | --- | --- | --- | --- |
| M16 | 第一批 | 装饰音本音显示 | P1 | 待启动 |
| M17 | 第一批 | 和弦图自动化 golden 补强 | P2 | 待启动 |

执行顺序：`M16 → M17`。两项都只动谱面显示或测试，不改音频、播放 tick 与导入报告口径。

## 4. M16 装饰音本音显示

### 目标

装饰音不只是主音左侧一个斜线小音符，还要显示装饰音本音的品数；`BeforeBeat` / `OnBeat` 两种挂法都要成立，多个装饰音不能互相覆盖。

### 现状

- `gpif.js` 的 `graceNotesOf()` 已把 `fret`、`string`、`lead_ticks`、`duration_ticks` 写入 `modifier.grace`。
- `tab-render-svg.js` 的 `drawGrace(out, note, color)` 只画斜线小音符，没有消费 `grace.fret`；真实样本因此只能看到主音，看不到装饰音本音。
- `gpif-trill-grace.test.mjs` 目前只断言 `grace-mark` 存在，没有断言本音数字。

### 代码落点

- `gp-lite/engine/proto/tab-render-svg.js`：`drawGrace()` 接收 `grace` 元数据，绘制本音品数。
- `gp-lite/engine/tests/gpif-trill-grace.test.mjs`：增加本音文本断言。
- 如需调整布局，只动 `tab-layout.js` 的装饰音占位，不改主音 tick。

### 验收

- 合成样本 1 小节 3 音符：`tr` 与装饰音本音数字同时可见，无 `NaN`。
- `白色公路.gp` 首轨 18 处 `Grace`：每个 `grace-mark` 都带本音品数，360 宽不压住主音、不越出谱面行。
- 真机 `ca14b16` 抽查至少 2 个装饰音，确认本音数字可读；开始前明确告知，结束后交还设备。
- `npm run check` 与 GP 引擎全量单测通过。

### 边界

只改谱面显示，不改装饰音的提前量、发声、报告计数与音频调度；不做装饰音编辑器。

## 5. M17 和弦图自动化 golden 补强

### 目标

给 `DiagramCollection` 自定义 Voicing 增加独立 SVG golden，避免只靠结构断言或人工看图；覆盖高把位 `baseFret=5`、横按、`data-source="gp"` 与 `5fr` 标签。

### 现状

- `gpif-chord-diagram.test.mjs` 已断言和弦名、弦位、品位、`start_tick` / `end_tick`、SVG 结构与高把位横按。
- `proto/snapshots/tab-chord-beat.svg` 是和弦拍位 golden，但使用的是内置和弦库，不是 `DiagramCollection` 自定义 Voicing。
- 因此 M6 的“SVG / 截图 golden”仍缺一个针对 GP 原图的稳定快照。

### 代码落点

- `gp-lite/engine/tests/gpif-chord-diagram.test.mjs`：新增 golden 对比用例。
- `gp-lite/engine/proto/snapshots/`：新增 `tab-gp-chord-diagram.svg` 或同类命名快照。
- 使用现有 `fixtures/gp7-chord-diagrams.gpif`，不新增真实样本依赖。

### 验收

- golden 覆盖 C / Cm / D / Dm 与 `baseFret=5` 的 D，包含 `data-source="gp"`、`data-base-fret="5"`、横按胶囊与 `5fr`。
- 快照按 CRLF 归一化后稳定；渲染器无意改动时测试失败。
- 专项与全量测试通过，360 宽无 `NaN`。

### 豁免口径

如果评审认为现有结构断言已足够，必须在本节写明“豁免 golden”的理由与范围，并把 M17 标为“已豁免关闭”；不得只口头跳过。

### 边界

只补测试与快照，不改和弦图渲染行为；不扩大到任意 Voicing 搜索或和弦编辑器。

## 6. 验收矩阵与发布门禁

- 回归：小修固定先跑 `360×900 / deep` 一组（四抽一）；触及布局边界再升级。
- 真机：M16 必须真机看本音数字；M17 只跑测试与 360 宽预览，不单独占真机。
- 工程门禁：`npm run check` 通过；每个阶段性任务完成立即推送 `dev`，不攒批量。
- 发布：版本号未锁定；未经用户本人真机验收与当轮明确发布指令，保持 dev，不改正式号、不推 `main`、不打 tag、不建 Release。
- 文档：M16 / M17 完成后回写本文件状态与 `CURRENT_TASK.md`；阶段结束立即归档任务书并新建下一份。

## 7. 变更记录

| 日期 | 变更 |
| --- | --- |
| 2026-12-04 | 建立 v3；承接 v2 冻结转出的 M16 装饰音本音显示、M17 和弦图 golden 补强；A1–A6 音频留在独立音频版本，不进 v3。 |
