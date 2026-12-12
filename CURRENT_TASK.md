# CURRENT_TASK-0.3.1-dev-audio-s3

- **状态**：**S3-A10b 已验收（`2bda30e`）；S3-A1 已修（`cc27d96`），等真机验收**。三项：装饰音被吞（结转，第一项）、A1 推弦、A2 揉弦
- **基线**：`0.3.1` / `versionCode 152`（2026-12-12 已发布）
- **目标版本**：`0.3.2`（构建前锁定，不预占）
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.0-dev-audio-s2.md](docs/archive/0.3.X/CURRENT_TASK-0.3.0-dev-audio-s2.md)（S2 三项随 `0.3.1` 发布归档）
- **依据**：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)（§2 全阶段任务表、§3 逐项做法，唯一完整来源）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

## 本档范围：S3（`0.3.2`）

三项技巧：装饰音被吞（S2 结转的已知问题，本档第一项）、A1 推弦、A2 揉弦。S2 已把技巧发声链路与泛音音色铺好，本档不动音色骨架与 L0 总线，只做这三点。

本档只装 S3 三行；S4–S6 的行留在计划书 §2，不抄进来。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S3-A10b | 装饰音被吞（结转） | P0 | 紧贴主音的短倚音能听出音高与走向，不被主音起音盖住 | 《世外桃源.gp》第 24 小节的两个装饰音能分辨出各自的音高；装饰音与主音之间听得出先后；不出现第二个明显的拨弦声 | 已完成（`2bda30e`，2026-12-12 用户验收） |
| S3-A1 | 推弦 | P0 | 预推弦 / 推高 / 释放三种口径能听出区别 | 推高有明确的向上走向和落点；预推弦起音就高、没有向上滑音；释放回落且音量跟着降；无硬切 click | 待验收（`cc27d96`，dev 包已装） |
| S3-A2 | 揉弦 | P0 | 长音 A/B 能明显听出揉弦；无电音抖动；与推弦冲突时推弦优先 | 5–6 Hz、深度可辨；频谱无台阶式跳变；同一音上揉弦覆盖推弦时不出现音高打架 | 未开始 |

> 规则：一行一个可独立验收的任务；验收列写成可观察的现象或可跑的断言；完成即在状态列写「已完成」并附提交 hash 与关键证据。

## 本档口径（S3 用得到的）

1. **装饰音被吞（S3-A10b）先定位再改参**：S2 已把装饰音时长从 `cut` 的 0.12 s 提到 0.18–0.25 s、力度 0.55–0.7，你仍听不清《世外桃源》第 24 小节的两个装饰音。当前实现里装饰音从 `note.tick - lead_ticks` 起播（`lead_ticks` 在 `gpif.js` 里被夹在 15–30 / 15–60 ticks），而时长固定 0.18–0.25 s —— **尾巴整段压在主音上**。三个待验假设，按顺序验：
   - ① 落点太近：120 BPM 下 30 ticks 只有约 62 ms，双倚音各占一半，装饰音还没「说出来」主音就进来了；
   - ② 时长口径错位：真实倚音是「抢在主音前的短促一下」（50–100 ms），不是 0.18 s 的长音，长尾巴反而糊在主音里；
   - ③ 电平被归一压掉：0.55–0.7 的力度与主音同批起音时按音数归一，装饰音实际比谱面低。
2. **装饰音不回到 `cut`**：0.12 s 的语义上限在 S2 已被证明会把音高掐没，S3 只调「与主音的时间关系」，不改回截断。
3. **A1 三种口径分开**：预推弦（先推到位再拨，拨弦瞬间即目标音高）、推高（拨后推到目标）、释放（推到位拨后落回原音），目标音高按谱面 bend 终点 + 幅度算，不用 `playbackRate` 硬切（S1 已确认超 ±2 半音会变薄）。
4. **A2 揉弦**：5–6 Hz、延迟 150 ms 起振、120 ms 渐入；幅度按谱面 vibrato 深度，不做「一上一下」的机械正弦，每周期带轻微音分漂移。与推弦叠加时推弦优先，揉弦在推弦终点之后才起振。
5. **每项配一个可跑的数字**：A10b 记装饰音起播点与主音起播点的实际间隔、两者重叠时长、装饰音的峰值电平；A1 记目标音高误差（cent）；A2 记频率与深度。耳朵终审、数字回归。
6. 三项都先在试听台出 A/B 再上真机；试听台继续接同一条总线链。

