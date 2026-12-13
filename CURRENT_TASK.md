# CURRENT_TASK-0.3.5-dev-theme-accept-fixes

- **状态**：**2026-12-13 晚立项建档（承接配色专项真机验收后的 5 项遗留）；F1 设置按钮字体统一（`07739b0`）、F2 品牌 logo 回退（`baf888c`）、F3 开始/停止按钮居中（`f92615d`）、F4 外观色板胶囊双色 + palette 存档/B1 同步（代码 `7cdaf3f`，palette 本地 docs 不入库）、F5 标签扁条化（`64210ed`）均已完成并推 dev，仅剩 F6 全量回归 + dev 包交用户本人真机复验**。F1–F6 见下表，完整验收证据随执行记入后文「执行记录」；目标 `0.3.6`（构建前锁定、不预占），与 `0.3.5-dev-ui-unify-dial-sound`、`0.3.5-dev-theme-wood-b1-shell` 两档合并发布；未真机复验通过 + 当轮明确「发布」不推 main / 不打 tag / 不建 Release。
- **基线**：`0.3.5` / `versionCode 156`（2026-12-12 已发布，tag `v0.3.5`，Release `479598492`）；当前 dev 包 `GuitarShell-dev-20261213-2125-6012562.apk`（code156，用户已真机验收配色档主体通过）。
- **目标版本**：`0.3.6`（默认末位 +1，**构建前锁定、不预占**；若范围再变按 VERSIONING.md 决定是否进 0.4.x）。
- **版本范围**：本档 F1–F6 + 已归档的 `0.3.5-dev-ui-unify-dial-sound`、`0.3.5-dev-theme-wood-b1-shell` 两档 dev 改动，统一随 0.3.6 发布；Release Note 以 `0.3.5` 为基线、按「新增 / 修复 / 变更」三段覆盖三阶段。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-theme-wood-b1-shell.md](docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-theme-wood-b1-shell.md)（2026-12-13 晚按规则 15 归档，`docs/` 本地不入库；其前一档 `0.3.5-dev-ui-unify-dial-sound` 同目录）。
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 / 6 节、配色档归档（含附录 A 完整 B1 色值与任务 2 对比度实测）、2026-12-13 晚用户真机验收反馈（包 `2125-6012562`）。

> 本档只修真机验收遗留的 5 项 UI / 资产反馈（F1–F5）并完成回归发布（F6）；播放 / 音频 / 双轨 / 谱面渲染算法 / 原生壳不在本档，横屏双轨专项仍在 [TASK.md](TASK.md) §4 单独待立项、不并入。

## 本档目标

把配色专项真机验收后用户逐条拍板的 5 项遗留收掉：① 节拍器 / 调音器底部「设置」按钮字体统一（含切换 Tab 时字体明显跳变的排查）；② 深 / 浅品牌 logo 色回退 v0.3.5 旧值，并立「品牌 logo 色不随主题 token 改」口径；③ 节拍器「开始 / 停止」按钮文字视觉居中；④ 设置-外观色板改胶囊状、仅留背景 + 主色两色，palette 旧版整体存档并把根目录 palette 同步到 B1；⑤ 乐谱库顶部筛选标签由椭圆胶囊改扁条。修完跑升级回归、出 dev 包交用户本人真机复验，通过后随 0.3.6 与前两档合并发布。

**推进顺序**：F2 是已拍板的回归修复（色值确定，可直接改 + 同步 gp-lite 模板）；F1 / F3 / F5 属组件样式微调，先 CDP 实测或出深 / 浅截图拍板数值再定稿；F4 分 settings.js 色板（代码）与 palette 本地资产（docs，不入库）两条线；F6 最后统一回归出包。每完成一个任务立即提交并推 `dev`，不攒批量；F4 / F5 已出候选板并由用户拍板 A（F4 胶囊双色高 36、F5 扁条 32）后落地；未真机复验通过不发正式版。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| F1 | 节拍器 / 调音器底部「设置」按钮字体统一（排查切 Tab 字体跳变） | P1 | 两 Tab 齿轮「设置」按钮字体规格一致，切换 Tab 无字体变化 | CDP 实测两按钮及 `:host` 的 font-family / weight / size / letter-spacing 并统一；深 / 浅截图两按钮视觉一致、切 Tab 无跳变 | 已完成（`07739b0`） |
| F2 | 品牌 logo 深 / 浅色回退 v0.3.5（含 gp-lite 同步、保护口径） | P0 | 顶部 logo 恢复 v0.3.5 深 / 浅品牌色，确立品牌色不随 token 改 | 深 / 浅 header logo 计算色与 v0.3.5 一致（深 `#131216/#B0763F/#FBEACE`，浅 `#FFFFFF/#A46B40/#FBEACE`）；gp-lite player 同步重建；其余 token 不变 | 已完成（`baf888c`） |
| F3 | 节拍器「开始 / 停止」按钮文字居中 | P1 | 消除文字左偏，开始 / 停止两态均视觉居中 | 去手写空格 + flex 居中 + 负 margin 抵消字距尾距；CDP 墨迹中心与按钮中心偏差 0，深 / 浅 + 320 截图无左偏 | 已完成（`f92615d`） |
| F4 | 外观色板改胶囊双色 + palette 旧版存档 / B1 同步 | P1 | 色板仅背景 + 主色两色胶囊；palette 旧档存档、新档换 B1 色值版式不动 | 两色板为胶囊双色（深 `#171108/#C98F4E`、浅 `#F4F1EA/#5E4032`）；旧 5 文件在 `archive-v0.3.5-legacy/`，新 HTML / PNG / guide 为 B1 且版式不变 | 已完成（代码 `7cdaf3f`；palette 本地 docs） |
| F5 | 乐谱库顶部筛选标签扁条化 | P2 | 标签由椭圆改扁条胶囊，触控热区不缩水 | 高约 32px / 13px / 两端全弧 999px，伪元素扩热区约 44px；深 / 浅截图拍板，320 宽不溢出；谱卡 badge 与标签弹层不动 | 已完成（`64210ed`） |
| F6 | 全量回归 + dev 包真机复验 + 0.3.6 合并发布口径 | P0 | 回归全绿、出 dev 包交用户本人复验 5 项，通过后随 0.3.6 发布 | check + 253 单测 + 深 / 浅×四 Tab + 320 + 谱面 393dp 全过；dev 包交付、用户真机复验 5 项通过；未当轮明确「发布」不推 main / tag / Release | 待开始 |

