# CURRENT_TASK-0.3.4-dev-score-playback-ui

- **状态**：**A–E 五批真机验收通过；F1/F2 已由用户真机验收通过（2026-12-12，原话「谱纸都没有阴影了，去线的效果都很好」）；F3（底栏短横整体居中）代码完成、待出包真机验收**。A–E 包 `dist\dev\GuitarShell-dev-20261212-2152-3ac5ae5.apk`（versionCode 156 / `0.3.5-dev.20261212-2152`，5,218,180 字节）与 F1/F2 包 `dist\dev\GuitarShell-dev-20261212-2258-32ba0fb.apk`（versionCode 156 / `0.3.5-dev.20261212-2258`，约 4.98 MB，含 F1+F2，提交 `32ba0fb`）均已验收；F3 仅改 `css/layout.css`，CDP 实测整组中心与按钮中心偏差 0 px（修复前 +3 px），深浅 + 切 Tab + 360×900 回归通过、253 单测与 `npm run check` 全过；**F3 dev 包 `dist\dev\GuitarShell-dev-20261212-2323-18b22b9.apk`（versionCode 156 / `0.3.5-dev.20261212-2323`，约 4.98 MB，提交 `18b22b9`，包内规则已解包核验）已出，待用户本人真机验收**。另登记一条**本阶段不修**的谱面渲染问题（横屏谱面太靠下、过挤致连音线异常，《难忘的一天》solo 第 19、20 小节），见文末「本阶段不修复的记录」。仍为 dev 版，未发布。旧包 `...-2055-600d0fa.apk` 只含 A–D，保留在 dist。
- **基线**：`0.3.4` / `versionCode 155`（2026-12-12 已发布，tag `v0.3.4`，Release `479343529`）
- **目标版本**：`0.3.5`（构建前锁定，不预占）
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.3-dev-audio-s5.md](docs/archive/0.3.X/CURRENT_TASK-0.3.3-dev-audio-s5.md)
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

> `docs/GP_AUDIO_ISSUES.md` 已于 2026-12-12 冻结，只作历史口径参考；新的音频改动另起任务档，并把口径写进本文件。

## 本档目标

把「谱面播放不好用」这一组问题收掉：带反复与 To Coda 的谱能按谱面意图完整播完（现在会整段漏播且点不动），双轨同屏时两行都看得全、当前行在视口中部播放，特殊调弦提示只在轨首标一次，BPM 步进键不再乱跑，开关节拍器不打断演奏，主 Tab 从顶部挪到底部；E 批再收两条真机 UI 意见——logo 栏底色与状态栏 / 搜索栏三段对齐，底栏 Tab 去边框去填充、选中加粗 + 文字下短横。

