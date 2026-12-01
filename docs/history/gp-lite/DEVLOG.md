# GP-lite 开发日志（DEVLOG）

> 2026-12-01 迁移：GP-lite 已从 `lab/gp-lite/` 迁入正式目录 `gp-lite/`。本文中的 `lab/gp-lite` 为历史路径记录；当前源码、模板、构建和探针以 [`gp-lite/`](../../../gp-lite/) 为准。

> 用途：记录 GP-lite 的开发流水、验收结果和正式版发布参考。
> 边界：这不是版本发布记录；正式版的变更仍以 [CHANGELOG.md](../../../CHANGELOG.md) 为准。
> 相关：[GP-lite 总规划](gp-lite-plan.md) · [当前任务书](../../../CURRENT_TASK.md) · [历史任务书](../../archive/)
> 最后更新：2026-12-01（V3-05 正式入口与格式，探针 / 真机通过）

> 发版时先看「发布参考」，把用户可见变化写回 `CHANGELOG` 的「新增 / 修复 / 变更」；探针、APK 和真机细节留在本文件。

## 发布参考

### 0.2.0 发布收口（2026-12-01）

- 定位：GP-lite 从实验模块转为正式功能，源码固定为 `gp-lite/`；`lab/` 只留后续实验规则。
- 版本：`0.2.0` / `versionCode 141`；上一稳定版 `0.1.30` / `140`。
- 构建：稳定 / dev 都生成 `gp-lite/player.html`、`editor.html` 并复制到 `www/gp-lite/`；`sw.js` 缓存两页，正式包可离线打开。
- 本版内容：V2-00 至 V2-04 与 V3-01 至 V3-06 的用户可见能力合并；Release notes 只按 `0.1.30` 基线写「新增 / 变更」。
- 正式 APK：`dist/GuitarShell-0.2.0.apk`，4,857,060 字节，SHA-256 `83594AA605588F2071EA6AF22CBE4ADA782C59EA701343BE1634EC841B8BB7BE`；`versionName 0.2.0` / `versionCode 141`，签名证书与 `0.1.30` 一致。
- 真机 `ca14b16`：书架 `GT` / `CHO` 角标、`.gtm` / `.cho` 直达练习、播放 / 暂停 / 页面跟随、BPM、变调夹、返回键、断网启动与打开均通过。
- 发布：GitHub Release `v0.2.0`（ID `464439176`，2026-12-01），asset `GuitarShell-0.2.0.apk`（asset ID `816369103`）；tag 指向 `4a94c2d692d479a0f3c45596278dca6391c99852`。GP-lite V3 转正收口。

### 已知未决 / 风险

- `probe-v2-03` 的「960 播放必须滚动」旧断言在 V3-06 紧凑排版后不再成立：8 行 `.cho` 在 960×900 内已完整显示，`scrollTop=0`；V3-06 长谱滚动、V2-04 和弦高亮与真机 120 小节长谱均通过。
- `.cho` 暂停后复位截图 `v3-04-15-cho-reset.png` 显示页面回到开头；`probe-v3-04` 未复现，暂不阻塞。
- 390 宽真机 meta 已收为单行芯片，控制条仍可能因状态文字换成两行（V3-06 实测三段合计约 141 CSS px，低于 180 上限）。
- V3-06 真机 release 包未开 WebView 调试，`#viewer` / 三段高度由截图按 density 换算，不是 `clientHeight` 直读。
- App 仍固定竖屏；横屏连续性目前只在 Web / 桌面验收。

### 明确不做

- V2-05「ChordPro 转 `.gtm`」。
- 完整移调；V3-03 只做播放音高偏移。
- 播放中无暂停热改 BPM、独立滚动速度、连续平滑滚动。
- PDF / 图片 OMR、Guitar Pro / MusicXML 解析、多轨、WYSIWYG 拖音符。

### 验证锚点

