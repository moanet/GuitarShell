# CURRENT_TASK-0.3.2-dev-audio-s4

- **状态**：**S4 进行中（2026-12-12）**，A8 三种连音已改完并过单测（244 项），**等试听台确认**
- **基线**：`0.3.2` / `versionCode 153`（2026-12-12 已发布，tag `v0.3.2`，Release `479265649`）
- **目标版本**：`0.3.3`（构建前锁定，不预占）
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.1-dev-audio-s3.md](docs/archive/0.3.X/CURRENT_TASK-0.3.1-dev-audio-s3.md)（S3 四项随 `0.3.2` 发布归档）
- **依据**：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)（§2 全阶段任务表、§3 逐项做法，唯一完整来源）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

## 本档范围：S4（`0.3.3`）

一项：A8 击弦 / 勾弦 / 滑弦。S3 已把推弦、揉弦、非延音包络改到「长音与短音都成立」的状态（包络放开后，连音的第二下不再被衰减吃掉），本档在此基础上重做三种「不重新拨弦、靠左手改音高」的连音。

本档只装 S4-A8 一行；S5 / S6 的行留在计划书 §2，不抄进来。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S4-A8 | 击弦 / 勾弦 / 滑弦 | P0 | 三种连音都成立：击、勾能听出「第二下是手指落上去的」而不是重新拨弦；滑弦能听出滑动过程 | 三种技法各一组 A/B 能明确分辨「第二下不是拨的」；滑弦能听出滑动；力度关系为 击 / 勾 < 原音；无爆音 | 已实现待试听（`92a07c8`，244 项全过） |

> 规则：一行一个可独立验收的任务；验收列写成可观察的现象或可跑的断言；完成即在状态列写「已完成」并附提交 hash 与关键证据。

## 本档口径（S4 用得到的）

1. **先量现状再改参**：`audio-scheduler.js` 现在把击弦 / 勾弦都做成「目标拍 `step` 换频率 + `scheduleTouch` 短噪声」（击 10 ms / 带通 1.1 kHz，勾 7 ms / 带通 2 kHz），滑弦 `glideSeconds = min(间隙×0.8, min(0.05, max(0.02, 间隙×0.1)))`。开工第一步是用真实谱面把三者的实际时间参数打出来，别凭代码直觉改。
2. **A12 之后判断基准变了**：非延音音现在是「满电平保持 + 末端收尾」，连音的第二下不再被 −40 dB 的衰减吃掉，所以「听不出第二下」如果还出现，根因大概率在激励（噪声）与频率切换的过渡，不在包络。改之前先确认这一点，不要退回动包络。
3. **击弦**：12–18 ms 短噪声（带通 0.9–1.2 kHz），力度降到 0.75，硬切改 6–10 ms 过渡。
4. **勾弦**：8–10 ms 噪声（带通 1.8–2.2 kHz）；切换前 15–25 ms 让原音高下坠 20–30 音分再切；力度 0.7。
5. **滑弦**：glide 改为「间隙的 60%–90%」，落点精确在目标拍；跨度 ≥3 品分两段滑，避免 `playbackRate` 大跨度变速发薄。
6. **不通过就重做**：真机仍像「两个音硬拼」，就单独渲染一组「弱激励 + 短衰减」buffer，不靠叠噪声糊过去。
7. **每项配一个可跑的数字**：击弦 / 勾弦记噪声时长与带通、切频过渡时长、力度比；滑弦记 glide 占比与落点误差（ms）。
8. **三项都先在试听台出 A/B**（击弦 vs 两次拨弦、勾弦 vs 两次拨弦、滑弦 vs 直接跳音），通过后才出 dev 包。**这是硬规则**：阶段任务的音色改动必须先过 `lab/audio-lab.html`，只有试听台复现不了的现象才可直接出 dev 包。

## 技术落点（只列本档会动的）

