# CURRENT_TASK-0.2.9-dev-audio

- **状态**：S0 已完成（`57872c8`），等听感确认；S1 起未开工
- **基线**：`0.2.9` / `versionCode 150`（2026-12-11 已发布）
- **上一档**：[docs/archive/0.2.X/CURRENT_TASK-0.2.8-dev-score-layout.md](docs/archive/0.2.X/CURRENT_TASK-0.2.8-dev-score-layout.md)
- **依据**：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)（音频专项计划书，本档唯一任务来源）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[TASK.md](TASK.md) 第 4 节

## 本档目标

GP 谱的解析、谱面与报告已收口，但听感全部未通过：技巧听不出差异、长音被截断、扫弦糊与炸。本档重做发声链与音色（离线预渲染，四音色，默认木吉他），逐项把技巧做到「A/B 能听出区别」。

版本段 `0.3.x`，分五段推进：S0 试听台增强**不占版本位、不出 APK**；S1–S5 各发一个稳定版，版本号构建前锁定、不预占。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S0-1 | 试听台吸顶 | P0 | 音色栏、波形 / 频谱、电平表合为一个 sticky 区，滚到下方仍可切音色、看波形 | 页面滚动 3000px 后音色下拉与两块画布仍在视口内；吸顶后底部有分隔线与阴影，不遮挡内容 | **已完成**（`57872c8`。无头实测 scrollY=2685（页底）时 dockTop=0、dockH=235、wave/spec 底边 180 < 视口 328；`stuck` 态已加阴影） |
| S0-2 | 补时长场景 | P0 | 试听台能直观看到「全局 0.5 s 截断」与琶音延音不足 | 长音截断场景 A=0.5s / B=1.8s 可辨；琶音场景 A=每音 0.5s / B=每音 1.8s，3 音按 60ms 错开 | **已完成**（`57872c8`。两场景已入表，`playSide()` 支持数组按 `delay` 串播；听感待你确认） |
| S0-3 | 补连音场景 | P0 | 击弦 / 勾弦 / 滑弦各有 A/B，滑弦给「现状 50ms」与「目标 250ms」两档 | 五个场景可播；击 / 勾走 `touch: hammer / pull`，滑弦走 glide 0.05 与 0.25 | **已完成**（`57872c8`。击/勾/滑×2 共 4 个场景 + A10 装饰音串播场景；听感待你确认） |
| S0-4 | 补 click 干湿场景 | P1 | 用耳朵确认 L0 里 click 必须保持干声 | A=click 干声；B=click 过 0.9s 生成式混响，能听出拖尾与糊 | **已完成**（`57872c8`。`playClick(wet)` + 现场生成 0.9s IR；听感待你确认） |
| S1-L0 | 音频链路改造 | P0 | 现有 `noteBus → 硬限幅` 改为软膝压缩 + 小房间混响 + 复音 `1/√n` 归一 + 20–40ms release；click 保持干声 | 全曲扫弦峰值 ≤ −1 dBFS；尾音无 click；click 不被混响拖尾、不被归一压低 | 未开始（`0.3.0`） |
| S1-A0 | 音色库（离线预渲染） | P0 | 四音色可用（木 / 电 / 钢琴 / 电钢），各 3 档力度、衰减随音高；buffer 用 `audioCtx.sampleRate` 渲染 | 四音色可辨；默认木吉他；常驻内存 ≤ 12MB；切音色 300ms 内出声 | 未开始（`0.3.0`） |
| S1-A9 | 音色 UI 与偏好迁移 | P0 | 「更多」面板换 4 音色；`gs-player-voice` 旧 id 自动映射；试听按钮保留 | 旧值 `sawTri/tri/tri2/saw2/pick` 均落到木吉他或电吉他；升级后能直接播放 | 未开始（`0.3.0`） |
| S2-A6 | 泛音 | P0 | 自然泛音按谐波发声，人工 / pinch 走泛音音色 | 6 处泛音与同品普通音 A/B 明显不同；导入报告口径同步 | 未开始（`0.3.1`） |
| S2-A5 | 震音 | P0 | 交替有拨动感与 5–8ms 过渡，不是硬切频率 | 能听出「震动」，不是普通长音；无爆音 | 未开始（`0.3.1`） |
| S2-A10 | 装饰音 | P1 | 倚音 0.18–0.25s，不被 0.12s 的 cut 掐成一声「咔」 | 能听出音高与走向，不被主音吞掉 | 未开始（`0.3.1`） |
| S3-A1 | 推弦 | P0 | 预推 / 推高 / 释放三口径分开，起音带短拨片噪声 | 三种模式可区分、方向与落点清楚、无 click | 未开始（`0.3.2`） |
| S3-A2 | 揉弦 | P0 | LFO 真实存在（5–6Hz、35–50 音分、延迟 150ms 起振） | 同长音 A/B 明显听出揉弦；无电音抖动 | 未开始（`0.3.2`） |
| S4-A8 | 击弦 / 勾弦 / 滑弦 | P0 | 三种连音在新音色下成立；滑弦 glide 放到间隙的 60%–90% | 能听出「第二下不是拨的」；滑弦能听出滑动；不过就重做激励后再验 | 未开始（`0.3.3`） |
| S5-A7 | 音符时长 | P0 | 去掉 `makeNote` 的全局 0.5s 上限与琶音的 0.5s 二次截断 | 非延音音按时值发声；全音符每音 ≥1.2s；扫弦观感不变 | 未开始（`0.3.4`） |
| S5-A3 | Let Ring | P1 | 延长段指数衰减到约 20%，不留平台段 | 能听出自然衰减；截断无 click | 未开始（`0.3.4`） |
| S5-A4 | Ghost | P1 | 更弱更闷：低通 1.2–1.8kHz + 衰减缩到 60% | 与相邻普通音 A/B 明显更弱更闷，但不是静音 | 未开始（`0.3.4`） |

