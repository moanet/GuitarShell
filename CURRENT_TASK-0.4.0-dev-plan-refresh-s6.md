# CURRENT_TASK-0.4.0-dev-plan-refresh-s6

- **状态**：**已完成、已推 dev、真机验收通过**（2026-12-25，`0.4.0-dev.20261225-2349` / `72a57e3`）
- **基线**：`0.4.0` / `versionCode 166`；`dev` 头 `80ab549`（s4 / R5.1 + s5 / R5.3 已推 dev）。
- **目标版本**：不设；本批只在 dev 累积，`package.json` 保持 `0.4.0`。
- **上一档**：s5「恢复原子替换（R5.3）」[CURRENT_TASK-0.4.0-dev-storage-s5.md](CURRENT_TASK-0.4.0-dev-storage-s5.md)。本档是 s4（R5.1）真机验证失败后暴露的**第二个缺口**，收 s5 的尾。
- **本档由来**：2026-12-25 真机验证 R5.1 时，云端备份结构经逐字段核对完全正常（`schema: 4`、`plans: 2` 带 id、`planLib: 17`），「覆盖本机」也成功写库；但计划页仍显示空，**杀掉 App 重开才出现那 2 个计划**。根因：`plan.js` 的 `boot()` 用 `_loaded` 旗标只读一次库，且只监听 `app-tab-changed`，不监听 `gs-data-changed`（全项目只有书架 `sheet-reader.js` 监听该事件），于是恢复 / 清空之后计划页一直攥着替换前那份数组。

## 本档范围

做：计划板块（含内容库）响应整库替换事件重新读库；清空数据后的同一隐患一并覆盖。

不做：不改 R5.1 的数据链路、不改 R5.3 的恢复事务、不改记录页与书架（书架本来就监听该事件）、不重做计划页渲染结构。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S6-1 | 计划板块响应 `gs-data-changed` | P1 | `plan.js` 补 `gs-data-changed` 监听：清 `_loaded` 并重读 `plans` / `lib`；在计划 tab 活跃时回计划首页、停计时、清详情/草稿/抽屉后重新 `boot()`；不在计划 tab 时只清旗标，切回时由 `app-tab-changed` 重读 | 云同步「覆盖本机」后不重启 App 即可看到恢复的计划与内容库；设置「清空数据」后计划页立即变空 | 已完成 |

## 技术落点

- `js/components/plan.js`：`connectedCallback` 注册 `_onDataChanged`（`window.addEventListener('gs-data-changed', …)`）；`disconnectedCallback` 对应移除；新增 `onDataChanged()`——重置 `_loaded`，若 `sectionActive()` 则 `stopTimer()` + 把 `view / detail / draft / dialog / sheet / quick / run` 复位到首页态后 `boot()`。
- `sw.js`：缓存键 `-r34` → `-r35`（否则真机 SW 仍供旧 `plan.js`）。

## 边界

- 不改 `plan.js` 的布局、样式与交互规则；不改 `gs-data-changed` 的派发方（`cloud-sync.js` / `settings.js`）。
- 不改记录页、书架、GP-lite 的刷新逻辑。
- 不引入新的全局事件名，复用既有 `gs-data-changed`。

## 明确不动（本档一行不改）

`js/services/storage/**`（`backup.js` / `db.js` / `webdav.js` / `sync-state.js` / `vault.js`）、`js/components/cloud-sync.js`、`js/components/settings.js`、`js/components/sheet-reader.js`、`js/services/share/share-card.js`、`gp-lite/**`、`js/main.js`。

## 回归与发布口径

- 顺序：`npm run check` → `npm test` → `regress:ui`。
- 本批只改计划板块组件、未触 token 与断点：回归跑 **360×900 + 320×720 × 深/浅两组**（脚本默认四组，直接全跑）。
- 回归用独立 headless Edge（profile `%TEMP%\guitarshell\s5-edge2`，PID 记在终端），收尾按 PID 树结束。
- 不构建 APK 之外的动作：本批经用户明确要求「出 dev 包装机」后才构建；不改版本号、不打 tag、不推 main。

## 执行记录

**S6-1**
- 代码：`plan.js` 新增 `_onDataChanged` / `onDataChanged()`；`disconnectedCallback` 移除监听。
- 浏览器内实测（独立 headless profile，直接写库绕过 UI）：计划 tab 初始 `plans=0` → `putPlan` 后派发 `gs-data-changed` → 900ms 后 `plans=1`、视图文本出现「刷新验证计划」、内容库 `lib=14`（预置条目）。
- `npm run check` 三规则全 0；`npm test` 286/286。
- `regress:ui` 四组 0 failure；`EXCEPTION: Uncaught (in promise) @:9:58` 1 条为已知 Edge 内部噪声。
- `sw.js` `-r34` → `-r35`。

## 真机验收（2026-12-25）

- 本机计划与内容库删空后点「用云端备份覆盖本机」，**不重启 App** 即看到 2 个计划与 17 条内容库；设置「清空数据」后计划页立即变空。
- R5.3 未退化：坏备份仍正确报「第 N 份乐谱数据无效」，本机数据一条未少。
- 用户结论：1、2 无问题，3 未退化 → R5.1 / R5.3 全链路闭环。
