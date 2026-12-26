# Changelog — 0.2.x（历史卷）

> 本卷由仓库根 [CHANGELOG.md](../CHANGELOG.md) 原样切出（2026-12-26，R9 拆卷），只搬不删，条目不增不减。

> 卷内出现的 [Unreleased] 段是当时发布前未归类条目的快照（当时没更新文档或跳版本发布），不代表当前状态。
> 当前未发布条目见 [CHANGELOG.md](../CHANGELOG.md) 的 [Unreleased] 段。

## [0.2.9] — 2026-12-11

> 版本号 `0.2.9` / `versionCode 150`。从 `0.2.8` 之后做的是**六线谱排版专项 W1–W11**：扫弦谱行宽重构（一小节不再被拆成两行）、扫弦箭头几何与落点、连音弧与技术行分离、稀疏长音小节与全音符符干、装饰音击弦弧归属；另修掉 GP 谱返回时主界面 logo 闪烁与 PDF 拆分加载失败。以下按 `0.2.8 → 0.2.9` 的净变化归纳。
>
> 发布：tag `v0.2.9`，Release ID `478135667`，asset `GuitarShell-0.2.9.apk`（asset ID `865271658`，`5,177,180` 字节，SHA-256 `C76807DC83BBC896FA686359C8EC0EBAA428F73C678188DB66724FC5BF9F9E38`）。

**新增**

- 六线谱技术行：`PM` / `sl.` / `h` / `p` / `vib.` / `T` / `AH`·`NH`·`PH` 与推弦幅度等文字类标记统一上移到六线谱顶线上方，谱内部只保留必须指向弦位的形状；技术行按行数计入系统高度，不再压住品数字。
- 新增 16 分混合密度样谱 `test-beams-mixed.gtm` 与对应引擎用例，覆盖 16 分连梁、密排混排与双附点，作为本轮排版改动的共同回归样本。
- 打包链路新增静态自检：`build-player.mjs` / `build-editor.mjs` 引用的模块必须都有定义，两份单文件都必须含技术行模块，避免单文件在顶层解构拿到 `undefined` 导致整页停摆。

**修复**

- 扫弦谱把一小节拆成多行：废掉「52px/列估预算 + 全局降级成一小节一行」，改为按内容算列宽 + 行级装箱；一小节不再跨行，≤8 列小节每行 ≥2 个，16 列密集小节 1 个/行，列宽 ≥13px、紧邻列补 3px 呼吸缝。
- 从 GP 谱返回主界面时左上角 logo 闪一下（大谱更明显）：主界面品牌图标由 192 PNG 改为内联 SVG，深浅两版走 CSS 变量，切主题只换颜色不重绘。
- 扫弦箭头被推到左邻列音符上：箭头不再按列中点均分定位，改为贴本列数字（本列距 2dp、与左邻列 ≥6dp），列距大时也不会飘到左侧第一个音上。
- 连音弧右端被目标品数字挡住：弧与滑音线改为画在品数字之后，并放宽右端净距，勾弦 2-0、滑音线的弧尾完整可见。
- 稀疏长音小节被压成窄条：列数 ≤2 且含满小节时值的小节独占一行；整小节全音符不再画符干（此前看上去像四分音符）。
- 装饰音击弦弧挂到前一个音：单装饰音带 `hopo_origin` 时只画装饰音到主音的短弧，`h` 落在装饰音与主音之间，不再从更早的 0 拉长弧。
- 跨行延音线在源音贴行尾时起始半弧消失：端点按行尾内缩重算，判据放宽到 2dp，不再出现孤立的后半弧。
- PDF 拆分报 `pdf-lib.esm.min.js` 加载失败：服务层拆分后动态 `import` 相对路径少退一级，已改回 `js/lib/` 下的真实位置。

**变更**

- 扫弦箭头规格全行统一：杆宽 1.2、头 7×8、重音不再加粗；起止只由该拍实际发声音符决定，不铺满六线，单弦按 1.5 弦距兜底。
- 连音线口径：保留弧、被连到的右侧音符不打印数字，该音符列位仍按 tick 占位，不压缩间距；滑音保持原文案 + 曲线。
- 小节内列宽按时间比例分配、字形宽固定、13px 最小宽兜底，不要求跨小节一致；行尾剩余空白平均摊到小节间隙。
- 谱面样张与回归一律按真机宽度 `393dp` 渲染，窄画布（如 340）触发列位松弛后会出现「箭头全挤在第一列」的假象，不再作为判断依据。

## [0.2.8] — 2026-12-11

> 版本号 `0.2.8` / `versionCode 149`。从 `0.2.7` 之后完成三件 UI / 谱面专项：渐变主按钮去掉顶边深色细线（P1）、谱面告警移入「更多」底部（P2）、节奏符杠分组重写（P3），并在真机验收期修掉附点位置、密排品数字重叠、调音器整页空白、符尾层数判定四处连带问题。以下按 `0.2.7 → 0.2.8` 的净变化归纳。
>
> 发布：tag `v0.2.8`，Release ID `477776366`，asset `GuitarShell-0.2.8.apk`（asset ID `864125393`，`5,163,574` 字节，SHA-256 `E0C275642E43B67AA8075C80FE039D9525AC48FD9519464421BE30AF3FD41195`）。

**新增**

- 无新增功能。

**修复**

- 暖金渐变主按钮顶边有一道 1px 深色细线（浅色主题明显）：残留边框改 `border: 0`，原地被 1px 边框占掉的尺寸用内边距补回，按钮外观尺寸不变。涉及乐谱「导入」、播放、「节拍器开始」、「保存本次练习」、「备份到文件」、「上传备份」等 8 处。
- 谱面附点位置错误：改画在符干右侧、自身符梁上方；不再把附点当作品数旁的上标点，密排时也不会压在品数上。
- 密排小节里相邻品数字互相压字：按品数字实际宽度计算列间距，紧邻列之间补 3px 呼吸缝；判定音符横向位置由整格均分改为按列锚点分段插值。
- 节奏符杠分组不按拍：次级梁改为整段连成一根、组首组尾用短梁收口，遇到休止一律断开；复合拍（6/8、9/8、12/8）按三个八分音符一组；三连音跨拍组时仍连成一梁；符尾层数改按记谱时值判定（不再被三连音压缩后的实际时长带偏）。
- 调音器页整页空白（只剩顶栏与 Tab）：`js/components/tuner.js` 样式模板里的一处注释把模板字符串提前截断，组件注册失败；同时把工程语法门禁改为按 ES module 解析，这类错误以后会在提交前被拦下。

**变更**

- 谱面告警提示从谱面上方移到「更多」面板底部，不再挤占谱面高度；出现错误级问题时额外弹一次一次性提示，多条合并计数。
- 回归口径补充：涉及浅色按钮与谱面几何的改动，除 360×900 / deep 之外，加跑 360 / 390 浅色、横屏与 768 / 1280 宽网页。

## [0.2.7] — 2026-12-08

> 版本号 `0.2.7` / `versionCode 148`。从 `0.2.6` 之后完成 GP-lite 播放页 UI 规范统一（U0–U6）：外壳 token 对齐、触控热区与状态、面板弹层化、系统原生界面清零。以下按 `0.2.6 → 0.2.7` 的净变化归纳。
>
> 发布：tag `v0.2.7`，Release ID `473943081`，asset `GuitarShell-0.2.7.apk`（asset ID `851064292`，`5,156,565` 字节，SHA-256 `489A039338529EDDE250EAE943468C54ACAE95EB3CF5C841C7D23F68B5200F9C`）。

**新增**

- 无新增功能。

**修复**

- 播放页三处遗留缺陷：音轨选择器文字色引用不存在的 `var(--text)`；浅色主题辅助文字落在页面底色上对比度只有 4.09:1；360 宽下信息条最后一个 chip 被切掉半截，改为尾部渐隐加右留白。
- 播放页命中区不足：返回 / 更多、播放与「从头」、勾选项、BPM 步进、信息条 chip、面板关闭键统一补到 44 高，视觉尺寸不变。
- 暂停后「回到播放位置」在窄屏被压成竖排长条：控制条按钮不再参与压缩，暂停态状态块让位。

**变更**

- 播放页色板、字号、圆角、阴影改为使用 `css/layout.css` 的语义 token，页面不再自持 16 个写死色值；顶栏标题、返回与更多图标与阅读器同一套语法，文本字形与 emoji 图标换成内联 SVG；浅色主题强调色定为砖红，深色仍为暖金。
- 播放页系统原生控件全部换成页内自绘：音轨 A / B / 同屏与预备拍改分段按钮，变调夹与双轨每轨音色改锚定菜单，音色候选与循环起止改底部选择器（共 7 个 `<select>`）；6 个勾选项、2 处滑杆、4 个数字输入自绘，数字越界只在行内提示。不再出现系统下拉列表、系统校验气泡与数字 spinner。
- 「更多」与「双轨控制」改为带遮罩的底部弹层：标题 16、底部「完成」、下滑关闭，Esc 与 Android 返回键优先关面板 / 选择器。
- 播放控制条：播放按钮与「从头」同尺寸；全局控件补按下态与键盘焦点环，并支持 `prefers-reduced-motion`；「更多」面板底部说明行移除。

## [0.2.6] — 2026-12-06

> 版本号 `0.2.6` / `versionCode 147`。从 `0.2.5` 之后累积 GP 谱面可读性、文本谱时值、书架入口与横屏 / 宽屏布局收口；以下按 `0.2.5 → 0.2.6` 的净变化归纳。
>
> 发布：tag `v0.2.6`，Release ID `471326283`，asset `GuitarShell-0.2.6.apk`（asset ID `841578932`，`5,148,883` 字节，SHA-256 `8C3FC3337DA877D035E66D528789B391AB719FEECB9DC5E6AE1655BB7B3E3348`）。

