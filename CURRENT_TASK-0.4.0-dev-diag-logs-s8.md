# CURRENT_TASK-0.4.0-dev-diag-logs-s8

- **状态**：**已完成、已推 dev**（2026-12-26）；浏览器端自检通过，等你用一眼确认即可收口。
- **基线**：`0.4.0` / `versionCode 166`；`dev` 头 `d77017b`（s4–s7 已推 dev，s7 网页端验收通过）。
- **目标版本**：不设；本批只在 dev 累积，`package.json` 保持 `0.4.0`。
- **上一档**：s7「云同步失败原因可读」[CURRENT_TASK-0.4.0-dev-sync-error-s7.md](CURRENT_TASK-0.4.0-dev-sync-error-s7.md)。
- **本档由来**：用户 2026-12-26 明确要求把 TASK §4.2 剩余的 **R4（全局错误日志环）** 与 **R6（services 层单测剩余项）** 一起做完。两件事都落在 services 层、互相不冲突，合成一批一次收口。
- **规划原件**：[observability-unit-tests-plan.md](docs/plan/observability-unit-tests-plan.md) §1 / §2（本地不入库）。

## 本档范围

做：

1. **R4**：本机错误日志环，只记不传；设置「关于」区给一个入口（条数 / 查看 / 清空）。
2. **R6 剩余**：`webdav.js` 上传流程单测（临时文件 → 校验 → 删正式 → MOVE / 回退 PUT），旧备份 schema 兼容边界单测。

不做：不上传、不发送任何网络请求；不接管组件内既有 `console.warn/error`；不改任何业务异常处理路径；不引第三方日志库；不做多处滚动日志 UI（只留最近一条，另加错误环）；不改 `webdav` 的上传顺序与换线策略。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S8-1 | 错误日志环（R4） | P1 | 新增 `js/services/app/error-log.js`：记 `time / message / source / stack 摘要 / APP_VERSION`，环形 50 条、单条截 4 KB、键 `gs_error_log`；`installErrorLog()` 挂 `error` 与 `unhandledrejection`，幂等；`main.js` 在 `initTheme()` 之前初始化 | DevTools `throw new Error('diag-test')` 后设置页「诊断日志」显示 1 条，刷新仍在；清空后归零 | 已完成（`tests/error-log.test.mjs` 5 条） |
| S8-2 | 设置页诊断入口 | P1 | `settings.js`「关于」卡加一行：诊断日志 + 条数 + 「查看」+「清空」（0 条时隐藏清空）；查看用 `showConfirm` 的 `details` 列最近 5 条（时间 + 消息 + 来源） | 320 / 360 宽不换行溢出；查看弹层可读，`Esc` / 遮罩可关 | 已完成（CDP 自检 6 步全过） |
| S8-3 | webdav 上传流程单测（R6） | P1 | 新增 `tests/webdav-upload.test.mjs`：stub `fetch` / `location` / `localStorage`，覆盖首次上传成功顺序、MOVE 失败回退 PUT、401 立即抛错不换线、临时文件大小不符、删除旧备份失败 | 5 条断言全部只看请求序列与错误，不依赖真实网络 | 已完成（5 条 PASS） |
| S8-4 | 旧 schema 兼容边界单测（R6） | P1 | 新增 `tests/backup-schema-compat.test.mjs`：`schema` 缺失 / 字符串 `"4"` / `plans` 非数组 / schema 3 带 plans 字段 → 都不得清本机计划 | 4 条；`keptLocalPlans` 与 `includePlans` 断言正确 | 已完成（5 条 PASS，含校验层） |

## 技术落点

- 新增 `js/services/app/error-log.js`：`recordError()` / `getErrorLog()` / `clearErrorLog()` / `formatErrorLog()` / `installErrorLog()`；不 import 任何组件。
- `js/main.js`：`initTheme()` 前调用 `installErrorLog()`，覆盖启动期失败。
- `js/components/settings.js`：只加「关于」卡一行与弹层，复用 `showConfirm` 的 `details` 与现有角色类；样式用 token（`--line` / `--fs-aux` / `--accent-text` / `--danger-text`），不写裸色值、不写控件尺寸。
- `sw.js`：新文件进 `ASSETS_TO_CACHE`，缓存键 `-r37` → `-r38`。
- `tests/webdav-upload.test.mjs`、`tests/backup-schema-compat.test.mjs`、`tests/error-log.test.mjs`。

