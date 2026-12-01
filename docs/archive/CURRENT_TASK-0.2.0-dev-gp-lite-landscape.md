# 当前任务：0.2.x 练习连续性第三批 E（GP-lite 横屏）

> 起始稳定版本：`0.2.0` · 分支：`dev` · 状态：已完成（2026-12-01，真机通过）
>
> 目标版本：不预设；未实机验证的构建保持 dev。
>
> 前序任务书：[A / B 上次位置与小节循环](docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-practice-ab.md)、[C 常亮](docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-wakelock.md)、[D 手动补记（真机暂缓）](docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-practice-record.md)。

## 1. 本轮目标

只给 GP-lite 播放页开横屏，主应用仍保持竖屏锁定：

- 进入 GP-lite 后，页面跟随系统旋转；用户把设备横放时才进入横屏，不自动强制旋转。
- 返回主应用、页面隐藏、关闭页面时恢复竖屏；横屏状态不能带回书架、阅读器、节拍器、调音器或练习记录页。
- 横屏下压缩顶部信息与播放控制，六线谱利用横向空间；竖屏布局保持现状。
- 不新增横屏按钮，不做平板专属布局，不改 PWA `manifest.json` 的 `portrait` 锁定。

## 2. 行为口径

- **主应用**：继续 `android:screenOrientation="portrait"`，不跟随系统旋转。
- **GP-lite 播放页**：进入后把 Activity 的 requestedOrientation 设为 `USER`，允许系统按用户旋转设置切横屏；退出设回 `PORTRAIT`。
- **页面隐藏**：切后台时恢复竖屏；回到 GP-lite 且仍可见时重新允许旋转，避免主应用在后台被横屏状态影响。
- **系统自动旋转关闭**：保持竖屏，不强制；用户需要横屏时自行打开系统自动旋转。
- **Web / 桌面**：不调用强制方向 API；仅让现有响应式布局适配横屏窗口，浏览器窗口变宽后按横屏规则渲染。

## 3. 非目标

- 不做主应用、书架、阅读器、节拍器、调音器、练习记录页的横屏布局。
- 不做编辑器横屏，不开放 iPad / 平板专属分栏。
- 不做「横屏」按钮或页内旋转开关。
- 不改 PWA manifest 的 `orientation`，不改 Android 启动页与系统栏主题。
- 不升版本号、不构建正式 APK、不发 Release。

## 4. 代码落点

- `android/app/src/main/java/com/guitarshell/OrientationPlugin.java`：新增轻量方向插件，提供 `set({ mode })`；`user` / `portrait` 两档，主线程调用 `setRequestedOrientation`。
- `android/app/src/main/java/com/guitarshell/MainActivity.java`：注册 `OrientationPlugin`。
- `gp-lite/engine/proto/practice-orientation.js`：页面侧方向会话；优先调用原生插件，Web 下不强制、不报错。
- `gp-lite/engine/proto/build-player.mjs`：加入模块顺序。
- `gp-lite/engine/pages/player.template.html`：
  - 进入 GP-lite（`APP_MODE`）请求 `user`，退出 / `pagehide` / 页面隐藏请求 `portrait`。
  - 横屏 `currentWidth()` 上限从 760 放宽，让六线谱吃满可用宽度。
  - 增加 `orientation: landscape` 且低高度的紧凑样式；竖屏规则不变。
  - `__m1` 暴露方向会话只读状态，供探针断言。
- `gp-lite/player.html`：重新构建生成。
- `gp-lite/engine/tests/practice-orientation.test.mjs`：原生插件调用、Web 降级、无插件不抛错。
- `gp-lite/bench/probe-v4-01.mjs`：补横屏尺寸、无横向溢出、退出恢复调用等断言。
- `sw.js`：本页为生成页，不新增静态 import；如新增主应用文件再核对缓存。

## 5. 验收

- 真机 `ca14b16`：打开 GP-lite，系统自动旋转开启时横放设备进入横屏；页面无横向滚动，谱面/控制条不被裁切。
- 横屏返回主应用后书架保持竖屏；再进 GP-lite 可再次横屏，不残留方向锁。
- GP-lite 切后台再回来，方向状态正确；主应用在后台不被横屏状态影响。
- 系统自动旋转关闭时，GP-lite 保持竖屏，不强制翻转。
- 浏览器 `900×390`、`844×390`、`667×375` 横屏窗口无横向溢出，控制条不压住谱面；`360×900` 竖屏布局与现有探针一致。
- 横屏下六线谱宽度上限放宽，长谱每行小节数增加，播放/暂停/循环/加速/记录入口不回退。
- `npm run check`、`npm run build:gp-lite`、`npm run www` 通过；新增方向测试与现有 15 个测试脚本通过。
- `git status` 只包含本批改动；提交并推送 `dev`。

## 6. 风险