**新增**

- 无新增功能。

**修复**

- GP 谱面小节序号与反复 / 导航标记避让（S1）：反复小节标记、`x2` / `x3`、D.S.、D.C.、Coda、Fine 与小节序号分区绘制；结尾房子编号与小节号不再重叠，变拍号右移到小节号之后。
- GP 小节内逻辑拍格与符杠分组（S2）：按拍号预置隐形拍格，`4/4` 四等分、`3/4` / `2/4` 按拍、`6/8` 按 `3+3` 分组；符杠按拍组连接，孤立八分 / 十六分补符尾。
- 文本六线谱时值：`parser.js` 的 `applyColumnSustainDurations()` 改为按源码横向槽位计算，每个音延续到下一个任意起音，最后一个音延续到小节末；数字之间没有起音的 `-` 就是延音。`test-8bars-arpeggio.gtm` 第 1/5 小节第一个音、第 2/6 小节最后一音为四分，第 2/6 小节第 4 音恢复八分，其余音全部八分。
- Android 横屏左侧白条（S5）：`MainActivity` 在 `super.onCreate()` 后调用 `WindowCompat.setDecorFitsSystemWindows(getWindow(), false)`，DecorView 不再按 `fitsSystemWindows` 自动内缩；横屏内容铺满。WebView 上下按系统栏高度整体让位，主界面与播放页顶栏在竖屏、横屏都保持在状态栏下方，左右仍只按挖孔局部避让，不再出现贯穿全高的空白带。

**变更**

- 书架卡片：移除 `.gtm` / `.cho` 卡片上的「源码 / 原谱」二级按钮及其点击打开逻辑，卡片本体仍直接进入练习页；避免标签误触打开原阅读器。
- Web 谱库宽度：删除 `.filter-bar` / `.shelf-view` 的 `max-width:1400px` 与 1200 以上固定六列，保留 `repeat(auto-fill, minmax(190px,1fr))` 与窄屏断点；宽屏按列数铺满，卡片大小感不变。
- 工程维护：GP 测试夹具从 `dist/` 归位到 `gp-lite/engine/tests/fixtures/gp/`；5 份自建合成谱入库，第三方真实样本与 `device-boundary/` 仅本地保留并在 `.gitignore` 排除；测试中的 `dist/gp-import-samples/...` 路径改为新夹具路径。
- 工程维护：新增 `npm run check:workspace` 并接入 `npm run check`；`dist` 只允许 APK / 7z 备份，测试文件禁止引用 `dist/`，违规时直接失败并列出路径。
- 工程维护：`docs/` 只保留 README 直接引用的 6 张截图，其余文档、素材与 `项目目录结构.txt` 加入 `.gitignore`，不再同步 `main` / `dev`。
- 工程维护：`check-workspace` 增加 Git 索引校验；`docs/` 只允许 6 张截图入库，`项目目录结构.txt` 禁止入库，误加时提交前直接失败。

## [0.2.5] — 2026-12-06

> 版本号 `0.2.5` / `versionCode 146`。从 `0.2.4` 之后累积 GP 导入 v3 的 M16–M20；双轨控制面板经用户真机验收通过后随本版发布。以下按 `0.2.4 → 0.2.5` 的净变化归纳，M18–M20 的内部迭代过程见验证记录。
>
> 发布：tag `v0.2.5`，Release ID `471050195`，asset `GuitarShell-0.2.5.apk`（asset ID `840269757`，`5,143,802` 字节，SHA-256 `2BC2798283AE712F2C44F418F0DC3B3506BA094B51873A9F55B2A0D02FB49C96`）。

**新增**

- GP 装饰音本音显示（M16）：`drawGraces()` 在斜线小音符左侧绘制装饰音本音品数；`BeforeBeat` / `OnBeat` 两种挂法都显示，同一主音前连续多个装饰音按谱面顺序逐个绘制，不再只画一个斜线。`grace-mark` 带 `data-grace-fret` / `data-grace-on-beat` / `data-grace-label-position` / `data-grace-index` / `data-grace-count`。
- GP 双轨控制面板（M20）：同屏音轨选择器后新增 `A/B 轨` 入口，点开底部「双轨控制」抽屉；A/B 两张轨卡集中轨名、调弦、`Capo`、小节数、44px 高的 `M 静音` / `S 独奏`、0–100 轨音量与每轨音色。轨音量是相对「更多」总音量的增益，播放中实时生效；轨音色独立覆盖全局音色，切换时暂停并保留 tick。`pairVolume` / `pairVoice` 与 `viewMode`、M/S 一起写入 `gpMeta`，重开恢复；旧记录缺字段时默认 100、跟随当前全局音色。静音 / 独奏操作集中在面板，谱面轨头只在有状态时显示不可点的 `M` / `S`。
- GP 双轨同屏（M19）：`layoutTabPair()` 让 A/B 两条 6 弦轨上下堆叠，按小节序号共用列宽与一条竖直播放线，短轨尾部补空小节；A 轨头在页顶、B 轨头紧贴 A 谱表下方，各自显示轨名、调弦与 `Capo`；播放页音轨选择器新增「同屏」，同屏默认两轨同时发声，支持每轨静音 / 独奏（`S` 优先于 `M`），隐藏全局变调夹并按每轨 `capo` 发声；单轨 / 同屏切换保留 tick，`viewMode` 与双轨 M/S 写入 `gpMeta`，重开恢复。
- GP 双轨导入与二选一播放（M18）：`parseGpif()` 自动采用前两条 6 弦非打击乐轨，也接受 `trackIndexes`；`makeScore()` 接受 `tracks`，轨 id 固定 `guitar-1` / `guitar-2`，`score.metadata` 写入 `track_count` / `track_ids` / `track_names` / `selected_track_id`。导入报告新增 `used_tracks` / `unused_tracks` 与逐轨原因；7 / 8 弦可跳过，整份只有 7 / 8 弦才拒绝。`tab-layout` / `tab-render-svg` / `tab-timeline` / `play-plan` / `audio-scheduler` 显式接收 `trackIndex`。播放页顶部新增 A/B 轨选择器，只显示、只播放当前轨；切轨保留 tick，播放中切轨停止并进入暂停；选择写入 `gpMeta.selectedTrackId`，重新打开恢复上次选择；B 轨按小节保持一行，首屏显示 `Capo N 品`。新增 `gpif-multitrack.test.mjs` 9 条，含真实双轨样本 A「音轨 1」/ B「Steel Guitar」、B 轨 261 个 `LetRing` 音符与 `capo 1` 断言。

**修复**

- GP 连续装饰音顺序与连音线（M16）：`gpif.js` 的 `graceNotesOf()` 改为按弦返回装饰音数组，并保留每个装饰音的 `HopoOrigin` / `HopoDestination`，连续多个 `GraceNotes` Beat 合并到同一主音，不再用后一个覆盖前一个；`audio-scheduler.js` 按顺序生成多个短音，`tab-layout.js` 的 `graceGapsOf()` 按装饰音数量加宽（多装饰音 `14 + 12 × n` dp），`tickToX()` 从行宽中扣除空隙，`xToTick()` 二分反查。修复 `一了白了.gp` 第 3 小节 `3-h-5-p-3` 只显示 `5` 的问题，现显示 `3`、`5` 两个装饰音，连音线只覆盖 `3→5` 与 `5→主音` 并标出 `h` / `p`，不再从 `0` 画到主音。

**变更**

- 无功能变更。

**测试**

- GP 和弦图 golden（M17）：`gpif-chord-diagram.test.mjs` 新增 1200 宽 golden 用例，使用 `fixtures/gp7-chord-diagrams.gpif` 断言 8 张图、C / Cm / D / Dm、`baseFret=5` 的 D / Dm、`data-source="gp"`、`5fr` 与横按胶囊，再与 `proto/snapshots/tab-gp-chord-diagram.svg` 逐字对比；快照读取按 CRLF → LF 归一化。

**验证**

- 2026-12-06 M20：GP 引擎全量 136/136 通过，`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）；`npm run build:gp-lite` 生成 `player.html` 529,999 字节、`editor.html` 393,708 字节。Edge 360×900 真实双轨样本覆盖入口 / 面板两卡 / 44px 按钮 / 无横向溢出 / 无 `data-pair-action`、默认 497 事件、A 音量 0 时轨总线增益 0 且不暂停、切音色暂停保留 tick、`gpMeta` 重开恢复与旧记录兼容；浅色 / deep 面板检查通过。dev APK `GuitarShell-dev-20261206-1651-7e97ca9.apk`（5,143,819 字节）已装真机 `ca14b16`，首页 `dev 1651`；助手自检同屏顶栏 `Key C major` 完整、面板两卡与关闭正常；用户本人真机验收通过，确认以该 dev 版作为 `0.2.5` 发布。

- 2026-12-06 M16 连续装饰音修正：`gpif-trill-grace.test.mjs` 新增同弦连续两个 `GraceNotes` 用例与真实 `一了白了.gp` 断言；GP 引擎全量 131/131 通过，`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。真实第 3 小节解析为装饰音 `[3,5]`，SVG 输出 `data-grace-count="2"` 的 `3`、`5` 两个 `grace-mark`；360 宽预览与放大图检查通过。

- 2026-12-06 M16 连音线 / H-P 修正：用户反馈 `0→3` 长弧、`5-p-3` 的 `p` 缺失、`h` 与下方 `3` 重叠。`gpif.js` 为装饰音保留 `hopo_origin` / `hopo_destination`；`tab-render-svg.js` 在多装饰音时抑制前一真实音到主音的长弧，改画 `3→5` 与 `5→主音` 两条 `grace-slur`，标 `h` / `p`，品数固定在斜线左侧，字母抬高避免碰字；`tab-layout.js` 多装饰音空隙改为 `14 + 12 × n` dp。`gpif-trill-grace.test.mjs` 增加两条短弧、`h` / `p` 文本和左侧品数断言；GP 引擎全量 131/131 通过，`npm run check` 通过。360 宽预览、放大图与 6 倍细节检查通过。

