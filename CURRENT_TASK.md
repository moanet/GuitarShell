# CURRENT_TASK-0.3.10-dev-player-landscape

- **状态**：**进行中**（2026-12-17 立项）。阶段四「播放页大专项」：横屏双轨适配 / 谱面拥挤与连音线渲染，#3 悬浮控制条并入 chrome 方案。按 **0.3.11 起步、小批迭代**，不预占 0.4.0（进 0.4.x 需用户单独决定）；P0 量化复现已完成（浏览器 + 真机）；**P3 slur 根治已完成并经用户真机 dev 包验收通过（产品提交 `d28a8a0`，全量 256 测试）**；**P1 悬浮 overlay 浏览器侧已完成**（产品提交 `d41ebcc`，CDP 45/45 + 256 测试 + check 全绿）；**P1.1 真机反馈 A 组 7 项 chrome 小修已装机验收**（产品提交 `5cd6239`，CDP 53/53 + 256 测试 + check 全绿；用户真机反馈 6 条，其中 3 条需改）；**P1.2 二轮小修已完成并经用户本人真机验收通过**（产品提交 `8bffb5e`，dev 包 `20261217-2308-fe8543a`，CDP 35/35 + 256 测试 + check 全绿；用户反馈 1–3 项满意、"这版可以收口"）；**0.3.11 发布中**（versionCode 162，正式包当轮豁免真机复核——dev 包已验收、正式包仅版本号/STAMP/SW 差异，参照 0.3.9 豁免先例；构建装机后用户当轮明确"发布"；P1 发布执行脚本 `scripts/release-publish.mjs` 已参数化沉淀并在 0.3.11 实战）；**P2 双轨 fit-height 并入 B 组**「音轨控制 + 双轨显示重构」任务书 `docs/plan/track-mixer-plan.md`（随 B 组一起做，不再单开）；**P4「宽度根治」独立专项、暂缓**（当前显示已明显改善，视后续需要再启动，不阻塞 0.3.11）。
- **基线**：起始稳定版 `0.3.10` / `versionCode 161`（2026-12-17 已发布，tag `v0.3.10`）；立项时 dev HEAD `a3f4677`（含发布工具链 P0 修复 `12a1e17` 与文档同步 `a3f4677`，均未进 main）。**目标版本不预占**：首个稳定快照默认候选 `0.3.11`（末位 +1），构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定；若跨多批可能拆 `0.3.11` / `0.3.12`，进 `0.4.x` 单独决定。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-shelf-metronome-batch.md](docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-shelf-metronome-batch.md)（T1–T4 书架 / mini 拍号 / 布局 / GP-lite 主题，已随 0.3.10 发布归档）；阶段三 base-sheet / 预节拍 / CI 档同目录。
- **依据**：[TASK.md](TASK.md) §4、[docs/plan/player-landscape-plan.md](docs/plan/player-landscape-plan.md)（本地 ignored，完整规划与原始复现记录）、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)。

> 本档解决用户 2026-12-12/13 真机记录的横屏播放问题：① 横屏谱面整体太靠下、顶部 chrome 挤占；② 横屏双轨整对在现有视口高度下显示不全（P0 实测：浏览器双轨整对 480–508px vs 横屏 viewer 235–268px，真机 838×358 viewer≈232–236dp 下 A/B 须滚动切换，见执行记录）；③ 《难忘的一天》solo 第 19、20 小节排版过挤导致连音线（slur）不显示。另并入 #3 GP-lite 悬浮控制条（播放中自动隐藏、轻触唤出，为谱面腾空间）。2026-12-17 用户逐条拍板口径见「已定口径」。

## 本档目标

1. **横屏不被 chrome 挤占**：播放中顶部 chrome（topbar / meta / toolbar）压缩或悬浮让位，折叠小条改为脱离文档流的悬浮 overlay，viewer 实际可用高度增加；轻触谱面可唤出完整控件。
2. **双轨整对横屏可读**：fit-height 等比缩放（`scale = viewerH / pairH`，设可读性下限，低于下限改可滚动并保持整对居中）+ 横屏宽幅重排与双轨紧凑纵向度量；缩放后播放跟随坐标换算正确、不错位。
3. **slur 正常绘制**：修复拥挤谱面连音线不显示（《难忘的一天》19/20 小节），靠渲染 / 避让修复，**不靠缩放掩盖拥挤**。

不预占版本号；P0–P3 分批独立 dev 包 + 用户本人真机验收 + 立即推 dev，全部完成后按 VERSIONING 锁定版本、发布当轮归档本档并重建空根档。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| P0 | 横屏量化复现与基线 | P0 | 浏览器 CDP + 真机量出 chrome / viewer / pair 高度与裁切滚动，定位 slur 根因方向 | 横屏高度预算（chrome 完整/折叠、viewer、pair、可滚性）+ 双轨复现截图；slur 复现路径与根因方向；探针仅在 `%TEMP%`、零产品代码改动 | 已完成（`d4c0ed5` 浏览器基线、`c5b9b81` 真机复测；slur 根因在 P3 用用户谱定位，见下） |
| P1 | 横屏 chrome 压缩 + 悬浮控制条 overlay | P1 | 播放中折叠小条脱离文档流悬浮，topbar / meta 联动让位，轻触唤出 | 横屏播放时 `#transport` 不占文档流、viewer 高度增加；悬浮条可播放 / 停止 / 节拍器 / 速度，轻触谱面唤出完整控件；竖屏 360/320、深 / 浅主题、播放 / 暂停 / 结束 / 切谱不回归；dev 包由用户真机验收 | 已完成并真机验收（`d41ebcc`，随 0.3.11） |
| P1.1 | P1 真机反馈 A 组 chrome 小修（7 项） | P1 | 折叠只留播放控件、⌄ 纯图标、按钮化、播放半透明、首点谱面只展开、跟随当前行居中 | 折叠态无状态/meta、⌄ 无框纯图标、停止红钮/从头次级钮、播放中 .78 半透明（竖屏实色）、横屏折叠首点只展开不 seek、换行即居中；CDP 53/53 + 256 测试绿，待真机 | 已完成并真机验收（`5cd6239`，随 0.3.11） |
| P1.2 | P1.1 真机反馈二轮小修（透明度 / 横屏居中 / 按钮配色） | P1 | 播放胶囊更透、横屏当前谱表对齐整个屏幕正中、浅色播放绿 / 深色次级钮提亮 | 播放中折叠胶囊 .60 半透明；横屏视觉谱表中心屏幕 y≈屏中（CDP diff=0），竖屏不变；浅色播放绿、深色从头/回到位置亮底清晰；CDP 35/35 + 256 测试绿，待真机 | 已完成并真机验收（`8bffb5e`，dev 包 `2308`，随 0.3.11） |
| P2 | 双轨 fit-height 适配 + 紧凑纵向度量 | P1 | 整对横屏尽量一屏可读，缩放后播放跟随不错位 | 先在 lab 出横屏对比原型并经用户拍板；`scale=viewerH/pairH` 设可读性下限（0.72–0.8 待 P0 数据定），低于下限可滚且整对居中；逐小节 / 双轨跟随坐标换算正确；收紧 laneGap / pairGap / 技术行 / 歌词后 pair 高下降；`check`+`test` 绿，dev 包真机验收 | 并入 B 组（`docs/plan/track-mixer-plan.md`），随 B 组双轨显示重构一起做，不再单开 |
| P3 | slur 连音线渲染 / 避让修复 | P1 | 拥挤谱面 slur 正常绘制，不靠缩放掩盖 | 19 两 tie 弧恢复、目标音隐藏跨弧；密排列距均匀，rest 上移 B/G 间、slideIn 保留 `s` 不重叠；三视口 + 真机 dev 包通过，新增 2 条密排 tie 回归测试 | 已完成并真机验收（`d28a8a0`，随 0.3.11） |
| P4 | 宽度根治（原方案三，独立专项） | P2 | 真实估宽 + 装箱/分行重写，解决整体偏密 | `naturalWidthOf` 改真实列宽估宽、`packedLinePlans` 装箱/分行重写；横屏密集小节拿更宽 box（一行 3–4 小节而非硬塞 5 个），竖屏 B 口径不横滚/不拆行/保留一行多完整小节预读；多谱回归 + 浏览器/真机双验收 + 独立 dev 包 | 独立专项、暂缓（当前显示已明显改善，视后续需要再启动，不阻塞 0.3.11） |