## 边界

- 错误日志只进 `localStorage`，不参与备份 JSON、不进云同步、不 `console.log` 全量内容。
- 不改 `webdav.js` / `backup.js` 的运行时行为：本批只为它们补测试，代码改动只允许「为可测性抽出行为不变的纯函数」。
- 不改 `db.js`、`sync-state.js`、`vault.js`、`cloud-sync.js`、`plan.js`、`gp-lite/**`。
- 设置页不改「数据与备份」「云同步」「存储与缓存」三张卡的结构与文案。

## 明确不动（本档一行不改）

`js/services/storage/db.js`、`js/services/storage/backup.js`、`js/services/storage/webdav.js`、`js/services/storage/sync-state.js`、`js/services/storage/vault.js`、`js/components/cloud-sync.js`、`js/components/plan.js`、`js/components/sheet-reader.js`、`gp-lite/**`。

## 回归与发布口径

- 顺序：`npm run check` → `npm test` → `regress:ui`。
- 本批触及 `settings.js`「关于」卡 DOM 与样式（用 token，不写裸值）：回归跑 **360×900 + 320×720 × 深/浅四组**（脚本默认四组，直接全跑）。
- 回归用独立 headless Edge（profile `%TEMP%\guitarshell\s8-edge`，记 PID），收尾按 PID 树结束，不按进程名通杀。
- 不构建 APK：出包等用户明确指令。不改版本号、不打 tag、不推 main。

## 执行记录

**2026-12-26 施工**

- `js/services/app/error-log.js`：`normalizeError` / `recordError` / `getErrorLog` / `clearErrorLog` / `formatErrorTime` / `formatErrorLog` / `installErrorLog`；环形 50 条、单条正文 4 KB、`stack` 截 600 字；`localStorage` 写失败（配额 / 隐私模式）静默吞掉，记日志不能再抛。
- `js/main.js`：`installErrorLog()` 放在 `initTheme()` 之前，覆盖启动期失败。
- `js/components/settings.js`：「关于」卡 `about-privacy` 下加诊断行（`诊断日志 / 条数 / 查看 / 清空`），0 条时清空隐藏、查看禁用；查看走 `showConfirm({details})` 列最近 5 条（时间倒序）+ 一句「只存在本机，不会上传」；清空走危险态确认。样式全用 token（`--line / --fs-aux / --txt-soft / --accent-text / --danger-text`），无裸色值、无写死控件尺寸。
- `sw.js`：`ASSETS_TO_CACHE` 补 `error-log.js`；`CACHE_NAME` 由 `-r34` 直接提到 `-r38`（`r35`–`r37` 三批只改了注释没升键，本批一并纠回，避免真机继续吃旧缓存）。
- 单测：`tests/error-log.test.mjs` 5 条、`tests/webdav-upload.test.mjs` 5 条、`tests/backup-schema-compat.test.mjs` 5 条。

**门禁与回归**

- `npm run check`：规则 1 硬编码色值 0、规则 2 剩余基线 0（豁免 4）、规则 3 控件尺寸 0；`55 个 JS 文件，SW 缓存与版本一致`。
- `npm test`：**311/311**（本批 +15）。
- `regress:ui`：四组（360×900 / 320×720 × 深/浅）**0 failure**；首跑 1 条 `EXCEPTION: Uncaught (in promise) @:9:58`（Edge 内部已知噪声），重跑 0 runtime-error（日志 `%TEMP%\guitarshell\s8-edge\regress.log`）。

**诊断日志自检（独立 headless Edge，CDP）**

1. 打开设置 → 关于：`无`，清空隐藏、查看禁用；
2. 抛 `throw new Error('diag-test 验收')` → `gs_error_log` 落 1 条（`source=window.error`，含 stack）；
3. 重开设置：`1 条`，查看 / 清空可用；
4. 点查看：弹层「诊断日志 · 共 1 条。只存在本机，不会上传。」+ 1 行 `12-26 00:44 diag-test 验收（window.error）`；
5. 刷新页面再开设置：仍 `1 条`（持久化成立）；
6. 点清空 → 危险确认 → 归零（`无`，按钮复位）。

收尾：headless Edge（PID 22492）按 PID 树结束，9422 已确认关闭，未触碰用户本人的浏览器。

## 验收反馈

（等你确认）

