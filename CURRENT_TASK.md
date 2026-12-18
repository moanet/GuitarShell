# CURRENT_TASK-0.3.11-dev-track-mixer

- **状态**：**进行中**（2026-12-18 立项）。B 组「音轨控制 + 双轨显示重构」：把「看哪几轨（显示）」与「听哪几轨 / 怎么听（M/S / 音量 / 音色）」统一进一个音轨面板，并用 `visibleTracks` 显示模型取代旧 `viewMode`+`trackSelect`，实现显示与发声解耦（看 A 听 B / AB）。**B0 已随 0.3.11 真机验收收口；B1 lab 原型已定稿**（三视口形态 / 行密度 / 勾选位 / M-S 配色 / 音色口径经用户拍板，定稿前未动产品代码），**B2 模型 / 引擎接线已完成**，**B3 UI 迁移 + 真机反馈整改代码完成、CDP 复核过，待 B4 真机**。B5.1 横屏引导提示复用现成组件、**不进 lab**；B5.2 竖屏观感随 B4 真机回归。
- **基线**：起始稳定版 `0.3.11` / `versionCode 162`（2026-12-17 已发布，tag `v0.3.11`；Release ID `486638415` / asset `896653536`，APK 哈希见 TASK.md 基线表与 CHANGELOG）；立项时 dev HEAD `7abff6f`（工作区干净）。**目标版本不预占**：首个稳定快照候选 `0.3.12`（末位 +1），进 `0.4.x` 需用户单独决定，构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定；未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.10-dev-player-landscape.md](docs/archive/0.3.X/CURRENT_TASK-0.3.10-dev-player-landscape.md)（阶段四播放页大专项，P0/P1/P1.1/P1.2/P3 已随 0.3.11 发布；其 P2 双轨 fit-height 已并入本档 B5、P4 宽度根治独立暂缓）。
- **依据**：[TASK.md](TASK.md) §4、[docs/plan/track-mixer-plan.md](docs/plan/track-mixer-plan.md)（本地 ignored，完整 D1–D11 决策 / B0–B5 分期 / 代码落点 / 验收）、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)。

> 本档解决 2026-12-17 用户真机验收 P1 dev 包后提出的音轨 / 双轨问题（任务书 §来源）：旧「AB 同屏 / A/B 轨」视图切换 + 分散的双轨混音台（`#pair-panel`）+「更多」里的全局音色 / 音量三处入口割裂，且视图模式与发声轨耦合（single 只播 A），无法「看 A 谱、听 B 示范」。2026-12-18 用户真机初验竖屏双轨观感「不错」后拍板：双轨同屏主场景在**竖屏**，横屏不做 fit-height 缩放、勾 AB 仅给非阻断引导提示（提示但不拦）。逐条口径见「已定口径」。

## 本档目标

1. **统一音轨面板**：横屏悬浮条 `#play` 前加「音轨」按钮、点击上拉面板；竖屏入口放展开面板控件区（折叠条不放，避免挤出 `#transport-toggle`）、用底部 sheet；每轨一行 `[显示勾选] 轨名 · M · S · 音色 · 音量`，单轨谱仅 A 行，按轨数组渲染并预留 C/D。
2. **显示模型重构 + 显示/发声解耦**：新增 `visibleTracks:boolean[]`（长度=轨数）作为谱面显示唯一来源，取代 `viewMode`+`trackSelect`；音频发声遍历全部轨、由 M/S/音量决定，与是否可见无关，支撑「看 A 听 B / AB」；旧 `#pair-mix`、`trackSelect` 与「更多」音色 / 音量区块移除；两套音量曲线合并为统一每轨模型（补响度回归测试 + 真机 A/B 试听）。
3. **双轨显示（B5）**：B5.1 横屏勾 AB 给非阻断轻提示引导竖屏（复用 / 移植现成提示组件，不做 lab 形态对比、不锁方向、不拦截、不回退）；B5.2 竖屏 AB 同屏观感回归 + 必要时仅做**不缩放**的紧凑纵向间距微调（不做等比缩放与 scale 坐标换算）。

**明确不做**：横屏 fit-height 等比缩放 / 缩放后坐标换算；强制锁竖屏；横屏禁用或回退 AB（用户明确否决「不让勾 AB」）；为 B5.1 单独跑 lab 形态对比；轨道录音 / 混音导出 / 多轨编辑与 C/D 实际解析（仅 UI 预留）；P4「宽度根治」（独立专项、暂缓）；网页版 / 桌面宽屏适配（另记 TASK.md §5，暂缓）。