> 「验收」列只写一两句可观察现象 / 关键断言；完整口径、代码落点、CDP 原始数据、截图清单与踩坑放表后「已定口径 / 技术落点 / 执行记录」，归档时随档进 `docs/archive/`（本地不入库）。

## 执行记录（紧凑）

> 每完成一个任务追加一小节：关键断言（通过数 / 关键 computed 值 / 真机结论）+ 异常（误报 / 踩坑 / 处理，无则写「无」）+ 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。

```markdown
### P<ID> <任务名>（`<提交 hash>`）
- 关键断言：<通过数 / 关键 computed 值 / 真机或自动化结论，一两句>
- 异常：<误报 / 踩坑 / 处理；无则写「无」>
```

### P0 横屏量化复现 · 浏览器 CDP 侧（2026-12-17，已完成）

探针 `%TEMP%\guitarshell\player-landscape-t0\t0-measure-v4.mjs`（隔离 CDP target + 独立 Edge profile `p0-edge-v3` 端口 9433 + 仓库根静态服务 8123；每次新建专属 target、结束 `/json/close`，不碰其他标签页）。双轨 fixture 用 `gp-lite/engine/tests/fixtures/gp/synthetic/m18-dual.gp`（当前唯一可导入双轨谱：2 小节、A=音轨1 标准调弦 / B=Steel Guitar Drop D，`trackCount=2`）。零产品代码改动。

- **852×393 横屏**（命中 `orientation:landscape and max-height:520px`）：chrome 各盒高 topbar47 / meta45 / transport38（折叠 42），viewer=stage=268（折叠 264，反减 4）；双轨整对 spacer/SVG 508（主 g bbox 480），scrollH512 / maxScroll244；A 轨头 relStageTop8 完整可见，B 轨头 relTop250（stage268）仅露 18px；滚到底 A 滚走、B 头 relTop6 到顶；单轨对照 SVG204 < viewer268、maxScroll0 一屏放下。
- **800×360 窄横屏**：viewer235（折叠 231）；整对仍 508、maxScroll277；B 轨头 relTop250 > stage235，**整轨不可见**；滚到底 B 头仍在视口上方 27px；单轨 SVG204 < 235 可放下。
- **393×852 竖屏对照**（不命中横屏断点）：topbar49 / meta48 / transport58（折叠 42，折叠省 16），viewer693（折叠 709）；窄宽致 2 小节折成每轨 2 system（`laneSystems[2,2]`、`systems=4`），整对反增至 904（主 g876）、maxScroll215；A/B 两轨头首屏均可见（B relTop240），但整对仍不全；单轨 SVG194 < 693 可放下。
- **结论**：双轨整对 480–904 远超 viewer（横屏 235–268 / 竖屏 693），**横竖都无法靠滚动同屏完整对照整对**——横屏是 viewer 过矮（B 轨头被裁），竖屏是窄宽折行（整对更高）；单轨三视口均一屏放下，问题只在双轨堆叠。横屏折叠小条 38→42 反占高（viewer 反减），**横屏折叠是负优化**；竖屏折叠有正收益（状态换行占高）。→ P1 悬浮 overlay 必须脱离文档流、不占 viewer，不能沿用「折叠占位」。
- **单轨长谱旁证**：内置 `EMBEDDED_SONG`「晨光练习曲」（单轨 8 小节，`player.html:1601`）在 852×393 下 spacer2110 / 8 system / maxScroll1841，窗口化 SVG 首屏 512、滚到底 777（`#spacer` 撑高 + 视口窗口化渲染正常）。

**结构 / 规则事实（供 P1/P2）**

- `tab-layout.js` `layoutTabPair` L150：不足 2 轨回退单轨（L158–168）；`laneGap=10`（同 pair 内 A/B 间）、`pairGap=18`（相邻 pair 行）L243–244；按 system 行堆叠，整对高 L272–275。
- 多轨选择 `gpif.js:1715`：自动模式取 `selectable.slice(0,2)`（前两条合格 6 弦非打击乐轨）；`gpif.js:1729` 无合格轨报「没有可导入的 6 弦非打击乐轨」。
- `score-viewport.js` 纯几何滚动 / 跟随、**当前无 scale/zoom**；`followScrollTopForSpan` L145 已有整对居中公式（L152–153），P2 缩放需补 scale 后几何 / 锚点换算。
- 横屏媒体查询 L1197–1248 未覆盖 `.status` flex；宽 <620 的窄横屏会叠加 `max-width:620px` 的 `flex:1 0 100%`（L1191）致状态换行、transport 变高，P1 需显式覆盖。
- `#speed-presets` 七档倍速在右上角「...」`#more-panel` 内（L1309–1317），不在主 transport；more-panel 关闭时容器 h=0。

**fixture 事实**：`real/guitarpro7__layout-configuration-multi-track-all.gp`（8.5KB）与 `...guitarpro8...gp`（13.5KB，ZIP `PK` 头）均为布局配置测试夹具、无合格 6 弦轨，player 打开即失败并回退内置谱；`m18-dual.gp` 是当前唯一可导入双轨 fixture（极简 1 system/轨；多 system 双轨真实几何待真实谱或构造 fixture 补）。《难忘的一天》不在仓库，slur 19/20 小节复现待用户提供谱文件或真机 / 已加载浏览器复测。

