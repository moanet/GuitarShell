# CURRENT_TASK-0.2.9-dev-audio

- **状态**：S0 已完成（`57872c8`），等听感确认；S1 未开工（`0.3.0`）
- **基线**：`0.2.9` / `versionCode 150`（2026-12-11 已发布）
- **上一档**：[docs/archive/0.2.X/CURRENT_TASK-0.2.8-dev-score-layout.md](docs/archive/0.2.X/CURRENT_TASK-0.2.8-dev-score-layout.md)
- **依据**：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)（§2 全阶段任务表、§3 逐项做法，唯一完整来源）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

## 本档范围：S0 + S1

本档只收 S0 与 S1。S0 没有版本号、不出 APK、代码只落在 `lab/`，与 S1 合用一档；S1 发布 `0.3.0` 后本档归档，**S2 起每阶段单独建 `CURRENT_TASK.md`**，只装该阶段的任务。

全阶段排期（只看阶段与版本，验收标准一律回计划书 §2 / §3）：

| 阶段 | 版本 | 任务 |
| --- | --- | --- |
| S0 + S1 | 无 / `0.3.0` | S0 试听台；L0 链路、A7a 去 0.5 s 截断、A0 音色库、A9 音色 UI |
| S2 | `0.3.1` | A6 泛音、A5 震音、A10 装饰音 |
| S3 | `0.3.2` | A1 推弦、A2 揉弦 |
| S4 | `0.3.3` | A8 击弦 / 勾弦 / 滑弦 |
| S5 | `0.3.4` | A7b 琶音精细、A3 Let Ring、A4 Ghost |

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S0-1 | 试听台吸顶 | P0 | 音色栏、波形 / 频谱、电平表合为一个 sticky 区，滚到下方仍可切音色、看波形 | 页面滚动 3000px 后音色下拉与两块画布仍在视口内；吸顶后底部有分隔线与阴影，不遮挡内容 | **已完成**（`57872c8`。无头实测 scrollY=2685（页底）时 dockTop=0、dockH=235、wave/spec 底边 180 < 视口 328；`stuck` 态已加阴影） |
| S0-2 | 补时长场景 | P0 | 试听台能直观看到「全局 0.5 s 截断」与琶音延音不足 | 长音截断场景 A=0.5s / B=1.8s 可辨；琶音场景 A = 每音 0.5s / B = 每音 1.8s，3 音按 60ms 错开 | **已完成**（`57872c8`。两场景已入表，`playSide()` 支持数组按 `delay` 串播；听感待你确认） |
| S0-3 | 补连音场景 | P0 | 击弦 / 勾弦 / 滑弦各有 A/B，滑弦给「现状 50ms」与「目标 250ms」两档 | 五个场景可播；击 / 勾走 `touch: hammer / pull`，滑弦走 glide 0.05 与 0.25 | **已完成**（`57872c8`。击 / 勾 / 滑 ×2 共 4 个场景 + A10 装饰音串播场景；听感待你确认） |
| S0-4 | 补 click 干湿场景 | P1 | 用耳朵确认 L0 里 click 必须保持干声 | A=click 干声；B=click 过 0.9s 生成式混响，能听出拖尾与糊 | **已完成**（`57872c8`。`playClick(wet)` + 现场生成 0.9s IR；听感待你确认） |
| S1-L0 | 音频链路改造 | P0 | 现有 `noteBus → 硬限幅` 改为软膝压缩 + 小房间混响 + 复音归一（同一次起音的音数）+ 12 音复音上限 + 20–40ms release；click 保持干声；试听台接同一条链 | 全曲扫弦峰值 ≤ −1 dBFS；尾音无 click；click 不被混响拖尾；活跃音超 12 时最早起音先淡出；拨弦 25–40ms 瞬态不被混响盖住 | **已完成（代码）**（`e1fa0f2`。`audio-bus.js`：threshold −12 / knee 6 / ratio 4 / attack 3ms / release 120ms，干湿 85:15，0.9s 生成 IR，软削波 ceiling 0.891 = −1.00 dBFS；六音 ff 实测直加 +4.45 dBFS、1/√6 归一 −3.33 dBFS、钢琴归一后 −1.34 dBFS，靠软削波兜底；试听台已挂同一条链。**听感三项待真机**） |
| S1-A7a | 去掉全局 0.5s 截断 | P0 | `makeNote` 非延音上限改为「按自身时值，到同弦下一音或小节末」，保留 8s 绝对上限 | 0.5–8s 任意时值都按自身时值发声；全音符每音 ≥1.2s；扫弦观感不变；峰值仍 ≤ −1 dBFS | **已完成（代码）**（`e1fa0f2`。`eventSeconds` cap 改为 `cut?0.12:palmMute?0.18:8`；`buildNoteEvents` 在 letRing 前按「同弦下一音 / 小节末」截断；`makeNote` 上限 8s。新增 `audio-l0` 4 项断言，`gpif-bend` 推弦点改为按实际时值比例断言） |
| S1-A0 | 音色库（离线预渲染） | P0 | 四音色可用（木 / 电 / 钢琴 / 电钢），各 3 档力度、衰减随音高；buffer 用 `audioCtx.sampleRate`；选源按弦，`playbackRate` 限 ±2 半音 | 四音色可辨；默认木吉他；常驻内存 ≤ 12MB；首次预渲染 ≤ 500ms；切音色 300ms 内出声 | **已完成（代码）**（`84c9dbf`。新增 `tone-lib.js`；实测单音色 238–265 ms / 5.9–10.5 MB，48 kHz 取上下文采样率；力度 pp/mf/ff → 0.18/0.40/0.68。**渲染器改为纯 JS DSP**，理由与实测见计划书 §3 S1-A0；**±2 半音**实测无法覆盖高把位（E5 需 rate 2），记入 S2 待定） |
| S1-A9 | 音色 UI 与偏好迁移 | P0 | 「更多」面板换 4 音色；`gs-player-voice` 旧 id 自动映射；试听按钮保留 | 旧值 `sawTri/tri/tri2/saw2/pick` 均落到木吉他或电吉他；升级后能直接播放；**默认木吉他的听感由你本人在真机确认接受**（或确认旧音色不必保留） | **已完成（代码）**（`84c9dbf`。Chrome 实测：4 音色列表、默认 `acoustic`、旧 `sawTri` 载入后 `state().voice=acoustic` 且 localStorage 写回、旧 `saw2` → `electric`；试听按钮与 C–G–Am–F 曲目保留。**感知验收待真机**） |