- 2026-12-06 dev 复验包：构建 `0.2.4-dev.20261206-1527`（versionCode 145，`adf5c10`，5,130,298 字节），安装到 `ca14b16` 并启动；真机复看待用户本人确认。

- 2026-12-06 M18 真机反馈修正：`gpif-multitrack.test.mjs` 新增真实 B 轨 33 个 system、每小节一段断言；真实双轨 Edge 探针通过，B 轨 `capo` 值 `1`、首屏显示 `Capo 1 品`、状态文案含 `Capo 1 品`、无 `NaN`；预览检查通过，B 轨已恢复一小节一行。

- 2026-12-06 dev 复验包：构建 `0.2.4-dev.20261206-1508`（versionCode 145，`0b9bb85`），安装到 `ca14b16` 并启动；真机抽查 B 轨 `Capo 1 品` 首屏可见、一小节一行。M16 样本 `一了白了.gp` 已推到 `/sdcard/Download/`，M16 真机复看仍待用户本人确认。

- 2026-12-06 M17：`gpif-chord-diagram.test.mjs` 6/6 通过；GP 引擎全量 120/120 通过；`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。只补测试与快照，未改和弦图渲染行为。

- 2026-12-06 M18：`gpif-multitrack.test.mjs` 9/9 通过；GP 引擎全量 129/129 通过；`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。Edge 360×900 探针覆盖合成与真实双轨导入、A/B 选择器、播放中切轨保留 tick、B 轨重排、单轨隐藏选择器、deep 主题与重新打开恢复 B；真实样本 `难忘的一天 尾奏solo 新修指法 练习.gp` 的 B 轨 33 小节、261 个音符全部 `LetRing`。预览通过。真机验收待做。

## [0.2.4] — 2026-12-04

> 版本号 `0.2.4` / `versionCode 145`。从 `0.2.3` 之后的 dev 累积；GP 导入 v2 M1–M15 收口，M13 / M14 / M15 已完成开发侧真机抽查，并经用户确认发布。

**新增**


- GP 导航（M14）：`gpif.js` 新增 `parseDirections()`，读取 `MasterBar/Directions` 的 `Target` / `Jump`，归一化 `fine` / `segno` / `segno_segno` / `coda` / `double_coda` 与 `da_capo` / `da_segno` / `da_segno_segno` / `da_coda` / `da_double_coda`，`DaCapoAlCoda` / `DaSegnoAlFine` 等组合拆成 `jump + al`。`navigationContext()` 决定 To Coda / Coda / DoubleCoda / Fine 落点，`applyDirections()` 在反复展开后的 `baseSteps` 上执行一次 D.S. / D.C. 回跳与一次 Coda 跳转；同一 `Coda` 出现两次时第一个作 To Coda、最后一个作尾段，`Coda` + `DoubleCoda` 并存时单 `Coda` 作 To Coda、`DoubleCoda` 作尾段。`tab-layout.js` 增加 `navRowHeight = 14` 的导航行，`tab-render-svg.js` 新增 `drawNavigationMarks()` 绘制 `Segno` / `Segno Ⅱ` / `Coda` / `Coda Ⅱ` / `Fine` / `D.C.` / `D.S.` / `D.S.S.` / `→Coda` / `→Coda Ⅱ`；报告新增 `structure.directions` 与“导航 N 处”摘要。新增 `gpif-directions.test.mjs` 9 条，覆盖 D.S. al Coda、D.C. al Fine、Da Coda、Coda + DoubleCoda、目标缺失 Warning 与真实样本。
- GP 和弦指法图保真（M13）：新增 `entryFromDiagram()`，GP `Diagram` 为 6 弦时优先按 `base_fret`、`Fret`、`Fingering` 转成谱面条目，缺失弦记 `-1`；`inferBarres()` 只在同一手指同品的多个落点跨度 ≥ 2 时补横按。`tab-render-svg.js` 把 `span.diagram` 传给 `resolveChordEntry()`，GP 图带 `data-source="gp"`，内置库 / 生成候选仍是回退。真实 18 份 `.gp` 共 89 张图：65 张与内置库相同、12 张不同、12 张原本无库、0 张超出四品窗口；`一了白了` 的 G、`没那么简单` 的 Bb / Csus2 / F/A、`诗人的眼泪` 的 Gmaj7 均保留 GP 原 Voicing。`gpif-chord-diagram.test.mjs` 扩到 5 条。
- GP 人工 / 复杂泛音：`model.js` 把 `fret.harmonic` 改为 `{ fret, type, hfret, midi, fallback }`，保留 `natural` / `artificial` / `pinch`；`gpif.js` 新增 `pitchMidiOf()` / `harmonicMidiOf()` / `harmonicOf()`，人工 / pinch 优先读 `ConcertPitch` / `TransposedPitch` 的实际音高，缺失时按 `openMidi + fret + 12` 兜底并标记 `fallback`；自然泛音继续按同品普通音高发声。`audio-scheduler.js` 覆盖实际 MIDI 并输出 `harmonic_type` / `harmonic_fallback`；`tab-render-svg.js` 对人工 / pinch 加 `AH`；报告改为 `natural_harmonic` / `artificial_harmonic_fallback`。`gpif-harmonic.test.mjs` 3 条覆盖解析、发声与 360 宽谱面。真实首轨 `Artificial` / `PinchHarmonic` 为 0，只用合成夹具验证。
- GP 震音 / 装饰音：`gpif.js` 新增 `trillOf()`，兼容 Note 直下 `<Trill>` 与 `Property name="Trill">`，节点文本按辅助音 MIDI 读、按本弦空弦换算品数，写 `modifier.trill`（周期 120 tick、最多 16 次）；新增 `graceNotesOf()` 读取 Beat 级 `<GraceNotes>BeforeBeat</GraceNotes>` / `OnBeat`，装饰音 Beat 不占小节时间，`BeforeBeat` 提前 60 tick、`OnBeat` 提前 30 tick，主音 tick 不被改写。`audio-scheduler.js` 生成主音前的 `cut` 短事件与 trill 交替计划；`tone-voices.js` 把 trill 转成主音 / 辅助音 `step` 硬切换，有 trill 时不叠 vibrato、有推弦时不叠 trill；`tab-render-svg.js` 画 `trill-mark`（`tr`）与 `grace-mark`（斜线小音符）；报告新增“震音”“装饰音”计数并移出降级。`gpif-trill-grace.test.mjs` 5 条覆盖解析、装饰音不占时值、trill 调度、360 宽渲染与音高切换。真实 `Grace` 首轨口径 6 份 35 处，`白色公路.gp` 首轨 18 处；`Trill` 真实样本仍为 0。
- GP Let Ring / Ghost：`gpif.js` 在 Note 与 Beat 两处读取 `LetRing`、`Ghost`，写入 `fret.let_ring` / `fret.ghost`，报告新增“Let Ring”“幽灵音”计数并移出降级。`audio-scheduler.js` 按同弦下一个起音或本小节末截断 Let Ring，不跨过下一次拨弦；幽灵音力度乘 `0.45`，仍正常发声。`tab-render-svg.js` 给幽灵音画品数左右括号，Let Ring 只体现为发声延长。`gpif-letring-ghost.test.mjs` 3 条覆盖延长 / 力度 / 二者叠加、报告和 360 宽渲染。
- GP 揉弦：`gpif.js` 同时读取 Note 与 Beat 上的普通 `Vibrato`，新增 `modifier.vibrato`（`strength` / `rate_hz` / `depth_cents`），`stats.vibrato` 与 `mapped` 的“揉弦”计数；`VibratoWTremBar` 仍保留在降级并改称“摇把颤音”，降级检测同时检查 Note 与 Beat。`audio-scheduler.js` 输出 `event.vibrato`，`tone-voices.js` 用 `5.5 Hz` LFO 调制 `detune`，`Slight` 32 音分、`Wide` 60 音分；`tab-render-svg.js` 画 `vibrato-mark` 波浪线。同一音与推弦冲突时推弦优先，不叠加 LFO。`gpif-vibrato.test.mjs` 4 条覆盖映射 / 降级、调度、360 宽渲染与推弦冲突。
- GP 推弦：`gpif.js` 同时解析 `Bend` 的 `BendPoint`（`BendOffset` 0–60、`BendValue` 按 1/4 音）和 GP8 简式 `Bended`（`BendOrigin*` / `BendDestination*` 按全音百分比）；新增 `modifier.bend`，`audio-scheduler.js` 生成 `step` / `glide` 推弦计划，`tab-render-svg.js` 画 `bend-mark` 箭头与音程文字；报告将推弦计入 `mapped.bend`，不再记为降级。真实样本 `guitarpro8__faulty.gp` 解析 98 小节、144 处推弦，360 宽谱面 144 个推弦标记、无 `NaN`；`gpif-bend.test.mjs` 4 条覆盖全音推弦、释放、预推弦与 GP8 简式结构。谱面与报告已完成；用户反馈音频不好，音频部分后续重做。
- GP 琶音：`gpif.js` 同时读 Beat 直下 `<Arpeggio>` 与旧式 `Property`，`kind.strum.technique` 区分扫弦 / 琶音并保留 `Up` / `Down`；音频按 `60 ms` 逐音展开、不套扫弦力度衰减；谱面画波浪箭头与箭头头部；导入报告新增“琶音”计数。`model.js`、`audio-scheduler.js`、`tab-render-svg.js`、`editor.html`、`player.html` 同步。新增 `gpif-arpeggio.test.mjs` 4 条；真实样本 `还是会寂寞.gp` 解析 63 小节、18 个琶音、0 扫弦。
- GP 和弦图解析：`parseChordDiagram()` 读取 `DiagramCollection` 的弦数、品数、`baseFret`、`Fret` 与 `Fingering`，支持 GP8 的 `Index` / `Middle` / `Ring` / `Pinky` 枚举指法与高把位；`chordEvents` 与 `measure.chords` 携带 `diagram`。新增 `gpif-chord-diagram.test.mjs` 3 条与真实 GP7 夹具 `gp7-chord-diagrams.gpif`，覆盖 C / Cm / D / Dm、`baseFret=5` 与时间跨度。
- GP 真实样本审计：新增 [docs/GP_REAL_COVERAGE-0.2.3.md](../docs/GP_REAL_COVERAGE-0.2.3.md)，对 18 份真实曲谱 `6,610` 音符做四类计数与 7 项缺口逐项核对；混合 tuplet 与跨小节结尾有真实样本，其余 5 项书面豁免。补双附点、3/1 + 3/2 混合 tuplet、Slide `8/64/128` 结构守卫，不把合成样本冒充真实覆盖。