**踩坑 / 隔离**：① 探针初版只等 `systems>0`，但 player 打开即内嵌「晨光练习曲」（8 system 单轨），GP8 未加载完就误判成功、测的是内置谱；v4 改为喂文件前记录初始签名、等 title/trackCount 相对变化且连续 2 次稳定，`trackCount<2` 时告警。② 旧 CDP 9422 / `player-landscape-edge` 从日常 profile 迁移扩展并恢复用户标签页，与探针冲突卡死；改用全新独立 profile `p0-edge-v3` + 9433 + `--disable-extensions/--disable-sync/...`，每次新建专属 target，m18 三视口结果可重复。

**截图**（`%TEMP%\guitarshell\player-landscape-t0\shots\`）：`m18-852x393-pair-full/-pair-bottom/-pair-collapsed/-single.png`、`m18n-800x360-*.png`、`m18p-393x852-*.png`；关键证据：800×360 pair-full（B 轨整轨在视口外）、393×852 pair-full（A1/B1/A2 折行堆叠、两轨头可见）、852 pair-full（B 头仅露 18px）。

**P0 剩余待办（浏览器侧）**：slur 19/20 小节复现路径与根因方向（真机 0.3.10 单轨未复现，见下「真机侧」，待用户提供谱文件 / 指认）；多 system 双轨真实几何已由真机《世外桃源》69 小节部分覆盖（见下），构造多 system fixture 为可选；真机手动折叠小条（点 ⌄ 的 42px 态）未截，浏览器已有数据，P1 改造时补真机。

### P0 横屏量化复现 · 真机侧（2026-12-17，真机几何已完成；slur 待谱文件）

设备 Redmi Note 12 Turbo（marble/23049RAD8C，Android 13 SDK33，1080×2400@440dpi，CSS≈393×873；横屏 config `w838dp h358dp`，横屏 `mAppBounds=Rect(94,0-2400,1080)` 左侧 94px≈34dp 挖孔安全区，竖屏顶部 94px）。包 `com.guitarshell` 0.3.10/161 **release 无 DEBUGGABLE、无 webview_devtools socket，不可 CDP**，真机仅 adb 截图 + dumpsys 目测，精确盒高以浏览器 JSON 为准。

- **方向策略（新）**：播放页跟随系统旋转（`user_rotation=1` 横屏、归 0 竖屏），**书架锁竖屏**——横屏播放页 BACK 回书架自动转竖屏（real-06）；竖屏书架再开谱、系统仍横屏时播放页直接横屏（real-07）。
- **横屏 chrome / viewer（《世外桃源》69 小节双轨，838×358）**：三行 chrome 均不换行（状态栏+标题≈61dp、meta 胶囊≈29dp、transport≈36dp，合计目测≈126dp），viewer≈232–236dp（比浏览器 393 高模拟的 268 更挤、接近 800×360 的 235）；左侧 94px 挖孔避让生效、谱面从 x≈110 物理起未被遮；838dp 宽一行 5 小节（《难忘的一天》15–19）。
- **双轨同屏（《世外桃源.gp》69 小节，双轨，90BPM/C，特殊调弦 e/B/A/D/A/D）**：默认「同屏」（meta「双轨同屏」），恢复上次位置到 57 小节（1–56 小节 A 轨空/前奏，从头播放跟随到第 1 小节）；viewer≈232dp 下**首屏只显示一个轨的 system**——real-08 A 轨 57（有音符+滑音线）、上滑一次 real-09 B 轨 57（**空谱**，疑该轨此小节休止/伴奏内容在别处，待确认），两图各只含一轨、**A/B 无法同屏完整对照、须滚动切换**，与浏览器 m18 整对 480–508 vs viewer 235–268 一致，真实多 system 双轨谱同样复现；单 pair（A+B）高度接近/超过 viewer，P2 fit-height 必要性真机成立。
- **单轨 slur 现状（《难忘的一天 尾奏solo 新修指法 练习.gp》33 小节单轨）**：竖屏 real-03（一行 2 小节）19/20 同行、上方弧线可见；横屏 real-04/05（一行 5 小节，15–19 / 20–23）19 行末上方 slur 可见，20–23 的 h/p/装饰音弧与 slur 均可见——**0.3.10 真机横屏单轨未复现「19/20 slur 不显示」**。可能限定双轨同屏/播放跟随/更窄视口/特定缩放，或所见为技巧弧而非普通 slur 主弧（P3 绘制函数未定位），或旧问题已间接变化；**需用户指认缺失的具体连音线 + 复现操作，或提供该 .gp 源文件**（手机 IndexedDB；可先在电脑搜同名）做 CDP 精确对比。
- **播放/折叠控制（real-10/11/12）**：点播放→按钮变「暂停」、状态「预备拍 2/4」、右侧出现折叠 toggle ⌄；播放中 transport 切为播放控制行（暂停/回到播放位置/预备拍），**并非收成 42px 小条**；暂停后「继续/从头/回到播放位置/已暂停 42.7/245.3s」一行不换行、⌄ 可见；真正 42px 折叠小条需手动点 ⌄（本轮未点，避免改 App 折叠态；浏览器已有折叠数据/截图）。点播放从头开始（非上次位置），「回到播放位置」用于手动滚动后回播放头。
- **真机临时设置（已全部恢复并验证）**：`stay_on_while_plugged_in` 2→7→**2**；`user_rotation` 0→1→**0**（`accelerometer_rotation` 始终 0）；媒体音量（扬声器 STREAM_MUSIC 0–150、按设备独立记忆）操作前 `settings volume_music=5`（粗档），adb 音量键误降到 0 后用 `cmd media_session volume --stream 3 --set 50` 恢复到 **50**（≈粗档 5，dumpsys 验证 speaker=50）；铃声 STREAM_RING 始终 4 未变，耳机/蓝牙等设备音量（52/60/49）未触碰。**50 系按 settings 粗档 5 线性映射的最佳推断、非操作前 speaker 细粒度实测值，已请用户确认/微调**；设备已回竖屏书架（real-13）、焦点 MainActivity，已交还。
- **踩坑**：① release 包无 webview socket 不能 CDP（区别于 debug/dev）；② 该 MIUI 无 `/system/bin/media`、`adb shell media` 不存在，改用 `cmd media_session volume`（`--get/--set/--adj`，`--stream 3`=媒体）；③ `input keyevent VOLUME_*` 有延迟/丢键（UP×1 采样仍 0、UP×5 才到 40，步长约 8），精确恢复用 `--set`；④ 截图须 `screencap -p /sdcard/x.png`+`adb pull`+`rm`，勿用 `exec-out > file`（PowerShell 文本重定向损坏 PNG）；⑤ 未先静音即播放约 42s（后已暂停），后续真机播放先 `--set 0`。
- **截图**（`%TEMP%\guitarshell\player-landscape-t0\shots\`）：real-02 竖屏书架、real-03 竖屏播放 19–22、real-04 横屏 15–19、real-05 横屏 20–23、real-06 返回后竖屏书架（方向策略）、real-07 世外桃源横屏双轨首屏、real-08 A 轨 57、real-09 B 轨 57 空谱、real-10 播放预备拍、real-11 暂停+音量面板、real-12 暂停态+⌄、real-13 恢复后竖屏书架。

### P3 slur 连音线渲染 / 避让修复（2026-12-17，已完成；产品提交 `d28a8a0`、回归测试 `b647d3f`）

> 谱：用户提供《难忘的一天 尾奏solo 新修指法 练习.gp》（33 小节单轨；只读副本 `%TEMP%\guitarshell\slur-diagnose\sample.gp`，不入库）；lab 四方案对比在 `lab/slur-m19-compare/`（本地 ignored，长期保留）。

- **根因（均在密排）**：① **tie 弧被静默跳过**——`drawTies` 用统一 `metrics` 算源/目标半宽，密排时各 box 独立缩字号（`box.fontScale`）但弧度量未随缩，源音半宽偏大、命中旧条件 `x2 > x1 + 0.8`，19 小节两条 tie 弧整条不画（非排版遮挡、非数据缺失：GPIF Slur=0，弧线均为 Tie/Hopo）。② **列距畸形**——`buildColumnAnchors` 极端密排分支只对音符 tick 等距（`FLOOR=3.5` 畸形等距），rest 由 tick 插值落在相邻音符列之间，窄列距下贴邻音（11/13 小节 gap<2px）、开头 rest 与首音同列（16/25），16/17/18 第一拍挤成一团。③ **rest/slideIn 相撞**——rest 固定画在 G/D 中线，与 D/A 弦 slideIn 斜线和 `s` 叠；slideIn 的 `s` 原在斜线中点上方，事件列修复后恰与 rest 同列。
- **修复（`tab-layout.js` 1 处 + `tab-render-svg.js` 4 处，已重新 build player/editor.html）**：
  - `buildColumnAnchors`：极端分支（`!fitsAt(MIN_SCALE=0.68)`）把 rest tick 与音符 tick 合并去重排序成 `events`，在小节内边距间等距铺开（rest 独立列），首尾边界 anchor 保留；可塞下时返回 `null` 保持 tick 线性均分，删除 `FLOOR=3.5` 畸形松弛。
  - `drawTies`：源/目标半宽按各自 `box.fontScale` 经 `scaledMetrics` 计算；同 system 弧去掉 `x2>x1+0.8` 静默跳过，改 `MIN_ARC=2.6` 端点 clamp 保证弧可见（弧尾略越隐藏目标列心，即 GTP 跨隐藏目标音画法）。
  - `drawTiePath`：拱高随弧长自适应 `clamp(|x2-x1|*0.38, 2.2, 6)`，替代固定 5px。
  - `drawRests`：四分/八分折线及附点上移到 `upperMid=(stringY[2]+stringY[3])/2`（B/G 弦间），避开 D/A 弦 slideIn；whole/half 横块仍用 `mid`（G/D 间）。
  - `drawSlideIn`：**恢复独立 `s` 字母**（用户口径：GTP 无独立字母但我们画，用 `s` 不用 GTP 的 `sl`）；斜线 `x2=note.x-half-1.5、x1=x2-9.5、y1=y±7.5`，`s` 放斜线起点外侧 `(x1-sSize*0.42-1.4, y1)`，与斜线组成 `s↗首音`，避开 rest 与首音数字。
  - W4「tie 目标音不印数字」是 `e0c051c` 已在 `v0.3.10` 的既有机制（`drawNotes` 的 `suppressed` Set + `collectTieTargets`），本轮未改；弧恢复 + 列距均匀后隐藏与跨弧在密排下正确呈现（全谱直出 `tie-suppressed=28` 与 `tie-arc=28` 一一对应）。
- **验证**：
  - `npm test` **256/256**（新增 `gp-lite/engine/tests/tab-render-tie-dense.test.mjs` 2 条：合成 16 音密排 + tie；同一用例在修复前 `c5b9b81` 于 `fontScale=0.68` 时 `arcs=0`、新代码 `arcs=1/bad=0`，worktree 对比确认测试有效；另含开头 rest 场景）；`npm run check` 通过（硬编码色值 0、基线 0、SW 版本一致）。
  - 自写 CDP `collision-check.mjs`（getBBox 检测 rest vs 文字、slideIn `s` vs 数字）：w820/w383 两档 rest=12、s=6，**colliding=0**。
  - 真实产品页 CDP 三视口（`product-verify.mjs` / `product-verify-m13.mjs`，用 `measurePoint(bar,0.5)` 精确定位）：横 838×358、竖 393×873、小屏 360×800 下 11–20 小节无重叠/越界/横向滚动；19 两 tie 弧 + 8 数字（隐藏第 3 个 14、第 8 个 13）、16 rest + 两 `s↗`、11/13 rest 干净；竖屏按用户拍板 **B 方案**（不横滚、不拆小节、一行 1–2 个完整小节保留预读）。
  - dev 包 `GuitarShell-dev-20261217-1827-d28a8a0.apk`（versionName `0.3.10-dev.20261217-1827`、versionCode 161，干净提交无 `-dirty`）装真机 ca14b16，用户本人反馈「感觉都很好，没有看出问题」（2026-12-17）。
- **异常 / 踩坑**：① 验收脚本初版用 `textContent===bar` 取最小 top 匹配小节号，`13` 被 m3 品数字 13 误匹配、定位到 1–5 小节；改 `window.__m1.measurePoint(bar,0.5)`（内部按 `box.index===bar-1`）精确对齐。② 固定把 rest 上移 B/G 间并非通用解：m11 rest 上段距 B 弦 `6` 约 3px、m13 下段距 G 弦 `5` 约 6px（零碰撞但偏紧），动态垂直选带（按 rest 附近窗口各弦音符选最空弦间）留 P4。③ 等距 anchors 只排音符列会让 rest 插值贴邻音/与首音同列，必须把 rest 纳入 events。④ slideIn 的 `s` 不能放斜线中点上方（事件列修复后与 rest 同列相叠），放斜线起点外侧才安全。⑤ 竖屏 B 口径（不横滚/不拆行/一行多完整小节）已落实，360 窄屏边界通过。
- **截图**（`%TEMP%\guitarshell\slur-diagnose\shots\`，不入库）：`product/verify/verify-land838-m16.png`（横 15–19）、`verify2-land838-m13.png`（横 11–14）、`verify-port393-m15.png`（竖 15–20）、`verify-small360-m16.png`（360 边界）、`render/zoom-*.png`（16/19/11/13/m3/m24/m31 高倍）。

### P1 横屏 chrome 压缩 + 悬浮控制条 overlay（2026-12-17，浏览器侧完成；产品提交 `d41ebcc`，dev 包待真机验收）

> 口径见「已定口径」第 4/8 条：折叠小条改悬浮 overlay 脱流、不做播放中完全隐藏（方案②）与 N 秒自动收胶囊（方案③）；P1 交互直接改产品代码 + dev 真机看。探针 `%TEMP%\guitarshell\player-landscape-t0\p1-verify.mjs`（45 断言）、`p1-toggle-probe.mjs`（竖屏展开钮定位），截图在同目录 `shots\p1\`，均不入库。

- **实现（`player.template.html` + 重建 `player.html`，`d41ebcc`）**：横屏矮视口 `@media (orientation:landscape) and (max-height:520px)` 下 `#transport` 始终 `position:fixed` 底部居中悬浮（折叠=999px 胶囊、展开=16px 圆角面板，切换不跳动；z-40、`--surface-raised` 毛玻璃 blur10 + 1px `--line` + 阴影、`max-width:calc(100vw - 12px)`）；顶部 chrome 收紧（shell 上下 pad 4→2、`#topbar` min-h 44→38、`.meta` min-h 22→20 且负 margin 收紧、`.viewer` mt 4→2）；`#stage` 加 `padding-bottom:calc(54px + env(safe-area-inset-bottom))` 避让；折叠态以高特异性 `!important` 恢复显示 `#metronome`（其余 `.check` 仍按全局折叠规则隐藏）；新增常驻「停止」键（调既有 `stopPlayback('已停止')`，幂等）与 `.float-speed` 倍速钮 + 向上七档 popover（复用 `applySpeedFactor`；`syncSpeedPresets` 重构为同时同步「更多」内 `#speed-presets` 与悬浮 popover，并写 `#float-speed-label` 当前倍率）；toggle 改双向（展开态也显示、⌄ 旋转 180° 成 ⌃）；transport 空白点击豁免扩为 `closest('button,input,label,a,.float-speed-pop')`（顺带补 `#back`）；stage pointerup 在 tap 判定后新增「横屏折叠态轻点谱面→展开」（不影响 seek / 循环选段；竖屏 `isCompactLandscape()=false` 隔离）。全局 `#stop,.float-speed{display:none}` 兜底，竖屏 / 非横屏零变化。
- **关键断言（CDP 45/45；838×358 浅/深 + 393×873 + 360×800）**：横屏 `#transport` computed `position:fixed`、水平居中（cx=419）、贴底（bottom=352，距底 6）；**viewer 高 278px（改造前基线 233，脱流 + 收紧 +45）**；折叠胶囊 h=40；折叠态播放 / 停止 / 节拍器 / 倍速 / toggle 可见、跟随 / 预备拍隐藏；stage padding-bottom=54px；速度选 0.5× 后 label=`0.5×`、BPM 100→50、主预设与 popover 双 `is-on` 同步、恢复 1×；节拍器可勾选 / 取消；toggle 折叠↔展开双向、展开箭头 `matrix(-1,0,0,-1)`；真实 CDP tap 第 13 小节（`measurePoint` (434,92.5)）后 body 去 collapsed；滚到底第 33 小节完整落在悬浮条上方（避让生效）；深色主题胶囊 / 面板对比度正常、谱纸保持白底。竖屏 393：transport 仍 `static` 文档流、停止 / 倍速 `display:none`、折叠 h=42、节拍器按旧逻辑隐藏、**竖屏 tap 谱面不展开**；360 窄屏 `scrollWidth=360` 无横溢。
- **顺带修复的既有缺陷（非 P1 引入，P1 验收发现）**：竖屏窄屏折叠态展开钮被挤出视口。根因：`@media (max-width:620px)` 内 `.status{flex:1 0 100%}`（shrink:0、basis 100%）叠加折叠态 `flex-wrap:nowrap`，在非 `body.is-paused`（播放开始 `setBackVisible(false)` + 无条件 `setTransportCollapsed(true)` 后的常态）时状态盒占满整行且不收缩，把末尾 `#transport-toggle` 推出视口。探针实证修复前 A（折叠+非 paused+长文案）/C（短文案「就绪」）toggle `x=430/right=460`（视口宽 393，`toggleInView=false`、`elementFromPoint=null`）、transport `scrollWidth=451`；仅 `is-paused` 时 L1195 `flex:1 1 80px` 才正常（x=346）。修复：新增 `@media (max-width:620px) and (orientation:portrait){ body.transport-collapsed #transport .status{flex:1 1 0%;min-width:0} }`（仅折叠态 + 仅竖屏；不影响竖屏展开态「状态独占第二行」与横屏悬浮条）；修复后三场景 toggle 均 `right=376`、`scrollWidth=375`，并在 p1-verify 增「竖屏折叠展开钮在视口内」守护断言。
- **异常 / 踩坑**：① CDP 后台 target 无用户手势时 `AudioContext.resume()` 挂起，`startPlayback` 卡在 resume 后、自动折叠未触发（测试环境限制，非产品 bug，真机有手势）；浏览器侧改用 `body.classList.add('transport-collapsed')` 精确模拟折叠态做布局 / 交互，真实播放 / 暂停 / 停止 / 切谱链路未改核心逻辑、交真机验收。② 初版 CSS 误把 `id="metronome"` 当作在 `<label>` 上（实际 id 在内部 `<input>`、`.check` 在父 `<label>`），`#metronome.check` 选择器匹配不到、折叠态节拍器未恢复；改为给 label 加 `.metronome-check` class、选择器 `label.metronome-check`。③ 验收脚本 `alignBar` 模板字符串里 `info.mp.y` 漏写 `${}` 被当浏览器变量抛 ReferenceError，改 `${info.mp.y}`。
- **门禁**：`npm test` **256/256**、`npm run check` 通过（v0.3.10、47 个 JS、硬编码色值 0、基线重复 0、SW 缓存与版本一致）；`npm run build:gp-lite` 重建 `player.html` 718,544B（`editor.html` 重建后 git 无变化）。
- **截图**（`%TEMP%\guitarshell\player-landscape-t0\shots\p1\`，不入库）：`p1-land-open-initial/-collapsed/-speed-pop/-speed-05/-expanded/-tap-expand/-scroll-bottom/-dark-collapsed/-dark-expanded.png`、`p1-port-expanded/-collapsed.png`、`p1-small360-collapsed.png`；竖屏 toggle 定位 `probe-A-long/-C-short/-A-strip.png` 与 `p1-toggle-probe.json`；全量 `p1-verify.json`。
- **待真机验收重点（交付告知用户）**：① 横屏**未播放就绪态也悬浮**（当前为「始终悬浮」方案 a，备选「播放后才浮起」，真机感受后可改）；② 折叠态轻触谱面会同时定位（seek）+ 展开，确认是否符合预期（若只想展开不跳位置再调）；③ 真实播放 / 暂停 / 停止 / 切谱与自动折叠链路；④ 深 / 浅主题毛玻璃可读性、真机挖孔（左约 34dp）与底部手势条安全区；⑤ 838×358 下胶囊 / 面板宽度与暂停态多出「从头 / 回到位置」时是否拥挤。

### P1.1 P1 真机反馈 A 组 chrome 小修（2026-12-17，浏览器侧完成；产品提交 `5cd6239`，dev 包待真机验收）

> P1 首版 dev 包（`20261217-1953-d5fdb1b`）真机反馈 11 条，只读核查后拆 A/B 两组；A 组 7 项用户逐条拍板（第 4 条「宽度不挤」不改），B 组单开任务书 `docs/plan/track-mixer-plan.md`（本地 ignored，见「已定口径」第 9 条）。探针 `%TEMP%\guitarshell\p11-verify\p11-verify.mjs`（53 断言），截图同目录 `shots\`，不入库。

- **实现（`score-viewport.js` + `sheet-b5.test.mjs` + `player.template.html`，重建 `player.html`/`editor.html`，`5cd6239`）**：
  1. **折叠只留播放控件（项 8/9）**：`body.transport-collapsed` 下隐藏 `#transport .status` 与整行 `#meta`（拍速/拍号/调性/小节数/轨道数），点 ⌄ 展开后恢复；`setTransportCollapsed` 末尾 rAF 调 `renderWindow()` 重算窗口化（折叠改变 viewer/stage 高度）。
  2. **⌄ 纯图标（项 5）**：`#transport-toggle` 去边框/填充/底色，36×36 透明圆底 + `--muted` chevron，`::after{inset:-4px}` 把热区补到 44px，`:active` 浅底；横竖屏统一；竖屏折叠态 `margin-left:auto` 把 ⌄ 推到右端，不再与左侧按钮挤。
  3. **按钮化（项 3）**：`#stop` 改 `--danger` 实心红钮 + `--on-danger` 字、700 字重（浅 `#A63E36`/深 `#B54A42`）；`#restart`/`#back` 改 `--surface-sunken` 次级实心钮 + 1px `--line` 边（浅 `#ECE7DA`/深 `#24201B`），与橙主播放钮层级分明。
  4. **播放中半透明（项 1）**：仅横屏矮视口 `body.is-playing.transport-collapsed #transport` 用 `rgba(var(--bg1-rgb),.78)`（`@supports color-mix` 时用 `color-mix(in srgb,var(--surface-raised) 78%,transparent)` 精确色），沿用胶囊基础阴影不另造（U2 阴影硬约束）；展开面板与竖屏折叠条仍实色。`is-playing` 由 `setStatus` 单点 `toggle(Boolean(playState))` 同步（播放/暂停/结束/失败都过 setStatus），`stopPlayback` 显式 remove 兜底。
  5. **首次点谱面只展开不 seek（项 2）**：横屏折叠态 stage `pointerup` 命中 tap 后先 `setTransportCollapsed(false)` 并 `return`，不执行后续 seek/循环选段；展开后下一次点谱面才正常定位；竖屏折叠保持「点谱面即定位」不变。
  6. **跟随当前行居中（项 11）**：`followScrollTopForSpan` 删除「已在 18%–82% 舒适带就 return null」短路，每次进入新行都按 `centered=state.top-max(0,(view-spanHeight)/2)` 滚到视口正中（首尾 clamp、段高于视口退化为顶对齐）；新增单测「已在舒适带内但偏离中心仍滚到正中」（scrollTop100→目标 60，到达后再调返回 null）。
  7. 项 4「宽度不挤」按用户意见不改；项 6/7/10 等音轨相关归 B 组任务书。
