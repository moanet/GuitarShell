# CURRENT_TASK-0.3.9-dev-shelf-metronome-batch

- **状态**：**代码与真机验收均完成，待合并发版**（2026-12-17 立项；T1 `b6523d2`、T2 `9c56fd8`＋二轮 `7441ac3`、T3 `6e55f19`＋二轮 `27d4187`、T4 `b66b336`，SW 缓存 `c97cca7`；2026-12-17 由用户本人在 dev 包 `20261217-1216-c97cca7` 真机验收，反馈「全部都解决了」）。本档为「阶段四前插批」，讨论定稿后直接立项；`docs/plan/` 留同名预制原件（本地 ignored、不入库），根 `CURRENT_TASK.md` 为入库活跃开发档，**待与阶段四前后续任务合并发版后**再归档 `docs/archive/0.3.X/` 并重建空闲模板（当前不发布、不归档）。
- **基线**：`0.3.9` / `versionCode 160`（2026-12-15 已发布，tag `v0.3.9`）；立项时 dev HEAD `960c698`。dev 累积默认末位 +1 为 `0.3.10`，本批**不预占版本号**，合并发版时按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定；真机验收已通过（2026-12-17），但仍需当轮明确「发布」才碰正式版本号 / `main` / tag / Release；本批按用户定调暂不单独发 `0.3.10`，待阶段四前后续任务合并发版。
- **上一档**：CI 真机测试接入 C1–C6（已归档 [docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-ci-real-tests.md](docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-ci-real-tests.md)）；阶段三 base-sheet / ②预节拍选择器已真机验收归档；Palette Lab 为本地实验档、不发版。
- **依据**：[TASK.md](TASK.md) §4 活跃待办与 §6.1 发布门禁、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[CHANGELOG.md](CHANGELOG.md)。

> 本档解决用户 2026-12-17 提出的 4 个体验问题：阅读器内 mini 节拍器快速改拍号、书架按「最近阅读」排序、书架高密度显示布局、GP-lite 不跟随系统外观。前三项为功能增强，第四项为 bug 修复；全部随阶段三已验收 UI 改动**合并发版**，不单独发 0.3.10。

## 本档目标

1. 练琴时在阅读器 mini 节拍器上一键切换常用拍号，不必退回主节拍器设置，且与主节拍器保持同一套拍号 / 重音（单一数据源）。
2. 书架支持「最近阅读」排序与列表 / 小图标两种高密度布局：最近看的谱排在前面，一屏展示更多谱。
3. 修复 GP-lite 在「跟随系统」下恒为浅色、系统外观切换后不跟随的问题。

不预占版本号；四项全部完成后统一打 dev APK 交用户真机验收，通过且当轮明确「发布」后与阶段三合并发版（默认候选 `0.3.10`，届时按 VERSIONING 锁定）。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| T1 | mini 节拍器快速拍号 | P1 | 阅读器内一键改全局拍号，不必进主节拍器设置 | mini 的 BPM 旁显当前 `num/den`，弹层含 2/4、3/4、4/4、6/8；选中后 mini 显示与发声重音即时变化（播放中不中断），主节拍器同步、重开 App 保持；主节拍器改拍号后 mini 跟随 | 已完成（`b6523d2`），真机通过 |
| T2 | 书架「最近阅读」排序 | P1 | 按最近打开时间降序，最近看的在前 | 排序菜单新增「最近阅读」；打开普通谱与 GP-lite 谱均更新时间、返回书架顺序刷新；从未打开沉底；排序偏好持久化，默认仍为「最新添加」 | 已完成（`9c56fd8`／二轮 `7441ac3`），真机通过 |
| T3 | 书架显示布局切换 | P1 | 列表 / 小图标两种高密度布局，一屏更多 | 排序菜单升级为「排序 + 视图」两段，卡片 / 列表 / 小图标单选并持久化；列表＝格式小图标 + 标题 + 格式 + 标签、无封面；小图标＝统一 3 列缩略图 + 标题、格式做角标；三种布局下点击 / 长按多选 / 编辑 / 选中 / 封面加载正常，360 与 320 不溢出 | 已完成（`6e55f19`／二轮 `27d4187`），真机通过 |
| T4 | GP-lite 跟随系统外观 | P0 | 修 auto 下恒浅色、系统切换不跟随 | `gs_theme=auto` 或未设置时 GP-lite 按系统深浅色打开；系统外观切换时已打开的 GP-lite 实时跟随（CSS 变量 + 谱面重绘）；固定 light/deep 不受系统变化影响；改模板重建 `player.html`，`npm run check` + `npm test` 绿，真机由用户验收 | 已完成（`b66b336`），真机通过 |

