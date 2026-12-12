# CURRENT_TASK-0.3.0-dev-audio-s2

- **状态**：**进行中**（三项代码已落地、单测 226 全过、试听台 A/B 已就绪，待你耳朵验收；未出 dev 包）
- **基线**：`0.3.0` / `versionCode 151`（2026-12-12 已发布）
- **目标版本**：`0.3.1`（构建前锁定，不预占）
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.2.9-dev-audio.md](docs/archive/0.3.X/CURRENT_TASK-0.2.9-dev-audio.md)（S0 + S1，随 `0.3.0` 发布归档）
- **依据**：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)（§2 全阶段任务表、§3 逐项做法，唯一完整来源）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

## 本档范围：S2（`0.3.1`）

三项技巧发声：A6 泛音、A5 震音、A10 装饰音。S1 已把链路与四音色铺好（L0 + A7a + A0 + A9 随 `0.3.0` 发布），本档不动音色骨架，只做技巧发声与泛音音高口径。

本档只装 S2 三行；S3–S6 的行留在计划书 §2，不抄进来。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S2-A6 | 泛音 | P0 | 自然泛音按谐波发声（不再是同品普通音高）；人工 / pinch 用泛音音色；与同品普通音 A/B 明显不同 | 《白色公路》6 处自然泛音与同品普通音 A/B 明显不同；导入报告不再把「同品普通音高」当最终听感 | 未开始 |
| S2-A5 | 震音 | P0 | 交替有重新起音的拨动感，交替处 5–8 ms 过渡；能听出「震动」，不是机枪式硬切 | 能听出主音与辅助音快速交替与「震动」；不是普通长音；无爆音 | 未开始 |
| S2-A10 | 装饰音（倚音） | P0 | 新音色下倚音听得清、不糊在主音里；短促但不被 0.12 s 的 `cut` 掐死 | 连续装饰音能听出音高与走向；不被主音吞掉；不出现第二个明显拨弦声；装饰音事件不带 `cut`、时长 ≥ 0.18 s | 未开始 |

> 规则：一行一个可独立验收的任务；验收列写成可观察的现象或可跑的断言；完成即在状态列写「已完成」并附提交 hash 与关键证据。

## 本档口径（S2 用得到的 10 条）

1. **A6 先改口径再改音色**：自然泛音按谐波算（12 品 +12、7 品 +19、5 品 +24、19 品 +31，另补 4 / 9 / 16 品 +28 半音），表外的品退回同品普通音并在报告里单列。现状是 `gpif.js` 的 `harmonicOf()` 对自然泛音返回 `source: 'same-fret'`、`midi: null`，等于照同一个品的普通音高发声；改完要在导入报告注明新口径。
2. 泛音**单独一路音色**：钟形而非纯正弦（1–12 次泛音 + 0.05 s 金属音头）、起音 2.5 ms 内、衰减比普通音短 20%。不复用 `playbackRate` 把普通音拔高——S1 已确认超出 ±2 半音会变薄。
3. 人工泛音 / pinch 沿用泛音音色，音高按实际品位 + 八度，现有 `HARMONIC_INTERVALS` 回退保留。
4. **A5 现在是硬切**：`tone-lib.js` 把 trill 展开成 `mode: 'step'`、`glideSeconds: 0` 的 `setValueAtTime`，既没有起音包络也没有过渡，所以听着像机枪。**震音 = 同音快速重拨**（不是两音交替）：主体压低到 0.34，每个周期重新起一条 source，2.5 ms 起音 + 按周期指数衰减，抖动与力度按序号固定偏移。
5. A5 次数 = `floor(持续时长 / 周期)`，上限 16；周期来自 `period_ticks`，周期与速度的换算是既有口径，不改。
6. **A10 不许靠放大 `durationSeconds` 绕 `cut`**：`eventSeconds()` 里 `cut ? 0.12` 是语义上限，先算出 0.12 再取 `min`，设多大都被压回。正解是给装饰音独立一档 `grace`，`buildGraceEvent()` 改传 `grace: true` 并去掉事件上的 `cut` 标记（`cut` 优先级仍高于普通音）。时长只由速度决定（≤70 BPM 0.25 s、≥120 BPM 0.18 s、中间线性），不再跟着谱面符值抖动——同一首曲子里 16 分和 32 分的倚音该是同一种「拨一下」的手感。
7. 装饰音给 0.18–0.25 s、力度 0.55–0.7，不额外加噪声，保留音色的自然拨弦。
8. **每项配一个可跑的数字**：A6 泛音 MIDI ≠ 同品普通音 MIDI 且走泛音音色；A5 交替次数 = `floor(duration / period)` 且每次交替有包络起点；A10 装饰音事件不带 `cut`、时长 ≥ 0.18 s。耳朵终审、数字回归。
9. 三项都先在试听台出 A/B（泛音 vs 同品普通音、震音 vs 普通长音、倚音 vs 主音）再做真机；试听台继续接同一条总线链。
10. **S1 遗留不阻塞本档**：高把位 E5 变薄（`playbackRate` ±2 半音不够）在 A6 高音泛音上会更明显，先听、确认要不要补 +7 品锚点（18→36 buffer，约 12 MB）再动；音色「不甚理想」不单开任务，A6 顺带收。

