# CURRENT_TASK — 0.1.30 dev：GP-lite V3 产品化（V3-01a → V3-06，发布收口待定 V3-x）

> 状态：V1 已关闭；V2-00 至 V2-04 已完成，V2-05「ChordPro 转 `.gtm`」已关闭。GP-lite 源码、模板、构建、测试和探针已迁入 `lab/gp-lite/`，`docs/Sheet Music Engine/` 冻结为历史归档。V3-01、V3-01a 已完成；V3-02a 真机冒烟完成；V3-02b 已通过文件选择、返回键、切后台暂停 / 恢复、书架 `.cho` 分流真机验证；V3-02c 已完成深色模式、120 小节长谱、390 宽 App 只读与 Web / 桌面横竖屏连续性验收；V3-03 变调夹模拟已完成，只偏移播放音高，谱面 / 和弦名 / Parser / Layout 未动；V3-04 BPM 调速已完成，真实设备 `2311` 通过；V3-05 正式入口与格式已完成，代码、探针与真机 6 条关键路径通过（dev `1403`）；V3-06 阅读页壳已完成，桌面 37 项 + 真机 3 条关键路径通过。App 仍保持 0.1.29 的竖屏锁定，横屏适配未解禁。保存只限定桌面 / dev 编辑页，手机侧只收口「打开 → 播放 → 返回」。
>
> 2026-12-01 排期：V3-05、V3-06 均已完成；等用户判断是否“差不多可用”，再决定是否开 V3-x 收口 `0.2.0`；不发 Pre-release，继续 `dev`；`lab/gp-lite/gp-lite-plan.md` 在 `0.2.0` 发布时冻结。
>
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
>
> 版本边界：V3-01 至 V3-06 仍保持 `0.1.30`，只出 dev 构建；待定 V3-x 发布收口通过后才统一进入 `0.2.0`。`0.2.0` 之后的所有更新在 `v0.2.x` 版本号下开发。
>
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)。
>
> 总规划：[lab/gp-lite/gp-lite-plan.md](lab/gp-lite/gp-lite-plan.md)（V3-04 BPM、V3-05 正式入口已完成；V3-06 阅读页壳已排期；V3-x 收口 `0.2.0` 时冻结，不再新增 V4 / V5）。
>
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.30-dev-v2-04-gp-lite.md](docs/archive/CURRENT_TASK-0.1.30-dev-v2-04-gp-lite.md)。
>
> 迁移说明：[docs/Sheet Music Engine/MIGRATION-2026-11-30-gp-lite.md](docs/Sheet%20Music%20Engine/MIGRATION-2026-11-30-gp-lite.md)。

## 1. 当前结论

GP-lite 作为“单轨六线谱 / 弹唱练习引擎”已经基本够用，不再继续往引擎里堆功能。V2 收在 V2-04，V2-05 关闭；V3-01 已完成，留下的三个小口子已由 V3-01a 补齐：草稿格式显式标记、拍号编辑进入保存 / 重开 / 播放回归、移动端入口口径写死。

V3-02c 已收口 App 体验，V3-03 变调夹模拟已完成，V3-04 BPM 调速已完成并真机通过，V3-05 正式入口与格式已完成并真机通过，V3-06 阅读页壳代码与桌面探针已完成。V3-04 不再承担发布收口；现有功能仍未达到发布标准，V3-05 之后只剩 V3-06，完成后进入待定 V3-x。V3-02a 已经证明 dev APK 能加载并播放内置 `.gtm`；V3-02b 已补回 App 模式「打开」入口，`.cho` / `.gtm` 都能通过 Android 文件选择器打开并播放，返回键、切后台暂停 / 恢复也通过。V3-02c 已补深色主题、120 小节长谱滚动 / 播放、390 宽 App 只读和 Web / 桌面横竖屏连续性；App 仍沿用 0.1.29 竖屏锁定，横屏真机不可达。V3-03 只在 `.gtm` 暴露变调夹，0–7 品，只加播放 MIDI，播放中切换自动暂停；`.cho` 隐藏控件但保留偏好。V3-04 把百分比速度换成 30–240 绝对 BPM，`.gtm` / `.cho` 都可用，播放中改 BPM 暂停并保留 tick，光标、播放进度与页面跟随随 BPM 变化；滚动仍是 system / 小节级跳转。V3-05 把 `.gtm` 纳入书架正式格式，卡片带 `GT` 角标，`.gtm` / `.cho` 主点击一步进练习视图，旧阅读器降为「源码 / 原谱」二级入口；设置实验入口和 App 播放器内打开入口撤掉，并补了 Android 返回键优先回 WebView 上一页。V3-06 已把播放页收成全屏阅读壳：`#topbar` / `#meta` / `#transport` 三段收口，`#viewer` 吃满剩余高度；BPM 芯片可直接 ±，精确输入、变调夹、音色、循环、编辑 / 打开、操作说明收进「更多」；播放时控制条收成细栏，点按恢复；旧阅读器四颗等权按钮改为顶栏返回 / 标题 / 更多。真机 `1431` 包按 390 档验证：初始 `#viewer` 约占 697 CSS px、三段合计约 141 CSS px，播放收栏 / 恢复 / 暂停 / 继续均正常。两个口径更新：**保存只限定桌面 / dev 编辑页，手机 App 不新增保存入口**；**书架卡片就是 GP-lite 入口，练习是阅读模式，不另开曲库**。

V3-06 已完成，下一步只剩 **用户判断是否“差不多可用” → 待定 V3-x 发布收口**，不并行。V3-05 已解决 `.gtm` 进不了书架、`.cho` 两步进入、实验入口和播放器内打开入口这些正式化问题；V3-06 解决读谱页不像应用、谱面不够大、信息和按钮层级不对的问题。只有用户判断可用后，才开 V3-x 发 `0.2.0`；不发 Pre-release。

## 2. 版本与阶段边界