> 「验收」列只写一两句可观察现象 / 关键断言；完整口径、落点与踩坑放表后「已定口径 / 技术落点」与「执行记录」。

## 执行记录（紧凑）

> 每完成一个任务追加一小节：关键断言（通过数 / 关键 computed 值 / 真机结论）+ 异常（误报 / 踩坑 / 处理，无则写「无」）+ 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。

### T4 GP-lite 跟随系统外观（`b66b336`，2026-12-17）

- 关键断言：head 防闪烁脚本改为 `window.__gpResolveTheme` 三态解析（`deep`/`light` 直取，`auto`/null/非法走 `matchMedia('(prefers-color-scheme: dark)')`，无 matchMedia 或异常兜底 `light`）；新增系统深浅色 `change` 监听（仅 auto 偏好跟随，变化时写 `data-theme` 并调 `syncTabTheme()` 重绘 tab SVG，兼容老 `addListener`），`storage` 回调改走同一解析；`sheet-u1-tokens` 8/8 通过（旧锁死字符串断言替换为三态 + 监听 2 条），全量 `npm test` 254/254、`npm run check` 绿（47 JS，规则 1/2 均 0，base-override 豁免 4）；`build-player.mjs` 重建 `gp-lite/player.html`（706,848 字节 / 30 模块，随模板提交）。
- 异常：无。第二处 `currentTabTheme()`（`window.__m1.state()` 调试导出字段，约 L5456）为实时读取、非渲染入口，主题变化后下次 `state()` 即新值，无需额外重绘；唯一 SVG 渲染入口（`renderWindow` 内，约 L3880）已由 `syncTabTheme()` 覆盖。真机「系统切深浅色后打开 GP-lite / GP-lite 开着时切系统主题是否实时跟随」待整批 dev APK 由用户本人验收，助手 ADB / 截图 / 自动化不算。

### T2 书架「最近阅读」排序（`9c56fd8`，2026-12-17）

- 关键断言：排序菜单新增「最近阅读」（`data-sort=recent`），comparator 按 `lastReadAt` 降序、均为 0 / 同时间按 `createdAt` 降序兜底（未打开沉底）；`gs_shelf_sort` 持久化（模块级 `readShelfSortPref/writeShelfSortPref`，非法值回退 newest），首次绑定 `syncSortUI` 同步 label / 勾选，`setSortMode` 写偏好；普通谱 `openScore` 末尾 `touchScoreRead(fileId,{touch:false})`（置于 fresh 进度读取之后，不污染「上次阅读时间」提示），GP-lite 三个跳转入口收口在 `openGpLiteDraft/Record`（改 async，`location.href` 前 await touch），`saveReadingProgress` 写库后同步内存 `lastReadAt`；`closeReader` 仅在 recent 模式 `renderList` 重排，按「当前 scrollTop 优先 + 进入前 `shelfScrollBeforeReader` 兜底」恢复滚动（双层 rAF + 140ms，对齐 loadShelf 范式），其他排序保留原 DOM / 位置。`npm test` 254/254、`npm run check` 绿（47 JS，规则 1/2 均 0）。
- 异常：无。`saveReadingProgress` 本就写 `lastReadAt`（保存时刻，参与云同步 max 时间），保留该写入并补内存同步；打开瞬间 touch 用 `touch:false` 不刷 `updatedAt`。组件内返回书架原本不重渲染（依赖浏览器保留 `display:none` 的 scrollTop），故 recent 模式显式重排 + 双保险恢复；GP-lite 整页返回仍走既有 sessionStorage 快照 + `loadShelf` 路径。真机排序 / 滚动 / 持久化待整批 dev APK 验收。

### T1 mini 节拍器快速拍号（`b6523d2`，2026-12-17）

