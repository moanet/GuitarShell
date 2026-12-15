# CURRENT_TASK-0.3.8-dev-stage1-ux-quickfix

- **状态**：**阶段一 1a–1e 已全部完成并经用户本人真机验收通过（2026-12-15），本档收口归档**。1c/1b/1d 随 cbd 合并包 `0.3.8-dev.20261215-1355-9e74849`、1a 随 `0.3.8-dev.20261215-1457-9099c51`、1e 随 `0.3.8-dev.20261215-1545-82357b5`（含阶段一全部累积）由用户本人验收通过；1e 结论为移除整段持续摩擦层、保留落点约 7ms 小触弦声（用户原话「没有问题，落点那一下 7ms 的小触弦声，可以接受，通过」）。阶段一累积进 `0.3.9 dev`、**尚未发布**（未 bump 正式号，待用户当轮明确「发布」并本人真机验收正式包）。同日阶段编号重排：阶段二外观批 → 阶段三 base-sheet（S0–S6）→ 阶段四播放页大专项（原阶段三）。按 TASK.md 规则 15，本档归档为本地 `docs/archive/0.3.X/CURRENT_TASK-0.3.8-dev-stage1-ux-quickfix.md`（`docs/` 不入库）并重建空模板。
- **基线**：`0.3.8` / `versionCode 159`（2026-12-14 已发布，tag `v0.3.8`，Release `481799802`，asset `880153668`）；立项时 dev HEAD `0946563`（其上均为 docs 提交，`js/ css/ gp-lite/ sw.js` 自 `v0.3.8` 后零改动），工作区干净。
- **目标版本**：不预占；默认末位 +1 为 `0.3.9`，构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定。本档只出 `apk:dev` 开发包，未获用户本人真机验收 + 当轮明确「发布」前，不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.7-dev-theme-neutral-orange.md](docs/archive/0.3.X/CURRENT_TASK-0.3.7-dev-theme-neutral-orange.md)（已随 `0.3.8` 发布并经真机验收，本地归档不入库）。
- **依据**：[TASK.md](TASK.md) 第 4 节阶段一、[VERSIONING.md](docs/Standard/VERSIONING.md) §2.1（任务书命名与队列）、[UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)（1e 滑音 / 谱面跟随）、本文件空闲模板。

> 本文件开发期间文件名保持 `CURRENT_TASK.md`、仅 H1 写阶段名；阶段内单项完成只更新下表状态与「执行记录」，不换文件；阶段全部完成后重命名为 `CURRENT_TASK-0.3.8-dev-stage1-ux-quickfix.md` 移入 `docs/archive/0.3.X/` 并重建空模板（TASK.md 规则 11/12/15）。

## 本档目标

阶段一做一批**小步、可独立验收**的体验修复，累积进 `0.3.9 dev`：① 书架从 gp/gt/cho 整页跳 GP-lite 返回后丢失滚动位置与筛选 / 标签 / 搜索状态，并补一个防误触的「回到顶部」悬浮钮；② GP-lite 播放页控件收敛——去强调渐变、预备拍固定 1 小节、节拍器 / 预备拍勾选记忆、倍速快捷预设、双轨音量音色归位 A/B 弹窗；③ 修复滑音过程的持续摩擦噪声。不做阶段二外观配色、阶段三 base-sheet 底座档与阶段四播放页大专项（均在 TASK.md §4 另排）。

## 阶段任务表