流程：**B1 lab 原型拍板 → B2 模型 / 引擎 → B3 UI 迁移 → B4 验收（CDP + `npm test`/`check` + dev 包交用户本人真机）→ 当轮明确发布后归档本档并重建空根档**；每完成一段立即推 dev，不攒批量。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| B0 | 前置 chrome 小修（P1.1/P1.2） | P1 | 播放半透明、⌄ 纯图标、停止 / 从头按钮化、折叠隐藏状态与 meta、跟随居中 | 已随 0.3.11 真机验收（dev 包 `20261217-2308-fe8543a`，产品提交 `8bffb5e` 等） | 已完成（随 `0.3.11`） |
| B1 | lab 音轨面板原型 | P0 | 横屏 / 窄屏入口固定悬浮栏播放前、面板居中 popover；竖屏入口在展开控件区、面板底部 sheet；A/B 行勾选/M/S/音色/音量；三态联动 + 看 A 听 B 状态示意；截图定形态 / 勾选位 / M-S 配色 / 滑条密度 | 16 视口场景 + D4 断言全 PASS、无溢出；用户拍板面板形态与控件密度；B5.1 提示不进原型 | 已完成（`2044e6f`，lab 定稿） |
| B2 | 模型 / 引擎 | P0 | `visibleTracks` + gpMeta 迁移 + 渲染过滤 + 显示/发声解耦 + 音量曲线统一 + 单测 | 迁移 / 解耦 / 音量 / M-S / 三态测试全绿；`npm test` 全绿、`npm run check` 通过；看 A 听 B 有测试覆盖 | 已完成（`4c25da7`，模型/引擎接线） |
| B3 | UI 迁移 | P0 | 横屏上拉面板 + 竖屏 sheet 入口 + 旧 `#pair-mix`/`trackSelect`/更多音色音量清理 + 主题 / 安全区 + B5.1 提示落地 | 三视口深浅主题面板可用、旧入口与死 CSS 无残留；竖屏折叠态停止/节拍器/入口可见；解耦基线全轨；面板浮层无抓手；竖屏面板锚定入口下方、倍速竖屏垂直下拉；B5.1 横屏勾 AB 出顶部非阻断提示；播放中换音色/M-S/倍速/预备拍/勾选音轨不中断，单轨音量音色可控，折叠钮不独占行 | 本人真机复验通过（dev 包 `20261218-1733-af9e129`，`b36406d`） |
| B4 | 验收 + dev 包真机 | P0 | CDP 三视口（838×358 / 393×873 / 360）× 深浅 + 全量测试 + dev 包交本人真机 | CDP 断言全过、`test`/`check` 绿；用户本人真机验收面板 / 看 A 听 B / 响度 / B5.1 提示 / B5.2 竖屏双轨；助手 ADB 不算 | 本人真机验收通过 |
| B5 | 双轨显示（原 P2） | P1 | B5.1 横屏引导竖屏提示（复用现成组件，随 B3 落地、B4 真机微调）；B5.2 竖屏观感回归 + 不缩放紧凑微调 | B5.1 提示但不拦、横屏仍可滚动看双轨、转竖屏完整呈现、横屏单轨不弹；B5.2 竖屏 A+B 上下对照 / 折行 / 滚动 / 跟随居中正常，微调前后对比截图 | 本人真机验收通过 |

> 「验收」列只写一两句可观察现象 / 关键断言；完整口径、代码落点、CDP 原始数据、截图清单与踩坑放表后「已定口径 / 技术落点 / 执行记录」，归档时随档进 `docs/archive/`（本地不入库）。

## 执行记录（紧凑）

> 每完成一个任务追加一小节：关键断言（通过数 / 关键 computed 值 / 真机结论）+ 异常（误报 / 踩坑 / 处理，无则写「无」）+ 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。

```markdown
### B<ID> <任务名>（`<提交 hash>`）
- 关键断言：<通过数 / 关键 computed 值 / 真机或自动化结论，一两句>
- 异常：<误报 / 踩坑 / 处理；无则写「无」>
```