**目标版本**：`0.3.5`；按 A → B → C → D → E 五批推进，中途不出 dev 包（代码按批推 dev），五批全部完成、单测与回归通过后**统一出一个 dev 包**给你验（E 批与 A–D 同一个包，不单独出包）。E 批真机验收后追加的 F1（播放页顶栏 / 谱纸框）与 F2（细线清理方案 A）并入**同一个 F 批 dev 包**（`2258-32ba0fb`，已真机验收），不单独出包；F1/F2 验收后又追加 F3（底栏文字 + 短横整体居中），随下一个 dev 包出。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| A | 修复 `da_coda` 首遍误跳导致的整段漏播（原 #3） | P0 | 带反复 + To Coda 的谱按谱面意图播放：反复段照常播完，To Coda 只在最后一次经过时生效 | ① `雨下一整晚.gp` 的 `play_order` 由 36 步变为 **84 步**（1–68 + 21–34 第二遍 + 69–70）；② 35–68 全部进入播放顺序（各 1 次），可点可播；③ 首遍 34 后接 35，第二遍 34 后接 69；④ `Shape of my heart` 仍 93 步、`诗人的眼泪` 仍 61 步；⑤ 全量单测 **253 项**全过（新增「To Coda 落在反复段内」用例）；⑥ 点不在计划内的小节有状态提示、不再静默 | 已完成（`040c4fc`）：实测 84 步、35–68 全部入序、单测 253 项全过 |
| B1 | 调弦提示只在轨首出现（原 #1a） | P1 | 特殊调弦只在该轨第一行标一次，后续行不再重复，也不再为它每行预留高度 | ① 单轨谱只在首行出现 1 次；双轨时 A / B 各在各自首行出现 1 次；② 第 2 行起行高比现在少 14 px，同一谱面总高下降；③ 顶栏 meta 常驻调弦标记，滚到中段仍能确认调弦 | 已完成（`f05b6a9` + meta 补位）：`诗人的眼泪` 双轨 `Eb Standard` 全图只出现 2 次（每轨首行），第 2 行起行高回收 14 px；顶栏 meta 单轨 / 双轨都补了调弦 chip（排在 meta 行最前，393 宽可见） |
| B2 | 双轨整对可见 + 播放跟随居中（原 #1b / #2） | P1 | 双轨播放时 A 行与 B 行作为整体保持可见，B 轨底部符尾不再被裁；当前行稳定在视口中部 | ① 双轨同屏播放全程，B 轨每行底部符尾完整（逐行截屏核对）；② 当前行落在视口 45%–55% 区间；③ 开头与结尾 1–2 行不强行居中（不许出现大片空白）；④ 单轨同样居中，不来回抖 | 已完成（`f05b6a9`）：393 宽双轨整对高 370–428 px、跟随按整对居中、首尾夹取不回弹；截图确认 A/B 行完整 |
| C1 | BPM −/+ 位置不再漂移（原 #4） | P2 | BPM 位数变化、`原速` 出现或消失，都不改变 −/+ 的位置与热区 | ① 84 → 100 → 30 连续点击，两键屏幕坐标位移 0 px（DOM 断言）；② `原速` 出现/消失不影响两键坐标；③ 连点 20 次不误触相邻控件；④ `原速` 仍可点 | 已完成（`bba995f`）：BPM 文本定宽 50 px + 等宽数字，`原速` 改 visibility 占位（宽 26 px 常驻），chip 宽度恒定 |
| C2 | 开关节拍器不打断播放（原 #5） | P2 | 播放中开关节拍器不暂停、位置连续，只在下一拍起响或立即停响 | ① 播放中打开：不暂停、位置连续、下一拍起响；② 播放中关闭：click 立即停、音符不受影响；③ 变拍号处与逐步加速开启时仍对齐；④ 预节拍（count-in）行为不变 | 已完成（`bba995f`）：click 拆成独立 `AudioScheduler`，音符排程 `click:false`；切换只重建 click（当前 tick 接回，count-in 期间挂在正式开播时刻）；逐步加速的下一遍速度同步传到 click 排程；和弦谱走整条重建 |
| D | 顶部 Tab 移到底部（原 #6） | P3 | 四个主 Tab 固定在底部导航，头部只留品牌 / 版本 / 设置；进入阅读全屏与 GP-lite 播放页时**自动隐藏**底栏，退出即恢复 | ① 底栏含 `env(safe-area-inset-bottom)`，360×900 与 390 宽下不压内容、无横条；② 进入阅读全屏 / GP-lite 播放页底栏自动消失，返回后自动恢复，不出现空占位、不做手动开关；③ 页面切换、返回手势、底部弹层不冲突；④ `UI_DESIGN_SPEC` 页面外壳章节同步改完 | 已完成（`e470cbd`）：底栏 360 宽四格各 80 px、320 宽各 70 px 单行不溢出（`scrollWidth` 无横向溢出、页高正好 900）；`reader-immersive` 下底栏 `display:none` 且主区自动长高 50 px；规范 3.1 / 3.1.1 / D1 / Toast / 第 13 节同步。**真机验收通过**（2026-12-12，用户原话「BCD，都没有问题」） |
| E1 | logo 栏三段底色对齐（真机 UI 意见 1） | P2 | 顶部状态栏、logo 品牌行、下方搜索筛选栏底色一致，logo 栏不再比状态栏亮 / 暖一档；乐谱库页三段连成一条微微抬起的顶栏，搜索栏整体上抬、把空间让给谱卡列表 | ① 深 / 浅主题下头部、`.filter-bar`、原生状态栏三者同色 `--surface-deep`（deep `#181512` / light `#F8F2E8`），CDP 计算样式一致；② 乐谱库页头部与筛选栏之间无分隔线（`body.tab-reader` 去头部下边框），其他 Tab 保留头部下边框；③ 顶部 primary 暖光移除，不再盖在 logo 栏上；④ 筛选栏收紧（`padding 8px 12px 10px`、`gap 6`，回收约 8 px 纵向空间），搜索框 / chips 热区不缩；⑤ 原生 `MainActivity` 状态栏、splash WebView 背景、`styles.xml` 启动主题、`splash.html` 同步同色，冷启动无台阶；⑥ 393×852 深 / 浅 + 320 宽截图核对 | **真机验收通过（2026-12-12，用户原话「E，真机验收可以」）**；`2eb7107` + `3ac5ae5` |
| E2 | 底栏 Tab 去边框、选中加粗 + 短横（真机 UI 意见 2） | P2 | 底栏去掉描边与选中填充；默认 muted 500，选中 heading 700 加粗，文字下方 16×2 accent 短横；底栏底色与顶栏一致 | ① 四个 Tab 无 border / 无背景填充 / 无胶囊圆角；② 选中项 `color:--heading`、`font-weight:700`，`::before` 短横 16×2、`--primary`、居中、距底 2 px，不压文字；③ 未选中 `--muted` 500，hover 仅文字提亮；④ 热区仍由 `::after inset:-4px 0` 外扩，不小于 44；⑤ 底栏底色 `--surface-deep` 与顶栏一致；⑥ 320 宽四格各 70 px 单行不溢出，短横跟随选中项切换 | **真机验收通过（2026-12-12）**；`2eb7107` |
| F1 | GP-lite 播放页顶栏色差 + 谱纸周边底色框（E 批遗留 / 真机截图意见） | P2 | ① 播放页顶部（`gp-lite/player.html` 由 `player.template.html` 生成）`body` 底色 `--bg0`、`#topbar` 透明，与新原生状态栏 `--surface-deep #181512` 存在轻微色差，对齐到同一套底色；② 谱子周边那圈「阴影」（浅色下明显）去掉——实为窗口化渲染时白纸 rect 未铺满 viewer 露出的 `--viewer` 底色框 | ① 播放页顶部区域（状态栏 + topbar）与原生状态栏同色；② 谱纸四周 / 滚动中段不再有对比色框，深浅主题都干净；③ 不影响谱面视口、控件布局与全屏沉浸；④ 深浅各一张 + 滚动中段截图核对；⑤ `gp-lite/player.html` 由 `npm run build:gp-lite` 重新生成，不手改产物 | **真机验收通过（2026-12-12，用户确认「谱纸都没有阴影了」）**；代码 `04a8b78`（顶栏）+ `32ba0fb`（谱纸框），F 包 `2258-32ba0fb`：① 顶栏 `#topbar` 改 `--surface-deep` 并负 margin 出血，`.shell` 顶部内边距条同色渐变补齐（`--shell-top-pad` / `--shell-pad-x`，620 与横屏断点同步），CDP 实测深 `rgb(24,21,18)` / 浅 `rgb(248,242,232)`、topbar `x=0 width=393` 全宽；② 新增 `--score-paper`（深 `#171411` / 浅 `#FFFFFF`，与 `tab-render-svg.js` `THEMES.surface` 同源），播放页 `.viewer` 背景由 `--viewer` 改它，CDP 实测 viewer 深 `rgb(23,20,17)` / 浅 `rgb(255,255,255)`，首屏与滚动 520 截图均无框；横屏挖孔测试 `sheet-s5-landscape-cutout` 与 253 单测全过；谱纸同色已随 F 包 `2258` 真机确认，横屏挖孔真机观感用户未单独反馈、留待后续横屏专项 |
| F2 | 全局细线清理（真机 UI 意见，用户拍板方案 A） | P3 | 按方案 A 精简叠加描边：去设置齿轮圆框、搜索框 / 排序按钮描边、筛选栏与列表间隔线、底栏顶部分隔线；保留筛选胶囊 / 管理按钮 / 谱卡 / 版本胶囊 / 封面占位描边（浅色下承担边界识别）；原则「填充与描边二选一不叠加、底色差能分层就不留线」 | ① 对比效果图（现状 / A / B × 深浅）已交付，用户 2026-12-12 拍板 **A**；② 已改 `css/layout.css`（`.settings-chip` 去边框改纯图标 + hover 浅底、`.app-tabbar` 去 `border-top`）与 `js/components/sheet-reader.js`（`.filter-bar` 去 `border-bottom`、`.search-inp` / `.sort-btn` 改 `1px transparent` 占位，聚焦 / 展开仍显 primary 边）；③ 393×852 深 / 浅 + 360×900/deep 固定组回归 + 节拍器 / 调音器 / 记录三 Tab 切换核对，`npm run check` + 253 单测全过；④ 与 F1 一起出 F 批 dev 包 | **真机验收通过（2026-12-12，用户原话「去线的效果都很好」）**；`32ba0fb`，F 包 `2258-32ba0fb`；浏览器截图与 A 效果图一致，聚焦 / 选中态 / 热区未丢 |
| F3 | 底栏 Tab 文字 + 短横整体垂直居中（E2 真机反馈） | P3 | E2 短横用了几次后整组视觉偏下；把文字与短横作为一个整体在按钮内垂直居中，短横常驻占位使切换时文字不上下跳 | ① 393×852 深 / 浅 + 360×900/deep 下，选中项「文字 + 短横」整组中心与按钮中心偏差 **0 px**（修复前 +3 px）；② 四个 Tab 文字行框 y 一致（393 宽均 816、360 宽 864），切换选中项文字不位移；③ 短横仍 16×2、`--primary`、居中，未选中项保留隐形槽位（`visibility:hidden`）；④ 热区 `::after inset:-4px 0` 不小于 44；⑤ 深浅 + 切 Tab + 360 截图核对 | 代码完成待出包（2026-12-12）：`css/layout.css` 把 `.app-tabbar .tab-btn` 改为 flex 列居中（`justify-content:center`、`padding:7px 0`），`::before` 由绝对定位改 flex 子项（`order:1` 排在匿名文字项之后、`margin-top:3px`、所有 Tab 常驻占位、未选中 `visibility:hidden`）；CDP 实测 delta 0、四 Tab 文字 y 一致，深浅 / 切节拍器 / 360 截图通过，check + 253 单测全过；F3 dev 包 `2323-18b22b9` 已出（4.98 MB，解包核验含 flex 居中与 `::before` 常驻占位），待真机验收 |