**修复**

- 谱面：和弦图与三连音同时出现时，`chordToStaffGap` 从 14 dp 增至 30 dp，三连音括号不再压住指法图。
- 谱面：休止符读取 `AugmentationDot`，附点时值继续计入 `duration`，并在休止符右侧绘制 `rest-dotted-mark`。
- GP 播放页返回按钮：`openGpLiteRecord()` 在 native 下补齐 `app=1`，与草稿入口共用 `appendNativeAppParam()`；GP 记录进入播放页后 `APP_MODE` 成立，左上角 `app-back` 恢复显示。GT 草稿入口保持 `draft=1&app=1`，非 native 不加 `app=1`。
- 三连音分组：`drawTuplets()` 改为每累计 `num` 个音收口一次，连续三连音不再合并成一条跨 6 个音的括号；17 bars 第 6 小节的 6 个三连音八分改为两条 `3`，第 10 小节连续三组也按组显示。新增 `tab-render-tuplet.test.mjs`。
- 嵌套反复：`buildGpPlayOrder()` 对每个 `|:` 收集到下一个 `|:` 之前的全部 `:|`，最后一个作外层、前面作共享起点内层；播放时递归展开内层，外层每遍先展开 body 再附对应结尾。17 bars 从旧的 20 步 / `37440` tick 修正为 24 步 / `45120` tick，外层 `[11–14]` 与内层 `[11–12]` 同时进入 `repeatBlocks`，第一遍落 m14、第二遍落 m15。新增 `gpif-nested-repeat.test.mjs`。
- 上下扫听感：`STRUM_STEP_SECONDS` 从 `12 ms` 调到 `18 ms`，新增 `STRUM_LEVEL_SWING = 0.1`，扫弦起手弦 `velocity` 约 `1.05`、收尾约 `0.95`；方向排序与 `offsetSeconds` 消费链保持原逻辑。`gpif-strum.test.mjs` 增加力度递减和调度器级起音断言，`gpif-accent.test.mjs`、`sheet-p3.test.mjs` 同步更新。

**变更**

- 无功能变更。

**验证**


- 2026-12-04：GitHub Release [`v0.2.4`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.4) 已发布，ID `469158360`；asset `GuitarShell-0.2.4.apk`，asset ID `832156056`，`5,119,533` 字节，digest `sha256:9ec759c5bd4c09f29caf2cd2a7b6ecaaaf2c7ce47e05a69da14a312b1ae91750`；tag 指向 `897e9d2`。正式包已安装到 Android 13 `ca14b16`，`versionName 0.2.4` / `versionCode 145`。
- 2026-12-04 M14：`gpif-directions.test.mjs` 9/9 通过；全量 `114/114` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。真实样本 `Shape of my heart.gp` 54 小节 / 93 步，m46 `D.S.` 回 m9、m32 `To Coda` 转 m47 `Coda Ⅱ`；`雨下一整晚.gp` 70 小节 / 36 步，m34 `DaCoda` 直接进 m69 `Coda`；`诗人的眼泪.gp` 38 小节 / 61 步，m38 `Fine` 只作记号。三份 `0` 条 `direction_*` Warning，360 宽预览无 `NaN`。dev 包 `dist/dev/GuitarShell-dev-20261204-1913-0c20ef5-dirty.apk`（`5,119,071` 字节，SHA-256 `D324CD52D1675B1ABA9C5F372B02897C84CDC708E29F225552D35B8AFA716229`）安装到 Android 13 `ca14b16`。`Shape of my heart` 第 9 小节 `Segno`、第 32 小节 `To Coda`、第 46 小节 `D.S.`、第 47 小节 `Coda Ⅱ` 可见；m46 播放后进度 `240.0 / 364.0 s` 回到 m9，m32 播放后 `336.5 / 364.0 s` 进入 m47。`雨下一整晚` m34 `→Coda` 可见，播放后 `104.6 / 108.0 s` 落到 m69。`诗人的眼泪` m38 `Fine` 可见，61 步未截断。三份无 `direction_*` Warning、无 `NaN`。
- 2026-12-04 M13：`gpif-chord-diagram.test.mjs` 5/5 通过；全量 `106/106` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。360 宽真实样本 `一了白了.gp` 预览、720 宽高把位 `没那么简单.gp` 预览均无 `NaN`；G / Em / Csus2 / F/A 等图带 `data-source="gp"`。M14 dev 包 `0.2.3-dev.20261204-1913` 安装到 Android 13 `ca14b16`。`一了白了` 4 小节 / 8 和弦，`F7M` / `Em` / `Am` / `G` / `F` / `G/B` 的 GP 图弦位与开弦 / 闷弦标记一致；`没那么简单` 12 小节 / 10 和弦，`F(no5)` / `C/E` / `Bb` / `F/G` / `Csus2 3fr` / `F/A 5fr` / `C7M` / `Dm/C` 逐小节可见，`3fr` / `5fr` 标签、横按条与按弦点正确，无 `NaN`。
- 2026-12-04 M12：`gpif-harmonic.test.mjs` 3/3 通过；全量单测 `104/104` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。合成样本 `m12-harmonic-test.gp` 1 小节 4 音符，`mapped 泛音 4`，`degraded` 为自然泛音 1 + 人工 / pinch 缺实际音高 1，事件 MIDI `[67, 73, 73, 90]`，360 宽 3 个 `AH`、无 `NaN`；真机 Info 显示“泛音 4、降级 2 类 / 2 项”，G 弦 12 品菱形无 `AH`、B 弦 2 品两处与高音 E 7 品菱形带 `AH`，播放 2.4 s 正常结束。真实 `白色公路.gp` 首轨 6 处自然泛音，Info 显示“泛音 6、降级 1 类 / 6 项：自然泛音按同品普通音高 6”，播放 2.0 / 171.4 s 正常；真实首轨人工 / pinch 为 0。dev 包 `dist/dev/GuitarShell-dev-20261204-1609-43901e2-dirty.apk`（`5,109,845` 字节，SHA-256 `F8BFAEE66154B67A5C4E3805A1E96CE483189BBA2AF29EEF04C7B498E102DF9D`）安装到 Android 13 `ca14b16`。
- 2026-12-04 M11：`gpif-trill-grace.test.mjs` 5/5 通过；全量单测 `100/100` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。合成样本 `m11-trill-grace-test.gp` 1 小节 3 音符，Info 显示“音符 3、震音 1、装饰音 1；降级 0 类 / 0 项”，第 1 小节高音 E 7 品上方 `tr`、B 弦 7 品左侧斜线小音符可见，播放 2.0 s 正常结束。真实 `白色公路.gp` 首轨 40 小节 454 音符、`装饰音 18`、`degraded` 仅自然泛音 6，360 宽 18 个 `grace-mark`、无 `NaN`；真机 Info 与解析一致，第 2 小节 D 弦 2 品左侧倚音斜线可见。dev 包 `dist/dev/GuitarShell-dev-20261204-1544-7cce39b-dirty.apk`（`5,106,250` 字节，SHA-256 `8429D921C61B5F31AE84E269EB2A723AB9E4A5D86A1AA7EF4414EC1C320D26A5`）安装到 Android 13 `ca14b16`；真实样本因导入器按内容哈希去重，使用附标记副本 `m11-white-road-v2.gp` 导入，乐谱内容不变。谱面 / 报告已确认；用户反馈震音没有震动感、装饰音谱面只显示主音未显示装饰音本音，两项转后续重做，不阻塞 M12。
- 2026-12-04 M10：`gpif-letring-ghost.test.mjs` 3/3 通过；全量单测 `96/96` 通过，`npm run check` 通过。真实样本 `白色公路.gp` 首轨 40 小节 472 音符，`Let Ring 2`、`degraded` 仅自然泛音 6（无 Let Ring），两处均延到小节末，360 宽无 `NaN`；`难忘的一天 尾奏solo 新修指法 练习.gp` 的 261 处 `LetRing` 位于第 2 轨，首轨读取口径下不计入 App 覆盖，`trackIndex: 1` 解析器校验为 261。合成样本 `m10-letring-ghost-test.gp` 2 小节 8 音符，`Let Ring 2 / 幽灵音 2`，第 1 小节 `(5)`、第 2 小节 `(7)` 括号可见。dev 包 `dist/dev/GuitarShell-dev-20261204-1522-8e077d0-dirty.apk`（`5,101,079` 字节，SHA-256 `EBDC9E5886CEB450A331379AAEF786E00839829E9D6B554CC846E3A6D840A653`）覆盖安装到 Android 13 `ca14b16`；真实样本 Info 显示“Let Ring 2”，合成样本 Info 显示“Let Ring 2 / 幽灵音 2”，播放 4.0 s 正常结束。用户反馈 Let Ring 延长时值正确但没有自然渐弱、Ghost 弱化不够明显，音频转后续重做。
- 2026-12-04 M9：`gpif-vibrato.test.mjs` 4/4 通过；全量单测 `92/92` 通过，`npm run check` 通过。合成样本 `m9-vibrato-test.gp` 2 小节 8 音符，普通揉弦 4、摇把颤音降级 1，360 宽 4 个 `vibrato-mark`、无 `NaN`；真实样本 `guitarpro8__faulty.gp` 98 小节，普通揉弦 0，`VibratoWTremBar` 22 处 Beat 属性覆盖 48 个音符，全部进入“摇把颤音”降级。dev 包 `dist/dev/GuitarShell-dev-20261204-1503-9b5fffe-dirty.apk`（`5,099,944` 字节，SHA-256 `95A614B50DF098F2628EB12D630FE7E11CD111FE4718638AFB7DFEA70F415A98`）覆盖安装到 Android 13 `ca14b16`；导入合成样本后 Info 显示“揉弦 4 / 摇把颤音 1”，第 1 小节首音、第 2 小节第 1/2/4 拍有波浪标记，第 2 小节第 3 拍摇把颤音无标记。用户反馈听不出揉弦与普通音的差别，音频转后续重做。
- 2026-12-04 M8：`gpif-bend.test.mjs` 4/4 通过；全量单测 `89/89` 通过，`npm run check` 通过。真实样本 `guitarpro8__faulty.gp` 的 144 处 `Bended` 全部进入 `mapped.bend`，`degraded` 仅剩 1 项技巧目标缺失；360 宽谱面 144 个 `bend-mark`、无 `NaN`。dev 包 `dist/dev/GuitarShell-dev-20261204-1438-59a9d0d-dirty.apk`（`5,098,001` 字节，SHA-256 `C9A9E3B51965C8DB03B4DEA79087AC6AA08D5DB4D3794B269CF7866614EA2811`）覆盖安装到 Android 13 `ca14b16`；打开 Marooned 后 Info 显示“推弦 144”，第 33 小节可见上推箭头与 `½` 音程文字。谱面 / 报告已确认；用户反馈推弦音频不好，音频待重做。
- 2026-12-04 M4：`gpif-strum.test.mjs` 4/4 通过，覆盖 18 ms 偏移、力度递减与调度器实际 `when`；全量单测 `75/75` 通过，`npm run check` 通过。dev 包 `dist/dev/GuitarShell-dev-20261204-1324-33e4e4b-dirty.apk`（`5,090,018` 字节，SHA-256 `E5356D4592652A8B382265474DC685A05984635976CA7B2B6695BE1DB629496D`）覆盖安装到 Android 13 `ca14b16`；17 bars 第 3–4 小节确认上下扫有方向差异，18 ms 速度合适，力度差略生硬但可接受。
- 2026-12-04 M3：`gpif-nested-repeat.test.mjs` 1/1 通过，断言 17 bars 完整 24 步顺序、总 tick `45120`、外层 `[11–14]` + 内层 `[11–12]`、m14 `[1]` / m15 `[2]`；全量单测 `74/74` 通过，`npm run check` 通过。dev 包 `dist/dev/GuitarShell-dev-20261204-1305-f27b7f0-dirty.apk`（`5,089,770` 字节，SHA-256 `843BBB5C2E7B847D93BE7CCA1C18FBC67FC21894FC94D2D974BC0E1D98C99FD4`）覆盖安装到 Android 13 `ca14b16`；播放页总时长 60.6 s，38.6 s 在 1 结尾 m14，41.6 s 回到 m11 第二遍。
- 2026-12-04 M2：`tab-render-tuplet.test.mjs` 1/1 通过；全量单测 `73/73` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。dev 包 `dist/dev/GuitarShell-dev-20261204-1240-38948ce-dirty.apk`（`5,088,079` 字节，SHA-256 `16972130EF253D1D5F10604384C96A4D76D66302670C5D970350563208FA142B`）覆盖安装到 Android 13 `ca14b16`；17 bars 第 6 小节两条 `3` 括号，第 10 小节连续三组也按组显示。
- 2026-12-04 M1 真机：dev 包 `dist/dev/GuitarShell-dev-20261204-1229-efa384b.apk`（`5,087,903` 字节，SHA-256 `ED2720A895BFD62EAAE738549E8EE4E284F8296742D04646B903261935ADA5BB`）覆盖安装到 Android 13 `ca14b16`。从书架打开 `17 bars test.gp`，左上角 `← 返回` 可见并点击回到书架；GT 草稿 `八小节弹唱骨架` 左上角返回正常。无头 Edge 360×900 模拟 native 得到 `?app=1`、`body.app-mode` 成立；非 native 不带 `app=1` 且返回按钮隐藏。
- 2026-12-04 M5：`gpif-arpeggio.test.mjs` 4/4 通过；全量 `79/79`，`npm run check` 通过。dev 包 `dist/dev/GuitarShell-dev-20261204-1342-3d0fd41-dirty.apk` 安装到 Android 13 `ca14b16`；真实琶音谱导入报告“琶音 18 / 扫弦 0 / 875 音符”，第 6 小节波浪箭头正常，播放推进到 20 s / m6–m7。60 ms 听感待用户确认。
- 2026-12-04 M6：`gpif-chord-diagram.test.mjs` 3/3 通过；全量 `82/82`，`npm run check` 通过。真实 GP7 夹具解析出 C / Cm / D / Dm，C 的 `frets` / `fingers`、`start_tick 0` / `end_tick 480` 与 `baseFret=5` 均已断言。
- 2026-12-04 M7：全量 `85/85`，`npm run check` 通过；18 份真实样本 `0 Error`、`4 Warning`（均为既有 `voice_conflict`），四类合计已映射 `8,549` / 降级 `16` / 忽略 `7` / 不支持 `0`。`一了白了.gp` 与 `白色公路.gp` 360×900 渲染无 `NaN`，分别出现 12 个 tuplet 标记与 5 个结尾括号。