> 规则：一行一个可独立验收的任务；「验收」列只写一两句可观察现象或关键断言，完整验收标准原文、CDP 断言与数值、对比度 / 色值数据、截图清单、踩坑细节、真机验收结论一律放表后「执行记录」；「状态」列只写简短结论 + 提交 hash，不塞长文。

## 已定口径

1. **（2026-12-13 晚，立项来源）** 本档承接配色专项 `0.3.5-dev-theme-wood-b1-shell` 真机验收（包 `2125-6012562`，主体通过）后的 5 项遗留反馈 F1–F5；只做这 5 项 + F6 回归发布，不扩范围，不碰播放 / 音频 / 数据逻辑。
2. **（品牌 logo 保护，用户拍板）** `--brand-tile` / `--brand-mark` / `--brand-cream` 为品牌资产，**不纳入主题 token 换色范围**；深 / 浅分别锁定 v0.3.5 旧值（深 `#131216 / #B0763F / #FBEACE`，浅 `#FFFFFF / #A46B40 / #FBEACE`），后续主题迭代不得改动，除非用户明确要求换品牌；gp-lite 播放页同名副本随源模板同步。
3. **（F1 设置按钮，用户线索）** 用户明确「切换两个 Tab，底部齿轮 + 设置按钮这个地方明显会有变化」，根因优先怀疑两组件字体族 / 结构差异（节拍器裸文本 vs 调音器 `<span>`、图标 14 vs 15、节拍器未显式 `font-family`）；F1 先 CDP 实测 computed 字体再定统一方式，**不预设把节拍器单独加粗到 800**（两按钮代码字重同为 700，以实测为准；若都 700 仍显细，两按钮一起评估）。**已实测收口（`07739b0`）：根因是节拍器按钮未声明 font-family 命中 UA 默认 Arial，非字重差异，故不加粗，改为继承全局字体栈并对齐结构，详见执行记录 F1。**
4. **（F3 开始按钮，用户拍板）** 去掉「开 始 / 停 止」手写空格，按钮改 inline-flex 居中、文字包 `<span>` 并加 `margin-right:-5px` 抵消 `letter-spacing:5px` 的末字尾距；开始 / 停止两态统一；不碰播放 onclick 逻辑。
5. **（F4 色板形态，用户拍板）** 外观色板改胶囊状（`border-radius:999px`）、仅 2 个色块＝背景 `bg0` + 主色 `primary`，去掉低频成功绿（及 accent / heading 等多余色）；保留 `--line-strong` 边框以区分浅色背景段；两段比例与高度在修复时出截图拍板。
6. **（F4 palette 存档，用户拍板）** 旧 palette 5 个文件整体移入 `docs/Standard/palette/archive-v0.3.5-legacy/`（留作以后当新 UI 外观参考）；根目录 2 个 palette HTML **只换 B1 色值、版式不动**，Edge headless 重导 2 张 1200×1040 PNG，重写 `palette-guide.md`；`docs/` 整个 gitignore、仅本地，`settings.js` 色板代码随 dev 提交。
7. **（F5 标签形态，用户拍板）** 乐谱库顶部筛选 `.tag-chip` 扁条化：高约 32px、字号 13px、`padding:0 14–16px`、`border-radius:999px` 保持两端全弧（扁后成条状胶囊而非椭圆）、`gap` 6→8 可选，`::before` 伪元素外扩热区至约 44px；只改顶部筛选标签，不动谱卡 `.tag-badge` 与标签弹层 `.quick-tag` / `.tag-mode-btn`；具体数值先出深 / 浅截图拍板再定稿。
8. **（版本与合并发布）** 本档与 `0.3.5-dev-ui-unify-dial-sound`、`0.3.5-dev-theme-wood-b1-shell` 同属 0.3.5 稳定版后 dev 累积，统一随目标 `0.3.6`（构建前锁定、不预占）发布；Release Note 以 `0.3.5` 为基线、按「新增 / 修复 / 变更」三段覆盖三阶段，标题 `v0.3.6` 无副标题，不放验收情况 / 测试结果 / APK 校验信息；未真机复验通过 + 当轮明确「发布」不推 main / tag / Release。
9. **（流程与文档规范）** 验证件 / 截图先拍板再改主代码；每完成一个任务立即提交并推 `dev`，不攒批量；任务表保持精简，完整证据放表后「执行记录」（2026-12-13 用户明确纠正，见长期偏好 `p1_ARDGi7NGh-U`）；真机测试前后明确告知接管 / 交还，助手 ADB 验收不算用户真机验收。

## 技术落点

**F1（设置按钮字体统一）——已完成，见执行记录 F1（`07739b0`）**

- `js/components/metronome.js`：`.bottom-settings` 约 L101（14px / 700 / letter-spacing .6px / gap 4 / flex-row；共享 L98 72×44 / radius14 / flex-column），HTML 约 L380 为图标 `${icon('settings',14)}` + **裸文本「设置」无 span**；Shadow DOM 约 L531 / L604。
- `js/components/tuner.js`：`.settings-btn` 约 L144（14px / 700 / .6px / 显式 `font-family:inherit` / inline-flex），HTML 约 L317–318 为图标 15 + `<span>设置</span>`；Shadow DOM 约 L429。
- 先 CDP 量两按钮及各自 `:host` 的 `font-family / font-weight / font-size / letter-spacing` 与文字 Range 包围盒，定位「切 Tab 字体跳变」根因（字体族继承差异 / 裸文本与 span 结构差异 / 图标尺寸），再统一：建议文字都包 span、图标同尺寸、显式继承同一字体族、字重字距一致；改动严格限定在这两个按钮（或抽共享类），不扩散到其他组件。