- 关键断言：mini 主界面 BPM 旁新增 `#mmTimeSig` 按钮（显完整 `num/den`），弹层 `#mmTimeSigMenu` 四档 2/4·3/4·4/4·6/8（role=listbox/option + 勾选）；scrim 与菜单挂 `:host` 直属（突破 `#miniMetronome` z20 层叠上下文、避免被中间容器裁剪），open 时按按钮 `getBoundingClientRect` 换算 host 内坐标向上弹出、右边界兜底，遮罩 / 层级复用 `bindBackdrop` + `trackLayer('reader-mm-ts')`，停止 / 切 Tab / 返回书架经 `stopMiniMetronome` 统一收起。改拍号＝改全局：`applyMiniTimeSig` 读-改-写 `guitar_metronome_settings`（保留 bpm/timbre/swing），按新分子重建 accents（保留同位置 accent/sub/beat/mute，首拍兜底 accent），dispatch `metronome-settings` detail `{source:'mini',tsNum,tsDen,accents,timbre,swing}`，mini 播放中 `mmHandle.setAccents` 热更新不中断；`readMetronomeSettings` 补返 `tsNum/tsDen`（clamp 32/64，原 tsNum 上限 12 放宽到 32 对齐主节拍器）。主节拍器 `broadcastSettings` detail 补 `source:'main'` + `tsNum/tsDen`；新增 `handleExternalMetronomeSettings`（initLogic 内定义挂 this，connected 注册 / disconnected 移除）只认 `source:'mini'`，更新 timeSigNum/Den/accents、`#infoTs`/`#tsNumInput`/`#tsDenInput`、`buildDots`、`renderSettings`、播放中 `setAccents`，**不回广播**防循环；mini 自己的 handler 跳过 `source:'mini'`，主节拍器广播（main / 旧无 source）先更新拍号显示（不再被 `!mmHandle` 守卫挡掉）再同步引擎。`npm test` 254/254、`npm run check` 绿（47 JS，规则 1/2 均 0，base-override 豁免 4；sheet-reader 豁免行号因插样式 L429→L443 自然漂移）。
- 异常：无。主节拍器与 mini 引擎互斥、且切走节拍器 Tab 即 stop，故 mini 改拍号时主节拍器通常已停，其 `setAccents` 仅兜底；主节拍器外部同步不另存 localStorage（mini 已持久化，避免内存覆盖竞争），下次主节拍器自身保存时自然带上新拍号。弹层用 JS 坐标定位而非纯 CSS（mini 在左下角且 advanced 展开会改变按钮位置）；菜单为 host 直属 absolute + scrim absolute 覆盖 reader host（非 sort-menu 的 fixed 全视口），差异仅 host 外全局导航栏不被遮罩，点阅读器区域即可关闭。真机弹层定位 / 播放中热更新 / 主节拍器反向同步待整批 dev APK 由用户本人验收。

### T3 书架显示布局切换（`6e55f19`，2026-12-17）