| 阶段 | 版本 | 内容 | 出口 |
| --- | --- | --- | --- |
| V3-01 | `0.1.30` dev | ChordPro 可编辑 + 保存 `.cho`（已完成） | 编辑 / 保存 / 重开一致，进播放页 |
| V3-01a | `0.1.30` dev | 草稿格式标记 + 拍号编辑回归 + 移动入口口径（已完成） | 三项补丁验收通过，V2 / V3-01 回归通过 |
| V3-02a | `0.1.30` dev | App 冒烟：加载、打开、播放（已完成，带发现） | 内置 `.gtm` 真机可播；`.cho` 文件入口缺失，转 V3-02b |
| V3-02b | `0.1.30` dev | App 入口与书架分流：文件选择、返回键、切后台、安全区、`.cho` 分流（已完成） | 打开 → 播放 → 返回通过；书架 `.cho` 旧阅读器 + GP-lite 按钮通过；手机不新增保存入口 |
| V3-02c | `0.1.30` dev | App 体验收口：深色模式、120 小节长谱、字体 / WebView、390 宽 App 只读、Web / 桌面横竖屏连续性（已完成；App 维持竖屏锁定） | 18 项探针通过；真机长谱 / 深色通过；横屏仅 Web / 桌面验收 |
| V3-03 | `0.1.30` dev | 变调夹模拟（只偏移播放音高） | 20 项探针 + 真机 dev 2219 通过；`.gtm` 0–7 品，播放中切换暂停；`.cho` 隐藏；谱面 / Parser / Layout 未动 |
| V3-04 | `0.1.30` dev | BPM 调速：用可调 BPM 取代百分比，光标 / 滚动跟随 BPM（已完成） | 25 项探针 + 真机 dev 2311 通过；30–240、原速复位、播放中改 BPM 暂停并保留 tick；`.gtm` / `.cho` 均生效；不改 Parser / Layout / 调度器 |
| V3-05 | `0.1.30` dev | 正式入口与格式（已完成） | `.gtm` 书架识别 / 导入 / `GT` 角标 / 卡片直达；`.cho` 卡片一步进练习视图；旧阅读器降为二级入口；撤掉设置实验入口与播放器内打开入口；6 条关键路径 + dev `1403` 真机通过；返回键优先回 WebView 上一页 |
| V3-06 | `0.1.30` dev | 练习阅读页壳与信息架构（已完成） | 全屏壳、`#topbar` / `#meta` / `#transport` 三段收口；`#viewer` 吃满剩余高度；BPM 芯片可直接 ±；播放收细栏；旧阅读器改顶栏图标 + 更多；桌面 37 项 + 真机 `1431` 3 条通过；390 档初始 `#viewer` 约 697 CSS px、三段约 141 CSS px |
| V3-x | `0.1.30` → `0.2.0` | 发布收口（待定） | V3-05 / V3-06 均验收后启动；汇总 V3-01 至 V3-06；用户确认“差不多可用”后出 `0.2.0` APK / Release；不发 Pre-release |

**硬边界：**

- V3-01 至 V3-06 不升版本号，只出 dev 构建；
- 不发 Pre-release；`0.2.0` 只在用户确认“差不多可用”后发布；
- 待定 V3-x 发布收口之前不允许把 `0.2.0` 写进正式版本号；
- 待定 V3-x 发布收口通过后才进入 `0.2.0`；
- `0.2.0` 之后的新需求全部在 `v0.2.x` 下开发，不再回填 V2 / V3 编号；
- GP-lite 规划书在 `0.2.0` 发布时冻结；V3-05 / V3-06 收口前不启动 V3-x；
- V3-05 不另开一级入口、不建第二个曲库、不在 App 内新增编辑 / 保存入口；
- V3-06 不改 Parser、Layout 或调度器核心；不重做 PDF / 图片缩放、翻页、书签；
- V3-05 / V3-06 真机只验关键路径；无溢出、0 控制台错误、深色模式等探针可覆盖项不在真机重复验；
- V3-04 只做 BPM 调速与光标 / 滚动跟随，不做播放中无暂停热改、不做独立滚动速度；
- V3-03 只做“变调夹模拟 / 播放音高偏移”，不做完整移调；完整移调放到 `0.2.x` 之后再评估。

## 3. V3-01：ChordPro 可编辑 + 保存 `.cho`（已完成）

### 目标

把 ChordPro 从“只读预览”补成“可编辑、可保存”的完整闭环。

### 完成情况

- `lab/gp-lite/engine/pages/editor.template.html`：ChordPro 源码可编辑；保存按钮切为「保存 .cho」；新增 `chordProDirty`，输入后状态栏 / 文件名显示「未保存」，保存后清除；`scheduleRefresh()` 在 ChordPro 下调用 `refreshChordPro()`；`saveDownload()` 支持 `.cho` 下载并返回 `{ name, text }`；`.gtm` 保存逻辑不变。
- `lab/gp-lite/bench/probe-v3-01.mjs`：17 项通过。覆盖打开后非只读、改标题 / 速度 / 调 / 和弦 / 歌词、未保存标记、保存 `.cho`、重开一致、`.gtm` 不污染、编辑后直接播放、390 截图、0 控制台错误。
- 回归：`probe-v2-02`、`probe-v2-03`、`probe-v2-04`、`probe-v2-01a`、`probe-v2-01`、`probe-v2-00` 全部通过；`npm run check` 通过（`v0.1.30`，42 个 JS 文件）。
- 旧 `probe-v2-02` / `probe-v2-03` 中「ChordPro 只读 / 保存禁用」断言已按 V3-01 新口径更新为「可编辑 / 保存启用」。
- dev `www/lab/gp-lite/` 同时生成 `player.html` 与 `editor.html`。
- 截图：`lab/gp-lite/bench/v3-01-chordpro-edited-960.png`、`lab/gp-lite/bench/v3-01-chordpro-player-390.png`。