### B1 lab 音轨面板原型（`2044e6f`，lab 定稿，产品代码零改动）
- 关键断言：16 视口场景（横 838×358 / 竖 393×873 / 窄 360×800 × 深 / 浅）+ D4 都不勾阻止并 toast 全部 PASS；svg=1、rows=2，无 device / 谱面横向溢出、无纵向溢出、无未捕获异常。口径经用户拍板：横屏 / 窄屏入口固定悬浮栏「播放」前，面板居中 popover；竖屏入口在展开控件区、面板底部 sheet；行结构「勾 → 名字（定宽截断）→ 音色 → M → S」，横屏音量并入主行、竖 / 窄屏音量转第二行并显百分比；M 恒红实心、S 品牌色描边；音色为自定义紧凑下拉（非原生 select）。
- 产品化去除：调弦信息、行内长说明、顶部显示 / 发声状态条、面板副标题、底部「完成」按钮；面板收起靠点遮罩 / 谱面区或再点入口。
- 异常：① 音色下拉初版内嵌行内被 panel 滚动裁剪，改为 panel 层独立浮层、按按钮坐标自适应上下展开、切方向自动关闭；② 横屏展开态「暂停」按钮被压竖排，根因按钮缺 `nowrap` / `flex:none`，已对播放 / 停止 / 入口按钮统一补齐（探针实测 68×36 单行）；③ 竖屏切方向残留打开的音色菜单被误判为关闭，已在 `applyOrient` 开头补 `closeVoiceMenus()`。
- 落点：`lab/track-mixer-board/`（`index.html` / `board.mjs` / `shot.mjs` / `m18-dual.gp` / `shots/`）；自检 `node lab/track-mixer-board/shot.mjs`（前置 8123 静态服务 + 9422 headless CDP）。

### B2 模型 / 引擎（`4c25da7`，模型/引擎接线）
- 关键断言：`track-model.js` 纯函数 5 组（音量钳位 / 曲线 0→0、50→1、75→2.25、100→4 / 可见轨归一 / 旧模型 pair→全可见、single+idx→单选 / M-S 调度 S 优先 M、两 S 同播）；模板 1d-c 断言覆盖状态声明、落库 `visibleTracks`、新旧记录迁移、按 `visibleIndexes` 布局；`npm test` 261 文件级全绿、`npm run check` 通过（47 JS、硬编码色值 0、基线重复 0）。
- 接线：`visibleTracks:boolean[]` 作谱面显示唯一来源，`applyTabScore` 按可见轨集合定单/双轨布局并挂 `visibleTracks/visibleIndexes`；gpMeta 落库副本，新记录读 `visibleTracks`、旧记录由 `viewMode/trackIndex` 迁移；发声基线按当前视图分轨（双轨全轨、单轨当前轨），M/S 过滤走 `isTrackAudible`，与谱面勾选解耦；音量曲线统一到 `trackGainForVolume`，`clampPairVolume` 委托 `clampTrackVolume`。
- 异常：① 发声基线初版误设全轨，单轨视图会让非可见轨一并发声，改回按视图分轨基线；② 旧音量断言绑定 `clampPairVolume` 内联实现与 `noteVolumeGain` 直引，随统一曲线改为委托断言；③ 旧 UI 入口（`trackSelect` / `#pair-mix` / 更多音色音量区）过渡保留，B3 清理；单轨视图 M/S 门槛待 B3 新面板落地再放开。
- 遗留：D6 底层单轨总线（`currentVoice`/`noteVolume`）并入统一每轨模型留本版收口后再做；默认音量已调 60，响度听感待 B4 本人真机 A/B 试听；新谱双轨默认只显示 A（已定）。

