# GP 导入专项方案

> 状态：技术 spike 已完成第一轮；首版范围已拍板，进入实现准备，尚未接入正式解析器。
> 基线：
>
> `0.2.2`
>
>  / 
>
> `versionCode 143`
>
> 。
> 首个落地版本：候选 
>
> `0.2.3`
>
> ，不预占版本号；正式版本以 
>
> `CURRENT_TASK.md`
>
>  为准。
> 定位：GP 导入专项的范围、能力、降级规则与验收口径。本文是专项决策文档，不是执行任务书，不替代 
>
> `CURRENT_TASK.md`
>
> 。
> 更新：2026-12-03。

## 1. 目标

让用户把 Guitar Pro 的 `.gpx` / `.gp` 谱导入 GuitarShell，以只读六线谱查看和播放。

首版不追求完整还原 Guitar Pro 的全部语义，而是保证：



* 文件能稳定识别、解析、打开；

* 首轨 6 弦吉他谱的核心音符、节奏、和弦、歌词、反复能读能播；

* 不能正确表达的内容不静默丢失，统一进入导入报告；

* 原始 GP 文件始终保留，解析结果可重新生成；

* 为后续 GP3–GP5、多轨、7/8 弦留出边界，但不在首版实现。

## 2. 已定决策与待验证边界



| 项       | 决策                                                                                     |
| ------- | -------------------------------------------------------------------------------------- |
| 产品定位    | 只读谱库。GP 导入后只查看、只播放，永久不做 GP 编辑与回写。                                                      |
| 首版格式    | `.gp`（GP7/8）与 `.gpx`（GP6）都支持；`.gpx` 经 spike 验证 BCFZ/BCFS 成本可控。                         |
| GP3–GP5 | 首版不支持，识别后给出专用提示；后续单独一版。                                                                |
| 解析方式    | 自研 GP 语义解析，不引入第三方 GP 解析器；`.gp` 为 ZIP + XML，`.gpx` 为 BCFZ/BCFS + XML。                   |
| 轨道      | 只显示一轨，不提供轨道切换；按文件顺序取第一个有音符的非打击乐轨，该轨必须是 6 弦吉他。                                          |
| 弦数      | 仅支持 6 弦；7/8 弦明确拒绝，不截前 6 弦。                                                             |
| 双声部     | 合并为一个事件流，保留所有发声点；冲突时优先主声部，报告标记。                                                        |
| 速度与拍号   | 按初始 BPM、初始拍号播放；曲中变化只检测并报告，不做完整速度 / 拍号映射。                                               |
| 反复      | 支持简单反复与一二结尾；导入器生成 `metadata.play_order`，播放器优先消费；谱面保留 GP 原始记号。D.S.、Coda 等跳转不做语义实现，报告提示。 |
| 变调夹     | 导入写 `metadata.capo`；播放器加载谱面时以谱面 capo 初始化，用户再手动改。                                       |
| 调弦      | 6 弦非标准调弦可导入；弦名按实际调弦动态生成，已知特殊调弦标注类型（如 `Drop D`），未知类型只标实际弦名。                             |
| 特殊技巧    | 能映射的映射，不能正确表达的降级为普通音符并计数报告，不静默丢弃。                                                      |
| 存储      | 原始 GP 文件是唯一事实源；解析结果是本地缓存，不进备份、不进云同步。                                                   |
| 编辑      | 不提供编辑、回写、“另存为 GTM” 等隐式编辑入口。                                                            |

## 3. 支持范围

### 3.1 文件格式



| 扩展名    | 实际格式                                      | 首版处理                                        |
| ------ | ----------------------------------------- | ------------------------------------------- |
| `.gpx` | Guitar Pro 6，BCFZ/BCFS 容器 + `score.gpif`  | 支持；5/5 可解包，JS 解包 + 文件系统解析 0.46–0.91 ms / 份。 |
| `.gp`  | Guitar Pro 7/8，ZIP + `Content/score.gpif` | 支持，解析 `score.gpif`。                         |
| `.gp3` | Guitar Pro 3，二进制                          | 不支持，提示 “当前版本暂不支持 GP3–GP5”。                  |
| `.gp4` | Guitar Pro 4，二进制                          | 不支持，同上。                                     |
| `.gp5` | Guitar Pro 5，二进制                          | 不支持，同上。                                     |

识别规则：



* 不能只信扩展名和 MIME。Android 文件选择器可能把 GP 文件报成 `application/octet-stream`。

* 先看文件头：`.gp` 以 `PK` 开头；`.gpx` 以 `BCFZ` 开头；GP3–GP5 在前 64 字节内含有 `FICHIER GUITAR` 旧二进制特征，文件头前可能有 1 字节长度前缀。

* `.gp` 再看 ZIP 内部：存在 `Content/score.gpif` 视为 GP7/8。

* `.gpx` 需要先解 BCFZ/BCFS，再读取其中的 `score.gpif`；实测内部文件名不是 `Content.xml`。

* 扩展名与实际结构不一致时，以实际结构为准，并在报告中提示原扩展名。

* 未知结构一律按 “不是可识别的 GP 文件” 处理，不进入解析。

### 3.2 轨道选择

首版只显示一轨。选择顺序固定为：



1. 按文件中的轨道顺序遍历。

2. 跳过打击乐轨。

3. 跳过没有任何音符的空轨。

4. 取第一个非打击乐、有音符的轨，作为候选轨。

5. 候选轨必须是 6 弦吉他：

* 6 弦且有音符：采用；

* 7/8 弦：拒绝整个文件，提示 “首轨为 7/8 弦，当前版本仅支持 6 弦吉他轨”；

* 非吉他轨（人声、钢琴、贝斯等）：拒绝整个文件，提示 “首轨不是 6 弦吉他轨”。

不自动跳到第二轨，不截取前 6 根弦，不把 7/8 弦降成 6 弦。

### 3.3 只读边界



* 书架卡片与播放器内都不出现 GP 编辑入口。

* 不提供 GP 回写、GP 另存、GP 导出。

* 不提供 “另存为 GTM” 作为隐式编辑路径；如果未来需要导出到 GTM，必须单独定义，不属于 GP 编辑能力。

* GP 原始文件允许删除、备份、云同步；这些操作只作用于原文件，不作用于解析缓存。

## 4. 非目标

首版明确不做：



* GP3、GP4、GP5 二进制解析；

* 多轨选择、轨道静音 / 独奏、多轨混音；

* 7 弦、8 弦、非吉他轨；

* 完整双声部排版与分声部编辑；

* 曲中变速的完整速度图与版面；变拍号只做小节拍号、谱面标识与节拍器，不做完整速度图；

* D.S.、D.C.、Coda、Fine 等跳转语义；

* 推弦、揉弦、闷音、Let Ring、点弦、Slap/Pop、震音、装饰音、复杂泛音的完整记谱与发声；

* 标准五线谱、音频 / MIDI 导出、GP 文件生成；

* GP 编辑与回写。

这些能力不是永久放弃，而是首版不承诺；其中 GP3–GP5 已确定后续单独一版。

## 5. 导入链路

建议链路：



1. 用户从书架导入，选择 `.gpx` / `.gp`。

2. 读取文件为 `ArrayBuffer`，计算文件哈希。

3. 按文件头与容器结构识别格式。

4. `.gp` 解 ZIP 取 `Content/score.gpif`；`.gpx` 解 BCFZ/BCFS 取 `score.gpif`。

5. XML 解析为 GP 中性语法树，不直接生成 DOM 去驱动渲染。

6. 按轨道规则选出唯一目标轨。

7. 将中性语法树映射为 GP-lite 的内部 `Score`。

8. 运行现有模型校验，生成导入报告。

9. 原始文件入库；解析结果写入本地缓存。

10. 打开 GP-lite 播放器，按 `scoreId` 读取原始 Blob 与缓存。

架构原则：



* 解析器与播放器解耦。解析器只负责 GP → 内部 `Score`，播放器只认内部 `Score`。

* 解析在异步任务或 Web Worker 中执行，避免大文件阻塞书架和播放器首屏；是否必须 Worker，由 spike 决定。

* 不使用 `localStorage` 传二进制或 Base64。GP 文件可能上 MB，`localStorage` 容量和字符串转换都不合适。

* GP-lite 通过 `scoreId` + IndexedDB 取原始 Blob；解析缓存也放 IndexedDB。

* 全流程离线，不依赖网络。

## 6. 数据映射

### 6.1 元数据



| GP 内容    | 内部字段                             | 首版处理                             |
| -------- | -------------------------------- | -------------------------------- |
| 标题       | `metadata.title`                 | 直接映射。                            |
| 作者 / 艺术家 | `metadata.artist`                | 直接映射。                            |
| 专辑 / 副标题 | `metadata.subtitle` 或报告          | 有则映射，没有则留空。                      |
| 初始速度     | `metadata.tempo_bpm`             | 取初始值。                            |
| 初始拍号     | `metadata.time_signature`        | 取初始值，作为无小节拍号时的回退。                 |
| 曲中拍号     | `measure.time_signature`         | 每个 master bar 写 `{ numerator, denominator }`；谱面在变化小节起点标注，节拍器按所在小节生成 click。 |
| 调号       | `metadata.key_signature`         | 有则映射。                            |
| 变调夹      | `metadata.capo`                  | 当前模型没有该字段，需要新增；播放器初始 capo 读取它。   |
| 调弦       | `track.tuning.strings` / `label` | 6 弦任意调弦可写入；六线谱左侧固定弦名是否动态化，见 6.5。 |
| 轨名 / 乐器  | `track` 扩展字段                     | 有则保留，用于导入报告与播放器信息。               |

### 6.2 小节与音符



* 小节按 GP 的 master bar 顺序生成，`start_tick` 按内部 `PPQ 480` 累积。

* 弱起小节写入 `measure.is_pickup` 与 `metadata.pickup_ticks`。

* 音符写入 `measure.items`，保留 `tick`、`duration`、`string`、`fret`、`kind`、`modifiers`。

* GP 的 1 弦为高音 E，内部 `tuning.strings` 目前也是 1 弦高音 E；导入时统一为内部 1–6 弦编号。

* 品位按内部模型夹到 0–24；超出范围时保留最近合法品并记警告。

* 附点、连音、三连音、休止、扫弦、和弦按现有 `kind` / `modifier` 映射。

* 击勾弦、滑音、简单泛音、重音、闷音 / 切音按现有能力映射。

* 同一 tick、同一弦的重复音符先去重；同音异弦不合并。

### 6.3 和弦与歌词



* GP 和弦名写入 `measure.chords`，按时间跨度生成 `start_tick` / `end_tick`。

* GP 自带和弦图指法不保证还原；首版用和弦名 + 本地和弦库重绘。特殊 Voicing 会和原谱不同，报告中提示。

* 歌词按 GP 的音节时间写入 `measure.lyrics`，保留 `tick` 与文本。

* 没有和弦名只有指法的和弦，尽量从指法推导名称；推导失败则只保留指法信息或降级为空，不编造和弦名。

### 6.4 反复与结尾



* `repeat_start` / `repeat_end` 映射到小节字段；repeat close 小节的 `Repeat@count` 写入 `measure.repeat_count`，缺省按 2 遍。

* `AlternateEndings` 按空白拆成遍号，例如 `1 3` 解析为 `[1, 3]`；标记所在小节是结尾组起点，组尾由下一个结尾标记或 repeat close 推导。

* 导入器生成 `metadata.play_order`：按实际演奏顺序列出 `{ measure_index, pass }`（`measure_index` 为 0-based 小节下标）。每一遍先播反复块公共前缀，再播该遍命中的结尾组；结尾组之后的尾段按线性顺序播放。

* 结尾组写回小节：`ending`（首遍号）、`ending_passes`、`ending_label`（如 `1,3`）、`ending_start` / `ending_end`（0-based）。跨小节结尾的每一小节都带同一组跨度，渲染器据此画一条连续顶线，只在真正起点画左竖线与编号、真正终点画右竖线；跨 system 时每行画一段，续段不重复编号。