### 遗留

- V3-01 探针没有把 `{time: 3/4}` 作为编辑项跑“保存 → 重开 → 播放”闭环；
- 草稿只存 `gs-gp-lite-source` / `gs-gp-lite-name`，播放页靠自动判型，没有显式格式位；
- App 内编辑器入口口径还没写死。

## 4. V3-01a：V3-01 小补丁（已完成）

### 目标

不重开 V3-01，只补三个口子，让“编辑后的草稿进播放页”这条通路没有歧义。

### 范围

1. **草稿格式标记**
   - 编辑器在保存 / 进播放页时写入 `gs-gp-lite-format`，值为 `cho` 或 `gtm`；
   - 播放页在 `?draft=1` 时优先读格式标记，按标记走 `buildChordPro()` 或 `buildTab()`；
   - 标记缺失时回退现有自动判型；
   - 不带 `?draft=1` 时不读 localStorage，保持现有行为。

2. **拍号编辑回归**
   - 在编辑器里给 `chordpro-8bars.cho` 加 `{time: 3/4}`；
   - 保存 `.cho`，重新打开，确认拍号仍为 3/4；
   - 进播放页，确认 `barTicks = 1440`、预备拍 3 click、当前和弦高亮仍正常。

3. **移动入口口径**
   - App 内只暴露 `player.html?app=1`，不提供 `editor.html` 入口；
   - `editor.html` 是 dev 调试页，390 宽保持可编辑，供探针和排查使用；
   - 如果以后在 App 内增加编辑入口，620px 以下隐藏，手机只读播放。

### 不做

- 不重写 V3-01 的编辑 / 保存逻辑；
- 不做完整移调；
- 不增加 WYSIWYG、拖拽和弦、`.cho` 转 `.gtm`；
- 不调整 App 的视觉样式，只定入口策略。

### 验收

- `probe-v3-01a` 通过：格式标记 `cho` / `gtm` 均生效，缺失标记时回退正常；
- `{time: 3/4}` 编辑 → 保存 → 重开 → 播放链路通过，`barTicks = 1440`，预备拍 3 click，当前和弦高亮存在；
- `probe-v3-01`、`probe-v2-02`、`probe-v2-03`、`probe-v2-04` 回归通过；
- `npm run check` 通过；
- 不升版本号、不构建 APK。

### 完成情况

- `lab/gp-lite/engine/pages/editor.template.html`：新增 `gs-gp-lite-format`，保存 / 进播放页写 `cho` / `gtm`；`window.__editor.state()` 增加 `format`。
- `lab/gp-lite/engine/pages/player.template.html`：`loadSource(text, name, format)` 支持强制格式，`?draft=1` 读取 `gs-gp-lite-format`，标记缺失时回退自动判型。
- `lab/gp-lite/bench/probe-v3-01a.mjs`：14 项通过。覆盖 3/4 编辑 → 保存 → 重开 → 播放、`barTicks 1440`、3 click 预备拍、当前和弦高亮、`cho` / `gtm` 标记优先级、无标记回退、无 `?draft=1` 不读草稿、0 控制台错误。
- 回归：`probe-v3-01`、`probe-v2-02`、`probe-v2-03`、`probe-v2-04`、`probe-v2-01a`、`probe-v2-01`、`probe-v2-00` 全部通过；`npm run check` 通过；dev `www/lab/gp-lite/` 同时生成 player / editor。
- 截图：`lab/gp-lite/bench/v3-01a-3-4-highlight-960.png`。
- 移动入口口径已写死：App 只暴露 `player.html?app=1`，不提供 editor 入口；`editor.html` 作为 dev 调试页，390 宽保持可编辑；以后若加编辑入口，620px 以下隐藏。
- 未升版本号、未构建 APK。

## 5. V3-02：App 真机收口（V3-02a / b / c 已完成）

### V3-02a：冒烟（已完成，带发现）

- dev APK 加载最新 `www/lab/gp-lite/player.html`；
- 内置 `.gtm` 能打开、能播放；
- `.cho` 能通过文件选择打开、能播放；
- 控制台 0 未捕获错误。

**真机结果（2026-11-30，`ca14b16` / Android 13 / 23049RAD8C）：**

- 安装 `GuitarShell-dev-20261130-2050-62666d5.apk`，版本 `0.1.30-dev.20261130-2050` / `versionCode 140`。
- 设置 →「乐谱引擎（实验）」可见，进入播放页正常。
- 内置《晨光练习曲》加载为 84 BPM / 4/4 / 8 小节，播放、暂停、预备拍、播放线随动正常；截图状态「播放中 1.1 / 22.9 s」。
- 「返回 App」回到书架正常；未出现 `FATAL EXCEPTION` / ANR。
- 控制台未直采：WebView devtools socket 未开，无法接 CDP；本项以 logcat 无 FATAL / ANR 为准，未做逐条 console 断言。
- **发现：** App 模式 CSS 隐藏了 `#open`（`body.app-mode #open { display:none }`），App 内没有「打开 .gtm / .cho」入口，`.cho` 文件选择无法在本次冒烟中完成。
- **发现：** 书架里的 `.cho` 仍进入旧 ChordPro 阅读器，不进入 GP-lite 播放页；App 内也没有 editor 入口。
- 结论：V3-02a 的“能加载、能播”以 `.gtm` 为准通过；`.cho` 文件入口和书架分流转 V3-02b 首项。

### V3-02b：App 入口与书架分流（已完成）

- Android 文件选择打开 `.gtm` / `.cho`；App 模式下补回可见入口；
- 书架 `.cho` 保留旧 ChordPro 阅读器，新增「GP-lite」按钮进入播放页；
- 保存只限定桌面 / dev 编辑页，手机 App 内不新增保存入口；
- 返回键回到 App 书架；
- 切后台自动暂停，恢复能继续；
- 安全区不遮挡顶部按钮 / 底部播放条。