### B3 UI 迁移（`7775809`，代码完成·浏览器冒烟过，待 B4 真机）
- 关键断言：CDP 五视口（横 838×358 / 竖 393×873 / 窄 360×800 × 深 / 浅）上传 m18-dual 双轨谱——音轨入口存在可见、旧 `#pair-mix`/`#track-choice`/`#voice-section`/`#volume-section` 无残留、`.track-row`=2、面板可打开、无横向溢出；交互断言全过：A 轨 M 红实心激活、B 轨 S 品牌描边激活、音色自定义菜单 4 项非原生 select、勾选 B 后可见 `[T,T]`/索引 `[0,1]`、D4 全 false 阻止并 toast「至少保留一轨显示」、B5.1 横屏双可见顶部弹一次提示；无 console 错误 / 未捕获异常。`npm test` 261 文件级全绿、`npm run check` 通过。
- 落地：面板按轨数组渲染新轨行「勾 → 名字（定宽截断）→ 音色 → M → S → 音量 + 百分比」；悬浮条 `#play` 前加「音轨」入口，竖屏折叠态隐藏、展开态可见；旧 A/B 胶囊、轨选择宿主、更多音色 / 音量区块与对应死 CSS 摘除，`trackSelect` 孤儿链路（常量 / 函数 / 调用 / 事件）清理；横屏矮视口面板居中 popover（锚定悬浮条上方、全圆角），竖屏保持底部 sheet；B5.1 复用 `showPageToast` 横屏置顶避让悬浮条。
- 异常：① 探针初版用 `offsetParent` 判 fixed 面板会误判不可见，改判 computed display / visibility；② 定位到 `togglePairState` 旧 `viewMode==='pair'` 门槛挡住单轨视图 M/S，已放开为仅校验 `currentTab` 与索引范围，并补模板断言；③ 音色菜单 trigger 是宿主内部 `.pick-btn`，探针初点宿主未弹出（探针修正，非产品缺陷）。
- 遗留：窄屏（360）面板形态按真机定，待 B4 对照确认；新谱双轨默认只显示 A（已定）；D6 底层单轨总线并入每轨模型留本版收口后再做（音量曲线公式已统一、默认音量 60）；旧 `viewMode` 过渡骨架（`switchTrack`/`setViewMode`/`isPairView` 等）保留，D6 合并时再评估移除。

### B3 真机反馈整改（`3cdb38a`，CDP 复核过，待 B4 真机）
- 关键断言：CDP 竖 393×873 / 横 838×358 深主题——音轨面板无抓手、`bottom≈54px`、全圆角 18px、不贴底；勾选框选中态背景透明、品牌色勾号；滑条 `outline:none`；折叠态停止钮 / 节拍器框 / 音轨入口 / 展开开关均可见；无横向溢出。`npm test` 261 全绿、`npm run check` 通过。
- 整改项：①发声基线恒为全部轨（旧单看 A 时 B 不进播放列表），M/S 过滤交 `isTrackAudible`；②勾选框去实心填充，边框 / 勾号品牌色；③滑条去焦点框 / 点按高亮；④竖屏折叠态保留停止钮 / 节拍器框 / 入口，展开态保留收起开关；⑤面板改入口上方居中浮层（去抓手 / 下滑拖拽，仅遮罩 / 再点入口 / Esc / 返回关闭），更多面板保留底部 sheet；⑥播放态展开后闲置 3 秒自动折回，暂停 / 停止 / 结束 / 异常清计时。
- 异常：more-panel 初版被合并块一起浮层化，已拆分为 more 贴底 sheet 原貌、pair 全局浮层；u5 测试抓手 / 下滑断言随形态拆分更新。
- 遗留：自动折叠计时与解耦听感属 B4 本人真机验收；D6 底层单轨总线并入每轨模型留本版收口后再做（音量曲线公式已统一、默认音量 60）。

### B3 二轮真机整改（`1d99ba6`，CDP 复核过，待 B4 真机）
- 关键断言：竖 393×873 面板 top=130（入口底 124+6）、不贴底；横 838×358 仍 `bottom:54px` 贴底部悬浮条；倍速竖屏 `flex-direction:column`、右对齐、七档纵向堆叠且右边界 370<393 不溢出；折叠态停止 / 节拍器 / 入口 / 开关可见。`npm test` 261 全绿、`npm run check` 通过。
- 整改项：①竖屏控制条在顶部文档流，面板按入口 rect 锚定其下方（`positionPairPanel`，横屏矮视口仍回退底部上方）；②倍速竖屏改垂直下拉、向下展开、右对齐；③旋转 / resize 后面板开着则重新锚定，关闭复位内联定位。
- 异常：首版倍速列表左对齐向右溢出视口 19px，改右对齐后回视口内；more-panel 与 pair-panel 定位已拆分，互不影响。
- 遗留：桌面宽屏顶部锚定随网页版适配另议；余同 B3 一轮遗留。

### B3 三轮小修（`191d993`，去面板标题）
- 整改项：删除音轨面板 `.sheet-head > #pair-title` 标题块省空间；对话框 `aria-labelledby` 改 `aria-label="音轨"`；u5 断言同步（pair 不含 sheet-head、aria-label 匹配、sheet-body 两处保留）。
- 复测：面板高 283→252；`npm test` 261 全绿、`npm run check` 通过；竖屏锚定与控件无回退。