> 规则：一行一个可独立验收的任务；验收列必须写成可观察的现象或可跑的断言，不写「优化一下」「看着顺」；完成即在状态列写「已完成」并附提交 hash 与关键证据。

## 已定口径

1. **（2026-12-12）先数据正确性，后视觉**：A 批未过不动 B / C / D，否则视觉调整建立在错误的播放顺序上。
2. **（2026-12-12）`da_coda` 按 Guitar Pro 演奏惯例**：To Coda 落在反复段里时，前面几遍照常往下走，**只在最后一次经过这一小节时进尾段**。判据不能用现有 `jumped`（本谱无 D.S./D.C. 回跳，`jumped` 恒 false），改用「展开顺序里这之后还有没有同小节」。
3. **（2026-12-12）seek 不再静默失败**：点到不在播放顺序里的小节要给状态提示；此项随 A 批一起收。
4. **（2026-12-12）调弦信息不能丢**：谱面只在轨首标一次，顶栏 meta 常驻调弦标记补位。
5. **（2026-12-12）跟随不做逐 tick 平滑**：只在越界时滚一次；双轨按「A 行 + B 行」整体算界；首尾不强行居中。滚动方式已定为**一次到位**，不加过渡动画。
6. **（2026-12-12）底栏改造前先改规范**：先写 `UI_DESIGN_SPEC` 页面外壳章节，再动 `index.html` 与各页留白。底栏在阅读全屏与 GP-lite 播放页**自动隐藏**（已定），不是可选手动开关。
7. **（2026-12-12）不碰音频**：音色库、包络、连音、节拍器音色与音量一律不动；C2 只改调度时机。
8. **（2026-12-12）代码按批推 dev，包只出一次**：每批完成即提交并推 `dev`（不攒批量），但**中途不打 dev 包**；五批全过、`npm run check` 与单测通过后统一出 1 个 dev 包给你真机验，验过再谈正式版。
9. **（2026-12-12，E 批配色拍板）选方案 B：统一到 `--surface-deep`**：头部 / 原生状态栏 / 乐谱库筛选栏同色（deep `#181512`、light `#F8F2E8`），顶栏与搜索栏连成一条微微抬起的顶栏；不采用全 `--bg0` 扁平方案 A。同时移除 `html,body` 顶部 primary 暖光（它正好盖在 logo 栏上造成色差）。
10. **（2026-12-12，E 批底栏拍板）选效果图方案 B：加粗 + 短横**：去边框 / 去填充，默认 14/500 muted，选中 14/700 heading + 文字下方 16×2 accent 短横；底栏底色与顶栏一致（`--surface-deep`）。搜索栏整体上抬（`.filter-bar` 收紧到 `8px 12px 10px`、gap 6），把空间让给谱卡列表。
11. **（2026-12-12，E 批范围）**：E 批与 A–D **同一个 dev 包**，不单独出包；GP-lite 播放页顶部仍是 bg0 透明 topbar，与新原生状态栏 surface-deep 有轻微色差（旧版 `#0E1013` 时就存在，你未提），本档不扩大范围，出包后一并说明、由你决定是否后续对齐。**已由你真机验收通过；色差修复转入 F1。**
12. **（2026-12-12，F 批立项）**：F1 = GP-lite 播放页顶栏 / 状态栏色差对齐（你已确认要改）；F2 = 全局细线清理，先出效果图再拍板，**未拍板前不改代码**。细线处理总原则：**填充与描边二选一、不叠加**（已有 `surface-raised` 填充的控件不再叠 1px 实线，聚焦 / 选中态才用 primary 描边）；**相邻区域底色不同时优先靠底色差分层，同色或底色差不足时才保留分隔线**；谱卡、筛选 chips、版本胶囊等承担边界识别的线默认保留，最终以效果图为准。
13. **（2026-12-12，F2 拍板 A + F1 谱纸框口径）**：F2 采用**方案 A（克制去线）**——去设置齿轮圆框（纯图标，hover 浅底反馈，44px 热区不变）、搜索框 / 排序按钮描边（保留 `surface-raised` 填充，聚焦 / 展开才显 primary 边，`1px transparent` 占位防抖动）、筛选栏与谱卡列表间隔线、底栏顶部分隔线（后两条靠 `surface-deep` 与 `bg0` 底色差分层）；**保留**筛选胶囊 / 管理按钮 / 谱卡 / 版本胶囊 / 封面占位 / 选中态描边（浅色主题下 raised 填充与 bg0 明度差极小，描边是边界主要来源，全去会发虚，故不采用 B）。弹窗 / 底部面板 / 下拉菜单内部线不动（浮层描边有意义）；其他 Tab（节拍器 / 调音器 / 记录）的头部下边框与记录页「全部」筛选按钮描边本轮不动，若真机觉得别扭再按同一原则扩。F1 追加：播放页谱纸周边的「阴影」**不是 box-shadow**，而是窗口化渲染时白纸 rect 未铺满 viewer 露出的 `--viewer` 底色框（顶部 `padTop=8`、右侧 `width-2`，滚动中段同样会露）；修法是播放页 viewer 改用与 `tab-render-svg.js` `THEMES.surface` 同源的 `--score-paper`（深 `#171411` / 浅 `#FFFFFF`），**不改全局 `--viewer`**（主 App `sheet-reader.js` 的 GTM 阅读器仍用它做桌面底色）。
14. **（2026-12-12，F3 底栏居中 + 一条只记录不修的谱面问题）**：F3 把底栏选中短横从「绝对定位 `bottom:2px` 贴底」改为「按钮 flex 列布局，文字与短横作为整体 `justify-content:center` 居中」；`::before` 对所有 Tab 常驻占位（未选中 `visibility:hidden`，`order:1` 排在匿名文字项之后、`margin-top:3px`），切换时文字不跳。CDP 实测整组中心与按钮中心 delta 0（旧版 +3 px 偏低），四 Tab 文字 y 一致。**另：用户记录一条本阶段不修复的谱面渲染问题**——横屏乐谱显示太靠下、部分谱面过挤导致连音线（slur）无法正常显示，具体为《难忘的一天》solo 第 19、20 小节；只登记到文末「本阶段不修复的记录」，不在 0.3.5 本档改代码，后续另起横屏布局 / 连音线渲染专项。