* `report.structure` 输出 `{ repeatCount, repeatBlocks, endings, playOrder }`：`repeatCount` 取第一个反复块的次数，`repeatBlocks` 为 `{ startMeasure, endMeasure, count }`，`endings` 为 `{ startMeasure, endMeasure, passes }`，均 1-based。

* 某遍没有显式结尾时回退到最后一组，兼容 “只有 1 / 2 结尾、但 repeat count > 2” 的谱；超过 count 的遍号进入 `ending_unsupported` Warning，按最后一组播放。

* 结尾组在 repeat close 之后时，当前只取标记所在这一小节，不把后续整段误算成结尾；多小节 trailing ending 尚无真实样本。

* 嵌套 `|:` 进入 `repeat_nested` Warning，按外层反复处理；找不到 `:|` 进入 `repeat_open` Warning，按单遍处理；两者都不会进入无限循环。

* `play_order` 越界或非法时抛 Error 并回退反复解析，不按坏数据硬播；没有反复时 `playOrder` 为 `null`。

* D.S.、D.C.、Coda、Fine 仍不做完整语义，按线性顺序或简单反复处理，并在报告中列出。

### 6.5 双声部与调弦显示



* GP 同一轨的两个声部合并为一个事件流，保留所有发声点。

* 同一弦、同一 tick 冲突时，优先主声部；被覆盖的声部音符逐处生成 `Warning · voice_conflict`，消息为“已保留主声部，冲突声部不发声”，并进入 `report.degraded` 的 `voice_conflict` 计数。计数单位是**被覆盖的音符数**，不是冲突小节数。

* 冲突样本 `诗人的眼泪.gp` 第 1–4 小节共 6 处：第 1 小节 1、第 2 小节 2、第 3 小节 2、第 4 小节 1；报告为“降级 1 类 / 6 项：双声部同弦冲突，保留主声部 6”。

* 合并后节奏竖线、符干可能和原谱不完全一致；这是首版可接受的降级。

* 6 弦非标准调弦可导入。弦名必须按 `track.tuning.strings` 动态生成，不能再使用固定 `e/B/G/D/A/E`；spike 已实测 Drop D 低音弦会被错标成 `E`。

* 已知特殊调弦在谱面上标注类型（如 `Drop D`、`Open G`、`DADGAD`）；无法识别类型时只标注实际弦名，不猜类型。

* 首版调弦数据按 “高弦 → 低弦” 存入 `track.tuning.strings`，与现有 `audio-scheduler` 的弦号 1..6 对齐。

## 7. 降级规则

原则：**能正确表达的就映射；不能正确表达的就降级为普通音符或忽略，并在报告中按类型计数。** 不静默丢弃，不生成看似正确但实际错误的技巧符号。

### 7.1 直接映射



* 普通音符、休止、和弦、扫弦；

* 附点、连音、三连音；

* 击弦、勾弦、滑音；

* 简单自然泛音；

* 重音、闷音 / 切音；

* 简单反复、`1 2` / `1 3` 多遍结尾、repeat count > 2、跨小节结尾组；

* 歌词、和弦名、调弦、变调夹、初始 BPM、初始拍号与曲中变拍号。

### 7.1.1 直接映射验收矩阵

> 验收状态（2026-12-03，M8/M9 真机批次）：已通过。M1 已补休止、和弦时间跨度、附点、三连音、自然泛音、闷音与 3/4 / 6/8 拍号的字段证据；M2 已补扫弦；M3 已补歌词；M4 已补重音；M5 已补休止符绘制、附点 / 三连音记号、自然泛音视觉与发声、手掌闷音、切音，以及 3/4 / 6/8 的视觉补证；M6 已把 11.2 的报告字段与已映射 / 降级 / 忽略 / 不支持四类统计收进统一 `report`；M7 已补 `1 3`、repeat count > 2、跨小节结尾括号与真实双声部冲突；M8 已补 `Slide Flags` 滑入 / 滑出、循环起点 tie 目标与循环变速后的长音 / bend 重算；M9 已补 `Accent` 位掩码、真实 17 bars 的 `cut = 12` / `accent = 1`、小节级 3/4 与 6/8、按小节节拍器、第 11 小节回到 4/4 的标识，以及真实 `.gp5` 的 `gp_old_format` 拒绝路径；同时把 `.gp3/.gp4/.gp5` 纳入文件选择器 allowlist 与 GP 分支，真机上可直接选中旧格式文件并看到专用拒绝提示。剩余缺口是和弦指法图专项断言；真机批次已通过。本表是发布门禁；`已验`必须有单测、截图或真机证据，`待验 / 部分实现 / 缺实现`不得算完成项。

| 项目 | GPIF 字段 / 来源 | 当前映射 | 期望结果 | 样本 / 验收方式 | 状态 | 证据 / 缺口 |
| --- | --- | --- | --- | --- | --- | --- |
| 普通音符 | `Notes` | `kind.note` / `pluck` | 谱面音高与播放音高一致 | 真实样本 + 现有单测 | 已验 | `gpif-import.test.mjs` 基础样本 + `Marooned` 播放路径 |
| 休止 | 空 `Beat` / 无 `Notes` | `kind.rest` + `drawRests()` | 该拍画休止符，不发声 | `gpif-notation.test.mjs` + `m5-notation.gp` + 360×900 截图 | 已验 | 休止拍生成 `kind.rest`，按 `duration` 画全 / 二分横块、四分 / 八分折线；合成样本 `techStats.rest = 2`，SVG 有 `rest rest-quarter`；音频层不发声；`Marooned` 50 处、`白色公路` 1 处走同一分支；截图为矢量近似，不是 SMuFL 字形 |
| 和弦名 | `Beat/Chord`、`DiagramCollection` | 和弦名 + 指法图 | 名与图正确，时间跨度正确 | `gpif-mapping.test.mjs` + `guitarpro7__chords.gp` + 既有真机截图 | 部分实现 | D 0–960、Am 960–1920 已断言；真实样本 8 个和弦名；`guitarpro7__chords.svg` 与真机 `gs-chord-fixed2.png` 可见名称与指法图；指法图尚未纳入 M1 专项断言；自定义 Voicing 按 7.3 不做 |
| 扫弦 | `Beat/Properties/Property name="Brush"` → `Direction` | `kind.strum` | 箭头、方向、弦范围、播放顺序 | `gpif-strum.test.mjs` + `三套二节奏练习.gp` + 360×900 截图 | 已验 | 入口是 `Brush/Direction`，不是 `<Strum>`；真实样本 3 小节 99 音符 + 32 个扫弦（16 下 / 16 上），音频按方向以 12ms 展开且原 note 不重复发声；合成分支覆盖闷扫；`techStats.strum` 计数；截图 `dist/gp-import-samples/extracted/render/strum-360x900.png`；手掌闷音已在 M5 拆分 |
| 附点 | `AugmentationDot@count` | `modifier.dotted(count)` + `drawNotes()` | 时值正确，谱面画附点 | `gpif-notation.test.mjs` + `m5-notation.gp` + 360×900 截图 | 已验 | 附点四分 `duration = 720`，`modifier.dotted` 计数已写入；SVG 画 `dotted-mark`；合成样本 `techStats.dotted = 1`、截图可见 `5·`；真实 `Marooned` 有 28 个 720 tick 项目；双附点真实样本未验证，`count` 叠加已支持 |
| 连音 | `Tie` | `kind.tie` + 延长时值 | 弧线正确，目标音不重拨 | `audio-techniques` + 真实样本 | 已验 | S5 发声与谱面已验证 |
| 三连音 | `PrimaryTuplet@num/den` | `modifier.tuplet(num, den)` + `drawTuplets()` | 时值与布局正确，谱面画三连音记号 | `gpif-notation.test.mjs` + `m5-notation.gp` + 360×900 截图 | 已验 | 三连音八分 `duration = 160`，`modifier.tuplet(3, 2)` 已写入；SVG 合并连续同 tuplet 为一条括号并只写一个数字，`class="tuplet-mark"`；合成样本 `techStats.tuplet = 3`、括号覆盖 7-9-7；混合 tuplet 与跨小节 tuplet 未覆盖 |
| 击弦 | `HopoOrigin` | `modifier.hammer` | `h` 标记，目标音不重拨 | `audio-techniques` + 真实样本 | 已验 | S5 瞬时跳频与瞬态 |
| 勾弦 | `HopoDestination` | `modifier.pull` | `p` 标记，目标音不重拨 | `audio-techniques` + 真实样本 | 已验 | S5 瞬时跳频与瞬态 |
| 滑音 | `Slide`、`Slide Flags` | `modifier.slide` / `modifier.slideIn` | 滑出画 `s` 并 20–50ms 滑到目标；滑入在目标音左侧画进入线，起音滑到目标 | `gpif-slide-loop.test.mjs` + `难忘的一天 尾奏solo 原速.gp` + 720 / 360×900 截图 | 已验 | Flags 按位解析：`1` shift、`2` legato、`4` OutDown、`8` OutUp、`64` PickSlideDown、`128` PickSlideUp；`16` / `32` 只滑入，不再配对下一个音；`难忘的一天` 为 `slide = 11`、`slideIn = 6`、`technique_target = 0`；截图 `m8-slide-720.png`、`m8-slide-player-360x900.png`；`8/64/128` 只有合成覆盖，真实样本未出现 |
| 简单自然泛音 | `HarmonicType` / `HType != noHarmonic` | `note.fret.harmonic` + 菱形 + 可听普通品音高 | 泛音标记可见，按统一口径发声 | `gpif-notation.test.mjs` + `白色公路.gp` + 360×900 截图 | 已验 | 渲染器品数取 `fret ?? harmonic`，泛音画 `harmonic-marker` 菱形；音频 `numericFret()` 支持 `{harmonic:n}`，按同品普通音高发声，`harmonic=true` 保留统计；`白色公路` 泛音 >= 6，合成样本 `techStats.harmonic = 1`；不合成泛音音色、不升八度，用户听感口径待真机确认 |
| 重音 | GPIF `Accent` 位掩码 | `0x04` Heavy / `0x08` Normal → `modifier.accent`；扫弦 `kind.strum.accent` | 谱面重音记号，播放有力度差异 | `gpif-accent.test.mjs` + `三套二节奏练习.gp` + `17-bars-test.gp` + 720 截图 | 已验 | `Accent` 不是布尔值；`noteAccent()` 只看 `Accent & 0x04` 或 `Accent & 0x08`，`0x01` 不再误计重音；普通音符写 `modifier.accent()`，扫弦拍首重音写 `kind.strum.accent`；真实 `三套二节奏练习.gp` 12 个重音扫弦、32 个扫弦；17 bars 只剩第 1 小节首音 1 个重音，第 4 小节 `accent = 0`；真机 17 bars 第 4 小节无重音；截图 `accent-player-360x900.png`、`accent-note-360x900.png`、`m9-accent-720.png` |
| 断音 | `Accent & 0x01` / `Staccato` | `modifier.cut` + 品数上方点 + 短音 | 短音记号与时值正确 | `gpif-accent.test.mjs` + `17-bars-test.gp` + `m5-notation.gp` + 720 截图 | 已验 | `noteStaccato()` 识别 `Accent & 0x01`，并兼容原有 `<Staccato>` 节点；17 bars 第 4 小节第 3、7 个八分各 6 弦写入 `cut`，共 12 个；SVG 画 `staccato-mark` 小点；音频 `cut=true`、`velocity` 乘 0.92、时长上限 0.12s；真机第 4 小节第 1、5 个八分为 `x`、第 3、7 个八分为切音点；截图 `m9-accent-720.png` |
| 闷音 | `Muted` | `note.fret.muted` | `x` 标记，按死音处理 | `gpif-mapping.test.mjs` + `Marooned` / `白色公路` | 已验 | `Marooned` 1 处、`白色公路` 24 处；SVG 已画 `x`，音频层不发声；与手掌闷音分开表达，`Muted` 不参与 PM 标记与弱音力度 |
| 手掌闷音 | `PalmMute` | `note.fret.palm_muted` + `PM` + 弱短音 | PM 标记，与 `Muted` 死音分开 | `gpif-notation.test.mjs` + `m5-notation.gp` + 360×900 截图 | 已验（合成） | `noteFlagOn()` 同时兼容 Property 子节点与直接节点，`0/false/no/none/off` 判 false；保留品数、画 `palm-mute` 的 `PM`，`isMuted` 不把它当 `x`；音频 `palm_mute=true`、`velocity=0.55`、时长上限 0.18s，扫弦整拍全 palm 时同步降力度；真实 GP 的 `<PalmMute>` 基本是 Track 级设置，Note 级目前只有合成样本 |
| 双声部同弦冲突 | `Bar/Voices` 多声部 + 同弦同 tick | 合并事件流，主声部优先 + `Warning · voice_conflict` | 冲突有 Warning，不静默丢音，报告计数 | `gpif-repeat.test.mjs` + `诗人的眼泪.gp` + 360×900 截图 | 已验 | 合成样本冲突音符保留主声部、第二声部其余音符进入事件流；真实样本第 1–4 小节冲突 1/2/2/1，共 6 个被覆盖音符，`report.degraded = [{key:'voice_conflict', count:6}]`，4 条 issue 均为 `Warning`；计数单位是音符数，不是小节数；截图 `m7-voice-360x900.png` |
| 简单反复 | `Repeat@start/end`、`Repeat@count` | `measure.repeat_count` + `metadata.play_order` + `report.structure` | 2 / 3 / 4 遍顺序正确，不进入循环 | `gpif-repeat.test.mjs` + `guitarpro7__repeat-close-alternate-endings.gp` | 已验 | repeat close 的 `count` 写入 `measure.repeat_count`，`buildGpPlayOrder()` 每遍追加一次；真实样本 `count = 4`，`playOrder = [0,1,0,2,0,1,0,2,3,4]`，`structure.repeatBlocks = [{startMeasure:1,endMeasure:4,count:4}]`；`repeat_open` / `repeat_nested` 只给 Warning，不放大遍数 |
| 一二结尾 / `1 3` / 跨小节 | `AlternateEndings` | `play_order` + `measure.ending*` + `report.structure.endings` | 多遍号、跨小节结尾顺序正确，整组画一条括号 | `gpif-repeat.test.mjs` + 真实反复样本 + `白色公路.gp` + 720 截图 | 已验 | `1 3` 解析为 `[1,3]`，`ending_label = '1,3'`；真实样本 `endings = [{2–2,[1,3]},{3–3,[2]}]` 且顺序正确；`白色公路` 第一结尾 19–22、第二结尾 23，19–22 每小节带 `ending_start=18` / `ending_end=21`；`drawEndingBrackets()` 组内连续顶线、跨 system 不重复编号；截图 `m7-repeat-360x900.png`、`m7-ending-720.png`；repeat close 之后的多小节 trailing ending 尚无样本 |
| 歌词 | Beat `Lyrics` / `Line` | `measure.lyrics` | 歌词按拍对齐并渲染 | `gpif-lyrics.test.mjs` + `guitarpro8__lyrics-placement-below-tab.gp` + 360×900 播放器截图 | 已验 | 入口是 Beat 级 `<Lyrics><Line>`，不是 Track 级整行副本；真实样本 4 拍 `A/B/C/D` 对齐 `tick 0/480/960/1440`，`techStats.lyrics = 4`；`-` 延音由合成样本覆盖；无歌词谱 `lyricRowHeight = 0`；播放器截图 `dist/gp-import-samples/extracted/render/lyrics-player-360x900.png`；多行歌词首版只取第一非空行，`Offset` 非零语义待样本 |
| 调弦 | `Tuning/Pitches` | `track.tuning.strings` | 弦名与特殊调弦类型正确 | Drop D 样本 + 单测 | 已验 | 已测 Drop D |
| 变调夹 | `CapoFret` | `metadata.capo` | 谱面 capo 与播放初始化一致 | capo 2 样本 + 单测 | 已验 | 已有测试 |
| 初始 BPM | `Tempo` | `metadata.tempo_bpm` | 初始速度正确 | 100 BPM 样本 + 单测 | 已验 | 已有测试 |
| 初始拍号 | `MasterBar/Time` | `metadata.time_signature` | 初始拍号与布局一致 | `gpif-mapping.test.mjs` + `m5-notation.gp` + 真实 6/8 样本 + 360×900 播放器截图 | 已验 | 3/4 与 6/8 的 `metadata.time_signature`、`capacity = 1440`、6/8 末拍 `tick = 1200` 与 SVG 无 NaN 已断言；真实样本 `再见了 最爱的人.gp` 播放器 chip 为 `6/8`、2 小节、`total = 2880`、无 NaN，截图 `m5-sixeight-player-360x900.png` |
| 曲中变拍号 | `MasterBar/Time` 逐小节 | `measure.time_signature` + 谱面标签 + 小节级 click | 第 9、10 小节标识与播放、节拍器一致；回到初始拍号有标识 | `gpif-meter.test.mjs` + `17-bars-test.gp` + 720 / 360×900 截图 | 已验 | 17 bars 第 9 小节 3/4、第 10 小节 6/8、第 11 小节回到 4/4；第 9 小节 3 个四分 click `15360 / 15840 / 16320`，第 10 小节 6 个八分 click `16800…18000`；`report.structure.timeSignatureChanges` 记录 9/10/11，`ignored = []`；谱面 `time-signature-change` 标签为 `3/4` / `6/8` / `4/4`，顶栏 chip 为“变拍 3/4、6/8”；真机第 9/10/11 小节标签可见，第 10 小节按 3 组两音连梁显示 6/8，打开节拍器从第 9 小节播放到第 10/11 小节拍号与分组一致；截图 `m9-meter-720.png`、`m9-meter-player-m9-360x900.png` |
| 导入报告 | `parseGpif().report` / `Info · import_report` | 11.2 基础字段 + 已映射 / 降级 / 忽略 / 不支持 | 字段与源文件一致，四类计数能对上 `techStats` 与发声事件 | `gpif-import.test.mjs` + `gpif-notation.test.mjs` + `17-bars-test.gp` + `Marooned` / `m5-notation.gp` + 360×900 截图 | 已验 | 报告含轨号 / 轨名、6 弦调弦、capo、初始 BPM、初始拍号、小节数、原始音符数、首末发声 tick、反复结构、`structure.timeSignatureChanges`；`mapped` 从 `techStats` 与 note / chord / muted 生成，`degraded` 扫 note 级推弦、揉弦、`LetRing`、`Ghost`、`Tap`、`Slap`、`Pop`、`Trill`、`GraceNote` 与泛音发声口径，`ignored` 汇总变速 / 非采用轨，变拍号不再计入忽略；`Marooned` 报告为 98 小节 / 708 音符 / 已映射 1176 / 降级 163 / 忽略 5，17 bars 为 17 小节 / 170 音符 / 已映射 14 类 236 项 / 降级自然泛音 1 / 忽略 0；截图 `m6-report-360x900.png`、`m6-report-real-360x900.png`、`m9-meter-player-360x900.png`；原 `technique_map` Info 已由该报告取代 |

