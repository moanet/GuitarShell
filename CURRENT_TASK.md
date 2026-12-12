# CURRENT_TASK-0.3.3-dev-audio-s5

- **状态**：**已收口（2026-12-12）**，随 `0.3.4` 发布；音频专项 `0.3.x` 到此完结
- **基线**：`0.3.3` / `versionCode 154`（2026-12-12 已发布，tag `v0.3.3`，Release `479305381`）
- **目标版本**：`0.3.4` / `versionCode 155`（2026-12-12 已发布）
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
| S5-A7b | 琶音延音 | P1 | 琶音里的音共享一条尾巴，听感是一个和弦在铺开，不是几个孤立单音 | A/B 能听出「叠住」；琶音结尾不被逐音掐断 | 已完成（`d1b58b9`） |
| S5-A3 | Let Ring 自然衰减 | P1 | 标记 let_ring 的音按更长的自然衰减收尾，不被后一个音或小节边界硬切 | A/B 能听出「放开了让它响」；无明显电平跳变 | 已完成（`d1b58b9`） |
| S5-A4 | Ghost 弱化听感 | P1 | Ghost 音弱且薄，不是单纯小音量 | A/B 能听出「虚按」质感；与正常音弱奏（velocity 0.45）可分辨 | 已完成（`d1b58b9`） |
| S5-A11 | 双轨双音色（核对） | P1 | 两轨各自音色同时出声、互不干扰；已有实现，本档只验证不重做 | 四条：两轨音色可辨 / 切轨不静音不串台 / 切音色保留播放位置 / 双库 ≤ 24 MB 且复音仍全局 12 音 | 已完成（核对通过，不改代码） |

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

### 第一轮：三项实现 + 试听台出卡（2026-12-12）

**量现状**（`%TEMP%\guitarshell\s5\measure-s5.mjs`，三份真实 `.gp`）：

| 项 | 实测 |
| --- | --- |
| 琶音 | 3 处（世外桃源 1 处 5 音、Never konws tomorrow 2 处 6 音），步长 60 ms；旧口径每音各截 0.5 s，收尾是一条 0.5–0.8 s 的阶梯 |
| Let Ring | 2 处（白色公路，70 BPM，一小节 3.429 s） |
| Ghost | 0 处（三份谱面里没有，只能靠试听台与断言守口径） |

**A7b 琶音延音**：`collectStrumEvents()` 里琶音不再逐音 `min(…, 0.5)`。改为取「各音自然时值（同弦下一音 / 小节末）里最晚的落点」当整串音的共同尾巴，并把尾巴按 ticks 存进 `arpeggioTailTicks`（另存 `arpeggioLastOffset`，保证最后一个音至少 0.25 s），`materializeEventForTempo` 按 ticks 重算，循环加速后仍是同一刻收。实测尾巴 2.4–2.667 s，五个/六个音的结束时刻完全一致；brush 扫弦保持 18 ms 步长、0.5 s 封顶不变。

**A3 Let Ring**：`createSampledNote` 的延音包络换掉「0.92 → 0.72 平台 + 末端 exp 到 0.0001」，改成满电平按剩余时值指数衰减到约 20%（`RING_FLOOR`），收尾段再落到约 5%（`RING_TAIL`）。改了两处：`sustain` 分支、以及吉他走循环段的分支（长音大多落在这里，原来是一条几乎平的斜线到 62% 再一刀切）。

**A4 Ghost**：`createSampledNote` 新增 `ghost` 入参 —— 衰减缩到 60%（`GHOST_DECAY_SCALE`）+ 串一级 1.5 kHz 低通（`GHOST_LOWPASS_HZ`，Q 0.7），电平仍是 0.45。播放页 `createNote` 把 `event.ghost` 传进 tone 层。

**试听台**（`lab/audio-lab.template.html` 新增「延音（S5：A7b / A3 / A4）」组，6 卡）：

- `a7b` 琶音：五个音 60 ms 错开的「0.5 s 阶梯」vs「共享 2.4 s 尾巴」。
- `a7b2` 尾巴会不会盖到下一个和弦：0.9 s 尾巴 vs 2.4 s 尾巴，1.2 s 处换和弦。
- `a3` Let Ring：0.6 s 普通音 vs 3.43 s 延音（真实谱面时值）。
- `a3b` 释音尾巴：1.2 s 普通音 vs 1.2 s 延音。
- `a4` Ghost：只压 0.45 电平 vs 0.45 + 低通 + 短衰减。
- `a4b` Ghost 与正常弱奏：同为 0.45，一个完整音色、一个虚按。

**回归**：`node --test gp-lite/engine/tests/*.test.mjs` 245 → **252 项全过**（新增 `audio-s5.test.mjs` 7 项：琶音同刻收、扫弦不回归、循环加速重算、Let Ring 时长与 sustain、延音包络 20%/5%、Ghost 低通与 60%、正常音不受影响）。`npm run build:gp-lite`、`npm run build:audio-lab`、`npm run check` 全过。

**待办**：等你在试听台听完这 6 张卡给结论；通过后才出 dev 包（硬规则）。
### 第二轮：A11 四条核对 + 收尾（2026-12-12）

**试听台结论**：6 卡「都不错，很好」，三项听感全部通过。

**④ 双库内存 + 复音（量测通过）**：`%TEMP%\guitarshell\s5\measure-voices.mjs` 用假 context 渲四套库取 `libraryStats()` —— acoustic 5.9 MB / 18 缓冲、electric 6.8 MB / 18、piano 10.5 MB / 36、epiano 9.2 MB / 36。单轨最大 10.5 MB（预算 12）；**双轨最坏组合钢琴 + 电钢 19.7 MB（预算 24）**。复音仍是全局单个 `activeVoices` 数组、`MAX_ACTIVE_VOICES = 12`，与轨道数无关。

**③ 切音色保留位置（代码确认）**：`setPairVoice()` 播放中先 `pausePlayback` 再换音色，位置由播放页统一保存，不回零。已知代价：新库不在切换瞬间预渲，点继续起播时同步渲（epiano 596 ms / electric 362 ms），真机可感知约半秒延迟，属预期。

**①② 真机核对**：dev 包 `GuitarShell-dev-20261212-1724-d1b58b9.apk` 装机后，两轨异色可辨、S/M/双轨互切不静音不串台，用户结论「通过，全都通过了」。

**一个未改的观察**：`libraryCache` 只增不减（无 LRU 逐出），四套全切过累积 32.4 MB；双轨本身只常驻选中的两套，不影响判定，本档按口径 8 不动缓存逻辑。

**发布**：`dist/GuitarShell-0.3.4.apk`，5,213,706 字节，SHA-256 `6ECFFEED894134958744486DA287F9578B29A94336C55AE0F044A925C73C0132`，已装真机。音频专项 `0.3.x`（S1–S5）到此完结。