## 技术落点（只列本档会动的）

- `gp-lite/engine/proto/audio-scheduler.js`：`buildGraceEvents()` / `buildGraceEvent()` 的 `lead_ticks`、`step` 与 `eventSeconds(..., { grace: true })` 三者的时间关系；`buildNoteEvents()` 里 bend / vibrato 事件展开（现在 `bends`、`vibrato` 只是透传）。
- `gp-lite/engine/proto/gpif.js`：`graceNotesOf()` 的 `leadTicks` 夹取范围（现为 15–30 / 15–60 ticks）；`bendOf()` / `vibratoOf()` 的目标音高与深度字段核对。
- `gp-lite/engine/proto/tone-lib.js`：装饰音是否需要独立音头与电平补偿；bend 的连续音高滑移与 vibrato 的周期调制渲染。
- `gp-lite/engine/pages/player.template.html`：`makeNote()` 把 `event.grace` / `event.bends` / `event.vibrato` 下发给音色层。
- `lab/audio-lab.template.html` + `lab/build-audio-lab.mjs`：补 A10b / A1 / A2 的 A/B 卡片。
- 测试：新增 `gp-lite/engine/tests/audio-s3.test.mjs`；A10b 先写一条「装饰音起播点到主音起播点的间隔 = 声明的 lead，且装饰音不晚于主音」的断言。

## 边界

- **发布硬门槛同 S1 / S2（五条原样沿用）**：① 「打包正式版」只等于出包 + 把 APK 交给用户，不推 `main`、不打 tag、不建 Release、不 publish；② 必须用户本人把该包装到真机实测，助手 adb 安装 / 截图 / 日志都不算验收；③ 验收通过不等于发布授权，需当轮明确说出「发布」；④ 动手前复述「版本号 / 验证人 / 发布指令」三项；⑤ 发布后 asset 不可替换。
- **真机协作**：动真机前先告知「开始」并获同意，结束明确交还设备；需要接管单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\s3-tone\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。
- 本档不改 L0 总线参数、不改四音色骨架、不回改 click 电平、不动 S2 已定稿的泛音与震音音色。

## 回归与发布口径

