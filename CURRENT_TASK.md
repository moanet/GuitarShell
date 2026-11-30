# CURRENT_TASK — 0.1.30 dev：V1 收口完成，待 V2-00 模板归位

> 状态：V1 已关闭。7.6 桌面稳定性于 2026-11-30 通过；V2-00 尚未开始，按“先模板归位，再 V2-01”的顺序停在门口。
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)。
> 总规划：[docs/Sheet Music Engine/lab/gp-lite-plan.md](docs/Sheet%20Music%20Engine/lab/gp-lite-plan.md)（本地实验区，gitignored）。
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.30-dev-m9-chordpro.md](docs/archive/CURRENT_TASK-0.1.30-dev-m9-chordpro.md)。

## 1. 命名口径

- `M0–M9`：GP-lite 历史里程碑（Milestone），冻结，不再新增；不是 App 版本号。
- `V1.0`：M0–M7 第一版练习闭环。
- `V1.1`：M8–M9 导入增量，已验收。
- `V2-01` 起：第二切片功能里程碑，不再续 `M` 编号；`V2-00` / `V2-01A` 是前置门禁 / 重构，不计功能编号。
- 任务书用主题命名，不只写编号。

## 2. V1 收口（已完成）

7.6 已通过，V1 正式关闭：

- 连续播放：390×900，循环 1–8，连续 300 秒，30 次采样，13 次循环回绕，0 崩溃；
- 切后台：CDP 生命周期模拟隐藏后自动暂停，`tick` 不重置，恢复后能继续播放；
- 旋转：900×390 ↔ 390×900，8 小节和循环区间保持，当前小节连续；
- 控制台：30 次采样 0 个未捕获错误。

只跑验收，不新增功能。7.2 / 7.3 / 7.7 等已由用户确认，不再重开。V2-00 / V2-01 均未开始。

## 3. V2 顺序

| 编号 | 目标 | 边界 |
| --- | --- | --- |
| V2-00 | 模板归位（前置门禁） | 把 M8 导入 UI / 逻辑回填 `editor.template.html`；用模板重建后三个 M8 样谱都能导入预览；不改 parser |
| V2-01 | M8 多段连续六线谱顺序合并 | 逐组校验，按顺序拼成一条 `.gtm`；不做并行多轨 |
| V2-01A | 播放线接口（前置重构） | `player.html` 增加内部 `playheadMode`，取值为 `tick` / `chord`；抽出定位 / 绘制；`chord` 只留接口；`tick` 行为不变 |
| V2-02 | ChordPro 接回编辑器 | 打开 / 导入 `.cho` + 只读预览；不强制转 `.gtm`；模板漂移已在 V2-00 处理 |
| V2-03 | ChordPro 接回播放器 | 滚动 + 节拍器 / 预备拍；不做音符光标、不做自动伴奏 |
| V2-04 | 拍号 / 和弦时长 + 和弦级光标 | 按 V2-03 拍板的粒度实现；不做音符级光标 |
| V2-05 | ChordPro 转 `.gtm` | 独立任务；等 V2-04 后再决定是否需要；先定指法与节奏口径 |

### V2-03 验收出口（硬门槛）

- **和弦光标粒度**：三选一——和弦起点高亮 / 和弦区间横线 / 和弦边界竖线；写进 V2-04 验收标准，不写不开工。
- **V2-05 指法来源**：查表 / B9 生成二选一；若选 B9，先修 `B9-sort` 的 F / Bm / Bb 排序。
- **ChordPro 时间映射**：默认一行 = 一小节，每行多个和弦按顺序均分；V2-04 / V2-05 共用。

V2-05 第一版只做“和弦 + 歌词 → `.gtm` 骨架”：固定节奏（每拍下扫或整小节和弦），不做自动编配、不做自动前奏 / 间奏。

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