## 已定口径（2026-12-12 你拍板）

1. **自然泛音音高**：标准位 + 4 / 9 / 16 品常见位一起推（不是只做 12 / 7 / 5，也不是任意位全推）。
2. **泛音音色**：隐形第 5 套，只在泛音音符上自动切换，音色面板仍是四音色。
3. **A5 拨动感**：只给短包络，不加噪声（避免与击勾弦的触弦噪声混淆）。
4. **A10 时长**：按 BPM 二选一——≤70 BPM 0.25 s、≥120 BPM 0.18 s、中间线性。
5. **高把位锚点（+7 品、18→36 buffer、约 12 MB）**：未答，按原口径「先听，A6 听完再定」，本档不动。

## 技术落点（只列本档会动的）

- `gp-lite/engine/proto/gpif.js`：`harmonicOf()` 自然泛音分支改谐波口径；`HARMONIC_INTERVALS` 人工泛音回退表按需扩；导入报告口径同步。`trillOf()`（`period_ticks` / `max_changes`）与 `graceNotesOf()`（`lead_ticks` / 力度）只读不改口径。
- `gp-lite/engine/proto/audio-scheduler.js`：`eventSeconds()` 加 `grace ? 0.25` 一档；`buildGraceEvent()` 改传 `grace: true`、去掉 `cut`；trill 的 `periodSeconds` / `changes` 计算保留。
- `gp-lite/engine/proto/tone-lib.js`：新增泛音音色渲染（隐形第 5 套或 `harmonic` 变体）；trill 展开从 `mode: 'step'` / `glideSeconds: 0` 改为「短包络 + 5–8 ms 过渡」。
- `gp-lite/engine/pages/player.template.html`：`makeNote()` 现在只把 `event.midi` 传下去、音色不变，要按 `event.harmonic` / `harmonicType` 选泛音音色；装饰音走新 `grace` 时长；trill 的包络参数下发。
- `lab/audio-lab.template.html` + `lab/build-audio-lab.mjs`：补三组 A/B 卡片；产物 `lab/audio-lab.html` 双击即开、不进 APK。
- 测试：新增 S2 断言（建议 `gp-lite/engine/tests/audio-s2.test.mjs`），并同步 `gpif-*` 里涉及泛音音高的旧断言。

## 边界

- **发布硬门槛同 S1（五条原样沿用）**：① 「打包正式版」只等于出包 + 把 APK 交给用户，不推 `main`、不打 tag、不建 Release、不 publish；② 必须用户本人把该包装到真机实测，助手 adb 安装 / 截图 / 日志都不算验收；③ 验收通过不等于发布授权，需当轮明确说出「发布」；④ 动手前复述「版本号 / 验证人 / 发布指令」三项；⑤ 发布后 asset 不可替换。
- **真机协作**：动真机前先告知「开始」并获同意，结束明确交还设备；需要接管单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\s2-tone\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。
- 本档不改 L0 总线参数、不改四音色骨架、不回改 click 电平——这三样 S1 已真机验收。