- **方向泄漏**：Activity 是单例，GP-lite 与主应用共用；退出、`pagehide`、切后台都必须恢复 `portrait`，否则书架会横屏。
- **系统设置差异**：`USER` 尊重系统自动旋转；自动旋转关闭时不会横屏，这是预期，不做强制。
- **WebView 旋转重建**：Activity 声明了 `configChanges=orientation|screenSize`，旋转不重建；页面 `resize` 会重新排版并保留 tick，但真机仍需确认播放不中断。
- **宽度上限**：横屏放宽后长谱每行小节数增加，需检查谱面密度、播放线定位与滚动跟随没有回退。
- **插件生命周期**：原生插件调用是异步的，页面退出时可能来不及完成；`pagehide` 只做尽力恢复，主应用启动时也应以竖屏为准。
- **Web 端**：浏览器/PWA 不强制锁方向，横屏仅由窗口尺寸触发；PWA manifest 仍锁竖屏，不把网页横屏当成 App 行为。

## 7. 完成定义

- GP-lite 横屏可用，主应用竖屏锁定不破。
- 横竖屏切换后播放位置、循环、加速、记录入口均保持。
- `CHANGELOG.md` 的 `[Unreleased]` 已记录 E；`CURRENT_TASK.md` 状态改为“已完成”并写实际验收。
- 提交并推送 `dev`；版本号、正式 APK、Release 均不在本批处理。

## 8. 实施记录（2026-12-01）

**代码**

- 新增 `OrientationPlugin.java`，注册到 `MainActivity`；`set({ mode })` 只开放 `user` / `portrait`，在 UI 线程调用 `setRequestedOrientation`。
- 新增 `practice-orientation.js`：App 模式调用原生插件，Web / 桌面安静跳过；插件缺失或失败时不阻塞页面。
- `player.template.html` 接入方向会话：进入请求 `user`，返回、`pagehide`、页面隐藏请求 `portrait`；可见时重新请求 `user`。
- 横屏 `currentWidth()` 上限从 760 放宽到 1200；新增 `@media (orientation: landscape) and (max-height: 520px)` 紧凑布局，压缩顶部信息、控制条与更多面板，竖屏规则未改。
- `sw.js` 无需新增条目；`gp-lite/player.html` 已重新生成，25 模块 / 317,932 字节。

**门禁与浏览器**

- `npm run check` 通过：v0.2.0，43 个 JS 文件，SW 缓存与版本一致。
- `npm run build:gp-lite` / `npm run www` 通过；`editor.html` 19 模块 / 227,879 字节。
- 16 个 GP-lite 测试脚本全部通过，含新增 `practice-orientation.test.mjs` 5 条。
- `probe-v4-01.mjs` 增加“浏览器不强制方向、横竖屏均无横向溢出”断言；在 `900×390`、`844×390`、`667×375`、`360×900` 四组尺寸均 16 项通过、0 控制台 / 运行时错误；A/B/C/D 的位置、循环、加速、常亮、记录入口断言未回退。

**原生与真机**

- `npm run apk:dev` 通过，Gradle 编译 `OrientationPlugin.java` 成功；测试包 `GuitarShell-dev-20261201-1954-76fbb6a-dirty.apk` 已安装到 `ca14b16`。
- 提交后干净构建 `GuitarShell-dev-20261201-2006-b61be0e.apk`（`4,872,261` 字节，SHA-256 `5F6383C652E3FFD658D31504F07ABA4056C5ACCAAF3A5FF6896DEB5D40A08965`），已安装并确认顶栏 `dev 2006`；该包对应功能提交 `b61be0e`，后续仅文档提交不改变 APK。
- 系统自动旋转开启，把窗口旋转到 90°：GP-lite 进入横屏，顶部信息与控制条压缩，8 小节谱面从竖屏每行 1 小节变为每行 2 小节；无横向滚动，谱面与按钮未裁切。左侧保留系统挖孔安全区，内容未进入该区域。
- 点「返回」：旋转回到 0°，书架恢复竖屏；重新进入同一谱面再次横屏，方向锁未残留。
- 按 Home 切后台：旋转回到 0°；从最近任务回到 App，GP-lite 恢复 90° 横屏，播放位置仍在 2.7 s。
- 关闭系统自动旋转、用户旋转为 0：GP-lite 保持竖屏，未强制翻转，符合口径。
- 横屏按 Android 返回键：回到书架并恢复竖屏。
- 测试后已把设备 `accelerometer_rotation` 恢复为 1、`user_rotation` 恢复为 0，并解除 rotation lock。

**未覆盖**

- 横屏由系统 rotation lock 模拟设备横放，未手持转动机身；`USER` 方向请求、Activity 旋转、页面重排与返回恢复路径均已验证。
- 本轮不验证平板、编辑器横屏、PWA 横屏锁；PWA `manifest.json` 仍为 `portrait`。