### B3 四轮收口（`1769d69`，遗留口径拍板）
- 拍板：① D6 底层单轨总线并入每轨模型后置到本版收口后再做；② 默认音量 75→60（底座 `DEFAULT_TRACK_VOLUME`、`DEFAULT_PAIR_VOLUME`、`noteVolume`、`NOTE_VOLUME_DEFAULT` 四处同步，u6a 断言更新）；③ 新谱双轨默认只显示 A（`[true,false]`，任务书 `[T,T]` 口径作废）；④ 窄屏（360）面板形态按真机定，待 B4 对照确认。
- 复测：面板两行音量默认 60%；`npm test` 261 全绿、`npm run check` 通过；竖/横探针无回退。

### B3 五轮小修（`c1549a0`，音色标签 + 折叠钮靠右）
- 整改项：① 音色行内触发钮只显示音色名（木吉他 / 电吉他 / 钢琴 / 电钢），去掉 `short ·` 重复前缀、不带「（默认）」；下拉选项标签才带默认标记（默认项「（默认）」），createChoice 增 `item.trigger` 独立行内标签；② 竖屏展开态折叠钮 `margin-left:auto` 推到行末靠右（面板右下角）。
- 复测：行内标签无前缀 / 默认标记；展开态折叠钮 right 378/393 贴右；`npm test` 261 全绿、`npm run check` 通过；竖/横探针无回退。

### B3 六轮：播放中操作不中断 + 单轨映射修复 + 折叠钮紧凑（`79223fd`）
- 整改项：① **播放中操作不中断**——换音色、点 M/S、切倍速、勾预备拍去掉暂停/停止；M/S 过滤由建事件表一次性过滤下沉到调度器 `pump` 发声前逐条判定（构造增 `audibleCheck` 回调，`isTrackAudible` 实时判）；倍速走 A 档：循环曲目下一遍边界换新速度（`setTempoForNextLoop`），非循环曲目下次起播生效并弹顶部提示；预备拍勾选即时保存、不补响、不暂停。② **修单轨音量/音色映射 bug**——单轨视图面板音量条映射全局 `noteVolume`、音色映射 `currentVoice`（此前误写每轨 `pairVolume`/`pairVoice`，单轨视图发声走全局总线导致失控）；双轨视图维持每轨总线不变。③ **竖屏展开态折叠钮紧凑**——与状态文字共用第二行（status `order:1`、toggle `order:2`），不再独占一行。
- 复测：探针 verify6 全过（单轨 `noteVolume` 映射且 `pairVolume` 不动、双轨写 `pairVolume`、四类操作不触发暂停、横屏两行无溢出无抓手）；`npm test` 261 全绿、`npm run check` 通过。
- 遗留：已排进 WebAudio 队列（≈100ms）的被静音轨音符会响完队列后静默，属预期；播放中换音色/M-S/倍速的真实中断观感待 B4 本人真机。

### B3 七轮：勾选不中断 + 音量归每轨总线 + 音量标签（`b36406d`）
- 整改项：① **勾选音轨不中断**——`applyTabScore` 增 `keepPlayback` 选项，`toggleTrackVisible` 切可见集合时不清 `paused`/`pausedTick`、不重置滚动位置与按钮文案，只 `renderWindow(true)` 重排后按 `currentTick()` 接续播放头；勾选只影响谱面显示。② **音量统一归每轨总线（D6 提前一小步）**——发声一律经每轨 `trackBus` 汇到 `noteBus`，`noteBus` 恒直通（gain=1）；单/双轨面板音量条都读写 `pairVolume[lane]`，音色都取 `pairVoice[lane] || currentVoice`，不再有单轨映射全局 `noteVolume`/`currentVoice` 的分支；`noteVolume` 退出面板与发声链路（变量 / 兜底函数保留兼容，不进总线）。③ **音量行首加「音量」文字标签**（`.tr-vol-label`，11px 弱化色）。
- 复测：探针 verify7 全过（单/双轨音量都写 `pairVolume`、切双轨 A 轨数值保持一致、勾选前后播放态 / 暂停态不变、四类操作不触发暂停、横屏两行无溢出无抓手）；`npm test` 261 全绿、`npm run check` 通过（47 JS、硬编码色值 0、SW 版本一致）。
- 真机：本人在 dev 包 `20261218-1733-af9e129`（code 162）复验通过——勾选音轨不中断、单/双轨音量数值一致、音量标签观感均无问题。
- 遗留：单轨视图另一轨仍按解耦基线发声、其轨音量在面板不可见，属解耦模型固有行为；旧 `viewMode/trackIndex` 过渡骨架与 `noteVolume` 兜底残留已于八轮 D6 清理。