- 关键断言：排序菜单升级为「排序 4 项（含 T2 recent）+ 分隔线 + 视图 3 项」两段（`#sortMenu` 仍 role=listbox；视图项用独立 `.view-opt` / `data-view=card|list|grid-sm`，与 `.sort-opt` 委托隔离；`sortMenu.onclick` 改双分支，排序 / 视图点选后均 `closeSortMenu`）；`gs_shelf_view` 持久化（`readShelfViewPref/writeShelfViewPref`，校验 ∈ 三值、非法回退 card，默认 card），constructor 初始化 `this.viewMode`，`renderList` 开头与 initLogic 首次绑定两处同步 `shelfView.dataset.view`，GP-lite 整页往返靠 localStorage 保留、无需会话快照。同一套卡片 DOM 不渲染三套：模板在 `.score-cover` 内加 `.score-format-badge`（grid-sm 角标）、cover 后加 `.score-format-icon`（list 小图标，复用 formatSvg），新增模块级 `formatBadge`（PDF/IMG/GP/GPX/MD/CHO/GT/TXT，复用 score-format 的 fileExtension/textFormatLabel，未另立格式判定）。CSS 全靠容器 `[data-view]` 切：list＝单列（特异性压过窄屏 2/1 列媒体查询）、隐藏大 cover、32px 格式图标、info 改 row-wrap 使标题独占首行（line-clamp 1）+ 格式 / 标签次行横排、编辑 / 多选角标移行右侧垂直居中（避开左图标，二者互斥共用右位）；grid-sm＝统一 `repeat(3,minmax(0,1fr))`（360/320 均 3 列）、卡片纵向、cover 全宽 3/4、标题 12px 居中 2 行、隐藏 meta/tag、格式角标定位 cover 右上（避开左上编辑 / 选择钮）；新节点默认 `display:none`、仅对应视图显示（card 零影响）。`npm test` 254/254、`npm run check` 绿（47 JS，规则 1/2 均 0，豁免 4；sheet-reader 豁免行号 L443→L519 因新增 CSS / 函数自然漂移）。
- 异常：① 首版 CSS 漏写新节点在 card（默认）下的隐藏规则（`.score-format-icon` 为 div 默认 block、`.score-format-badge` 为 span 默认 inline，会在 card 布局露出），提交前 diff review 发现并补 `.score-format-icon,.score-format-badge{display:none}`，card 布局恢复零影响；② 角标初版用 `font-size:9px;font-weight:800` 触发 check.mjs L71 字号 / 字重黑名单（禁 9/10.5/11.5px 与 800），改为 10px/700（与 `.tag-badge` 同款合规值）后 check 绿。list 下仍照常 hydrateCovers（cover 仅 display:none，DOM 与 `.score-meta` 仍在，封面解析 / 页数更新逻辑不变，避免三布局行为分叉）；空状态 `.empty-state/.empty-tip` 本就 `grid-column:1/-1`，三布局均跨列。真机三布局观感（list 行高 / 角标避让、grid-sm 在 320px 下三列密度与角标不重叠）、长按多选 / 编辑 / 封面加载待整批 dev APK 由用户本人验收。

### 二轮返工与真机验收（2026-12-17，dev `c97cca7`）

> 以下为最终结论，覆盖前文 T1–T4 各小节中「待整批 dev APK 验收」的历史表述。

#### T3 二轮：布局塌陷与文件名横滑否决（`3e21d9a`→`27d4187`）

- 真机反馈（dev `1136-3e21d9a`）：list 与 grid-sm 都把文件名压扁、显示不全；横滑版（`3e21d9a`）被明确否决——「文件名别滚动了，还是固定的好了，滚动条加上后不好看了」。
- 根因（CDP 复现：桌面 Chromium 158 注入 30 张假卡片 + 真实 shadowRoot 样式）：`.shelf-view` 是 `flex:1;min-height:0;overflow-y:auto;display:grid;align-content:start` 的固定高度滚动 grid，内容溢出时隐式行默认 `grid-auto-rows:auto` 被压成「容器高 ÷ 行数」；card 视图靠 `.score-card{min-height:148px}` 顶住故一直正常，list/grid-sm 把 min-height 改成 0 才暴露（list 卡片压到 18px、grid-sm 压到 59px，封面塌成横条、标题消失，10 行被均分填满容器反而不可滚）。
- 修复（`27d4187`，+10/-13）：① list/grid-sm 容器加 `grid-auto-rows:max-content`（card 不动、零影响）；② 两处 `.score-name` 去 `overflow-x:auto` 横滑，改固定单行省略 `display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`（保留 `flex:1 1 100%` 独占首行、`min-width:0`）；③ 删横滑专用 `.score-name-inner` 规则与模板包裹 span（该 span 仅 sheet-reader 内部使用，gp-lite/bench 只查 `.score-name` 文本）。
- 验证：`npm run check` 0 违规、`npm test` 254/254；CDP 30 张 × 360/320 双宽 × 三视图盒模型 + 截图全绿（list 60px、grid-sm 130px，无横向溢出，滚到底最后一张可见）。

#### T2 二轮：GP-lite 返回闪白（`a554456` 真机无效 → `7441ac3`＋`c97cca7`）