> 行按执行顺序排列（ID 沿用 TASK.md §4 的 1a–1e 便于对照）；一行一个可独立验收任务。「验收」列只写一两句可观察现象 / 关键断言，完整落点、行号、断言与证据放表后「执行记录」。

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 1c | GP-lite 播放页去强调渐变（最先单独清） | P0 | 4 处 accent→primary 纵向渐变改纯色，同步 check 守护 | `.sheet-done`、两个 range 滑杆拇指、`.play-btn` 均为纯色 `var(--primary)`；滑杆轨道填充与 mask 保留；`npm run check` 绿；`build:gp-lite` 重建 + 单测过；CDP / 真机目检无残留渐变。 | 已完成（`2220fce`，check + 253 单测过；随 cbd 包真机通过 2026-12-15） |
| 1b | 预备拍固定 1 小节 + 节拍器 / 预备拍勾选记忆 | P0 | 去掉 1/2 小节选择，预备拍恒 1 小节；两勾选 localStorage 记忆、默认不勾 | 无长度选择器、预备拍恒 1 小节；勾选后重进 / 刷新保留，无记忆时节拍器与预备拍均默认不勾；check + gp-lite 单测过。 | 已完成（`e150ecb`，check + 253 单测 + 内联语法过；随 cbd 包真机通过 2026-12-15） |
| 1d | 倍速快捷预设 + 双轨音量 / 音色归位（方案 B） | P0 | 7 档 BPM 预设联动节拍器与跟随；双轨音量音色归 A/B 弹窗、A/B 按钮双轨常驻 | 档位 0.25/0.5/0.75/1/1.25/1.5/2x 生效且偏离原速时 BPM 变色 + 原速钮出现；双轨时「更多」隐藏音量 / 音色，A/B 弹窗每轨绝对音量（默认 75%）+ 独立音色，`#pair-mix` 双轨常驻、单轨隐藏；单轨「更多」保留；check + 单测 + probe 过。 | 已完成（1d-a `55a0999`、1d-b `725b8be`；随 cbd 包真机通过 2026-12-15） |
| 1a | 书架退出回位 + 回到顶部悬浮钮（可穿插） | P1 | 会话级恢复滚动 + 筛选 + 标签 + 搜索；右下回到顶部钮停稳淡入、操作时隐藏防误触 | gp/gt/cho 跳 GP-lite 返回恢复滚动 / 筛选 / 标签 / 搜索；Tab 切换保留、重启不恢复；回到顶部钮仅长列表停稳后出现，滚动中或打开导入 / 管理 / 搜索 / 筛选等操作时隐藏，点击回顶；360×900/deep 回归过。 | 已完成（`46f4fd3`；CDP 23/23 + regress 全绿，2026-12-15 真机验收通过） |
| 1e | 滑音持续摩擦噪声专项（阶段一收尾，不并行） | P1 | 定位并修复滑音过程沙沙摩擦噪声（非爆音、非三连音特有） | 两样本（`in the fall of my heart.gp` B 轨 23 小节三连音滑弦、《难忘的一天》尾奏 solo A 轨 14 小节）及其余谱同类滑音沙沙声消除或显著改善，不引入爆音 / 断音；lab A/B 亲耳通过后出 dev 包，真机验收。 | 已完成（`1474b26`，lab 治理 `82357b5`；dev 包 `0.3.8-dev.20261215-1545-82357b5` 真机通过 2026-12-15，删持续摩擦层、保留落点 7ms 音头） |

## 已定口径

