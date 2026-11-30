# CURRENT_TASK — 0.1.30 dev：乐谱引擎实验入口（M5 只读冒烟）

> 状态：已实现并完成助手真机关键路径冒烟；用户已于 2026-11-30 验收。基于 `0.1.30` 稳定快照，直接在 `dev` 累积；不升正式版本号，不打 tag，不发 Release。
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)；发布清单：[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)。
> 上游实验计划：`docs/Sheet Music Engine/lab/gp-lite-plan.md`（本地实验区，gitignored；M1–M4 已通过，M5 本轮真机冒烟）。
> 本轮决策：0.1.31 暂不安排，集中完成 M5；本轮只验收手机竖屏，平板 / 横屏不作为验收项。

## 1. 一句话

在同一个 GuitarShell dev APK 内，增加一个只在 dev 构建出现的隐藏实验室入口；入口打开内置《晨光练习曲》的只读六线谱播放页，用来验证 M5 的 WebView 播放体验。

它不是第二个 App，不是正式功能，不是曲库导入，也不是编辑器。本轮只做 M5 接入与只读冒烟，不把 GP-lite 纳入 `0.1.x` 正式功能；`0.2.x` 是否产品化、如何产品化，另立任务决定。

## 2. 边界

| 项 | 结论 |
| --- | --- |
| 安装形态 | 同一个 `GuitarShell` App，包名仍是 `com.guitarshell`；不新增桌面图标，不出现两个 App |
| 构建形态 | 只做 `0.1.30-dev.<YYYYMMDD-HHmm>` dev APK；沿用同一套 keystore；`adb install -r` 覆盖安装 |
| 分支 | 直接堆在 `dev` 累积；不切独立功能分支；`main` 不动；0.1.31 暂不安排 |
| 入口 | 只在 dev 包的全局设置顶部独立「乐谱引擎（实验）」卡片出现；正式 `0.1.30` 不显示入口 |
| 页面 | 只打包一个 `222,815` 字节（约 218 KiB）的单文件静态页 `www/lab/gp-lite/player.html`；`editor.html` 不打进 dev 包 |
| 手机只读 | app 模式隐藏「编辑」和「打开 .gtm」；不提供源码编辑、导入、保存、导出或曲库写入 |
| 数据 | 不写曲库 IndexedDB，不新增 `.gtm` 卡片；只允许播放页自己的 `localStorage` 偏好 |
| 原生能力 | 不新增 Capacitor 配置、不新增权限、不写原生插件 |
| 网络 | 页面从 APK 本地加载，不走网络；不需要账号或服务器；飞行模式下可打开 |
| 验收设备 | 只验收手机竖屏（约 360–430 dp）；平板、横屏不作为本轮验收项 |
| 正式版 | 不修改 `0.1.30` tag / Release / 正式 APK；不预占 `0.1.31` 或 `0.2.x` 版本号 |

## 3. 交付物

### 3.1 dev APK

- 使用 `npm run apk:dev` 构建，产物在 `dist/dev/GuitarShell-dev-YYYYMMDD-HHmm-<commit7>[-dirty].apk`。
- `versionName` 为 `0.1.30-dev.<YYYYMMDD-HHmm>`，`versionCode` 保持 `140`。
- 包名 `com.guitarshell`；签名证书与正式版一致；覆盖安装后原有曲库、节拍器、调音器、练习记录和设置保留。
- 关于页显示 dev 构建标记，例如 `v0.1.30-dev.20261130-...`；正式包该标记为空。

### 3.2 隐藏实验室入口

- 位置：全局设置抽屉顶部独立 dev 卡片「乐谱引擎（实验）」。原方案放「关于」卡片；真机上设置下半区点击命中异常，入口收口到顶部，语义不变。
- 只在 `BUILD_STAMP` 非空时渲染整张卡片；正式包 `BUILD_STAMP` 为空，因此不显示。
- 入口使用 `<button>` 直接 `window.location.href` 导航，不依赖 `<a href>` 默认跳转；标签「打开只读播放页」。
- 点击后打开 APK 本地的 `lab/gp-lite/player.html?app=1&v=<BUILD_STAMP>`；页面内提供固定「返回 App」，这是硬要求。
- 系统返回键作为附加验收：真机上从播放页按返回可回到书架，未发现直接退出或无响应；仍按“页面按钮硬要求”执行。
- 不把「打开 .gtm」暴露给 dev 入口；M5 只播放内置样本。