- `gp-lite/engine/proto/audio-scheduler.js`：`buildNoteEvents()` 里 legato 合并分支产出的 `bends`（`kind` / `touch` / `glideSeconds`）与 `eventSeconds()` 的时间关系；滑弦 glide 的占比计算。
- `gp-lite/engine/proto/tone-lib.js`：`scheduleTouchNoise()` 的 `hammer` / `pull` 两档（时长、带通、峰值）；`createSampledNote()` 里 legato 过渡的 `playbackRate` 走法（现在是 `setValueAtTime` 硬切，需要 6–10 ms 过渡）。
- `lab/audio-lab.template.html`：S4 的 A/B 卡（击、勾、滑各一组），改完必须 `npm run build:audio-lab`。
- 现有 `audio-s2` / `audio-s3` 断言不要动；新增 `audio-s4.test.mjs`。

## 回归与发布口径

- 单测基线：`node --test gp-lite/engine/tests/*.test.mjs` **244 项全过**（S4 新增 `audio-s4.test.mjs` 5 项：击弦合并、滑弦 glide 与落点、击弦排期、勾弦下坠、滑弦分段）。
- 改完顺序：单测 → `npm run build:gp-lite` → `npm run build:audio-lab` → `npm run check`。
- 阶段任务音色先过试听台（见口径 8），dev 包只用于试听台复现不了的现象；**「打包正式版」≠ 发布授权**，正式版发布前必须你本人真机验收。
- `dist/` 只放 APK 构建产物与 7z 备份，不写临时文件；`docs/GP_AUDIO_ISSUES.md` 不入库。
- 本档完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.2-dev-audio-s4.md`，再按 S5（`0.3.4`：A7b 琶音延音 / A3 Let Ring / A4 Ghost）建新档。

## 执行记录（S4）

### 第 1 步：量现状（`%TEMP%\guitarshell\s4\measure-legato.mjs`，三份真实 `.gp` 谱面）

| 技法 | 处数 | gap（到达目标音的间隙） | 旧 glide | 跨度 |
| --- | --- | --- | --- | --- |
| 滑弦 | 37 | 0.167 / 0.214 / 0.333 s | **0.02–0.033 s（间隙的 7%–11%）** | 2–7 半音 |
| 勾弦 | 11 | 0.143–0.167 s | 0（硬切频率） | 2 半音 |
| 击弦 | 19 | 0.143–0.5 s | 0（硬切频率） | 2 半音 |

结论：滑弦「听不出滑动」是硬数据支持的——glide 只有 20–33 ms，与拨两次几乎无差别；击 / 勾则是把 `playbackRate` 直接 `setValueAtTime` 跳到目标音，没有过渡，也没有电平落差。

### 第 2 步：实现（`92a07c8`，已推 dev）

- **滑弦**（`audio-scheduler.js` 两处，`buildNoteEvents` 与 `materializeEventForTempo`）：`glide = clamp(间隙 × 75%, 50ms, 260ms)` 且不超过间隙的 90%，落点仍精确在目标拍；`tone-lib.js` 里跨度 ≥3 半音改成**分段指数滑**（每段约 1.5 半音），实测 2 品 1 段、7 品 5 段。重跑量测：glide 0.125–0.25 s（p50 0.161），落点误差 0 ms。
- **击弦**：8 ms 指数过渡（不再硬切）+ 电平 0.75 + 14 ms 带通 1050 Hz 噪声（峰值 0.2）。
- **勾弦**：切换前 20 ms 先掉 25 音分、10 ms 落定到目标音 + 电平 0.7 + 9 ms 带通 2000 Hz 噪声（峰值 0.16）。
- 新增一级 `touchGain`（只在有击 / 勾时插入信号链），不与包络、推弦增益、揉弦增益抢同一条 `gain`。
- `normalizeBends` 补一条：只给 `glideSeconds`、没写 `mode` 时按滑音处理（显式 `mode:'step'` 才算硬切）—— 之前试听台的滑弦卡其实一直是硬切，没真正验到 glide。
- 试听台：`a8h` / `a8p` / `a8s`（间隙 0.167 s → glide 0.11）/ `a8s2`（间隙 0.3 s → glide 0.225）/ `a8s3`（+7 品分段），A 段统一改成「各拨一次」的真实对照。

**待你听**：`lab/audio-lab.html` → 「连音（A8）」五张卡。重点听 `a8h` 是否像「压上去」而不是「再拨一下」、`a8p` 的下坠会不会像提前走音、`a8s2` 会不会拖成橡皮筋、`a8s3` 高把位那一头发不发薄。