**F2（品牌 logo 回退）——已完成，见执行记录 F2（`baf888c`）**

- `css/layout.css`：深色块约 L35–37、浅色块约 L125–127 的 `--brand-tile / --brand-mark / --brand-cream` 恢复 v0.3.5 值（见附录 A.1）。
- 构建链（2026-12-13 核实，纠正旧档误记路径）：模板实为 `gp-lite/engine/pages/player.template.html`（另有 `editor.template.html`），**模板内不含任何 `--brand-` 硬编码**；`gp-lite/engine/proto/build-player.mjs` 从项目根 `css/layout.css` 用 `extractBlock()` 抽取 `:root, html[data-theme="deep"]` 与 `html[data-theme="light"]` 两块、替换模板 `/*__TOKENS__*/` 生成 `gp-lite/player.html`（色值唯一来源是 layout.css）。故只改 layout.css 后执行 `npm run build:gp-lite`（= build-player + build-editor）重建产物，**不手改 player.html**；editor.html 不含 brand，重建后无 diff。
- `lab/audio-lab.html` 本就是旧品牌值、不动；`index.html:40` 顶部内联 SVG `.brand-mark` 仅引用变量、结构不改。
- 关于页 logo 是图片（`js/components/settings.js` 约 L354 `icon-gShell-192.png` / `icon-gShell-light-192.png`，由 `js/services/app/theme.js` 约 L22–25 / L70–74 `syncThemeImages` 切换），本档未改、不在 F2。
- 本地 docs：`docs/Standard/BRAND.md` §3.1 与 `palette-guide.md` 记录「品牌色不随主题 token 改」口径（docs 不入库），随 F4 本地 docs 线一并补。

**F3（开始 / 停止居中）——已完成，见执行记录 F3（`f92615d`）**

- `js/components/metronome.js`：`.play-in-knob` 约 L93（`padding:0 28px;min-width:140px;height:46px;border-radius:16px;font-size:16px;font-weight:700;letter-spacing:5px`，无 flex，靠 UA text-align:center）；HTML 约 L372 `>开 始</button>`（手写空格）；JS 约 L900 reset 为 `'开 始'`、约 L1752 running 为 `'停 止'`。
- 改三处文案去空格 + 按钮 flex 居中 + 文字 span 负 margin 抵消尾距；不碰约 L2168 的 onclick 播放逻辑；开始 / 停止两态与 320 宽都要验证不溢出、按钮宽度不跳。

**F4（色板胶囊 + palette 存档同步）——已完成，见执行记录 F4（代码 `7cdaf3f`；palette 本地 docs）**

- `js/components/settings.js`：`THEME_OPTIONS` 约 L26–28（deep「深夜琴房」/ light「暖纸日光」）、模板 `.swatch` 约 L32–34（现 4 个 `<i>`）、样式约 L186–212（`.swatch{height:42px;border-radius:9px;display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line-strong)}`，8 个硬编码旧色：深 `#121110/#B87B4C/#F3E8D6/#6B8E23`、浅 `#F3EDE3/#8F552C/#FCF8F1/#C7863F`）。
- 模板改 2 个 `<i>`（背景 bg0 + 主色 primary），样式改胶囊（`border-radius:999px`、两列两段、保留 `--line-strong` 边框），深 / 浅色值见附录 A.2；两段比例与高度截图拍板。
- palette 资产（本地 docs）：`docs/Standard/palette/` 现有 5 文件 `guitarshell-palette.html` / `.png`（深 1200×1040）、`guitarshell-palette-light.html` / `.png`（浅）、`palette-guide.md`；新建 `archive-v0.3.5-legacy/` 把 5 文件整体移入（同目录相对引用保持有效）；根目录 2 个 HTML 只换 B1 色值、版式不动，Edge headless 重导 2 张 1200×1040 PNG，重写 guide（B1 色值 / 派生 / Android 映射 / 对比度，对比度可复用配色档执行记录任务 2 实测）；核对 `docs/Standard/BRAND.md` §3.1。

**F5（筛选标签扁条化）——已完成，见执行记录 F5（`64210ed`）**

- `js/components/sheet-reader.js`：`.tag-bar` 约 L153（gap 6 横滑）、`.tag-chip` 约 L155（现 `height/min-height:44px;padding:0 12px;border-radius:999px;font-size:14px`）、`.tag-chip.active` 约 L156；渲染约 L1427–1430。
- 改尺寸（建议高 32px / 13px / padding 0 14–16px / radius 999px / gap 8px）+ `::before` 伪元素外扩热区至约 44px；不动 `.tag-badge` 约 L194、`.quick-tag` 约 L407、`.tag-mode-btn` 约 L409；先出深 / 浅截图拍板数值，再改主代码。

**F6（回归与发布）**

- 回归脚本复用 `%TEMP%\guitarshell\theme-wood-b1\`（`verify-shell.mjs` 端口 9422 / `verify-tabbar.mjs` 9423 / `verify-score-tokens.mjs` 29406，各自 spawn Edge + CDP + 独立 profile；`shots\` 目录）；本档新增 `%TEMP%\guitarshell\theme-accept-fixes\`（`diag-f1-f2.mjs` 端口 9424、`verify-f1.mjs` 端口 9425，截图在 `shots\`）；8123 静态服务（node serve 项目根 no-store，PID 13912，失效用 `%TEMP%\guitarshell\ui-unify-dial\serve.mjs` 重启）；Edge 路径 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`。
- 单测基线 **253**；`npm run check`（46 个 JS、SW 一致、dist 规范）；dev 包 `npm run apk:dev`（versionName `0.3.5-dev.<MMDD-HHMM>` / code156，release 同证书可 `adb install -r` 覆盖保数据）；真机 `ca14b16`（小米 23049RAD8C / Android 13 / marble），adb `I:\Tools\android-sdk\platform-tools\adb.exe`。

