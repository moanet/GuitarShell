# CURRENT_TASK

> 状态：空闲（无进行中的阶段任务）
> 基线：`0.2.8` / `versionCode 149`（已发布）
> 上一档：[docs/archive/0.2.X/CURRENT_TASK-0.2.7-dev-ui-beams.md](docs/archive/0.2.X/CURRENT_TASK-0.2.7-dev-ui-beams.md)
> 依据：[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[TASK.md](TASK.md)

## 当前阶段

无。下一阶段任务在讨论定稿后再写入本文件的阶段任务表。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| -- | --- | --- | -- | -- |

## 待排期（来自 TASK.md 第 4 节）

| ID | 项目 | 说明 |
| -- | --- | -- |
| A1 | 推弦音频专项 | 预制推弦、推弦、释放的实际听感 |
| A2 | 揉弦音频专项 | 普通揉弦的深度与速率 |
| A3 | Let Ring 自然衰减 | 延音与衰减包络 |
| A4 | Ghost 弱化听感 | 闷音的力度与音色 |
| A5 | 震音音频专项 | 震音 / 装饰音的实际发声 |
| A6 | 泛音音色专项 | 人工泛音、自然泛音音色（建议 A6 → A5 → A2/A1 → A3/A4） |
| C6 | AI 识谱 | 悬置，未排期 |

## 边界

- 未经用户当轮明确「发布」且本人真机验收通过，不推 `main`、不打 tag、不建 Release。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。