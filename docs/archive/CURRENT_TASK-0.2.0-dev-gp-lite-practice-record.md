# 当前任务：0.2.x 练习连续性第二批 D（GP-lite 手动补记练习）

> 起始稳定版本：`0.2.0` · 分支：`dev` · 状态：暂缓（2026-12-01，代码与浏览器探针通过；真机因暂无 60 秒以上可播放谱面跳过，待补）
>
> 目标版本：不预设；未实机验证的构建保持 dev。
>
> 前序任务书：[A / B 上次位置与小节循环](CURRENT_TASK-0.2.0-dev-gp-lite-practice-ab.md)、[C 常亮](CURRENT_TASK-0.2.0-dev-gp-lite-wakelock.md)。

## 1. 本轮目标

把 GP-lite 的实际播放时长接入现有练习记录，但不自动写库：

- 在播放器“更多”面板增加「记录本次练习」按钮。
- 只有用户主动点击才生成记录；不自动记录、不在退出时弹确认。
- 记录时长只累计实际播放状态：播放开始计时，暂停、停止、切后台、页面隐藏即停止；预备拍包含在播放状态内。
- 每次进入播放器最多记录一条；保存后按钮变为「已记录本次」，本次页面会话不再重复写入。
- 播放不足 60 秒不写记录，状态栏提示「满 1 分钟后再记录」。
- 记录先写入待同步队列，返回主应用时由主应用统一落 IndexedDB；生成页不直接操作数据库。
- 记录写入成功后出现在现有练习记录页，名称形如 `GP-lite · 曲名`，不带“自动”徽标。

## 2. 数据口径

记录字段：

```json
{
  "name": "GP-lite · 曲名",
  "source": "gp-lite",
  "mode": "practice",
  "auto": false,
  "minutes": 5,
  "durationSec": 312,
  "bpm": 100,
  "bpmStart": 84,
  "bpmEnd": 100,
  "scoreId": "…",
  "scoreName": "原文件名.gtm",
  "createdAt": 0
}
```

- `durationSec`：实际播放累计秒数，四舍五入；`minutes` 按 `max(1, round(durationSec / 60))` 计算，用于现有统计。
- `bpmStart`：本次首次进入播放时的 BPM；`bpmEnd`：保存时的 BPM；`bpm`：两者与播放中出现过的最大值取最大。
- `createdAt`：用户点击记录的时间；主应用落库时保留，不用同步时间覆盖。
- `scoreId` / `scoreName`：沿用当前曲目信息；没有 `scoreId` 时留空字符串。
- 不写入循环 / 加速配置到记录主字段；现有记录页不展示，避免扩大本轮范围。

队列：

- `localStorage['gs-gp-lite-practice-queue-v1']`，数组，最多 50 条；写入失败不阻断播放。
- 主应用启动与 `pageshow` 时消费队列：逐条 `dbService.addLog`，成功后从队列移除，失败保留待下次。
- 主应用消费后广播 `log-updated`，练习记录页刷新。

## 3. 非目标

- 不自动记录，不在退出时弹确认，不新增练习记录 Tab 或完整表单。
- 不合并同曲同天记录；每次手动保存各成一条。
- 不改节拍器、阅读器已有自动记录逻辑。
- 不做练习记录按曲目下钻、不做 GP-lite 记录详情页。
- 不升版本号、不构建正式 APK、不发 Release。

## 4. 代码落点

- `gp-lite/engine/proto/practice-record.js`：播放计时器、记录归一化、待同步队列写入；纯函数可测。
- `gp-lite/engine/proto/build-player.mjs`：加入 `ORDER`。
- `gp-lite/engine/pages/player.template.html`：更多面板按钮、播放状态钩子、BPM 记录、点击保存与状态提示；`__m1` 增加探针读取入口。
- `js/services/storage/practice-record-queue.js`：主应用消费队列，逐条落库；失败保留。
- `js/services/storage/db.js`：`addLog` 保留调用方传入的 `createdAt`，让补记时间不被同步时间覆盖。
- `js/main.js`：启动与 `pageshow` 消费队列，广播 `log-updated`。
- `sw.js`：缓存新增的 `practice-record-queue.js`。
- `gp-lite/engine/tests/practice-record.test.mjs`：计时、归一化、队列、消费测试。
- `gp-lite/bench/probe-v4-01.mjs`：补“按钮存在 / 不足 1 分钟不写 / 满 1 分钟入队”断言。

## 5. 验收

- 进入 GP-lite，更多面板出现「记录本次练习」；未播放或不足 60 秒点击不产生记录，状态栏给出提示。
- 播放满 60 秒后点击，按钮变「已记录本次」并禁用；返回主应用后练习记录页出现一条 `GP-lite · 曲名`，时长与本次实际播放一致，无“自动”徽标。
- 暂停期间不计时；切后台 / 页面隐藏期间不计时；继续播放后累计。
- 同一页面会话重复点击不产生第二条；重新进入 GP-lite 可再记录一次，形成独立记录。
- 主应用启动或从往返缓存恢复时消费队列；消费失败保留，不丢记录。
- 原有手动打卡、节拍器自动记录、阅读器记录不受影响。
- `npm run check`、`npm run build:gp-lite`、`npm run www` 通过；15 个测试脚本与专项探针通过。

## 6. 风险

- **计时边界**：播放、暂停、停止、切后台必须成对切换；预备拍计入播放状态，若用户要求更严格可后续再扣。
- **队列重复消费**：主应用启动和 `pageshow` 可能同时触发；消费函数需串行化或先取后删，避免同一条写两次。
- **时间字段**：`dbService.addLog` 已改为优先保留调用方 `createdAt`；仍需在真机确认补记日期按点击时间显示。
- **生成页隔离**：GP-lite 不直接依赖 `dbService`，只写 localStorage；队列格式变更需主应用与生成页同步。
- **缓存清单**：新增 `practice-record-queue.js` 必须加入 `sw.js`，否则离线启动主应用时 import 失败。

## 7. 完成定义

- 手动补记按钮、实际播放计时、单会话限一条、待同步队列与主应用落库全部可用。
- 数据口径按 §2 执行，不污染现有自动记录。
- `CHANGELOG.md` 已记录 D；`CURRENT_TASK.md` 状态改为“已完成”并记录实际验收。
- 提交并推送 `dev`；版本号、正式 APK、Release 均不在本批处理。

## 8. 实施记录（2026-12-01）

- 门禁：`npm run check` 通过（43 个 JS，SW 缓存与版本一致）；15 个测试脚本全绿，其中新增 `practice-record.test.mjs` 9 条，`practice-continuity.test.mjs` 15 条。
- 构建：`npm run build:gp-lite` 与 `npm run www` 通过；`player.html` 24 模块 / `313,829` 字节，`editor.html` 19 模块 / `227,879` 字节。
- 浏览器：`probe-v4-01.mjs` 在 390×900 与 360×900 均 15 项断言通过、0 个控制台错误；覆盖按钮存在、不足 1 分钟不写、满 1 分钟入队、单会话不重复，以及原有位置 / 循环 / 加速。
- 截图：390×900 更多面板“记录”区正常，按钮未挤压循环与编辑区。
- 待真机：从练习页记录一条满 1 分钟的实际播放，返回练习记录页确认名称、时长、BPM 与无“自动”徽标；再确认不足 1 分钟不写、重复点击不写第二条。
- 真机暂缓（2026-12-01）：设备上暂无 60 秒以上可播放谱面，用户决定先跳过真机验收，转 E；D 保持 dev，不标完成。