## 风险与回退

- **F2 品牌色回退**：属用户明确要求的回归修复；深 / 浅旧 brand 色与 B1 新背景（深 `#171108`）并置观感可能略异，但以用户拍板为准；回退即恢复变量（可按配色档任务 2 对 `--brand-*` 的改动 git revert）。
- **F1 字体统一**：若涉及字体族继承，严格限定在两个设置按钮（或抽共享类），不扩散到其他组件；先 CDP 定位再改，避免盲改字重导致两按钮一起变粗。**已落地（`07739b0`）：仅改 metronome 设置按钮，未动其他按钮。**
- **F3 居中**：负 margin 抵消尾距需在开始 / 停止两态、深 / 浅、320 宽都验证不溢出、按钮宽度不跳；`min-width:140px` 保持。
- **F4 色板与 palette**：`settings.js` 色板改动随代码提交、可 git 回退；palette 是 docs 本地资产（gitignore），存档 / 重导不影响构建；旧 palette 整体移入同一子目录，HTML 间相对引用仍有效，即便失效也只影响存档浏览、不影响 App。
- **F5 标签扁化**：触控热区靠伪元素补足，需 CDP / 真机确认点击热区与横滑不冲突；320 宽标签横滑不溢出。
- **合并发布口径**：0.3.6 含三阶段，CHANGELOG / Release Note 不能只写本档；发布前确认三阶段提交都在 `dev` 历史、装机包为最新，避免漏带前两档改动。
- 本档全部为 UI / 资产 / 文档改动，无播放 / 音频 / 数据 / 原生壳逻辑变更（F2 仅 CSS 变量 + gp-lite 重建，F1 仅组件样式 / 模板字符串，F4 仅设置页样式 + 本地 docs），回退成本低。

## 边界

- **发布硬门槛（最高优先级，沿用 TASK.md §6.1）**：
  1. 「打包正式版」只等于出包 + 把 APK 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把包装到真机实测；助手 adb 安装、截图、日志、CDP 自动化都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：动真机前必须先明确告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- **不碰**：播放 / 音频 / 双轨 / 谱面渲染算法 / 原生壳（本档无原生改动）；不做标签弹层 `.quick-tag` 与谱卡 `.tag-badge` 的形状统一（除非用户后续要求）；不重构设置页其他部分、不新增主题；palette 只同步色值 / 存档，不改 HTML 版式；不提前发布 0.3.6，未真机复验通过保持 dev 版号。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\theme-accept-fixes\`（可复用 `theme-wood-b1\` 目录），阶段末清理并停 8123 服务；`dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，`lab/audio-lab.html` 由 `npm run build:audio-lab` 生成，均不手改。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；**本档触及 token（F2 brand）、组件样式（F1 / F3 / F5）、设置页（F4）**，升级到深 + 浅 × 四 Tab（含设置弹层 / 外观色板 / 节拍器 / 调音器 / 乐谱筛选）+ 320 宽边界，谱面相关按真机宽度 `393dp` 出样张，不用窄画布判断观感。
- 提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（当前基线 **253 项**）必须通过。
- 每完成一个任务立即推 `dev`，不攒批量；只在用户明确要求时出 dev 包；未经用户本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- **0.3.6 合并发布**：发布时 CHANGELOG `[Unreleased]` 与 GitHub Release Note 以 `0.3.5` 为基线，按「新增 / 修复 / 变更」三段覆盖 `0.3.5-dev-ui-unify-dial-sound`（任务 1–6 + 三修复）、`0.3.5-dev-theme-wood-b1-shell`（任务 1–7）与本档（F1–F6）；Release 标题统一 `vX.Y.Z`（如 `v0.3.6`），不加副标题或描述，note 不放验收情况、测试结果或 APK 校验信息；GitHub 操作固定走 API、网页用 Edge。

## 执行记录（F1–F6 验收证据）

> 随任务完成追加：每个任务一个 `### 任务 Fx` 小节，写完整验收标准原文、CDP 断言与数值、对比度 / 色值数据、截图清单、踩坑细节、真机验收结论；任务表只留摘要与 hash。

### 任务 F1：节拍器 / 调音器底部「设置」按钮字体统一（代码 `07739b0`）