1. **（2026-12-15，批次顺序）** 1c 最先单独清 → 1b → 1d（gp-lite 同文件连续小步）；1a 可穿插；1e 排阶段一最后、不与前面并行。
2. **（1c 范围）** 只把 4 处 `linear-gradient(180deg, var(--accent), var(--primary))` 按钮 / 控件填充改为纯色 `var(--primary)`：`player.template.html` L334 `.sheet-done`、L395 `input[type=range]::-webkit-slider-thumb`、L412 `::-moz-range-thumb`、L580 `.play-btn`；有文字的 `.sheet-done` / `.play-btn` 保留 `color:var(--on-primary)`。**保留** L382 滑杆轨道 `to right` 已选段填充渐变（进度填充，非主 CTA）与 L106–107 `-webkit-mask-image` / `mask-image`。砖红 `--accent` 仅用于选中 / 活动态 / 短数值强调，不用于主 CTA 填充。
3. **（1c 门禁联动）** `scripts/check.mjs` L117–135 `gradientButtons` 现仅守护 `.play-btn` 必须 180deg 渐变 + `border:0`；L580 改纯色后该守护必红，必须同批改造（建议改为 gp-lite 纯色控件守护，至少覆盖 `.play-btn`，可扩到 4 处：不得出现 accent→primary 纵向渐变、背景含 `var(--primary)`、`.play-btn` 保留 `border:0`），改完 `npm run check` 全绿。
4. **（1a 记忆范围与生命周期）** 恢复范围＝书架滚动位置 + 当前筛选 + 标签（`activeTags`）+ 搜索词（`searchKeyword`），排序 / 管理态等是否一并恢复开工时按最小必要定。生命周期为**会话级**：整页跳 GP-lite 前写 `sessionStorage` 兜底（整页跳转后 JS 内存丢失），返回主 App 渲染后恢复；底部 Tab 切换时 sheet-reader 常驻 DOM、状态本就保留，只需验证不丢；App / 浏览器进程重启不恢复。GP-lite 返回可能是后退（bfcache）或重载，真机验证 WebView 行为，sessionStorage 兜底。
5. **（1a 回到顶部钮）** 悬浮于书架右下方；仅在曲谱较多且下滑超过阈值、页面**停稳**后淡入；滚动进行中隐藏，打开导入 / 管理 / 搜索 / 筛选 / 标签 / 排序 / 长按菜单等任何覆盖书架的操作或弹层时隐藏；点击平滑回顶并立即隐藏。防误触靠「停稳才出现 + 滚动即隐 + 操作即隐 + 热区与视觉分离」，具体阈值 / 停稳时长 / 动画开工调，不预设死值。
6. **（1b 预备拍）** 固定 1 小节，移除「1 小节 / 2 小节」长度选择 UI（`#countin-choice` 容器与 `createChoice('countin', …)`），保留预备拍开关与排程逻辑；勾选记忆后 `countInBars()` 在勾选时恒返回 1。
7. **（1b 勾选记忆）** 节拍器 `#metronome` 与预备拍 `#countin-on` 均用 localStorage 记住上次勾选；有记忆用记忆、无记忆默认**不勾**（预备拍由当前 HTML 默认 `checked` 改为默认不勾）。参照现有 `VOICE_PREF_KEY` / `NOTE_VOLUME_PREF_KEY` / `CAPO_PREF_KEY` 的 try/catch 与 file:// 降级范式。
8. **（1d 倍速）** 档位 `0.25 / 0.5 / 0.75 / 1 / 1.25 / 1.5 / 2x`，作为 BPM 快捷预设：当前 BPM＝基准 BPM（`baseTempo()`）× 倍率，复用现有 `tempoFactor` / `currentBpm`，**不另做播放速率引擎**；联动节拍器排程与谱面跟随（按 tempo 换算）。偏离原速时 BPM 数字变色并出现「原速」恢复钮（复用现有 `#bpm-reset` 与 `#meta-bpm-reset`，平时隐藏）；手动 BPM 输入 / ± 微调不落在档位时，档位不高亮但原速提醒仍在。
9. **（1d 双轨归位 · 方案 B）** 单轨时「更多」保留总音量滑块 `#note-volume` 与全局音色 `#voice-choice`；双轨时「更多」隐藏音量区与音色区，音量 / 音色归 A/B 弹窗 `#pair-mix-list`。每轨音量改**绝对 0–100（默认 75%）**，去掉「相对总音量」语义（同步改 L1342 提示文案）；每轨独立音色（`pairVoice`）。A/B 入口按钮 `#pair-mix` 双轨谱常驻、不再仅「同屏」模式出现，单轨谱仍隐藏。
10. **（1e 噪声定性）** 沙沙声是滑音过程中的**持续摩擦噪声**，不是爆音、不是三连音特有；该谱其他小节滑音与其他曲谱也有（样本见任务表）。先复现定位再修，不预设方案；音频改动先到 `lab/audio-lab.html` 出 A/B 卡，用户亲耳通过后才出 dev 包。
11. **（流程）** 每完成一个单项立即提交并推 `dev`，不攒批；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（基线数以实际运行为准，0.3.7 时为 253）必须通过；改 `player.template.html` 后必须 `npm run build:gp-lite` 重建 `player.html` / `editor.html`（产物入库、Pages 依赖，不手改）；只在用户明确要求时出 dev 包；未经本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
12. **（2026-12-15，验收节奏）** 1c 不单独出 dev 包、不安排单独真机实测；**1c + 1b + 1d 三项（gp-lite 播放页连续小步）全部完成后合并出一个 dev 包**，交用户本人真机统一验收；1a 可穿插、1e 音频专项另行安排。代码侧 `check` / 单测 / 构建 / 必要 CDP 自检照常，助手 ADB 安装与自动化不算用户真机验收。

## 技术落点

> 行号为立项时点 dev HEAD `0946563` 的近似值，开工时先重核漂移（`v0.3.8` 后代码零改动，应仍有效）。

**1c · 去渐变（`gp-lite/engine/pages/player.template.html` + `scripts/check.mjs`）**

- L334 `.sheet-done`、L395 `input[type="range"]::-webkit-slider-thumb`、L412 `input[type="range"]::-moz-range-thumb`、L580 `.play-btn`：`linear-gradient(180deg, var(--accent), var(--primary))` → `var(--primary)`；`.sheet-done` / `.play-btn` 保留 `color:var(--on-primary)` 与其余声明（圆角 / 阴影 / 尺寸）。
- 不动：L382–386 轨道 `linear-gradient(to right, var(--accent) 0 var(--range-fill), var(--line) …)`、L106–107 mask。
- `scripts/check.mjs` L117–135：改造 `gradientButtons` 守护（见口径 3），保证 `npm run check` 绿；`sw.js` 缓存清单不涉及新文件（本项不新增 js）。
- 重建 `npm run build:gp-lite`，跑 gp-lite 单测（含 `sheet-u1-tokens` 模板注入一致性）。

**1b · 预备拍与勾选记忆（同文件）**

