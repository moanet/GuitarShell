# CURRENT_TASK-0.3.10-dev-player-landscape

- **状态**：**进行中**（2026-12-17 立项）。阶段四「播放页大专项」：横屏双轨适配 / 谱面拥挤与连音线渲染，#3 悬浮控制条并入 chrome 方案。按 **0.3.11 起步、小批迭代**，不预占 0.4.0（进 0.4.x 需用户单独决定）；P0 量化复现先行（浏览器 CDP + 真机一起），P1–P3 分批独立验收。
- **基线**：起始稳定版 `0.3.10` / `versionCode 161`（2026-12-17 已发布，tag `v0.3.10`）；立项时 dev HEAD `a3f4677`（含发布工具链 P0 修复 `12a1e17` 与文档同步 `a3f4677`，均未进 main）。**目标版本不预占**：首个稳定快照默认候选 `0.3.11`（末位 +1），构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定；若跨多批可能拆 `0.3.11` / `0.3.12`，进 `0.4.x` 单独决定。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-shelf-metronome-batch.md](docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-shelf-metronome-batch.md)（T1–T4 书架 / mini 拍号 / 布局 / GP-lite 主题，已随 0.3.10 发布归档）；阶段三 base-sheet / 预节拍 / CI 档同目录。
- **依据**：[TASK.md](TASK.md) §4、[docs/plan/player-landscape-plan.md](docs/plan/player-landscape-plan.md)（本地 ignored，完整规划与原始复现记录）、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)。

> 本档解决用户 2026-12-12/13 真机记录的横屏播放问题：① 横屏谱面整体太靠下、顶部 chrome 挤占；② 横屏双轨整对在现有视口高度下显示不全（规划档记录 393 宽双轨整对约 370–428 px 高，横屏可用视口仅约 220–280 px，旧数据待 P0 重测）；③ 《难忘的一天》solo 第 19、20 小节排版过挤导致连音线（slur）不显示。另并入 #3 GP-lite 悬浮控制条（播放中自动隐藏、轻触唤出，为谱面腾空间）。2026-12-17 用户逐条拍板口径见「已定口径」。

## 本档目标

1. **横屏不被 chrome 挤占**：播放中顶部 chrome（topbar / meta / toolbar）压缩或悬浮让位，折叠小条改为脱离文档流的悬浮 overlay，viewer 实际可用高度增加；轻触谱面可唤出完整控件。
2. **双轨整对横屏可读**：fit-height 等比缩放（`scale = viewerH / pairH`，设可读性下限，低于下限改可滚动并保持整对居中）+ 横屏宽幅重排与双轨紧凑纵向度量；缩放后播放跟随坐标换算正确、不错位。
3. **slur 正常绘制**：修复拥挤谱面连音线不显示（《难忘的一天》19/20 小节），靠渲染 / 避让修复，**不靠缩放掩盖拥挤**。

不预占版本号；P0–P3 分批独立 dev 包 + 用户本人真机验收 + 立即推 dev，全部完成后按 VERSIONING 锁定版本、发布当轮归档本档并重建空根档。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| P0 | 横屏量化复现与基线 | P0 | 浏览器 CDP + 真机量出 chrome / viewer / pair 高度与裁切滚动，定位 slur 根因方向 | 各出一份横屏高度预算（topbar / meta / toolbar 完整+折叠 / shell pad / viewer / pair 的 px 与可滚性）+ 双轨复现截图；记录 19/20 小节 slur 复现路径与根因方向（数据 / 布局预留 / 绘制避让）；探针仅在 `%TEMP%`、零产品代码改动 | 进行中（2026-12-17 立项，浏览器侧先行） |
| P1 | 横屏 chrome 压缩 + 悬浮控制条 overlay | P1 | 播放中折叠小条脱离文档流悬浮，topbar / meta 联动让位，轻触唤出 | 横屏播放时 `#transport` 不占文档流、viewer 高度增加；悬浮条可播放 / 停止 / 节拍器 / 速度，轻触谱面唤出完整控件；竖屏 360/320、深 / 浅主题、播放 / 暂停 / 结束 / 切谱不回归；dev 包由用户真机验收 | 待启动 |
| P2 | 双轨 fit-height 适配 + 紧凑纵向度量 | P1 | 整对横屏尽量一屏可读，缩放后播放跟随不错位 | 先在 lab 出横屏对比原型并经用户拍板；`scale=viewerH/pairH` 设可读性下限（0.72–0.8 待 P0 数据定），低于下限可滚且整对居中；逐小节 / 双轨跟随坐标换算正确；收紧 laneGap / pairGap / 技术行 / 歌词后 pair 高下降；`check`+`test` 绿，dev 包真机验收 | 待启动 |
| P3 | slur 连音线渲染 / 避让修复 | P1 | 拥挤谱面 slur 正常绘制，不靠缩放掩盖 | 《难忘的一天》19/20 小节及回归 fixture 的 slur 可见（截图 / 断言）；补 slur 单测；`check`+`test` 绿，dev 包真机验收 | 待启动 |