> 规则：一行一个可独立验收的任务；验收列必须写成可观察的现象或可跑的断言；完成即在状态列写「已完成」并附提交 hash 与关键证据。S0 四项只改试听台，不占版本位、不出 APK、不推 `main`。

## 已定口径

**2026-12-11 音频专项（一）**

1. 目标 4 个音色：木吉他、电吉他、钢琴、电钢；**默认木吉他**。
2. 全合成 / 物理建模，不做采样包；不接 MIDI 音源、不解析 SoundFont、不下载外部采样。
3. 音色走**离线预渲染**，不做 AudioWorklet。
4. 开 `0.3.x` 段；`gp-lite` / 六线谱小修也在此段递增，不另开段。
5. 先做 S0 试听台增强，不占版本位；调好再动音频代码。

**2026-12-11（二）**

6. 增补 A7 琶音延音（长时值音过得太快、延音不够）。
7. 增补 A8 击弦 / 勾弦 / 滑弦验证，新音色下不符预期就重做。
8. **A8 拆为单独一版 `0.3.3`**，后续阶段顺延（S5 = `0.3.4`）。

**2026-12-11（三）代码核查后**

9. A7 由「琶音延音」扩为「音符时长」：`makeNote` 的 `maxSeconds = event.sustain ? 8 : 0.5` 会截断所有非延音音。
10. 新增 A9 音色 UI 与偏好迁移（随 S1），新增 A10 装饰音（随 S2）。
11. L0 现状改为「已有 noteBus + 硬限幅」，改造而非重建；click 必须干声、不进混响、不参与归一。
12. 主 App 节拍器 / 调音器不走 gp-lite 音频链，不在本专项范围。

## 技术落点

- `lab/audio-lab.template.html`：试听台模板（源码）。S0 只改这里——`.dock` 吸顶区（音色栏 + 波形 + 频谱 + 电平表）、场景表加 `group` 字段分组渲染、`playSide()` 支持数组串播与 `delay`、`playClick(wet)` 与生成式混响 IR。
- `lab/build-audio-lab.mjs`：构建脚本，抽主 App 双主题 token（`css/layout.css`）+ 内联 `gp-lite/engine/proto/tone-voices.js`。
- `lab/audio-lab.html`：`npm run build:audio-lab` 生成物，不手改，不进 APK。`lab/` 是独立工具目录，`scripts/build-www.mjs` 走白名单，不会收录。
- `gp-lite/engine/proto/tone-voices.js`：音色与包络（`createToneNote` 支持 `bends` / `trill` / `vibrato` / `sustain` / `slideIn` / `noise`）。S1 起在这里接预渲染音色。
- `gp-lite/player.html`：`makeNote`（0.5s 上限，S5）、`getMasterLimiter` / `getNoteBus`（S1）、`makeClick`（S1）、`VOICE_PREF_KEY` 与音色面板（S1-A9）。
- `gp-lite/engine/proto/audio-scheduler.js`：琶音 / 扫弦展开（S5-A7）、`collectLegatoLinks` 与 `scheduleTouch`（S4-A8）。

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

- 试听台单文件 `file://` 可开；验证用 Edge 无头截图，窗口宽 ≥500（再窄会被裁）。
- 小修回归固定先跑 360×900 /deep 一组（四抽一）；触及 320/360 断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级到两组。
- 音频听感最终以用户真机为准；单测与试听台 A/B 只作为开发期判断，不代替真机验收。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs` 必须通过。
- 只在你明确要求时出 dev 包；未经你本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.2.9-dev-audio.md`，再重建空的 `CURRENT_TASK.md`。
