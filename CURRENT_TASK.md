# CURRENT_TASK（当前阶段入口）

> 流程：维护规则 11 / 12 / 15。本文件是当前阶段入口；开工时把阶段任务表落在这里，执行单项批次时以 `CURRENT_TASK-<起始稳定版本>-dev-<主题>.md` 为准；批次结束即归档到 `docs/archive/0.4.X/`，本文件留作下一阶段入口。
> 状态（2026-12-26）：0.4.0 已发布；s3–s9 已归档（s4–s9 任务书在 `docs/archive/0.4.X/`）；当前阶段 = **P2 工程收口**（TASK §4.2），在办批次 s10。

## 当前阶段：P2

| 批次 | 任务书 | 目标 | 状态 |
| --- | --- | --- | --- |
| s9 | `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-version-cache-s9.md` | R3：版本号五处一键 bump + SW 缓存键改内容哈希 | 已完成、已推 dev（`1805cb0`），已归档 |
| s10 | [CURRENT_TASK-0.4.0-dev-ci-browser-full-s10.md](CURRENT_TASK-0.4.0-dev-ci-browser-full-s10.md) | R2：17 支浏览器脚本收敛 + CI 分层（browser-full matrix） | 本地 17/17 绿，待推 dev |

## 本阶段边界

- s9 只碰 `scripts/**`、`sw.js`、`package.json` 的 scripts，不动 `js/**`、`css/**`、`android/**` 业务与原生壳。
- s10 只碰 `tests/browser/**` 与 `.github/workflows/ci.yml`，不改本地回归口径（四抽一照旧）。
- 不发版、不 bump 正式版本号、不打 tag、不推 main；每批完成即推 dev，批次结束归档任务书。

## 明确不动

`js/**`、`css/**`、`gp-lite/**`、`android/**`（s9 的 bump 只按参数写 `build.gradle` 两行版本号）、`scripts/release-finalize.mjs`、`scripts/release-publish.mjs`。