## 技术落点

**A 批（播放顺序）**

- `gp-lite/engine/proto/gpif.js`：`applyDirections()`（约 995–1094）——`da_coda` / `da_double_coda` 分支（约 1044–1064）缺首遍判断；`fine`（约 1027–1028）与 `to_coda`（约 1031–1039）都带 `jumped` 前置，三者条件不一致。`buildGpPlayOrder()`（约 1096 起）负责反复展开，是 `baseSteps` 来源。
- `gp-lite/engine/proto/play-plan.js`：`buildExplicitPlan()`（约 41 起）直接消费 `metadata.play_order`，不校验覆盖完整性，是断言入口。
- `gp-lite/engine/pages/player.template.html`：`stepForMeasureLocal()`（约 3754–3765）找不到 step 返回 null → `seekAtPoint()`（约 3804）静默 false；`seekStatusText()`（约 3767）是提示落点。
- 测试：`gp-lite/engine/tests/gpif-directions.test.mjs`（导航现有用例）。

**B 批（布局与视口）**

- `gp-lite/engine/proto/tab-render-svg.js`：`drawTuningLabel()`（约 259–268）每个 system 都画。
- `gp-lite/engine/proto/tab-layout.js`：`tuningRowHeight = 14`（33–34）、`metrics.tuningLabel`（80、332–335）、`layoutTabPair()`（150–289，`laneGap = 10`、`pairGap = 18`）——双轨整对高度在这里成形。
- `gp-lite/engine/proto/score-viewport.js`：`FOLLOW_EDGE_TOP = 0.18` / `FOLLOW_EDGE_BOTTOM = 0.82` / `FOLLOW_TARGET_RATIO = 1/3`（71–73）、`systemViewportState()`（约 75）、`followScrollTop()`（约 92）——需要「整对」版入参与新目标比例。
- `gp-lite/engine/pages/player.template.html`：`updateFollow()`（约 3625–3636）、`scrollToPlayheadSystem()`（约 2732）、`followScrollTop` 调用点（约 4854）。

