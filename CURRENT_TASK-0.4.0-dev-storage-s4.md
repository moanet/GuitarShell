# CURRENT_TASK-0.4.0-dev-storage-s4

- **状态**：**S4-1～S4-3 已完成、已推 dev（`d931339`）**；**真机验收通过**（2026-12-25，`0.4.0-dev.20261225-2349`）：覆盖后不重启即出现 2 个计划与 17 条内容库；页面不刷新那条缺口由 s6 补齐并一并验收。
- **基线**：`0.4.0` / `versionCode 166`；`dev` 头 `75fbad9`（s3 已收口归档）。
- **目标版本**：不设；本批只在 dev 累积，`package.json` 保持 `0.4.0`。发版直到 P0 → P1 → P2 走完再由用户定。
- **上一档**：s3「其它组件档位迁移」已归档 → [docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-ui-comp-slot-s3.md](docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-ui-comp-slot-s3.md)。
- **依据**：[TASK.md](TASK.md) §4.2 P0 行、§9；方案原件 [docs/plan/storage-restore-safety-plan.md](docs/plan/storage-restore-safety-plan.md) §2（本地不入库）。
- **本档由来**：外部评审 R5.1 是整份文档里**唯一确认的功能缺陷**——云端备份下载侧把 `schema` / `plans` / `planLib` 丢掉，`restoreBackup()` 里 `schema` 缺失导致 `hasPlans` 恒 false，于是「覆盖本地」后本机计划与内容库**静默丢失**（且因 `includePlans:false`，本机旧计划被保留，看起来「计划还在」）。

## 本档范围

做：`cloud-sync` 下载侧不再丢 `plans / planLib / schema`；校验口径与 `backup.parseBackupFile` 合并为一份共享函数；空备份判定与弹层 / 成功提示补计划数。

不做（用户 2026-12-25 明确「暂时不用做那些工作」）：R5.2 云端 `.prev`、R5.3 恢复原子事务、R4 错误日志环、R6 单测补强到 6–8 个、冲突提示文案改造、恢复失败回滚。这些仍按 TASK §4.2 排 P1，另行立项。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S4-1 | 校验口径合并 + 恢复链路不丢计划 | P0 | `backup.js` 导出 `validateBackupPayload(payload)`（含 `schema` / `plans` / `planLib` 类型校验）；`parseBackupFile` 与 `cloud-sync.validatePayload` 两处共用同一份；`cloud-sync` 下载侧把完整 payload 交给 `restoreBackup` | 含 `plans` 的云端 payload 经校验后 `plans / planLib / schema` 三字段仍在；`restoreBackup` 走 `hasPlans` 分支（计划与内容库条数不变）；非法数组抛错而非静默丢弃 | 已完成（`d931339`） |
| S4-2 | 空备份判定 + 弹层与提示补计划数 | P1 | `cloud-sync` 空备份判定加入 `plans.length` / `planLib.length`（纯计划备份不再被误判为空）；覆盖确认弹层「云端」行与成功提示补计划数 / 内容库条数 | 只有计划的云端备份不会被判「空」；弹层与 toast 显示的计划数与实际一致 | 已完成（`d931339`） |
| S4-3 | 单测 + 门禁收口 | P1 | 新增 `tests/backup-payload-validate.test.mjs`（纯函数口径，不依赖 IndexedDB）；`sw.js` 缓存键升档 | `npm test` 全绿（现 277 条 + 新增）；`npm run check` 通过；`regress:ui` 360×900 / deep 一组 0 failure / 0 runtime-error | 已完成（`d931339`） |

> 规则：一批只做一件可独立验收的事，做完立即推 dev。

## 技术落点

- `js/services/storage/backup.js`：新增导出 `validateBackupPayload(payload)`（校验 `scores` / `logs` / `plans` / `planLib` 数组类型 + 乐谱 dataURL 合法性），`parseBackupFile()` 改为调用它，保持错误文案面向「备份文件」。
- `js/components/cloud-sync.js`：删除本地 `validatePayload()`，改为 import 共享函数并在外层包一层「云端备份…」文案；`danger` 判定（约 419 行）加入 `plans.length` / `planLib.length`；「云端」行（约 437）与成功 toast（约 469）补计划数与内容库条数。
- `sw.js`：`CACHE_NAME` 后缀升一档（`-r32` → `-r33`），否则真机 SW 仍供旧 `cloud-sync.js`。

