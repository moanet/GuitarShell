# CURRENT_TASK-0.2.3-dev-gp-import-batch3

> 状态：M8–M12 已完成并归档（2026-12-04）；解析 / 谱面 / 报告完成，音频质量问题转音频专项（候选 0.2.4）
> 基线：`0.2.3` / `versionCode 144`
> 当前批次：`M8–M12` GP 导入 v2 第三批
> 编号：本轮统一用 `M8`、`M9`、`M10`、`M11`、`M12`；第二批 `M5–M7` 已归档到 `docs/archive/0.2.X/CURRENT_TASK-0.2.3-dev-gp-import-batch2.md`。
> 关联方案：[docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)
> 音频专项：[docs/GP_AUDIO_ISSUES.md](GP_AUDIO_ISSUES.md)
> 真实样本基线：[docs/GP_REAL_COVERAGE-0.2.3.md](docs/GP_REAL_COVERAGE-0.2.3.md)

## 当前阶段

`0.2.3` dev 继续。第二批 `M5–M7` 已收口，第三批转做技巧扩展：推弦、普通揉弦、Let Ring / Ghost、震音 / 装饰音、人工泛音。M8 的解析、谱面、报告与真实样本已完成，真机谱面已确认，但用户反馈推弦音频不好，音频部分挂起后续重做，不阻塞第三批；M9 已完成普通揉弦的解析、谱面、发声 LFO、合成样本与真机谱面 / 报告验证，但用户反馈听不出揉弦与普通音的差别，音频转后续重做；M10 已完成 Let Ring / Ghost 的解析、发声、谱面、真实 / 合成样本与真机验证，但用户反馈 Let Ring 只剩强度不变的延长、Ghost 弱化不够明显，音频转后续重做；M11 已完成 Trill / Grace 的解析、短音序列、谱面、合成样本与真实样本验证，真机谱面 / 报告已确认，但用户反馈震音没有震动感、装饰音谱面只显示主音未显示装饰音本音，两项转后续重做，不阻塞第三批；M12 已完成自然 / 人工 / pinch 泛音的解析、实际音高覆盖、AH 谱面与报告调整，合成样本与真实自然泛音真机验证通过。

第三批的样本现实要先说清楚：18 份主审计集里 `LetRing` 有真实出现（`白色公路.gp` 2 处、`难忘的一天 尾奏solo 新修指法 练习.gp` 261 处），`Grace` 也有真实样本（按首轨口径合计 6 份 35 处，其中 `白色公路.gp` 18 处），`Bend` / `Bended`、`Vibrato`、`Ghost`、`Trill`、`PinchHarmonic` 在主审计集里为 0。补充真实样本 `dist/gp-import-samples/guitarpro8__faulty.gp`（Marooned，98 小节）后，M8 有 144 处真实 `Bended`，M12 有 66 处 `Harmonic`；`Trill` 在本地真实样本中仍为 0。没有真实样本的项继续用结构正确的合成 GPIF 夹具，并在覆盖文档保留缺口标注，不拿合成样本冒充真实覆盖。

执行顺序按 `M8 → M9 → M10 → M11 → M12`。每完成一项立即更新本文件、跑门禁并推送 `dev`，不攒批量。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| M8 | 推弦 / 预推弦 / 释放 | P1 | `Bended` / `Bend` 的时间点与目标音高进入谱面和发声；报告不再记为降级 | 谱面完成，音频待重做 |
| M9 | 普通揉弦（`Vibrato`） | P1 | 只做普通揉弦的谱面标记与周期音高变化；`VibratoWTremBar` 不做 | 谱面 / 报告完成，音频待重做 |
| M10 | Let Ring / Ghost | P1 | `LetRing` 延长发声，`Ghost` 弱化并保留幽灵音标记；两者不互相误判 | 谱面 / 报告完成，音频待重做 |
| M11 | 震音 / 装饰音 | P1 | `Trill` 与 `GraceNote` / `Grace` 的短音序列、主音衔接和谱面标记 | 谱面 / 报告完成，震音音频与装饰音本音显示待重做 |
| M12 | 人工泛音 / 复杂泛音 | P1 | 区分自然泛音与人工泛音，按实际发声口径处理，不再只当简单自然泛音 | 谱面 / 报告完成，合成与真实自然泛音已验证 |