维护规则：

* `已验`：必须能指向具体单测名、截图路径或真机记录；没有证据只能写 `待验`。
* `部分实现`：必须写清缺哪个子项，不能笼统写“基本支持”。
* `缺实现`：必须对应到解析、渲染或音频层的具体缺口；进入 M2–M5 任务。
* `首版不做`：只允许 7.2 / 7.3 已明确降级或忽略的项，不能用来掩盖 7.1 的缺口。
* 发布前 7.1 不得留下 `待验 / 部分实现 / 缺实现`；否则继续 dev，不 bump 版本。

### 7.1.2 用户已拍板口径（2026-12-03）

以下口径来自 M1 验收后的确认，作为 M3–M5 的实现约束：

* 休止：必须画休止符，不能只用空白占位。
* 附点 / 三连音：必须画附点与三连音记号，不能只保证时值。
* 自然泛音：首版只显示泛音标记，声音统一处理；标记要保留，便于统计。
* 闷音：`Muted` 死音与手掌闷音必须分开表达。
* 手掌闷音：保留品数，谱面标 `PM`，播放弱且短；`Muted` 仍是 `x` 且静音，两者不混用。
* 切音：谱面在品数上方标小点，播放时长压短。
* 自然泛音发声：首版按同品普通音高发声，不合成泛音音色、不升八度；`harmonic` 标记保留统计。
* 扫弦：使用 `I:\吉他\三套二节奏练习.gp`，覆盖三连音与拍首重音。
* 歌词：使用仓库内 `guitarpro8__lyrics-placement-below-tab.gp` 的 `A/B/C/D` 逐拍样本；Beat 级 `<Lyrics><Line>` 是逐拍入口，Track 级 `<Lyrics>` 不重复计数；多行首版只取第一非空行，`Offset` 非零语义待样本。
* 重音：普通音符与扫弦拍首重音都算重音；扫弦拍内多根弦都带 `Accent` 时只按一个扫弦重音计数；重音播放力度必须与普通音符有可辨差异，不做静默降级。
* `Accent` 位掩码：`0x01` 是断音，写 `cut`，不写 `accent`；`0x04` / `0x08` 才是重音；`0x10` tenuto 识别但不计重音。
* 曲中变拍号：`17-bars-test.gp` 第 9 小节 3/4、第 10 小节 6/8，第 11 小节回到 4/4；谱面、播放与节拍器三处一致，第 11 小节的恢复标识保留。

### 7.2 降级为普通音符



* 推弦、预推弦、释放；

* 揉弦、宽幅揉弦；

* Let Ring；

* 死音、幽灵音；

* 点弦、Slap、Pop；

* 震音、颤音；

* 装饰音、倚音；

* 复杂人工泛音、 pinch harmonic；

* 力度、指法、拨片方向等演奏提示。

降级后在报告中写 “已按普通音符导入”，并按技巧类型计数。

### 7.3 忽略并报告



* 曲中变速；

* 曲中变拍号；

* D.S.、D.C.、Coda、Fine；

* 多轨中的非首轨；

* GP 自带和弦图的自定义 Voicing；

* 标准五线谱、表情记号、排版样式。

变拍号需要额外说明：首版按初始拍号布局和播放；如果后续小节容量与初始拍号不一致，谱面横向比例和播放位置可能不准，报告必须标注 “变拍号未完整支持”。

### 7.4 直接拒绝



* GP3–GP5；

* 7/8 弦首轨；

* 非吉他首轨；

* 没有可用 6 弦吉他轨；

* ZIP/BCFZ 损坏、加密、XML 无法解析；

* 文件超过上限；

* 解析超时；

* 选中轨没有任何可播放音符。

## 8. 存储与缓存



* 原始 GP 文件存入现有乐谱记录的 `fileBlob`，格式标记为 `gp` / `gpx`，沿用文件哈希做去重。

* 解析缓存单独存放在 IndexedDB，键至少包含：文件哈希、解析器版本、内部 `SCHEMA_VERSION`。

* 缓存内容是可重建的派生数据，不进入备份、不进入云同步。

* 备份恢复后如果缓存缺失，首次打开重新解析；解析失败不破坏原始文件。

* 同一文件哈希只保留一张卡片；解析器版本升级后旧缓存失效，重新生成。

* 导入失败不生成半成品卡片。原始文件如果用户需要保留，由用户自行保留原文件；应用内不创建 “不可播放的 GP 卡片”。

* 不设 20 MB 专项上限；20 MB 长谱无实际需求，不做专项验证。仍保留解压条目 8 MB 的安全保护，防止 ZIP bomb 和异常文件。

## 9. 界面与交互

### 9.1 书架



* 导入入口沿用书架现有导入流程，文件类型增加 `.gpx` / `.gp`。

* 卡片显示格式标记 `GPX` / `GP` 与 “只读” 标识。

* 卡片标题优先用文件名；解析后可在播放器显示 GP 内的标题与作者。

* 不显示 “编辑” 入口。

### 9.2 导入报告

解析成功后、进入播放器前显示导入报告，至少包含：



* 文件名、识别出的实际格式；

* 采用第几轨、轨名、乐器；

* 调弦、变调夹、初始 BPM、初始拍号；

* 小节数、音符数；

* 跳过的轨道数与原因；

* 降级 / 忽略项的类型与数量；

* 是否存在变速、变拍、D.S./Coda 等结构风险。

