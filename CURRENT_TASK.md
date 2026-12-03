# CURRENT\_TASK-0.2.2-dev-gp-import-mapping-M9

> 状态：M9 收口 `v0.2.3`，正式包已复核，发布执行中（2026-12-03）
> 基线：`0.2.2` / `versionCode 143` dev
> 目标版本：`0.2.3` / `versionCode 144`
> 更新：2026-12-03
> 关联方案：[docs/GP_IMPORT.md](docs/GP_IMPORT.md)
> 前档：
>
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M8.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M8.md)
> - [docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M7.md](docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M7.md)

## 本档目标

用 `gp-lite/samples/gp/17-bars-test/` 作为真实综合样本，把 GP 导入从“逐项能映射”推进到“整曲可验收”：修正 `Accent` 位掩码导致的假重音，补齐第 9、10 小节曲中变拍号的谱面标识与节拍器拍长，修正真实 GP5 文件的拒绝路径，完成 M8/M9 批次真机验收；随后把曲谱上方 Info 收为 dev 专属诊断，整理 17 bars 样本，并将 M2–M9 收口为正式版 `v0.2.3`。

## 样本口径

`gp-lite/17 bars test/` 已整理为 `gp-lite/samples/gp/17-bars-test/`，随仓库提交：

- `17-bars-test.gp` / `.gpx`：17 小节、170 音符、capo 2、90 BPM、标准调弦；第 9 小节 3/4，第 10 小节 6/8，其余 4/4。
- 第 4 小节：第 1、5 个八分为闷音（6 弦 `Muted`）；第 3、7 个八分为断音 / 切音（6 弦 `<Accent>1</Accent>`）；本小节无重音。
- 第 16 小节实际只有 `voice 0` 的 9 个音，不覆盖双声部同弦冲突；双声部专项样本仍是 `诗人的眼泪.gp`。
- `17-bars-test.gp5`：有效 GP3–GP5 旧格式，只作为专用拒绝路径样本，不导入。
- README 已按实际解析重写，明确和弦列只是编排意图、App 不生成和弦图、第 16 小节为单声部。

## 初始判断与修正

* M8 已归档到 `docs/archive/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M8.md`；M8 dev 包真机验收并入本档批次，不再单独开档。

* 修正前 `Accent` 被当成布尔值：`noteAccent()` 用 `intText > 0`，把 `Accent=1` 的 12 个断音误计为重音，且没有把它们映射成 `modifier.cut`。M9-A 已改为位掩码。

* 修正前第 9、10 小节容量已是 1440，但 `metadata.time_signature` 仍是 4/4；谱面没有变拍号标识；`buildClickEvents()` 使用全局拍号分母，6/8 小节只产生 3 个四分拍 click。M9-B 已改为逐小节拍号。

* 修正前真实 `.gp5` 首字节为长度前缀 `0x18`，magic 从第 0 字节匹配 `FICHIER GUITAR`，误报 `gp_container`；M9-C 已改为前 64 字节查找。

* 以上三项已在 M9-A/B/C 修正并真机验收；M8/M9 合并 dev 包为 `dist/dev/GuitarShell-dev-20261203-2250-3617aca-dirty.apk`。

* 收口前新增 M9-E：正式版隐藏 Info 诊断块，只保留 `Warning` / `Error`；dev 构建继续显示全部 Info。

## 阶段任务表

| ID | 任务 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- |
| M9-A | Accent 位掩码与切音 | 按位区分 staccato / heavy / normal / tenuto；`Accent=1` 写 `modifier.cut`，不再计重音；`Accent=8` 继续计重音 | 合成样本 `accent=1`、`cut=12`；`三套二节奏练习.gp` 仍为 `accent=12`；17 bars 第 4 小节 `accent=0` | 完成 |
| M9-B | 小节级拍号与节拍器 | 每小节写 `time_signature`；第 9、10 小节谱面显示 3/4、6/8；click 按所在小节拍号计算拍长与拍数；报告不再把变拍号列为忽略 | 17 bars 第 9 小节 3 个四分拍、第 10 小节 6 个八分拍；`3/4` / `6/8` 标记可见；`.gp` / `.gpx` 一致 | 完成 |
| M9-C | GP3–GP5 拒绝路径 | 跳过 GP5 文件头长度前缀，真实旧格式返回 `gp_old_format`；`.gp3/.gp4/.gp5` 扩展名与文件选择器 allowlist 进入 GP 分支，不再被当成未知格式静默失败 | `17-bars-test.gp5` 提示“检测到 GP3–GP5 旧格式”，不再报 `gp_container`，也不再落入“没有找到支持的格式” | 完成 |
| M9-D | 批次验收与版本决定 | 全量测试、check、bundle、360×900/deep、Android 13 真机；M8/M9 同包验收 | 17 bars 整曲导入、播放、节拍器、断音 / 闷音、一个滑出、`.gp5` 拒绝均通过 | 完成 |
| M9-E | Info 收口与样本整理 | 正式版隐藏 Info，dev 保留全部诊断；17 bars 样本移入 `gp-lite/samples/gp/17-bars-test/` 并重写 README | dev 显示 5 条 Info；正式包隐藏 Info 且保留 Warning / Error；样本路径测试通过 | 完成 |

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

## M9-E 验收口径

* 播放器通过 `v` 中的 `-dev.` 或 `dev=1` 判定 dev 诊断；正式构建 `BUILD_STAMP` 为空且不传 `dev`。
* 正式构建隐藏整个 `.issues` 区块中的 `Info`，`Warning` / `Error` 仍显示；dev 构建显示全部。
* 书架打开 GP 草稿 / GP 记录时，dev 构建继续传 `v`；本地浏览器 `dev=1` 透传给播放器。
* 17 bars 样本移动后，真实 `.gp5` 测试路径同步；旧目录不保留副本。