- **根因（CDP 实测，脚本 `diag-f1-f2.mjs`，端口 9424，360×900 / DSF2）**：节拍器 `.bottom-settings`（`js/components/metronome.js` L101）只声明 `font-size / font-weight / letter-spacing`，**未声明 `font-family`**，命中 Chromium 对 `<button>` 的 UA 默认字体（computed `Arial`，UA 默认 `padding:1px 6px`）；调音器 `.settings-btn`（`js/components/tuner.js` L144）显式 `font-family:inherit` + `padding:0`，继承 `:host`（tuner.js L63）的全局中文字体栈。两按钮字重同为 **700**、字号 14px、字距 .6px，**并非节拍器更细，故不采用「单独加粗到 800」**；真实差异在字体族（Arial vs 全局栈）、结构（裸文本节点带前导空格 vs `<span>`）、图标（14 vs 15）、padding（UA `1px 6px` vs 0），使中文回退字体的行高 / 基线 / 包围盒不同（修复前节拍器文字盒 h16、中心比按钮中心低约 1px；调音器 h19、精确居中），切 Tab 时观感跳变。
- **改动（仅 `metronome.js` 两处，严格限定设置按钮，不扩散到 TAP / 播放 / 步进等其他按钮）**：① L101 `.bottom-settings` 补 `font-family:inherit; padding:0;`，并新增 `.bottom-settings span { white-space:nowrap; }`；② L380 HTML 由 `${icon('settings', 14)} 设置`（图标 14 + 裸文本 + 前导空格）改为 `${icon('settings', 15)}<span>设置</span>`（图标 15 + span 包裹、去空格），与 tuner L317–318 结构对齐。
- **CDP 复测（`verify-f1.mjs`，端口 9425，深 / 浅 × 两 Tab）14 项断言全 PASS**：修复后两按钮 computed 完全一致——`fontFamily` 均为 `"PingFang SC", "Microsoft YaHei", "Segoe UI", -apple-system, sans-serif`、`fontWeight 700 / fontSize 14px / letterSpacing 0.6px / padding 0px`；图标均 15×15；文字 span 均 29.2×19、中心 (61.5, 774.2)；内容整体居中 `dx=-0.01 / dy=0`；外框同为 x16 y752.2、72×44、中心 (52, 774.2)。
- **截图（`%TEMP%\guitarshell\theme-accept-fixes\shots\`）**：`f1v-deep-metronome-bottom.png`、`f1v-deep-tuner-bottom.png`、`f1v-light-metronome-bottom.png`、`f1v-light-tuner-bottom.png`（另各有 `-full.png` 整页）；目检深 / 浅两主题下两按钮外观一致（齿轮大小、字重、位置、描边、底色统一），无换行 / 溢出 / 偏移。
- **门禁 / 提交**：`npm run check` 通过（v0.3.5，46 JS，SW 一致，工作区检查通过）；代码提交 `07739b0`（1 file changed, 3 insertions, 2 deletions）已推 origin/dev，首次 push 即成功。
- **遗留观察（不在本任务范围，仅记录）**：metronome 组件内 `.tap-btn` / `.play-in-knob` / `.knob-step` / `.knob-num` 等其他按钮同样未显式声明 `font-family`、仍走 UA 默认字体；用户本次只反馈「设置」按钮，故未一并改动；若后续要做整个节拍器组件字体统一可另开任务（F3 仅处理播放按钮居中，不涉字体族）。

### 任务 F2：品牌 logo 深 / 浅回退 v0.3.5（代码 `baf888c`）

- **改动**：`css/layout.css` 深块 3 个 brand 变量回退（`--brand-tile #1A1206→#131216`、`--brand-mark #C98F4E→#B0763F`、`--brand-cream #F7EBD2→#FBEACE`）；浅块 2 个（`--brand-mark #5E4032→#A46B40`、`--brand-cream #FFFDF9→#FBEACE`；浅 `--brand-tile #FFFFFF` 本就不变）。`npm run build:gp-lite` 重建 `gp-lite/player.html` 同步，numstat 各 5/5、diff 仅两个 brand hunk、无行尾漂移（git autocrlf 的 LF→CRLF warning 为常规提示）；`gp-lite/editor.html` 不含 brand，重建后无 diff。
- **CDP 运行时验证（`diag-f1-f2.mjs`，端口 9424，360×900 / DSF2；探针 `color:var(--brand-*)` 读 computed rgb）深 / 浅三项全部 PASS**：深 `rgb(19,18,22) / rgb(176,118,63) / rgb(251,234,206)`，浅 `rgb(255,255,255) / rgb(164,107,64) / rgb(251,234,206)`，与 v0.3.5 一致；header 截图 `shots/f2-deep-header.png`、`shots/f2-light-header.png` 目检 logo 已回退（深：近黑 tile + 古铜金 G + 米黄弧线；浅：白 tile + 古铜金 G + 米黄弧线）。
- **门禁 / 提交**：`npm run check` 通过（v0.3.5，46 JS，SW 一致），pre-commit 工作区检查通过；代码提交 `baf888c`（2 files changed, 10 insertions, 10 deletions）已推 origin/dev（首次 push 遇 GitHub HTTP 502 / RPC failed，重试第二次成功）。
- **口径落地**：`--brand-tile / --brand-mark / --brand-cream` 为品牌资产，深 / 浅分别锁定 v0.3.5 旧值，不纳入主题 token 换色（已定口径 2）；本地 `docs/Standard/BRAND.md` §3.1 与 `palette-guide.md` 的品牌保护说明随 F4 本地 docs 线一并补（docs 不入库）。
- **踩坑（构建链）**：旧档技术落点误记模板路径 `gp-lite/player.template.html`（不存在）；真实模板在 `gp-lite/engine/pages/player.template.html`（另有 `editor.template.html`）且**不含任何 `--brand-` 硬编码**，brand 由 `gp-lite/engine/proto/build-player.mjs` 从项目根 `css/layout.css` 抽取注入，故只改 layout.css 再 `npm run build:gp-lite`，勿手改 player.html 产物（该产物入库，重建后的真实变化须提交）。

### 任务 F3：节拍器「开始 / 停止」按钮文字居中（代码 `f92615d`）