报告只读，不提供 “修正后导入”。用户确认后进入播放器；存在硬错误时返回书架并显示错误原因。

### 9.3 播放器



* GP 卡片直接打开 GP-lite 播放器，不经过文本阅读器。

* 顶栏显示标题、作者、`GPX` / `GP`、只读标识。

* 不显示轨道切换、编辑、保存、导出 GP 的入口。

* 首次打开显示加载状态；解析失败显示错误页，提供返回书架。

* 返回行为沿用 GP-lite 现有策略，回到书架，不回到导入选择器。

### 9.4 只读提示



* 首次打开 GP 文件时，在播放器信息区或导入报告中明确写 “GP 导入为只读谱，不支持编辑或回写”。

* 不把 “只读” 做成每次打开都弹的打扰式提示；首次导入报告说明一次即可。

## 10. 错误处理



| 场景                       | 用户提示                       | 处理                                      |
| ------------------------ | -------------------------- | --------------------------------------- |
| `.gp3` / `.gp4` / `.gp5` | 检测到 GP3–GP5 旧格式，当前版本只支持 GP6（.gpx）与 GP7/8（.gp）。 | 不解析，不生成卡片；弹出“部分 GP 谱无法导入”并列出文件名。                              |
| 未知格式                     | 这个文件不是可识别的 GPX/GP 文件。      | 不解析，不生成卡片。                              |
| ZIP / BCFZ 损坏            | 文件压缩包损坏，无法读取。              | 不解析，不生成卡片。                              |
| ZIP / BCFZ 截断            | 文件不完整，可能下载或传输中断。           | 不解析；BCFZ 声明长度与实际解出长度差超过 1 字节即拒绝。        |
| ZIP / BCFZ 加密            | 该文件已加密，当前版本无法导入。           | 不解析，不生成卡片。                              |
| 缺少 `score.gpif`          | 文件里没有谱面数据，可能不是完整 GP7/8。    | 不解析，不生成卡片。                              |
| ZIP 条目声明超大               | 文件解压后超过当前版本上限，暂不能导入。       | 解压前按 `uncompressedSize` 拒绝，避免 ZIP bomb。 |
| XML 无法解析                 | 谱面数据损坏，无法读取。               | 不解析，不生成卡片。                              |
| 无可用轨                     | 没有找到可播放的 6 弦吉他轨。           | 不生成卡片，报告原因。                             |
| 首轨 7/8 弦                 | 首轨为 7/8 弦，当前版本仅支持 6 弦吉他轨。  | 拒绝整个文件，不自动跳轨。                           |
| 首轨非吉他                    | 首轨不是 6 弦吉他轨，当前版本无法导入。      | 拒绝整个文件。                                 |
| 文件过大                     | 文件超过当前版本上限，暂不能导入。          | 不解析，提示上限。                               |
| 解析超时                     | 解析时间过长，已停止。                | 中止任务，不生成卡片。                             |
| 空谱 / 无音符                 | 选中的轨没有可播放音符。               | 不生成卡片，报告原因。                             |

错误提示必须区分 “格式不支持”“文件损坏”“没有可用轨”，不能统一成 “导入失败”。

`.gp3/.gp4/.gp5` 的专用提示要求两段链路同时成立：文件选择器 `accept` 包含这三类扩展名，`detectScoreFormat()` 把它们路由到 GP 分支；否则文件会在进入 `decodeGpContainer()` 前被当成未知格式，只弹“没有找到支持的格式”。容器格式仍只按文件头判断，扩展名不参与 GP7/8 与 GPX 的真伪判定。

## 11. 验收标准

### 11.1 格式与解析



* `.gpx` 与 `.gp` 各至少 5 份真实样本可识别、解压、解析、打开。

* `.gp3`、`.gp4`、`.gp5` 各至少 2 份样本，均给出专用 “不支持” 提示，不崩溃。

* 未知扩展名、损坏 ZIP/BCFZ、加密 ZIP/BCFZ、错误 XML 各至少 1 份，均不生成半成品卡片。

* 文件头与扩展名不一致时，以实际结构为准，并在报告中提示。

### 11.2 谱面正确性

首轨为 6 弦吉他时，以下字段与源文件一致：



* 采用轨的轨号与轨名；

* 6 根弦的调弦；

* 变调夹；

* 初始 BPM；

* 初始拍号与每个小节的曲中拍号；

* 小节数；

* 音符总数；

* 第一个与最后一个发声 tick；

* 简单反复、`1 2` / `1 3` 多遍结尾、repeat count > 2 与跨小节结尾组的结构。

允许降级项存在，但报告中必须列出类型与数量。

#### 11.2.1 导入报告口径

`parseGpif()` 返回 `report`，dev 构建的播放器 Info 用 `Info · import_report` 显示同一份报告；正式构建隐藏整个 Info 诊断块，只保留 `Warning` / `Error`。原 `technique_map` Info 不再单独输出。

* `track`：`index` / `number` / `name` / `totalTracks`；轨号从 1 开始。
* 基础字段：`tuning`（6 根弦与标签）、`capo`、`tempo`、`timeSignature`、`measures`、`noteCount`、`firstTick`、`lastTick`、`structure`（`repeatCount` / `repeatBlocks` / `endings` / `playOrder` / `timeSignatureChanges`）。`repeatCount` 取第一个反复块的次数；多块不同 count 时看 `repeatBlocks`；`timeSignatureChanges` 为 `{ measure, timeSignature }`，1-based。
* `noteCount` 按 `noteEntries.length` 计原始音符节点，不按 `buildNoteEvents()` 的发声事件计；`buildNoteEvents()` 会合并扫弦、tie / h / p 目标音，数量应小于等于 `noteCount`。
* `firstTick` / `lastTick` 只取非 `Muted` 的死音；`lastTick` 含该音自身 `duration`，休止不参与。
* `mapped`：音符、和弦名、`techStats` 的 tie / hammer / pull / slide / strum / lyrics / accent / rest / dotted / tuplet / harmonic / palmMute / cut，以及 `Muted` 死音。
* `degraded`：推弦 / 预推弦 / 释放（`Bended` / `Bend`）、揉弦 / 摇把颤音（`Vibrato` / `VibratoWTremBar`）、`LetRing`、`Ghost`、`Tap` / `Tapping`、`Slap`、`Pop`、`Trill`、`GraceNote` / `Grace`、自然泛音按同品普通音高、人工 / pinch 泛音按自然泛音口径、技巧目标缺失、双声部同弦冲突（`voice_conflict`，按被覆盖音符数计）。
* `ignored`：曲中变速（`tempo_change.count`）、非采用轨（`totalTracks - 1`）；曲中变拍号不再计入忽略，改由 `structure.timeSignatureChanges` 记录。
* `unsupported`：`ending_unsupported`——结尾遍号超过 repeat count，按最后一组播放。
* 降级 flag 按 note 节点扫描，一个 note 命中多个 flag 时只计第一个；同一个泛音可以同时进入 `mapped.harmonic`（谱面与发声已处理）和 `degraded.harmonic_pitch`（音色未合成）。
* 四类计数不要求相加等于音符数：`mapped` 按项目计，`degraded` / `ignored` 按 note 或事件计；同一个 note 可以同时算“音符已映射”和“推弦降级”。
* `Muted` 死音只进 `mapped.muted`，不得与手掌闷音混为一类。

7.1 直接映射的逐项证据见 `7.1.1`。发布前该表不得留有 `待验 / 部分实现 / 缺实现`；否则继续 dev，不 bump 版本。

### 11.3 轨道与弦数



* 首轨为 6 弦吉他：正常导入。

* 首轨为打击乐、空轨：按规则跳过，取下一个可用轨。

* 首轨为 7/8 弦：拒绝整个文件，不跳到下一轨。

* 首轨为非吉他：拒绝整个文件。

* 多轨文件：只显示一轨，报告中写明跳过数量。

### 11.4 只读与存储



* 书架卡片与播放器内没有 GP 编辑、保存、导出入口。

* 原始 GP 文件可备份、可云同步；解析缓存不进入备份。

* 删除缓存后重新打开可自动重建。

* 同一文件重复导入不产生重复卡片。

* 解析失败不产生不可播放的卡片。

### 11.5 设备与回归



* 360×900 浏览器基线通过：导入、报告、打开、播放、返回。

* 一台 Android 13 真机通过：系统文件选择器选 `.gpx` / `.gp`、打开、返回、冷启动重开。

* 大文件、长谱至少各 1 份，验证首屏可交互与滚动、播放不崩。

* 真机验收前明确告知开始，结束后明确交还设备；需要接管时单独请求。

## 12. 测试样本矩阵



| 类型                  | 最低数量  | 目的                    |
| ------------------- | ----- | --------------------- |
| GPX 简单 6 弦          | 2     | 基础解析、音符、节拍。           |
| GPX 带和弦 / 歌词 / 反复   | 1     | 和弦、歌词、反复、结尾。          |
| GPX 带双声部 / 特殊技巧     | 1     | 合并、降级、报告。             |
| GPX 7/8 弦或非吉他首轨     | 1     | 拒绝路径。                 |
| GP7/8 简单 6 弦        | 2     | 基础解析、`score.gpif` 结构。 |
| GP7/8 带和弦 / 歌词 / 反复 | 1     | 与 GPX 对齐。             |
| GP7/8 带双声部 / 特殊技巧   | 1     | 合并、降级、报告。             |
| GP7/8 7/8 弦或非吉他首轨   | 1     | 拒绝路径。                 |
| GP3/4/5             | 各 1–2 | 专用不支持提示。              |
| 损坏 / 加密 / 未知        | 各 1   | 错误处理。                 |

样本要求：



* 优先使用自建谱、用户自有谱或明确可用的测试素材；不把第三方版权谱提交进仓库。

* 断言以结构计数和关键字段为主，不把整份 GP 转成可再分发的完整内容。

* 视觉快照至少覆盖：导入报告、普通谱面、带歌词 / 和弦谱面、错误页、7/8 弦拒绝提示。

## 13. 当前模型缺口



| 缺口                                                          | 影响                                      | 首版处理                                                                                                |
| ----------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `layoutRhythm()` / `tab-layout()` / 渲染器只取 `score.tracks[0]` | 多轨无法显示                                  | 首版只导入一轨，报告说明；轨道切换后置。                                                                                |
| 六线谱按 6 弦写死                                                  | 7/8 弦无法正确显示                             | 明确拒绝 7/8 弦。                                                                                         |
| `metadata` 没有 `capo`                                        | GP 变调夹无法持久化                             | 已补 `metadata.capo`；播放器加载谱面时用它初始化 `currentCapo`，用户再手动改。                                              |
| 播放器 `currentCapo` 只读用户偏好，不读 `score.metadata.capo`           | 打开 GP 后变调夹可能沿用上一次用户设置，和谱面不符             | 已改：有 `metadata.capo` 时以谱面为准；没有该字段的 GTM 继续沿用用户偏好。`model.resolveCapo()` 负责缺省 / 非法 / 超上限判定，播放器只负责应用结果。 |
| `play-plan` 只认反复块之后的单小节结尾                                   | GP 的结尾常在反复块内部、跨多小节，或 repeat close 在结尾之后 | 已支持 `metadata.play_order` 优先；导入器生成实际演奏顺序，谱面保留原始反复 / 结尾标记。                                           |
| `measure.ending` 是单值                                        | 无法表达 “第 19–22 小节都是第一结尾”                 | 已补 `ending_start` / `ending_end` / `ending_passes` / `ending_label`；同一组每小节都带跨度，`drawEndingBrackets()` 按组画连续顶线，跨 system 续段不重复编号。 |
| `metadata.repeat_count` 不由 GP 导入                            | GP repeat count 为 3/4 时会被默认 2 遍播放       | 已从 repeat close 的 `count` 写入 `measure.repeat_count`；`buildGpPlayOrder()` 按 count 逐遍展开，`report.structure.repeatBlocks` 记录块次数。 |
| GP7/8 ZIP 解压依赖 `DecompressionStream('deflate-raw')`         | 旧 Android WebView 可能不支持                 | 先做特性检测和明确错误提示；若真机确认不支持，再加轻量 inflate 兜底，不阻塞其它实现。                                                     |
| ZIP 未校验 CRC                                                 | 损坏文件可能解出错误 XML                          | 生产解析器补 CRC32 校验；spike 目前只校验解压后长度。                                                                   |
| 单一 `tempo_bpm` / 单一拍号                                       | 曲中变速、变拍无法完整表达                           | 取初始值，检测并报告。                                                                                         |
| `voice` 只写 0                                                | 双声部无法分声部排版                              | 合并事件流；同弦同 tick 保留主声部，被覆盖音符逐处 `Warning · voice_conflict` 并计入 `report.degraded`；`诗人的眼泪.gp` 已覆盖 6 处。 |
| 缺少推弦、揉弦、闷音等 modifier                                        | 技巧无法完整还原                                | 降级为普通音符，按类型计数。                                                                                      |
| 和弦图来自本地库                                                    | GP 自定义 Voicing 会变                       | 用和弦名重绘，报告提示。                                                                                        |
| 固定弦名 `e/B/G/D/A/E`                                          | 非标准调弦显示不准确；Drop D 已实测错误                 | 已改：按 `track.tuning.strings` 动态生成弦名；已知特殊调弦标注类型，未知类型只标实际弦名。                                           |
| 小节容量溢出（如 1 小节 35 beat）                                      | 现有渲染会丢弃容量外音符，产生 `M2` 警告                 | 首版不实现拆虚拟小节；导入器检测到容量外音符时拒绝并报告，不静默丢弃。                                                                 |
| 文本 `localStorage` 交接                                        | 二进制 GP 不能复用                             | 改为 `scoreId` + IndexedDB Blob + 解析缓存。                                                               |