- **关键断言（CDP 53/53；838×358 浅/深 + 393×873 + 360×900 深）**：折叠态 `#meta`/`.status` `display:none`、展开恢复；toggle 无边框无填充（`border-width:0`、`background-color:transparent`、36×36、chevron path 存在、`::after` 热区）；停止钮底色浅 `rgb(166,62,54)`/深 `rgb(181,74,66)`、从头/回到位置浅 `rgb(236,231,218)`/深 `rgb(36,32,27)`；播放折叠胶囊 computed 底色浅 `color(srgb .992 .984 .965/.78)`=rgba(253,251,246,.78)、深 rgba(46,41,34,.78)，竖屏折叠仍实色 `rgb(253,251,246)`；横屏折叠首次 tap 后 `paused` 不变、播放钮仍「播放」、status 不变（只展开），第二次 tap 才 seek（`paused=true`、钮「继续」、status「已定位 第 13 小节 · 第 3 拍」、播放头落位）；360 宽 `scrollWidth=360` 无横溢；折叠后谱面仍渲染 344 个图形元素。
- **门禁**：`npm test` **256/256**（新增 1 条居中用例，`# pass 256 # fail 0`）；`npm run check` 退出 0（硬编码色值 0、基线重复 0、SW 缓存一致）；`npm run build:gp-lite` 重建 `player.html` 721,937B / `editor.html` 444,643B（editor 因内联共享 `score-viewport.js` 同步 7 行）。
- **异常 / 踩坑**：① 首跑 CDP 50/53，3 个 FAIL 均为**验收脚本 `parseColor` 不认识 Chromium 新版 `color(srgb r g b / a)` 序列化**（实际颜色/alpha 正确），修解析器（分量×255 取整、解析 `/a`）后重跑 53/53，非产品问题。② 半透明四档（.60/.72/.85/.92）在「胶囊压谱面留白」取景下差异细微，补 `frameBarAtY(17,292)` 把 15–19 小节谱表滚到胶囊后方（最坏取景）后差异清晰；**当前默认 .78（对齐阅读界面 zen-panel `rgba(var(--bg1-rgb),.78)`+blur10），最终 alpha 以用户真机观感为准**，若改值只调横屏块两处 `.78`（rgba 兜底 + color-mix）后重建。③ 后台 CDP target 无手势 `AudioContext` 挂起，真实播放/跟随/自动折叠链路仍交真机（与 P1 同限制），播放态用手动 `body.is-playing` class 模拟。
- **截图**（`%TEMP%\guitarshell\p11-verify\shots\`，不入库）：`p11-land-1-open/-2-collapsed/-3-playing-078/-4-tap-expand-no-seek/-6-paused-buttons.png`、`p11-land-alpha-06/072/085/092.png`（压 15–19 小节谱面四档）、`p11-land-dark-1-playing/-2-collapsed/-3-open.png`、`p11-port-1-open/-2-collapsed-playing/-3-collapsed/-4-tap-seek/-5-buttons.png`、`p11-small360-dark-collapsed/-open.png`；全量 `p11-verify.json`。
- **待真机验收重点**：① 真实播放自动折叠 + 播放中 .78 半透明在真机 WebView 的观感与 alpha（可对比四档图，必要时调）；② 横屏折叠首次点谱面只展开不 seek 的手感；③ 项 11 播放跟随当前行居中（首尾不强行居中、段高于视口顶对齐）；④ 竖屏播放中/暂停后折叠条按钮状态（CDP 因无法真播放，截图「继续/从头」是横屏 seek 后 paused 状态经 resize 残留，非 bug）；⑤ 停止红钮/从头/回到位置在真机的点击与配色；⑥ 折叠后谱面渲染与底部避让。

### P1.2 P1.1 真机反馈二轮小修（2026-12-17，浏览器侧完成；产品提交 `8bffb5e`，dev 包待二次真机验收）

> P1.1 dev 包（`20261217-2158-6a70510`）真机反馈 6 条，其中 3 条需改：① 横屏播放折叠胶囊 .78 仍不够透；② 横屏播放跟随当前行仍偏下、要求对齐**整个屏幕/界面正中**（竖屏居中用户明确认可、不动）；③ 浅色模式播放钮（砖红 `--primary`）改绿色，深色「从头/回到播放位置」太暗看不清要提亮。探针 `%TEMP%\guitarshell\p12-verify\p12-verify.mjs`（35 断言），截图同目录 `shots\`，不入库。

- **根因（横屏第二层偏移）**：第一版只把「system 预留盒中心」对齐屏幕中心，CDP 几何显示盒中心已精确落屏中（scrollTop=756、盒中心屏幕 y=178.5≈179），但逐张截图 + `analyze.ps1` 像素扫描发现**实际六线谱视觉带中心在屏幕 y≈222.5，仍偏下 43.5px**。读 `tab-layout.js` 确认：`system.height` 按所有可选层（padTop8+navRow14+tuningRow14+diagramRow+chordHeight24+chordToStaffGap14+stringGap×5=80+rhythm30+lyric+padBottom8，外加 techExtra）预留固定行高；《难忘的一天》15–19 行无和弦图/歌词/调弦，上方预留层为空，`staffTop` 相对盒顶下移约 90px，**盒中心比实际谱表视觉中心偏上约 44px**——盒居中 ≠ 谱表居中。
- **实现（`score-viewport.js` + `player.template.html` + `sheet-b5.test.mjs`，重建 `player.html`/`editor.html`，`8bffb5e`）**：
  1. **视觉锚点**：`visualAnchorOf(rows)` 对有 `staffTop` 的 system 算 `top=staffTop-6`（小节号绘于 staffTop-6）、`bottom=staffBottom+30`（符杠节奏层，对齐 `TAB_LAYER.rhythmLaneHeight=30`）、`center=(top+bottom)/2`；无 staffTop（旧 layout/测试 mock）返回 null。`spanForSystem` 返回值新增 `visual` 字段（top/bottom/height/center），top/bottom/height/systems 聚合逻辑不变（双轨取 pairIndex 相同行 min y / max y+height）。
  2. **anchor 参数**：`followScrollTopForSpan` 新增第 6 参 `anchor`，`'visual'` 且 span.visual 存在时用视觉锚点算 `aTop-max(0,center-anchorHeight/2)`，缺省 `'box'` 用原预留盒（竖屏 P1.1 行为零变化）；第 5 参 `centerY`（本轮第一版已加）保留。
  3. **横屏调用**：`followSpanTarget` 仅 `isCompactLandscape()` 时传 `centerY=innerHeight/2-stage.getBoundingClientRect().top`（屏幕中心换算到 stage 坐标系）+ `anchor='visual'`；竖屏不传（盒中心 + 容器中心）。`scrollToPlayheadSystem`（恢复上次位置）改为复用 `followSpanTarget`，消除「恢复时盒中心偏下、播放跟随时又跳视觉中心」的口径分叉。
  4. **透明度**：横屏播放中折叠胶囊两处 alpha `.78→.60`（`rgba(var(--bg1-rgb),.60)` 兜底 + `@supports color-mix` 下 `color-mix(...surface-raised 60%...)`），保留 `backdrop-filter:blur(10px)`；选择器仍限 `body.is-playing.transport-collapsed #transport`，未播放/展开面板/竖屏不变。
  5. **按钮配色**：浅色 `html[data-theme="light"] .play-btn` 改 `--success`（`#506E1B`）底 + `--on-success`（`#F3E8D6`）字（`:active` brightness .94），与红停止钮区分；深色 `html[data-theme="deep"] #restart,#back` 改 `--surface-hover`（`#342E26`）底 + `--line-strong`（`#4E4536`）边 + `--heading`（`#F6EFE1`）字（`:active` 用 `--surface-active`）；浅色次级钮维持 P1.1 sunken 灰底（`#ECE7DA`）不被深色覆盖误伤。