**C 批（交互）**

- `gp-lite/engine/pages/player.template.html`：BPM chip 结构（1203–1207）与样式（137–183）——`#meta-bpm-text` 无固定宽、`原速` 用 `hidden` 参与流式布局，位数与按钮增减直接顶动 −/+。
- 同文件：`metronomeBox` change 处理器（4884–4892）里硬 `pausePlayback`；click 排程在 3383–3440 一带。
- 「更多」面板的 `bpm-control`（774–810）是第二处入口，宽度一并检查。

**D 批（外壳）**

- `index.html`：`.app-header` 与 `.tabs` / `tab-btn`（39–47）。
- `css/layout.css`：`.app-header` / `.tabs`（198 起）；底部弹层与安全区。
- `www/` 与 Android assets 由构建脚本同步，不手改。

**E 批（顶栏 / 底栏视觉对齐）**

- `css/layout.css`：`html,body` 背景删顶部 primary 暖光（只留左下角 success 微光 + `var(--bg0)`）；`.app-header` 背景透明 → `var(--surface-deep)`，新增 `body.tab-reader .app-header{border-bottom-color:transparent}`；`.app-tabbar` 背景 `rgba(var(--bg1-rgb),.94)` → `var(--surface-deep)`；`.tab-btn` 重写为透明底 / 无边框 / `border-radius:0` / 默认 500，`.tab-btn.active` 为 heading 700，新增 `.tab-btn.active::before`（16×2、`--primary`、居中、`bottom:2px`），`::after` 保留为 `inset:-4px 0` 不可见热区。
- `js/main.js`：`setActiveTab()` 内 `document.body.classList.toggle('tab-reader', targetId === 'view-reader')`；`index.html` `<body class="tab-reader">` 防首屏闪烁（boot 时 `resolveInitialTab()` 会再校正，空库默认节拍器也能正确移除）。
- `js/components/sheet-reader.js`：`.filter-bar` 由 `gap:8px;padding:12px` 收紧为 `gap:6px;padding:8px 12px 10px`，背景本就是 `var(--surface-deep)`。
- 原生配色全部改到 surface-deep：`MainActivity.java` `applyThemeSystemBars()` 深 `Color.rgb(24,21,18)` / 浅 `Color.rgb(248,242,232)`，同文件 splash WebView 背景同步；`android/app/src/main/res/values/styles.xml` 启动主题 `windowBackground` / `background` 改 `#181512`；`android/app/src/main/assets/splash.html` 的 `--icon-bg` 深 `#181512` / 浅 `#F8F2E8`（`--snail-shell:#0E1013` 是蜗牛美术色，保留）。
- 规范：`docs/Standard/UI_DESIGN_SPEC.md` §D1、§3.1、§3.1.1、§3.2、§13 已同步（`docs/` 不入库，仅本地）。