## 当前结果

* M9-A：`gpif-accent.test.mjs` 4/4。17 bars 解析为 `accent = 1`、`cut = 12`、`muted = 12`；第 4 小节 `accent = 0`，第 3、7 个八分的 6 根弦各写 `cut`，第 1、5 个八分为 `x` 死音。真实 `三套二节奏练习.gp` 仍为 `accent = 12`、`strum = 32`。

* M9-B：`gpif-meter.test.mjs` 2/2。17 bars 第 1–8 小节 4/4、第 9 小节 3/4、第 10 小节 6/8、第 11–17 小节 4/4；第 9 小节 click 为 `15360 / 15840 / 16320`，第 10 小节为 `16800 / 17040 / 17280 / 17520 / 17760 / 18000`，第 11 小节恢复 4 个四分拍。`report.ignored = []`，`structure.timeSignatureChanges` 记录第 9、10、11 小节。

* 谱面标签为第 9 小节 `3/4`、第 10 小节 `6/8`、第 11 小节 `4/4`；第 11 小节是回到初始拍号，保留标识用于明确恢复 4/4。顶栏 chip 为“变拍 3/4、6/8”。

* M9-C：`gpif-import.test.mjs` 12/12；合成旧格式与真实 `17-bars-test.gp5` 均返回 `gp_old_format`，不再误报 `gp_container`。真机首次复测发现 `.gp5` 被 `detectScoreFormat()` 判为未知格式，只弹出“没有找到支持的格式”，专用拒绝路径不可达；已把 `gp3/gp4/gp5` 加入 `GP_EXTENSIONS` 与文件输入 `accept`，新增 `score-format.test.mjs` 2 条并复测通过。

* 真机验收（dev 2250，Android 13 `ca14b16`）：17 bars 成功导入，书架首卡为 `17 bars test.gp`，播放器显示 `90 BPM`、`4/4`、`变拍 3/4、6/8`、`17 小节`；第 4 小节第 1、5 个八分为 `x`，第 3、7 个八分为品数上方切音点，无重音；第 9 小节 `9 3/4`、第 10 小节 `10 6/8`、第 11 小节 `11 4/4`；第 10 小节按 3 组两音连梁显示 6/8。打开节拍器并从第 9 小节播放，播放到 26.8/52.0 s 时位于第 10/11 小节，拍号与分组一致。

* 真机 `.gp5`：选择 `17-bars-test.gp5` 后弹出“部分 GP 谱无法导入 / 17-bars-test.gp5：检测到 GP3–GP5 旧格式，当前版本只支持 GP6（.gpx）与 GP7/8（.gp）”，确认专用拒绝路径可达。截图 `gs-m9-gp5-alert.png`。

* 全量 `node --test` **85/85 通过**；`npm run check` 通过（v0.2.2，46 个 JS 文件）；`npm run build:gp-lite` 已重生成 `player.html` / `editor.html`。

* M9-E：dev 构建 `GuitarShell-dev-20261203-2322-4712abc-dirty.apk` 已安装 `ca14b16`，17 bars 播放器顶部仍显示 5 条 Info（`time_change`、2 条 `ending`、`repeat_normalized`、`import_report`）。同一设备覆盖 `0.2.3` 正式包后 Info 区块消失，顶栏 `变拍 3/4、6/8`、`Key C major`、`17 小节` 保留，谱面视口恢复；截图 `v023-info-dev-360x900.png`、`v023-info-stable-360x900.png`。

* 浏览器截图：`m9-accent-720.png`（第 4 小节 `x` 与切音点）、`m9-meter-720.png`（第 9–11 小节拍号标签）、`m9-meter-player-360x900.png`、`m9-meter-player-m9-360x900.png` 无 NaN。360 宽顶栏标题完整；5 条 Info 占 268px，谱面视口约 468px，未做折叠。

## 首版范围外

多轨切换、7/8 弦、GP3–GP5 解析、编辑回写、自定义和弦图、D.S. / D.C. / Coda / Fine 仍不做。M9 只修拒绝路径，不实现旧格式解析。

## 当前状态

* M9-A / B / C / D 全部完成；M9-E 代码与样本整理完成，dev 已复核，正式包待复核。

* M9 dev 包为 `dist/dev/GuitarShell-dev-20261203-2250-3617aca-dirty.apk`，`5,087,776` 字节，SHA-256 `81DC3A0BB7197F8DB6B3FCF0E1E617CEF3402FC86A39C2BCF0D99DD2B10A16EF`，`versionName 0.2.2-dev.20261203-2250` / `versionCode 143`，已覆盖安装到 `ca14b16`。

* M9-E dev 包为 `dist/dev/GuitarShell-dev-20261203-2322-4712abc-dirty.apk`，已覆盖安装到 `ca14b16`；Info 在 dev 正常显示。

* 版本已 bump 到 `0.2.3` / `versionCode 144`；`CHANGELOG` 已切段，`dist/GuitarShell-0.2.3.apk` 已构建并完成 Info 隐藏复核，待发布。

## 下一步

1. 从干净提交重建 `dist/GuitarShell-0.2.3.apk`，复核 Info 隐藏与版本号。

2. 按 `RELEASE_CHECKLIST` 提交 `main`、打 tag `v0.2.3`、发布 GitHub Release，并回写 `TASK.md` / `README.md` / 本档。

3. 发布后 `dev` 追平 `main`；下一档再处理 360 宽 Info 折叠或后续体验项。