- **问题与根因**：用户真机反馈开始按钮文字「开始」疑似左偏。旧实现 `.play-in-knob`（`js/components/metronome.js` L93）无 flex，靠 UA `text-align:center`，文案为手写空格 `开 始`（原 L373），且 `letter-spacing:5px` 在**每个字符后（含末字后）**都加间距，末字后多出的 5px 空白使整段文字视觉重心左移；手写空格宽度又与字距叠加，两字间距不均。
- **改动（仅 `metronome.js`，1 file changed, 6 insertions / 4 deletions，不碰 L2171 `playBtn.onclick` 播放逻辑）**：① `.play-in-knob` 增加 `display:inline-flex;align-items:center;justify-content:center;`，并新增 `.play-in-knob #playBtnLabel{margin-right:-5px;}`（负 margin 抵消末字距，使 flex 居中所基于的 margin-box 与可见墨迹中心重合）；② 按钮文案由 `开 始` 改为 `<span id="playBtnLabel">开始</span>`（去手写空格、文字包 span）；③ 元素缓存区新增 `const playLabel=$('playBtnLabel')`；④ `resetPlayUI`（L903）与启动播放（L1755）两处文案赋值由 `playBtn.textContent` 改为 `playLabel.textContent`（若仍写 `playBtn.textContent` 会删掉 span）；初始 HTML 同步为「开始」。
- **CDP 验证（`verify-f3.mjs`，端口 9427，360×900 深 / 浅 + 320×900 deep，DSF2，真实 `.click()` 切换）全部 PASS**：功能——初始「开始」→点击「停止」且按钮加 `running`（danger 红底白字）→再点恢复「开始」；`display=flex / justify-content=center / align-items=center`；开始 / 停止按钮宽度均 140px 不跳；无横向溢出（360 下按钮 x110、320 下 x90，均水平居中）。几何——按钮中心 360 为 (180,472.39)、320 为 (160,472.39)；span border-box 中心因末字距偏右 2.5（`labelCx=182.5`），但 **margin-box 中心 = 180（`dMarginBoxX=0`）**；字符级 Range 测得「开」`[161.5,182.5]`、「始」`[182.5,203.5]`（每字符 advance 宽 21＝16 字形＋5 字距，末字符右缘含末距），扣除末字距 5 后真实墨迹范围 `[161.5,198.5]`、中心 **180（`dInkX=0`，精确水平居中）**。
- **测量口径踩坑（重要，供后续居中类断言复用）**：首版断言直接用整体 Range / `getClientRects()` 中心，得到 `dInkX=2.5` 误报 FAIL——因 Range 矩形把末字后的 `letter-spacing` 空白计入宽度（span `w=42=2×16+字间 5+末距 5`），其中心停在 border-box 中心 182.5，并非肉眼墨迹中心；正确口径是 **margin-box 中心**（flex 居中基准，`border 中心 +(marginLeft+marginRight)/2`）或**字符级墨迹中心**（首字符 `left` ～ 末字符 `right - letterSpacing`）。垂直 `dInkY=1.5` 为 headless Windows Microsoft YaHei 的行高 / 基线度量（span line-box 本身已由 `align-items:center` 精确居中，`dLabelY=0`），Android 真机为 Noto Sans CJK / 小米字体、度量不同，**不做 headless 专属垂直补偿**，以用户真机目检为准。
- **截图（`%TEMP%\guitarshell\theme-accept-fixes\shots\`，v2 修正了首版截图时序——首版截图在两次点击之后才拍，`stop-btn` 特写误拍成已恢复的开始态；v2 改为每个状态测量后立即截图）**：`f3b-360-deep-start-btn.png` / `f3b-360-deep-stop-btn.png`（红底白字 running 态）/ `f3b-360-deep-stop-full.png`、`f3b-360-light-start-btn.png` / `f3b-360-light-stop-btn.png`、`f3b-320-deep-start-btn.png` / `f3b-320-deep-start-full.png`；目检深主题金棕渐变底配深棕字、浅主题深棕渐变底配米白字，停止态两主题均为 danger 红底配浅色字，两态文字均居中、字距均匀，320 宽无溢出、整页布局正常。
- **门禁 / 提交**：`npm run check` 通过（v0.3.5，46 JS，SW 一致，工作区检查通过）；代码提交 `f92615d`（1 file changed, 6 insertions, 4 deletions）已推 origin/dev，首次 push 成功。
- **遗留**：同 F1 观察，metronome 内 `.tap-btn` / `.play-in-knob` 等其他按钮仍未显式 `font-family`（F3 只解决居中，不涉字体族）；垂直 1.5px 待真机字体复核。

### 任务 F4：外观色板胶囊双色 + palette 旧版存档 / B1 同步（代码 `7cdaf3f`；palette 本地 docs 不入库）

- **用户拍板（候选板 `preview-f4-swatch.png`，F4=A，2026-12-13）**：设置-外观主题色板不要旧 4 段方块，改胶囊状、只保留**背景 `--bg0` + 主色 `--primary`** 两色（成功绿出现频率太低、基本没见过，去掉）；高 36、两段 1:1、`border-radius:999px`、保留 1px `--line-strong` 描边（浅色背景段靠描边与卡片底区分，改色后不糊）。palette 旧 5 文件整体移入新建 `docs/Standard/palette/archive-v0.3.5-legacy/`（留作以后当新 UI 外观参考）；根目录新 HTML **只换 B1 色值、版式不动**，Edge headless 重导 2 张 1200×1040 PNG，重写 `palette-guide.md`，核对 `BRAND.md` §3.1。
- **代码改动（`js/components/settings.js`，提交 `7cdaf3f`）**：模板 L33 由 4 个 `<i>` 改为 2 个（左背景 bg0、右主色 primary）；`.swatch` L197–201 高 42→36、圆角 9px→999px、`grid-template-columns:1fr 1fr`、`overflow:hidden`、保留 `border:1px solid var(--line-strong)`；8 条旧硬编码色删成 4 条 B1（L204–207：深 `#171108`/`#C98F4E`，浅 `#F4F1EA`/`#5E4032`）。同步 `tests/browser/gs_027.py:187` 主题色板高度断言 42→36（F4 胶囊双色）。
- **CDP 验证（`%TEMP%\guitarshell\theme-accept-fixes\verify-f4-f5.mjs` v2，端口 9430，独立 profile，360×900 / DSF2；与 F5 合计 27 项断言全 PASS）**：深 / 浅色板均 h36、w94.5、radius 999、两列等宽、恰 2 个 `<i>`；色块 computed 背景精确为深 `rgb(23,17,8)` / `rgb(201,143,78)`、浅 `rgb(244,241,234)` / `rgb(94,64,50)`；主题卡走真实 `.theme-choice.click()`（`setTheme()` 完整路径，抽屉关闭也可点）切换正确。截图 `shots/f4-deep-appearance.png`、`shots/f4-light-appearance.png` 目检：深底近黑 + 金棕胶囊、浅底米白 + 深棕胶囊，全弧双色在各自背景下清晰可辨。
- **浏览器回归**：`gs_027.py`（端口 9371）**50/50 通过**（含 F4 高 36/36、两列等宽 114.5/115、主题命名不变）。
- **palette 本地资产（`docs/` 被 `.gitignore:62 docs/*` 忽略，不入库）**：旧 5 文件（深 / 浅 HTML+PNG、`palette-guide.md`）整体移入 `archive-v0.3.5-legacy/`；新 `guitarshell-palette.html`（深）/ `guitarshell-palette-light.html`（浅）按 9 卡结构 / 尺寸 / 文案不变、仅换 B1 色值写好（深色 Muted 卡因 B1 `#B39A72` 比旧 `#8A8075` 亮很多，其 role/hex 文字由 `on-dark` 浅字改为 `on-light` 深字 `#241705` 保对比，其余 class 保持旧版）；Edge headless `--headless=new --window-size=1200,1040 --force-device-scale-factor=1 --virtual-time-budget=2500` 重导两张 PNG，System.Drawing 校验均精确 **1200×1040**（73KB / 71KB，与旧版 74/72KB 体量一致），Read 目检 9 卡完整无裁切、标签文字对比清晰。重写 `palette-guide.md`：文件清单（根目录新版 5 文件 + archive 存档说明）、9 角色主 token 对照表、派生 / 文字变量表、Web 与 Android `values`/`values-night` 映射、按相对亮度公式重算的 WCAG 对比度表、使用规则、品牌 logo 不随 token 口径、「改 token 同步 layout.css / BRAND §3.1 / guide 三处」。
- **对比度实测（node 相对亮度公式，B1）**：深色 正文 on 主背景 14.20 / on 面板 13.26、标题 15.86、次要文字 6.95 / 6.49（AA）、强调 on 面板 9.65、主色上字 `#241705` on `#C98F4E` 6.27（AA）、成功上字 4.50、危险上字 4.31（近 AA 下限，仅大字 / 按钮）；浅色 正文 13.86 / 14.97、标题 13.86、次要 5.10 / 5.51（AA）、强调 `#B07E35` on 面板 3.42（仅大字 / 图标 / 焦点，不承载正文）、主色上字 `#FFFDF9` on `#5E4032` 9.16（AAA）、成功 4.83、危险 5.15。
- **BRAND.md 同步（本地 docs）**：§3.1 色值表由旧 token 更新到 B1（暗 primary/accent `#C98F4E`/`#E8B96A`、底色 `#171108`/`#2C2110`、标题/辅助 `#F7EBD2`/`#B39A72`；亮 `#5E4032`/`#B07E35`、底色 `#F4F1EA`/`#FCFAF4`、字 `#262320`/`#6C655B`）；§3.2 新增「品牌色固定，不随主题 token 切换」条（F2 口径：Logo 轨道 G + 奶白蜗牛为固定品牌资产，深 / 浅物料与应用内顶部 Logo 同色，`--brand-*` 仅服务 Logo 资源）。
- **门禁 / 提交**：pre-commit 工作区检查通过（dist 仅 APK/7z、docs 仅 6 张 README 截图、测试未引用 dist）；代码提交 `7cdaf3f`（`js/components/settings.js` + `tests/browser/gs_027.py`）已推 origin/dev，首次 push 成功。palette / BRAND / UI_DESIGN_SPEC 均在 `docs/` 下被 gitignore，仅本地保留。
- **遗留**：`UI_DESIGN_SPEC.md` 正文若干 hex 注释（如 §3.1 头部 `#181512/#F8F2E8`、§5.2 节拍器 `#1E1B18/#121110/#F3EDE3` 等）仍为 B1 重构前旧 token 举例值，属 B1 配色档文档债务、不影响代码（色值以 `css/layout.css` 为准），建议 F6 后或下一阶段统一刷新；本档只同步 F4/F5 直接相关规格（见 F5 记录）。