## [0.2.3] — 2026-12-03

> 版本号 `0.2.3` / `versionCode 144`。M2–M9 GP 导入累积；正式版隐藏 Info，17 bars 样本归档。

**新增**

- GP 技巧谱面映射：GPIF 的 `Tie`、`HopoOrigin` / `HopoDestination`、`Slide` 映射为现有 `kind.tie` 与 `modifier.hammer` / `pull` / `slide`，六线谱恢复延音弧、`h` / `p` 与滑音 `s`；`kind.tie` 支持弦号，`findTieSource()` 按弦过滤，和弦内同 tick 多弦 tie 不再报 `ambiguous`。`gpif-import.test.mjs` 9/9 通过；`白色公路` 360×900 与 Android 13 真机 `12-faulty`（Marooned）技巧显示复核通过。
- GP 技巧发声映射：播放层按 `tie -> legato -> tie` 发声链生成事件，tie 延长时值且目标音不重复拨弦，h/p 目标音不重新拨弦、在同一条振荡器上改音高，slide 从源音连续滑到目标音高；`model.js` 的 h/p/slide 支持显式 `target_tick` / `target_string`，`tone-voices.js` 支持 `bends`、8 秒长音与延音平台包络。新增 `audio-techniques.test.mjs` 6 条，全部 32 个测试入口通过，`npm run check` 通过；`白色公路` 360×900 实际播放无 console error，Android 13 `dev 1729` 播放 Marooned 的 m27 勾弦与后续滑音、延音路径无 WebAudio 异常。
- GP 扫弦映射：GPIF 的 Beat `Brush/Direction` 映射为 `kind.strum`，真实样本 `三套二节奏练习.gp` 解析出 32 个扫弦（16 下 / 16 上）；谱面画箭头，音频按方向以 12ms 展开且被扫弦覆盖的 note 不重复拨弦；`techStats` 增加扫弦计数。新增 `gpif-strum.test.mjs` 3 条。
- GP 歌词映射：GPIF 的 Beat 级 `<Lyrics><Line>` 写入 `measure.lyrics`，按 Beat `tick` / `duration` 对齐，`-` / `_` 延音延长前字；真实样本 `guitarpro8__lyrics-placement-below-tab.gp` 解析出 `A/B/C/D` 四拍，`techStats` 增加歌词计数并进入 `技巧映射` Info；无歌词谱不增加歌词行。新增 `gpif-lyrics.test.mjs` 3 条。
- GP 重音映射：普通音符 `<Accent>` 写 `modifier.accent`，扫弦拍首重音保留 `kind.strum.accent`；谱面普通音符画品数上方短横线，扫弦箭头加粗到 `4.2`；播放层重音 `velocity 1.25`、普通 `1`，`makeNote()` 把力度传给 `createToneNote()` 的 `level`；`techStats` 增加重音计数。真实样本 `三套二节奏练习.gp` 解析出 12 个重音扫弦。新增 `gpif-accent.test.mjs` 3 条。M9 修正：`Accent` 是位掩码，`0x01` 为断音、`0x04` / `0x08` 才是重音，`0x10` tenuto 不计重音。
- GP 记号收口：休止按 `duration` 画全 / 二分横块与四分 / 八分折线；`AugmentationDot` 与 `PrimaryTuplet` 写入 `modifier.dotted` / `tuplet` 并画附点与三连音括号；自然泛音显示菱形并按同品普通音高发声；`PalmMute` 写入 `fret.palm_muted`，画 `PM`、力度 0.55、时长上限 0.18s；`Staccato` 写入 `modifier.cut`，画品数上方小点、时长上限 0.12s；`Muted` 仍是 `x` 且静音。新增 `gpif-notation.test.mjs` 3 条，合成样本覆盖 3/4 与 6/8，真实 6/8 样本 `再见了 最爱的人.gp` 播放器 chip 与布局通过。
- GP 结尾 / 反复 / 双声部：`1 3` 多遍结尾、repeat count > 2 与跨小节结尾组统一进入 `metadata.play_order` 和 `report.structure`；repeat close 的 `count` 写入 `measure.repeat_count`，结尾组写回 `ending_start` / `ending_end` / `ending_label`，跨小节结尾画一条连续顶线，跨 system 续段不重复编号。双声部同弦冲突改为 `Warning · voice_conflict`，保留主声部、冲突声部不发声，并计入 `report.degraded`。新增 `gpif-repeat.test.mjs` 6 条。
- GP 滑音与循环边界：`Slide@Flags` 按位拆分为滑入（16 / 32）与滑出（1 / 2 / 4 / 8 / 64 / 128），滑入只在目标音写 `modifier.slideIn` 并画独立进入线，不再错误配对下一个音；`slide` 与 `slideIn` 分开计数，报告可见“滑音 11、滑入 6”。循环起点落在 tie 目标时，目标音独立起音，不再被循环外源音吞掉；循环加速后长音、bend 与 slide 按当前遍 tempo 重算，跨遍长音在循环边界截断。新增 `gpif-slide-loop.test.mjs` 7 条。
- GP 导入报告：`parseGpif()` 新增 `report`，统一给出轨号 / 轨名、6 弦调弦、capo、初始 BPM、初始拍号、小节数、原始音符数、首末发声 tick、反复结构，以及已映射 / 降级 / 忽略 / 不支持四类类型与数量；播放器 Info 改为 `Info · import_report`，原 `technique_map` 不再单独输出。`mapped` 与 `techStats` 对账，`degraded` 扫 note 级推弦、揉弦、`LetRing`、`Ghost`、`Tap`、`Slap`、`Pop`、`Trill`、`GraceNote`、泛音发声口径与技巧目标缺失，`ignored` 汇总变速 / 非采用轨，变拍号改由 `structure.timeSignatureChanges` 记录，`Muted` 死音与手掌闷音分开计数。新增 `gpif-import.test.mjs` 报告对账断言，`gpif-notation.test.mjs` 补合成样本报告字段。
- GP 重音位掩码 / 曲中变拍 / GP5 拒绝：`Accent` 按位拆分，`0x01` 断音写 `modifier.cut` 并画品数上方小点，`0x04` / `0x08` 才写 `modifier.accent`，`0x10` tenuto 不计重音；`measure.time_signature` 逐小节写入，`audio-scheduler` 按所在小节生成 click，`tab-render-svg` 在变化小节起点标注拍号，播放器 chip 显示“变拍 3/4、6/8”，`report.structure.timeSignatureChanges` 记录变化小节，`ignored` 不再包含变拍号；GP3–GP5 文件头允许 1 字节长度前缀，前 64 字节命中 `FICHIER GUITAR` 即返回 `gp_old_format`。新增 `gpif-meter.test.mjs` 2 条，扩充 `gpif-accent.test.mjs` 与 `gpif-import.test.mjs`。
- GP3–GP5 选择器可达性：`detectScoreFormat()` 的 `GP_EXTENSIONS` 增加 `gp3/gp4/gp5`，文件输入 `accept` 同步加入 `.gp3/.gp4/.gp5`；真实 `.gp5` 不再被当成未知格式、只弹“没有找到支持的格式”，而是进入 GP 分支并给出“检测到 GP3–GP5 旧格式”的专用提示。新增 `score-format.test.mjs` 2 条。

