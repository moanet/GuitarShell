# CURRENT_TASK-0.3.2-dev-audio-s4

- **状态**：**S4 起档（2026-12-12）**，本档尚未开工，只有一项：A8 击弦 / 勾弦 / 滑弦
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
| S4-A8 | 击弦 / 勾弦 / 滑弦 | P0 | 三种连音都成立：击、勾能听出「第二下是手指落上去的」而不是重新拨弦；滑弦能听出滑动过程 | 三种技法各一组 A/B 能明确分辨「第二下不是拨的」；滑弦能听出滑动；力度关系为 击 / 勾 < 原音；无爆音 | 未开始 |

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

- 单测基线：`node --test gp-lite/engine/tests/*.test.mjs` **239 项全过**（0.3.2 收口时的数字）。
- 改完顺序：单测 → `npm run build:gp-lite` → `npm run build:audio-lab` → `npm run check`。
- 阶段任务音色先过试听台（见口径 8），dev 包只用于试听台复现不了的现象；**「打包正式版」≠ 发布授权**，正式版发布前必须你本人真机验收。
- `dist/` 只放 APK 构建产物与 7z 备份，不写临时文件；`docs/GP_AUDIO_ISSUES.md` 不入库。
- 本档完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.2-dev-audio-s4.md`，再按 S5（`0.3.4`：A7b 琶音延音 / A3 Let Ring / A4 Ghost）建新档。

## 执行记录（S4）

（尚未开工）