执行顺序按 `M8 → M9 → M10 → M11 → M12`。M8 / M10 / M12 是发声与谱面都能感知的变化；M9 / M11 以听感和标记为主。

## M8–M12 验收口径

### M8 推弦 / 预推弦 / 释放

- 背景：`DEGRADED_FLAGS` 目前把 `Bended` / `Bend` 统一记成“推弦 / 预推弦 / 释放”降级；`tone-voices.js` 已有 `bends` 的 `step` / `glide` 能力，但 GP 解析没有把推弦点写进 `modifier` 或调度事件。
- 代码落点：`gpif.js` 的音符属性读取与 `noteTech()`；`model.js` 新增 `modifier.bend()`；`audio-scheduler.js` 的 `buildNoteEvents()`；`tab-render-svg.js` 的品数标记；`player.html` / `editor.html` 内嵌解析器同步。
- 目标：读取 `Property name="Bend"` 下的 `BendPoint`（`BendOffset` 0–60 归一化为音符时值比例，`BendValue` 按 1/4 音换算为 `value / 2` 半音）；同时读取 GP8 简式 `Property name="Bended"` 的 `BendOrigin*` / `BendDestination*`（0–100 时值百分比与全音百分比）；保留“起手即高”的预推弦、保持段和回落释放。谱面画推弦箭头与目标音程，发声按时间点改音高，报告不再把推弦计入降级。
- 实现：`gpif.js` 的 `bendPoints()` 同时支持 `BendPoint` 与 GP8 简式；`bendFloat()` 读取 `Float` 属性；`modifier.bend` 保存 `points` / `kind` / `text`；`audio-scheduler.js` 首点 `step`、后续点 `glide`；`tab-render-svg.js` 输出 `bend-mark`。GP8 的 `100` 对应全音（2 半音），`150` 对应 1½ 音。
- 验收：合成 GPIF 同时含全音推弦、半音预推弦后释放；断言 `modifier.bend.points` 的 `at` / `semitones`、`buildNoteEvents()` 的 `bends[].midi` / `atSeconds`、SVG 含 `bend-mark`；报告 `mapped` 有推弦计数、`degraded` 不再有 `bend`；360×900 无 `NaN`。
- 实际验证：`gpif-bend.test.mjs` 4/4，全量 `89/89`，`npm run check` 通过；真实样本 `guitarpro8__faulty.gp` 98 小节、144 处推弦全部映射，360 宽 144 个 `bend-mark`、无 `NaN`；dev 包 `GuitarShell-dev-20261204-1438-59a9d0d-dirty.apk` 在 Android 13 `ca14b16` 打开 Marooned，Info 显示“推弦 144”，第 33 小节可见上推箭头与 `½`。谱面 / 报告已确认；用户反馈推弦音频不好，音频部分标记为后续重做，不阻塞第三批。
- 边界：不做摇把、不做推弦之外的连续弯音曲线；GP 推弦点缺失、值全为 0 或偏移不可解析时按普通音处理，不猜时间点。

### M9 普通揉弦（`Vibrato`）