- V3-06 `probe-v3-06` 37 项；V3-04 `probe-v3-04` 25 项；V3-03 20 项；V3-02c 18 项；V3-02b 16 项；V3-01a 14 项；V3-05 新探针覆盖格式识别 / 卡片直达 / 二级入口 / App 模式隐藏打开入口；`npm run check` 通过。
- 真机 `ca14b16` / Android 13 / `23049RAD8C` / WebView 108；V3-06 dev 包 `GuitarShell-dev-20261201-1431-006c22d.apk`（`0.1.30-dev.20261201-1431` / `versionCode 140`）；V3-05 最终 dev 包 `GuitarShell-dev-20261201-1403-8c25543.apk`。
- 复核入口：[CURRENT_TASK.md](../../../CURRENT_TASK.md) §7、[gp-lite-plan.md](gp-lite-plan.md) §11。

## 开发流水（原始顺序）
- 乐谱引擎实验入口（M5 只读冒烟），仅 dev 构建可见；入口放全局设置顶部独立卡片，点击进入内置《晨光练习曲》只读播放页。
- 真机关键路径通过：入口 → 播放 → 50% 降速 10 秒（等效 42 BPM）→ 手动滚动 → 返回 App；系统返回键也可回到书架。
- M6 第二样本《暮色分解练习》：8 小节、92 BPM、前四小节反复，Em–C–G–D / Am–C–G–D，全曲分解单音；不改播放器代码，验证反复、跨反复循环禁用与第一首回归。
- M8 文本六线谱导入：`editor.html` 顶部新增“导入文本”，支持完整 `.gtm` 原样通过，或六行 `e|`…`E|`（可带和弦行和 `L:` 歌词）补头后直接预览；暂不接 ChordPro / Guitar Pro / MusicXML / 曲库。
- M8 测试样谱：`lab/gp-lite/samples/test-4bars.gtm`、`test-8bars-lyrics.gtm`、`test-8bars-arpeggio.gtm` 已保存，覆盖 4 小节、8 小节带歌词、8 小节高密度分解；三份均解析 0 issue，入口与预期见同目录 `README.md`。
- M9 ChordPro 只读弹唱谱：新增 `lab/gp-lite/chordpro.html`，支持最小 ChordPro 子集（`{title}` / `{tempo}` / `{key}` / `{capo}` / 段落 / 注释、行内 `[C]` 和弦），渲染和弦在上、歌词在下的只读预览；不接播放器、编辑器和正式 App。
- M9 测试样谱：`lab/gp-lite/samples/chordpro-4bars.cho`、`chordpro-8bars.cho`、`chordpro-8bars-dense.cho`，覆盖 4 小节、8 小节主副歌、8 小节高密度和弦；三份解析 0 issue，入口与预期见同目录 `README.md`。浏览器探针通过 390 / 900 宽、打开文件、示例切换、清空、缺闭合与无和弦提示，控制台无未捕获错误。
- M9 已由用户浏览器复核通过并归档到 [docs/archive/CURRENT_TASK-0.1.30-dev-m9-chordpro.md](../../archive/CURRENT_TASK-0.1.30-dev-m9-chordpro.md)；下一轮评估多段连续六线谱与 ChordPro 转 `.gtm`，未动代码。
- GP-lite v2 计划合并：`M0–M9` 冻结为历史里程碑，`V1.0` / `V1.1` 标注已完成，V1 仅剩 7.6 桌面稳定性；V2 从 `V2-01` 多段文本六线谱起，依次接编辑器、播放器、和弦光标，`ChordPro 转 .gtm` 放独立任务。
- V1 收口 7.6 通过：390×900、循环 1–8、连续 300 秒、30 次采样、13 次回绕、0 崩溃、0 未捕获错误；切后台模拟自动暂停且位置不重置，旋转 900×390 ↔ 390×900 当前小节连续；V1 正式关闭，V2-01 未开始。
- V2-00 模板归位：M8 导入 CSS / 弹窗 / `buildImportText` / 事件与 `window.__editor` 接口回填 `editor.template.html`；从模板重建的 `editor.html` 与修复前字节一致（SHA-256 `65DBFCFE…367F94`）；三个 M8 样谱通过真实导入弹窗，4 / 8 / 8 小节，0 Error、0 控制台错误；parser 未改。
- V2-01 多段文本六线谱：`buildImportText` 改为按出现顺序收集多段六行块，逐段校验 e/B/G/D/A/E，合并为一份 `.gtm`；新增 `test-multiblock-8bars.gtm`（两段各 4 小节），导入后 8 小节 / 2 段、2 条和弦行、2 组六线；缺弦 / 重复弦 / 12 行粘连 / 悬空和弦均显式报错；三份 M8 样谱回归 0 issue、0 控制台错误。
- V2-01A 播放线接口：`player.html` 增加 `playheadMode`（`tick` / `chord`），默认 `tick`；定位拆为 `locateTickPlayhead` / `locateChordPlayhead` / `locatePlayhead`，绘制拆为 `drawTickPlayhead` / `drawPlayhead`；`chord` 暂不绘制，只留 V2-03 入口；`tick` 竖线坐标、暂停 / 播放 / 旋转行为不变；390 宽切换、播放中切换与 30 秒循环回归均 0 控制台错误。
- V2-02 ChordPro 只读预览：编辑器新增「打开 .cho」，「导入文本」可识别 ChordPro；源码只读，右侧复用 `chordpro-core.js` 渲染和弦 / 歌词 / 段落，问题行可跳源码；保存 `.gtm` 与试听禁用，不转 `.gtm`；8 小节样谱 8 行 / 16 个和弦 / 2 段通过，960 与 390 宽正常，M8 / V2-01 / M3 回归通过。
- V2-03 ChordPro 接回播放器：播放页新增 `playMode`（`tab` / `chordpro`），「打开 .gtm / .cho」按扩展名 / 内容分流；编辑器 ChordPro 下「试听」改为「播放」，可把 `.cho` 带到播放页，保存仍禁用；弹唱谱 8 行 / 8 小节，只跑滚动 + 节拍器 / 预备拍，不画 SVG / 播放线 / 和弦光标，声音与循环禁用；预备拍 4 click、暂停 / 继续不重数、结束可重播、`.gtm` 可回退 `tab`；模板漂移已补回 `playheadMode` 接口；`probe-v2-03` 与 V2-02 / V2-00 / V2-01 / M3 / V2-01A / 7.6 回归通过，0 控制台错误；拍板「和弦起点高亮」、`chord-library` 查表、一行一小节。未升版本号、未构建 APK。
- V2-04 拍号 / 和弦时长 / 和弦起点高亮：ChordPro 新增全局 `{time: N/D}`，默认 4/4，支持 3/4 与 6/8，一小节 `1920 × N / D` ticks；中途变拍号或非法值给 Warning，不混排；行内和弦按出现顺序均分小节，新增 `chordpro-3-4.cho`；播放页 meta 显示实际拍号，3/4 预备拍 3 click、6/8 每小节 6 个 eighth click，仍只发 click；当前和弦 token 加背景高亮，随播放跳转，暂停保留，不画区间横线 / 边界竖线 / 音符级光标；纯和弦行保留原分隔符；960 / 390 宽通过，`probe-v2-04` 与 V2-03 / V2-02 / V2-00 / V2-01 / M3 / V2-01A / 7.6 回归通过，0 控制台错误。未升版本号、未构建 APK。
- V2-05 关闭：决定不做「ChordPro 转 `.gtm`」；ChordPro 已能直接播放 / 滚动 / 高亮，固定节奏骨架只是半成品，且会丢段落 / 歌词位置 / 拍号语义，移出主线。
- GP-lite 源码迁移：当前 V2 源码、模板、构建脚本、测试与 V2 探针从 `docs/Sheet Music Engine/lab/` 复制到 `lab/gp-lite/`；`docs/Sheet Music Engine/` 冻结为历史归档。新增 `npm run build:gp-lite`，dev 构建先重建 `player.html` / `editor.html` 再复制到 `www/lab/gp-lite/`；生成物不入 Git（2026-12-01 起为 GitHub Pages 需要，`player.html` / `editor.html` 已改为入库；以 `.gitignore` 与 `docs/Standard/RELEASE_CHECKLIST.md` 为准）。V2-04 / V2-03 / V2-02 / V2-01 / V2-01A / V2-00 探针在新路径通过，`npm run check` 通过，未升版本号、未构建 APK。
- GP-lite V3 产品化规划：V2 收在 V2-04，不再新增引擎功能；V3-01 ChordPro 编辑 / 保存 `.cho`、V3-02 App 真机收口、V3-03 变调夹、V3-04 BPM 调速；发布收口改为待定 V3-x。V3-01 至 V3-04 仍保持 `0.1.30` dev；V3-x 发布收口通过后进入 `0.2.0`，之后更新在 `v0.2.x`。
- V3-01 ChordPro 可编辑 + 保存 `.cho`：编辑器 ChordPro 源码去掉 `readOnly`，保存按钮切为「保存 .cho」；输入后实时重解析并标记「未保存」，保存后清除；`saveDownload()` 支持 `.cho` 下载并保留原文件名，`.gtm` 保存不受影响；`scheduleRefresh()` 在 ChordPro 下改走 `refreshChordPro()`；`probe-v3-01` 17 项通过（改标题 / 速度 / 调 / 和弦 / 歌词、保存重开一致、编辑后直接播放、390 宽、0 控制台错误），V2-02 / V2-03 / V2-04 / V2-01A / V2-01 / V2-00 回归通过，`npm run check` 通过。未升版本号、未构建 APK。
- V3-01a 草稿格式标记与拍号回归：编辑器新增 `gs-gp-lite-format`（`cho` / `gtm`），保存 / 进播放页时写入；播放页 `?draft=1` 优先按标记走 `buildChordPro()` / `buildTab()`，缺失时回退自动判型；`probe-v3-01a` 14 项通过，覆盖 `{time: 3/4}` 编辑 → 保存 → 重开 → 播放、`barTicks 1440`、3 click 预备拍、当前和弦高亮、`cho` / `gtm` 标记优先级、无标记回退、无 `?draft=1` 不读草稿、0 控制台错误；V3-01 / V2 系列回归通过，`npm run check` 通过。移动入口口径写死：App 只暴露 player，editor 仅 dev 页。未升版本号、未构建 APK。
- V3-02a 真机冒烟（部分通过，带发现）：`GuitarShell-dev-20261130-2050-62666d5.apk` 安装到 `ca14b16`（Android 13 / 23049RAD8C），版本 `0.1.30-dev.20261130-2050` / `versionCode 140`；设置 → 乐谱引擎 → 播放页可加载内置《晨光练习曲》84 BPM / 4/4 / 8 小节，播放、暂停、预备拍、播放线随动正常，「返回 App」正常，无 FATAL / ANR。发现 App 模式 CSS 隐藏 `#open`，App 内没有「打开 .gtm / .cho」入口；书架 `.cho` 仍进入旧 ChordPro 阅读器，不进入 GP-lite 播放页。`.cho` 文件入口与书架分流转 V3-02b 首项。
- V3-02b App 入口与书架分流（完成）：App 模式恢复「打开 .gtm / .cho」入口，`#edit` 继续隐藏；文件输入补 `application/octet-stream`，修复 Android 文件选择器把 `.cho` / `.gtm` 当 BIN 文件置灰的问题。真机 `ca14b16` 验证 `.cho` / `.gtm` 均可从 Downloads 选中、进入 GP-lite 并播放；返回键回到 App 书架；切后台自动暂停、回前台可继续；顶部安全区不遮挡按钮。书架 `.cho` 保留旧 ChordPro 阅读器，工具栏新增「GP-lite」按钮；点击后进入 `player.html?draft=1&app=1`，加载「茉莉花」并播放到 1 / 8 小节，不显示内置样本。`player.html` 草稿读取只看 `?draft=1`，App 模式也读 localStorage；`probe-v3-02b` 16 项通过（含 App 模式草稿读取），V3-01a / `npm run check` 通过。拍板：保存只限桌面 / dev 编辑页，手机不新增保存入口，V3-02b 只收口「打开 → 播放 → 返回」。构建 `GuitarShell-dev-20261130-2129-84e4f9c-dirty.apk`，`0.1.30-dev.20261130-2129` / `versionCode 140`。
- V3-02c App 体验收口（完成）：`player.template.html` 读取 `gs_theme`，新增 `html[data-theme="deep"]` 深色 token 与 `color-scheme: dark`，舞台 / 播放按钮 / 问题条 / 播放线改用变量；头部 meta 对「120 小节」做不断行处理。`probe-v3-02c` 18 项通过：120 小节加载 6–8ms、120 行、滚动到底两帧、480 个 click、390→900×390 播放不倒退、暂停后旋回 390×900 位置一致、深色 `rgb(18,17,16)` / 浅色 `rgb(244,241,234)`、390 宽 App 无编辑入口且 `.cho` 只读可播、0 控制台错误。真机 `ca14b16`（Android 13 / WebView 108）验证浅色 / 深色 GP-lite、深色播放、120 小节长谱打开 / 滚动到第 120 小节 / 从 1 / 120 播放；字体无截断。App 仍固定竖屏，系统旋转后仍为 1080×2400，横竖屏连续性由 Web / 桌面探针覆盖，未改 0.1.29 竖屏锁定。构建 `GuitarShell-dev-20261130-2141-98c159b-dirty.apk`，修正 meta 折行后重建 `GuitarShell-dev-20261130-2158-98c159b-dirty.apk`（`0.1.30-dev.20261130-2158` / `versionCode 140`）。
- V3-03 变调夹模拟（完成）：`player.template.html` 在 `.gtm` 工具栏新增 0–7 品变调夹（0 为「关」），`makeNote()` 只给播放 MIDI 加 `currentCapo`，不改和弦名、谱面、Parser、Layout；`gs-player-capo` 持久化，播放中改变调夹会暂停并保留 tick，点继续按新音高播放。`.cho` 隐藏控件（ChordPro 只发 click，没有音符可偏移），偏好仍保留。`probe-v3-03` 20 项通过：`capoMidi(40) → 43`、原调 / 3 品首音 40 / 43、谱面音符数组不变、播放中切换暂停、`.cho` 0 音符事件、390 / 960 无横向溢出、刷新保留、0 控制台错误；V3-02c / V3-02b / V3-01a / `npm run check` 回归通过。真机 `ca14b16` 验证 `.gtm` 3 品播放到 1.1 / 22.9 s、播放中改 5 品暂停、`.cho` 隐藏、重新进 `.gtm` 恢复 5 品，测后改回「关」。构建 `GuitarShell-dev-20261130-2219-3c6b5ae-dirty.apk`（`0.1.30-dev.20261130-2219` / `versionCode 140`）。
- V3-04 BPM 调速（完成）：`player.template.html` 移除百分比速度下拉，工具栏改为 `BPM − 输入 + 原速`；`currentBpm` 成为绝对速度源，`baseTempo()` 取曲谱原速，`tempoFactor` 只保留为 `currentBpm / baseTempo()` 兼容旧探针。范围 30–240、步进 1，空输入恢复当前值；meta 显示当前 / 原速，偏离原速时出现「原速」复位，回到原速写 `BPM 84 · 就绪`。播放中改 BPM 暂停并保留 tick，暂停时改 BPM 不改变 tick / 页面位置；`.gtm` / `.cho` 均生效，`.cho` 的 click、当前和弦高亮和页面跟随随 BPM 变化，滚动仍为 system / 小节级跳转。`probe-v3-04` 25 项通过：控件、30 / 240 边界、空输入、原速复位、meta、84 vs 60 tick、播放中改 BPM 暂停 / 继续、240 vs 60 长谱滚动、暂停改速不丢位置、`.cho`、390 / 960 无溢出、0 控制台错误；V3-03 / V3-02c / V3-02b / V3-01a 与 `npm run check` 回归通过。真机 `ca14b16` 验证 `.gtm` 84→83→60→120、`.cho` 76→60→120、播放中改 120 暂停保留 tick、继续后光标 / 页面跟随，测后恢复原速并交还设备。构建 `GuitarShell-dev-20261130-2311-ee07b1f-dirty.apk`（`0.1.30-dev.20261130-2311` / `versionCode 140`）。
- V3-05 正式入口与格式（完成）：`score-format.js` 把 `gtm` / `pro` 纳入文本扩展名，新增 `isGpLiteScore()` / `isGtmScore()` / `gpLiteFormat()`，`.gtm` 显示 `GT`；`sheet-reader.js` 接受 `.gtm` 导入，`.gtm` / `.cho` 卡片主点击直接写草稿并进 `player.html?draft=1`，卡片元信息下方保留「源码 / 原谱」二级按钮进旧阅读器；旧阅读器 `btnGpLite` 对 `.gtm` / `.cho` 都可见。`settings.js` 删除「乐谱引擎（实验）」卡片，`player.template.html` 在 App 模式隐藏 `#open`。`probe-v3-05` 通过：格式识别、`GT` / `CHO` 角标、卡片直达、`.cho` 二级入口、设置页无实验入口、App 模式隐藏打开按钮、390 / 960 无溢出；`probe-v3-02b` / `v3-02c` / `v3-03` / `v3-04` 与 `npm run check` 回归通过。构建 `GuitarShell-dev-20261201-1350-edba9fc.apk`（`0.1.30-dev.20261201-1350` / `versionCode 140`）。
- V3-05 真机验收（完成）：首轮安装 `1350` 包，文件选择器可选中 `.gtm`（系统仍显示通用 `BIN file` 文案，但未置灰），导入后书架出现 `GT` 卡片，卡片直达练习，播放到 4.0 / 22.9 s，`.cho` 一步进练习且「原谱」仍进旧阅读器；发现 Android 返回键直接回桌面。`MainActivity.onBackPressed()` 补 `WebView.canGoBack()` → `goBack()` 后重建 `GuitarShell-dev-20261201-1403-8c25543.apk`（`0.1.30-dev.20261201-1403` / `versionCode 140`），`.gtm` / `.cho` 返回键均回书架，卡片保留，6 条关键路径通过；`npm run check` 通过。
- 实验区文档收口（二）：`worklog.md` 冻结为 `P3-a → M4` 历史实验流水，不再追加；未完成细项补入 `lab-backlog.md`，`CURRENT_TASK.md` 文档分工同步。
- 实验区文档路径整理：历史台账与流水归入 `lab/tasks/`，`CURRENT_TASK.md`、`lab-backlog.md`、`task_lab.md`、`worklog.md`、`stage-summary.md` 的相对链接同步；主文档四件套不变。
- V3-06 练习阅读页壳与信息架构（完成）：`player.template.html` 把 `header` 改为 `#topbar`（返回 / 单行歌名 / 更多），`#meta` 改为单行芯片，首个 BPM 芯片带 `−` / `+` / 原速，`updateMeta()` 拆成 `syncBpmControl()` + `setMetaChips()`，避免重绘销毁 BPM 监听；新增 `#viewer` 包住 `#stage` 吃满剩余高度，新增 `#more-panel` 收精确 BPM、变调夹、音色 / 试听、循环、编辑 / 打开、操作说明；`#transport` 只留播放 / 跟随 / 节拍器 / 预备拍 / 状态，播放时 `body.transport-collapsed` 收成约 45px 细栏，点状态或展开按钮恢复，自然播完展开；去掉 dev stamp；`.cho` 隐藏谱内重复标题 / 元信息并补 `currentChordPro.meta`。旧阅读器 `sheet-reader.js` 工具栏改为返回 / `readerTitle` / 更多，打卡 / GP-lite / 存进度 / 书签 / 拆分进 `#readerMore`。新增 `probe-v3-06` 37 项通过：390×900 `#viewer = 744`、`#topbar 41 + #meta 29 + #transport 67 = 137`，960×900 `#viewer = 746`、三段 `131`，播放收栏 `#transport = 45`、`#viewer = 766`；浅色 / 深色、tab / cho、Web / App 模式、BPM 芯片、更多面板、播放 / 暂停 / 继续、0 横向溢出、0 控制台错误。`probe-v3-04` / `v3-05` / `v3-02b` / `v3-02c` / `v3-03` 与 `npm run check` 回归通过；旧探针按 `#viewer` 与 `.more-section` 适配。构建 `GuitarShell-dev-20261201-1431-006c22d.apk`（`0.1.30-dev.20261201-1431` / `versionCode 140`）。真机 `ca14b16`（1080×2400 / density 440）按 390 档验证：初始 `#viewer` 约 697 CSS px、`#topbar` / `#meta` / `#transport` 合计约 141 CSS px；播放后控制条收细栏约 38 CSS px，点状态恢复，暂停 / 继续 / 自然播完正常；`.cho` 长谱首屏无重复标题、返回键回书架、0 FATAL / ANR。
