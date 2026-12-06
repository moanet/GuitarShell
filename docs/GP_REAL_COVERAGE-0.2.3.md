# GP 真实样本覆盖审计（0.2.3 dev / M7 基线 + M8–M14 补记）

> 日期：2026-12-04
> 范围：`I:\吉他` 下 18 份可解析 `.gp` / `.gpx`，另有 2 份 GP7 和弦图样本用于 M6。
> 解析器：`gp-lite/engine/proto/gpif.js`；审计使用每份文件的 `Content/score.gpif` 原文。下表四类计数是 M7 基线；M11 把装饰音 Beat 从普通音口径剔除后，含 `Grace` 的文件音符数会下降，差异见文末“补充样本（M8–M11）”。

## 结论

18 份真实曲谱共 `6,610` 音符，解析 `0 Error`。报告四类合计：已映射 `8,549` 项、降级 `16` 项、忽略 `7` 项、不支持 `0` 项。

`4` 条 `Warning` 全部来自 `诗人的眼泪.gp` 的双声部同弦冲突（`voice_conflict`，共 6 处），是既有降级口径，不是本轮新增。

清单 7 项中：

- 有真实样本：混合 tuplet（`一了白了.gp` 同谱含 `3/1` 与 `3/2`）、跨小节结尾（`白色公路.gp` 第 19–22 小节为 4 小节结尾）。
- 无真实样本，书面豁免：双附点、Note 级 PalmMute / Staccato、真实 3/4 歌曲、repeat close 后多小节 trailing ending、多行歌词 Offset、Slide Flags `8/64/128`。
- 无样本项只补结构守卫单测，不冒充真实覆盖。

## 四类计数

| 文件 | 小节 | 音符 | 已映射 | 降级 | 忽略 | 不支持 | Warning | Error |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| In The Fall Of My Heart.gp | 9 | 64 | 79 | 0 | 0 | 0 | 0 | 0 |
| 还是会寂寞.gp | 63 | 876 | 984 | 0 | 0 | 0 | 0 | 0 |
| 太聪明 间奏.gp | 23 | 201 | 233 | 0 | 0 | 0 | 0 | 0 |
| 太聪明 整曲.gp | 141 | 1102 | 1351 | 0 | 0 | 0 | 0 | 0 |
| 没那么简单.gp | 12 | 142 | 245 | 0 | 0 | 0 | 0 | 0 |
| 诗人的眼泪 前奏.gp | 5 | 61 | 67 | 0 | 0 | 0 | 0 | 0 |
| 诗人的眼泪.gp | 38 | 986 | 1396 | 6 | 1 | 0 | 4 | 0 |
| 一了白了.gp | 4 | 46 | 97 | 0 | 0 | 0 | 0 | 0 |
| 雨下一整晚.gp | 70 | 888 | 1082 | 0 | 1 | 0 | 0 | 0 |
| 再见了 最爱的人.gp | 2 | 19 | 20 | 0 | 0 | 0 | 0 | 0 |
| 白色公路.gp | 40 | 472 | 605 | 8 | 2 | 0 | 0 | 0 |
| 难忘的一天 尾奏solo 新修指法 练习.gp | 33 | 282 | 359 | 1 | 2 | 0 | 0 | 0 |
| 难忘的一天 尾奏solo 原速.gp | 33 | 283 | 357 | 1 | 0 | 0 | 0 | 0 |
| Shape of my heart.gp | 54 | 762 | 998 | 0 | 0 | 0 | 0 | 0 |
| 前奏 她来听我的演唱会.gp | 7 | 162 | 242 | 0 | 1 | 0 | 0 | 0 |
| 切分加连音 练习.gp | 8 | 78 | 88 | 0 | 0 | 0 | 0 | 0 |
| 三套二节奏练习.gp | 3 | 99 | 218 | 0 | 0 | 0 | 0 | 0 |
| E大调音阶练习 击勾弦混合.gp | 7 | 87 | 128 | 0 | 0 | 0 | 0 | 0 |

降级项为双声部同弦冲突 `16` 处；忽略项为非采用轨 `7` 轨。两者均已在导入报告中单列，不进入 `unsupported`。

## 清单逐项

### 1. 双附点

- 真实样本：`0 / 18`。全部样本只出现 `AugmentationDot count="1"`，没有 `count="2"`。
- 单测：`gpif-mapping.test.mjs` 新增 `count=2` 结构守卫，断言四分音符时值 `840` tick、`dotted.count === 2`、报告计 `1` 项。
- 结论：代码分支有单测，真实样本书面豁免。样本清单中没有双附点曲谱，不能用合成谱冒充真实覆盖。