**变更**

- M8–M12 音频听感统一转专项：用户反馈 M8 推弦、M9 揉弦、M10 Let Ring / Ghost、M11 震音、M12 泛音均未达到听感要求；已汇总到 [docs/GP_AUDIO_ISSUES.md](../docs/GP_AUDIO_ISSUES.md)（A1–A6），建议单独一版集中处理。第三批 M8–M12 已归档，音频问题不阻塞第四批 M13–M14。
- 播放器 Info 只对 dev 可见：正式构建隐藏 `Info` 诊断块，`Warning` / `Error` 仍保留；dev 构建通过播放器 `v` 中的 `-dev.` 或本地 `dev=1` 显示全部诊断。正式版不再把“变拍 / 结尾 / 导入报告”等调试信息堆在曲谱上方。
- 17 bars 样本整理：`gp-lite/17 bars test/` 移入 `gp-lite/samples/gp/17-bars-test/`，文件统一为 `17-bars-test.gp` / `.gpx` / `.gp5`；README 按 App 实际解析重写，明确第 16 小节为单声部、和弦列不生成和弦图、`.gp5` 只走拒绝路径；`gpif-import.test.mjs` 的真实 `.gp5` 路径同步。

**验证**

- dev 包 `dist/dev/GuitarShell-dev-20261203-1729-cc84f2a-dirty.apk`，`5,065,632` 字节，SHA-256 `0B2F45C8E1888147949307BF7039146D38869B08645E0135E9C445893E9A14F4`；`versionName 0.2.2-dev.20261203-1729` / `versionCode 143`，已覆盖安装到 Android 13 真机 `ca14b16`。
- 2026-12-03 GP 导入直接映射 M1：新增 `gpif-mapping.test.mjs` 4 条（休止 / 和弦跨度、附点 / 三连音、泛音 / 闷音、3/4 与 6/8），4/4 通过；全量 `node --test` 52/52，`npm run check` 通过（46 个 JS 文件）。矩阵确认附点 720、三连音 160、泛音 `note.fret.harmonic`、闷音 `note.fret.muted`；扫弦 / 歌词 / 重音 / 切音仍缺实现，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M2：`gpif-strum.test.mjs` 3/3 通过；全量 `node --test` 55/55，`npm run check` 通过（46 个 JS 文件）。真实样本 `三套二节奏练习.gp` 3 小节、99 音符、32 扫弦（16 下 / 16 上），`techStats.strum = 32`；360×900 页面可见箭头。歌词 / 重音 / 切音仍缺实现，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M3：`gpif-lyrics.test.mjs` 3/3 通过；全量 `node --test` 58/58，`npm run check` 通过（46 个 JS 文件）。真实样本 `guitarpro8__lyrics-placement-below-tab.gp` 1 小节 4 拍，歌词 `A/B/C/D` 对齐 `tick 0/480/960/1440`，`techStats.lyrics = 4`；360×900 播放器页面可见歌词行与“技巧映射：歌词 4”。重音 / 切音仍缺实现，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M4：`gpif-accent.test.mjs` 3/3 通过；全量 `node --test` 61/61，`npm run check` 通过（46 个 JS 文件）。真实样本 `三套二节奏练习.gp` 32 个扫弦、12 个重音扫弦，`techStats.accent = 12`；合成样本覆盖普通单音重音与扫弦拍内多弦只计一次；360×900 播放器页面可见加粗扫弦与“技巧映射：扫弦 32、重音 12”。切音仍缺实现，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M5：`gpif-notation.test.mjs` 3/3 通过；旧测试改为新行为断言后全量 `node --test` 64/64，`npm run check` 通过（46 个 JS 文件）。合成样本 `m5-notation.gp` 的 `techStats` 为休止 2、附点 1、三连音 3、泛音 1、手掌闷音 1、切音 1，360×900 页面可见全部记号；真实 `白色公路.gp` 泛音 >= 6，真实 `再见了 最爱的人.gp` 播放器 chip 为 `6/8`、2 小节、`total = 2880`、无 NaN。Note 级手掌闷音 / 切音与 3/4 目前只有合成样本，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M6：`gpif-import.test.mjs` 报告对账 1 条 + `gpif-notation.test.mjs` 报告字段断言通过；全量 `node --test` **65/65 通过**，`npm run check` 通过（46 个 JS 文件）。真实 `Marooned` 报告为轨 1「David Gilmour」、98 小节、708 音符、发声 `17280–183360`、已映射 1176 / 降级 163 / 忽略 5 / 不支持 0；合成 `m5-notation.gp` 为 4 小节、17 音符、已映射 26 / 降级 1 / 忽略 2。360×900 报告页显示全文，无 NaN。版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M7：`gpif-repeat.test.mjs` 6/6 通过；全量 `node --test` **71/71 通过**，`npm run check` 通过（46 个 JS 文件），`npm run build:gp-lite` 重生成 `player.html` / `editor.html`。真实 `guitarpro7__repeat-close-alternate-endings.gp` 为 repeat count 4、`1 3` / `2` 两组结尾，`playOrder = [0,1,0,2,0,1,0,2,3,4]`，无 `ending_span` 不支持项；`白色公路.gp` 第一结尾 19–22 小节、第二结尾 23 小节，19–22 均带 `ending_start=18` / `ending_end=21`；`诗人的眼泪.gp` 第 1–4 小节冲突 1/2/2/1，共 6 个被覆盖音符，4 条 issue 均为 `Warning`，报告“降级 1 类 / 6 项”。360×900 预览无 NaN。版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M8：`gpif-slide-loop.test.mjs` 7/7 通过；全量 `node --test` **78/78 通过**，`npm run check` 通过（46 个 JS 文件），`npm run build:gp-lite` 重生成 `player.html` / `editor.html`。真实 `难忘的一天 尾奏solo 原速.gp` 为 33 小节、283 音符，`slide = 11`、`slideIn = 6`、`technique_target = 0`；`Marooned` 保持 `slide = 28`、`technique_target = 1`，`白色公路.gp` 保持 `slide = 12`。360×900 预览无 NaN。版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M9：`gpif-accent.test.mjs` 4/4、`gpif-meter.test.mjs` 2/2、`gpif-import.test.mjs` 12/12、`score-format.test.mjs` 2/2；全量 `node --test` **85/85 通过**，`npm run check` 通过（v0.2.2，46 个 JS 文件），`npm run build:gp-lite` 重生成 `player.html` / `editor.html`。17 bars 为 `accent = 1`、`cut = 12`、`muted = 12`，第 4 小节 `accent = 0`；第 9 小节 3 个四分 click、第 10 小节 6 个八分 click、第 11 小节恢复 4 个四分 click；`report.ignored = []`，`timeSignatureChanges` 为第 9/10/11 小节；`.gp5` 返回 `gp_old_format`。360×900 预览无 NaN。
- 2026-12-03 M8/M9 真机批次（dev 2250，Android 13 `ca14b16`）：17 bars 导入成功，第 4 小节第 1、5 个八分为 `x`、第 3、7 个八分为切音点、无重音；第 9 小节 `3/4`、第 10 小节 `6/8`、第 11 小节 `4/4` 标签可见，第 10 小节按 3 组两音连梁显示 6/8；打开节拍器从第 9 小节播放到第 10/11 小节，拍号与分组一致。选择真实 `17-bars-test.gp5` 弹出“部分 GP 谱无法导入 / 检测到 GP3–GP5 旧格式”，专用拒绝路径确认可达。
- M9 dev 包 `dist/dev/GuitarShell-dev-20261203-2250-3617aca-dirty.apk`，`5,087,776` 字节，SHA-256 `81DC3A0BB7197F8DB6B3FCF0E1E617CEF3402FC86A39C2BCF0D99DD2B10A16EF`；`versionName 0.2.2-dev.20261203-2250` / `versionCode 143`，已覆盖安装到 Android 13 真机 `ca14b16`。文件名带 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`，构建内容为 `3617aca`。
- 2026-12-03 M9-E Info 收口：dev 包 `dist/dev/GuitarShell-dev-20261203-2322-4712abc-dirty.apk` 在 `ca14b16` 打开 17 bars，播放器顶部正常显示 5 条 Info（`time_change`、2 条 `ending`、`repeat_normalized`、`import_report`）；同一设备覆盖 `0.2.3` 正式包后 Info 区块消失，顶栏 `变拍 3/4、6/8`、`Key C major`、`17 小节` 保留，谱面视口从约 468px 恢复到更大高度。
- 2026-12-03：GitHub Release [`v0.2.3`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.3) 已发布，ID `467958889`；asset `GuitarShell-0.2.3.apk`，asset ID `827814439`，`5,087,947` 字节，digest `sha256:a9a6609295270466691281aeb3bd7bcc8af66a30edb4c19f16896bcc7d1a39cd`；tag 指向 `83b5ba2`。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2147-b4251c8-dirty.apk`，`5,084,791` 字节，SHA-256 `7DD92B86EBADF0E603997D7D847C9480C6900689DFC1FE7B83191E28D45019D9`；`versionName 0.2.2-dev.20261203-2147` / `versionCode 143`，已包含 M2–M8，尚未做本轮真机验收。文件名带 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`，构建内容为 `b4251c8`。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2048-e1a9fd5-dirty.apk`，`5,078,689` 字节，SHA-256 `16E6C704133C24626253AD395F3030D7B0166E1BF79F74BB23DA6BF5441F179A`；`versionName 0.2.2-dev.20261203-2048` / `versionCode 143`，已包含 M2–M6，尚未做本轮真机验收。文件名带 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`，构建内容为 `e1a9fd5`。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2116-02eab71-dirty.apk`，`5,081,365` 字节，SHA-256 `8CB8AA594A5B8D5F134B5EB8C336DF1E00970C5D40E0DFAA954A6026F9086BC7`；`versionName 0.2.2-dev.20261203-2116` / `versionCode 143`，已包含 M2–M7，尚未做本轮真机验收。文件名带 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`，构建内容为 `02eab71`。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-1949-f203d59.apk`，`versionName 0.2.2-dev.20261203-1949` / `versionCode 143`，已包含 M2 扫弦、M3 歌词、M4 重音；尚未做本轮真机验收。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2022-1d7faf2.apk`，`5,074,520` 字节，SHA-256 `70D24AED0C75C43DF631CD39C1603C87DDCA824D77656120B613F024BB7E375C`；`versionName 0.2.2-dev.20261203-2022` / `versionCode 143`，已包含 M2–M5，尚未做本轮真机验收。

## [0.2.2] — 2026-12-03

> 版本号 `0.2.2` / `versionCode 143`。从 `0.2.1` 之后的 dev 累积；四项新增与两项修复均已在 dev 包真机验收，正式包最终复核按用户决定跳过。

## [Unreleased]

**新增**

- GP-lite 音符音量：更多面板新增「音量」滑杆，只控制音符 / 试听音符，不改变节拍器 click。`50%` 对齐旧版音符响度，默认 `75%`，`100%` 约 `+12 dB`，`0%` 静音；全局记忆，切谱不重置。浏览器探针 360×900 / deep 与真机听感复核通过。
- GTM 六线谱暗色：渲染器改用与播放器一致的暖黑 token（底色 `#171411`、谱面文字 `#EAE3D9`、弦线 `#5A5046`、强调 `#D99E6A`），覆盖背景、弦线、品数、和弦指法图、歌词、连音线、扫弦、循环高亮与播放头；播放页按 `gs_theme` 传入主题，切换主题时重绘当前可视窗口，浅色保持原样。浏览器探针 360×900 / deep 通过，浅色 / 暗色切换无残留蓝黑或白底。
- 阅读器自动全屏：图片、PDF、TXT / Markdown 点击进入即铺满 App 视口，隐藏 GuitarShell 标题栏与四 Tab，保留 Android 状态栏；顶栏常驻 44px，左侧返回、标题紧挨返回左对齐并省略，右侧三个点，更多菜单从顶栏下方展开。移除手动全屏按钮与 `F` 快捷键；`Esc` 非禅定直接回书架，禅定中先解锁；Android 返回不再经过“退出全屏”第二层。`gs_022` 在 360×900、360×800 与 320×800 浏览器回归通过，含长标题、禅定、返回与自动全屏断言。
- 内置示例谱：首次空库启动自动注入 5 份示例（GTM 八小节弹唱骨架、CHO 晨练和弦、TXT 小星星、两页和弦图 PDF、单页和弦图 PNG），统一 `示例` 标签与 `示例-` 前缀；按 `fileHash` 去重，播种中断后下次启动补齐，已有乐谱用户升级不塞入，删除后不自动补，清空本机数据后下次启动恢复。样谱进入备份 / 云同步 / 删除流程；构建复制 `samples/builtin`，Service Worker 预缓存 5 份资产。`gs_031` 360×900 首次启动、封面、PNG / PDF 自动全屏、去重、重播种与备份恢复路径通过，并完成真机首启与覆盖升级复核。

