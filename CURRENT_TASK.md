# CURRENT_TASK

> 状态：空闲，待规划（2026-12-06）
> 基线：`0.2.5` / `versionCode 146`（已发布）
> 目标版本：未锁定
> 当前批次：无
> 上一档：[docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-pair-controls.md](docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-pair-controls.md)
> 音频专项：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)，独立版本，按需排期

> **发布授权硬门禁**：未经用户当轮明确说“发布”且本人真机验收通过，不改正式版本号、不推 `main`、不打 tag、不建 Release。助手 ADB / 截图 / 自动化不算验收，历史偏好不算授权。

> **工作区边界**：`dist/` 只放 APK 与 APK 备份 7z；临时截图、探针脚本、解包目录、预览 HTML / SVG 放 `%TEMP%\guitarshell\<任务名>\`，任务结束整目录删除；测试夹具只放 `gp-lite/engine/tests/fixtures/gp/`。`docs/` 只保留 README 直接引用的 6 张截图，其余文档与素材不同步；`项目目录结构.txt` 不同步。在项目目录内新建文件或目录前先报绝对路径；提交前 `npm run check` 必须通过 `check-workspace`。

## 当前阶段

暂无。等待下一轮需求确定后，在本文件写阶段任务表与 H1 `CURRENT_TASK-0.2.5-dev-<主题>`；执行期间文件名保持 `CURRENT_TASK.md`，阶段完成后再归档。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |

## 待规划

- GP 导入 v3 的 M16–M20 已随 `0.2.5` 发布并归档，v3 文档已冻结。
- 音频 A1–A6 仍留在 [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)，作为独立音频版本排期。
- 文档边界已收口：`docs/` 除 README 六张截图外全部本地保留，`项目目录结构.txt` 仅本地；后续不改回 Git。