### B3 八轮：D6 过渡骨架与全局音量残留清理（`4458058`）
- 清理项：① 删除死链路骨架函数 `switchTrack`/`setViewMode`/`isPairView`/`isMultiTrackScore`/`trackOptionLabel`/`persistTrackSelection`；双轨判断统一改为 `visibleIndexes.length >= 2`，去掉模块级 `currentViewMode` 与 `currentTab.viewMode` 派生字段。② 删除全局音量残留：`noteVolume` 变量、`noteVolumeGain`/`applyNoteVolume`/`setNoteVolume`/`save/loadNoteVolumePref`/`clampNoteVolume`/`syncNoteVolumeUi` 及 `NOTE_VOLUME_*` 常量与 localStorage 加载；调试钩子不再暴露 `selectTrack`/`setViewMode`/`setNoteVolume`/`noteVolumeGain`。③ gpMeta 新记录不再写旧 `viewMode` 键（旧记录迁移读取 `visibleTracksFromLegacy` 保留兼容）。
- 复测：探针 verify7 全过（音量归 `pairVolume`、勾选不中断、四类操作不暂停、横屏两行无溢出无抓手）；`npm test` 261 全绿、`npm run check` 通过（47 JS、硬编码色值 0、SW 版本一致）。
- 遗留：gpMeta 旧键 `trackIndex` 写入与 `visibleTracksFromLegacy` 迁移读取保留兼容历史记录；单轨视图另一轨解耦发声行为同上。

## 已定口径

> 2026-12-17 用户拍板 D1–D11；D7 / D11 于 2026-12-18 调整。完整表述见本地 `docs/plan/track-mixer-plan.md` §0。

1. **D1 入口**：横屏 / 窄屏悬浮条 `#play` 前加「音轨」按钮、面板居中 popover（用户确认暂时挡谱面没关系、横屏放得下）；竖屏折叠条不放（避免挤出 `#transport-toggle`），入口放展开面板控件区、面板底部 sheet。B1 lab 已按此定稿，最终位置 B4 真机再核。
2. **D2 面板内容**：每轨一行 `[显示勾选] 轨名 · M · S · 音色 · 音量`；单轨谱只显示 A 行；按轨数组渲染、预留 C/D（当前引擎最多 2 轨）。
3. **D3 显示模型**：`visibleTracks:boolean[]` 取代 `viewMode`+`trackSelect`；`[true,true]`=AB 同屏、单勾=单轨；移除旧 `trackSelect` + `#pair-mix`。
4. **D4 至少一轨**：都不勾时阻止取消最后一轨并 toast 提示。
5. **D5 音频控制**：M/S 沿用 `pairMute/pairSolo` 调度（S 优先于 M；两 S 同播）；每轨音量 / 音色沿用现有 pair-panel 能力。
6. **D6 音量 / 音色统一**：「更多」全局音色 `#voice-choice` 与全局音符音量 `#note-volume` 并入每轨面板（单轨谱=A 行）；单轨全局音量曲线与双轨每轨绝对增益合并为统一每轨模型，补响度回归测试 + 真机 A/B 试听。**总线统一与过渡骨架已清**：发声一律经每轨 `trackBus` 汇到直通 `noteBus`，单/双轨音量都绑 `pairVolume[lane]`、音色都绑 `pairVoice[lane]`；旧 `switchTrack/setViewMode/isPairView/isMultiTrackScore` 骨架函数与 `noteVolume` 全局音量残留已删除，双轨判断统一按 `visibleIndexes`；仅保留 gpMeta 旧键 `trackIndex` 与 `visibleTracksFromLegacy` 供历史记录迁移兼容。
7. **D7 双轨定位 / 横竖屏分工（2026-12-18 调整）**：双轨同屏（A 上 B 下整对）= 看谱 / 示范，**主场景在竖屏**（用户真机初验不错）；横屏矮视口整对超高时**不做 fit-height 缩放**，维持滚动 / 居中退化兜底，勾 AB 给轻提示引导竖屏，**提示但不拦**（不强制旋转、不拦截、不回退单轨）；跟练 = 单轨显示 + 多轨音频混合（看 A 听 B / AB），横屏单轨宽幅预读不受影响。
8. **D8 入口清理**：移除 meta 行 `trackSelect` 与 `#pair-mix`；「更多」移除音色 / 音量区块（保留 BPM / 倍速 / 变调夹 / 循环 / 记录 / 编辑 / 打开）。
9. **D9 视觉规范**：按钮先纯文字（「音轨」），后续可换 SVG 图标，**不用 emoji**；M/S 激活配色、checkbox 位置、滑条密度由 lab 原型定。
10. **D10 验收门槛**：浏览器 CDP + `npm test` / `check` 全绿 + dev 包交**用户本人真机**验收；助手 ADB 不算；正式发布需用户当轮明确「发布」+ 本人真机（或当轮明确豁免正式包复测，如 0.3.11）。
11. **D11 P2/P4 归属（2026-12-18 调整 B5 方向）**：原阶段四 P2 fit-height 并入本专项 B5；B5 **不做横屏 fit-height 等比缩放 / scale 坐标换算**（横屏物理高度不足，硬缩 s≈0.5–0.6 低于可读性下限），改 B5.1 横屏引导提示（复用现成组件、不跑 lab 形态对比）+ B5.2 竖屏观感 / 不缩放紧凑微调；P4 宽度根治独立暂缓；网页版 / 桌面宽屏适配另记 TASK.md §5（暂缓，独立于 P4）。
12. **编号约定（2026-12-18）**：本专项保持 `D1–D11`（决策）+ `B0–B5`（分期，含 B5.1/B5.2）现状，不做 B→P 改名（避免与旧阶段四归档档 P1–P4 撞号、也不改动历史引用）。

