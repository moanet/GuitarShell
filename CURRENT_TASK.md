# CURRENT_TASK-0.2.4-dev-gp-pair-controls

> 状态：M20 用户真机验收通过，随 `0.2.5` 发布（2026-12-06）
> 基线：`0.2.4` / `versionCode 145`（已发布）
> 目标版本：`0.2.5` / `versionCode 146`
> 当前批次：GP 导入 v3 后续 `M20` 双轨控制面板
> 上一档：[docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-dual-track.md](docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-dual-track.md)
> 关联方案：[docs/GP_IMPORT v3.md](docs/GP_IMPORT%20v3.md)
> 音频专项：[docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)，独立版本，不进 M20

> **发布授权硬门禁**：本轮只做 dev；未经用户当轮明确说“发布”且本人真机验收通过，不改正式版本号、不推 `main`、不打 tag、不建 Release。助手 ADB / 截图 / 自动化不算验收，历史偏好不算授权。

## 当前阶段

`M16–M19` 已完成，M19 双轨同屏作为基础版归档。M20 只把双轨的演奏控制从谱面收进一个独立面板：两轨 M/S、每轨音量、每轨音色，以及对应的 `gpMeta` 记忆。

M20 不改双轨布局、共享小节列宽、共享播放线，也不改 M16 装饰音、M17 和弦图、M18 单轨 A/B、M19 同屏排版。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| M20 | 双轨控制面板 | P3 | 谱面移除 M/S 胶囊；同屏新增独立 `A/B 轨` 面板，集中两轨 M/S、音量、音色；状态写入 `gpMeta` | 用户真机验收通过，随 `0.2.5` 发布 |

## 产品口径

1. **入口**：只在同屏显示音轨选择器后的 `A/B 轨` 胶囊；点开底部「双轨控制」面板。`更多` 不重复放控件，最多保留一个指向同面板的入口。
2. **不占谱面**：删除谱面轨头的 M/S 胶囊与 32×32 热区；轨头只保留不可点的灰色 `M` / `S` 状态字，方便面板收起后识别静音 / 独奏。若字样影响谱面，再整体移除。
3. **面板形态**：底部抽屉，不遮挡顶部播放工具条；A、B 两张轨卡上下排列，360 宽不做左右双列。
4. **轨卡信息**：`A 轨` / `B 轨` 徽标、轨名、调弦、`Capo N 品`、小节数；数据取自 `layout.pairHeader.rows` 与曲谱轨对象，不重新解析 GP。
5. **M/S**：每轨一行 44px 高按钮，`M 静音` / `S 独奏`；`S` 优先于 `M`，两轨都 `S` 等于都发声；过滤逻辑沿用 M19。
6. **音量**：每轨 0–100 推子，默认 100；这是相对「更多」总音量的轨增益，100% 不额外放大；播放中实时生效，不暂停。
7. **音色**：每轨独立选择，默认继承当前全局音色；轨音色优先于全局音色。切换轨音色沿用现有口径：暂停并保留 tick，点继续。
8. **持久化**：`viewMode`、选中轨、`pairMute`、`pairSolo`、`pairVolume`、`pairVoice` 写入 `gpMeta`；重开恢复。旧记录缺字段时音量 100、音色取当前全局音色。
9. **单轨不回归**：单轨不显示 `A/B 轨` 入口和双轨面板；全局音色 / 音量、全局变调夹与 M18 行为不变。
10. **标记去歧义**：轨标记统一写 `A 轨` / `B 轨`，避免与 `tone-voices.js` 现有的 A/B/C/D 音色简称混淆。

## 验收标准

- 360×900 浅色 / deep：同屏首屏出现 `A/B 轨` 入口；面板打开后 A、B 两卡完整显示，按钮 ≥44px，无横向溢出、无控件重叠、无 `NaN`。
- 谱面：原 M/S 胶囊和热区消失；轨头只在有状态时显示灰色 `M` / `S` 字，点击不会触发静音 / 独奏。
- 双轨发声：默认 497 音符事件；B 静音 236、A 静音 261、两轨独奏 497；面板按钮与探针 `togglePairMute()` / `togglePairSolo()` 结果一致。
- 音量：A 100 / B 100 时两轨事件不变；A 降到 0 时 A 轨总线增益为 0、B 不变；音量调节不暂停播放。
- 音色：A 选任意音色只影响 A 事件，B 保持自己的音色；切音色暂停并保留 tick。
- 持久化：保存同屏、M/S、A/B 音量、A/B 音色后 reload，`__m1.pairState()` 与面板值全部恢复；旧 `gpMeta` 无新字段时默认 100 / 当前全局音色。
- 单轨：A/B 单项仍只有一套谱表，无 `A/B 轨` 入口、无双轨面板，全局音色 / 音量 / capo 正常。
- 真实样本 `难忘的一天 尾奏solo 新修指法 练习.gp`：A「音轨 1」、B「Steel Guitar」、B `Capo 1 品` 仍首屏可见；两轨 33 小节共享列宽与播放线不回归。

## 代码落点

- `gp-lite/engine/proto/tab-render-svg.js`：删除 `drawPairToggle()` 与 `data-pair-action` 输出；改为 `drawPairStateMarks()`，只画不可点的 `M` / `S` 状态字；`drawPairHeader()` 不再依赖 `pairMute` / `pairSolo` 做交互。
- `gp-lite/engine/pages/player.template.html`：
  - 新增 `pair-mix` 入口胶囊与 `pair-panel` 底部抽屉；`renderPairPanel()` 生成两张轨卡。
  - 新增 `pairVolume`、`pairVoice`、`trackBuses`；`getTrackBus(index)`、`trackVolumeGain(percent)`、`applyPairVolume()`。
  - `makeNote()` 在同屏按 `event.trackIndex` 选轨总线和 `pairVoice`；单轨仍用 `currentVoice` 与 `getNoteBus()`。
  - `togglePairState()` 改由面板按钮调用；删除 SVG 点击代理与 `pairControlAt()`。
  - `persistGpMeta()` 写入 `pairVolume` / `pairVoice`；`loadGpScore()` 读取并归一化。
  - `window.__m1` 增加 `pairVolume`、`pairVoice`、`setPairVolume()`、`setPairVoice()` 探针。