代码落点参考：



* 导入识别与书架入口：`js/components/sheet-reader.js`

* 导入前校验：`js/services/score/gp-import.js`

* 容器识别、ZIP / BCFZ 解包、XML、GPIF→`Score`：`gp-lite/engine/proto/gpif.js`

* GP-lite 页面与 `loadSource`：`gp-lite/engine/pages/player.template.html`

* 内部模型与校验：`gp-lite/engine/proto/model.js`

* 布局与六线谱：`gp-lite/engine/proto/layout.js`、`tab-layout.js`、`tab-render-svg.js`

* 反复与播放顺序：`gp-lite/engine/proto/play-plan.js`

* 现有测试与探针：`tests/browser/`、`gp-lite/bench/`

## 14. 实施顺序建议

本节不是任务书，只用于立项时拆分边界。



1. **技术 spike（已完成第一轮）**：验证 `.gp` 的 ZIP 解压、`.gpx` 的 BCFZ/BCFS 解包、`score.gpif` 实际结构、样本解析成功率、包体与耗时。结论 Go；20 MB 不做专项验证。

2. **解析适配层**：GP7/8 与 GPX 两个 XML 适配器，共用中性语法树；先不接 UI。`.gpx` 已确认保留，不再按 BCFZ 成本后置。

3. **模型映射**：已完成 JS 解析器 `gp-lite/engine/proto/gpif.js`；`metadata.capo` / `metadata.play_order` 已补，按首轨规则生成 `Score`，接现有校验与导入报告，补调弦类型与弦名。后续只剩存储、UI 与真机门禁。

4. **存储与打开**：原始 Blob 入库、解析缓存、`scoreId` 交接、书架卡片、播放器加载。

5. **界面与错误**：导入报告、只读标识、错误页、返回策略。

6. **样本与验收**：结构断言、视觉快照、360×900、Android 13 真机。

7. **GP3–GP5**：不并入本条线，单独立项。

## 15. 已确认参数与保留风险

以下参数已由第一轮 spike 和产品拍板确定，不再作为立项阻塞项：



* `.gpx` 的 BCFZ/BCFS 解包：**已确认可行并保留首版**。5 份 GPX 全部成功；JS 解包 + 文件系统解析 0.46–0.91 ms / 份，`score.gpif` 与 Python 输出字节级一致。

* `.gp` 的 ZIP 解压：**JS 原型使用&#x20;**`DecompressionStream('deflate-raw')`，13 份 `.gp` 全部成功，1.4 MB XML 样本 5.27 ms / 份；Android WebView 兼容性改为特性检测 + 明确提示，真机不支持再加 inflate 兜底。

* `.gp` 的 GP7 与 GP8 差异：**同一套字段读取已跑通 GP7/8 与 GPX**；差异主要在调弦路径（GP7/8 在 `Track/Staves/Staff/Properties`，GPX 在 `Track/Properties`）与 `GPVersion` 有无，暂不需要按 `GPRevision` 分支。

* 20 MB 上限：**不做专项验证**，按 “没有实际长谱需求” 处理；保留解压条目 8 MB 安全保护。

* Web Worker：**不因当前样本引入**。1.4 MB XML / 98 小节在 Node 中整链路约 6 ms；低端 Android 真机若出现主线程卡顿再加。

* 解析缓存键：**按文件哈希 + 解析器版本 +&#x20;**`SCHEMA_VERSION`；具体存储实现随正式导入落地。

* 变调夹上限：播放器仍保留 `CAPO_MAX=7`；谱面 capo 超过 7 时按 7 播放并报告，不静默忽略。是否扩展上限后置。

* 非标准调弦：**已确认动态弦名 + 已知类型标注**；Drop D、Open G、DADGAD 等识别类型，未知类型只标实际弦名。

仍需在正式实现处理：



* 真实 Android WebView 的 `DecompressionStream` 与 IndexedDB Blob + `scoreId` 交接（真机路径已在 M6 前的 dev 包跑通，M7 包待复核）；

* Android 上 GP 导入后的只读标识、导入报告与播放器按 `scoreId` 打开（已实现，M7 包待真机复核）。

双声部冲突、`report`、容量溢出不静默丢音、结尾跨度均已在 M6 / M7 收口，不再列为待办。

## 16. Spike 验证结果（2026-12-03）

**结论：Go。** 自研解析、内部 `Score` 映射、现有渲染 / 播放链路均可行；`.gpx` 保留首版。播放顺序、`metadata.capo`、动态弦名三项已拍板并完成基础适配；JS GPIF 解析器已落地；20 MB 不做专项验证；剩余风险集中在 Android WebView 兼容性、真实 IndexedDB 交接、导入 UI 和真实双声部冲突。

### 16.1 容器与解码



| 项                | 结果                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| `.gpx` BCFZ/BCFS | 5/5 成功；JS 解码 + 文件系统解析 0.46–0.91 ms / 份；`score.gpif` 与 Python 输出 SHA-256 全部一致。                        |
| `.gp` ZIP        | 13/13 下载样本成功；JS `DecompressionStream('deflate-raw')` 0.55–5.27 ms / 份；与 Python 解出的 XML SHA-256 全部一致。 |
| 内部文件             | `.gpx` 与 `.gp` 都是 `score.gpif`；GPX 不是 `Content.xml`。                                                 |
| 旧格式              | `.gp3/.gp4/.gp5` 文件头为 `FICHIER GUITAR`，可在解压前拒绝。                                                      |

### 16.2 真实文件映射与现有链路



| 文件                        | 小节 | item（含休止） | 模型 Error | SVG 字节  | 播放步数 |
| ------------------------- | -- | --------- | -------- | ------- | ---- |
| `世外桃源.gp`                 | 69 | 2,082     | 0        | 807,821 | 92   |
| `Never konws tomorrow.gp` | 25 | 452       | 0        | 191,436 | 43   |
| `白色公路.gp`                 | 40 | 473       | 0        | 251,155 | 50   |
| `guitarpro8__faulty.gp`   | 98 | 758       | 0        | 488,507 | 98   |
| `guitarpro7__chords.gp`   | 5  | 36        | 0        | 20,980  | 5    |

现有 `model.validate()`、`layoutTab()`、`renderTabSVG()`、`buildPlayPlan()` 均可直接消费临时转换结果；360 宽 SVG 无 `NaN`/`undefined`。`世外桃源` 首屏截图已人工检查，六线谱、品位数字、符干、扫弦箭头正常。

### 16.3 性能



| 阶段                                          | 实测                                          |
| ------------------------------------------- | ------------------------------------------- |
| BCFZ 解码 + BCFS 解析（JS）                       | 0.46–0.91 ms / 份                            |
| ZIP 读取 + 解压 + 解码 XML（JS）                    | 0.55–5.27 ms / 份；1.4 MB XML 为 5.27 ms       |
| GPIF → `Score`（Python 原型）                   | 2.1–75.0 ms / 份；`世外桃源` 73 ms、`faulty` 75 ms |
| `validate + layout + SVG + play-plan`（Node） | 0.1–15.1 ms / 份；`世外桃源` 15.1 ms              |

结论：1.4 MB 级文件不需要 Web Worker；20 MB 与低端 Android 仍缺样本，不能据此取消 Worker 评估。

### 16.4 错误路径

已实测拒绝或降级：



* 截断 BCFZ：声明 73,732 字节、实际解出 4,241 字节，拒绝；

* 截断 ZIP：找不到 EOCD，拒绝；

* 缺 `Content/score.gpif`：拒绝；

* ZIP 加密标志：拒绝；

* ZIP 条目声明 100 MB：解压前拒绝；

* 7 弦合成样本：拒绝整个文件；

* 4 弦贝斯轨强制选中：拒绝；

* 只有打击乐轨：跳过并报 “没有可导入的 6 弦非打击乐轨”；

* GP3：容器识别层拒绝，不进入 GPIF 解析。

### 16.5 已拍板与保留项

已拍板：



* `.gpx` 首版保留；

* 反复 / 结尾采用 `metadata.play_order`，谱面保留原始标记；

* 播放器加载谱面时用 `metadata.capo` 初始化；

* 非标准调弦动态生成弦名，已知类型标注 `Drop D` 等，未知类型只标实际弦名；

* 20 MB 不做专项验证；

* 小节容量溢出不在首版拆虚拟小节，导入器检测到容量外音符时拒绝并报告，不静默丢音符。

仍需在正式实现验证或补样本：

> 注：以下第 1–3 项的 Android 13 真机路径已完成；第 3 项的逐类型报告计数已在 M6 补齐。第 4–6 项已在 M7 收口；多小节 trailing ending 仍留作样本边界。



* 真实 Android 上 IndexedDB 存 GP Blob、`scoreId` 交接、冷启动重开；

* Android WebView 的 `DecompressionStream('deflate-raw')`；不支持时给明确提示，必要时再加 inflate 兜底；

* 原始 Blob 入库、导入报告、只读标识、错误页与播放器按 `scoreId` 打开；

* 真实双声部冲突覆盖：`诗人的眼泪.gp` 第 1–4 小节 6 处同弦冲突，全部 `Warning` 并进入 `report.degraded`；

* `1 3` 多遍结尾、repeat count > 2：真实样本 count 4、`1 3` / `2` 两组结尾，顺序 `[0,1,0,2,0,1,0,2,3,4]`，不进入循环；

* 跨小节结尾：`白色公路.gp` 第一结尾 19–22 小节共用一条括号；repeat close 之后的 trailing 结尾当前只取标记所在小节，多小节 trailing 尚无真实样本。

### 16.6 正式 JS 解析器（2026-12-03）

已新增 `gp-lite/engine/proto/gpif.js`，入口 `importGpBytes(bytes, { trackIndex })`，内部拆成：



* `decodeGpContainer()`：识别 `PK` / `BCFZ` / `FICHIER GUITAR`，`.gp` 走 ZIP + `DecompressionStream('deflate-raw')`，`.gpx` 走 BCFZ/BCFS；保留加密、缺 entry、8 MB 解压、截断、64 MB 声明上限保护。

* `parseXml()`：轻量 XML；只服务 GPIF，不引入第三方解析器。

* `parseGpif()`：首轨 6 弦选择、调弦反转、capo、拍号、初始速度、和弦、声部合并、节奏、弦号 / 品位 / 闷音 / 泛音、反复 / 结尾、`play_order`。

* 容量溢出：只拒绝 “音符起点已超过小节容量” 的 item；跨小节延音不误判。`guitarpro7__notes` 与 `guitarpro6__notes` 的 35 beat 样本均按拍板拒绝并报告。

真实文件 JS 结果与现有链路：



