# CURRENT_TASK-0.3.4-released-audio-wrap

- **状态**：**无进行中阶段**（2026-12-12）。音频专项 `0.3.x` 已全部收口，`0.3.4` 已发布并装真机；下一轮方向待规划，起新档前先定规格。
- **最新正式版**：`0.3.4` / `versionCode 155`（2026-12-12 发布，tag `v0.3.4`，Release `479343529`，asset `869463739`）
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.3-dev-audio-s5.md](docs/archive/0.3.X/CURRENT_TASK-0.3.3-dev-audio-s5.md)（S5 四项随 `0.3.4` 发布归档）
- **依据**：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)（音频专项计划，已全部执行完毕，2026-12-12 冻结，只作历史参考）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

## 音频专项收尾状态（S0–S5）

| 阶段 | 内容 | 版本 | 位置 |
| --- | --- | --- | --- |
| S0 | 试听台增强（吸顶 + 场景骨架） | 不占版本位 | `57872c8` |
| S1 | L0 音频链路 + A7a 去 0.5 s 全局截断 + A0 四音色采样库 + A9 音色 UI 迁移 | `0.3.0` | 归档 `CURRENT_TASK-0.2.9-dev-audio.md` |
| S2 | A6 泛音 + A5 震音 + A10 装饰音 | `0.3.1` | 归档 `CURRENT_TASK-0.3.0-dev-audio-s2.md` |
| S3 | A10b 装饰音被吞 + A1 推弦 + A2 揉弦 + A12 非延音音包络 | `0.3.2` | 归档 `CURRENT_TASK-0.3.1-dev-audio-s3.md` |
| S4 | A8 击弦 / 勾弦 / 滑弦 | `0.3.3` | 归档 `CURRENT_TASK-0.3.2-dev-audio-s4.md` |
| S5 | A7b 琶音延音 + A3 Let Ring + A4 Ghost 弱化 + A11 双轨双音色核对 | `0.3.4` | 归档 `CURRENT_TASK-0.3.3-dev-audio-s5.md` |

## 遗留观察（已记录，未动代码）

1. `libraryCache` 只增不减（无 LRU 逐出）：四套音色全切过会累积 32.4 MB。双轨常态只常驻选中的两套（最坏 19.7 MB），不影响当前判定。若以后要长期驻留多套，再考虑按「最近使用两套」逐出。
2. 切音色后起播要同步渲染新库（电钢 596 ms / 电吉他 362 ms），真机上秒级内可感知。若觉得碍事，可在 `setPairVoice` 里加一次静默预渲。
3. Ghost 在现有三份真实谱面里 0 处，只有试听台与单测覆盖；以后拿到带 ghost 的谱面再补真机听感。

## 起新档的口径（沿用）

- 音色 / 包络类改动先到 `lab/audio-lab.html` 出 A/B 卡，你亲耳通过后才出 dev 包；试听台复现不了的才直接出 dev 包。
- 每完成一段立即推 dev；未经你真机验收的构建始终保持 dev 版号。
- 正式版发布前你真机验收；「打包正式版」≠ 发布授权。
- 发布手法：GitHub API + `HttpClient` 流式上传；Release 标题只有 `vX.Y.Z`，说明只有「新增 / 修复 / 变更」三段，基线只取上一稳定版。
- 回归：`node --test gp-lite/engine/tests/*.test.mjs`（当前基线 **252 项全过**）→ `npm run build:gp-lite` → `npm run build:audio-lab` → `npm run check`。