- 现象规律（用户真机）：仅 gp/gt/cho 闪（走 GP-lite 整页跳转 `gp-lite/player.html`），pdf/图片/txt/md 不闪（应用内阅读器、不整页导航）；闪得很快，返回后书架很快恢复、最近阅读顺序已更新。
- 初版 `a554456`（index 内联脚本设 `documentElement.style.backgroundColor` ＋ `pageshow` 的 `persisted` 分支增量重排）真机「依旧闪」，说明白帧不在 HTML/CSS 层、bfcache 增量分支未走到（疑似 bfcache 未命中、返回走整页重载）。
- 根因三层：① **原生 WebView 默认白底**——`MainActivity` 全程用 Launch 主题（windowBackground 深褐 `#161412`）但从未给主 WebView 设背景色，WebView 默认白底，返回重载 index.html 时 HTML 首帧前露出原生白；② **index 内联主题脚本把 auto 误判 deep**——原 `stored==='light'?'light':'deep'` 使跟随系统（auto）用户首帧先铺深褐再由 theme.js 纠正（player 模板 `__gpResolveTheme` 本已正确处理 auto，index 漏同口径）；③ **SW cache-first 漏升缓存号**——`sw.js` 停在 `r11`（预节拍下拉那次），T1–T4 整批资源变更均未 bump，而 fetch 为 cache-first（命中即不请求网络），覆盖安装可能命中旧 SW 缓存。
- 修复：`7441ac3` ① `MainActivity.applyWebViewBackground(theme)` 给主 WebView 设与 `--bg0` 一致底色（light `#F6F3EC`/deep `#161412`），在 `applyThemeSystemBars` 末尾调用（onCreate 冷启动 ＋ ThemeBarsPlugin 主题切换实时同步），webView 未就绪时 post 重试；② index 内联脚本对齐 theme.js `systemTheme()`，auto/未设置/非法走 `matchMedia('(prefers-color-scheme: dark)')`、异常兜底 deep。`c97cca7` ③ `sw.js` r11→r12 并补注释，强制重建缓存。
- 验证：`npm run check` 0 违规、`npm test` 254/254；gradle `compileReleaseJavaWithJavac` 通过（仅 deprecation 提示）；APK assets 内 index.html / sw.js / sheet-reader.js 与源码 MD5 一致。
- 备查（未发生）：若后续仍闪，需真机 CDP 观察返回时 `pageshow.persisted` / `performance.navigation.type` / 是否产生新 document，以区分 bfcache 恢复与整页重载；`beforeunload`（main.js L172，仅 `cloudTask.busy` 时 preventDefault）与 `pagehide`（wakelock.js L117）正常不破坏 bfcache，未改动；架构级方案（GP-lite 改应用内全屏 iframe）本批不做。

#### 真机验收结论

- dev 包 `GuitarShell-dev-20261217-1216-c97cca7.apk`（versionCode 160，5.01 MB，release 同签名覆盖安装）由用户本人真机验收，T1–T4 全部通过，用户反馈「太棒了，全部都解决了」。助手 ADB/CDP 仅作开发自检，不替代真机验收。
- 本批仍为 dev 累积、**未发布正式版**；待阶段四前后续任务立项完成后合并发版（默认候选 `0.3.10`，届时按 VERSIONING 锁定），发布当轮再归档本档、重建空根档并同步 TASK.md §4 与 CHANGELOG。

## 已定口径（2026-12-17 用户逐条拍板）