| 文件                        | 小节 | item  | SVG 字节  | 播放步数 /ticks  | play\_order |
| ------------------------- | -- | ----- | ------- | ------------ | ----------- |
| `世外桃源.gp`                 | 69 | 2,082 | 807,833 | 92 / 176,640 | 92          |
| `Never konws tomorrow.gp` | 25 | 452   | 191,436 | 43 / 82,560  | 43          |
| `白色公路.gp`                 | 40 | 473   | 250,705 | 50 / 96,000  | 50          |
| `guitarpro8__faulty.gp`   | 98 | 758   | —       | —            | 0           |

`世外桃源` 解析耗时约 69 ms，其余真实文件 8–71 ms；`validate()` 无 Error，SVG 无 `NaN`/`undefined`。`.gpx` 的和弦、反复样本与 `.gp` 的 ZIP 路径均已跑通。

未完成：Android 真机 WebView / IndexedDB 验证；真实双声部与结尾跨度已在 M7 补齐，剩多小节 trailing ending 样本。

### 16.7 导入链路与播放器交接（2026-12-03）



* 书架导入：`.gp` / `.gpx` 已在文件选择、文件夹导入和移动端选择器中放行；`score-format.js` 新增 `gp` 格式，卡片显示 `GP / GPX · N 小节 · 只读`。

* 导入前校验：`js/services/score/gp-import.js` 动态加载正式解析器，解析成功才入库；失败按文件名汇总，弹窗展示具体原因，不产生坏卡。

* 原始文件入库：`dbService.addScore()` 保留原始 `File` Blob，新增 `gpMeta`（格式、标题、小节数、调弦、`play_order` 长度）；备份 / 恢复同步保留该字段。

* 播放器交接：书架点击 GP 谱时带 `scoreId` 与 `format=gp` 打开 `gp-lite/player.html`；播放器从 `GuitarShellDB.scores` 读取 Blob，调用 `importGpBytes()`，再走现有 `applyTabScore()`。载入失败在谱面区显示错误并禁用播放。

* 构建：`scripts/build-www.mjs` 把 `gpif.js` 及其 `model / tuning / play-plan` 依赖复制到 `www/gp-lite/engine/proto/`；`sw.js` 缓存导入服务与解析器模块，保证离线可用。

已完成：Android 13 真机 IndexedDB Blob、冷启动重开、WebView `DecompressionStream` 与导入 UI 实机交互（`dev 1809` 路径）。

### 16.8 直接映射验收（2026-12-03，M1）

结论：**仍未通过**。M1 只补矩阵证据，不改生产播放器行为；S5 的 tie / h/p / slide 听感冻结不变。

M1 新增证据：

* `gpif-mapping.test.mjs` 4/4 通过：休止 + 和弦时间跨度、附点 + 三连音时值、自然泛音 + 闷音、3/4 与 6/8 初始拍号；全量 `node --test` 52/52 通过。
* 休止：空拍生成 `kind.rest`，`tick` / `duration` 正确；`Marooned` 50 处、`白色公路` 1 处；`tab-render-svg.js` 没有 `rest` 分支，当前是空白占位。
* 和弦：`D 0–960`、`Am 960–1920` 已断言；`guitarpro7__chords.gp` 有 8 个和弦；指法图沿用既有真机截图，未做 M1 专项断言。
* 附点 / 三连音：附点四分 `720`、三连音八分 `160` 已断言；`Marooned` 分别有 28 / 59 个项目；两者都没有写入 `modifier.dotted` / `modifier.tuplet`，谱面不画记号。
* 自然泛音：实际字段是 `note.fret.harmonic`，不是 `kind.harmonic`；`世外桃源` 5 处、`白色公路` 6 处；渲染器无 `harmonic` 分支，音频 `numericFret()` 返回 null，既不显示品数也不发声。
* 闷音：实际字段是 `note.fret.muted`；`Marooned` 1 处、`白色公路` 24 处；SVG 已画 `x`，音频静音；手掌闷音与 `Muted` 死音未细分。
* 拍号：3/4、6/8 的 `metadata.time_signature`、`capacity = 1440`、6/8 末拍 `tick = 1200` 与 SVG 无 NaN 已断言；尚无真实 3/4 / 6/8 样本视觉验收。
* 扫弦、歌词、重音、切音仍未实现：`gpif.js` 未读 `Strum` / `Lyrics` / `Accent` / `Staccato`；`guitarpro7__lyrics-template.gp` 导入后 `measure.lyrics = 0`。
* M1 当时导入报告仍只统计 tie / hammer / pull / slide，未满足 11.2 的“按类型计数”；该缺口已在 M6 收口。
* 版本保持 `0.2.2` / `143` dev，未 bump、未发 `v0.2.3`、未发 Release；后续任务转入 `CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2`。

### 16.9 直接映射验收（2026-12-03，M2 扫弦）

结论：**整体仍未通过**。M2 只补扫弦，不改变休止、附点、三连音、泛音、闷音与歌词的现状。

M2 新增证据：

* GPIF 扫弦入口不是 `<Strum>`，而是 Beat 的 `Properties` 中 `Property name="Brush"` 下的 `Direction`（`Down` / `Up`）。
* `gpif.js` 在保留原有 note items 的同时，按同 tick 实际 note 的弦号最小 / 最大值生成一个 `kind.strum`，方向取 `Brush/Direction`；无 note 的 beat 不生成扫弦。
* 音频沿用 `collectStrumEvents()`：下扫按低弦到高弦、上扫反过来，相邻弦 `12ms` 展开，被覆盖的 note 不重复拨弦；`techStats` 新增 `strum` 计数，并进入 `技巧映射` Info。
* `gpif-strum.test.mjs` 3/3 通过：下扫 / 上扫 / 闷扫映射、音频顺序与不重复拨弦、360×900 箭头与无 NaN；全量 `node --test` 55/55，`npm run check` 通过（46 个 JS 文件）。
* 真实样本 `三套二节奏练习.gp`：3 小节、99 个音符、32 个扫弦（16 下 / 16 上）；`techStats.strum = 32`；360×900 截图 `dist/gp-import-samples/extracted/render/strum-360x900.png` 可见箭头。
* 真实样本没有闷扫；闷扫由合成最小样本覆盖，`Muted` 与手掌闷音的细分仍留 M5；重音仍留 M4。
* 版本保持 `0.2.2` / `143` dev，未 bump、未发 Release。

### 16.10 直接映射验收（2026-12-03，M3 歌词）

结论：**整体仍未通过，歌词单项通过**。M3 只补歌词，不改变休止、附点、三连音、泛音、手掌闷音、重音与切音的现状。

M3 新增证据：

* 真实逐拍歌词入口是 Beat 级 `<Lyrics><Line>`；Track 级 `<Lyrics>` 是整行文本副本，不参与逐拍计数。
* `gpif.js` 新增 `beatLyricText()` 与 `buildBeatLyrics()`：按 Beat 的 `tick` 与 `duration` 写入 `measure.lyrics`，`tick / end_tick / text` 与现有 `drawLyrics()` 直接兼容；`-` / `_` 等延音 token 延长前一个字的 `end_tick`。
* `techStats` 新增 `lyrics` 计数，进入 `技巧映射` Info；真实样本显示“歌词 4”。
* `gpif-lyrics.test.mjs` 3/3 通过：逐拍写入与延音、360×900 歌词行 + 无歌词谱不产生空行、真实样本 `A/B/C/D` 对齐；全量 `node --test` 58/58，`npm run check` 通过（46 个 JS 文件）。
* 真实样本 `guitarpro8__lyrics-placement-below-tab.gp`：1 小节 4/4，4 个 Beat，`measure.lyrics` 为 `tick 0/480/960/1440` 的 `A/B/C/D`；`techStats.lyrics = 4`。
* 播放器验证：用 Edge CDP 把真实样本写入 IndexedDB，从 `player.html?format=gp&scoreId=...` 打开；360×900 截图 `dist/gp-import-samples/extracted/render/lyrics-player-360x900.png` 可见歌词行与“技巧映射：歌词 4”，无 NaN。
* 合成样本覆盖 `-` 延音；真实样本没有多行非空歌词与非零 `Offset`，这两项留后续样本。
* 版本保持 `0.2.2` / `143` dev，未 bump、未发 Release。

### 16.11 直接映射验收（2026-12-03，M4 重音）

结论：**整体仍未通过，重音单项通过**。M4 只补重音，不改变休止符绘制、附点 / 三连音记号、手掌闷音与切音的现状。

M4 新增证据：

* `gpif.js` 的 `noteAccent()` 已存在；M4 把它接到普通音符：无扫弦的 beat 上，带 `<Accent>` 的 note 写入 `modifier.accent()`，复用 `tab-render-svg.js` 既有品数上方短横线。
* 扫弦拍不把重音下沉到每根弦，只保留 `kind.strum.accent`，避免同一次扫弦按弦数重复计数；`applyTechniques()` 统一统计 `stats.accent`，并进入“技巧映射”Info。
* `drawStrumArrows()` 消费 `kind.strum.accent`：重音箭头线宽 `2.6 → 4.2`，箭头宽度 `11 → 13`，同时加 `strum-accent` 类；不额外画容易被误读成品数重音的独立短线。
* 音频链路：`buildNoteEvents()` 普通音符重音 `velocity = 1.25`、普通 `1`；`buildStrumEvents()` 扫弦重音 `1.25`、普通 `1`，并带 `accent` 标记；`player.template.html` 的 `makeNote()` 新增 `level: event.velocity`，此前该字段完全未消费。
* `gpif-accent.test.mjs` 3/3 通过：普通音符 `modifier.accent` + 力度差异、扫弦拍首重音不重复标每根弦 + 箭头加粗 + 无 NaN、真实样本 12 个重音扫弦。
* 全量 `node --test` 61/61 通过，`npm run check` 通过（46 个 JS 文件）。
* 真实样本 `三套二节奏练习.gp`：3 小节、131 个项目、32 个扫弦，其中 12 个拍首重音；`techStats.accent = 12`；真实样本没有普通单音重音，普通音符分支由合成样本覆盖。
* 合成样本 `accent-sample.gp`：2 小节，第一小节两个普通单音重音 + 两个普通音，第二小节一个重音下扫 + 一个普通上扫；`techStats.accent = 3`，360×900 截图可见普通音符短横线与加粗扫弦箭头。
* 播放器验证：Edge CDP 写入真实样本后，360×900 截图 `dist/gp-import-samples/extracted/render/accent-player-360x900.png` 显示“技巧映射：扫弦 32、重音 12”，可见 10 个首屏重音扫弦；完整渲染 `accent-360x900.png` 共 12 个。
* 版本保持 `0.2.2` / `143` dev，未 bump、未发 Release；统一 dev 包为 `dist/dev/GuitarShell-dev-20261203-1949-f203d59.apk`，已包含 M2–M4，尚未做本轮真机验收。

### 16.12 直接映射验收（2026-12-03，M5 记号收口）

结论：**整体仍未通过，M5 本批记号项通过**。剩余缺口是和弦指法图专项断言与真实 3/4 歌曲样本。

M5 新增证据：