- `gp-lite/engine/proto/audio-scheduler.js`：M19 已为双轨事件写入 `trackIndex`，M20 只消费，不改事件生成语义。
- `gp-lite/engine/tests/gpif-multitrack.test.mjs`：补双轨事件 `trackIndex` 完整性、每轨 `capo` 与事件计数基线；音量 / 音色页面行为由 Edge 探针覆盖。
- 构建产物：`gp-lite/player.html`、`gp-lite/editor.html`。

## 边界 / 非目标

- 不做声像、EQ、压缩、效果器、每轨独立速度 / 循环 / 缩放 / 滚动。
- 不做三轨以上、混音台、轨排序、轨合并、轨编辑、GP 回写。
- 不做七弦、GP3–GP5、曲中变速。
- 不改 `tone-voices.js` 的音色库与包络；M20 只决定每轨用哪个已有音色。
- 不改变 M16 装饰音、M17 和弦图 golden、M18 单轨 A/B、M19 同屏布局的验收口径。

## 执行记录

- 2026-12-06：M19 任务书归档为 `docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-dual-track.md`；建立 M20 任务书。尚未改代码。
- 2026-12-06：M20 代码落地。`tab-render-svg.js` 删除 `drawPairToggle()`，改为不可点的 `M` / `S` 状态字；`player.template.html` 新增 `A/B 轨` 入口、底部双轨面板、每轨音量 bus、每轨音色路由和面板事件；`togglePairState()` / `setViewMode()` / `loadGpScore()` / 文件打开重置补齐 `pairVolume` / `pairVoice`；`__m1` 增加 `pairVolume`、`pairVoice`、`gains`、`setPairVolume()`、`setPairVoice()`、`openPairPanel()`。面板与「更多」互斥，Escape 优先关面板。
- 2026-12-06：补 `gpif-multitrack.test.mjs`：同屏 SVG 不再输出 `data-pair-action`；M/S 只画不可点状态字；原有双轨事件计数、`trackIndex`、每轨 `capo` 基线保持。
- 2026-12-06：同屏顶栏收口。`meta.is-pair` 下把音轨选择器收窄到 80px、`A/B 轨` 胶囊降为 10px 字号，避免新增入口把 `Key C major` 挤出可视区；单轨宽度不变。

## 验证记录

- `npm run build:gp-lite`：`gp-lite/player.html` 529,999 字节；`gp-lite/editor.html` 393,708 字节。
- `npm run check`：`检查通过：v0.2.4，46 个 JS 文件，SW 缓存与版本一致。`
- GP 引擎全量：39 个测试文件、136 tests、136 pass、0 fail。
- Edge 360×900 探针（真实样本 `难忘的一天 尾奏solo 新修指法 练习.gp`）：
  - 单轨无 `A/B 轨` 入口；同屏入口出现，面板默认收起；入口文本 `A/B 轨`。
  - 面板打开后 A/B 两卡、轨名、`Capo 1 品`、33 小节、2 个音量推子、2 个音色下拉；M/S 按钮实测 44px；无横向溢出；无 `NaN`。
  - 谱面 `data-pair-action` 为 0；M 状态只出现 1 个不可点状态字。
  - 默认同屏 497 音符事件；A 音量 40% 时轨总线增益 0.16；播放中降到 0 时增益 0 且不暂停；切 A 音色暂停并保留 tick（约 646）。
  - `gpMeta` 保存同屏、A 静音、B 独奏、音量 35 / 70、A/B 音色 `saw2` / `tri2`，reload 后全部恢复，面板控件回显一致。
  - 旧 `gpMeta` 无新字段：默认单轨 A、音量 100 / 100、音色跟随全局，无报错。
  - deep 主题下面板贴底、无横向溢出、无 `NaN`。
- 截图：`dist/m20-panel-360x900.png`、`dist/m20-panel-360x900-deep.png`。
- dev APK：`dist/dev/GuitarShell-dev-20261206-1651-7e97ca9.apk`，5,143,819 字节，对应提交 `7e97ca9`；已安装真机 `ca14b16`，首页 `dev 1651`。
- 助手真机自检：打开真实双轨样本后同屏首屏正常，顶栏 `4/4`、`Key C major` 完整露出，`A/B 轨` 入口未挤压调号；面板两卡、`Capo 1 品`、33 小节、两个 100% 音量、音色下拉完整；关闭面板并返回书架正常。以上仅为助手 ADB 自检，不代替用户本人验收。
- 用户真机验收：2026-12-06 对 `dev 1651`（`GuitarShell-dev-20261206-1651-7e97ca9.apk`）回复“验证无问题”，M20 验收通过，并指定以该 dev 版作为 `0.2.5` 发布。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；同屏涉及布局边界，完成后至少补 360 宽浅色 / deep 与真实双轨样本。
- 每个阶段性任务完成立即推送 `dev`，不攒批量；代码完成后跑 `npm run check` 与 GP 引擎全量单测。
- 只在用户明确要求时出 dev 包；未经用户本人真机验收与当轮明确“发布”，不推 `main`、不打 tag、不建 Release。
- 阶段结束把本文件归档为 `docs/archive/0.2.X/CURRENT_TASK-0.2.4-dev-gp-pair-controls.md`，再重建新的 `CURRENT_TASK.md`。