- 提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs` 必须通过（S2 收尾时 227 项全过，作为本档基线数）。
- 每完成一项立即推 `dev`，不攒批量。
- 小修回归固定先跑 360×900 /deep 一组（四抽一）；触及 320/360 断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级两组。
- 试听台单文件 `file://` 可开、无 `import`；Edge 无头截图**必须带独立 `--user-data-dir`**，否则被运行中的实例接管、exit 0 不落图。
- 音频听感以用户真机为准；试听台 A/B 与单测只作开发期判断。
- 只在你明确要求时出 dev 包；`0.3.2` 的版本号在出正式包前锁定。
- 本档完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.1-dev-audio-s3.md`，再按 S4（`0.3.3`：A8 击弦 / 勾弦 / 滑弦）建新档。

## 执行记录（S3）

### 2026-12-12 S3-A1 推弦（`cc27d96`）

- 口径落地：`buildNoteEvents` 给每个推弦点打 `kind`（`prebend` / `bend` / `release`）与 `touch`；`materializeEventForTempo` 按当前 tempo 重算 glide，循环加速不沿用旧秒数。
- 推高：60–120 ms（`clamp(时长 × 0.18, 0.06, 0.12)`），`playbackRate` 走指数斜坡；起点补一记 9 ms、带通 1.1 kHz、峰值 0.13 的拨片噪声，压掉「滑上去像合成器」。
- 预推弦：`at=0` 且已有音高的点判为预推弦，起音直接把 `playbackRate` 定在目标音高，没有滑音，也不补噪声。
- 释放：80–150 ms（`clamp(时长 × 0.12, 0.08, 0.15)`），下滑同时经一级独立 `bendGain` 把音量压到 72%，避免和音符包络打架。
- 顺手修掉两处遗留：起点那个 `semitones 0` 的点不再排一条原地动作（原来会多一条 glide）；`materializeEventForTempo` 原来会把推弦 glide 归零（只剩硬切），现在按 kind 重算。
- 测试：`audio-s3.test.mjs` 追加 3 项（推高指数滑音 + 拨片噪声、预推弦无滑音、释放回落 + 音量下行），并同步更新 `audio-tone-lib.test.mjs`（假 context 补指数斜坡）与 `gpif-bend.test.mjs`（起点点不再产出）。全量 **233 项全过**。
- 试听台：A1 两张卡改成新口径（推高 90 ms 指数滑音；预推弦 + 120 ms 释放）。
- dev 包：`dist/dev/GuitarShell-dev-20261212-1410-cc27d96.apk`，已装真机，等用户听感验收。



### 2026-12-12 S3-A10b 修复（`2bda30e`）

- 改法：`buildNoteEvents` 里把装饰音从主循环尾部提到 tie / legato 合并**之前**，对所有带 `grace` 修饰的音先无条件发一次拨弦；末尾按 tick 稳定排序。宿主音照样被并进 hammer（主音不二次拨弦），只是不再连带吞掉装饰音。
- 实测（《世外桃源.gp》）：第 24 小节两处装饰音补回 `t=45180`（弦 5 品 0）与 `t=45540`（弦 4 品 0）；全谱 track0 的 7 处装饰音全部产出，track1 仍 3 处，合计 10 处无丢失。
- 新增 `gp-lite/engine/tests/audio-s3.test.mjs` 3 项：宿主被击弦合并时装饰音仍拨一次且主音不二次拨弦；普通宿主只发一条装饰音；多弦同时带装饰音全部保留。
- 回归：`node --test gp-lite/engine/tests/*.test.mjs` **230 项全过**（227 基线 + 3 新增）；`build:gp-lite` / `build:audio-lab` / `check` 均通过。
- dev 包：`dist/dev/GuitarShell-dev-20261212-1356-2bda30e.apk`（5,204,950 字节），已装真机，等用户听感验收。


### 2026-12-12 S3-A10b 量测：《世外桃源.gp》第 24 小节

- 谱面文件：`C:\Users\Mao\Desktop\吉他谱\世外桃源 吉他谱\世外桃源.gp`（解包到 `%TEMP%\guitarshell\s3-tone\swty`）。90 BPM、PPQ 480、D A D A B e 调弦、capo 2、两轨、69 小节、反复 2 遍。
- 第 24 小节两处装饰音：主音 t=45240 / t=45600（弦 5 / 弦 4，均 2 品），装饰音 t=45180 / t=45540（同弦 0 品），`lead_ticks=60`、`duration_ticks=60`、`velocity=0.6`、`hopo_origin=true`。
- 时间关系：90 BPM 下 60 ticks = **83 ms**；装饰音时长按 BPM 档 = **0.222 s** → 主音进来时装饰音还剩 **139 ms 尾巴（占 62%）**。
- **但这不是主因**：事件层里第 24 小节这两处**装饰音事件和 1080 / 1440 的主音拨弦事件都不存在**。它们被并进前一个空弦音（t=44880 弦 5 品 0）的 hammer 里，变成 `bends` 的一个 step 目标（midi 45 → 47），`buildNoteEvents` 在连音合并时 `continue`，走不到 `modifierOf(note, 'grace')` 那一行。
- 全谱统计：track0 谱面装饰音 7 处、产出事件 1 处、丢失 6 处；track1 3 处、产出 3 处、丢失 0 处。丢失的 6 处**全部是 `hopo_origin=true` 的「同弦 0 品 → 2 品」击弦型**（m24 ×2、m26 ×2、m30 ×2）；`hopo_origin=false` 的 4 处（track0 m32、track1 m40 / 41 / 49）全部正常发声。
- 结论：S2-A10b 的听感问题不是「0.18 s 太短」也不是「电平被归一压掉」，而是**连音合并把装饰音的宿主音整条吞掉，装饰音根本没进渲染**。原先档里的三个假设按此改写：假设①③排除，假设②只在修好丢音后再看。
- 修法方向：装饰音事件要在连音合并之前独立生成（宿主音即使被并进 hammer，也要先按 `lead_ticks` 发一条自己的拨弦）；同时确认 hammer 目标仍保留原有连音轨迹，不产生第二个拨弦声。