* `model.js` 新增 `fret.palmMuted(value)`；`gpif.js` 新增 `noteFlagOn()`，同时兼容 Property 子节点与直接节点，并把 `0 / false / no / none / off` 判为 false，避免 `<Muted>0</Muted>` 被误判。
* `fretOf()` 新增 `PalmMute → palm_muted`、`Staccato → staccato`；`Muted` 仍只写 `muted`，`HarmonicType` 仍写 `harmonic`。
* 新增 `rhythmMarks()` / `rhythmTicks()`：`AugmentationDot@count` 与 `PrimaryTuplet@num/den` 同时供时值与 modifier 使用；note item 写 `modifier.dotted(count)`、`modifier.tuplet(num, den)`，切音写 `modifier.cut()`。
* `applyTechniques()` stats 扩展为休止、附点、三连音、泛音、手掌闷音、切音六项，并进入“技巧映射”Info。
* `tab-render-svg.js` 新增 `drawRests()`、`drawTuplets()`、`drawPalmMutes()`；`drawNotes()` 支持 `harmonic` 品数、菱形外框、附点叠加与切音小点；连续同 tuplet 合并成一条括号。
* `audio-scheduler.js` 的 `numericFret()` 支持 `{harmonic:n}`，泛音按同品普通音高发声并保留 `harmonic=true`；`palm_mute` 力度 0.55、时长上限 0.18s；`cut` 力度 0.92、时长上限 0.12s；扫弦整拍全 palm / cut 时同步处理。
* `gpif-notation.test.mjs` 3/3 通过：模型与 SVG 记号、发声口径、真实样本泛音与 6/8 布局。
* 旧测试已改为新行为断言：`gpif-mapping.test.mjs` 的附点 / 三连音 modifier 与泛音可听、`sheet-p3.test.mjs` 的泛音可听。全量 `node --test` 64/64 通过，`npm run check` 通过（46 个 JS 文件）。
* 合成样本 `m5-notation.gp`：4 小节，前两节 4/4、第三节 3/4、第四节 6/8；`techStats` 为休止 2、附点 1、三连音 3、泛音 1、手掌闷音 1、切音 1；360×900 截图 `m5-notation-360x900.png` 可见休止折线、`5·`、三连音括号、菱形 12、`PM`、切音点、3/4 三音与 6/8 六音；播放器截图 `m5-notation-player-360x900.png` 的 Info 与上述计数一致。
* 真实样本 `白色公路.gp` 泛音 >= 6，解析与发声通过；真实 6/8 样本 `再见了 最爱的人.gp` 播放器 chip `6/8`、2 小节、`total = 2880`、无 NaN，截图 `m5-sixeight-player-360x900.png`。
* 真实 GP 的 `<PalmMute>` 基本是 Track 级演奏设置，Note 级 `PalmMute` / `Staccato` 目前只有合成样本；3/4 目前只有合成小节，尚无真实 3/4 歌曲样本。
* 版本保持 `0.2.2` / `143` dev，未 bump、未发 Release；统一 dev 包为 `dist/dev/GuitarShell-dev-20261203-2022-1d7faf2.apk`，5,074,520 字节，`versionName 0.2.2-dev.20261203-2022` / `versionCode 143`，已包含 M2–M5，尚未做本轮真机验收。

### 16.13 直接映射验收（2026-12-03，M6 导入报告）

结论：**M6 报告口径通过，整体仍未通过**。11.2 的字段与四类统计已收进 `report`，剩余缺口仍是和弦指法图专项断言与真实 3/4 歌曲样本。

M6 新增证据：

* `gpif.js` 新增 `buildImportReport()`；`parseGpif()` 返回值增加 `report`，`Info · import_report` 与 `report.message` 共用同一份数据。
* 选中轨对象增加 `name`，报告写 `track.number` / `track.name` / `track.totalTracks`；同时在 `report` 写 `tuning`、`capo`、`tempo`、`timeSignature`、`measures`、`noteCount`、`firstTick` / `lastTick`、`structure.repeatCount` / `playOrder`。
* `mapped` 由 `techStats`、`noteEntries.length`、和弦数、`Muted` 死音生成；`degraded` 扫 note 级 `Bended` / `Bend`、`Vibrato` / `VibratoWTremBar`、`LetRing`、`Ghost`、`Tap` / `Tapping`、`Slap`、`Pop`、`Trill`、`GraceNote` / `Grace`，并单列自然泛音同品发声、人工泛音口径与 `skipped`；`ignored` 用 `tempo_change.count`、`time_change.count` 与非采用轨数；`unsupported` 汇总 `ending_unsupported`。
* `Bended` 是 Marooned 的实际推弦入口，`Bend` 只是兼容写法；`VibratoWTremBar` 是摇把颤音，不能只匹配 `Vibrato`。
* `noteCount` 明确为原始 `noteEntries` 数，不是 `buildNoteEvents()` 的发声事件数；报告的首末 tick 只取非 `Muted` 的死音，末 tick 含音符自身时值。
* 原 `technique_map` Info 删除，避免与 `import_report` 两份统计源并存；`gpif-import.test.mjs` 的断言改为 `import_report`。
* `gpif-import.test.mjs` 新增“GP 导入报告：四类统计与音符、技巧、发声对得上”，断言 `mapped.note = noteCount`、各技巧计数等于 `techStats`、`Bended` 降级、非采用轨数、`buildNoteEvents()` 数量不超过 `noteCount`、首末 tick 覆盖事件；`gpif-notation.test.mjs` 增加合成样本 `report` 字段断言。全量 `node --test` **65/65 通过**，`npm run check` 通过（46 个 JS 文件）。
* 真实样本 `Marooned`：`轨 1「David Gilmour」`、98 小节、708 音符、发声 `17280–183360` tick、已映射 9 类 / 1176 项、降级 2 类 / 163 项（推弦 162 + 技巧目标缺失 1）、忽略 1 类 / 5 项（非采用轨 5）、不支持 0。
* 合成样本 `m5-notation.gp`：4 小节、17 音符、已映射 7 类 / 26 项、降级 1 类 / 1 项（自然泛音同品）、忽略 1 类 / 2 项（变拍号 2）、不支持 0。
* 360×900 播放器截图：`dist/gp-import-samples/extracted/render/m6-report-360x900.png`、`m6-report-real-360x900.png`；Info 高 142px，报告全文可见，无 NaN。
* 版本保持 `0.2.2` / `143` dev，未 bump、未发 Release；统一 dev 包为 `dist/dev/GuitarShell-dev-20261203-2048-e1a9fd5-dirty.apk`，5,078,689 字节，SHA-256 `16E6C704133C24626253AD395F3030D7B0166E1BF79F74BB23DA6BF5441F179A`，`versionName 0.2.2-dev.20261203-2048` / `versionCode 143`，已包含 M2–M6，尚未做本轮真机验收。文件名带 `-dirty` 是因为工作区存在未跟踪的 `gp-lite/17 bars test/`，构建内容来自 `e1a9fd5`。

### 16.14 直接映射验收（2026-12-03，M7 结尾 / 反复 / 双声部）

结论：**M7 收口通过，整体仍未通过**。跨小节结尾、`1 3`、repeat count > 2 与真实双声部冲突已进入代码、`report.structure`、播放顺序断言与截图；剩余缺口仍是和弦指法图专项断言与真实 3/4 歌曲样本。

M7 新增证据：

* `gpif.js` 删除旧的 `normalizeRepeatEndings()` / `explicitOrderFromMeasures()` 与 `buildPlayPlan` 依赖，新增 `repeatCountOf()`、`collectEndingGroups()`、`buildGpPlayOrder()`；repeat close 的 `count` 写入 `measure.repeat_count`，结尾组写回 `measure.ending` / `ending_passes` / `ending_label` / `ending_start` / `ending_end`。
* `buildGpPlayOrder()` 逐遍展开：先播反复块公共前缀，再按遍号选结尾组，最后线性播放尾段；无反复时 `playOrder = null`。`report.structure` 扩展为 `{ repeatCount, repeatBlocks, endings, playOrder }`。
* `tab-render-svg.js` 用 `drawEndingBrackets()` 替换按单小节调用的 `drawEndingBracket()`：同一结尾组在一个 system 内画一条连续顶线，只在真正起点画左竖线与编号，只在真正终点画右竖线；跨 system 时每行画一段，续段不重复编号；`ending_label` 支持 `1,3`。旧 `.gtm` 单小节 `ending` 没有 `ending_start` 时按自身小节兜底，B7-c 不回归。
* 双声部冲突从 `Info` 改为 `Warning · voice_conflict`，消息为“已保留主声部，冲突声部不发声”，带 `count`；`report.degraded` 增加 `voice_conflict`，按被覆盖音符数计。
* 新增 `gpif-repeat.test.mjs` 6 条：合成 `1 3` / count 4、合成跨小节结尾与组括号、合成双声部冲突、真实反复样本、真实 `白色公路` 跨小节结尾、真实 `诗人的眼泪` 双声部冲突。合成 `repeatXml()` 的 repeat close 位置与真实样本统一为“第二结尾之后”，避免测试期望与算法分组错位。
* 全量 `node --test` **71/71 通过**，`npm run check` 通过（46 个 JS 文件），`npm run build:gp-lite` 重新生成 `player.html` / `editor.html`。
* 真实 `guitarpro7__repeat-close-alternate-endings.gp`：5 小节、`1/4`、repeat count 4；`endings = [{startMeasure:2,endMeasure:2,passes:[1,3]}, {startMeasure:3,endMeasure:3,passes:[2]}]`，`playOrder = [0,1,0,2,0,1,0,2,3,4]`，`structure.repeatBlocks = [{startMeasure:1,endMeasure:4,count:4}]`，无 `ending_span` 不支持项。
* 真实 `白色公路.gp`：第一结尾 19–22 小节、第二结尾 23 小节；第 19–22 小节均带 `ending_start=18` / `ending_end=21`，第 23 小节为 `22/22`；`playOrder` 中第 23 小节只出现在第 2 遍，不会把第 2 结尾错误扩到 23–40。
* 真实 `诗人的眼泪.gp`：38 小节、986 音符；第 1–4 小节双声部同弦冲突 1 / 2 / 2 / 1，共 6 个被覆盖音符；4 条 issue 均为 `Warning`，`report.degraded = [{key:'voice_conflict', label:'双声部同弦冲突，保留主声部', count:6}]`，Info 明确显示“降级 1 类 / 6 项”，不静默丢音。
* 360×900 播放器截图：`dist/gp-import-samples/extracted/render/m7-repeat-360x900.png`（`1,3` 与 `2` 结尾，Info “反复 4 遍”、不支持 0）、`m7-voice-360x900.png`（4 条 `Warning · voice_conflict` 与“降级 1 类 / 6 项”）；720 宽结尾段截图 `m7-ending-720.png`（`白色公路` 19–23 小节，第一结尾跨 3 行连续括号、第二结尾独立括号）。
* 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2116-02eab71-dirty.apk`，`5,081,365` 字节，SHA-256 `8CB8AA594A5B8D5F134B5EB8C336DF1E00970C5D40E0DFAA954A6026F9086BC7`；`versionName 0.2.2-dev.20261203-2116` / `versionCode 143`，已包含 M2–M7，尚未做本轮真机验收。文件名带 `-dirty` 是因为工作区存在未跟踪的 `gp-lite/17 bars test/`，构建内容来自 `02eab71`。

保留边界：

* 结尾组在 repeat close 之后时，当前只取标记所在这一小节；多小节 trailing ending 尚无真实样本。
* 某遍没有显式结尾时回退最后一组，是兼容 `1 / 2` 与 count > 2 的当前口径；真实复杂结尾组合仍需样本。
* `structure.repeatCount` 只取第一个反复块的次数；多块不同 count 时看 `repeatBlocks`。
* `voice_conflict` 计数是被主声部覆盖的音符数，不是冲突小节数。

### 16.15 直接映射验收（2026-12-03，M8 滑音 / 循环边界）

结论：**M8 收口通过，整体仍未通过**。`Slide Flags` 滑入 / 滑出、循环起点 tie 目标、循环变速后的长音 / bend 已进入代码、报告与单测；剩余缺口仍是和弦指法图专项断言与真实 3/4 歌曲样本。

M8 新增证据：

* `gpif.js` 增加 `slideOutKind(flags)` 与 `slideInKind(flags)`：`Slide@Flags` 的 `16` / `32` 只写 `modifier.slideIn`，不配对下一个音；`1` / `2` / `4` / `8` / `64` / `128` 才配对滑出目标。`slides` 统计拆为 `slide`（已配对滑出）与 `slideIn`（滑入），报告可见“滑音 11、滑入 6”。
* `tab-render-svg.js` 增加 `drawSlideIn()`，目标音左侧画 `class="slide-in-mark"` 进入线与 `s`；`drawSlide()` 的滑出线加 `class="slide-out-mark"`，两类标记互不串位。
* `audio-scheduler.js` 的 `buildNoteEvents()` 支持 `loopStartTick`；循环起点为 tie 目标时，源音不再把目标 `claimed` 掉，目标音独立起音。`materializeEventForTempo()` 在每遍播放前按当前 tempo 重算时长、bend 的 `targetTicks` 与 slide 的 `gapTicks`，并在 `loopEndTick` 截断跨遍长音。
* `tone-voices.js` 的 `createToneNote()` 支持 `slideIn`：起音先偏移 2 个半音（below = -2，above = +2），在 `min(0.05s, duration * 0.25)` 内滑到目标频率。
* 新增 `gpif-slide-loop.test.mjs` 7 条：Flags 16/32 只滑入与 1/4/2/17 滑出、滑入 / 滑出谱面标记、循环起点 tie 目标重新起音、240 → 120 BPM 后长音与 bend 重算、循环边界截断、滑入起音、真实 `难忘的一天` 样本。全量 `node --test` **78/78 通过**，`npm run check` 通过（46 个 JS 文件），`npm run build:gp-lite` 重新生成 `player.html` / `editor.html`。
* 真实 `难忘的一天 尾奏solo 原速.gp`：33 小节、283 音符；`report.mapped` 为 `滑音 11`、`滑入 6`、`technique_target = 0`；滑入落在第 3、16、19、24、31 小节。360×900 播放器截图 `m8-slide-player-360x900.png` 的 Info 显示“滑音 11、滑入 6”，第 3 小节可见滑入进入线；720 宽截图 `m8-slide-720.png` 同时可见第 3 小节滑入与第 7 小节滑出。
* `Marooned` 保持 `slide = 28`、`technique_target = 1`；`白色公路.gp` 保持 `slide = 12`，M7 已冻结的滑音听感不变。

* 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2147-b4251c8-dirty.apk`，`5,084,791` 字节，SHA-256 `7DD92B86EBADF0E603997D7D847C9480C6900689DFC1FE7B83191E28D45019D9`；`versionName 0.2.2-dev.20261203-2147` / `versionCode 143`，已包含 M2–M8，尚未做本轮真机验收。文件名带 `-dirty` 是因为工作区存在未跟踪的 `gp-lite/17 bars test/`，构建内容来自 `b4251c8`。

