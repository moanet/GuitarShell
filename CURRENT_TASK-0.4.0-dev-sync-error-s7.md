# CURRENT_TASK-0.4.0-dev-sync-error-s7

- **状态**：**已完成、已推 dev**；用户网页端验收通过（2026-12-26），手机 App 下次出包顺带确认
- **基线**：`0.4.0` / `versionCode 166`；`dev` 头 `726fcd1`（s4 / s5 / s6 已真机验收归档）。
- **目标版本**：不设；本批只在 dev 累积，`package.json` 保持 `0.4.0`。
- **上一档**：s6「恢复/清空后计划板块刷新」[CURRENT_TASK-0.4.0-dev-plan-refresh-s6.md](CURRENT_TASK-0.4.0-dev-plan-refresh-s6.md)。
- **本档由来**：2026-12-25 排查「只有手机 App 连不上云同步」耗时一整轮，根因是坚果云对**登录密码**返回 401，而界面从头到尾只说「连接失败，可重试」。底层 `webdav.js` 多数路径其实已抛出中文原因（「账号或应用密码错误」「响应超时」「网络不可达」），但 `cloud-sync.js` 的 `fail()` 用固定文字盖掉，等于把唯一线索扔了。TASK §4.2 已登记「云同步失败原因不可读」，本档立项。

## 本档范围

做：失败原因分档显示（凭据 / 权限 / 路径 / 服务端 / 超时 / 网络 / 未知），附一句下一步提示；保留最近一次失败的时间与原因，便于反馈时直接贴。

不做：不做错误日志环（多条滚动日志留给 R4）、不改端点选择与换线策略、不改上传/下载流程、不改备份格式与恢复链路、不新增网络请求。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S7-1 | 失败原因分类器 + 最近一次失败记录 | P1 | 新增 `js/services/storage/cloud-error.js`：`cloudError(msg, {status, code})` 统一错误对象；`describeCloudError(err)` 归出 `reason` / `hint` / `kind` / `status`；`recordCloudFailure()` / `readCloudFailure()` 把最近一次失败写 `localStorage`；`webdav.js` 的 401 / 403 / 404 / 5xx / 超时 throw 带上 `status` 或 `code` | 单测覆盖 401、403、404、5xx、超时、网络、未知七类输入，各归到正确 `kind` | 已完成 |
| S7-2 | 云同步页显示原因与上次失败 | P1 | `cloud-sync.js` 的 `fail()` 接收 `err`：折叠头保留短标题（「连接失败」/「上传失败」/「下载失败」），note 行显示「原因 + 下一步」，toast 显示「标题：原因」；`refreshStatus()` 无当前失败时，note 追加「上次失败 <时间>：<原因>」 | 故意填错密码点「测试连接」→ 显示「账号或应用密码错误」并指向应用密码；断网点测试 → 显示超时/网络不可达；恢复正确密码后 note 仍能看到上次失败记录 | 已完成 |

## 技术落点

- 新增 `js/services/storage/cloud-error.js`（纯函数，无 DOM / 无网络依赖，便于单测）。
- `js/services/storage/webdav.js`：`cloudError()` 替换若干 `new Error(...)`，只补 `status` / `code` 字段，错误文案沿用现状。
- `js/components/cloud-sync.js`：`fail(kind, title, err, retry)`；`renderState()` / `refreshStatus()` 的 note 文案改用 `reason + hint`。
- `sw.js`：缓存键 `-r35` → `-r36`。
- 新增 `tests/cloud-error-read.test.mjs`。

## 边界

- 不改端点候选顺序、超时数值、换线条件（4xx 不换线这一条已由真机验证过，别动）。
- 不改上传「临时文件 → 校验 → 删正式 → MOVE/回退 PUT」流程。
- 不改 `restoreBackup()` / `validateBackupPayload()` / `db.replaceAll()`。
- 不在设置页新增控件或折叠层结构，只改既有 `cloudStatusText` / `cloudDetail` 文案。
- 失败记录只保留最近一条，不做多条滚动，不落 IndexedDB。