**已完成（2026-11-30，真机 `ca14b16` / Android 13 / 23049RAD8C）：**

- `player.template.html` 只保留 `body.app-mode #edit { display:none }`，App 模式恢复「打开 .gtm / .cho」；`probe-v3-02b` 扩到 16 项并通过，390 / 960 下入口可见、编辑入口仍隐藏、页面无横向溢出。
- 文件输入补 `application/octet-stream`：Android 文件选择器原先把 `.cho` / `.gtm` 识别成 BIN 文件并置灰，补后两个文件都能选中。
- `.cho` 从 Downloads 打开后进入 GP-lite 弹唱谱，标题 / 速度 / 4/4 / 8 小节正确；播放后「播放中 1 / 8 小节」，当前和弦高亮。
- `.gtm` 从 Downloads 打开后进入六线谱，84 BPM / 4/4 / 8 小节；播放线随动。
- Android 返回键从 player 回到 App 书架。
- 切后台触发「页面已隐藏，已暂停」，回前台点「继续」从暂停点恢复。
- 顶部状态栏未遮挡标题 / 返回 / 打开按钮；当前 player 没有固定底部播放条，底部安全区无遮挡问题。
- 书架「试用-茉莉花.cho」仍进入旧 ChordPro 阅读器，显示原始 `[G]` 和弦；工具栏新增「GP-lite」按钮。
- 点「GP-lite」后进入 `player.html?draft=1&app=1&v=...`，加载「茉莉花」而不是内置《晨光练习曲》；标题、84 BPM、4/4、8 小节、16 个和弦正确。
- GP-lite 播放到「1 / 8 小节」，G 和弦高亮；Android 返回键从 GP-lite 回到 App 书架，不破坏旧阅读器默认入口。
- `player.template.html` 草稿读取条件改为只看 `?draft=1`，App 模式也读 localStorage；`probe-v3-02b` 新增「App 模式 ?draft=1 读取书架 .cho」与「仍保留打开入口」两项。
- 构建：`GuitarShell-dev-20261130-2129-84e4f9c-dirty.apk`，`0.1.30-dev.20261130-2129` / `versionCode 140`。
- 截图：`v3-02b-19-cho-reader-button.png`、`v3-02b-20-cho-to-gplite.png`、`v3-02b-21-cho-gplite-playing.png`、`v3-02b-22-gplite-back-to-reader.png`、`v3-02b-23-cho-gplite-stamp.png`。

**已拍板：**

- **保存：** 只限定桌面 / dev 编辑页；手机 App 内不新增保存入口，V3-02b 手机侧只收口「打开 → 播放 → 返回」。
- **书架分流：** 保留旧 ChordPro 阅读器，新增「用 GP-lite 播放」按钮；不直接夺掉现有默认行为。

### V3-02c：体验收口（已完成）

**目标**

- 横竖屏切换后当前小节 / 和弦连续；
- 100+ 小节长谱滚动与播放性能；
- 深色模式、字体、WebView 兼容；
- 390 宽 App 内无编辑入口，`.cho` 只读可播。

**代码落点**

- `player.template.html` 顶部内联脚本读取 `localStorage.gs_theme`，把 `deep` / `light` 写入 `document.documentElement.dataset.theme`。
- `html[data-theme="deep"]` 新增深色 token，覆盖 `--bg`、`--panel`、`--ink`、`--muted`、`--line`、`--accent`、`--accent-soft`、`--ok`、`--on-accent`、`--viewer`、`--warn-*`、`--err`、`--playhead`，并设 `color-scheme: dark`。
- 舞台背景改为 `var(--viewer)`，播放按钮文字改为 `var(--on-accent)`，问题条 / 播放线改用变量，清理硬编码浅色。
- 头部 `.meta` 加 `word-break: keep-all`，并把“120 小节”等数字与单位用 `\u00A0` 连接，避免 390 宽时把“小节”单独折行。

**探针**

- 新增 `lab/gp-lite/bench/probe-v3-02c.mjs`，18 项通过：
  - 120 小节加载约 6–8ms，120 行，`scrollHeight 8238` / `clientHeight 545`，两帧滚到底，末行可见；
  - 节拍器开启后 480 个 click，状态「播放中 1 / 120 小节」；
  - 播放中 390→900×390，`bar` 不倒退、`tick` 继续；暂停后 900×390→390×900，`bar` / `chord` / `tick` 一致；
  - 深色背景 `rgb(18,17,16)`、文字 `rgb(234,227,217)`、舞台 `rgb(23,20,17)`，浅色恢复 `rgb(244,241,234)`；
  - 390 宽 App 模式无编辑入口、`.cho` 只读可播、无横向溢出、0 控制台错误。
- `probe-v3-02b` 16 项、`probe-v3-01a` 14 项、`npm run check` 通过。

**真机结果（2026-11-30，`ca14b16` / Android 13 / 23049RAD8C / WebView 108.0.5359.128）**