保留边界：

* 真实样本只出现 `Slide Flags` 的 `1`、`2`、`4`、`16`；`8`、`64`、`128` 目前只有合成覆盖，没有真实样本。
* 滑入音频的 2 个半音 / ≤50ms 进入是否最终听感合适，需 M9 真机确认。
* 循环边界把长音截到 `loopEndTick`，最后一个小节的延音可能比原谱短；这是为避免跨遍叠音的当前口径。
* 循环起点 tie 目标只在 `loopStartTick` 等于目标 tick 时生效；更复杂的循环内 tie 链尚无样本。

### 16.16 直接映射验收（2026-12-03，M9 重音 / 变拍 / GP5）

结论：**M9 收口通过，7.1 直接映射整体通过**。`Accent` 位掩码、曲中变拍号、按小节节拍器与 GP3–GP5 专用拒绝均已进入代码、报告、单测与真机；M8/M9 批次在 Android 13 `ca14b16` 上通过。

M9 新增证据：

* `Accent` 改为位掩码：`0x01` staccato、`0x04` heavy、`0x08` normal、`0x10` tenuto；`noteAccent()` 只看 `0x04 | 0x08`，`noteStaccato()` 看 `0x01` 并兼容 `<Staccato>`；断音写 `modifier.cut` 并画品数上方小点。
* 17 bars 实测 `accent = 1`、`cut = 12`、`muted = 12`；第 4 小节第 1、5 个八分为 `x`，第 3、7 个八分为切音点，`accent = 0`；真实 `三套二节奏练习.gp` 仍为 `accent = 12`、`strum = 32`。
* `measure.time_signature` 逐小节写入；`buildClickEvents()` 按小节拍号生成 click；`tab-render-svg.js` 在变化小节起点画 `time-signature-change` 标签；播放器 chip 显示“变拍 3/4、6/8”；`report.structure.timeSignatureChanges` 记录变化小节，`ignored` 不再包含变拍号。
* 17 bars 第 9 小节 3/4（3 个四分 click `15360 / 15840 / 16320`）、第 10 小节 6/8（6 个八分 click `16800…18000`）、第 11 小节回到 4/4；谱面标签为 `9 3/4`、`10 6/8`、`11 4/4`。
* `decodeGpContainer()` 允许 `FICHIER GUITAR` 前存在 1 字节长度前缀，真实 `.gp5` 返回 `gp_old_format`。首次真机复测发现 `.gp5` 被 `detectScoreFormat()` 判为未知格式，专用提示不可达；已把 `gp3/gp4/gp5` 加入 `GP_EXTENSIONS` 与文件输入 `accept`，新增 `score-format.test.mjs` 2 条，真机可选中 `.gp5` 并弹出“部分 GP 谱无法导入 / 检测到 GP3–GP5 旧格式”。
* 新增 `gpif-meter.test.mjs` 2 条，扩充 `gpif-accent.test.mjs` 与 `gpif-import.test.mjs`；全量 `node --test` **85/85 通过**，`npm run check` 通过（v0.2.2，46 个 JS 文件），`npm run build:gp-lite` 重新生成 `player.html` / `editor.html`。
* 真机 dev 2250：17 bars 导入、播放、第 4 小节闷音 / 断音、第 9/10/11 小节拍号、节拍器开关、`.gp5` 拒绝均通过；顶栏与 Info 显示一致。截图 `m9-accent-720.png`、`m9-meter-720.png`、`m9-meter-player-360x900.png`、`m9-meter-player-m9-360x900.png`、`m9-gp5-reject-real.png`、`m9-player-real-360x900.png`、`m9-meter-real-360x900.png`。

保留边界：

* 第 11 小节回到 4/4 的额外标签保留，用于明确恢复初始拍号；用户原话只点名第 9、10 小节，如后续视觉验收认为冗余可去掉。
* 360 宽播放器 5 条 Info 占约 198 dp，谱面视口被挤压；是否折叠 Info 留到下一档体验项。
* 滑入等滑音听感细改留到后续音频优化，不作为 M9 门禁。
* 和弦指法图专项断言仍是唯一未纳入 7.1 矩阵的工程缺口，不影响本轮真机验收。

## 17. 变更记录



| 日期         | 变更                                                                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------------------- |
| 2026-12-03 | 建立专项文档，锁定首版范围：GPX/GP7/GP8 只读、首轨 6 弦、自研解析、拒绝 7/8 弦、不做编辑与回写。                                                           |
| 2026-12-03 | 样本验证发现 `.gpx` 为 BCFZ/BCFS 容器而非 ZIP；修正格式描述，GPX 首版支持改为待 spike 评估。                                                      |
| 2026-12-03 | 完成第一轮技术 spike：GPX/GP 解码、真实文件映射、现有渲染 / 播放、错误路径与性能验证；结论 Go，补第 16 节。                                                    |
| 2026-12-03 | 拍板首版范围：GPX 保留；反复改 `metadata.play_order`；capo 由谱面初始化；动态弦名 + 特殊调弦类型；20 MB 不做专项验证；容量溢出不静默丢音符。                           |
| 2026-12-03 | 完成基础适配：`tuning.js` 动态弦名 / 类型识别、`metadata.capo` 与 `resolveCapo()` 初始化、`play_order` 优先消费；新增调弦 /play\_order/capo 9 条测试。 |
| 2026-12-03 | 落地正式 JS GPIF 解析器 `gpif.js`：ZIP/BCFZ 容器、轻量 XML、首轨 6 弦、`play_order`、容量溢出拒绝；真实样本与 `.gpx` 全部跑通，新增 5 条导入测试。               |
| 2026-12-03 | 接入书架导入与播放器：原始 Blob + `gpMeta` 入库、`scoreId` 交接、GP 只读标识与载入错误页；`www` / SW 同步解析器最小模块集。                                   |
| 2026-12-03 | 直接映射验收未通过：建立 `7.1.1` 验收矩阵骨架，标记扫弦 / 歌词 / 重音 / 切音缺实现，自然泛音不发声，报告计数与 GP4/GP5 样本仍缺；版本保持 `0.2.2` dev。 |
| 2026-12-03 | M2：补齐 `Brush/Direction` 扫弦映射、箭头与音频展开；真实样本 32 个扫弦；新增 `gpif-strum.test.mjs` 3 条；矩阵增加扫弦证据。 |
| 2026-12-03 | M3：补齐 Beat 级 `<Lyrics><Line>` 逐拍歌词、延音与 `measure.lyrics`；真实样本 `A/B/C/D`；新增 `gpif-lyrics.test.mjs` 3 条与 360×900 播放器截图；矩阵歌词改为已验。 |
| 2026-12-03 | M1 补齐矩阵证据：新增 `gpif-mapping.test.mjs` 4 条（休止 / 和弦跨度、附点 / 三连音、泛音 / 闷音、3/4 与 6/8）；真实样本确认附点 720、三连音 160、泛音与闷音字段；矩阵改为 `note.fret.harmonic` / `note.fret.muted`，扫弦 / 歌词 / 重音 / 切音仍缺实现。 |
| 2026-12-03 | M2 扫弦：确认 GPIF 使用 `Brush/Direction`，落 `kind.strum`；真实样本 32 个扫弦（16 下 / 16 上），音频 12ms 展开且不重复拨弦，`techStats.strum` 计数；新增 `gpif-strum.test.mjs` 3 条，全量 55/55，360×900 截图可见箭头；歌词 / 重音 / 切音仍缺实现。 |
| 2026-12-03 | M4 重音：普通音符写 `modifier.accent`，扫弦保留 `kind.strum.accent`；箭头 2.6→4.2 加粗；音频 velocity 1.25 / 1 并接入 `makeNote()` 的 `level`；真实样本 12 个重音扫弦，合成样本覆盖普通单音；新增 `gpif-accent.test.mjs` 3 条，全量 61/61，矩阵重音改为已验。 |
| 2026-12-03 | M5 记号收口：休止符、附点 / 三连音记号、自然泛音视觉与发声、手掌闷音、切音、3/4 与 6/8 视觉补证落地；新增 `gpif-notation.test.mjs` 3 条，旧测试改为新行为，全量 64/64；合成样本与真实 6/8 播放器截图入档，矩阵对应项改为已验。 |
| 2026-12-03 | M6 导入报告：`parseGpif()` 返回 `report`，Info 改为 `import_report`，统一 11.2 基础字段与已映射 / 降级 / 忽略 / 不支持四类计数；`Bended` / `VibratoWTremBar` 等 note 级降级项与 `tempo_change` / `time_change` / 非采用轨忽略项入报告；原 `technique_map` 删除；新增报告对账测试，全量 65/65；`Marooned` 与 `m5-notation.gp` 360×900 截图入档。 |
| 2026-12-03 | M7 结尾 / 反复 / 双声部：`1 3` 结尾、repeat count > 2 与跨小节结尾组进入 `play_order` / `report.structure`；结尾括号按组绘制并支持跨 system；双声部同弦冲突改 `Warning` 并计入 `degraded.voice_conflict`；新增 `gpif-repeat.test.mjs` 6 条，全量 71/71；真实反复、`白色公路` 与 `诗人的眼泪` 截图入档。 |
| 2026-12-03 | M8 滑音 / 循环边界：`Slide@Flags` 按位拆分滑入（16 / 32）与滑出（1 / 2 / 4 / 8 / 64 / 128），滑入独立计入 `mapped.slideIn`；循环起点 tie 目标独立起音；`materializeEventForTempo()` 按当前遍 tempo 重算长音、bend、slide 并在循环边界截断；新增 `gpif-slide-loop.test.mjs` 7 条，全量 78/78；`难忘的一天` 的 `滑音 11 / 滑入 6` 与 `m8-slide-720.png`、`m8-slide-player-360x900.png` 入档。 |
| 2026-12-03 | M9 重音 / 变拍 / GP5：`Accent` 位掩码拆分重音与断音；`measure.time_signature` + 小节级 click + 谱面变拍标签；GP3–GP5 文件头长度前缀识别；`.gp3/.gp4/.gp5` 纳入格式判定与选择器 allowlist；新增 `gpif-meter.test.mjs` 2 条、`score-format.test.mjs` 2 条，全量 85/85；真机 17 bars 与真实 `.gp5` 拒绝通过。 |