## 明确不动（本档一行不改）

`js/services/storage/backup.js`、`js/services/storage/db.js`、`js/services/storage/sync-state.js`、`js/services/storage/vault.js`、`js/components/app-dialog.js`、`js/components/sheet-reader.js`、`js/components/plan.js`、`gp-lite/**`、`js/main.js`。

## 回归与发布口径

- 顺序：`npm run check` → `npm test` → `regress:ui`。
- 本批只改云同步相关文案与错误对象、未触 token / 断点 / 布局：按「纯服务层 + 文案」口径跑 `check` + `test` + 两组（360×900 + 320×720 × 深/浅）冒烟；脚本默认四组，直接全跑。
- 回归用独立 headless Edge（profile `%TEMP%\guitarshell\s7-edge`，记 PID），收尾按 PID 树结束，不按进程名通杀。
- 不构建 APK：出包等用户明确指令。不改版本号、不打 tag、不推 main。

## 执行记录

**S7-1**
- 新增 `js/services/storage/cloud-error.js`：`cloudError()` 统一带 `status` / `code`，`describeCloudError()` 归出 `auth / forbidden / missing / server / timeout / network / cancel / unknown` 八类，`recordCloudFailure()` / `readCloudFailure()` 只存最近一条（键 `gs_cloud_last_error`）。
- `webdav.js`：8 处 401、2 处 403、超时（`code: TIMEOUT`）、5xx、404、若干带 HTTP 状态码的 throw 改走 `cloudError()`；换线合并错误时透传最后一条的 `status` / `code`。文案与流程未动。
- `tests/cloud-error-read.test.mjs` 10 条全 PASS（七类输入 + 无 status 的老错误 + 取消 + 记录读写与坏数据）。
- 异常：无。

**S7-2**
- `cloud-sync.js`：`fail(kind, title, err, retry)` 走分类器；折叠头保留短标题，note 显示「原因。下一步」，toast 显示「标题：原因」；`refreshStatus()` 正常分支末尾追加「· 上次失败 <时间>：<原因>」；上传 / 下载成功后清记录。

- 浏览器实测（独立 profile，真实请求，账号 + 故意错密码点「测试连接」）：
  - 折叠头 `连接失败`；note `账号或应用密码错误。坚果云只认「应用密码」：网页版 → 安全设置 → 添加应用密码，不要填登录密码`。
  - 记录写入 `{"kind":"auth","action":"test","status":401,"endpoint":"本地代理"}`。
  - 点「关闭」后 note 变 `还没建立第一次同步 · 上次失败 12月26日 00:12：账号或应用密码错误`。
- `npm run check`：三规则全 0（新文件已登记进 `sw.js` 缓存清单，缓存键 `-r36`）。
- `npm test` 296/296（原 286 + 新增 10）。
- `regress:ui` 四组 0 failure；`EXCEPTION: Uncaught (in promise) @:9:58` 1 条为已知 Edge 内部噪声。
- 异常：首次 `check` 报「缓存清单缺少 `cloud-error.js`」，补进 `ASSETS_TO_CACHE` 后通过。

## 验收反馈（2026-12-26，用户网页端）

- 1「错密码显示账号或应用密码错误」通过；3「断网 / 超时显示超时、网络不可达」通过。
- 2「状态行显示上次失败」当场没看到：原实现里上传 / 下载成功会 `clearCloudFailure()`，只要第 2 步点的是「上传到云端」或「从云端恢复」，记录就被抹了。**改为成功不再清记录，只由下一次失败覆盖**；`refreshStatus()` 的「状态读取失败」分支也补上后缀。缓存键 `-r36` → `-r37`。
- 复验：错密码 → 不点关闭 → 直接换正确密码再测，显示「还没建立第一次同步 · 上次失败 12月26日 00:26：账号或应用密码错误」；刷新页面后记录仍在。`check` 三规则 0、`npm test` 296/296、`regress:ui` 四组 0 failure。