### 3.3 只读播放页

- `www/lab/gp-lite/player.html`，单文件、自包含，`222,815` 字节（约 218 KiB）；不依赖远程字体、脚本或接口。
- 当前 `player.html` 的 `src="`、`<link href=`、`url(`、`fetch(`、`import(` 均为 0；唯一的内部链接是 `editor.html`，app 模式必须隐藏。
- 内置样本《晨光练习曲》：8 小节、4/4、84 BPM、C–G–Am–F 两遍；打开即显示，不弹出文件选择器。
- 默认音色为 C（锯齿 + 三角）；音色选择只作为播放页偏好，不扩成 SoundFont 或多轨音频架构。
- app 模式在任意宽度都隐藏「编辑」和「打开 .gtm」；dev APK 内不存在 `editor.html`。
- app 模式显示 `dev <BUILD_STAMP>`（页脚或状态区），用于确认加载的是当前 dev 包，不是旧缓存页面。
- 只读：不提供源码编辑、保存、导出、导入或曲库写入。

## 4. 播放页范围

本轮保留现有 `player.html` 的只读能力，不新增产品功能：

- 播放、暂停、继续。
- 播放线跟随；手动滚动后不被立即抢回，提供「回到播放位置」。
- 循环：沿用现有选段循环；含反复段时按现有规则禁用并提示，不在本轮重做循环语义。
- 降速：在现有速度范围内调整，光标与音频共用同一 tempo。
- 预备拍：可开关，按现有 1 / 2 小节规则数拍。
- 节拍器：独立开关。
- 解析 warnings 仍可见，不静默吞错。
- 手机竖屏、窄屏下页面不横向溢出，控制区可操作；具体视觉沿用现有实验室页面，不在本轮重做 UI 规范。
- 平板 / 横屏不纳入本轮验收；代码仍应避免出现会跳到 404 的编辑入口。

## 5. 技术落点与构建门禁

### 5.1 静态页来源

- 现有实验页在 `docs/Sheet Music Engine/lab/player.html`，由 `docs/Sheet Music Engine/lab/engine/pages/player.template.html` 经 `engine/proto/build-player.mjs` 重建；当前产物 `222,815` 字节。本轮把它落到可提交的单文件源 `lab/gp-lite/player.html`。
- `docs/Sheet Music Engine/` 是 gitignored 本地实验区，不能作为 APK 的提交源；可提交源统一放 `lab/gp-lite/`。
- `www/` 是 `scripts/build-www.mjs` 生成的打包目录且被 gitignore，不能把 `www/` 当源文件直接改。
- 只复制 `player.html` 一个文件到 `www/lab/gp-lite/player.html`；不复制 `editor.html`、`playground.html`、`bench/`、`songs/` 或测试文件。

### 5.2 构建门禁

- `scripts/build-www.mjs`：仅当 `GS_BUILD_STAMP` 非空（dev 构建）时，把 `lab/gp-lite/player.html` 复制到 `www/lab/gp-lite/player.html`；正式构建不复制 `lab`，正式 APK 不包含该页面。
- `sw.js`：`fetch` 开头对 `/lab/` 路径直接 bypass，不 `respondWith`，避免 SW 拦截本地资源；正式版其他路径行为不变。
- `js/main.js`：仅 dev + native shell 启动时注销旧 SW 并清 cache，避免 `index.html` / `settings.js` 命中旧缓存导致入口不出现；正式版不执行该清理。
- `js/components/settings.js`：用 `BUILD_STAMP` 控制设置顶部「乐谱引擎（实验）」卡片显隐；按钮指向 `./lab/gp-lite/player.html?app=1&v=${encodeURIComponent(BUILD_STAMP)}`，点击后显式导航。
- `docs/Sheet Music Engine/lab/engine/pages/player.template.html`：增加 `?app=1` 模式；隐藏「编辑」「打开 .gtm」，提供「返回 App」，显示 `dev <BUILD_STAMP>`；不改变桌面 lab 普通打开的行为。
- 不改 `capacitor.config`、`AndroidManifest.xml`、权限、原生插件或启动 Activity。
- 不修改 `package.json` / `js/services/version.js` / `android/app/build.gradle` 的稳定版本字段；`sw.js` 只加 `/lab/` bypass，不改 `APP_VERSION` / `CACHE_NAME`。
- 验收必须在飞行模式下打开页面，并确认页面显示的是当前 `BUILD_STAMP`，不是旧缓存页面。