### 任务 F5：乐谱库顶部筛选标签扁条化（代码 `64210ed`）

- **用户拍板（候选板 `preview-f5-tags.png`，F5=A，2026-12-13）**：标签缩小、扁一点更像条状、两端保持弧状（旧 44px 高太像椭圆）；定稿视觉高 32、字号 13、`padding:0 15px`、`gap:8`、两端全弧 999、非选 500 / 选中 600，`::before` 伪元素把触控热区上下外扩到约 44。
- **代码改动（`js/components/sheet-reader.js`，提交 `64210ed`）**：`.tag-bar` L153 `gap:6→8` 并加 `padding:6px 0`（chip 32 + 上下 padding 12 = 行高 44，与 `.manage-btn` min-height 44 等高、中心对齐不跳）；`.tag-chip` L155 height/min-height 44→32、`padding:0 12→0 15`、font-size 14→13、加 `font-weight:500;position:relative`；`.tag-chip.active` L156 加 `font-weight:600`；新增 `.tag-chip::before{content:'';position:absolute;top:-6px;bottom:-6px;left:0;right:0}`（热区落在 `.tag-bar` 的 6px 纵向 padding 内，不被横滑 `overflow-x:auto` 裁剪；横向不外扩避免首尾溢出）。JS 点击绑定在 L1432–1439，伪元素点击冒泡到 chip，无需改 JS。未动 `.tag-badge`（谱卡角标 L194–200）、`.quick-tag`、`.tag-mode-btn`、`.manage-btn`（仍 min-height 44）。
- **CDP 验证（同 `verify-f4-f5.mjs` v2，27 项断言全 PASS）**：chip h32 / font 13 / padding 0 15 / radius 999 / 非选 500·选中 600；`::before` absolute、top/bottom -6；用 `shadowRoot.elementFromPoint` 测得 chip 上方 3px 与下方 3px 均命中 chip、上方 9px 落到 `.filter-bar`（证明热区边界精确且未被裁剪）；`.tag-bar` 高 44、`.manage-btn` 高 44、**中心差 cyDiff=0**（top 差 6 正是 32 vs 44 居中偏移）；360 与 320 均无页面级横向溢出（320 时 tag-row right=308<320，横滑末尾半 chip 为正常 affordance）。
- **浏览器回归**：`gs_024.py`（端口 9367）首跑仅 1 项 FAIL「书架边距与卡片规格」——核实为**预存测试债务、与 F5 无关**：实际 `.filter-bar` computed padding=`8px 12px 10px`，旧断言 L364 写死 `12px`；该值由 `2eb7107 feat(shell): E 批顶栏三段同色…`（2026-12-12）引入（commit 说明「筛选栏收紧 8/12/10 gap6 让出列表空间」），`UI_DESIGN_SPEC.md:284` 明确记载且 §13 记录 E 批真机验收通过、随 0.3.5 发布。遂同步修正 L364 期望值为 `8px 12px 10px`（check 名加注「为 0.3.5 E 批收紧规格」），并把 F5 两条断言同步：L363 由「search/sort/tag/manage 均 44」改为「search/sort/manage 44、tag chip 视觉 32」；L371 由「顶部对齐 top 差≤1」改为**中心对齐**（tagCenter / manageCenter 取中心、容差≤1，实测 125.0=125.0）。重跑 `gs_024.py` 全绿（exit=0、无 FAIL、宽度 360 通过）。`tests/browser/README.md:154` U2 规格同步为「搜索/排序/管理 44；标签 chip 32 扁条胶囊（13px、全弧、`::before` 热区约 44、与管理钮中心对齐）」。
- **截图（`%TEMP%\guitarshell\theme-accept-fixes\shots\`）**：`f5-deep-filterbar.png`、`f5-light-filterbar.png`（真主题：深 / 浅扁条胶囊 + 右侧管理钮居中）、`f5-320-deep-filterbar.png`（320 横滑裁剪正常、管理钮固定右侧、无页面溢出）；候选板 `preview-f5-tags.png`（A/B/C，用户拍板 A）。
- **UI_DESIGN_SPEC 同步（本地 docs）**：§3.2（L284）与 §5.1（L408）把「筛选 chips 与搜索行同一水平节奏」更新为 F5 口径（chip 视觉 32 / 13px / 全弧 / `::before` 热区约 44 / 与管理钮中心对齐，搜索·排序·管理仍 44）；§3.3 补「外观主题选择」条目记录 F4 胶囊双色规格。
- **门禁 / 提交**：pre-commit 工作区检查通过；代码提交 `64210ed`（`js/components/sheet-reader.js` + `tests/browser/gs_024.py` + `tests/browser/README.md`）已推 origin/dev，首次 push 成功。
- **踩坑（测量口径，供后续复用）**：① Shadow DOM 内命中测试必须用 `shadowRoot.elementFromPoint(x,y)`，`document.elementFromPoint` 跨边界只返回宿主 `GUITAR-SHEET-READER`；② 切主题走真实主题卡 `.click()`（`setTheme()` 完整路径），不要只改 `dataset.theme`（绕过 theme 服务、易被初始化 / 同步覆盖）——v1 曾因直接改 dataset 且 F4 末尾切 light 后 F5 开头未切回，导致 `f5-deep` 实际拍成 light；③ 含 `letter-spacing` 文字居中用 margin-box 中心或字符级墨迹（末字符 right 减 letterSpacing）；④ 状态测量后立即截图，勿在多次点击后才截；⑤ headless Windows 雅黑 1–2px 垂直度量差异不硬补偿，以截图目检 + 真机为准。
- **遗留**：管理钮仍为 44 高、与 32 扁 chip 并排，CDP 中心对齐 cyDiff=0，待 F6 真机目检；320 宽横滑时末尾半 chip 为正常可滑动提示（affordance），非溢出。

（F6 执行记录待全量回归、dev 出包与用户本人真机复验后按小节追加。）

## 附录 A：本档直接用到的色值速查

### A.1 v0.3.5 旧品牌色（F2 回退目标，深 / 浅两套都保留）

| 主题 | `--brand-tile` | `--brand-mark` | `--brand-cream` |
| --- | --- | --- | --- |
| 深 deep | `#131216` | `#B0763F` | `#FBEACE` |
| 浅 light | `#FFFFFF` | `#A46B40` | `#FBEACE` |