- 背景：`Vibrato` 与 `VibratoWTremBar` 现在都在降级列表；普通揉弦应当有谱面 `vib` 标记和可听的周期音高变化，摇把颤音明确不做。
- 代码落点：`gpif.js` 的 `Vibrato` 读取；`model.js` 新增 `modifier.vibrato()`；`tone-voices.js` / `audio-scheduler.js` 的周期音高；`tab-render-svg.js` 的 `vib` 波浪线；运行时内嵌解析器同步。
- 目标：普通 `Vibrato` 写 `modifier.vibrato`，发声在音符持续段内做有界周期音高摆动；`VibratoWTremBar` 继续降级并保留报告，不误标成普通揉弦。
- 验收：合成 GPIF 含普通 `Vibrato` 与 `VibratoWTremBar` 各一条；断言前者进入 `mapped` 且有 `modifier.vibrato` / SVG `vibrato-mark`，后者仍在 `degraded`；调度器有周期音高计划；360×900 无 `NaN`。
- 边界：揉弦速率 / 深度先用固定可听参数，不读 GP 的曲线细节；不做摇把；不在长音上叠加推弦与揉弦的冲突计划，冲突时推弦优先。
- 实际验证：`gpif-vibrato.test.mjs` 4/4，全量 `92/92`，`npm run check` 通过；合成样本 `m9-vibrato-test.gp` 2 小节 8 音符，普通揉弦 4、摇把颤音降级 1，360 宽 4 个 `vibrato-mark`、无 `NaN`；真实样本 `guitarpro8__faulty.gp` 98 小节，普通揉弦 0，`VibratoWTremBar` 22 处 Beat 属性覆盖 48 个音符，全部进入“摇把颤音”降级、无普通揉弦误标；dev 包 `GuitarShell-dev-20261204-1503-9b5fffe-dirty.apk` 在 Android 13 `ca14b16` 导入合成样本，Info 显示“揉弦 4 / 摇把颤音 1”，第 1 小节首音、第 2 小节第 1/2/4 拍有波浪标记，第 2 小节第 3 拍摇把颤音无标记。谱面 / 报告已确认；用户反馈听不出揉弦与普通音的差别，音频转后续重做。

### M10 Let Ring / Ghost

- 背景：`LetRing` 与 `Ghost` 都在降级列表；真实样本只有 `LetRing` 出现，`Ghost` 为 0。两者语义相反：Let Ring 要延长，Ghost 要弱化，不能都按普通音。
- 代码落点：`gpif.js` 的 `noteFlagOn()` 与 `fretOf()`；`model.js` 的 `fret` 通过附加字段透传；`audio-scheduler.js` 的同弦下一音 / 小节末截断；`tab-render-svg.js` 的幽灵音括号；运行时内嵌解析器同步。
- 目标：`LetRing` 写 `fret.let_ring`，发声延长到同弦下一个起音前或本小节末（取更早者），不跨过下一次拨弦；`Ghost` 写 `fret.ghost`，力度约 0.45、画括号标记，但仍发声；两者同时出现时按 Ghost 弱化 + Let Ring 延长，不互相覆盖。
- 验收：真实 `白色公路.gp` 的 `LetRing` 进入 `mapped` 且有计数；`难忘的一天 尾奏solo 新修指法 练习.gp` 的 261 处 `LetRing` 位于第 2 轨，当前首轨读取口径下不计入 App 覆盖，只在解析器级用 `trackIndex: 1` 校验；合成 GPIF 的 Ghost 断言力度、标记与报告；`LetRing` / `Ghost` 不再出现在 `degraded`；360×900 无 `NaN`。
- 实际验证：`gpif-letring-ghost.test.mjs` 3/3，全量 `96/96`，`npm run check` 通过；真实 `白色公路.gp` 首轨 40 小节 454 音符（M11 把 18 个装饰音 Beat 从普通音口径剔除；旧口径 472），`Let Ring 2`、`degraded` 仅自然泛音 6（无 Let Ring），两个 Let Ring 事件均延到小节末、360 宽无 `NaN`；`难忘的一天` 第 2 轨 `trackIndex: 1` 解析出 261 处 `LetRing`，首轨“音轨 1”本身为 0；合成样本 `m10-letring-ghost-test.gp` 2 小节 8 音符，`Let Ring 2 / 幽灵音 2`，第 1 小节 `(5)`、第 2 小节 `(7)` 括号可见；dev 包 `GuitarShell-dev-20261204-1522-8e077d0-dirty.apk` 在 Android 13 `ca14b16` 导入后 Info 与谱面一致，播放 4.0 s 正常结束。用户反馈 Let Ring 延长时值正确但无自然渐弱、Ghost 弱化不明显，音频转后续重做。
- 边界：Let Ring 不无限延长，不跨小节追音；Ghost 不做人工泛音或闷音；真实样本没有 Ghost，覆盖文档继续标缺口。

### M11 震音 / 装饰音

