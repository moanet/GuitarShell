# 当前任务：0.2.x 练习连续性第二批 C（GP-lite 练习页常亮）

> 起始稳定版本：`0.2.0` · 分支：`dev` · 状态：已完成（2026-12-01，浏览器与真机均确认无问题）
>
> 目标版本：不预设；未实机验证的构建保持 dev。
>
> 前序任务书：[CURRENT_TASK-0.2.0-dev-services-split.md](CURRENT_TASK-0.2.0-dev-services-split.md)、[CURRENT_TASK-0.2.0-dev-gp-lite-practice-ab.md](CURRENT_TASK-0.2.0-dev-gp-lite-practice-ab.md)；A / B 交付见 `CHANGELOG.md` `[Unreleased]`。

## 1. 任务队列

| 梯队 | 编号 | 任务 | 判断 | 本轮 |
| --- | --- | --- | --- | --- |
| 第一 | A | 上次位置 | 已完成 | 否 |
| 第一 | B | 点小节循环 + 逐步加速 | 已完成 | 否 |
| 第二 | C | 常亮 | 练习页可见即常亮，复用 KeepAwake | 是 |
| 第二 | D | 练习记录 | 依赖现有打卡体系，先想清数据口径 | 否 |
| 第三 | E | 横屏 | 单独评估，不与常亮绑定 | 否 |
| 第三 | F | MIME | 先确认 V3-02b 已解决的范围，可能只剩兜底 | 否 |
| 第三 | G | 引导 | 一次性提示条，不做完整引导流程 | 否 |

## 2. 本轮目标

只做 GP-lite 练习页的屏幕常亮，不新增开关，不改阅读器、节拍器、调音器已有的常亮引用计数。

行为口径：

- GP-lite 播放器页面只要处于前台可见，就保持屏幕常亮；暂停看谱、调手型、看指法时也不熄屏。
- 切到后台立即释放；回到前台重新申请。
- 退出练习页、返回书架或页面被卸载时释放。
- 原生壳优先走现有 `KeepAwake` 插件；浏览器 / PWA 用 `navigator.wakeLock.request('screen')` 兜底。
- 申请失败不阻断打开、播放或记谱，只降级为系统默认熄屏。
- 不改变 A / B 的会话恢复、点小节循环、逐步加速行为。

## 3. 非目标

- 不加“常亮”开关、不写设置项、不做按播放状态区分的常亮策略。
- 不改 `js/services/app/wakelock.js` 的全局引用计数，也不改 reader / metronome / tuner 的 reason。
- 不改 Android `KeepAwakePlugin` 的 enable / disable 语义。
- 不做 D 练习记录、E 横屏、F MIME、G 引导。
- 不升版本号、不构建正式 APK、不发 Release；需要真机时另走 dev 包。

## 4. 代码落点

- `gp-lite/engine/proto/practice-wakelock.js`：新增独立常亮控制器，原生优先、Web 兜底，绑定 `visibilitychange` / `pagehide` / `pageshow`；支持依赖注入，便于 Node 测试。
- `gp-lite/engine/proto/build-player.mjs`：把 `practice-wakelock.js` 加入 `ORDER`，让播放器生成页内联。
- `gp-lite/engine/pages/player.template.html`：启动时调用 `startPracticeWakeLock()`；在 `window.__m1` 暴露 `wakeLock()` 供探针读取状态。
- `gp-lite/engine/tests/practice-continuity.test.mjs`：补 Web / 原生两条路径与可见性生命周期测试。
- `gp-lite/bench/probe-v4-01.mjs`：注入 Web Wake Lock stub，断言练习页加载即申请常亮。
- `gp-lite/player.html`：重新生成，随提交入库；`sw.js` 缓存清单不变。

## 5. 验收

### 行为

- 打开 GP-lite 练习页，页面可见时 `wakeLock()` 为 active，Web 端申请一次 `screen` 锁；原生壳走 `KeepAwake.enable`。
- 页面隐藏：释放当前锁；恢复可见：重新申请。
- `pagehide` / 退出练习页：释放；`pageshow` 从往返缓存恢复时重新申请。
- 原生插件不可用时回退 Web Wake Lock；两者都不可用时不报错、不阻断页面。
- 阅读器、节拍器、调音器的常亮行为不回退；GP-lite 退出后不残留常亮。

### 工程门禁

- `npm run check` 通过。
- `npm run build:gp-lite` 通过，`gp-lite/player.html` 与 `editor.html` 重新生成。
- `npm run www` 通过。
- 逐个运行 `gp-lite/engine/tests/*.test.mjs`，14 个脚本全部通过。
- `probe-v4-01.mjs` 通过，包含常亮申请断言。
- `CHANGELOG.md` 的 `[Unreleased]` 增加 C 条目后再提交。
- `git status` 只包含本批改动；`docs/history/` 仍保持本地不入库。

### 实际验收（2026-12-01）

- 单元测试：`practice-continuity.test.mjs` 15 条通过，其中新增 2 条常亮测试：
  - Web 路径：可见申请、隐藏释放、回前台重新申请、`pagehide` 后释放。
  - 原生路径：优先调用 `KeepAwake.enable`，退出调用 `disable`，不触发 Web 申请。
- 浏览器探针：`probe-v4-01.mjs` 10 项通过；首项断言练习页加载后 `active=true`、`mode=web`、`requests=1`，全程 0 个控制台 / 运行时错误。
- 门禁：`npm run check` 通过（`v0.2.0`，42 个 JS 文件，SW 缓存与版本一致）；14 个测试脚本全部通过；`npm run build:gp-lite` 成功（player 23 模块 / `306,015` 字节，editor 19 模块 / `227,879` 字节）；`npm run www` 通过。
- 真机：用户于 2026-12-01 复验常亮无问题；Android 原生路径按现有 `KeepAwakePlugin` 接入，构建保持 dev。

## 6. 风险

- **WebView 生命周期**：`pagehide` 时页面可能很快销毁，原生 `disable` 是异步调用；即使调用未完成，`FLAG_KEEP_SCREEN_ON` 也只在当前窗口可见时生效，切后台不会持续耗电。
- **全局插件竞争**：GP-lite 是独立页面，与主应用共用同一个 KeepAwake 窗口标志；页面跳转时旧页会先释放，新页再申请，避免残留。
- **Web 锁自动释放**：浏览器在页面隐藏时会自行释放 `wakeLock`；模块监听 `release` 并在仍应常亮时补申请，避免恢复可见后无锁。
- **平台差异**：部分 WebView 不支持 Screen Wake Lock；失败只降级，不阻断练习。
- **重复逻辑**：GP-lite 不能依赖主应用模块，常亮策略在 `practice-wakelock.js` 内独立实现；后续如抽共享模块，需同时保证生成页可内联。

## 7. 完成定义

- 练习页可见即常亮，隐藏 / 退出释放，回前台恢复。
- 原生与 Web 两条路径都有测试或探针覆盖；不再改动 A / B 行为。
- `CHANGELOG.md` 已记录 C；`CURRENT_TASK.md` 状态改为“已完成”，含浏览器与真机确认。
- 提交并推送 `dev`；版本号、正式 APK、Release 均不在本批处理。
