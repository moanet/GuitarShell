# CURRENT_TASK（当前阶段入口）

> 流程：维护规则 11 / 12 / 15。**根目录永远只有这一个任务书文件**：批次执行期间就在本文件里写（不改名、不复制副本）；做完把本文件整份移入 `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-<主题>-<项号>.md`（沿用 0.2.x / 0.3.x 惯例：`dev` 在、主题在中间、项号在末尾），根目录再重建为空闲入口。不记已完成台账（历史在 `docs/archive/0.4.X/` 与 `CHANGELOG.md`）。
> 状态（2026-12-26）：`0.4.0` 已发布（tag `v0.4.0` → `1051743`）；**当前无在办批次**。

## 在办批次

无。P0 / P1 / P2 已全部闭环，未完成项只剩 TASK.md §4.2 上的搁置 / 暂缓 / 待定（R5.2、R7–R10、R1）。

## 阶段目标

见 TASK.md §4.2（唯一的整改项主表，本文件不复述）。

## 台账与命名

- **已完成不在此处记账**：历史任务书在 `docs/archive/0.4.X/`，文件名即索引：`CURRENT_TASK-0.4.0-dev-ui-comp-slot.md`、`…-cloud-overwrite-R5.1.md`、`…-plan-refresh-R5.1.md`、`…-restore-atomic-R5.3.md`、`…-sync-error-readable-P1.md`、`…-diag-logs-R4-R6.md`、`…-version-cache-R3.md`、`…-ci-browser-full-R2.md`；改动记录在 `CHANGELOG.md`。
- **命名口径**（规则 12，沿用 0.2.x / 0.3.x 惯例）：`CURRENT_TASK-<起始版本>-dev-<主题>-<项号>.md`——`dev` 必须在、主题在中间、项号在末尾；整改 `R<n>`、UI `U<n>`、计划 `M<n>`，一批多项并列（`-R4-R6`）；`sN` 只在同一专项内部连续批次里用，换专项就换主题。

## 下一批怎么开

1. 先在对话里定方向；把这一批的阶段任务表、目标、边界、代码落点、验收标准与回归 / 发布口径写进本文件（规则 11），顶部标上 `<项号>` + 主题，**文件名保持 `CURRENT_TASK.md` 不变**，然后才动代码。
2. 一批只做一件可独立验收的事；做完回填执行记录 → 推 dev → 回填完成态 → 本文件整份移入 `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-<主题>-<项号>.md` → 根目录重建空闲入口。
3. 发版（`0.4.1` 或其它）等当轮指令 + 本人真机验收（TASK §6.1）；未排期的事不挂未来主版本号。

## 明确不动

`js/**`、`css/**`、`gp-lite/**`、`android/**`、`scripts/release-finalize.mjs`、`scripts/release-publish.mjs`（新批次若有需要，写进该批次边界）。