- HTML：L1256 `#countin-on` 去掉 `checked`；L1257 `#countin-choice` 移除（或隐藏并停渲染）；L1255 `#metronome` 保留。
- JS：L1667–1673 `countInOn` / `countInSelect = createChoice('countin', …)`（删 1/2 小节 items）；L2373–2374 `countInBars()` 改为 `if (!countInOn.checked) return 0; return 1;`；L2882–2889 `scheduleCountIn` 排程不动；L2884 `canClick` 的 chordpro / 非 chordpro 分支开工理清（非 chordpro 现取 `soundBox.checked`），只改长度与记忆、不改发声逻辑。
- 新增两个 localStorage key（如 `GS_METRONOME_PREF` / `GS_COUNTIN_PREF`），初始化读、`change` 写，无记忆默认 `false`；照搬 L3187–3200 / L3227–3235 的 try/catch 范式。

**1d · 倍速预设（同文件）**

- 更多面板「速度」区 L1277–1286（现有 `#bpm` / `#bpm-down` / `#bpm-up` / `#bpm-reset`）：在 BPM 输入旁 / 下方加 7 档快捷 chips；点击设 `currentBpm = baseTempo() * factor` 并走现有 `tempoFactor`（L2030 声明、L2232 重置、L2249 计算、L2648 循环边界恢复、L2732 会话恢复）。
- 联动：节拍器 `startClickScheduler`（约 L3456）与谱面跟随（`gp-lite/engine/proto/score-viewport.js`、`tab-timeline.js` 按 tempo 换算）；确认倍速下节拍器与播放头同步。
- 原速提醒：复用 `#bpm-reset`（L1284，更多面板）与 `#meta-bpm-reset`（L1245，meta 行），偏离 `baseTempo()` 时显示并给 BPM 数值加变色 class，回到 1x 隐藏；档位高亮按当前 factor 反查，手动微调不命中则不高亮。
- 会话恢复 L2704 / L2727 / L2732（`getSession` / `setSession`）兼容新档位。

**1d · 双轨归位（同文件）**

- 入口：`#pair-mix`（L1240，现带 `hidden`）显隐逻辑改为「双轨谱常驻、单轨隐藏」（现绑同屏 pair 状态，需找到该显隐赋值处）；`#pair-panel` L1334、`#pair-mix-list` L1341、`pairMixBtn` L1688、`pairMixList` L1692、行事件 L1950–1994。
- 更多面板：音色区 L1291–1296（`#sound` / `#voice-choice` / `#voice-demo`）、音量区 L1297–1303（`#note-volume` / `#note-volume-value`）均带 `.tab-only`；双轨时隐藏这两个 section，单轨保留。
- A/B 弹窗行：音量 `data-pair-mix="volume"`（L1959 附近）改绝对 0–100 默认 75（去掉相对总音量乘子）；音色 `select`（样式 L554、`pairVoice=[null,null]` L1994、播放取音色 L3100）独立；更新 L1342 提示文案（删「相对『更多』里的总音量」）；每轨音量 / 音色是否持久化按轨 key 存（参照现有 pref 范式）。

**1a · 书架回位 + 回到顶部（`js/components/sheet-reader.js`）**

- 状态：新增 `this.shelfScrollTop`（或直接读写 sessionStorage）；复用 `this.searchKeyword`（L1301）、`this.activeTags`（L817）、`this.filteredScores`（L815）、筛选 / 排序 L1302–1317。
- 跳转前保存：`openGpLiteFromScore`（L2558）→ `openGpLiteRecord`（L2549，L2555 `location.href = new URL('gp-lite/player.html?…')`）/ `openGpLiteDraft`（L2538，L2546 同），在跳走前把 `{ scrollTop, keyword, activeTags, 排序 / 筛选 }` 写 `sessionStorage`（key 带谱库 / 会话标识，避免串库）。
- 返回恢复：书架渲染（`renderShelf` 约 L1317–1423）后回填搜索框、标签选中态与筛选结果，待卡片 / 封面布局完成（`requestAnimationFrame` / 双 rAF 或封面 hydrate 后）再设 `#shelfView.scrollTop`（滚动容器 L174）。
- Tab 切换：组件常驻 DOM、切 Tab 仅换 `active` 类，验证内存状态不丢即可；sessionStorage 只兜底整页跳转。
- 回到顶部钮：模板在 `#shelfView` 同级加悬浮按钮（右下、`z-index` 低于弹层、留安全区），样式与热区分离；在现有滚动监听（L1109 附近）基础上加 passive scroll + 停稳防抖，控制淡入 / 隐藏；管理态 `.shelf-view.managing`（L181 / L1317）、搜索 / 筛选 / 导入等弹层打开时强制隐藏；点击平滑回顶并立即隐藏。
- txt / pdf / md 走 SPA 内视图、不整页跳，滚动本就不丢，仅回归验证，不改其逻辑。

**1e · 滑音噪声（`gp-lite/engine/proto/`，音频专项）**