### 5.3 数据边界

- 覆盖安装只新增 dev 入口和播放页偏好，例如 `gs-player-voice`、`gs-player-countin`；不打开或写入曲库 IndexedDB。
- 不新增乐谱卡片、标签、阅读进度、书签或练习记录；不触发备份 / 云同步。
- 卸载 App 才会清数据；仅覆盖安装正式 `0.1.30` 不丢数据。

## 6. 验收标准

### 6.1 构建与安装

- [x] `npm run check` 通过，版本仍为 `0.1.30`，不出现 `0.1.31` 或 `0.2.x` 版本字段。
- [x] `npm run apk:dev` 成功，生成 `dist/dev/GuitarShell-dev-20261130-1553-5ec5092-dirty.apk`。
- [x] `aapt` 校验：包名 `com.guitarshell`、`versionCode 140`、`versionName 0.1.30-dev.20261130-1553`。
- [x] `apksigner` 校验通过，证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- [x] `adb install -r` 覆盖安装成功；书架、节拍器、调音器、记录数据保留（真机仍显示 11 份乐谱 / 17 条练习）。
- [x] 设置顶部显示 dev 构建标记 `v0.1.30-dev.20261130-1553`。

### 6.2 入口与页面

- [x] dev 包全局设置顶部显示「乐谱引擎（实验）」卡片；正式 `0.1.30` 包不显示该入口（稳定 www 探针通过）。
- [x] 点击入口能打开本地 `lab/gp-lite/player.html?app=1&v=<BUILD_STAMP>`，不白屏、不崩溃、不请求网络。
- [x] 首屏显示《晨光练习曲》8 小节，不出现文件选择器。
- [x] 手机竖屏下没有「编辑」和「打开 .gtm」；dev APK 内没有 `editor.html`。
- [x] 页面无外部脚本 / 样式 / 字体请求；唯一内部 `editor.html` 链接在 app 模式不可见。
- [x] 页面显示最新 `dev 0.1.30-dev.20261130-1553`，与设置页 dev 标记一致；不是旧缓存页面。
- [x] 页面内「返回 App」可用（硬要求）；真机系统返回键也可回到书架。

### 6.3 播放与跟练

- [x] 播放、暂停、继续正常，播放线随播放推进并自动换小节。
- [x] 滚动跟随正常；手动滚动后不被立即抢回，「回到播放位置」可用。
- [ ] 循环能按现有选段规则工作；循环边界不吞音、不重复发声。
- [x] 降速至 50% 连续播放 10 秒，真机进度 `10.0 / 45.7 s`，对应 42 BPM；未发现调度缺口。
- [ ] 降速后音高不变；用户主观确认无明显漂移 / 变调，若发现按缺陷记录。
- [ ] 预备拍可开启 / 关闭，关闭后不数拍；节拍器可独立开关。
- [ ] 默认音色为 C（锯齿 + 三角），刷新后偏好保留；手机扬声器听感可接受。
- [ ] 连续播放整首样本无未捕获控制台错误；切后台再回来不崩溃。

### 6.4 边界回归

- [x] 覆盖安装前后曲库条目、练习记录、设置和标签不变；没有新增 `.gtm` 卡片。
- [ ] 播放页只写自己的 `localStorage` 偏好，没有写曲库 IndexedDB。
- [x] 没有新增权限、Capacitor 配置或原生插件。
- [ ] 用正式 `0.1.30` APK 覆盖安装后，入口消失、App 数据保留；正式 APK 不包含 `lab/gp-lite/player.html`。
- [x] 原四个 Tab 与既有功能无回归；本轮只跑 `npm run check`、390 宽浏览器探针与真机关键路径，不做全量回归。

### 6.5 设备范围

- [x] 只验收手机竖屏（约 360–430 dp）；平板、横屏不作为本轮验收项。
- [x] 记录设备型号、Android 版本、WebView 版本；真机 `23049RAD8C`，Android 13 / SDK 33，WebView `108.0.5359.128`。

## 7. 完成定义

