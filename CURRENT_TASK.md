# CURRENT\_TASK-0.2.2-dev-gp-import-mapping-M9

> 状态：M9 代码完成，待真机验收（2026-12-03）
> 基线：`0.2.2` / `versionCode 143` dev
> 目标版本：未定，不预占版本号
> 更新：2026-12-03
> 关联方案：[docs/GP_IMPORT.md](docs/GP_IMPORT.md)
> 前档：
>
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M8.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M8.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M7.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M7.md)

## 本档目标

用 `gp-lite/17 bars test/` 作为真实综合样本，把 GP 导入从“逐项能映射”推进到“整曲可验收”：修正 `Accent` 位掩码导致的假重音，补齐第 9、10 小节曲中变拍号的谱面标识与节拍器拍长，修正真实 GP5 文件的拒绝路径，然后完成 M8/M9 批次真机验收。

本档不 bump 版本、不发 Release。真机验收通过后，才讨论是否把 M2–M9 收口为正式版。

## 样本口径

`gp-lite/17 bars test/` 仍为本地样本目录，不提交、不删除、不整理。

- `17 bars test.gp` / `.gpx`：17 小节、170 音符、capo 2、90 BPM、标准调弦；第 9 小节 3/4，第 10 小节 6/8，其余 4/4。
- 第 4 小节：第 1、5 个八分为闷音（6 弦 `Muted`）；第 3、7 个八分为断音 / 切音（6 弦 `<Accent>1</Accent>`）；本小节无重音。
- 滑音本轮只验收现有 1 个滑出；滑入音频细改留到后续音频优化，不作为 M9 真机门禁。
- `17 bars test.gp5`：有效 GP3–GP5 旧格式，作为专用拒绝路径样本。

## 当前结论

