# CURRENT_TASK-0.2.4-dev-gp-v3

> 状态：任务书建立，待启动（2026-12-04）
> 基线：`0.2.4` / `versionCode 145`（已发布）
> 目标版本：未锁定
> 当前批次：GP 导入 v3 第一批 `M16–M17`
> 关联方案：[docs/GP_IMPORT v3.md](docs/GP_IMPORT%20v3.md)
> 上一版：[docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)，已冻结
> 音频专项：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)，独立版本，不进 v3

> **发布授权硬门禁**：本轮只做 dev；未经用户当轮明确说“发布”且本人真机验收通过，不改正式版本号、不推 `main`、不打 tag、不建 Release。助手 ADB / 截图 / 自动化不算验收，历史偏好不算授权。详见 `TASK.md` §6.1。

## 当前阶段

v2 已冻结。v3 只接两个从 v2 转出的非音频缺口：

1. `M16` 装饰音本音显示：`drawGrace()` 目前只画斜线小音符，没有显示装饰音本音的品数；真实样本 `白色公路.gp` 首轨 18 处 `Grace` 需要逐个可见。
2. `M17` 和弦图自动化 golden 补强：M6 已有结构断言，但缺少针对 `DiagramCollection` 自定义 Voicing 的独立 SVG golden；补快照或书面豁免。

M8–M12 的音频听感 / 音高问题 A1–A6 不在本任务书内，统一留在 [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)，作为独立音频版本开发。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| M16 | 装饰音本音显示 | P1 | `drawGrace()` 消费 `grace.fret`，在斜线小音符旁显示本音品数；`BeforeBeat` / `OnBeat` 都成立，多个装饰音不互相覆盖 | 待启动 |
| M17 | 和弦图自动化 golden 补强 | P2 | 为 `DiagramCollection` 自定义 Voicing 补独立 SVG golden，覆盖高把位 `baseFret=5`、横按、`data-source="gp"`；或书面豁免关闭 | 待启动 |

## 验收标准

### M16

- 合成样本 1 小节 3 音符：`tr` 与装饰音本音数字同时可见，无 `NaN`。
- `白色公路.gp` 首轨 18 处 `Grace`：每个 `grace-mark` 都带本音品数，360 宽不压住主音、不越出谱面行。
- 真机 `ca14b16` 抽查至少 2 个装饰音，确认本音数字可读；开始前明确告知，结束后交还设备。
- 只改谱面显示，不改装饰音提前量、发声、报告计数与音频调度。

### M17

- golden 覆盖 C / Cm / D / Dm 与 `baseFret=5` 的 D，包含 `data-source="gp"`、`data-base-fret="5"`、横按胶囊与 `5fr`。
- 快照按 CRLF 归一化后稳定；渲染器无意改动时测试失败。
- 如果评审认为现有结构断言已足够，必须在 v3 方案写明“豁免 golden”的理由与范围，并把 M17 标为“已豁免关闭”。

## 执行记录

待启动。每完成一项，回写本任务书、[docs/GP_IMPORT v3.md](docs/GP_IMPORT%20v3.md) 与 `CHANGELOG.md` 的 `[Unreleased]`；阶段结束立即归档本文件并新建下一份 `CURRENT_TASK.md`。
