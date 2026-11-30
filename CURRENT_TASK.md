# CURRENT_TASK — 0.1.30 dev：乐谱引擎实验入口（M5 只读冒烟）

> 状态：已立项，待实现。基于 `0.1.30` 稳定快照，直接在 `dev` 累积；不升正式版本号，不打 tag，不发 Release。
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)；发布清单：[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)。
> 上游实验计划：`docs/Sheet Music Engine/lab/gp-lite-plan.md`（本地实验区，gitignored；M1–M4 已通过，M5 未做）。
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
| 入口 | 只在 dev 包的「设置 → 关于」出现；标签固定为「乐谱引擎（实验）」；正式 `0.1.30` 不显示入口 |
| 页面 | 只打包一个约 205 KB 的单文件静态页 `www/lab/gp-lite/player.html`；`editor.html` 不打进 dev 包 |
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

- 位置：全局设置抽屉 → 「关于」卡片。
- 只在 `BUILD_STAMP` 非空时渲染；正式包 `BUILD_STAMP` 为空，因此不显示。
- 入口样式沿用「关于」卡现有动作行 / dev link 语法，不新增第五个 Tab、不加入主页面书架。
- 点击后打开 APK 本地的 `lab/gp-lite/player.html?app=1`；页面内提供固定「返回 App」，系统返回键也应力求回到进入前页面。
- 不把「打开 .gtm」暴露给 dev 入口；M5 只播放内置样本。

### 3.3 只读播放页

- `www/lab/gp-lite/player.html`，单文件、自包含，约 205 KB；不依赖远程字体、脚本或接口。
- 内置样本《晨光练习曲》：8 小节、4/4、84 BPM、C–G–Am–F 两遍；打开即显示，不弹出文件选择器。
- 默认音色为 C（锯齿 + 三角）；音色选择只作为播放页偏好，不扩成 SoundFont 或多轨音频架构。
- app 模式在任意宽度都隐藏「编辑」和「打开 .gtm」；dev APK 内不存在 `editor.html`。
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

- 现有实验页在 `docs/Sheet Music Engine/lab/player.html`，当前约 205 KB；本轮把它落到可提交的单文件源 `lab/gp-lite/player.html`。
- `docs/Sheet Music Engine/` 是 gitignored 本地实验区，不能作为 APK 的提交源；可提交源统一放 `lab/gp-lite/`。
- `www/` 是 `scripts/build-www.mjs` 生成的打包目录且被 gitignore，不能把 `www/` 当源文件直接改。
- 只复制 `player.html` 一个文件到 `www/lab/gp-lite/player.html`；不复制 `editor.html`、`playground.html`、`bench/`、`songs/` 或测试文件。

### 5.2 构建门禁

- `scripts/build-www.mjs`：仅当 `GS_BUILD_STAMP` 非空（dev 构建）时，把 `lab/gp-lite/player.html` 复制到 `www/lab/gp-lite/player.html`；正式构建不复制 `lab`，正式 APK 不包含该页面。
- `js/components/settings.js`：用 `BUILD_STAMP` 控制「乐谱引擎（实验）」入口显隐；链接指向 `./lab/gp-lite/player.html?app=1`。
- `lab/engine/pages/player.template.html`：增加 `?app=1` 模式；隐藏「编辑」「打开 .gtm」，提供「返回 App」；不改变桌面 lab 普通打开的行为。
- 不改 `capacitor.config`、`AndroidManifest.xml`、权限、原生插件或启动 Activity。
- 不修改 `package.json` / `js/services/version.js` / `sw.js` / `android/app/build.gradle` 的稳定版本字段。
- 如 Service Worker 拦截该本地路径，dev 构建需绕过；验收以飞行模式下能打开页面为准。

### 5.3 数据边界

- 覆盖安装只新增 dev 入口和播放页偏好，例如 `gs-player-voice`、`gs-player-countin`；不打开或写入曲库 IndexedDB。
- 不新增乐谱卡片、标签、阅读进度、书签或练习记录；不触发备份 / 云同步。
- 卸载 App 才会清数据；仅覆盖安装正式 `0.1.30` 不丢数据。