- 背景：`Trill` 与 `GraceNote` / `Grace` 都在降级列表；这两类都会改变主音前后的短音序列，不能只画一个静态标记。
- 代码落点：`gpif.js` 的 `Trill` / `GraceNote` / `Grace` 读取；`model.js` 的 `modifier.trill` / `modifier.grace`；`audio-scheduler.js` 的短音事件；`tab-render-svg.js` 的 `tr` 与倚音斜线；运行时内嵌解析器同步。
- 目标：`Trill` 读辅助品并生成主音与辅助音交替的短序列，主音仍按原 tick 起音；`GraceNote` / `Grace` 读装饰音品数与弦号，在主音前极短起音并快速接到主音；谱面分别画 `tr` 与斜线小音符。实现前先用合成夹具确认 GPIF 的真实字段名，不猜结构。
- 验收：合成 GPIF 含 `Trill` 与 `GraceNote` 各一条；断言交替次数、装饰音提前量、主音 tick 不被改写、SVG 含 `trill-mark` / `grace-mark`；报告不再把两者记为降级；360×900 无 `NaN`。
- 实现：`gpif.js` 新增 `trillOf()`，同时兼容 Note 直下 `<Trill>` 与 `Property name="Trill">`，节点文本按 MIDI 读、按本弦空弦换算品数，写 `modifier.trill`（`period_ticks 120` / `max_changes 16`）；新增 `graceNotesOf()` 读取 Beat 级 `<GraceNotes>BeforeBeat</GraceNotes>` / `OnBeat`，从装饰音 Beat 的 Note 取弦号 / 品数，`BeforeBeat` 提前 60 tick（32 分音符）、`OnBeat` 提前 30 tick，写 `event.graces`；Voice 遍历跳过装饰音 Beat 且不累加 tick，主音 tick 不被推后。`audio-scheduler.js` 的 `buildGraceEvent()` 在主音前生成 `cut:true` 短事件；`tone-voices.js` 的 `normalizeTrill()` 把 trill 转为 `mode:"step"` 的主音 / 辅助音硬切换，有 trill 时不叠 vibrato、有推弦时不叠 trill。`tab-render-svg.js` 新增 `trill-mark`（`tr`）与 `grace-mark`（斜线小音符）。
- 实际验证：`gpif-trill-grace.test.mjs` 5/5，全量 `100/100`，`npm run check` 通过（`v0.2.3`、46 个 JS 文件、SW 缓存一致）；合成样本 `m11-trill-grace-test.gp` 1 小节 3 音符，Info 显示“映射 3 类 / 5 项：音符 3、震音 1、装饰音 1；降级 0 类 / 0 项”，第 1 小节高音 E 7 品上方有 `tr`、B 弦 7 品左侧有斜线小音符，播放 2.0 s 正常结束；真实 `白色公路.gp` 首轨 40 小节 454 音符、`装饰音 18`、`degraded` 仅自然泛音 6，360 宽 18 个 `grace-mark`、无 `NaN`，真机 Info 与解析一致，第 2 小节 D 弦 2 品左侧可见倚音斜线。dev 包 `dist/dev/GuitarShell-dev-20261204-1544-7cce39b-dirty.apk`（`5,106,250` 字节，SHA-256 `8429D921C61B5F31AE84E269EB2A723AB9E4A5D86A1AA7EF4414EC1C320D26A5`）安装到 Android 13 `ca14b16`；真实样本因导入器按内容哈希去重，使用附标记副本 `m11-white-road-v2.gp` 导入，乐谱内容不变。谱面 / 报告已确认，音频待用户听感验收；用户反馈震音没有震动感、装饰音谱面只显示主音（如主音 3 未显示辅助音 2），两项转后续重做，不阻塞 M12。
- 边界：不做长震音的自由速率曲线，不做多装饰音组合；GP 字段缺失时保留普通音并报告，不伪造装饰音。

### M12 人工泛音 / 复杂泛音