> 「验收」列只写一两句可观察现象 / 关键断言；完整口径、代码落点、CDP 原始数据、截图清单与踩坑放表后「已定口径 / 技术落点 / 执行记录」，归档时随档进 `docs/archive/`（本地不入库）。

## 执行记录（紧凑）

> 每完成一个任务追加一小节：关键断言（通过数 / 关键 computed 值 / 真机结论）+ 异常（误报 / 踩坑 / 处理，无则写「无」）+ 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。

```markdown
### P<ID> <任务名>（`<提交 hash>`）
- 关键断言：<通过数 / 关键 computed 值 / 真机或自动化结论，一两句>
- 异常：<误报 / 踩坑 / 处理；无则写「无」>
```

（立项时 P0 进行中、尚无完成提交，暂不写小节；P0 完成后按上模板追加。）

## 已定口径（2026-12-17 用户逐条拍板）

1. **版本节奏**：不预占 `0.4.0`，按 `0.3.11` 起步、小批迭代；进入 `0.4.x` 需用户单独决定。构建前按 VERSIONING 锁定版本号，未获用户本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
2. **P0 范围**：浏览器 CDP 量化 + 真机复测**一起做**；真机步骤助手先明确告知「开始接管」并获同意，结束明确交还设备，需要接管时单独请求。
3. **lab 分工**：P2（fit-height / 紧凑度量）先在 `lab/` 做横屏对比原型（真实 pair 几何 + 真实谱，对比纯压缩 / fit-height / 紧凑度量 / 组合），用户在浏览器拍板后再改产品代码、出 dev 包；P1（悬浮条）交互较直接，可直接改产品代码 + dev 包真机看。
4. **悬浮条形态（方案①）**：现有「播放自动折叠成 42px 小条」演进为**折叠小条改悬浮 overlay——脱离文档流、不占 viewer 高度**；不做播放中完全隐藏（方案②）与 N 秒自动收成胶囊（方案③），真机若需再调。
5. **slur 独立成批**：P3 与 P2 缩放**不打包**，根因 / 验收口径独立；P3 根因分析可与 P1/P2 并行，修复独立提交、独立 dev 包。
6. **批次顺序与节奏**：P0 → P1 → P2 → P3（P3 根因分析可提前并行）；每批独立 dev 包 + 用户本人真机验收 + 立即推 dev，不攒批量；双轨横屏左右分栏（A 左 B 右）为远期可选，本专项不做。
7. **谱来源**：双轨几何基线用仓库内多轨 fixture（`gp-lite/engine/tests/fixtures/gp/real/guitarpro8__layout-configuration-multi-track-all.gp`、`gp-lite/engine/tests/fixtures/gp/synthetic/m18-dual.gp`）；《难忘的一天》19/20 小节 slur 复现需用户提供谱文件，或在真机 / 已加载该谱的浏览器中复测（仓库不含该用户谱）。

## 技术落点