**F 批（播放页顶栏 / 谱纸框 + 细线清理 + 底栏居中）**

- F1 顶栏：`gp-lite/engine/pages/player.template.html`——`.shell` 新增 `--shell-top-pad` / `--shell-pad-x` 变量与顶部同色渐变（只铺顶部内边距条）；`#topbar` 加 `background: var(--surface-deep)`，负 margin 横向出血、padding 补回原内容位置（原 shell 10 + topbar 2 = 12）；620px 断点（pad 6/8）与横屏断点（pad 4/8 + cutout 补偿）同步；横屏保留 `#topbar, .meta` 通用 cutout 规则，另起 `#topbar` 覆盖补回 shell 边距，`sheet-s5-landscape-cutout.test.mjs` 结构断言不动。
- F1 谱纸框：`css/layout.css` 两个主题块新增 `--score-paper`（深 `#171411` / 浅 `#FFFFFF`，注释标明与 `tab-render-svg.js` `THEMES.surface` 同源）；`player.template.html` 的 `.viewer` 背景由 `var(--viewer)` 改 `var(--score-paper)`；全局 `--viewer` token 不动（主 App GTM 阅读器在用）。
- F2 细线（方案 A）：`css/layout.css`——`.settings-chip` 去 `border` 与近透明填充改纯图标，`:hover` 只留 `rgba(var(--primary-rgb),.08)` 浅底（transition 去掉 border-color）；`.app-tabbar` 删 `border-top`。`js/components/sheet-reader.js`（Shadow DOM 内）——`.filter-bar` 删 `border-bottom`；`.search-inp` / `.sort-btn` 的 `border:1px solid var(--line-strong)` 改 `1px solid transparent`（`:focus` / `[aria-expanded="true"]` 仍显 `--primary`）；`.tag-chip` / `.manage-btn` / `.score-card` / `.score-cover` / `.select-mark` / `.card-tag` / `.tag-badge` / `.card-edit-btn` 描边保留；`.sort-menu` / `.batch-bar` 等浮层线不动。
- F3 底栏居中：`css/layout.css`——`.app-tabbar .tab-btn` 改 `display:flex;flex-direction:column;align-items:center;justify-content:center;padding:7px 0`（原 `padding:9px 0`）；`.tab-btn::before` 由绝对定位（`left:50%;bottom:2px;transform:translateX(-50%)`）改为 flex 子项 `order:1;flex:none;margin-top:3px`，并对所有 Tab 常驻（默认 `visibility:hidden`，仅 `.active::before` 可见）；删除 `@media(max-width:380px)` 里被高优先级选择器覆盖的死规则 `.tab-btn{padding:9px 10px}`。
- 改后跑 `npm run build:gp-lite` 重新生成 `gp-lite/player.html`（`editor.html` 无 diff）；`npm run check` 与 253 单测通过。