### 2. 混合 / 跨小节 tuplet

- 真实样本：`一了白了.gp`，4 小节、46 音符，同一份谱内同时出现 `3/2`（Eighth）与 `3/1`（32nd）。另有 8 份样本含 `3/2`。
- 单测：`gpif-mapping.test.mjs` 新增同谱混合 `3/1` 与 `3/2` 结构守卫，断言 `160` tick 与 `20` tick、两个 `tuplet` modifier。
- 结论：混合 tuplet 有真实样本；跨小节 tuplet 无真实样本，部分豁免。现有解析按 Beat 独立展开，不跨小节合并。

### 3. 真实 Note 级 PalmMute / Staccato

- 真实样本：`0 / 18`。样本中的 `<PalmMute>0.3</PalmMute>` 是 Track 级音色参数，不是 Note 技巧；`Staccato` 节点为 `0`。
- 单测：既有 `gpif-notation.test.mjs` 已覆盖 Note 级 `PalmMute` 与 `Staccato` 的解析、报告与谱面标记。
- 结论：书面豁免真实样本。当前真实曲库没有 Note 级闷音 / 断音，不能用 Track 参数冒充。

### 4. 真实 3/4 歌曲

- 真实样本：`0 / 18`。`17-bars-test.gp` 与 `m5-notation.gp` 是项目自建样谱，不计入真实歌曲覆盖。
- 单测：既有 `gpif-meter.test.mjs` 已覆盖 3/4、6/8 与变拍容量。
- 结论：书面豁免真实样本。真实曲库没有 3/4 歌曲。

### 5. repeat close 后多小节 trailing ending

- 真实样本：3 份含 `1;2` 结尾。`诗人的眼泪.gp` 为第 24 / 25 小节单小节结尾；`Shape of my heart.gp` 为第 32 / 33 小节单小节结尾；`白色公路.gp` 第 19–22 小节为 4 小节结尾（含 repeat close 小节），第 23 小节为第 2 结尾。
- 单测：既有 `gpif-repeat.test.mjs` 的「跨小节结尾保留一整段跨度」已覆盖多小节结尾与播放顺序；本轮未改反复逻辑。
- 结论：多小节结尾有真实样本；repeat close 之后的多小节第 2 结尾仍无样本，部分豁免。`白色公路` 的第 2 结尾只有 1 小节。

### 6. 多行歌词 Offset

- 真实样本：18 份均有 `Lyrics` 块，通常 5 行，但每行 `Text` 为空、`Offset` 全为 `0`；非零 Offset 计数 `0`。
- 现状：解析器只取第一条非空歌词行，不读多行 Offset。
- 结论：书面豁免。真实曲库没有带内容的多行歌词，也没有非零 Offset；不把空行当成多行歌词覆盖。

### 7. Slide Flags `8/64/128`

- 真实样本：`0 / 18`。真实样本只出现 `1`、`2`、`4`、`16`、`17`、`32`，没有 `8/64/128`。
- 单测：`gpif-slide-loop.test.mjs` 新增结构守卫，断言 `8` 映射 `outUp`、`64` 映射 `pickDown`、`128` 映射 `pickUp`，报告滑音计数 `7`。
- 结论：代码分支有单测，真实样本书面豁免。

## 补充样本（M8–M11）