## 6. 验收标准

### 6.1 构建与安装

- [ ] `npm run check` 通过，版本仍为 `0.1.30`，不出现 `0.1.31` 或 `0.2.x` 版本字段。
- [ ] `npm run apk:dev` 成功，生成 `dist/dev/GuitarShell-dev-*.apk`。
- [ ] `aapt` 校验：包名 `com.guitarshell`、`versionCode 140`、`versionName 0.1.30-dev.<时间戳>`。
- [ ] `apksigner` 校验通过，证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- [ ] `adb install -r` 覆盖安装成功；桌面仍只有一个 Guitar Shell 图标；书架、节拍器、调音器、记录数据保留。
- [ ] 关于页显示 dev 构建标记。

### 6.2 入口与页面

- [ ] dev 包「设置 → 关于」显示「乐谱引擎（实验）」；正式 `0.1.30` 包不显示该入口。
- [ ] 点击入口能打开本地 `lab/gp-lite/player.html?app=1`，不白屏、不崩溃、不请求网络。
- [ ] 首屏显示《晨光练习曲》8 小节，不出现文件选择器。
- [ ] 手机竖屏下没有「编辑」和「打开 .gtm」；dev APK 内没有 `editor.html`。
- [ ] 页面内「返回 App」可用；系统返回键应回到进入前页面，不直接退出 App。

### 6.3 播放与跟练

- [ ] 播放、暂停、继续正常，播放线从头走到尾。
- [ ] 滚动跟随正常；手动滚动后不被立即抢回，「回到播放位置」可用。
- [ ] 循环能按现有选段规则工作；循环边界不吞音、不重复发声。
- [ ] 降速后光标与音频同步，不出现明显变调或漂移。
- [ ] 预备拍可开启 / 关闭，关闭后不数拍；节拍器可独立开关。
- [ ] 默认音色为 C（锯齿 + 三角），刷新后偏好保留；手机扬声器听感可接受。
- [ ] 连续播放整首样本无未捕获控制台错误；切后台再回来不崩溃。

### 6.4 边界回归

- [ ] 覆盖安装前后曲库条目、练习记录、设置和标签不变；没有新增 `.gtm` 卡片。
- [ ] 播放页只写自己的 `localStorage` 偏好，没有写曲库 IndexedDB。
- [ ] 没有新增权限、Capacitor 配置或原生插件。
- [ ] 用正式 `0.1.30` APK 覆盖安装后，入口消失、App 数据保留；正式 APK 不包含 `lab/gp-lite/player.html`。
- [ ] 原四个 Tab 与既有功能无回归；本轮只跑 `npm run check` 加一条 360×900 / deep 冒烟，不做全量回归。

### 6.5 设备范围

- [ ] 只验收手机竖屏（约 360–430 dp）；平板、横屏不作为本轮验收项。
- [ ] 记录设备型号、Android 版本、WebView 版本；本轮已知测试机为 Android 13 / WebView 108.0.5359.128。

## 7. 完成定义

- 以一台真机上的 dev APK 为准：能打开播放页、能播放、能滚动，且用户确认“这是同一个 App 里的只读实验入口”。
- 真机测试开始前明确告知用户“开始真机测试，请先别动设备”；结束后说明“真机测试结束，设备还给你”。
- 只有拿到用户对该 dev APK 的明确确认，才讨论 M6 第二样本或 `0.2.x` 产品化；本轮不自动进入下一阶段。
- 实现完成后在 `CHANGELOG.md` 的 `[Unreleased]` 增加一条 dev-only 实验入口记录，注明不进入正式版；不切版本段、不打 tag、不发 Release。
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
- 入口放「设置 → 关于」，仅 dev 构建显示；正式版不可见。
- 本次 `CURRENT_TASK.md` 与 `TASK.md` 的更新提交到 `dev`。