## 回归与发布口径

- 提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs` 必须通过（S1 收尾时 221 项全过，作为本档基线数）。
- 每完成一项立即推 `dev`，不攒批量。
- 小修回归固定先跑 360×900 /deep 一组（四抽一）；触及 320/360 断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级两组。
- 试听台单文件 `file://` 可开、无 `import`；Edge 无头截图**必须带独立 `--user-data-dir`**，否则被运行中的实例接管、exit 0 不落图。
- 音频听感以用户真机为准；试听台 A/B 与单测只作开发期判断。
- 只在你明确要求时出 dev 包；`0.3.1` 的版本号在出正式包前锁定。
- 本档完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.0-dev-audio-s2.md`，再按 S3（`0.3.2`：A1 推弦 + A2 揉弦）建新档。

## 执行记录（S2）

口径与做法回计划书 §2 / §3，这里只记「做了什么 / 听感反馈 / 实测数字 / 提交号」。

### 2026-12-12 第一轮：三项落地 + 试听台 A/B

**做了什么**

- `gpif.js`：新增 `NATURAL_HARMONIC_INTERVALS`（12→12、7→19、5→24、4 / 9 / 16→28、19→31），`harmonicOf()` 自然泛音按 `hfret`（无则 `fret`）查表得 `openMidi + 半音`、`source: 'harmonic'`；表外返回 `source: 'same-fret'` + `fallback: true`。报告侧 `natural_harmonic` 不再是降级项，新增 `natural_harmonic_fallback`（只记表外），并新增 `notes` 说明「自然泛音按谐波音高 N 处」，`message` 末尾同步。
- `tone-lib.js`：新增 `harmonicDecayTau()`（同音高普通 t60 再短 40%）、`HARMONIC_PARTIALS`（1 / 0.12 / 0.05）、`renderHarmonicBuffer()`（5 ms 线性起音、各次泛音递减更快衰减、峰值归一到 `TIER_PEAK`）、`createHarmonicNote()`（临时渲染 ≤4 s、release 取 `min(0.2, duration×0.25)`、对象形状与 `createSampledNote` 一致）。trill 从 `mode: 'step'` 改 `glide` + `TRILL_GLIDE_SECONDS = 0.006`，每次交替挂 10 ms 短包络（1 → 0.45 @3 ms → 1 @10 ms）。
- `audio-scheduler.js`：`eventSeconds()` 加 `grace` 档；新增 `GRACE_MIN_SECONDS = 0.18`、`GRACE_LONG_SECONDS = 0.25`、`graceCapSeconds(tempo)`；`buildGraceEvent()` 改传 `{ grace: true }`、`cut: false`、力度 clamp 到 0.55–0.7；泛音事件不再限制 `type === 'natural'`，任何有限 `harmonicInfo.midi` 都用。
- `player.template.html`：`makeNote()` 泛音走 `createHarmonicNote()`（隐形第 5 套）。
- `lab/audio-lab.template.html`：`playSpec` 加泛音分支；场景改 `a6p`（7 品：62 普通 vs 74 泛音，验音高口径）、`a6`（12 品：67 vs 67，只比音色）、`a5`（10 ms 短包络 + 6 ms 过渡）、`a10`（100 BPM → 0.208 s）。
- 测试：新增 `gp-lite/engine/tests/audio-s2.test.mjs`（5 项：泛音位映射与回退、泛音频谱与衰减、trill 包络与 glide 时间、grace 三档与不带 cut、极短 lead 不低于 0.18 s）；同步 `gpif-harmonic.test.mjs`、`gpif-notation.test.mjs` 里「自然泛音 midi null / 整项降级」的旧断言。

**一处口径修正（本轮自行发现）**：装饰音时长一开始写成 `min(BPM 档位, 符值秒数)`，实测 60 BPM 下仍被 32 分音符的符值拉到 0.18 s，等于「BPM 档位」只当了上限。改成时长**只由 BPM 档位决定**，符值只管装饰音落在主音前多远——这样慢速才是真的 0.25 s。

**实测数字**（`%TEMP%\guitarshell\s2-guitar\harm3.mjs`，48 kHz，B3 = 246.94 Hz，3 弦 7 品两套音色对比）

| 对比项 | 木吉他 mf | 泛音 mf | 泛音 pp / ff |
| --- | --- | --- | --- |
| 峰值 | 0.400 | 0.400 | 0.180 / 0.680 |
| 谱心（× 基频） | 3.15 | 1.99 | 1.99 |
| 2 次 / 3 次泛音 | 0.36 / 0.29 | 0.20 / 0.08 | 同 mf |
| −12 dB 时间 | 0.668 s | 0.544 s | 0.544 s |

即：泛音明显更「纯」（谱心 1.99× vs 3.15×）、衰减短约 19%，且亮度档与四音色的 `TIER_PEAK` 对齐，不会出现「泛音比普通音轻一半」。

**门禁**：`npm run check` 通过（v0.3.0，46 个 JS，SW 缓存一致）；`node --test gp-lite/engine/tests/*.test.mjs` → **226 项全过**（S1 基线 221 + 本轮 5）。

**待你听**：试听台「技巧（A1–A6、A10）」组里的 `A6 泛音（7 品：音高差）`、`A6 泛音（12 品：音色差）`、`A5 震音（同音重拨）`、`A10 装饰音` 四张卡。

### 2026-12-12 第二轮：按你的听感返工（泛音亮度、震音定义）

**你的反馈**：① 泛音太闷，甚至不如原版；② 震音完全不对味，并按「快速反复拨动同一个音符、连续颤动」的定义纠正；③ 装饰音可以。

**改法**

- 泛音（A6）：把「近正弦 + 2 / 3 次泛音」改成 **1–12 次泛音**（振幅 1 / 0.6 / 0.42 / 0.3 / 0.2 / 0.15 / 0.11 / 0.09 / 0.07 / 0.06 / 0.045 / 0.035，各带 0.7–7.7 cent 微分音），音头叠 **0.05 s 的 8–14 次高频「叮」**，起音 2.5 ms，衰减从「短 40%」改为 **短 20%**。原来 2 次泛音只有 0.08，等于一条正弦，所以闷。
- 震音（A5）：按你给的定义重做——**同音重拨**。主体（延音）压低到 0.34 垫底，每个周期（默认 0.125 s）重新起一条 buffer source 把同一个音再拨一次：2.5 ms 起音 + 按周期指数衰减，时值抖动 0–2.4 ms、力度 0.92–1.08 都按序号做固定偏移（可复算、又不像节拍器）。不再改音高、不再做 0.45 的振幅谷底。
- 试听台：`A5` 卡片改为「同音重拨」（A = 普通长音，B = 同音 62 每 0.125 s 重拨一次共 8 次）；`A6` 12 品文案改为「2–8 次泛音 + 0.05 s 金属音头、短 20%」。

**实测数字**（同音高 B3 = 246.94 Hz，42 ms 内 DFT + 0.08 / 0.25 s 两档窗）

| 对比项 | 木吉他 mf | 泛音（第一版） | 泛音（本版） |
| --- | --- | --- | --- |
| 2 次泛音 | 0.37 | 0.08 | **0.57** |
| 3 次 / 4 次 | 0.32 / 0.26 | 0.02 / 0.00 | 0.37 / 0.22 |
| 谱心（80 ms） | 3.44× | ≈1.6× | **3.00×** |
| 峰值 | 0.400 | 0.400 | 0.400 |

震音侧的节点数：1.6 s / 0.125 s 上限 8 次重拨 = 1 条主体 + 8 条重拨 source，各自带独立包络（2.5 ms 起音 + 指数衰减），音高全程等于主音。

**门禁**：`npm run check` 通过（v0.3.0，46 个 JS）；`node --test gp-lite/engine/tests/*.test.mjs` → **226 项全过**。

**留一个待你拍板**：GPIF 的 `<Trill>` 自带辅助音（辅助 MIDI），同音震音会把它吞掉。代码里留了 `alternate` 开关（两音交替重拨），默认关闭。你的谱子若真有 `<Trill>` 且希望辅助音照响，我把它打开；若认为震音就该只有主音，就保持关闭。