1. **T1 数据口径（Q1）**：mini 改拍号＝改**全局主节拍器拍号**（写回 `guitar_metronome_settings` 并反向同步主节拍器），不做 mini 独立拍号 / 第二套状态。
2. **T1 选项范围（Q2）**：快捷条仅 **2/4、3/4、4/4、6/8** 四档一键切换；任意分子 / 分母（1–32 / 1–64）自定义仍走主节拍器设置，本批不做 mini 自定义。
3. **T1 入口形态（Q3/Q4）**：mini 主界面 BPM 数字旁加拍号按钮（显示完整 `num/den`，如 `4/4`、`6/8`），点击弹行内 chips / 小 popover；不收入点 BPM 展开的高级区。
4. **T2 默认排序（Q5）**：新增「最近阅读」选项，但**默认仍为「最新添加」**，不改变老用户首次打开顺序。
5. **T2 偏好持久化（Q6）**：排序选择持久化到 localStorage `gs_shelf_sort`，跨启动保留（现状仅 GP-lite 往返会话快照、冷启动回默认，本批补齐）。
6. **T2 兜底（Q7）**：`lastReadAt=0`（从未打开）的谱沉底，组内按 `createdAt` 降序兜底。
7. **T3 入口（Q8）**：采用**方案 A**——现有排序下拉升级为「排序 + 视图」两段菜单（上半排序三项、分隔线、下半视图三项单选打勾），顶栏按钮宽度不变；**不做**顶栏一键图标（方案 B），真机用一阵若切换不够快再升级。
8. **T3 列表布局字段（Q9）**：不保留大 / 小封面；文件名前放**格式小图标**（类似资源管理器「详细信息」布局），行内显示 **标题 + 格式 + 标签**。
9. **T3 小图标布局（Q10）**：仅**缩略图 + 标题**，格式 / 标签隐藏、格式做角标；**统一 3 列**（360 与 320 均 3 列；320 若真机拥挤再反馈微调，不做窄屏专项）。
10. **T3 偏好持久化（Q11）**：视图选择持久化到 localStorage `gs_shelf_view`，取值 `card` / `list` / `grid-sm`，默认 `card`。
11. **T4 实现方式（Q12）**：GP-lite 内联一份与主 App `js/services/app/theme.js` 同口径的精简三态解析（`deep` / `light` / `auto`·null·非法 → `matchMedia('(prefers-color-scheme: dark)')`），**不抽共享模块、不改 build 注入架构**。
12. **T4 验收（Q13）**：Web 用 DevTools 模拟系统深浅色做开发自检（360×900/deep 一组）；「跟随系统」最终由**用户本人真机验收**（系统切深浅色后打开 GP-lite、GP-lite 开着时切系统主题是否实时跟随），助手 ADB / 截图 / 自动化不算正式验收。
13. **批次节奏**：T4 + T2 先行（小、独立），T1 次之，T3 最后；每完成一项立即提交推送 dev；全部完成统一打 dev APK 交用户真机验收，通过且当轮明确「发布」后与阶段三合并发版（版本号届时定，默认候选 `0.3.10`）。

## 技术落点

> 行号为 2026-12-17 dev HEAD `960c698` 起点，执行时以当前文件为准；改动遵循 `docs/Standard/UI_DESIGN_SPEC.md`（4px 网格、token 变量、热区、深 / 浅双主题）。

### T1 mini 快速拍号

- **`js/components/sheet-reader.js`**
  - mini HTML `#miniMetronome`（约 L673–687）：`.mm-main-row` 内 BPM 显示旁加拍号按钮（如 `#mmTimeSig`，显 `4/4`），并加拍号选择弹层（4 个 chip：2/4、3/4、4/4、6/8）；弹层挂 `:host` 直属层、`position:absolute`，避免被 `overflow` 裁剪，层级 / 遮罩复用现有 sort-menu / base-sheet 范式。
  - mini CSS（约 L379–449 `.mini-metronome*`）：拍号按钮与 chip / popover 样式，全部用 `--*` token，触控热区 ≥44px，不破坏 faded 半透明与 `advanced` 展开。
  - mini JS（约 L3554–3658）：取拍号元素；`readMetronomeSettings()`（L3607–3621）返回值补 `tsNum` / `tsDen` 供显示；渲染当前拍号；chip 点击后：按新分子重建 `accents`（长度=新分子，尽量保留旧 accents 中同位置的 `accent/sub/beat/mute`，长度不匹配时首拍 `accent`、其余 `beat`，口径对齐 `metronome.js` L901–907）→ 写回 `localStorage.guitar_metronome_settings`（保留 bpm/timbre/swing 等其余字段）→ `window.dispatchEvent(new CustomEvent('metronome-settings',{detail:{source:'mini',tsNum,tsDen,accents,timbre,swing}}))` → 若 `this.mmHandle` 在播放则 `setAccents(accents)`（引擎支持变长热替换，`audio.js` L530–532）并刷新拍号显示。
  - `handleMetronomeSettings`（L910–915）：补 `e.detail.tsNum/tsDen` 分支，主节拍器广播拍号时同步 mini 显示与引擎重音。
- **`js/components/metronome.js`**
  - `broadcastSettings()`（L878–886）detail 增加 `tsNum: this.timeSigNum`、`tsDen: this.timeSigDen`（主节拍器改拍号广播时带上）。
  - 新增 `window.addEventListener('metronome-settings', this.handleExternalMetronomeSettings)`：仅处理 `detail.source === 'mini'`（或等价 external 标记），更新 `this.timeSigNum/timeSigDen/this.accents`、同步 `#tsNumInput/#tsDenInput` 与拍号显示、若主节拍器引擎在播放则 `setAccents`；**外部同步路径不再 broadcast**，避免循环；`connectedCallback`（L669–672）注册、`disconnectedCallback`（L675+）移除。
  - 核对主节拍器拍号变更入口（`#tsNumInput/#tsDenInput` 约 L453–458、分子变更约 L1998）改完后确实调用保存 + `broadcastSettings()`。