- 浅色 App 打开书架 `.cho` → GP-lite，保持浅色；设置 → 外观 → 深夜琴房后，播放器同步深色，背景、面板、和弦、状态栏、播放按钮均可读。
- 深色播放到「1 / 8 小节」，D 和弦高亮；浅色 / 深色均无字体截断、重叠或按钮遮挡。
- 长谱 `long-120bars.cho` 从文件选择器打开，标题「长谱 120 小节」，120 BPM / 4/4 / 120 小节 / 480 个和弦；连续上滑到第 120 小节不崩，播放后从 1 / 120 开始跟随。
- **App 仍固定竖屏**：`AndroidManifest.xml` 保持 `android:screenOrientation="portrait"`；系统旋转到横屏后 App 截图仍为 1080×2400。横竖屏连续性由 Web / 桌面 390×900 ↔ 900×390 探针覆盖，App 真机横屏不可达，未改动 0.1.29 竖屏锁定。
- 构建 `GuitarShell-dev-20261130-2141-98c159b-dirty.apk`（`0.1.30-dev.20261130-2141` / `versionCode 140`）完成上述真机验证；随后仅修正 meta 折行，重建 `GuitarShell-dev-20261130-2158-98c159b-dirty.apk`（`0.1.30-dev.20261130-2158`）并安装，未改功能。
- 恢复：App 主题已切回「暖纸日光」，系统自动旋转已恢复（`user_rotation=0`、`accelerometer_rotation=1`）。
- 截图：`lab/gp-lite/bench/v3-02c-long-120-390.png`、`v3-02c-rotate-900x390.png`、`v3-02c-rotate-390x900.png`、`v3-02c-dark-390.png`、`v3-02c-02-light-gplite.png`、`v3-02c-06-dark-gplite.png`、`v3-02c-07-dark-playing.png`、`v3-02c-10-long-120-loaded.png`、`v3-02c-11-long-bottom.png`、`v3-02c-12-long-playing.png`、`v3-02c-13-app-portrait-lock.png`。

**遗留**

- App 横屏仍受全局竖屏锁定限制；如果后续要为 GP-lite 解禁，需要单独做“按页面方向控制”，不在 V3-02c 内擅自改 0.1.29 行为。

### 验收

- 三步分别打勾，不把 a / b / c 混成一个大验收；V3-02c 的横竖屏连续性在 Web / 桌面验收，App 竖屏锁定保持；
- 真机完整链路「打开 → 播放 → 返回」通过；编辑 / 保存链路只在桌面 / dev 编辑页验收；
- 只出 dev 构建，不升正式版本号。

## 6. V3-03：变调夹模拟（已完成）

**范围写死：只做“变调夹模拟 / 播放音高偏移”。**

- UI 在 `.gtm` 工具栏提供变调夹 0–7 品，0 显示「关」；
- 只给 `makeNote()` 的播放 MIDI 加半音偏移，和弦名、谱面、Parser、Layout 都不动；
- 播放中改变调夹立即暂停并保留 tick，点继续后按新音高播放；
- 偏好写入 `gs-player-capo`，重新打开 `.gtm` 保持；
- `.cho` 隐藏变调夹控件：ChordPro 当前只发节拍器 click，没有音符可偏移；偏好仍保留，不把控件做成无效入口。

**不做完整移调。** 完整移调要改和弦名 + 改按法，且当前 `chord-library` 只有 44 条，`C/B`、`G/B` 等不在表中，容易生成表外和弦；放到 `0.2.x` 之后再评估。

**代码落点**

- `player.template.html` 工具栏第二行新增 `#capo`，`.tab-only` 在 ChordPro 模式隐藏；`setPlayMode()` 同步禁用。
- `makeNote()` 改走 `capoMidi(event.midi)`，只在这里加 `currentCapo`；`createToneNote()` 频率公式未改。
- `selectCapo()` 负责夹 0–7、播放中暂停、写偏好、更新状态；`loadCapoPref()` 启动时恢复。
- `window.__m1.state()` 新增 `capo` / `capoLabel` / `firstNoteMidi` / `lastNoteMidi`；新增 `setCapo()` / `capoMidi()` 测试接口。

**探针**

- 新增 `lab/gp-lite/bench/probe-v3-03.mjs`，20 项通过：
  - 0–7 品选项、「关」默认值、控件在 `.gtm` 可见；
  - `capoMidi(40) → 43`，MIDI 0–127 夹取；
  - 原调第一个音 40，3 品第一个音 43，谱面音符数组不变；
  - 播放中改 2 品会暂停且保留 tick，状态含「变调夹 2 品」；
  - `.cho` 隐藏控件、0 个音符事件、偏好仍为 2；
  - 390 / 960 无横向溢出，刷新后 2 品保留，可回到「关」，0 控制台错误。
- `probe-v3-02c` 18 项、`probe-v3-02b` 16 项、`probe-v3-01a` 14 项、`npm run check` 均通过。

**真机结果（2026-11-30，`ca14b16` / Android 13 / 23049RAD8C / WebView 108.0.5359.128）**

- 安装 `GuitarShell-dev-20261130-2219-3c6b5ae-dirty.apk`（`0.1.30-dev.20261130-2219` / `versionCode 140`），设置 → 乐谱引擎进入播放页。
- `.gtm` 工具栏可见「变调夹 关 / 1–7 品」；选 3 品后状态为「变调夹 3 品 · 播放 +3 半音 · 就绪」；播放到 1.1 / 22.9 s，播放线正常。
- 播放中改 5 品，按钮变「继续」，状态「变调夹 5 品 · 播放 +5 半音 · 点继续」，当前位置保留。
- `.cho` 打开「八小节弹唱骨架」后变调夹控件隐藏，工具栏回到无变调夹布局；偏好仍为 5，重新进入 `.gtm` 后恢复 5 品。
- 测试结束把变调夹改回「关」，返回 App 书架首页；浅色主题与竖屏状态未动。
- 截图：`v3-03-03-player.png`、`v3-03-04-capo-open.png`、`v3-03-05-capo-3.png`、`v3-03-06-playing-capo.png`、`v3-03-07-capo-change-paused.png`、`v3-03-09-cho.png`、`v3-03-12-player-capo-5.png`、`v3-03-14-capo-check.png`、`v3-03-15-final-home.png`。

## 7. V3-04：BPM 调速（已完成）

**目标**

把“速度百分比”改成绝对 BPM；不改 Parser、Layout 或调度器核心，只改控件、tempo 语义、显示与持久化。光标和页面跟随仍走现有 `playState.tempo` / tick 链路，BPM 改变后自然生效。

**范围**

