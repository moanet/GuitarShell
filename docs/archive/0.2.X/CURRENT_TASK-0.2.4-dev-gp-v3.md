# CURRENT\_TASK-0.2.4-dev-gp-v3

> 状态：M16 已完成（含同弦连续装饰音修正），M17 已完成，M18 代码完成、待真机复验（2026-12-06）
> 基线：
>
> `0.2.4`
>
>  / 
>
> `versionCode 145`
>
> （已发布）
> 目标版本：未锁定
> 当前批次：GP 导入 v3 第一批 
>
> `M16–M17`
>
>  已完成；
>
> `M18`
>
>  双轨二选一播放代码完成，待真机验收
> 关联方案：
>
> [docs/GP_IMPORT v3.md](docs/GP_IMPORT%20v3.md)
> 上一版：
>
> [docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)
>
> ，已冻结
> 音频专项：
>
> [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)
>
> ，独立版本，不进 v3
> **发布授权硬门禁**
>
> ：本轮只做 dev；未经用户当轮明确说 “发布” 且本人真机验收通过，不改正式版本号、不推 
>
> `main`
>
> 、不打 tag、不建 Release。助手 ADB / 截图 / 自动化不算验收，历史偏好不算授权。详见 
>
> `TASK.md`
>
>  §6.1。

## 当前阶段

v2 已冻结。v3 接三个非音频缺口：前两个从 v2 转出，第三个是用户新定的双轨能力。



1. `M16` 装饰音本音显示：已完成，并修正同弦连续装饰音。`drawGraces()` 消费 `grace.notes`，按谱面顺序逐个绘制斜线小音符与品数；`gpif.js` 合并连续多个 `GraceNotes` Beat，并保留每个装饰音的 `HopoOrigin` / `HopoDestination`；多装饰音组把连音线画在装饰音之间与 “最后一个装饰音→主音” 上，不再沿用前一音到主音的长弧；`tab-layout.js` 按装饰音数量加宽目标音前空隙。真实 `一了白了.gp` 第 3 小节 `3-h-5-p-3` 现显示装饰音 `3`、`5` 与 `h`、`p` 两条短弧，品数在斜线左侧，`h/p` 抬高避免压字。

2. `M17` 和弦图自动化 golden 补强：已完成。新增 `tab-gp-chord-diagram.svg` 与专项 golden，覆盖 C / Cm / D / Dm、`baseFret=5` 的 D / Dm、`data-source="gp"`、`5fr` 与横按胶囊。

3. `M18` 双轨导入与二选一播放：同一份 GP 保留两条 6 弦非打击乐轨；播放页只显示、只播放当前选中的 A 或 B，切轨保留播放位置；不做上下同屏，双轨同屏留 M19 后续候选。

M8–M12 的音频听感 / 音高问题 A1–A6 不在本任务书内，统一留在 [docs/GP\_AUDIO\_ISSUES.md](docs/GP_AUDIO_ISSUES.md)，作为独立音频版本开发。

## 阶段任务表



| ID  | 任务               | 优先级 | 目标                                                                                                                         | 状态         |
| --- | ---------------- | --- | -------------------------------------------------------------------------------------------------------------------------- | ---------- |
| M16 | 装饰音本音显示          | P1  | `drawGraces()` 消费 `grace.notes`，在斜线小音符旁逐个显示本音品数；`BeforeBeat` / `OnBeat` 都成立，同一主音前连续多个装饰音按谱面顺序全部保留、不互相覆盖；目标音前按装饰音数量留出数字可读间距 | 已完成        |
| M17 | 和弦图自动化 golden 补强 | P2  | 为 `DiagramCollection` 自定义 Voicing 补独立 SVG golden，覆盖 C / Cm / D / Dm、高把位 `baseFret=5`、横按、`data-source="gp"`、`5fr`           | 已完成        |
| M18 | 双轨导入与二选一播放       | P1  | 导入并保留两条 6 弦非打击乐轨；播放页只显示、只播放当前选中 A 或 B，切轨保留播放位置；B 轨 `capo` 可见、不因单个扫弦把整首谱拆成两行；不做上下同屏、七弦、GP3–GP5 与曲中变速                        | 已完成（待真机复验） |

## 验收标准

### M16



* 合成样本 1 小节 3 音符：`tr` 与装饰音本音数字同时可见，无 `NaN`。

* `白色公路.gp` 首轨 18 处 `Grace`：每个 `grace-mark` 都带本音品数，360 宽不压住主音、不越出谱面行；装饰音数字与前一个音至少留出 24 dp 中心距。