**修复**

- 禅定模式顶栏固定：进入禅定不再隐藏 44px 顶栏，标题、返回、更多保持原位，谱面与内容不再上移；返回可点并直接回书架，更多禁用，Android 系统返回 / 边缘滑动仍被禅定锁拦截。`gs_022` 360×900 / 360×800 通过，顶栏、内容位移、返回与禁用状态均有断言。
- GP-lite 音量滑杆焦点环：点按 / 拖动不再出现系统蓝色焦点框；Android WebView 的 tap highlight 置为透明，键盘 Tab 聚焦保留 `2px` 暖色 `--accent-soft` 细环。音量映射、持久化与节拍器隔离不变，探针 360×900 / deep 通过。

**验证**

- 统一 dev 包 `dist/dev/GuitarShell-dev-20261202-1601-add470b.apk`，`5,015,649` 字节，SHA-256 `6402F75BE7F64BD1E41A291EBFBCF95438D3EEDA3A83C39D303110229FAA1089`；`versionName 0.2.1-dev.20261202-1601` / `versionCode 142`，`adb install -r` 覆盖安装到真机 `ca14b16`（`23049RAD8C` / Android 13），A/B/C/D 关键路径通过。
- 禅定顶栏 / 音量焦点环 dev 包 `dist/dev/GuitarShell-dev-20261202-1652-b947351.apk`，`5,015,696` 字节，SHA-256 `50BD2F1BB1D7405F70DEF89015EFE60630CEC62DC513F9CFAF6F6D8F44B58D3B`；`versionName 0.2.1-dev.20261202-1652` / `versionCode 142`，已覆盖安装到真机 `ca14b16`；禅定通过，音量滑杆仍有短暂蓝色框。
- 音量 tap highlight 修复包 `dist/dev/GuitarShell-dev-20261202-1701-2f28f59.apk`，`5,015,741` 字节，SHA-256 `EFE317D19CB70AC3D5714472D277B2B5B7FF9A08DB21D5F80AF3853F2D2757D5`；`versionName 0.2.1-dev.20261202-1701` / `versionCode 142`，已覆盖安装到真机 `ca14b16`。
- 2026-12-02 真机复测通过：禅定顶栏、页面返回、系统边缘返回、更多禁用均符合；GP-lite 音量滑杆点按 / 拖动的蓝色框已消失。任务书归档到 `docs/archive/CURRENT_TASK-0.2.1-dev-reader-zen-volume.md`。
- 浏览器：`gs_022` 360×900、`gs_031` 360×900 通过；A 音量与 B 暗色探针 360×900 / deep 通过；`npm run check` 通过（45 个 JS 文件，SW 缓存与版本一致）。
- 2026-12-03 发版前 L2：`gs_022`、`gs_023`、`gs_018`、`gs_031` 在 360×900 / deep 通过；GP-lite 音量 / 暗色探针通过。
- 2026-12-03：GitHub Release [`v0.2.2`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.2) 已发布，ID `467301555`；asset `GuitarShell-0.2.2.apk`，asset ID `825737653`，`5,015,730` 字节，digest `sha256:1306af62615ebda12d91ef4865a24a744f79b8b16d0d83b01ad085b82ae3f6da`；tag 指向 `acfff8f4e431b589edcb73b40bf15c651d1e1110`。正式包最终真机复核按用户决定跳过。