- 控件：`BPM − 84 +`，点数字可直接输入；范围 30–240，步进 1，常用值可 ±5；改动后显示「原速」复位；移除百分比下拉，内部可保留 `speed = 当前 BPM / 原速` 兼容旧探针。
- 语义：默认使用曲谱 BPM；换曲回原速；不做全局 BPM 记忆；后续如需按曲目记忆再单开。
- 显示：meta 显示「当前 / 原速 BPM」，状态栏写「BPM 63 · 原速 84 · 就绪」/「点继续」。
- 播放中：沿用现有「暂停、保留 tick、点继续」的行为；不做无暂停热改。
- 范围模式：`.gtm` 与 `.cho` 都生效；`.cho` 的 click、小节高亮和滚动随 BPM 变化。
- 滚动：保持现有 system 级跟随；不做连续平滑滚动，也不新增独立滚动速度。
- 版本：仍为 `0.1.30` dev，不升版本号。

**验收**

- 新增 `lab/gp-lite/bench/probe-v3-04.mjs`：BPM 控件、30 / 240 边界、原速复位、meta、tick / 光标、暂停恢复、`.cho`、390 / 960 无溢出、0 控制台错误。
- `probe-v3-03`、`probe-v3-02c`、`probe-v3-02b`、`probe-v3-01a` 与 `npm run check` 回归通过。
- 真机验证改 BPM 后光标变慢 / 变快、暂停位置保留、`.gtm` / `.cho` 均可；测后交还设备。

**完成情况（2026-11-30）**

- `player.template.html`：移除 `#speed` 百分比下拉，新增 `BPM − 输入 + 原速`；`currentBpm` 作为绝对速度源，`baseTempo()` 取曲谱原速，`currentTempo()` 优先 `currentBpm`，`tempoFactor = currentBpm / baseTempo()` 只作旧探针兼容。
- 30–240 夹取，`setBpm()` 统一处理加减 / 输入 / 原速；空输入恢复当前值；播放中改 BPM 走 `pausePlayback()` 并保留 tick；暂停时改 BPM 不改变 tick 与页面位置。
- meta 显示当前 / 原速；状态栏写 `BPM 60 · 原速 84 · 就绪` / `点继续`；回到原速时只写 `BPM 84 · 就绪`，复位按钮隐藏。
- `.gtm` / `.cho` 均显示 BPM 控件；`.cho` 的 click、当前和弦高亮和页面跟随随 BPM 变化；滚动仍是 system / 小节级跳转，不做连续平滑滚动。
- `window.__m1.state()` 新增 `bpm` / `baseBpm`，`speed` 保留为比值；新增 `setBpm()` / `bpm()`。
- `lab/gp-lite/bench/probe-v3-04.mjs` 25 项通过：控件、30 / 240 边界、空输入、原速复位、meta、84 vs 60 tick、播放中改 BPM 暂停 / 继续、240 vs 60 长谱滚动、暂停改速不丢位置、`.cho`、390 / 960 无溢出、0 控制台错误。
- 回归 `probe-v3-03`、`probe-v3-02c`、`probe-v3-02b`、`probe-v3-01a` 与 `npm run check` 通过。
- 真机 `ca14b16` / Android 13 / 23049RAD8C / WebView 108：安装 `GuitarShell-dev-20261130-2311-ee07b1f-dirty.apk`（`0.1.30-dev.20261130-2311` / `versionCode 140`）；`.gtm` 84→83→60→120，播放中改 120 暂停并保留 tick，继续后到结束；`.cho` 76→60→120，播放中改 120 暂停，继续后到 6 / 8 小节，页面跟到副歌；测后恢复 84 / 76 原速，回书架，浅色 + 竖屏不变。
- 截图：`v3-04-03-player.png`、`v3-04-04-bpm-83.png`、`v3-04-05-bpm-60.png`、`v3-04-06b-bpm60-playing.png`、`v3-04-07-bpm-change-paused.png`、`v3-04-08-bpm120-playing.png`、`v3-04-09-reset-84.png`、`v3-04-11-cho.png`、`v3-04-13-cho-change-paused.png`、`v3-04-14-cho-120-playing.png`、`v3-04-16-final-player.png`、`v3-04-17-final-reset.png`、`v3-04-19-final-app.png`。

**不做**：播放中无暂停热改、独立滚动速度、连续平滑滚动、完整移调。

## 8. V3-05：正式入口与格式（已完成）

### 目标

把 GP-lite 从“设置里的实验页”变成现有「乐谱」里的正式阅读模式。卡片就是入口，不另开一级入口，不建第二个曲库。

### 范围

1. **`.gtm` 正式格式**
   - `js/services/score-format.js` 增加 `gtm` 识别与文本扩展名；导入后写入独立格式，不再落到普通文本阅读器。
   - 书架卡片显示 `GT` 角标；点击直接进练习视图。
   - 解析失败在练习视图显示行号 / 原因，并给「查看文本」兜底；不静默回退。

2. **`.cho` 一步进入**
   - 书架卡片点击直接进练习视图；旧阅读器保留为「查看源码 / 原谱」二级入口或解析失败兜底。
   - 不再要求“旧阅读器 → GP-lite 按钮”两步。

3. **撤掉实验入口**
   - 设置页「乐谱引擎（实验）」不再直接打开内置样本；如保留，只作关于 / 实验室说明，不作为入口。
   - App 模式播放器隐藏「打开 .gtm / .cho」；导入统一回书架。

4. **同库**
   - 同一乐谱库、标签、搜索、备份、阅读进度；需要快捷筛选时加「可播放」条件，不新建曲库。

### 完成情况（2026-12-01，代码 / 探针 / 真机）