- **关键断言（CDP 35/35；838×358 浅/深 + 393×873 + 360×900 深）**：bar17 视觉锚点 top870/bottom986/center928（盒中心 884.5）；`targetViaProduct=799=targetVisualScreen`（盒中心对齐屏幕为 755.5、容器中心为 731.5）；端到端滚到 799 后**视觉谱表中心屏幕 y=179=屏幕正中 179（diff=0）**，对照盒中心方案视觉中心 222（偏下 43）、P1.1 容器方案 246（偏下 67）；alpha 浅/深 computed 均 `color(srgb … / 0.6)` 且 RGB 精确等于 surface-raised（浅 `#FDFBF6`、深 `#2E2922`）；浅色播放钮 `rgb(80,110,27)`+字 `rgb(243,232,214)`、停止 `rgb(166,62,54)`；深色播放钮仍暖金 `rgb(210,156,86)`、从头/回到位置 `rgb(52,46,38)` 底+`rgb(78,69,54)` 边+`rgb(246,239,225)` 字；浅色从头仍 `rgb(236,231,218)`；竖屏 `via=1928=container`、盒中心屏幕 487.5=容器中心 487.5（diff=0）；360 窄屏 `scrollWidth=360` 无横溢。
- **门禁**：`npm test` **256/256**（新增 centerY、visual anchor 两条用例，`# pass 256 # fail 0`）；`npm run check` 退出 0（硬编码色值 0、基线 0、SW 一致）；`npm run build:gp-lite` 重建 `player.html` 727,988B / `editor.html` 446,574B（editor 仅内联共享 score-viewport，diff 0 处 player 专属标识）。
- **异常 / 踩坑**：① 首轮 CDP 32/33，唯一 FAIL 是脚本自身字段笔误（竖屏断言读 `gv1.stage.clientH`，探针实际返回 `clientHeight`，致 containerMid=null）；事后用 JSON 复算竖屏 487.5=487.5 diff=0，产品逻辑正确，修脚本后 35/35。② player 内部主题值是 **`deep`**（`player.template.html` 解析 `deep`/`light`，`css/layout.css` 深色块挂 `html[data-theme="deep"]`），P1.1 脚本用 `setTheme('dark')` 是歪打正着（`:root` 默认即深色，变量生效但 `[data-theme="deep"]` 选择器不匹配）；P1.2 脚本统一用 `deep` 才能命中深色覆盖规则。③ 「盒中心对齐屏幕中心」几何断言全绿但截图仍偏下，说明**纯盒几何不足以代表视觉居中**，需像素分析/截图复核——故新增 visual 锚点而非停留在盒中心。④ 后台 CDP 无手势 `AudioContext` 挂起，真实播放/自动折叠链路仍交真机（同 P1/P1.1 限制），播放态用手动 `body.is-playing` class 模拟。
- **截图**（`%TEMP%\guitarshell\p12-verify\shots\`，不入库）：`p12-land-center-screen.png`（最终视觉居中，15–19 小节、sl./s 字母、符杠完整，胶囊不压谱）、`p12-land-center-box.png`（盒中心对照，偏下 43）、`p12-land-center-container.png`（P1.1 容器对照，偏下 67）、`p12-land-alpha060-light/-deep.png`（.60 压谱面）、`p12-light-play-green.png`、`p12-deep-play-gold.png`、`p12-deep-restart-bright.png`、`p12-light-restart-sunken.png`、`p12-port-center.png`、`p12-small360-deep.png`；全量 `p12-verify.json`、像素分析 `analyze.ps1`。
- **真机验收结论（2026-12-17，用户本人）**：dev 包 `20261217-2308-fe8543a` 装机后用户反馈「1–3 都满意，感觉很好，这版可以收口，打包 v0.3.11」——① 横屏视觉居中、② .60 透明度、③ 浅绿 / 深亮按钮配色均通过；④ 折叠胶囊形态用户未要求再改，保持现状（外层胶囊容器仍有底色 / 边 / 阴影，仅 ⌄ 按钮本身无框无填充；若日后要「只剩裸 ⌄」再做独立小修）；⑤ 竖屏居中与 360 窄屏无回归。随后用户决策：P2 并入 B 组任务书、P4 独立暂缓；0.3.11 正式包当轮豁免复核、装机后直接发布。

## 已定口径（2026-12-17 用户逐条拍板）

1. **版本节奏**：不预占 `0.4.0`，按 `0.3.11` 起步、小批迭代；进入 `0.4.x` 需用户单独决定。构建前按 VERSIONING 锁定版本号，未获用户本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
2. **P0 范围**：浏览器 CDP 量化 + 真机复测**一起做**；真机步骤助手先明确告知「开始接管」并获同意，结束明确交还设备，需要接管时单独请求。
3. **lab 分工**：P2（fit-height / 紧凑度量）先在 `lab/` 做横屏对比原型（真实 pair 几何 + 真实谱，对比纯压缩 / fit-height / 紧凑度量 / 组合），用户在浏览器拍板后再改产品代码、出 dev 包；P1（悬浮条）交互较直接，可直接改产品代码 + dev 包真机看。
4. **悬浮条形态（方案①）**：现有「播放自动折叠成 42px 小条」演进为**折叠小条改悬浮 overlay——脱离文档流、不占 viewer 高度**；不做播放中完全隐藏（方案②）与 N 秒自动收成胶囊（方案③），真机若需再调。
5. **slur 独立成批**：P3 与 P2 缩放**不打包**，根因 / 验收口径独立；P3 根因分析可与 P1/P2 并行，修复独立提交、独立 dev 包。
6. **批次顺序与节奏**：P0 → P1 → P2 → P3（P3 根因分析可提前并行）；每批独立 dev 包 + 用户本人真机验收 + 立即推 dev，不攒批量；双轨横屏左右分栏（A 左 B 右）为远期可选，本专项不做。
7. **谱来源**：双轨几何基线用仓库内多轨 fixture（`gp-lite/engine/tests/fixtures/gp/real/guitarpro8__layout-configuration-multi-track-all.gp`、`gp-lite/engine/tests/fixtures/gp/synthetic/m18-dual.gp`）；《难忘的一天》19/20 小节 slur 复现需用户提供谱文件，或在真机 / 已加载该谱的浏览器中复测（仓库不含该用户谱）。
8. **2026-12-17 晚节奏决策**：本轮**不发 0.3.11**，dev 继续累积；先推进并做完 **P1**（按口径直接改产品代码 + dev 包真机看，真机再调）；**P2 双轨 fit-height 暂缓**——用户有更优主意，P1 完成后另开任务书讨论优化；**P4 宽度根治继续待排期**，待 P2 讨论后综合意见再评估是否调整。
9. **P1.1 真机反馈 A/B 分组（2026-12-17）**：P1 首版真机 11 条反馈拆 A/B——A 组 7 项（折叠只留播放控件、⌄ 纯图标、停止/从头按钮化、播放中半透明、首次点谱面只展开、跟随当前行居中；第 4 条「宽度不挤」不改）按建议直接改产品代码；B 组「音轨音频控制（M/S/音量/音色）+ 双轨显示勾选重构」单开任务书 `docs/plan/track-mixer-plan.md`（本地 ignored，D1–D10 决策、visibleTracks 模型、显示/发声解耦、lab B0–B4 先行），双轨同屏只用于看谱/示范播放（接受横屏整对超高时滚动/居中退化，fit-height 暂缓），跟练靠「显示勾选 + M/S/音量/音色」实现看 A 听 B/AB；B 组等 P1.1 真机通过 + 用户审任务书后进 B1 lab 原型。
10. **2026-12-17 深夜收口与发布决策（覆盖第 8 条节奏）**：P1/P1.1/P1.2 经用户本人真机验收通过（dev 包 `20261217-2308-fe8543a`，1–3 项满意），阶段四 chrome / slur 主线收口；**0.3.11 正式包当轮豁免真机复核**（仅版本号 / BUILD_STAMP / SW 差异，参照 0.3.9 豁免先例），构建装机后用户当轮明确「发布」；**P2 双轨 fit-height 并入 B 组**音轨控制 + 双轨显示重构任务书（`docs/plan/track-mixer-plan.md`，新增 B5，随 B 组一起做，不再单开）；**P4 宽度根治独立专项、暂缓**（当前显示已明显改善，视后续需要再启动，不阻塞 0.3.11）；发布执行脚本 `scripts/release-publish.mjs` 参数化沉淀（P1）并在 0.3.11 实战。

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
- 改 `player.template.html` 后必须 `npm run build:gp-lite` 重建 `gp-lite/player.html`（P1 后 718,544 字节，随模板提交，**不手改产物**）；提交前 `npm run check` + `npm test`（当前基线 256/256，以实际运行为准）。
- **P0 探针**：放 `%TEMP%\guitarshell\player-landscape-t0\`（不进项目、不入库）；复用 `scripts/regress-ui-cdp.mjs` 头注释 L10–16 的 CDP 连接模式（仓库根起 `python -m http.server 8123`；**实测须用全新独立 profile 与端口**：Edge `--headless=new --remote-debugging-port=9433 --user-data-dir=%TEMP%\guitarshell\p0-edge-v3 --disable-extensions --disable-sync --disable-background-networking --disable-component-update --disable-default-apps --disable-domain-reliability`；旧 9422 / `player-landscape-edge` 会从日常 profile 迁移扩展并恢复用户标签页导致卡死，勿用）；用 `Emulation.setDeviceMetricsOverride` 模拟横屏（如 852×393，命中 `max-height:520px`），`DOM.setFileInputFiles` 给 `#file` 喂 fixture 并触发 change，`Runtime.evaluate` 量盒模型 / 滚动 / slur 节点，`Page.captureScreenshot` 存临时目录。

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
- P1/P2/P3/P4 各自独立打 dev 包交用户真机验收；P2 先 lab 原型拍板；全部完成后按 VERSIONING 锁定版本，发布当轮归档本档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.10-dev-player-landscape.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`，并同步 TASK.md §4 与 CHANGELOG。
- 只在用户明确要求时出 dev 包；未经用户本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