* 真机 `ca14b16` 抽查：本轮按用户明确要求跳过；以单测、360 宽 SVG 预览和真实样本计数代替。

* 只改谱面显示，不改装饰音提前量、发声、报告计数与音频调度。

### M17



* golden 覆盖 C / Cm / D / Dm 与 `baseFret=5` 的 D，包含 `data-source="gp"`、`data-base-fret="5"`、横按胶囊与 `5fr`。

* 快照按 CRLF 归一化后稳定；渲染器无意改动时测试失败。

* 如果评审认为现有结构断言已足够，必须在 v3 方案写明 “豁免 golden” 的理由与范围，并把 M17 标为 “已豁免关闭”。

### M18（摘要，详见 v3 §6）



* 导入报告显示 2 条已采用轨；单轨文件行为不变，不出现轨选择器以外的布局变化。

* 双轨样本 A/B 都能单独显示和播放；任一时刻只有一套谱表、只有一条轨发声，360 宽无 `NaN`。

* `难忘的一天 尾奏solo 新修指法 练习.gp` 选 B 时 261 处 `LetRing` 可见；切轨保留当前小节 /tick。

* 7 弦不渲染；若后面还有 6 弦轨，跳过 7 弦继续导入；整份只有 7 弦才拒绝。

* 上下同屏不在 M18，留 M19 后续候选；不做 A/B 同时发声、静音 / 独奏。

## 执行记录



* 2026-12-06 M16：`drawGrace()` 接收 `grace` / `metrics`，输出 `grace-fret` 本音品数；同一弦前一音过近时自动上移。`gpif-trill-grace.test.mjs` 扩到 7 条，覆盖 `BeforeBeat`、`OnBeat`、多个装饰音与 360 宽无 `NaN`。`npm run check` 通过；GP 引擎全量 118/118 通过；`白色公路.gp` 首轨 18 处 `Grace` 输出 18 个 `grace-fret`，无 `NaN`。360 宽预览 `dist/m16-preview-360x900.png` 已检查。按用户要求跳过真机，未构建 dev APK。

* 2026-12-06 M16 间距修正：用户指出第 1、3、5 小节装饰音品数仍与前音重叠。`tab-layout.js` 新增 `graceGapsOf()`，在装饰音目标 tick 前预留 14 dp；`tickToX()` 从行宽中扣除这段空隙，`xToTick()` 改为二分反查并补边界夹紧。`gpif-trill-grace.test.mjs` 扩到 8 条，新增真实样本中心距 ≥24 dp 与坐标往返断言。`node --test gp-lite/engine/tests/*.test.mjs` 119/119 通过；`npm run check` 通过；已重建 `player.html` / `editor.html`。360 宽预览第 1 小节 G 弦已呈 `0·2 2/4` 分离效果，第 3 / 5 小节同模式。

* 2026-12-06 M16 连续装饰音修正：用户指出 `一了白了.gp` 第 3 小节原谱为同弦 `3-h-5-p-3`，装饰音应为 `3` 和 `5`，旧显示只剩 `5`。`gpif.js` 将 `graceNotesOf()` 改为按弦返回数组，连续多个 `GraceNotes` Beat 合并到下一个主音，`pendingGraces` 不再覆盖；`tab-render-svg.js` 改为 `drawGraces()`，逐个输出 `grace-mark` / `grace-fret` 与 `data-grace-index` / `data-grace-count`；`tab-layout.js` 的 `graceGapsOf()` 改为 `14 + 10 × (n-1)` dp。`gpif-trill-grace.test.mjs` 新增同弦连续两个装饰音与真实样本断言；GP 引擎全量 131/131 通过，`npm run check` 通过。360 宽预览 `dist/m16-grace-360x1700.png` 与放大图 `dist/m16-grace-zoom.png` 已检查，第 3 小节显示 `3`、`5` 两个装饰音。