## 技术落点

> 行号为 2026-12-18 快照（相对当前 dev `7abff6f`），会漂移；实现一律用锚点字符串定位。改 `player.template.html` 后必须 `npm run build:gp-lite` 重建 `gp-lite/player.html`，**不手改产物**。

- **模板** `gp-lite/engine/pages/player.template.html`：
  - transport：`#transport` L1433（横屏悬浮 CSS 约 L1323–1355，折叠半透明 `color-mix(...60%)` L1349–1355）、`#play` L1434（`.play-btn` L614，浅色主题用 `--success` 绿 L675–676）、`#transport-toggle` L1457（⌄ 纯图标，竖屏折叠态防溢出）。
  - meta：`#pair-mix` L1423（旧「A/B 轨」chip，待移除）、`#meta-bpm` L1424、`#meta-chips` L1430（「单轨 / 双轨同屏」只读标识随旧入口移除后改可见轨摘要）。
  - more：`#more-panel` L1469、`#voice-section` L1498（待移除）、`#volume-section` L1504（待移除）。
  - pair：`#pair-panel` L1541（底部 sheet，`.pair-panel` CSS L326 / 横屏宽 L1252）、`#pair-mix-list` L1548（每轨行模板约 L4743–4785：M/S `data-pair-mix`、音量 range、音色 `data-pair-choice` L4766）。
  - 提示：`#page-toast` L1539、`.page-toast` CSS L1026–1045（`.show` L1045）、`showPageToast()` L2358（2.6s、`aria-live`、`pointer-events:none`）。