- 候选模块：`audio-bus.js` / `audio-scheduler.js` / `tone-voices.js` / `tone-lib.js` / `play-plan.js` / `tab-timeline.js`，事件物化 `materializeEventForTempo`（player.template.html 约 L3426）。
- 参考归档 [docs/archive/0.3.X/CURRENT_TASK-0.3.3-dev-audio-s5.md](docs/archive/0.3.X/CURRENT_TASK-0.3.3-dev-audio-s5.md) 的滑弦摩擦噪声 / 分段滑结论。
- 先在 `%TEMP%\guitarshell\stage1-slide-noise\` 写探针加载两样本复现，定位噪声来自采样 / 包络 / 滑音插值 / 摩擦层；再到 `lab/audio-lab.html` 出 A/B 卡，用户亲耳通过后才改合成、出 dev 包。

## 风险与回退

- **check 守护红（1c 必遇）**：只改模板不改 `check.mjs` 会让 `npm run check` 失败；1c 必须模板与守护同批提交。
- **gp-lite 构建耦合**：`player.template.html` 改动后必须 `build:gp-lite` 重建，否则入库的 `player.html` 与模板不一致、单测 `sheet-u1-tokens` 失败；产物不手改。
- **1a 真机 WebView 差异**：整页跳 GP-lite 返回可能走 bfcache 或重载，sessionStorage 恢复时机（图片 / 封面未布局完时设 scrollTop 会被重置）需真机验证，必要时双 rAF + 封面 hydrate 后再恢复；sessionStorage 在原生壳 WebView 被杀后清空，符合「重启不恢复」。
- **1d 双轨语义改动面**：音量从相对改绝对会影响现有双轨听感与持久化，需在 A/B 弹窗与单轨「更多」两条路径都验证；`#pair-mix` 常驻后注意单轨谱不得出现该按钮。
- **1e 音频回归**：滑音合成改动可能影响正常滑音 / 推弦 / 揉弦与节拍同步，必须 lab A/B + 两样本 + 常规滑音回归，避免修噪声引入爆音 / 断音。
- **发布红线**：dev 包不 bump 四处正式版本字段、不打 tag、不发 Release；用户本人真机验收 + 当轮明确「发布」前停在 dev。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`（本档 1e 用 `stage1-slide-noise`），任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改；`lab/audio-lab.html` 由 `npm run build:audio-lab` 生成，不手改。
- 不主动扩范围：#3 悬浮控制条、阶段二外观配色（2a/2b/2d/2c）、阶段三 base-sheet 底座档、阶段四横屏双轨 / 连音线（播放页大专项）均不在本档。

## 回归与发布口径

- **1c / 1b / 1d（gp-lite 播放页）**：`npm run check` + `node --test gp-lite/engine/tests/*.test.mjs`（基线以实际运行为准，0.3.7 为 253）+ `npm run build:gp-lite`；必要时跑 `gp-lite/bench/probe-v4-03.mjs`；真机验收播放 / 停止 / 节拍器 / 预备拍 / 倍速 / 双轨音量音色 / 渐变视觉。
- **1a（主 App 书架）**：固定先跑 360×900 / deep 一组（四抽一）；触及滚动 / 手势 / 弹层 / 320 布局断点时升级两组；真机验证 GP-lite 往返恢复与回到顶部钮防误触。
- **1e（音频）**：先 lab A/B 亲耳通过，再出 dev 包真机验收。
- 每完成一个单项立即推 `dev`，不攒批量；只在用户明确要求时出 dev 包（`npm run apk:dev`，versionName `0.3.8-dev.<YYYYMMDD-HHmm>`、versionCode 沿用 159，文件名带 commit / dirty 标记）。
- 未经用户本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release；未来正式发布时 CHANGELOG / Release Note 以 `0.3.8` 为基线、按「新增 / 修复 / 变更」三段，Release 标题 `vX.Y.Z`、GitHub 固定走 API。
- 本档全部完成并发布后，按 TASK.md 规则 15 归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.8-dev-stage1-ux-quickfix.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`。

## 执行记录（紧凑）

> 每个任务完成后在本节追加一个小节；**只写关键断言 + 异常 + 提交 hash**，完整证据（CDP 原始输出、截图、探针、真机验收原话）随档归档 `docs/archive/`（本地不入库），不堆进任务书。无异常写「无」。

```markdown
### 1c GP-lite 去渐变（`<提交 hash>`）
- 关键断言：<4 处纯色 / 轨道与 mask 保留 / check 绿 / 单测与重建结果，一两句>
- 异常：<check 守护改造、构建或真机踩坑；无则写「无」>

### 1b 预备拍固定 + 勾选记忆（`<提交 hash>`）
- 关键断言：<无选择器 / 恒 1 小节 / 记忆与默认值 / check 单测>
- 异常：<无则写「无」>

### 1d 倍速 + 双轨归位（`<提交 hash>`）
- 关键断言：<档位联动 / 原速提醒 / 双轨显隐与绝对音量 / 单轨保留 / 单测 probe>
- 异常：<无则写「无」>

### 1a 书架回位 + 回到顶部（`<提交 hash>`）
- 关键断言：<往返恢复字段 / Tab 与重启生命周期 / 按钮显隐防误触 / 回归组>
- 异常：<无则写「无」>

### 1e 滑音噪声（`<提交 hash>`）
- 关键断言：<定位结论 / lab A/B / 两样本与常规滑音回归 / 真机>
- 异常：<无则写「无」>
```

### 1c GP-lite 去渐变（`2220fce`）

- 关键断言：模板 4 处（`.sheet-done` L334、两个 range thumb L395/L412、`.play-btn` L580）`linear-gradient(180deg,var(--accent),var(--primary))` 全改 `background:var(--primary)`；L382 轨道 `to right` 填充与 L106/107 mask 保留。`npm run check` 过（`check.mjs` 原 `gradientButtons` 守护改为 `gpLiteSolidControls`，覆盖 4 选择器：无渐变 + 背景含 `var(--primary)` + 无可见 solid 边框）；gp-lite 单测 253/253（同步把 `sheet-u2-shell.test.mjs` L53 旧渐变断言改为纯色 + `doesNotMatch(linear-gradient)` 防回退）；`build:gp-lite` 重建 player.html，产物 diff 仅 4 行（旧渐变 0、纯色 4、mask 2、轨道 1）；本地 `docs/Standard/UI_DESIGN_SPEC.md` §2.1 L124/L125 两处「待小修去除」已更新为已完成（`docs/*` 忽略、不入库），§6 顶栏条目（UI-2/`5245482`）此前已是完成时、无需改。
- 异常：① 首跑单测 252/253，唯一失败为 `sheet-u2-shell.test.mjs` 旧渐变断言，已随口径同步；② `editor.html` 重建后仅 LF/CRLF 行尾抖动、`git diff` 为空，已 `git checkout` 还原、不进提交；③ 按用户当轮指示 1c 不单独出包 / 真机，随 1b/1d 合并验收。

### 1b 预备拍固定 + 勾选记忆（`e150ecb`）

- 关键断言：删 `#countin-choice` 宿主与 `countInSelect` 全部 7 处引用（`createChoice` 无宿主返回 `null`，留引用会抛错）；`currentCountInBars()` 改 `countInOn.checked ? 1 : 0`，播放启动 `beats = numerator * 1` 自动恒 1 小节，`scheduleCountIn` 发声条件（chordpro 取 `countInOn.checked`、非 chordpro 取 `soundBox.checked`）未动；预备拍 pref `gs-player-countin` 只存 `{on}`、恢复改严格 `pref.on === true`（无记忆 / 旧数据缺字段默认不勾，旧 `{on,bars}` 兼容并忽略 bars），新增节拍器 pref `gs-player-metronome`（'1'/'0'，change 即存、初始化 `loadMetronomePref` 恢复），HTML 去掉 `#countin-on` 的 `checked`；`npm run check` 过、全量单测 253/253（u6a 自定义 6/6 含新增 1b 守护，u6b 宿主数组移除 `countin`）、build 重建 player.html（产物 `countin-choice`/`countInSelect` 清零）、内联脚本 vm 编译通过。
- 异常：① 旧预备拍 pref 已存在但默认 `pref.on !== false`（即默认勾选）且存 bars，本次翻转默认值并去掉 bars；② `editor.html` 重建后仍仅 LF/CRLF 行尾抖动、已还原不提交；③ 运行时 localStorage 恢复与预备拍调度留待 cbd 合并包 CDP / 真机验收。

### 1d 倍速 + 双轨归位（1d-a `55a0999` / 1d-b `725b8be`）

- 1d-a 倍速预设：更多「速度」区加 7 档 `.seg`（0.25/0.5/0.75/1/1.25/1.5/2），`applySpeedFactor` 设 `baseTempo()×f` 并走 `setBpm(value,{wide:true})`；新增 `SPEED_BPM_MIN/MAX=10/480` 与 `clampSpeedBpm`（`setBpm` 的 `options.wide` 走宽 clamp，手动输入 / ±仍走 30–240 `clampBpm`），解决 0.25x 档被 BPM_MIN=30 截断；高亮按 BPM 绝对差 `<0.5` 反查档位（微调整数 BPM 不命中、不高亮），偏离原速给 `#meta-bpm-text` / `.bpm-input` 加 `is-adjusted` 变色并显示「原速」钮；节拍器 `startClickScheduler(...,currentTempo())` 与谱面跟随复用现有 tempoFactor 自动联动，会话恢复改 `clampSpeedBpm(session.bpm)`。u6a 新增 1d-a 守护。
- 1d-b 双轨归位：① 按钮显隐与「同屏」解耦——新增 `isMultiTrackScore()`（`trackCount>=2` 或 `fullScore.tracks>=2`），`syncPairPanel` 中 `#pair-mix` 改按 `!multi` 显隐（双轨谱常驻、单轨隐藏），点击在非 pair 视图先 `setViewMode('pair')` 再开弹窗（M/S、每轨音量音色只在同屏生效）；② 更多面板新增 `#voice-section` / `#volume-section`，按 `isPairView()`（同屏 pair）隐藏（含 `#sound`，同屏静音由每轨 M 承担），单轨视图保留全局音量 / 音色，对齐任务书 L37/L69/L92「双轨同屏归 A/B、单轨留更多、两条路径都验证」；③ 每轨音量改绝对——`trackVolumeGain` 由 `(v/100)^2` 改为复用 `noteVolumeGain`（50%→1.0、75%→2.25、100%→4.0），默认 `[75,75]`（状态声明 / 新文件重置 / `clampPairVolume` 非法兜底三处一致），同屏时 `noteBus` 直通 gain=1（`applyNoteVolume` 与 `getAudioBus` 初始化按 `isPairView()` 分流），新增 `syncBusVolumeForView()` 在 `applyTabScore` 末尾刷新（换谱 / 切视图恢复 noteBus 与 trackBus）；④ 旧 gpMeta 相对音量迁移——`writeGpMeta` 统一注入 `pairVolSchema:2`，恢复时无标记 / 旧 schema 回退 `[75,75]`（旧默认 100 用新曲线会变 4.0 偏响；新默认 75×2.25 与旧 100×总音量 75 的 2.25 响度一致），schema2 正常恢复；⑤ 弹窗提示文案去「相对『更多』总音量」改绝对口径。u6a 新增 1d-b 守护（现 8/8）、TEMP `verify-pair-volume.mjs` 22/22、全量 node:test 253、`npm run check` 绿、`build:gp-lite` 重建 player.html（704231 B）且内联脚本 vm 编译通过。
- 异常：① 1d-a 发现 BPM 30–240 边界截断低倍速，已加宽通道（手动边界不变）；② 1d-b 口径细化：任务书「双轨时隐藏更多音量 / 音色」按**同屏 pair 视图**落地（按钮才按谱子轨道数常驻），双轨谱切到单轨练某轨时更多仍保留全局音量 / 音色，避免隐藏后无音量可调；③ `editor.html` 重建后仅 LF/CRLF 行尾抖动、`git diff` 为空，已 `git checkout` 还原不进提交；④ 双轨实际听感、旧 gpMeta 迁移与 A/B 弹窗交互留待 cbd 合并包真机验收。

### cbd 合并 dev 包真机验收（2026-12-15，用户本人）

- 包：`dist/dev/GuitarShell-dev-20261215-1355-9e74849.apk`（`0.3.8-dev.20261215-1355` / versionCode 159，5,228,196 B，SHA-256 `9831C566…DCB8`，HEAD `9e74849`）。
- 结论：**1c / 1b / 1d-a / 1d-b 全部真机验收通过**（用户当轮确认「以上均通过」）；dev 版保持，不 bump 正式号、不推 main / tag / Release。

### 1a 书架回位 + 回到顶部（`46f4fd3`）

- 关键断言：① 会话恢复——`gs-shelf-session-v1` 存 `{scrollTop,keyword,tags,sort,ts}`，`openGpLiteDraft` / `openGpLiteRecord` 两个 `location.href` 前 `saveShelfSession()`；`restoreShelfSession()` 在排序控件就绪后同步恢复 `searchKeyword` / `activeTags` / `sortMode` 并回填搜索框 / 排序标签 / 排序选中态，`loadShelf` 首次 `renderList` 后双 rAF + 140ms 恢复 `scrollTop`（`pendingShelfScroll` 一次性消费），session 读完即删；`pageshow` 的 `persisted`（bfcache）清备份，Tab 切换不重建天然保留、重启不恢复。② 回到顶部钮——`#backToTop` 44px 右下安全区、`z-index:30`、`--surface-raised/--primary/--line-strong` token、`.show` 淡入；阈值 `SHOW_AT=240` / `MIN_SCROLLABLE=120` / 停稳 280ms，滚动即隐 + debounce；`isShelfBlocked` 综合 reading / manageMode / `shadowRoot.activeElement===searchInp` / 排序菜单 / 各 mask；MutationObserver 观察 mask class·hidden、batchBar、host class，另绑搜索 focus/blur、导入点击、window focus/resize；点击 smooth 回顶并立即隐藏；`disconnectedCallback` 清理 observer / window 监听 / timer。③ 验证——`npm run check` 绿（46 JS）；`regress:ui` 全矩阵 0 failure / 0 异常（360 深·浅 × 四 Tab + 三弹层、320 边界）；TEMP `probe-1a.mjs` 23/23（初始隐藏、滚动即隐、停稳淡入 opacity≈1、排序 / 编辑弹层 / 真实点击搜索 / 管理模式四类遮挡即隐且关闭恢复、点击回顶 scrollTop=0、reload 后搜索词 / 排序 / 标签恢复且 session 消费）；深 / 浅双主题截图目检按钮配色与位置。
- 异常：① 自审抓出 shadow DOM 陷阱——shadow 内聚焦时 `document.activeElement` 重定向到 host，改用 `this.shadowRoot.activeElement===searchInp`（`document` 兜底）；② 探针首跑「搜索聚焦隐藏」FAIL，定位为 headless 程序化 `.focus()` 不派发焦点事件、且探针 async 注入主题与 theme.js 竞态（首张截图误为 light），改 CDP `Input.dispatchMouseEvent` 真实点击 + 同步注入主题后 23/23，均为探针侧问题；③ 空库 headless 无内容可滚，`scrollTop` 恢复时机（双 rAF + 140ms）仅经代码审查、留待真机有真实乐谱时验收；④ 已随 dev 包 `GuitarShell-dev-20261215-1457-9099c51.apk`（`0.3.8-dev.20261215-1457`/159，HEAD `9099c51`）真机验收通过（2026-12-15，用户本人确认「1a真机验证无误」）：GP-lite 往返恢复 / Tab 切换保留 / 重启不恢复 / 回到顶部钮显隐与点击均符合预期。

### 1e 滑音噪声（`1474b26`；lab 治理 `82357b5`）

- 关键断言：探针（`%TEMP%\guitarshell\stage1-slide-noise\probe-slide.mjs`）解析两真实样本后推翻「快速三连音多层叠加」假设——两目标小节摩擦窗均不重叠；真正根因为 0.3.3 起 `scheduleSlideFriction` 在每个 glide 整段铺满（白噪→一阶低通、bandpass 1700→2300Hz Q1.3、peak=`gainValue*0.09`、20ms 起 / 30ms 落），中长滑音（112–250ms）持续发声且本身偏响，故与节奏型无关、多谱多小节均有。lab `audio-lab.template.html` 新增 `#frictionCard`（fall / nanwang / dense 三样本 × A 现状 / B 减半 / C 闷频 / D 颗粒调制 / E 仅前 45ms / none 六方案，另加产品现状参照与 A→选中连播），headless Edge CDP 探针全绿（38 张旧卡 + 新卡渲染、3/6/3 控件齐全、三次点击 status/dump 正确、零异常）；用户亲耳对比后拍板「加了摩擦之后都不好，还是去掉摩擦，无摩擦」。代码删 `scheduleSlideFriction` 定义（原 L678–712）与其在 `createSampledNote` `isGlide` 分支的调用，**保留**目标音 body 与落点 7ms `slideLand` 小音头（`scheduleTouchNoise`：0.007s / peak 0.1 / 1100Hz Q0.85）；`audio-s4.test.mjs` 滑弦用例由 4 source 改 3（主音 + 目标 body + 落点），删摩擦铺满 / 频率扫描断言、新增落点 buffer≈0.007s 断言；单文件 6/6、全量 `node --test` 253/253、`npm run check` 绿（46 JS + SW 与 v0.3.8 一致）、`build:gp-lite` 重建 player.html（702,638 B，3 增 38 删）/ editor.html。dev 包 `GuitarShell-dev-20261215-1545-82357b5.apk`（`0.3.8-dev.20261215-1545`/159，5,230,360 B）装真机 `ca14b16`，用户本人验收「没有问题，落点那一下 7ms 的小触弦声，可以接受，通过」（2026-12-15）。
- 异常：① 按用户决定 lab/ 整体改为本地试验目录、不入库，`82357b5` 加 `.gitignore` 的 `lab/` 段并 `git rm -r --cached -f lab/` 移除 4 个跟踪文件（本地文件全部保留，−4428 行）；② 出包前工作区有用户有意保留的 `M README.md`（删「点弦 / 累计」文案，明确不要管、不提交），临时 `git stash push -- README.md` 隔离、出包后 `git stash pop` 原样恢复，未混入提交；③ build-www 重生成 editor.html 仅 LF/CRLF 行尾噪音（0 实质 diff），install 前 `git restore gp-lite/editor.html` 还原；④ 摩擦卡截图因页面长未入镜（截到顶部），功能由 CDP 探针验证，非缺陷。