> 行号为 2026-12-17 dev HEAD `a3f4677` 起点（仅文档提交，代码树同 `12a1e17`），执行时以当前文件为准；改动遵循 `docs/Standard/UI_DESIGN_SPEC.md`（4px 网格、token、热区、深 / 浅双主题）与 `TAB_RENDER_SPEC.md`。

### 横屏 chrome 与视口结构（P0/P1）

- **`gp-lite/engine/pages/player.template.html`**
  - 横屏媒体查询 `@media (orientation: landscape) and (max-height: 520px)` 约 L1197–1248：现含 shell 挖孔 / 安全区避让（`--cutout-left/right`、`--shell-top-pad`、`--shell-pad-x:8px`）、`#topbar{min-height:44px}` L1218、`.meta{min-height:22px; padding:10px…; margin:-10px 0 -6px}` L1219–1224、`.toolbar` 紧凑 L1230–1234、`.viewer{margin-top:4px}` L1240；P1 在此改悬浮 / 让位。
  - `.viewer` L989（`position:relative; flex:1 1 auto; min-height:0; overflow:hidden`）；`#stage` L999（`position:absolute; inset:0; overflow:auto; overscroll-behavior:contain`）；`#spacer` L1014 撑开窗口化渲染滚动高度。
  - 结构节点：`#topbar` L1253（返回 `#app-back`、标题 `#title`、`#more`）、`.meta#meta` L1262（`#track-choice`、`#pair-mix`、`#meta-bpm` 等）、`.toolbar#transport` L1274（`#play` / `#restart` / `#transport-toggle` L1282 / `.check` / `.seg` / `.pick` / `#speed-presets` L1309）；隐藏文件输入 `#file` L1259。
  - 折叠样式 L281–292：`body.transport-collapsed #transport{min-height:42px; padding:4px 8px; flex-wrap:nowrap}`，隐藏 `.check/.seg/.pick/.control/.tool-break`，保留 `#play/#restart/#transport-toggle`；`#transport-toggle` 默认 `display:none`、折叠时显示。
  - JS：`setTransportCollapsed(collapsed)` L1958（切 body class + `aria-expanded`）；播放开始折叠 L4321–4323（`setBackVisible(false)` + `setTransportCollapsed(true)`，预备拍前）；播放结束展开 L4197–4198；切 tab/chordpro 模式展开 L4388–4389 / L4930–4931；toggle 点击展开 L2008–2010；折叠态点控制条空白展开 L2012–2015（点 `#play/#restart/#transport-toggle` 不展开）。
  - 方向 / 横屏：`gp-lite/engine/proto/practice-orientation.js`（`PRACTICE_ORIENTATION` / `setPracticeOrientation`），模板内 `orientationSession` L1734、调试导出 `orientation` L5564（含 `matchMedia('(orientation: landscape)')` L5567）。

### 双轨布局与视口跟随（P0/P2）

- **`gp-lite/engine/proto/tab-layout.js`**：`layoutTabPair(score, options)` L150（A/B 共用小节列宽、同一组 system 高度节奏，注释 L148）；`pairHeader` L242、`laneGap=10` L243、`pairGap=18` L244；laneA/laneB 的 y 累加 L259 / L268；整对 height L273–275。P2 紧凑度量改这两个常量与技术行 / 歌词间距。
- **`gp-lite/engine/pages/player.template.html`**：`currentWidth()` L2214；双轨渲染调用约 L4373 `layoutTabPair(fullScore,{ width, showChordDiagrams:true, trackIndexes:[0,1] })`（`layoutTabPair` 自 L1390 import）。
- **`gp-lite/engine/proto/score-viewport.js`**：纯几何滚动 / 跟随，**当前无 scale/zoom**。`visibleSystemRange` L6、`maxScrollTop` L63、`followScrollTop` L92（`FOLLOW_EDGE_TOP=0.18` / `BOTTOM=0.82` / `TARGET_RATIO=1/3`）、`spanForSystem` L111（按 `pairIndex` 聚合双轨整对 systems）、`followScrollTopForSpan` L145（整对居中公式 L152–153：`centered = state.top - max(0,(view-spanHeight)/2)` 再 clamp 到 `maxScrollTop`）。P2 引入缩放时需在此层补 scale 后的几何 / 锚点换算，或在渲染层 transform 并同步 `#spacer` 高度（选型在 lab 原型对比后定）。