- **`js/services/audio/audio.js`**：无需改（`setAccents` 已支持播放中热替换与变长；拍号分母不参与发声调度，仅记谱 / 显示）。

### T2 最近阅读排序

- **`js/components/sheet-reader.js`**
  - 排序菜单 HTML（L623–627）加 `<button class="sort-opt" data-sort="recent">最近阅读</button>`；`sortLabels`（L1702）加 `recent:'最近阅读'`。
  - comparator（L1451–1454）加 `recent` 分支：`(b.lastReadAt||0) - (a.lastReadAt||0)`，时间相同或均为 0 时按 `createdAt` 降序兜底（保证从未打开沉底且组内有序）。
  - 偏好持久化：`this.sortMode` 初始化（L845）改为读 `localStorage.gs_shelf_sort`（校验 ∈ newest/oldest/name/recent，非法回退 `newest`）；`setSortMode`（L1747–1758）切换时写回。
  - 打开时写时间：普通谱 `openScore` 成功渲染后（约 L2795 显示 viewer 处）`dbService.updateScore(id,{lastReadAt:Date.now()},{touch:false})`；GP-lite 谱 `openGpLiteFromScore`（L2721–2729）在 `location.href` 跳转前 `await` 同一写入（整页卸载会丢未完成的 IndexedDB 写）。
  - 返回书架路径确认触发 `renderList()` / `loadShelf()`，使新顺序生效（必要时在返回书架处补一次渲染）。
- **`js/services/storage/db.js`**：无需改（`lastReadAt` 字段 L47 已存在；`updateScore(id,data,options)` 支持 `touch:false`，L98 / L108）。
- **备份 / 同步**：`backup.js`（L55 / L157）、`sync-state.js`（L6）已带 `lastReadAt`，无需改。

### T3 书架显示布局

- **`js/components/sheet-reader.js`**
  - 菜单 HTML（L623–628）重构为两段：排序三项 + 分隔线 + 视图三项（`data-view="card|list|grid-sm"`，带勾选）；菜单容器宽度 / 分组 / ARIA 按最小改动调整（`role="listbox"` 可保留为分组列表或改 `menu`，执行时取不破坏现有 `trackLayer` / 键盘 / 遮罩的方案）。
  - CSS：菜单（L133–151）补分组标题 / 分隔 / 视图项；书架网格（L175–180）与卡片（L198–277）新增 `.shelf-view[data-view="list"]` 与 `[data-view="grid-sm"]` 覆盖：
    - `list`：单列紧凑行（高约 64–72px），隐藏 `.score-cover` 大封面，文件名前显示格式小图标（新增 `.score-format-icon` 节点或复用 `formatSvg`），`.score-info` 内标题 / `.score-meta`（格式）/ `.tag-badge` 横排、单行省略；
    - `grid-sm`：`grid-template-columns:repeat(3,minmax(0,1fr))`（360 / 320 均 3 列），卡片改纵向（封面在上、标题在下），隐藏 `.score-meta` / `.tag-badge`，格式以角标呈现，压缩 padding / 圆角 / 最小高度。
  - 卡片渲染（L1503–1512）：新增格式图标节点（卡片布局隐藏、列表布局显示），保留 `.score-cover`（卡片 / 小图标布局使用）；同一套 DOM 靠容器 `data-view` 切样式，不渲染三套。
  - 视图偏好：`gs_shelf_view` 初始化（校验 ∈ card/list/grid-sm，默认 card）、切换写回 + 菜单勾选态；与排序偏好一样在 GP-lite 往返后保持（localStorage 跨整页跳转保留，无需额外会话快照）。
  - 回归：`.card-edit-btn`、`.select-mark`、长按多选、`batch-bar`、`hydrateCovers` 封面异步加载在三种布局下均正常。
- **`js/services/storage/db.js`**：不改（视图偏好是纯本地 UI 状态，不进备份）。

### T4 GP-lite 跟随系统外观

