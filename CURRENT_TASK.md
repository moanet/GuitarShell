# CURRENT_TASK-0.3.3-dev-audio-s5

- **状态**：**S5 起档（2026-12-12）**，本档尚未开工，四项：A7b 琶音延音 / A3 Let Ring / A4 Ghost / A11 双轨双音色（核对）
- **基线**：`0.3.3` / `versionCode 154`（2026-12-12 已发布，tag `v0.3.3`，Release `479305381`）
- **目标版本**：`0.3.4`（构建前锁定，不预占）
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.2-dev-audio-s4.md](docs/archive/0.3.X/CURRENT_TASK-0.3.2-dev-audio-s4.md)（S4 三项随 `0.3.3` 发布归档）
- **依据**：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)（§2 全阶段任务表、§3 逐项做法，唯一完整来源）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

## 本档范围：S5（`0.3.4`）

四项：前三项围绕「一个音该响多久、该多弱」，第四项是双轨双音色的核对。

- **A7b 琶音延音**：和弦内琶音（`arpeggio`）现在每个音各起一条采样，听感是「分家的单音串」。目标是同属一个和弦的音共享一条尾巴。
- **A3 Let Ring**：`let_ring` 标记的音现在只改时值，没改衰减形状；目标是按「不掐音」的口径给更长的自然衰减，且不被下一个音硬切。
- **A4 Ghost 弱化**：`ghost` 现在只把 velocity 乘 0.45，音色没变；目标是弱化同时变薄（高频少一点），不能只是「小声音」。
- **A11 双轨双音色（核对，不重做）**：你在多个版本实测过，现状可接受，问题没有原先估计的严重；代码核对也确认按轨取库早已实现（播放页 `pairVoice[2]` + `ensureVoiceLibraryFor` 按需预渲染缓存，`currentVoice` 只作全局默认）。所以本档只跑四条核对（两轨音色可辨 / 切轨不静音不串台 / 切音色保留播放位置 / 双库内存 ≤ 24 MB、复音仍按全局 12 音）。**四条全过就记「按现状保留」，不动代码**；不过才按计划书里的候选改法动缓存与逐出。原 S6（`0.3.5`）取消，`0.3.4` 是本轮音频专项最后一个版本位。

S4 的连音落点机制（目标音另起采样体 + 老音让位）已通用化，本档若需要可复用，但**不要**顺手改 S4 的参数。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S5-A7b | 琶音延音 | P1 | 琶音里的音共享一条尾巴，听感是一个和弦在铺开，不是几个孤立单音 | A/B 能听出「叠住」；琶音结尾不被逐音掐断 | 未开始 |
| S5-A3 | Let Ring 自然衰减 | P1 | 标记 let_ring 的音按更长的自然衰减收尾，不被后一个音或小节边界硬切 | A/B 能听出「放开了让它响」；无明显电平跳变 | 未开始 |
| S5-A4 | Ghost 弱化听感 | P1 | Ghost 音弱且薄，不是单纯小音量 | A/B 能听出「虚按」质感；与正常音弱奏（velocity 0.45）可分辨 | 未开始 |
| S5-A11 | 双轨双音色（核对） | P1 | 两轨各自音色同时出声、互不干扰；已有实现，本档只验证不重做 | 四条：两轨音色可辨 / 切轨不静音不串台 / 切音色保留播放位置 / 双库 ≤ 24 MB 且复音仍全局 12 音 | 未开始 |

> 规则：一行一个可独立验收的任务；验收列写成可观察的现象或可跑的断言；完成即在状态列写「已完成」并附提交 hash 与关键证据。

## 本档口径（S5 用得到的）

1. **先量现状再改参**：三项都要先在 `%TEMP%\guitarshell\s5\` 下写临时量测脚本，用真实谱面打出当前时长 / 电平 / 衰减常数，再动参数。
2. **A12 的包络是基线，不是变量**：非延音音现在是「满电平保持 + 末端 60–250 ms 收尾」。Let Ring 要动的是「holding 时间」和「收尾长度」，不是把平直包络退回去。
3. **连音机制可复用不可乱改**：`spawnLegatoBody()` 已经在 S4 验证过，A7b 若用它共享尾巴，只许新增参数，不许改 S4 的 0.62 / 0.45 / 0.7。
4. **Ghost 是音色不是音量**：只压 velocity 会听起来「远处有个正常音」。弱化要落到高频（带通 / 低通）与起音上，且不能弱到听不见。
5. **每项配一个可跑的数字**：A7b 记尾巴共享时长与叠音数；A3 记 let_ring 的衰减常数与收尾长度；A4 记 velocity 比与高频衰减量（dB）。
6. **三项听感改动都先在试听台出 A/B**，通过后才出 dev 包。**这是硬规则**：只有试听台复现不了的现象才可直接出 dev 包。
7. **不通过就重做激励**：真机上仍像「假」，就换采样处理（带通 / 双层），不靠叠噪声糊过去。
8. **A11 不进试听台**：它测的是「哪条轨用哪套库」的编排与缓存，试听台只有单音场景、复现不了。走真机 / 播放页核对（两条轨分别设不同音色、S/M/双轨互切、切音色看是否保留位置），并把内存与复音数记下来。核对通过就**不要顺手改** `ensureVoiceLibrary` 的缓存逻辑。

## 技术落点（只列本档会动的）

- `gp-lite/engine/proto/tone-lib.js`：`createSampledNote()` 的包络分支（`sustain` / `flatEnvelope`）、`spawnLegatoBody()`（复用可能性）、velocity → `dynamicTier()` 的映射。
- `gp-lite/engine/proto/audio-scheduler.js`：`let_ring` / `ghost` 目前只进 `velocity`，需要给 tone 层传「衰减形状」而不是只传一个系数。
- `lab/audio-lab.template.html`：A7b / A3 / A4 各一组 A/B 卡，改完必须 `npm run build:audio-lab`。
- `gp-lite/engine/pages/player.template.html`：A11 的落点 —— `pairVoice[2]`、`ensureVoiceLibraryFor()`、`VOICE_PREF_KEY`（`currentVoice` 只作全局默认）、`MAX_ACTIVE_VOICES = 12`。**本档只读不改**，除非核对不过。
- `gp-lite/engine/proto/tone-lib.js`：`ensureVoiceLibrary` / `getVoiceLibrary` 的按 `voiceId` 缓存（双库常驻的内存口径从这里记）。
- 现有 `audio-s2` / `audio-s3` / `audio-s4` 断言不要动；新增 `audio-s5.test.mjs`。

## 回归与发布口径

- 单测基线：`node --test gp-lite/engine/tests/*.test.mjs` **245 项全过**（0.3.3 收口时的数字）。
- 改完顺序：单测 → `npm run build:gp-lite` → `npm run build:audio-lab` → `npm run check`。
- 阶段任务音色先过试听台（见口径 6），dev 包只用于试听台复现不了的现象；**「打包正式版」≠ 发布授权**，正式版发布前必须你本人真机验收。
- `dist/` 只放 APK 构建产物与 7z 备份，不写临时文件；`docs/GP_AUDIO_ISSUES.md` 不入库。
- 本档完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.3-dev-audio-s5.md`。**`0.3.4` 是本轮音频专项的最后一个版本位**：原 S6（`0.3.5`）已取消，A11 并入本档核对，不再另起一档。

## 执行记录（S5）

（尚未开工）