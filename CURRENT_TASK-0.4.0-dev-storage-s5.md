# CURRENT_TASK-0.4.0-dev-storage-s5

- **状态**：**S5-1～S5-3 已完成、已推 dev（`56c0943`）**，已出 dev 包待真机验证
- **基线**：`0.4.0` / `versionCode 166`；`dev` 头 `2ab86ae`（s4 / R5.1 已修复并推 dev）。
- **目标版本**：不设；本批只在 dev 累积，`package.json` 保持 `0.4.0`。发版直到 P0 → P1 → P2 走完再由用户定。
- **上一档**：s4「云端覆盖本地丢计划（R5.1）」已完成推 dev，任务书 [CURRENT_TASK-0.4.0-dev-storage-s4.md](CURRENT_TASK-0.4.0-dev-storage-s4.md)。
- **依据**：[TASK.md](TASK.md) §4.2 P1 行（R5.3）、§9；方案原件 [docs/plan/storage-restore-safety-plan.md](docs/plan/storage-restore-safety-plan.md) §3（本地不入库）。
- **本档由来**：`restoreBackup()` 现为「清空」与「导入」两个独立事务（`db.js` `clearAllData` / `bulkImport`）。清空已提交、导入失败（配额不足、数据异常、进程被杀）时，本机数据**已经被清掉且没有回滚**，恢复就变成了丢数据。

## 本档范围

做：恢复链路改成「先构建、后单事务替换」——乐谱 dataURL 全部解码成功后才动库；清空与写回落在**同一个 IndexedDB 事务**里，任一环节失败整体回滚，本机数据保持恢复前的样子。

不做：R5.2 云端 `.prev`（需先定体积阈值开关）、R4 错误日志环、R6 单测补强到 6–8 个。另有一条本批顺手不做的已登记项：「云同步失败原因不可读」（401 / 网络 / 超时都显示「连接失败，可重试」），见 §4.2 新增行，留待单独立项。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S5-1 | `db.replaceAll` 单事务替换 | P1 | `db.js` 新增 `replaceAll({ scores, logs, plans, planLib, includePlans })`：一个 readwrite 事务内 clear 需要的表 + add/put 全部记录；`includePlans:false` 时不动计划表，也不写计划表 | 事务失败（配额不足 / 记录非法）时不留下半套数据；`includePlans` 语义与 `clearAllData` 完全一致 | 已完成（`56c0943`） |
| S5-2 | 恢复链路改为原子替换 | P1 | `restoreBackup()` 先完成全部乐谱解码与记录构建，再调一次 `replaceAll`；解码失败包成「第 N 份乐谱数据无效」并**不触碰库** | 坏 dataURL 的备份恢复失败后本机乐谱 / 记录 / 计划条数与恢复前一致 | 已完成（`56c0943`） |
| S5-3 | 单测 + 门禁收口 | P1 | 新增 `tests/restore-atomic.test.mjs`（stub `dbService` 与 `fetch`，不依赖 IndexedDB）；`sw.js` 缓存键升档 | `npm test` 全绿；`npm run check` 通过；`regress:ui` 两组（360×900 + 320×720 × 深/浅）0 failure | 已完成（`56c0943`） |

> 规则：一批只做一件可独立验收的事，做完立即推 dev。

## 技术落点

- `js/services/storage/db.js`：在 `clearAllData` / `bulkImport` 之后新增 `replaceAll`，两者保留不动（`settings.clear()` 仍用 `clearAllData`）。事务内先 `clear()` 目标表，再按 `scores → logs → plans → planLib` 顺序写入；`scores` 仍 `delete item.id` 后 `add`（新自增 id），`plans / planLib` 仍 `put({ ...item })` 保留字符串 id。
- `js/services/storage/backup.js`：`restoreBackup()` 把两段事务调用合并为一次 `replaceAll`；乐谱解码循环里对失败项抛 `第 N 份乐谱数据无效（<原因>）`，错误发生在任何写库动作之前。返回结构（`scores / logs / plans / planLib / keptLocalPlans`）保持不变。
- `sw.js`：`CACHE_NAME` 后缀 `-r33` → `-r34`，否则真机 SW 仍供旧 `db.js` / `backup.js`。

## 边界

- 不改备份文件格式、不改导入后的 id 分配规则（记录级合并属 R8，另行立项）。
- 不改 `includePlans` 语义：schema 3 旧备份仍不清本机计划。
- 不改云同步 / 设置页的弹层结构与文案，不新增网络请求，不动 `webdav.js` 写入流程。
- 不改 `clearAllData` / `bulkImport` 的现有行为（其他调用方不受影响）。

## 明确不动（本档一行不改）

`js/services/storage/webdav.js`、`js/components/cloud-sync.js`、`js/components/settings.js`（除必要的调用点验证外不改）、`js/services/storage/sync-state.js`、`js/services/storage/vault.js`、`js/components/plan.js`、`js/services/share/share-card.js`、`gp-lite/**`、`js/main.js`。

## 回归与发布口径

- 顺序：`npm run check` → `npm test` → `regress:ui`。
- 本批触及 `db.js` 事务，按 TASK §9 第 6 条升级档：跑 **360×900 + 320×720 × 深/浅两组**，不四抽一。
- 回归脚本用独立 headless Edge 实例（记 PID，收尾按 PID 结束），不起第二个 `http.server` 若 8123 已在跑。
- 不构建 APK、不改版本号、不打 tag；本批结束只在 dev 累积，等 P2 走完由用户定发版时机。

## 执行记录

（待填）