- **状态 / 调度 / 持久化**：`pairMute/pairSolo` 声明 L2247–2248；视图耦合点 `viewMode` 判定 L3146 / L3406 / `trackIndexes` L3781 与发声判定 L3783–3788（`anySolo ? pairSolo[index] : !pairMute[index]`，**B2 解耦核心**）；`applyTabScore()` L4601（`viewMode` 参数 L4609）；`syncTrackSelect()` L4883；M/S toggle L5043–5047；gpMeta 写入 L4852–4875 / L5015–5064 / L5681 / L5722–5724 / L5837–5839，加载恢复 L5279–5291（`savedViewMode` L5286），新谱重置 L5629–5633。
- **渲染 / 布局 / 视口**：`gp-lite/engine/proto/tab-layout.js`（`layoutTab` / `layoutTabPair`，`laneGap`/`pairGap`、双轨不足 2 轨回退单轨）、`tab-render-svg.js`（轨头 M/S 标记约 L193–233、`layout.trackIndex` 与 `system.laneIndex/pairIndex`）、`score-viewport.js`（`spanForSystem` / `followScrollTopForSpan`，**全文件无 scale/zoom**）。
- **音量 / 音色**：每轨 `trackBus[lane]`（`getTrackBus`）接 `noteBus`，增益取自 `pairVolume[lane]`，统一曲线 `trackGainForVolume`（50%→1.0 / 75%→2.25 / 100%→4.0）；`noteBus` 恒直通 gain=1，全局 `noteVolume` 及其曲线 / 持久化 / 调试钩子已删除；双轨判断统一按 `visibleIndexes`；音频调度 `gp-lite/engine/proto/audio-scheduler.js`，音色 `tone-voices.js` / `tone-lib.js`（四音色）。
- **B5.1 提示移植参考**：阅读器 `js/components/sheet-reader.js` 的 `#progressBanner`（CSS 约 L586–602、DOM 约 L785–787、`showProgressBanner` 约 L2794–2829：顶部居中 accent 实底胶囊、`×` 关闭、2s 或滚动收起、独立于滚动容器）；播放器是独立页面不能直接 import，需照抄样式 + 一段 show/close 逻辑（属移植现成，非重新设计）。方向仅参考 `gp-lite/engine/proto/practice-orientation.js` 与 `android/.../OrientationPlugin.java`，**B5.1 不调用强制锁竖屏**。
- **测试 / 门禁**：`npm test`（当前 256/256，含 pair-mix / viewMode 用例，实现前先 Grep 定位）、`npm run check`（47 个 JS、硬编码色值 0、基线重复 0、SW 缓存与版本一致）、`npm run build:gp-lite`、`npm run apk:dev`。
- **lab 原型（B1，已定稿）**：`lab/track-mixer-board/`（纯静态 `index.html` + `board.mjs`，ESM 直接 `import` 真实引擎源文件 `/gp-lite/engine/proto/*.js`，走项目根静态服务；双轨 fixture `m18-dual.gp` 已复制入 lab）；自检 `shot.mjs` 走 CDP 截图 + 断言（16 场景 + D4，前置 8123 静态服务 / 9422 CDP）。lab 不入库、不进 APK / SW，长期保留不清理。

## 边界

- **发布硬门槛（最高优先级）**：①「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交用户，到此为止，推 `main` / 打 tag / 建 Release / publish 一步不做；②出包后必须用户本人真机实测，助手 adb 安装 / 截图 / 日志 / 自动化都不算验收（除非当轮明确豁免）；③本人实测通过后还需当轮明确说「发布 / 发正式版 / 可以发」，验收通过本身不构成发布授权；④动手前复述「版本号 / 验证人 / 发布指令」三项，缺一项停在 dev；⑤发布后 asset 不可替换 / 删除 / 重传，有问题发新版本。
- **真机协作**：动真机前先告知「开始」并获同意，结束明确交还设备；需接管时单独请求。
- **本专项特定边界**：B5.1 提示但不拦（不锁方向 / 不拦截 / 不回退 / 不隐藏横屏双轨）；不做横屏 fit-height 与 scale 坐标换算；不为 B5.1 单独做 lab 形态对比；显示与发声解耦必须有测试覆盖；音量统一有响度回归风险，须补单测 + 用户本人真机 A/B 试听，不得凭助手 ADB 判定响度；未经本人真机验收 + 当轮明确发布，构建始终保持 dev 版号。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除；`dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由构建生成不手改；`lab/` 本地试验目录长期保留、绝不清理（2026-12-15 曾误删后恢复）。

## 回归与发布口径

- 本专项触及横屏断点、主题 token、播放调度 / 音频与布局，回归升级到**横 838×358、竖 393×873、窄 360×800 三视口 × 深 / 浅主题**（小修才固定 360×900/deep 一组四抽一）；谱面相关按真机宽度 393dp 出样张，不用窄画布判断观感。
- 音频 / 音色 / 音量类改动先在 `lab/` 出 A/B 卡，用户亲耳通过后才改产品代码、出 dev 包。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `npm test` 必须通过（基线数以实际运行为准）；提交文档前先 `git status` / `git diff`，纯格式重排先 `git restore`，不混入格式噪音。
- 只在明确要求时出 dev 包；未经本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.11-dev-track-mixer.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`，并同步 TASK.md §4 与 CHANGELOG；发布当轮的纯文档收尾按既定 GitFlow 规则 dev 推完后当轮 ff 合 main（不打 tag / 不发 Release / 不构建 APK）。
