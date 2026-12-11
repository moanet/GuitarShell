# CURRENT_TASK-0.3.0-dev-audio-s2

- **状态**：**待方案讨论**（S2 未开工，代码未动）；下方「待你拍板」五条定完再落地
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

1. **A6 先改口径再改音色**：自然泛音按谐波算（12 品 +12、7 品 +19、5 品 +24 半音，按 `ConcertPitch` 与调弦）。现状是 `gpif.js` 的 `harmonicOf()` 对自然泛音返回 `source: 'same-fret'`、`midi: null`，等于照同一个品的普通音高发声；改完要在导入报告注明新口径。
2. 泛音**单独一路音色**：近正弦 / 钟形、低频衰减更快、起音 5 ms 内、衰减比普通音短 40%。不复用 `playbackRate` 把普通音拔高——S1 已确认超出 ±2 半音会变薄。
3. 人工泛音 / pinch 沿用泛音音色，音高按实际品位 + 八度，现有 `HARMONIC_INTERVALS` 回退保留。
4. **A5 现在是硬切**：`tone-lib.js` 把 trill 展开成 `mode: 'step'`、`glideSeconds: 0` 的 `setValueAtTime`，既没有起音包络也没有过渡，所以听着像机枪。改为每次交替一个 8–12 ms 短包络 + 5–8 ms 音高过渡。
5. A5 次数 = `floor(持续时长 / 周期)`，上限 16；周期来自 `period_ticks`，周期与速度的换算是既有口径，不改。
6. **A10 不许靠放大 `durationSeconds` 绕 `cut`**：`eventSeconds()` 里 `cut ? 0.12` 是语义上限，先算出 0.12 再取 `min`，设多大都被压回。正解是给装饰音独立一档 `grace ? 0.25`，`buildGraceEvent()` 改传 `grace: true` 并去掉事件上的 `cut` 标记（`cut` 优先级仍高于普通音）。
7. 装饰音给 0.18–0.25 s、力度 0.55–0.7，不额外加噪声，保留音色的自然拨弦。
8. **每项配一个可跑的数字**：A6 泛音 MIDI ≠ 同品普通音 MIDI 且走泛音音色；A5 交替次数 = `floor(duration / period)` 且每次交替有包络起点；A10 装饰音事件不带 `cut`、时长 ≥ 0.18 s。耳朵终审、数字回归。
9. 三项都先在试听台出 A/B（泛音 vs 同品普通音、震音 vs 普通长音、倚音 vs 主音）再做真机；试听台继续接同一条总线链。
10. **S1 遗留不阻塞本档**：高把位 E5 变薄（`playbackRate` ±2 半音不够）在 A6 高音泛音上会更明显，先听、确认要不要补 +7 品锚点（18→36 buffer，约 12 MB）再动；音色「不甚理想」不单开任务，A6 顺带收。

## 待你拍板（开工前）

1. **自然泛音口径**：只按 12 / 7 / 5 品三处标准谐波，还是也按 4 / 9 / 16 品等其他泛音位推（`round(12·log2(n))`）？前者稳、后者覆盖全。
2. **泛音音色放哪**：做成第 5 个可选音色，还是「只在泛音音符上自动切换的隐形音色」（UI 仍 4 个音色）？我倾向后者，不动已验收的音色面板。
3. **A5 的拨动感**：短包络 + 一点噪声，还是只给包络？加噪声更像拨弦，但也容易和击勾弦的触弦噪声混淆。
4. **A10 时长取档**：0.18 s 还是 0.25 s？慢速（≤70 BPM）0.25 s 更像倚音，快速（≥120 BPM）0.18 s 更不糊——也可以按 BPM 二选一。
5. **高把位锚点**：本档顺带补 +7 品（内存 12 → 24 MB 量级），还是等 A6 听完再定？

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

（空。开工后按「做了什么 / 当时的听感反馈 / 实测数字 / 提交号」逐轮记；计划口径与做法回计划书 §2 / §3。）