- 以一台真机上的 dev APK 为准：能打开播放页、能播放、能滚动，且用户确认“这是同一个 App 里的只读实验入口”。
- 真机测试开始前明确告知用户“开始真机测试，请先别动设备”；结束后说明“真机测试结束，设备还给你”。
- 只有拿到用户对该 dev APK 的明确确认，才讨论 M6 第二样本或 `0.2.x` 产品化；本轮不自动进入下一阶段。
- 实现完成后在 `CHANGELOG.md` 的 `[Unreleased]` 下新增独立子段，不切版本段、不打 tag、不发 Release：
  - `### Dev 实验（不进入正式版）`
  - `- 乐谱引擎实验入口（M5 只读冒烟），仅 dev 构建可见。`
  - 切稳定版时该子段不随版本移入正式条目；0.2.x 正式化时再改写。
- 本次任务书与 `TASK.md` 的更新一并提交到 `dev`，作为本轮 dev 文档基线。

## 8. 不在本轮

- 不做第二个 App、第二个图标、独立播放器或独立安装包。
- 不做 `.gtm` 曲库导入、书架入口、阅读进度、书签、分享或云同步。
- 不做编辑器、不做 WYSIWYG、不打包 `editor.html`。
- 不做多轨、SoundFont、PDF / 图片转谱、Guitar Pro 解析。
- 不做原生插件、后台播放、通知栏控制或新权限。
- 不修改正式 `0.1.30` 的 Release、tag、APK 或线上页面。
- 不把“能在 WebView 冒烟”误当成“GP-lite 已正式集成”。
- 不安排 0.1.31；本轮集中 M5，后续版本节奏等 M5 结论再定。

## 9. 本轮决策记录

- 2026-11-30：`0.1.30` 已发布，M5 从该稳定快照进入 `dev`。
- 直接在 `dev` 累积，不切独立分支；`main` 不动；0.1.31 暂不安排。
- 只验收手机竖屏；平板 / 横屏不作为验收项。
- app 模式隐藏「编辑」「打开 .gtm」，只保留内置样本的只读播放。
- 入口最初放「设置 → 关于」；真机上设置下半区点击命中异常（关于卡与数据 / 云同步卡同样无响应），入口收口到设置顶部独立 dev 卡片，避免继续消耗在 WebView 命中问题上。正式版仍不显示。
- 入口由 `<a href>` 改为 `<button>` + 显式 `window.location.href`；顶部按钮真机点击可稳定进入播放页。
- 任务书收口：`sw.js` 对 `/lab/` 明确 bypass；dev + native 启动清旧 SW / cache；页面「返回 App」为硬要求，硬件返回作为附加验收；降速验收按 50% / 10 秒实际进度核对；CHANGELOG 使用独立 dev 子段。
- 本次 `CURRENT_TASK.md` 与 `TASK.md` 的更新提交到 `dev`。

## 10. 本轮实测记录（2026-11-30）

- 设备：`23049RAD8C`，Android 13 / SDK 33，WebView `108.0.5359.128`；adb 序列号 `ca14b16`。
- 构建：`dist/dev/GuitarShell-dev-20261130-1553-5ec5092-dirty.apk`，`4,783,265` 字节；`versionCode 140`、`versionName 0.1.30-dev.20261130-1553`；签名证书 SHA-256 未变。
- 入口：设置顶部「乐谱引擎（实验）」卡片可见；点击进入播放页，不再停留在设置页。
- 页面：首屏 8 小节、84 BPM、4/4；显示 `dev 0.1.30-dev.20261130-1553`；「编辑」「打开 .gtm」不可见。
- 播放：预备拍 `3/4` 起数；播放线走到第 6 小节并自动跟随；暂停 / 继续正常。
- 降速：选择 50% 后连续播放 10 秒，进度 `10.0 / 45.7 s`，与 100% 的 `22.9 s` 总长按 2 倍对应，等效 42 BPM。
- 手动接管：暂停后手动滚动出现「回到播放位置」，点击回到当前播放小节。
- 返回：页面「返回 App」回到书架；系统返回键同样回到书架，未退出 App。
- 未覆盖：循环边界、预备拍关闭、音色刷新保留、切后台再回、飞行模式、正式 APK 覆盖安装；这些不阻塞本轮 M5 WebView 冒烟，留给用户确认或下一轮。
- 浏览器探针：`probe-m5.mjs` 通过（含入口真实点击导航）；稳定 www 的 `probe-stable.mjs` 通过（实验卡隐藏、`www/lab` 不存在）。