来源：v0.3.5 稳定版（可 `git show 55957ec:css/layout.css` 或 tag `v0.3.5` 复核）；深 / 浅旧值本就不同，回退时两套分别恢复，不合并成单一值。

### A.2 外观色板胶囊双色（F4，B1）

| 主题 | 背景 `--bg0` | 主色 `--primary`（on 色） |
| --- | --- | --- |
| 深 deep | `#171108` | `#C98F4E`（on `#241705`） |
| 浅 light | `#F4F1EA` | `#5E4032`（on `#FFFDF9`） |

### A.3 完整 B1 token 与 F5 建议几何

- 完整 B1 token（bg0 / bg1 / surface / line / primary / accent / heading / txt / muted / danger / success 及 `--*-rgb` 派生）以归档档 `docs/archive/0.3.X/CURRENT_TASK-0.3.5-dev-theme-wood-b1-shell.md` 附录 A 与 `css/layout.css` 为准，本档不复制全表。
- F5 标签定稿几何（用户拍板 F5=A，已落地 `64210ed`）：视觉高 32px、字号 13px、`padding:0 15px`、`border-radius:999px`、`gap:8px`、非选 500 / 选中 600；`.tag-bar` 纵向 `padding:6px 0` 撑 44 行高，`::before` 上下外扩 6px 把热区补到约 44，与管理钮中心对齐（实测 cyDiff=0）。