## 边界

- 不改 `restoreBackup()` 的 schema 语义：schema 3 旧备份仍不清本机计划。
- 不改备份文件格式、不改 `db.js` 事务、不改 `webdav.js` 写入流程、不新增网络请求。
- 不改云同步弹层结构，只改数字与文案；不重排区块、不改色值。

## 明确不动（本档一行不改）

`js/services/storage/db.js`（含 `clearAllData` / `bulkImport` 事务）、`js/services/storage/webdav.js`、`sync-state.js`、`js/services/storage/vault.js`、`gp-lite/**`、`js/main.js`、`js/components/plan.js`、`js/services/share/share-card.js`。

## 回归与发布口径

- 顺序：`node scripts/check.mjs` → `npm test` → `node scripts/regress-ui-cdp.mjs`（起 `python -m http.server 8123` + 独立 headless Edge，端口 9422）。
- 本批是服务层 + 云同步弹层文案，未动 `db.js` 事务与 token：回归跑 **360×900 / deep 一组**（TASK §9 第 6 条四抽一）。
- 每批完成立即推 dev；**不主动出 APK**，只在用户说「出包」时构建。
- 文档：改完回填本档「执行记录」+ `CHANGELOG [Unreleased]` 修复段；改代码后 `sw.js` 缓存键必须同批升档。

## 执行记录

### S4-1 校验合并 + 恢复链路（已完成，`d931339`）

- 落点：`backup.js` 新增导出 `validateBackupPayload(payload, source)`（`scores` 必须为数组、`logs / plans / planLib` 给出即必须为数组、乐谱 dataURL 必须 `data:` 起头），**原样返回 payload 不裁剪字段**；`parseBackupFile()` 改为调用它；`cloud-sync.js` 删除本地裁剪式校验，改走同一函数并传 `'cloud'` 只换文案。
- 关键断言：含 `plans / planLib / schema` 的载荷经校验后三字段仍在（`schema` 丢失就会让 `restoreBackup` 走「不动本机计划」分支）；`plans: {}` / `planLib: 'x'` 抛错而非静默丢；旧 schema 3 无 plans 载荷仍合法。
- 单测：`tests/backup-payload-validate.test.mjs` 5 条全 PASS，`npm test` **282/282**（基线 277 + 5）。

### S4-2 空备份判定 + 弹层与提示（已完成，`d931339`）

- `danger` 判定加入 `plans.length`：只有计划的云端备份不再被判「空」；**`planLib` 故意不计入**——内容库有系统预置条目、恒非空，计进去会让空备份警告永久失效（这条是落地时发现的坑）。
- 覆盖确认弹层「云端」行改为「N 份乐谱 / N 条练习 / N 个计划（内容库 N 条）」；恢复完成 toast 补计划数。
- 已知局限：`db.getLocalChangeStamp()` 只统计乐谱与记录、没有计划计数（`db.js` 属本档「明确不动」），所以「本机」行仍不显示计划数；要补需在 db 层加一条，归入后续 P1。

### S4-3 单测与门禁（已完成，`d931339`）

- `sw.js` 缓存键 `-r32` → `-r33`。
- 门禁：`npm run check` 通过（规则 1 / 2 / 3 全 0）；`npm test` 282/282；`regress:ui` 四组（360×900 + 320×720 × 深/浅）**0 failure**。
- 异常：`EXCEPTION: Uncaught (in promise) @:9:58`（无 URL、无描述）稳定出现 1 条；用 `git stash` 回到基线 `75fbad9` 跑同一回归**同样报这一条**，确认与本档改动无关（Edge 内部 promise 噪声，未加过滤以免掩盖真实异常）。
- 提交：`d931339`（代码 + 单测 + 缓存键）；文档回填随本条提交。