- **`gp-lite/engine/pages/player.template.html`**（源模板，**不手改 `player.html` 产物**）
  - head 防闪烁脚本（L7–12）改为三态解析：`gs_theme==='deep'→deep`、`==='light'→light`、`auto` / null / 非法 → `window.matchMedia('(prefers-color-scheme: dark)').matches ? 'deep' : 'light'`；抽一个全局解析函数（如 `window.__gpResolveTheme`）供主脚本复用，避免两处口径漂移。
  - 新增 `matchMedia('(prefers-color-scheme: dark)')` 的 `change` 监听：仅当偏好为 `auto`（或未设置）时，系统变化更新 `document.documentElement.dataset.theme` 并调用已有的 `syncTabTheme()`（L3872–3875）重绘 tab 谱面 SVG；CSS 变量部分由 `html[data-theme]` 选择器自动切换。
  - `storage` 回调（L3878–3883）改用同一解析函数处理 `event.newValue`（当前 `=== 'deep' ? deep : light` 会把 auto 误判为 light）；`gs-theme-changed` 监听（L3877）保留（独立页面虽收不到主 App 跨文档事件，但无害）。
  - 核对两处 `theme: currentTabTheme()` 渲染入口（约 L3861、L5414）在 `data-theme` 变化后经 `syncTabTheme` / 对应重绘覆盖，避免遗漏 JS 绘制视图。
- **重建产物**：`node gp-lite/engine/proto/build-player.mjs` 生成 `gp-lite/player.html`（该产物被 git 跟踪，需随模板一起提交；`gp-lite/editor.html` 若同脚本生成则一并核对）。
- **测试 / 检查**：`npm test`（含 `gp-lite/engine/tests/sheet-u1-tokens.test.mjs` 等主题 / token 断言，若现有用例断言 head 脚本字符串则按新口径更新）+ `npm run check`；必要时为三态解析补一个轻量 Node 单测（纯函数可抽取则测，否则以手工 + DevTools 模拟为准）。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：T1 / T3 建议真机复核交互与观感，T4 必须用户本人真机验收；动真机前先告知「开始」并获同意，结束明确交还设备，需要接管时单独请求。
- 临时文件、探针、截图放 `%TEMP%\guitarshell\pre-stage4-batch\`，任务结束按用户当时意愿清理；只清该任务目录，不碰项目内 `lab/` 与其他任务 TEMP。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由构建脚本生成、不手改；`lab/` 为本地试验目录，长期保留、不入库。
- **本批禁止项**：不做 mini 自定义任意拍号（T1）；不做顶栏一键视图切换方案 B（T3，先用方案 A）；不新增数据库字段 / 不升 DB_VERSION（T2 复用 `lastReadAt`）；不抽 GP-lite 共享主题模块（T4）；不做 320 以下窄屏专项（T3 仅保证 320 不溢出，遵循 TASK §1 非目标）；不主动扩展到阶段四播放页大专项、练习计划 v2、release-finalize `--apply`；不碰版本号、不推 `main`、不打 tag、不建 Release。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；**T1 / T3 触及交互、布局断点与主题**，升级到 320 边界 + 浅色 + 真机；T4 系统主题跟随以真机为准（Web 用 DevTools 模拟 `prefers-color-scheme` 做开发自检）。
- 主 App 综合 UI 回归（深 / 浅 × 四 Tab + 弹层 + 320 边界）用 `npm run regress:ui`（需自备 8123 静态服务与 9422 Edge CDP，见脚本头注释）；`gs_028/030/032` 三冒烟已上 CI，发版前仍按分层人工复核。
- 每完成一个任务立即提交推送 `dev`，不攒批量；提交前 `npm run check` 与 `npm test`（基线数以实际运行为准）必须通过。
- 用户可见代码改动同批写入 `CHANGELOG.md` 的 `[Unreleased]`（规则 13，按新增 / 修复 / 变更三段），不等到发版前补账。
- 全部完成后统一打 dev APK 交用户真机验收；通过且当轮明确「发布」后，按 [VERSIONING.md](docs/Standard/VERSIONING.md) 与 [RELEASE_CHECKLIST.md](docs/Standard/RELEASE_CHECKLIST.md) 合并发版（版本号届时定，默认候选 `0.3.10`）；发布后归档本档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-shelf-metronome-batch.md`（本地、不入库），重建空的根 `CURRENT_TASK.md`，并同步 TASK.md §4 与 CHANGELOG。