## [0.2.1] — 2026-12-02

> 版本号 `0.2.1` / `versionCode 142`。从 `0.2.0` 之后的 dev 累积；GP-lite 练习交互 A–D 与练习连续性改动均已真机验收。

> GP-lite 实验与 V3 开发流水已移入 `docs/history/gp-lite/DEVLOG.md`（仅本地参考，不入库），本段只保留面向稳定版的变更。
> 本版包含 GP-lite 谱面禁选 / 从头播放 / 点击定位 / 编辑页语法帮助，以及横屏、补记、常亮、上次位置、循环与加速等练习连续性改动。

## [Unreleased]

**新增**

- GP-lite 谱面文字禁选：播放页 `#stage` 及其子节点禁用文字选择、长按呼出和拖动 / 右键菜单，避免练习时误选谱面；不影响编辑页、输入框、按钮和更多面板。
- GP-lite 从头播放：暂停且位置超过起点时，播放按钮右侧出现「从头」；循环开启时从循环起点开始，重走预备拍；普通「继续」仍从暂停位置恢复。
- GP-lite 点击谱面定位：循环未勾选时，单击 GTM 谱面按 `1/4` 拍吸附，单击 ChordPro 歌词或和弦按最近和弦起点定位；暂停只移动播放头，播放中继续播放；循环勾选时保留点小节选循环。
- GP-lite 编辑页语法帮助：源码面板标题行新增入口，内置 GTM / ChordPro 两段支持项、最小示例和常见错误；支持关闭按钮、遮罩点击与 Esc，断网可用，窄窗口不溢出。
- GP-lite 横屏练习：进入播放页后跟随系统旋转开放横屏，退出、切后台或返回主应用恢复竖屏；主应用仍锁竖屏。横屏下压缩顶部信息与播放控制，六线谱宽度上限从 760 放宽，长谱每行可容纳更多小节；不新增横屏按钮，不改 PWA manifest 的竖屏锁定。
- GP-lite 手动补记练习：播放器“更多”面板新增“记录本次练习”，只累计实际播放时长（暂停、切后台不计），播放满 1 分钟后可写入一条 `GP-lite · 曲名` 记录；每次页面会话最多一条，不自动记录、不合并同曲同日。记录先进入待同步队列，返回主应用后落库并刷新练习记录页。2026-12-02 用户真机验收通过。
- GP-lite 练习页常亮：页面可见时优先通过原生 `KeepAwake` 保持屏幕常亮，Web 端回退 Screen Wake Lock；切后台、退出练习页立即释放，回前台或从往返缓存恢复时重新申请。练习中暂停看谱、调手型也不熄屏，不新增开关。
- GP-lite 记住上次练习位置：按 `score:<scoreId>:<内容哈希>` 保存 `tick`、可视位置、BPM、变调夹、循环与加速配置；书架、阅读器与文件选择器统一传 `scoreId`，无 `scoreId` 时用内容哈希兜底。重新打开同一份谱恢复到上次 tick 并停在暂停态，不自动播放。
- GP-lite 点小节循环：循环开启后点谱面小节，第一次选中单节、第二次以两次点击为范围、第三次重新从单节开始；选中范围高亮，起止下拉保留用于精确调整。播放中改范围暂停并保留 tick。
- GP-lite 逐步加速：循环内按目标 BPM、步进和每 N 遍在循环边界升速，到目标后保持；关闭循环、改范围、手动改 BPM、停止都会退出加速并保留当前 BPM；重新打开恢复配置但不自动开始。

**修复**

- 无扩展名或 MIME 为 `application/octet-stream` 的文本谱导入：文件名 / 扩展名 / MIME 都不可靠时，读取前 8 KB 识别 GP-lite 六线谱与 ChordPro，分别补 `.gtm` / `.cho` 后入库；普通文本与二进制仍按原逻辑拒绝，不改 Android 系统文件选择器的 `BIN file` 文案。
- GP-lite 补记时间按点击时保存，不再被主应用落库时间覆盖。
- 循环边界回调按真实边界生效，不再因 lookahead 提前把播放头拉回循环起点，也避免把下一遍 BPM 记到当前遍。
- 加速到目标后暂停 / 继续不再把目标自动抬高；重新打开仍保留目标、步进与遍数配置。
- 关闭循环再开启保留原加速目标；只有用户主动勾选加速时才把不高于当前 BPM 的目标抬到可加速区间。
- 循环开启后，加速行的「每 __ 遍 + __」不再显示空白；空值回退到「每 2 遍 +5」，步进 / 遍数越界夹到 `1–20` / `1–8`。

**变更**

- 网页版 GP-lite 的 `gp-lite/player.html` / `editor.html` 未入库导致 404；生成页已提交，并刷新 Service Worker 缓存，`.cho` 可从书架正常进入练习。
- 文档目录重组：生效规范移入 `docs/Standard/`，旧 GP-lite 流水与制谱引擎资料归档到 `docs/history/`（仅本地参考，不入库）；根文档、目录树与链接同步更新。
- 服务层按功能域拆分：`js/services/` 的 28 个文件移入 `storage / audio / share / score / app / ui` 六个子目录，只改路径与 import，不改业务行为。

**验收**

- 统一 dev 包 `dist/dev/GuitarShell-dev-20261202-1423-54401f8.apk`，`4,878,720` 字节，SHA-256 `C7FD0171E22C5809725D766C015292060EB5397DB895303827880A61EA15CBBF`；`versionName 0.2.0-dev.20261202-1423` / `versionCode 141`，`adb install -r` 覆盖安装到真机 `ca14b16`（`23049RAD8C` / Android 13），顶栏显示 `dev 1423`。
- A 通过：ChordPro 歌词行与 GTM 六线谱区域各长按滑动 1.3 秒，均未出现文本选择手柄或系统选择菜单。
- B 通过：播放到 `2/2` 小节后暂停成功，显示「继续」「从头」「已暂停 1/2 小节」；点「从头」重新进入「预备拍 1/4」并从起点播放。实测暂停按钮有效命中在 `163,400` 附近，`163,367` / `150,360` 未触发，仅记录为坐标偏差。
- C 通过：ChordPro 播放中点击 `520,760` 定位到第 1 小节第 3 拍并暂停；GTM 暂停态点击第 6 小节定位到第 6 小节第 1 拍。循环勾选时点小节选循环的分支本轮未复测。
- D 通过：APK 的 `body.app-mode` 按设计隐藏编辑 / 打开入口，改在真机 Chrome 通过 `adb reverse` 打开编辑页；CDP 360 视口下 `innerWidth=360`、页面与正文 `scrollWidth` 分别为 `360` / `321`，弹层 `322×860.4`，卡网格单列 GTM 3 张 / ChordPro 3 张，无页面级横向溢出；关闭按钮、遮罩点击、Android 返回键均关闭并将焦点还给「语法帮助」；内容内联，无外部资源依赖。
- 测试结束，设备已停在书架；本地 HTTP 服务、`adb reverse` 与 CDP forward 已清理。D 的 APK WebView 入口不在本阶段范围。
- 正式版 `dist/GuitarShell-0.2.1.apk`，`4,879,021` 字节，SHA-256 `1FFE0A0CF7413B737B8F1B3871DFE6CE9171B65E8F04AA4EF39B967CA6A5B354`；`aapt` 校验 `com.guitarshell` / `0.2.1` / `142`，`apksigner` v1 / v2 校验通过；真机 `ca14b16` 覆盖安装后顶栏显示 `v0.2.1`，书架数据保留，恢复位置、播放 / 暂停、从头、点击定位、横屏与更多面板均复核通过。
- GitHub Release [`v0.2.1`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.1) 已发布，ID `465924291`；asset `GuitarShell-0.2.1.apk`，asset ID `821032555`，`4,879,021` 字节，digest `sha256:1ffe0a0cf7413b737b8f1b3871dfe6ce9171b65e8f04aa4ef39b967ca6a5b354`；tag 指向 `6efa0f56031038f89787c7e877bd5c728a4beb7c`。

## [0.2.0] — 2026-12-01

> 版本号 `0.2.0` / `versionCode 141`。GP-lite 从实验模块转为正式功能，以 `0.1.30` 用户可见状态为基线；不含 dev 中间态和内部迁移细节。

## [Unreleased]

**新增**

- GP-lite 全屏练习视图：书架中的 `.gtm` / `.cho` 卡片可直接进入，支持六线谱与和弦谱渲染、播放 / 暂停 / 继续、播放线、页面跟随、预备拍、节拍器和循环。
- 练习速度控制：BPM 30–240 可调，原速一键复位；提供音色切换与试听。
- `.gtm` 变调夹：0–7 品，只改变播放音高，不改谱面、和弦名和解析结果；`.cho` 不显示变调夹控件。
- 书架 `.gtm` 导入与 `GT` 角标；`.cho` 使用 `CHO` 角标。卡片保留「源码 / 原谱」二级按钮，可回到原阅读器。
- 桌面与 Web 端支持 ChordPro 编辑并保存 `.cho`；Android App 内只读。
- GP-lite 页面随正式包内置并纳入离线缓存，断网也能打开练习。
- Android 返回键优先回到书架。

**变更**

- `.cho` 卡片默认从原阅读器改为 GP-lite 练习视图，原谱入口保留为二级按钮。
- 阅读器顶栏收为「返回 / 标题 / 更多」，打卡、保存进度、书签和拆分收进「更多」。

- GitHub Release [`v0.2.0`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.0) 已发布，ID `464439176`；asset `GuitarShell-0.2.0.apk`，asset ID `816369103`，`4,857,060` 字节，digest `sha256:83594aa605588f2071ea6af22cbe4ada782c59ea701343be1634ec841b8bb7be`；tag 指向 `4a94c2d692d479a0f3c45596278dca6391c99852`。

