# CURRENT_TASK（当前阶段入口 · 空闲）

> 流程：维护规则 11 / 12 / 15。本文件是阶段入口：新阶段开工前把阶段任务表写在这里，执行单项时以 `CURRENT_TASK-<起始稳定版本>-dev-<主题>.md` 为准；批次结束立即归档到 `docs/archive/0.4.X/`，本文件回到空闲入口。
> 状态（2026-12-26）：`0.4.0` 已发布（tag `v0.4.0` → `1051743`）；**P0 / P1 / P2 全部闭环，当前无在办批次**。

## 已完成（本阶段）

| 批次 | 任务书（已归档） | 内容 | 结果 |
| --- | --- | --- | --- |
| s4 | `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-storage-s4.md` | R5.1 云端覆盖丢计划 | 真机验收通过 |
| s5 | `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-storage-s5.md` | R5.3 恢复原子替换 | 真机验收通过 |
| s6 | `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-plan-refresh-s6.md` | 恢复后计划板块刷新 | 真机验收通过 |
| s7 | `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-sync-error-s7.md` | 云同步失败原因可读 | 用户网页端验收通过 |
| s8 | `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-diag-logs-s8.md` | 诊断日志环 + services 单测收尾 | 用户免验收，自检通过 |
| s9 | `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-version-cache-s9.md` | 版本号五处 bump + SW 缓存键内容哈希 | 已推 dev（`1805cb0`） |
| s10 | `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-ci-browser-full-s10.md` | 17 支脚本收敛 + CI 分层 | 已推 dev（`c25a29f`），本地 17/17 绿 |

## 下一批怎么开

1. 先在对话里定方向；写进本文件（阶段任务表）→ 新建 `CURRENT_TASK-0.4.0-dev-<主题>-s<N>.md` 再动代码（规则 11）。
2. 发版（`0.4.1` 或其它）等用户当轮指令 + 本人真机验收（TASK §6.1），本阶段不主动 bump。
3. 暂缓项（R7 拆组件、R8 记录级合并、R9 文档协作类、R10 CSV / aria）与待定项（R1 LICENSE）见 TASK §4.2，未排期不挂未来主版本号。

## 明确不动

`js/**`、`css/**`、`gp-lite/**`、`android/**`、`scripts/release-finalize.mjs`、`scripts/release-publish.mjs`（新批次若有需要，先写进该批次边界）。