* 2026-12-06 M16 连音线 / H-P 修正：用户反馈连音线仍画在 `0→3`、`5-p-3` 的 `p` 缺失、`h` 与下方 `3` 重叠。`graceNotesOf()` 为每个装饰音补 `hopo_origin` / `hopo_destination`；`drawNotes()` 在多装饰音时不再让前一真实音与主音配对画弧；`drawGraces()` 把整组左移、品数固定在斜线左侧，新增 `drawGraceSlur()` 画 `3→5` 与 `5→主音` 两条短弧并标 `h` / `p`，字母抬高避免碰斜线与品数；`graceGapsOf()` 改为 `14 + 12 × n` dp。`gpif-trill-grace.test.mjs` 增加两条 `grace-slur`、`h` / `p` 文本与左侧品数断言；GP 引擎全量 131/131 通过，`npm run check` 通过。360 宽预览 `dist/m16-grace-360x1700.png`、放大图 `dist/m16-grace-zoom.png` 与 6 倍细节图 `dist/m16-grace-detail.png` 已检查。构建 `0.2.4-dev.20261206-1527`（versionCode 145，`adf5c10`），安装到 `ca14b16` 并启动，真机复看待用户本人确认。M18 B 轨布局与 `capo 1` 可见性保持上一版结果。

* 2026-12-06 M18 真机反馈修正：B 轨一小节占两行，根因是 B 轨唯一的 1 个 `strum` 让 `hasStrumInScore=true`，`segCount()` 把所有 4/4 小节拆成 2 段；现改为只有真正含 `strum` 的小节才拆，真实 B 轨从 65 个 system 恢复为 33 个、一小节一行。`updateMeta()` 把 `Capo N 品` 胶囊移到首位，`switchTrack()` 状态文案补 `Capo N 品`；真实双轨探针确认 B 轨首屏可见 `Capo 1 品`、`#capo=1`、无 `NaN`。`gpif-multitrack.test.mjs` 增加 B 轨 33 个 system 与每小节一段断言；GP 引擎全量 131/131 通过，`npm run check` 通过。预览 `dist/m18-real-b-360x900.png` / `dist/m18-real-b-360x900-deep.png` 已检查。构建 `0.2.4-dev.20261206-1508`（versionCode 145，`0b9bb85`），安装到 `ca14b16` 并启动；真机抽查 B 轨 `Capo 1 品` 首屏可见、一小节一行。M16 样本 `一了白了.gp` 已推到 `/sdcard/Download/`，真机复看待用户本人确认。

* 2026-12-06 M17：`gpif-chord-diagram.test.mjs` 新增 golden 用例，使用 `fixtures/gp7-chord-diagrams.gpif` 在 1200 宽渲染，断言 8 张图、C / Cm / D / Dm、`baseFret=5` 的 D / Dm、`data-source="gp"`、`5fr` 与横按胶囊，再与 `proto/snapshots/tab-gp-chord-diagram.svg` 逐字对比。快照读取按 CRLF → LF 归一化，写入保持 LF。专项 6/6 通过；GP 引擎全量 120/120 通过；`npm run check` 通过。只补测试与快照，未改渲染行为。

* 2026-12-06 M18：`parseGpif()` 支持 `trackIndexes`，自动采用前两条 6 弦非打击乐轨；`makeScore()` 接受多轨，轨 id 固定 `guitar-1` / `guitar-2`，写入 `track_count` / `track_ids` / `track_names` / `selected_track_id`。导入报告新增 `used_tracks` / `unused_tracks` 与逐轨原因，并修掉多轨消息里把已采用 B 误列为 “未采用” 的拼接。7 弦轨可跳过，整份只有 7 弦才拒绝。`tab-layout` / `tab-render-svg` / `tab-timeline` / `play-plan` / `audio-scheduler` 显式接收 `trackIndex`。播放页新增 A/B 轨选择器，切轨只换当前轨谱表并保留 tick；播放中切轨停止并进入暂停，选择写回 `gpMeta.selectedTrackId`。新增 `gpif-multitrack.test.mjs` 9 条，含真实样本断言；GP 引擎全量 129/129 通过，`npm run check` 通过，`player.html` / `editor.html` 已重建。Edge 360×900 探针覆盖合成双轨与真实双轨：A/B 切换、播放中切轨、deep 主题、单轨隐藏选择器与重新打开恢复 B。真实样本位于 `I:\吉他\经典弹唱歌曲学习\难忘的一天 尾奏solo 新修指法 练习.gp`，解析为 A「音轨 1」/ B「Steel Guitar」，B 轨 33 小节、261 个音符全部带 `LetRing`，`capo 1`；B 轨 360 宽与 deep 预览已生成。真机验收待做。

每完成一项，回写本任务书、[docs/GP\_IMPORT v3.md](docs/GP_IMPORT%20v3.md) 与 `CHANGELOG.md` 的 `[Unreleased]`；阶段结束立即归档本文件并新建下一份 `CURRENT_TASK.md`。