- `js/services/score-format.js`：`TEXT_EXTENSIONS` 加入 `gtm` / `pro`，新增 `isGpLiteScore()` / `isGtmScore()` / `gpLiteFormat()`；`.gtm` 仍存为文本谱，`textFormatLabel()` 返回 `GT`，书架显示 `GT`，不新增存储格式。
- `js/components/sheet-reader.js`：导入接受 `.gtm`；书架 `.gtm` / `.cho` 卡片主点击直接走 `openGpLiteFromScore()`，读取 Blob 文本写 `gs-gp-lite-source` / `name` / `format` 后进 `player.html?draft=1`；卡片元信息下方新增「源码 / 原谱」二级按钮，点击仍走旧阅读器；旧阅读器 `btnGpLite` 对所有可播放文本谱可见，`.gtm` 也可从源码页回到练习视图。
- `js/components/settings.js`：删除「乐谱引擎（实验）」卡片与 `btnLabPlayer` 逻辑，设置页不再作为 GP-lite 入口。
- `lab/gp-lite/engine/pages/player.template.html`：App 模式新增 `body.app-mode #open { display:none }`，播放器内不再显示「打开 .gtm / .cho」。
- `lab/gp-lite/bench/probe-v3-05.mjs`：通过。覆盖 `.gtm` / `.cho` 识别与 `GT` / `CHO` 标签、书架卡片角标、`.gtm` / `.cho` 卡片直达播放页、`.cho` 原谱二级入口、设置页无实验入口、App 模式 `#open` / `#edit` 隐藏、390 / 960 无横向溢出。
- 回归：`probe-v3-02b`、`probe-v3-02c`、`probe-v3-03`、`probe-v3-04` 与 `npm run check` 通过。`probe-v3-02b` / `probe-v3-02c` 的「App 模式 `#open` 可见」旧断言已按 V3-05 改为隐藏。
- 构建：首轮 `GuitarShell-dev-20261201-1350-edba9fc.apk`（`0.1.30-dev.20261201-1350` / `versionCode 140`）；修返回键后重建 `GuitarShell-dev-20261201-1403-8c25543.apk`（`0.1.30-dev.20261201-1403` / `versionCode 140`）。
- 真机首轮（2026-12-01，`ca14b16` / Android 13 / 23049RAD8C）：文件选择器可选中 `.gtm`，文件未置灰；系统仍显示通用 `BIN file` 文案，但能正常导入为 `GT`。导入后书架出现 `GT` 卡片；卡片主点击直达练习视图；播放到 4.0 / 22.9 s，播放线与页面跟随正常；`.cho` 卡片一步进练习视图，返回后「原谱」仍能进旧阅读器。发现 **Android 返回键会直接回桌面**，未回书架。
- 修复：`MainActivity.onBackPressed()` 在浮层 / 云端忙碌检查之后，优先执行 `webView.canGoBack()` → `goBack()`，避免壳内页面栈直接退出 App；`npm run check` 通过。最终 dev 包安装后，`.gtm` / `.cho` 练习页按 Android 返回键均回书架，卡片保留；其余 6 条关键路径复验通过。
- 截图：`v3-05-04-picker-list.png`、`v3-05-09-imported-gtm.png`、`v3-05-10-card-to-practice.png`、`v3-05-11-playing.png`、`v3-05-12-back-to-shelf.png`（失败证据）、`v3-05-18-back-fixed.png`、`v3-05-19-cho-practice-final.png`、`v3-05-21-cho-legacy-final.png`、`v3-05-22-final-back.png`。

### 验收

**探针 / 桌面验收（不重复上真机）**

- 390 / 960 无横向溢出、0 控制台错误、深色模式；`npm run check` 与相关回归通过。
- 设置页无实验入口；App 模式播放器无「打开 .gtm / .cho」；旧阅读器仍可进入。

**真机关键路径（`.gtm`，每一步单独断言）**

1. Android 文件选择器能选中 `.gtm`，文件不置灰、不被识别成 BIN。
2. 导入后书架出现 `.gtm` 卡片，卡片带 `GT` 角标，标题与格式正确。
3. 点击卡片直接进入练习视图，不经过旧阅读器或二级「GP-lite」按钮。
4. 练习视图点「播放」能开始播放，播放线 / 当前小节至少推进一次。
5. Android 返回键从练习视图回到书架，卡片仍在。
6. `.cho` 卡片点击一步进练习视图；返回后旧阅读器仍可从二级入口进入。

不升版本号，只出 dev 构建。

### 不做

- 另开 GP-lite 一级 tab / 第二曲库；
- App 内编辑 / 保存入口；
- PDF / 图片 OMR；
- 改变现有标签、搜索、备份模型。

## 9. V3-06：练习阅读页壳与信息架构（已完成）

### 目标

一打开就是谱，谱面占最大空间；信息与控制压缩到顶部，不再像实验页。

### 范围

- 全屏阅读壳，隐藏主 tab；顶栏只留返回、歌名、更多。
- 顶栏 `#topbar`、信息条 `#meta`、控制条 `#transport` 作为三个并列可测量节点，不嵌套重复计高；谱面容器统一为 `#viewer`（当前模板为 `#stage` / `.stage-wrap`）。
- 信息条一行：调性 / 拍号 / BPM / 小节 / Capo；有则显示，没有则省略；PDF / 图片不伪造调性、拍号、BPM。
- BPM 芯片直接可调，避免“信息一行 + BPM 控件一行”重复占高。
- 控制条两行内：播放主按钮、跟随、节拍器、预备拍；其余进「更多」；`.cho` 自动隐藏变调夹等不适用项。
- 谱面占满剩余高度，去外层圆角卡片与边框；播放时控制条收成一条细栏，点按恢复。
- 去掉阅读页 dev stamp；沿用现有暖纸色、圆角、字号、按钮 token；旧阅读器四颗等权按钮改为顶栏图标 + 更多菜单。
- PDF / 图片只统一顶栏与背景，不改缩放、翻页、书签逻辑。

### 验收

**探针 / 桌面验收（不重复上真机）**

- 浅色 / 深色、390 / 960、0 横向溢出、0 控制台错误；`npm run check` 与相关探针通过。