* M8 已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M8.md`；M8 dev 包真机验收并入本档批次，不再单独开档。

* `Accent` 是位掩码，不是布尔值：`0x01` = Staccato，`0x04` = Heavy，`0x08` = Normal，`0x10` = Tenuto。当前 `noteAccent()` 用 `intText > 0`，把 `Accent=1` 的 12 个断音误计为重音，且没有把它们映射成 `modifier.cut`。

* 第 9、10 小节已有正确的小节容量 1440，但 `metadata.time_signature` 仍是 4/4；谱面没有变拍号标识；`buildClickEvents()` 使用全局拍号分母，6/8 小节只产生 3 个四分拍 click。

* 真实 `.gp5` 首字节为长度前缀 `0x18`，当前 magic 从第 0 字节匹配 `FICHIER GUITAR`，因此误报 `gp_container`，没有进入 `gp_old_format`。

* M8 统一 dev 包仍为 `dist/dev/GuitarShell-dev-20261203-2147-b4251c8-dirty.apk`，尚未真机验收。

## 阶段任务表

| ID | 任务 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- |
| M9-A | Accent 位掩码与切音 | 按位区分 staccato / heavy / normal / tenuto；`Accent=1` 写 `modifier.cut`，不再计重音；`Accent=8` 继续计重音 | 合成样本 `accent=1`、`cut=12`；`三套二节奏练习.gp` 仍为 `accent=12`；17 bars 第 4 小节 `accent=0` | 完成 |
| M9-B | 小节级拍号与节拍器 | 每小节写 `time_signature`；第 9、10 小节谱面显示 3/4、6/8；click 按所在小节拍号计算拍长与拍数；报告不再把变拍号列为忽略 | 17 bars 第 9 小节 3 个四分拍、第 10 小节 6 个八分拍；`3/4` / `6/8` 标记可见；`.gp` / `.gpx` 一致 | 完成 |
| M9-C | GP3–GP5 拒绝路径 | 跳过 GP5 文件头长度前缀，真实旧格式返回 `gp_old_format` | `17 bars test.gp5` 提示“GP3–GP5 暂不支持”，不再报 `gp_container` | 完成 |
| M9-D | 批次验收与版本决定 | 全量测试、check、bundle、360×900/deep、Android 13 真机；M8/M9 同包验收 | 17 bars 整曲导入、播放、节拍器、断音 / 闷音、一个滑出、`.gp5` 拒绝均通过；再决定是否发正式版 | 进行中 |

## M9-A 验收口径

* `noteAccent(note)` 只看 `Accent & (0x04 | 0x08)`；`0x01` 不得进入重音计数。
* `noteStaccato(note)` 看 `Accent & 0x01`，并兼容已有的 `<Staccato>` 节点。
* 断音音符写 `modifier.cut`，谱面画品数上方小点；发声时值可按现有 `cut` 口径缩短，不新增听感变化。
* `0x10` tenuto 本轮只识别、不新增播放变化；报告不把它算作重音。

## M9-B 验收口径

* 每个 `measure.time_signature` 写 `{ numerator, denominator }`；`capacity` 必须与拍号一致。
* 谱面只在拍号变化的小节起点标注变化后的拍号（第 9 小节 `3/4`、第 10 小节 `6/8`、第 11 小节回到 `4/4`）；连续未变化的 4/4 不重复标注。
* `buildClickEvents()` 按小节拍号取 `beatTicks = PPQ * 4 / denominator`，按 `numerator` 生成 click；第一拍重音。
* 播放、节拍器与谱面标识三处必须一致；顶栏 chip 至少保留初始拍号，变拍标识以谱面为准。
* `report.ignored` 不再包含 `time_change`；`report.structure.timeSignatureChanges` 记录变化小节。

## M9-C 验收口径

* `decodeGpContainer()` 在 ZIP / BCFZ 判断之后，允许 `FICHIER GUITAR` 前存在 1 字节长度前缀；命中即抛 `gp_old_format`。
* 不使用扩展名判断，避免把伪造扩展名的文件误判。

## 当前结果

* M9-A：`gpif-accent.test.mjs` 4/4。17 bars 解析为 `accent = 1`、`cut = 12`、`muted = 12`；第 4 小节 `accent = 0`，第 3、7 个八分的 6 根弦各写 `cut`，第 1、5 个八分为 `x` 死音。真实 `三套二节奏练习.gp` 仍为 `accent = 12`、`strum = 32`。

* M9-B：`gpif-meter.test.mjs` 2/2。17 bars 第 1–8 小节 4/4、第 9 小节 3/4、第 10 小节 6/8、第 11–17 小节 4/4；第 9 小节 click 为 `15360 / 15840 / 16320`，第 10 小节为 `16800 / 17040 / 17280 / 17520 / 17760 / 18000`，第 11 小节恢复 4 个四分拍。`report.ignored = []`，`structure.timeSignatureChanges` 记录第 9、10、11 小节。

* 谱面标签为第 9 小节 `3/4`、第 10 小节 `6/8`、第 11 小节 `4/4`；第 11 小节是回到初始拍号，保留标识用于明确恢复 4/4。顶栏 chip 为“变拍 3/4、6/8”。

* M9-C：`gpif-import.test.mjs` 12/12；合成旧格式与真实 `17 bars test.gp5` 均返回 `gp_old_format`，不再误报 `gp_container`。

* 全量 `node --test` 83/83 通过；`npm run check` 通过（v0.2.2，46 个 JS 文件）；`npm run build:gp-lite` 已重生成 `player.html` / `editor.html`。

* 浏览器截图：`m9-accent-720.png`（第 4 小节 `x` 与切音点）、`m9-meter-720.png`（第 9–11 小节拍号标签）、`m9-meter-player-360x900.png`、`m9-meter-player-m9-360x900.png` 无 NaN。360 宽顶栏标题完整；5 条 Info 占 268px，谱面视口约 468px，未做折叠。

## 首版范围外

多轨切换、7/8 弦、GP3–GP5 解析、编辑回写、自定义和弦图、D.S. / D.C. / Coda / Fine 仍不做。M9 只修拒绝路径，不实现旧格式解析。

## 当前状态

* M9-A / B / C 代码、单测、bundle 与浏览器截图已完成，树内门禁为 83/83 与 check 通过。

* 待办：构建 M9 dev APK，真机验收 M8/M9 批次；通过后回写本档、CHANGELOG 与 GP_IMPORT 的验收结论，再决定是否转正式版。

## 下一步

1. 构建 dev APK，覆盖安装到真机 `ca14b16`。

2. 真机导入 `17 bars test.gp`，核对第 4 小节闷音 / 断音、第 9/10 小节拍号与节拍器、现有 1 个滑出。

3. 真机导入 `17 bars test.gp5`，确认专用拒绝提示。

4. 记录验收结果并提交推送 `dev`。