## 风险与回退

- **A 风险最高**：动的是导航展开，影响所有带反复 / D.S. / D.C. / To Coda 的谱。判断逻辑收在一个独立分支里，可单独 revert；四份真实谱 + 现有单测是护栏。
- **B2 中**：跟随口径改动影响所有谱的滚动手感；首尾不居中是刻意保留的例外，不算 bug。
- **C2 中高**：click 从主排程里拆出来后，要与变拍号、逐步加速、预节拍逐一核对，漏一处就会「打不在点上」。
- **D 中**：全局外壳，所有页面截图与 360×900 回归都要重跑。
- **E 低-中**：纯样式 + 原生色值，不碰逻辑；风险点在原生状态栏 / 启动主题色值需真机确认（浏览器看不到系统栏），以及底栏短横与文字间距在真机字体缩放下的观感；回退按文件独立 revert 即可。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；B2 与 D 触及视口、断点与全局外壳，升级到两组 + 真机 390 宽实测。**E 批触及全局外壳与原生状态栏配色**，浏览器侧已升级为 393×852 深 / 浅 + 320 宽边界 + 其他 Tab 切换核对，原生色值与真机观感待真机验收。**F 批**：F1 播放页 393×852 深 / 浅 + 滚动中段、F2 乐谱库 393×852 深 / 浅 + 360×900/deep 固定组 + 节拍器 / 调音器 / 记录三 Tab 切换均已截图核对；F1/F2 已随包 `2258` 真机验收通过（横屏挖孔真机观感未单独反馈）。**F3** 底栏居中已在 393 深 / 浅 + 切节拍器 + 360/deep 截图与几何测量（整组中心 delta 0、四 Tab 文字 y 一致）核对，待 F3 包真机验收。
- 谱面相关改动按真机宽度 `393dp` 出样张，不用窄画布判断观感（见 `TAB_RENDER_SPEC.md` §7）。
- 音频 / 音色 / 包络类改动先到 `lab/audio-lab.html` 出 A/B 卡，用户亲耳通过后才出 dev 包（见上一档归档）；本档不涉及。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（当前基线 **253 项**）必须通过。
- dev 包只在五批全部完成后统一出 1 个（`npm run apk:dev`）；中途不出包。未经你本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.4-dev-score-playback-ui.md`，再重建空的 `CURRENT_TASK.md`。

## 诊断记录（A 批依据，2026-12-12 实测）

用 `雨下一整晚.gp`（即 m14-rain，`I:\吉他\弹指之间\雨下一整晚.gp`）解析：

| 项 | 实测值 |
| --- | --- |
| 小节 / 轨 | 70 小节 / 2 轨（Steel Guitar、Overdriven Guitar），Capo 1，80 BPM，4/4 |
| 反复 | 第 **21** 小节 `repeat_start` → 第 **68** 小节 `repeat_end`，`repeat_count = 2` |
| 导航 | 第 **34** 小节 `navigation = { jump: 'da_coda' }`；第 **69** 小节 `navigation = { target: 'coda' }` |
| 现有 `metadata.play_order` | **36 条**：`1…34, 69, 70` |
| 两种读法 | ① 反复两遍全走 + 尾段：20 + 48×2 + 2 = **118** 步（To Coda 成摆设）；② 第一遍走完 21–68，第二遍到 34 进尾段：20 + 48 + 14 + 2 = **84** 步（To Coda 生效一次） |
| 采用 | **84 步**：谱面既然画了 To Coda，就该在最后一次经过时生效；第 70 小节与第 36 小节音符完全一致，说明尾段（69–70）是 35 起 B 段头部的压缩再现 |

结论：`da_coda` 分支首遍即 `startLinear(69)`，把 21–68 的反复段整段吞掉，35–68 从未进入播放计划；「35–68 点不动」是同根因的第二个症状。修复按「最后一次经过才跳」处理：首遍 34 → 35 照常，第二遍 34 → 69 进尾段，35–68 全部落回播放顺序。

诊断脚本（临时，未入库）：`%TEMP%\guitarshell\diag\m14-rain-plan2.mjs`、`m14-rain-nav2.mjs`、`repeat-marks.mjs`。

## 本阶段不修复的记录（2026-12-12 用户明确：仅记录，不进入 0.3.5 修复）

| 问题 | 现象 | 定位 | 处置 |
| --- | --- | --- | --- |
| 横屏谱面偏下 + 局部过挤致连音线异常 | 横屏播放时谱面整体太靠下；部分谱面排版过挤，连音线（slur）无法正常显示 | 《难忘的一天》solo，第 **19、20** 小节（用户真机反馈；谱文件路径待补，可在 App 谱库按名定位） | 本阶段不改代码；后续另起「横屏布局 / 谱面拥挤与连音线渲染」专项，先复现并量化（横屏视口高度、system 间距、slur 绘制与避让条件）再定方案 |

> 与 F1/F2/F3 的 UI 收尾无关，不并入 0.3.5 发布；若收尾前用户要求顺手修，再单独评估范围与回归。