# CURRENT_TASK — 0.1.30 dev：V1 收口完成，待 V2-01

> 状态：V1 已关闭。7.6 桌面稳定性于 2026-11-30 通过；V2-01 尚未开始，按约定停在 V1 收口。
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)。
> 总规划：[docs/Sheet Music Engine/lab/gp-lite-plan.md](docs/Sheet%20Music%20Engine/lab/gp-lite-plan.md)（本地实验区，gitignored）。
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.30-dev-m9-chordpro.md](docs/archive/CURRENT_TASK-0.1.30-dev-m9-chordpro.md)。

## 1. 命名口径

- `M0–M9`：GP-lite 历史里程碑（Milestone），冻结，不再新增；不是 App 版本号。
- `V1.0`：M0–M7 第一版练习闭环。
- `V1.1`：M8–M9 导入增量，已验收。
- `V2-01` 起：第二切片里程碑，不再续 `M` 编号。
- 任务书用主题命名，不只写编号。

## 2. V1 收口（已完成）

7.6 已通过，V1 正式关闭：

- 连续播放：390×900，循环 1–8，连续 300 秒，30 次采样，13 次循环回绕，0 崩溃；
- 切后台：CDP 生命周期模拟隐藏后自动暂停，`tick` 不重置，恢复后能继续播放；
- 旋转：900×390 ↔ 390×900，8 小节和循环区间保持，当前小节连续；
- 控制台：30 次采样 0 个未捕获错误。

只跑验收，不新增功能。7.2 / 7.3 / 7.7 等已由用户确认，不再重开。V2-01 未开始。

## 3. V2 顺序

| 编号 | 目标 | 边界 |
| --- | --- | --- |
| V2-01 | M8 多段连续六线谱顺序合并 | 逐组校验，按顺序拼成一条 `.gtm`；不做并行多轨 |
| V2-02 | ChordPro 接回编辑器 | 先修 `editor.template.html` 缺 M8 导入的构建漂移；打开 / 导入 `.cho` + 只读预览；不强制转 `.gtm` |
| V2-03 | ChordPro 接回播放器 | 滚动 + 节拍器 / 预备拍；不做音符光标、不做自动伴奏 |
| V2-04 | 拍号 / 和弦时长 + 和弦级光标 | 光标按小节 / 和弦走；不做音符级光标 |
| V2-05 | ChordPro 转 `.gtm` | 独立任务；等 V2-04 后再决定是否需要 |

## 4. 不做

- MusicXML、Guitar Pro、PDF / 图片识别；
- 多轨、WYSIWYG、正式曲库 / App 入口；
- 未选定前不改代码、不升版本号、不碰正式入口。

## 5. 文档分工

- `CURRENT_TASK.md`：当前迭代 / 活台账；只写现在要做什么。
- `gp-lite-plan.md`：v1 / v2 总规划与完成度。
- `task_lab.md`：[引擎原型历史台账](docs/Sheet%20Music%20Engine/lab/tasks/task_lab.md)，已冻结，不再更新 GP-lite 状态。
- `lab-backlog.md`：[未完成实验项](docs/Sheet%20Music%20Engine/lab/lab-backlog.md)，从 `task_lab` 与冻结前 `worklog` 抽出。
- `worklog.md`：[历史实验流水](docs/Sheet%20Music%20Engine/lab/tasks/worklog.md)，记录 `P3-a → M4`，已冻结，不再追加。

