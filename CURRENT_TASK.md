# CURRENT\_TASK-0.2.2-dev-gp-import-mapping-M9

> 状态：M9 真机验收通过，待版本决定（2026-12-03）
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

## 初始判断与修正

* M8 已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M8.md`；M8 dev 包真机验收并入本档批次，不再单独开档。

* 修正前 `Accent` 被当成布尔值：`noteAccent()` 用 `intText > 0`，把 `Accent=1` 的 12 个断音误计为重音，且没有把它们映射成 `modifier.cut`。M9-A 已改为位掩码。

* 修正前第 9、10 小节容量已是 1440，但 `metadata.time_signature` 仍是 4/4；谱面没有变拍号标识；`buildClickEvents()` 使用全局拍号分母，6/8 小节只产生 3 个四分拍 click。M9-B 已改为逐小节拍号。

* 修正前真实 `.gp5` 首字节为长度前缀 `0x18`，magic 从第 0 字节匹配 `FICHIER GUITAR`，误报 `gp_container`；M9-C 已改为前 64 字节查找。

* 以上三项已在 M9-A/B/C 修正并真机验收；M8/M9 合并 dev 包为 `dist/dev/GuitarShell-dev-20261203-2250-3617aca-dirty.apk`。

## 阶段任务表

| ID | 任务 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- |
| M9-A | Accent 位掩码与切音 | 按位区分 staccato / heavy / normal / tenuto；`Accent=1` 写 `modifier.cut`，不再计重音；`Accent=8` 继续计重音 | 合成样本 `accent=1`、`cut=12`；`三套二节奏练习.gp` 仍为 `accent=12`；17 bars 第 4 小节 `accent=0` | 完成 |
| M9-B | 小节级拍号与节拍器 | 每小节写 `time_signature`；第 9、10 小节谱面显示 3/4、6/8；click 按所在小节拍号计算拍长与拍数；报告不再把变拍号列为忽略 | 17 bars 第 9 小节 3 个四分拍、第 10 小节 6 个八分拍；`3/4` / `6/8` 标记可见；`.gp` / `.gpx` 一致 | 完成 |
| M9-C | GP3–GP5 拒绝路径 | 跳过 GP5 文件头长度前缀，真实旧格式返回 `gp_old_format`；`.gp3/.gp4/.gp5` 扩展名与文件选择器 allowlist 进入 GP 分支，不再被当成未知格式静默失败 | `17 bars test.gp5` 提示“检测到 GP3–GP5 旧格式”，不再报 `gp_container`，也不再落入“没有找到支持的格式” | 完成 |
| M9-D | 批次验收与版本决定 | 全量测试、check、bundle、360×900/deep、Android 13 真机；M8/M9 同包验收 | 17 bars 整曲导入、播放、节拍器、断音 / 闷音、一个滑出、`.gp5` 拒绝均通过；再决定是否发正式版 | 完成 |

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
* 容器判断仍只看文件头，不看扩展名；扩展名只负责把 `.gp3/.gp4/.gp5` 路由到 GP 解析分支，避免被 `detectScoreFormat()` 判为未知格式后静默失败。
* 文件选择器的 `accept` 必须包含 `.gp3/.gp4/.gp5`；否则真实 `.gp5` 在 Android 选择器里无法进入导入链路。

## 当前结果

* M9-A：`gpif-accent.test.mjs` 4/4。17 bars 解析为 `accent = 1`、`cut = 12`、`muted = 12`；第 4 小节 `accent = 0`，第 3、7 个八分的 6 根弦各写 `cut`，第 1、5 个八分为 `x` 死音。真实 `三套二节奏练习.gp` 仍为 `accent = 12`、`strum = 32`。

* M9-B：`gpif-meter.test.mjs` 2/2。17 bars 第 1–8 小节 4/4、第 9 小节 3/4、第 10 小节 6/8、第 11–17 小节 4/4；第 9 小节 click 为 `15360 / 15840 / 16320`，第 10 小节为 `16800 / 17040 / 17280 / 17520 / 17760 / 18000`，第 11 小节恢复 4 个四分拍。`report.ignored = []`，`structure.timeSignatureChanges` 记录第 9、10、11 小节。

* 谱面标签为第 9 小节 `3/4`、第 10 小节 `6/8`、第 11 小节 `4/4`；第 11 小节是回到初始拍号，保留标识用于明确恢复 4/4。顶栏 chip 为“变拍 3/4、6/8”。

* M9-C：`gpif-import.test.mjs` 12/12；合成旧格式与真实 `17 bars test.gp5` 均返回 `gp_old_format`，不再误报 `gp_container`。真机首次复测发现 `.gp5` 被 `detectScoreFormat()` 判为未知格式，只弹出“没有找到支持的格式”，专用拒绝路径不可达；已把 `gp3/gp4/gp5` 加入 `GP_EXTENSIONS` 与文件输入 `accept`，新增 `score-format.test.mjs` 2 条并复测通过。

* 真机验收（dev 2250，Android 13 `ca14b16`）：17 bars 成功导入，书架首卡为 `17 bars test.gp`，播放器显示 `90 BPM`、`4/4`、`变拍 3/4、6/8`、`17 小节`；第 4 小节第 1、5 个八分为 `x`，第 3、7 个八分为品数上方切音点，无重音；第 9 小节 `9 3/4`、第 10 小节 `10 6/8`、第 11 小节 `11 4/4`；第 10 小节按 3 组两音连梁显示 6/8。打开节拍器并从第 9 小节播放，播放到 26.8/52.0 s 时位于第 10/11 小节，拍号与分组一致。

* 真机 `.gp5`：选择 `17-bars-test.gp5` 后弹出“部分 GP 谱无法导入 / 17-bars-test.gp5：检测到 GP3–GP5 旧格式，当前版本只支持 GP6（.gpx）与 GP7/8（.gp）”，确认专用拒绝路径可达。截图 `gs-m9-gp5-alert.png`。

* 全量 `node --test` **85/85 通过**；`npm run check` 通过（v0.2.2，46 个 JS 文件）；`npm run build:gp-lite` 已重生成 `player.html` / `editor.html`。

* 浏览器截图：`m9-accent-720.png`（第 4 小节 `x` 与切音点）、`m9-meter-720.png`（第 9–11 小节拍号标签）、`m9-meter-player-360x900.png`、`m9-meter-player-m9-360x900.png` 无 NaN。360 宽顶栏标题完整；5 条 Info 占 268px，谱面视口约 468px，未做折叠。

## 首版范围外

多轨切换、7/8 弦、GP3–GP5 解析、编辑回写、自定义和弦图、D.S. / D.C. / Coda / Fine 仍不做。M9 只修拒绝路径，不实现旧格式解析。

## 当前状态

* M9-A / B / C / D 全部完成；代码、单测、bundle、真机验收均通过。M9 dev 包为 `dist/dev/GuitarShell-dev-20261203-2250-3617aca-dirty.apk`，`5,087,776` 字节，SHA-256 `81DC3A0BB7197F8DB6B3FCF0E1E617CEF3402FC86A39C2BCF0D99DD2B10A16EF`，`versionName 0.2.2-dev.20261203-2250` / `versionCode 143`，已覆盖安装到 `ca14b16`。

* M8/M9 批次真机结论：17 bars 整曲导入、播放、断音 / 闷音、变拍标识、节拍器开关与 `.gp5` 专用拒绝均通过；滑音只验收现有 1 个滑出，滑入细改留到后续音频优化。版本仍为 `0.2.2` dev，未 bump、未发 Release。

## 下一步

1. 决定是否把 M2–M9 收口为正式版；若要发布，按 `VERSIONING.md` bump 版本并出正式包。

2. 若继续 dev，下一档优先处理两件体验项：360 宽播放器 5 条 Info 折叠、顶栏 chip 横向裁切是否接受。

3. 滑入等滑音听感细改并入后续音频优化，不阻塞本轮收口。