> 规则：一行一个可独立验收的任务；验收列写成可观察的现象或可跑的断言；完成即在状态列写「已完成」并附提交 hash 与关键证据。S0 四项只改试听台，不占版本位、不出 APK、不推 `main`。

## 本档口径（只列 S0 / S1 用得到的；全量口径记录见计划书 §1）

1. 音色走**离线预渲染**，不做 AudioWorklet；四音色全合成 / 物理建模，默认木吉他；不做采样包、不接 MIDI 音源。
2. `0.3.x` 段，S1 = `0.3.0`；版本号构建前锁定，不预占。
3. **A7a 与 L0 一起落**：放开时长会把并发顶上去，正需要归一 + 12 音上限 + 限幅兜住；反过来归一也只有长音叠加时才测得准。
4. 归一按「**同一次起音的音数**」算定即锁，不随活跃数重算（重算会让长音在每次新音进来时被压低再回升，产生 pumping）；**归一不能代替限幅**，峰值最终由软膝限幅兜底。
5. **试听台必须接与 App 相同的总线链**（`noteBus` + 软膝限幅 + 归一），否则「六音同发会不会炸」两边会给出相反结论；算 L0 的一部分，不是可选项。
6. A0 选源**按弦不按音高**，`playbackRate` 压进 ±2 半音（0.89–1.12）；单音色首次预渲染 ≤ 500ms，超 1s 必须优化；只留当前音色，常驻 ≤ 12MB。
7. 四音色**允许分批**：S1 先木吉他 + 电吉他，钢琴 + 电钢可挪 S2，按 S1 实际进度定，不预先锁死。
8. **S1 分两次推 dev、只发一个版本**：先 L0 + A7a 用旧音色验链路，再换 A0 + A9；出问题一眼能分出是链路还是音色。
9. A9 的默认木吉他听感要你本人真机确认接受，或确认旧音色不必保留；不默认加「恢复旧音色」开关。
10. click 保持干声、不进混响、不参与归一。
11. S0 的定位是**建立基线**：记下「旧音色下不可辨 / 勉强可辨 / 可辨」，S1 起对照判断是否真的改善，而不是拿 S0 当验收。
12. 每条听感项配一个可跑的数字，耳朵做终审、数字做回归。

## 技术落点（本档涉及）

- `lab/audio-lab.template.html`：试听台模板（源码）。S0 已改完 ——`.dock` 吸顶区（音色栏 + 波形 + 频谱 + 电平表）、场景表 `group` 分组、`playSide()` 数组串播、`playClick(wet)` 与生成式混响 IR；S1 已接同一条总线链，并加「音色（A0：四件乐器）」5 张卡（木/电、木/钢琴、木/电钢、力度三档、高把位拉伸）。
- `lab/build-audio-lab.mjs`：构建脚本，抽主 App 双主题 token（`css/layout.css`）+ 内联 `audio-bus.js` / `tone-voices.js` / `tone-lib.js`。
- `lab/audio-lab.html`：`npm run build:audio-lab` 生成物，不手改，不进 APK（`scripts/build-www.mjs` 白名单不含 `lab/`）。
- `gp-lite/engine/proto/tone-lib.js`（S1-A0 新增）：四音色离线渲染 + 选源 + `createSampledNote`。渲染器是纯 JS DSP（Karplus-Strong / 加法 / FM），不跑 `OfflineAudioContext` 图。
- `gp-lite/engine/proto/tone-voices.js`：旧占位音色与包络，A0 之后只在 lab 当基线对照；播放页仅作极端情况兜底。
- `gp-lite/player.html`：`makeNote`（8s 绝对上限 + `1/√n` 归一 + 12 音上限）、`getAudioBus` / `getMasterLimiter` / `getNoteBus`（S1-L0）、`ensureVoiceLibraryFor`（S1-A0）、`VOICE_PREF_KEY` 与音色面板（S1-A9）。
- `gp-lite/engine/proto/audio-scheduler.js`：**本档只动 A7a 两处**（`eventSeconds` 的 cap、`buildNoteEvents` 的截断点）；琶音展开仍留 S5-A7b、`collectLegatoLinks` 仍留 S4-A8。

## 边界

- **发布硬门槛（用户在犯错两次后钉死，优先级高于任何惯性）**：

1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收。
3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。

- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。
- **S0 不占版本位**：不 bump 版本号、不出 APK、不推 `main`，只推 `dev`。

## 回归与发布口径

- 试听台单文件 `file://` 可开、无 `import`；验证用 Edge 无头截图，窗口宽 ≥500（再窄会被裁）。
- 小修回归固定先跑 360×900 /deep 一组（四抽一）；触及 320/360 断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级到两组。
- 音频听感最终以用户真机为准；单测与试听台 A/B 只作为开发期判断，不代替真机验收。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs` 必须通过。
- 只在你明确要求时出 dev 包；未经你本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- S1（`0.3.0`）发布后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.2.9-dev-audio.md`，再按 S2 新建只含 S2 任务的 `CURRENT_TASK.md`。