### slur 连音线（P3）

- **`gp-lite/engine/proto/tab-render-svg.js`**：现有 `drawGraceSlur`（装饰音连音弧，调用 L1208 / L1445）、`legatoMatch`（h/p 技巧连音配对 L1192–1208）属装饰音 / 技巧弧；**普通 slur 主弧绘制函数待 P3 定位**（结合 `TAB_RENDER_SPEC.md` 连音弧章节）。
- **`gp-lite/engine/proto/gpif.js`**：slur / 连音线数据解析（导入层）。
- **`gp-lite/engine/proto/tab-layout.js`**：slur 上方预留空间 / 避让（与三连音括号占高 L37 同类的头部预留，需核对是否为拥挤时不绘制的根因）。
- **回归测试**：`gp-lite/engine/tests/sheet-b2.test.mjs`、`sheet-b5.test.mjs`、`sheet-e2e.test.mjs`、`tab-render-tuplet.test.mjs`（P3 补 slur 专用用例）。

### 规范与构建

- 规范同步：`docs/Standard/TAB_RENDER_SPEC.md`（播放跟随 / 视口 / 双轨整对居中 / 连音弧）、`docs/Standard/UI_DESIGN_SPEC.md`（播放页横屏例外、chrome 悬浮与热区）、`docs/Standard/TAB_MARKING_SPEC.md`（连音线标记口径）。
- 改 `player.template.html` 后必须 `npm run build:gp-lite` 重建 `gp-lite/player.html`（当前 706,848 字节，随模板提交，**不手改产物**）；提交前 `npm run check` + `npm test`（当前基线 254/254，以实际运行为准）。
- **P0 探针**：放 `%TEMP%\guitarshell\player-landscape-t0\`（不进项目、不入库）；复用 `scripts/regress-ui-cdp.mjs` 头注释 L10–16 的 CDP 连接模式（仓库根起 `python -m http.server 8123`，Edge `--headless=new --remote-debugging-port=9422 --user-data-dir=%TEMP%\guitarshell\player-landscape-edge`）；用 `Emulation.setDeviceMetricsOverride` 模拟横屏（如 852×393，命中 `max-height:520px`），`DOM.setFileInputFiles` 给 `#file` 喂 fixture 并触发 change，`Runtime.evaluate` 量盒模型 / 滚动 / slur 节点，`Page.captureScreenshot` 存临时目录。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\player-landscape-t0\`，任务结束整目录删除；**在项目目录内新建文件或目录前先报绝对路径**（含 `lab/` 原型）；测试夹具只放 `gp-lite/engine/tests/fixtures/gp/`。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，均不手改；`lab/` 为本地试验目录（原型 / 试验页 / 临时验证脚本），已 `.gitignore`、不入库，**长期保留绝不清理**。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；触及横屏断点、主题 token、原生壳、手势、布局 / 数据或单组失败时升级到两组；谱面相关按真机宽度 `393dp` 出样张，不用窄画布判断观感（见 `TAB_RENDER_SPEC.md` §7）。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `npm test`（统一跑 `gp-lite/engine/tests` 与 `tests` 下全部 Node 单测，基线数以实际运行为准）必须通过；用户可见代码改动同批写 `CHANGELOG.md` 的 `[Unreleased]`（纯文档 / 探针提交不写）。
- P1/P2/P3 各自独立打 dev 包交用户真机验收；P2 先 lab 原型拍板；全部完成后按 VERSIONING 锁定版本，发布当轮归档本档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.10-dev-player-landscape.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`，并同步 TASK.md §4 与 CHANGELOG。
- 只在用户明确要求时出 dev 包；未经用户本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