- 背景：`harmonicKind()` 已能区分 `natural` / `artificial`，`fretOf()` 却把所有泛音压成 `{ harmonic: 品数 }`，发声按同品普通音高，报告把人工泛音记成“按自然泛音口径”降级。
- 代码落点：`gpif.js` 的 `harmonicKind()` / `fretOf()`；`model.js` 的 `fret.harmonic` 结构；`audio-scheduler.js` 的 `noteMidi()`；`tab-render-svg.js` 的泛音菱形；运行时内嵌解析器同步。
- 目标：保留 `harmonic.type`（`natural` / `artificial`）与停指品；自然泛音维持现有同品发声口径并在报告里明确标注；人工 / pinch 泛音优先用 GP 提供的实际发声音高（`Midi` / `Pitch`），缺失时才用明确的八度上移兜底，不再混同为自然泛音。谱面对人工泛音加可区分的 `AH` 标记。
- 验收：合成 GPIF 同时含自然泛音、`PinchHarmonic` 与 `HarmonicType=Artificial`；断言 `fret.harmonic.type`、实际 `midi` 差异、SVG 标记；报告 `artificial_harmonic` 降级归零或只剩明确兜底项；360×900 无 `NaN`。
- 实现：`model.js` 把 `fret.harmonic` 从裸数字改成 `{ fret, type, hfret, midi, fallback }`，保留 `natural` / `artificial` / `pinch` 与停指品；`gpif.js` 新增 `pitchMidiOf()` / `harmonicMidiOf()` / `harmonicOf()`，人工 / pinch 优先读 `ConcertPitch`、再读 `TransposedPitch`，缺失时按 `openMidi + fret + 12` 兜底并在 `harmonic.fallback` 标记；自然泛音继续 `midi:null`、按同品普通音高发声；`buildImportReport()` 改为 `natural_harmonic` / `artificial_harmonic_fallback`，删除旧 `harmonic_pitch` / `artificial_harmonic`。`audio-scheduler.js` 在 `collectNoteHeads()` 覆盖人工 / pinch 的实际 MIDI，事件带 `harmonic_type` / `harmonic_fallback`；`numericFret()` 兼容旧数字结构。`tab-render-svg.js` 保留菱形，人工 / pinch 额外画 `AH`（`harmonic-artificial-mark`）。
- 实际验证：`gpif-harmonic.test.mjs` 3/3，全量 `104/104`，`npm run check` 通过（`v0.2.3`、46 个 JS 文件、SW 缓存一致）；合成样本 `m12-harmonic-test.gp` 1 小节 4 音符，`mapped 泛音 4`，`degraded` 为自然泛音 1 + 人工 / pinch 缺实际音高 1，事件 MIDI `[67, 73, 73, 90]`，360 宽 3 个 `AH`、无 `NaN`；真机 Info 显示“泛音 4、降级 2 类 / 2 项”，G 弦 12 品菱形无 `AH`、B 弦 2 品两处与高音 E 7 品菱形带 `AH`，播放 2.4 s 正常结束。真实 `白色公路.gp` 首轨 6 处自然泛音，Info 显示“泛音 6、降级 1 类 / 6 项：自然泛音按同品普通音高 6”，播放 2.0 / 171.4 s 正常。真实首轨人工 / pinch 泛音为 0，只由合成夹具验证，不声称真实覆盖。dev 包 `dist/dev/GuitarShell-dev-20261204-1609-43901e2-dirty.apk`（`5,109,845` 字节，SHA-256 `F8BFAEE66154B67A5C4E3805A1E96CE483189BBA2AF29EEF04C7B498E102DF9D`）安装到 Android 13 `ca14b16`。用户反馈泛音音效与普通音没有差别，转音频专项 A6。
- 边界：不实现泛音节点物理建模；不扩大到 7 / 8 弦；GP 没给实际音高时只能兜底并在报告写清楚，不声称完全还原。

## 回归与发布口径

- 小修回归固定先跑 360×900/deep 一组（四抽一）；触及边界再升级。
- `M8`、`M9`、`M10`、`M11`、`M12` 都改变用户可见的谱面或发声，完成后需要真机抽查；每项先出 dev 包，不直接改正式版号。
- 代码批次完成后跑 `npm run check` 与 GP 引擎单测；每个阶段性任务完成立即推送 `dev`。
- 未在真实样本出现的技巧，必须在 `docs/GP_REAL_COVERAGE-0.2.3.md` 的后续版本里保留“无真实样本”标注；合成夹具只能证明结构分支。
- 第三批不预占版本号，是否进入下一个稳定版在批次收口时再定。

## 后续批次

| 批次 | 包含 | 状态 |
| --- | --- | --- |
| 第四批 `M13–M14` | M13 和弦指法图保真；M14 D.S. / D.C. / Coda / Fine | 未开工 |