- 样本：`gp-lite/engine/tests/fixtures/gp/real/guitarpro8__faulty.gp`（Marooned，98 小节，708 音符）。
- `Bended` 144 处，全部解析为 `modifier.bend`；`Harmonic` 66 处，留给 M12 做真实覆盖。推弦谱面 / 报告已达验收，音频听感不好，后续重做。
- 普通 `Vibrato` 仍为 0，M9 只能用结构正确的合成 GPIF 夹具 `gp-lite/engine/tests/fixtures/gp/synthetic/m9-vibrato-test.gp` 验证，不能算真实覆盖。`Ghost`、`Trill`、`PinchHarmonic` 仍为 0；`Grace` 在 M11 已找到真实样本，不再算缺口。
- `VibratoWTremBar` 22 处，全部是 Beat 属性；一个 Beat 可带多个音符，按受影响音符计为 48 个，M9 起进入“摇把颤音”降级，不再只查 Note。
- 真机：Android 13 `ca14b16` 打开该谱，Info 显示“推弦 144”；合成揉弦样本 Info 显示“揉弦 4 / 摇把颤音 1”，第 1 小节首音、第 2 小节第 1/2/4 拍有波浪标记，第 2 小节第 3 拍摇把颤音无标记；用户反馈听不出揉弦与普通音差别，音频待重做。
- `LetRing` 真实覆盖：`白色公路.gp` 首轨 40 小节 454 音符（M11 口径；旧 472），`LetRing` 2 处，均进入 `mapped.letRing`，`degraded` 无 Let Ring；两个事件分别延到第 1 与第 33 小节末，360 宽无 `NaN`。`难忘的一天 尾奏solo 新修指法 练习.gp` 的 261 处 `LetRing` 全部在第 2 轨 `Steel Guitar`；App 只读首轨“音轨 1”，该轨 `LetRing` 为 0，因此这 261 处只做 `trackIndex: 1` 的解析器级校验，不计入 App 首轨真实覆盖。
- `Ghost` 真实样本仍为 0；合成 GPIF 夹具 `gp-lite/engine/tests/fixtures/gp/synthetic/m10-letring-ghost-test.gp` 2 小节 8 音符，`Let Ring 2 / 幽灵音 2`，幽灵音力度 `0.45`、谱面括号 `(5)` / `(7)`，360 宽无 `NaN`，不能冒充真实覆盖。
- 真机：Android 13 `ca14b16` 导入 `m10-white-road.gp`，Info 显示“Let Ring 2”且 `degraded` 仅自然泛音 6；导入合成样本后 Info 显示“Let Ring 2 / 幽灵音 2”，第 1 小节 `(5)`、第 2 小节 `(7)` 括号可见，播放 4.0 s 正常结束；用户反馈 Let Ring 没有自然渐弱、Ghost 弱化不明显，音频待重做。

### M11 Grace 真实覆盖

- 按 App 首轨口径扫描本地真实 `.gp` 的 `Content/score.gpif`，共 6 份文件、35 处 `Grace`：`前奏 她来听我的演唱会.gp` 1、`白色公路.gp` 18、`一了白了.gp` 1、`没那么简单.gp` 6、`难忘的一天 尾奏solo 原速.gp` 5、`难忘的一天 尾奏solo 新修指法 练习.gp` 4。
- `白色公路.gp` 首轨 40 小节、454 音符、`mapped.grace 18`、`degraded` 仅自然泛音 6；`buildNoteEvents()` 生成 18 个 `grace` 事件，最早 tick 900、midi 57、3 弦 2 品，无负 tick；360 宽谱面 18 个 `grace-mark`、无 `NaN`。装饰音 Beat 不占小节时间，后续主音 tick 不再被整体推后。
- 真机 Android 13 `ca14b16` 导入真实样本后 Info 显示“454 音符、装饰音 18、降级 1 类 / 6 项：自然泛音 6”，第 2 小节 D 弦 2 品左侧可见倚音斜线；因导入器按内容哈希去重，真实样本使用附标记副本 `m11-white-road-v2.gp` 导入，乐谱内容不变。音频待听感验收。

### M11 Trill 缺口

- `Trill` 在本地真实样本中仍为 0。`dart_gp_tab_reader` 0.4.0 的 GPIF 读取器确认 `<Trill>` 是 `<Note>` 直接子节点、文本为辅助音 MIDI，但结构证据不等于真实曲谱覆盖。
- 只使用合成夹具 `gp-lite/engine/tests/fixtures/gp/synthetic/m11-trill-grace-test.gp` 验证：高音 E 7 品 + `<Trill>72</Trill>`，解析为辅助音 8 品 / MIDI 72 / `period_ticks 120`，120 BPM 四分音符得到 4 次交替；不能声称真实 Trill 覆盖。

### M12 泛音真实覆盖

- `白色公路.gp` 首轨 6 处 `HType=Natural`、`HFret=12.000000`，均为 G 弦 / B 弦 12 品；解析 `type:'natural'`、`midi:null`，按同品普通音高发声，报告 `degraded.natural_harmonic = 6`。真机 Info 显示“泛音 6”，与解析一致。
- `guitarpro8__faulty.gp`（Marooned）66 处 `HType=Artificial`、`HFret=12`，均不在 App 采用的首轨；首轨读取口径下不计入真实覆盖，只能作为结构样本，不能声称首轨人工泛音覆盖。
- 本地全部 `.gp` 扫描后，首轨 `Artificial` / `PinchHarmonic` 均为 0；`tap` / `semi` / `feedback` 也未出现。人工 / pinch 仍只用合成夹具 `gp-lite/engine/tests/fixtures/gp/synthetic/m12-harmonic-test.gp` 验证，覆盖文档保留缺口。
- 真机听感：用户反馈泛音音效与普通音没有差别。当前自然泛音仍按同品普通音高发声，转音频专项 A6 统一处理。