**真机关键路径（仅 390×900，首屏初始态，未滚动 / 暂停或就绪）**

1. `document.querySelector('#viewer').clientHeight >= 540`（900 × 60%）。
2. `#topbar` + `#meta` + `#transport` 的实际高度之和 ≤ 180px。
3. 点「播放」后控制条收成细栏；点按恢复；播放 / 暂停 / 继续正常。

> 60% / 180px 只在 390×900 首屏初始态断言，不套到滚动后，也不套到 960 等其他宽度；其他宽度只验无横向溢出、控制条不重叠。

### 实现

- `lab/gp-lite/engine/pages/player.template.html`：`header` 改为 `#topbar`，只留 `#app-back` / `#title` / `#more`；`#meta` 改为单行芯片 + 可 ± 的 BPM 芯片；`#transport` 只留播放 / 跟随 / 节拍器 / 预备拍 / 状态；新增 `#viewer` 包住原 `#stage`；新增 `#more-panel`，收精确 BPM、变调夹、音色 / 试听、循环、编辑 / 打开、操作说明；播放时 `body.transport-collapsed` 收细栏，点状态或 `#transport-toggle` 恢复；自然播放结束自动展开；去 `#app-stamp`；`.cho` 隐藏谱内重复标题 / 元信息。
- `js/components/sheet-reader.js`：旧阅读器工具栏改为 `btnBack` / `readerTitle` / `btnMore` 三段，`btnLog` / `btnGpLite` / `btnSavePos` / `btnBookmarks` / `btnSplit` 移入 `#readerMore`；打开谱面写 `readerTitle`，返回 / 关闭时收起更多面板。
- `lab/gp-lite/bench/probe-v3-06.mjs`：新增 37 项探针，覆盖 390 / 960、浅色 / 深色、`#viewer` 高度、三段合计高度、单行信息条、BPM 芯片 ±、Capo 入信息条、更多面板、播放收栏 / 恢复、`.cho` 去重、Web / App 模式差异、0 控制台错误。
- 回归：`probe-v3-04`、`probe-v3-05`、`probe-v3-02b`、`probe-v3-02c`、`probe-v3-03` 与 `npm run check` 通过。`probe-v3-02c` 的 `.stage-wrap` 选择器已按 `#viewer` 更新；`probe-v3-03` 的变调夹可见性改为检查 `.more-section` 容器。
- 桌面数据：390×900 `#viewer.clientHeight = 744`，`#topbar 41 + #meta 29 + #transport 67 = 137`；960×900 `#viewer = 746`，三段 `131`；播放收栏后 `#transport = 45`，`#viewer = 766`。
- 构建：`GuitarShell-dev-20261201-1431-006c22d.apk`（`0.1.30-dev.20261201-1431` / `versionCode 140`），工作树干净，代码提交 `7ffca56` / 文档提交 `006c22d`。
- 真机（2026-12-01，`ca14b16` / Android 13 / 23049RAD8C / 1080×2400 / density 440）：安装 `1431` 包，书架首张 `GT` 卡片一步进练习视图。按 2.75 换算，初始 `#viewer` 从 y≈482 到屏底，约 1918px ≈ 697 CSS px（≥540）；`#topbar` / `#meta` / `#transport` 合计从 y≈94 到 482，约 388px ≈ 141 CSS px（≤180）。点播放后控制条收细栏（约 104px ≈ 38 CSS px），谱面上移；点状态区恢复完整控制条；暂停 / 继续正常；自然播完显示「重播」并自动展开。`.cho` 长谱首屏标题 / 芯片 / 谱面正常，无重复标题；Android 返回键回书架；`logcat` 无 FATAL / ANR。真机 release 包未开 WebView 调试，尺寸由截图按 density 换算，不是 `clientHeight` 直读。

不升版本号，只出 dev 构建。

### 不做

- 改 Parser / Layout / 调度器；
- 重做 PDF / 图片缩放、翻页、书签；
- 完整移调；
- 连续平滑滚动。

## 10. 待定 V3-x：发布收口

**触发条件**

V3-05、V3-06 均已验收；功能已达到“可判断”的状态。等用户确认“差不多可用”后再开 V3-x、写 `0.2.0`，不发 Pre-release。

**收口内容**

- 汇总 V3-01、V3-01a、V3-02a /b/c、V3-03、V3-04、V3-05、V3-06；
- 版本号从 `0.1.30` 升到 `0.2.0`，`versionCode` 按 `VERSIONING.md` 递增；
- 更新 `CHANGELOG.md`、`README.md`、`TASK.md`；
- 构建正式 APK，真机验收；
- GitHub Release 标题只用 `v0.2.0`，说明只写「新增 / 修复 / 变更」三段；
- `0.2.0` 发布时 GP-lite 规划书冻结，后续更新进入 `v0.2.x`。

## 11. 不做

- 另开 GP-lite 一级入口 / 第二个曲库；
- 在 App 内新增编辑 / 保存入口；
- PDF / 图片 OMR；
- Guitar Pro / MusicXML 解析；
- 多轨、WYSIWYG、SoundFont；
- 自动编配、自动前奏 / 间奏；
- V2-05 ChordPro 转 `.gtm`；
- 完整移调（V3-03 只做播放音高偏移）；
- V3-06 重做 PDF / 图片的缩放、翻页、书签；
- 在 `docs/Sheet Music Engine/` 继续改代码。

## 12. 文档分工

- `CURRENT_TASK.md`：当前迭代活台账，只写现在要做什么；
- `lab/gp-lite/gp-lite-plan.md`：GP-lite 总规划，V3-05 已完成、V3-06 阅读页壳已排期；V3-x 收口 `0.2.0` 时冻结；
- `docs/archive/`：历史任务书归档；
- `lab/gp-lite/README.md`：目录、构建、探针；
- `docs/Sheet Music Engine/`：历史归档，不再更新代码。