### M13 和弦指法图真实覆盖

- 扫描 `I:\吉他` 下 18 份可解析 `.gp`，首轨共 89 张和弦图；77 张有内置库 / 生成候选，其中 65 张指法相同、12 张不同；12 张原本无库，包含 `F7M`、`F(no5)`、`F/G`、`C7M`、`Dm/C`、`C/D` 等。
- 12 张差异样本全部保留 GP 自定义 Voicing：`一了白了.gp` 的 G 为 `32003x`（内置库 `320003`）、Em 为 `xx2000`（内置库 `022000`）；`没那么简单.gp` 的 Bb 为 `x1x011`（内置库 `x13331`）、Csus2 为 `x35533` 3 把位、F/A 为 `x0x565` 5 把位；`诗人的眼泪.gp` 的 Gmaj7 为 `3x0032`（内置库 `320002`）。
- 89 张图全部落在四品渲染窗口内，没有因 `chordWindow()` 被裁掉的按弦点；`shape` 跨度较大的 Csus2 / F/A 通过 `3fr` / `5fr` 标签与横按胶囊保留原把位。
- 横按只从 GP `Fingering` 推断：同一手指、同一品的多个落点跨度 ≥ 2 才画胶囊；`D` 高把位 `5fr` 通过结构断言；`F/A` `5fr`、`Csus2` `3fr` 在真实样本预览中显示正常；普通开放和弦不误画横按。
- 回退口径：`Diagram` 缺失、`string_count != 6` 或没有任何有效弦位时，仍走手工库 / 生成候选；非 6 弦结构守卫已加入 `gpif-chord-diagram.test.mjs`。
- 真机 `0.2.3-dev.20261204-1913` 抽查 `一了白了` 的 `F7M` / `Em` / `Am` / `G` / `F` / `G/B` 与 `没那么简单` 的 `F(no5)` / `C/E` / `Bb` / `F/G` / `Csus2 3fr` / `F/A 5fr` / `C7M` / `Dm/C`，弦位、开弦 / 闷弦、`3fr` / `5fr` 标签与横按条一致，无 `NaN`。截图 `dist/device-m13m14-70-meiname-csus2-3fr.png`、`dist/device-m13m14-71-meiname-fa-5fr.png`。


### M14 D.S. / D.C. / Coda / Fine 真实覆盖

- `Shape of my heart.gp`：54 个 MasterBar。m9 `Target=Segno`，m32 `Target=Coda` + 反复结束 + 第 1 结尾，m46 `Jump=DaSegno`，m47 `Target=DoubleCoda`。解析为 93 步：m46 先播当前小节，再回 m9；回跳后 m32 作为 To Coda 落点，转 m47 `DoubleCoda`；没有 `direction_*` Warning。
- `雨下一整晚.gp`：70 个 MasterBar。m34 `Jump=DaCoda`，m69 `Target=Coda`。解析为 36 步：m34 后直接进入 m69，m35–m68 不进入 `play_order`。
- `诗人的眼泪.gp`：38 个 MasterBar。m38 `Target=Fine`，没有回跳。解析为 61 步，`Fine` 只作谱面记号，不截断线性播放；既有 4 条 `voice_conflict` 仍是双声部口径，不是导航新增。
- 18 份可解析 `.gp` 中只有这 3 份含 `Directions`；`Coda` / `DoubleCoda` 并存的启发式只在 `Shape of my heart` 成立，其余样本没有足够数据验证多次嵌套。
- 谱面：360 宽真实样本分别出现 `Segno` / `To Coda` / `D.S.` / `Coda Ⅱ`、`→Coda` / `Coda`、`Fine`，导航行独立占 14 dp，无 `NaN`。
- 真机：`Shape of my heart` 从 m46 播放回 m9、从 m32 播放进 m47 `Coda Ⅱ`；`雨下一整晚` 从 m34 播放直接落 m69；`诗人的眼泪` m38 `Fine` 可见且不截断。三份无 `direction_*` Warning、无 `NaN`。

## 回归

- 新增结构守卫：`gpif-mapping.test.mjs` 双附点、混合 tuplet；`gpif-slide-loop.test.mjs` Slide `8/64/128`。
- 全量 GP 引擎单测与工程门禁见 `CURRENT_TASK.md` 的 M7 收口记录。
- 真实样本解析 `0 Error`，`4 Warning` 均为既有 `voice_conflict`；本轮未新增 Warning / Error。
