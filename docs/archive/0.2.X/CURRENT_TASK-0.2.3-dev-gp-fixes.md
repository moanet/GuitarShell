# CURRENT_TASK-0.2.3-dev-gp-fixes

> 状态：已归档（第一批 M1–M4 完成，均真机已验）
> 归档：2026-12-04
> 基线：`0.2.3` / `versionCode 144`
> 当前批次：`M1–M4` GP 可用性修复
> 编号：本轮任务表统一用 `M1`、`M2` … 连续编号，不再使用带横杠的层级编号；历史归档里的 `M1–M9` 只用于旧档追溯。

## 归档结论（2026-12-04）

- 第一批 `M1–M4` 全部完成并真机验收：GP 播放页返回、三连音分组、共享起点嵌套反复、上下扫听感。
- M4 扫弦相邻弦间隔 `18 ms`、起手强收尾弱；真机确认方向可辨，力度差略生硬但可接受。
- 全量单测 `75/75` 通过，`npm run check` 通过；第一批 dev 包 `GuitarShell-dev-20261204-1324-33e4e4b-dirty.apk`。
- 提交 `47245ba`、`1d89571`、`db2dfc0`；`dev` 已推送至 `db2dfc0`。
- 第二批 `M5–M7` 转入 `CURRENT_TASK-0.2.3-dev-gp-import-batch2`。
## 当前阶段

`0.2.3` 已发布，GP 导入首版已冻结。下一版任务表已写入 [docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)，当前从 `M1–M4` 的 GP 可用性修复批开始。

`M1`、`M2`、`M3`、`M4` 已完成。`M2` 把连续三连音改为按每 `num` 个音一组画括号：17 bars 第 6 小节的 6 个三连音八分现在是两条 `3`，第 10 小节的连续三组也按组显示。`M3` 已把 17 bars 的共享起点内外两层反复完整展开为 24 步、总 tick `45120`，真机总时长从旧的约 50 s 变为 60.6 s。`M4` 把扫弦相邻弦间隔从 `12 ms` 调到 `18 ms`，并加入起手强、收尾弱的力度差；真机确认上下扫方向可辨，18 ms 速度合适，力度差略生硬但可接受。

第一批 `M1–M4` 到此完成。第二批 `M5–M7` 未开工。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| M1 | GP 播放页返回按钮 | P0 | native 从书架打开 GP 记录后，左上角返回可见，点击回到书架 | 已完成 |
| M2 | 三连音分组修正 | P0 | 连续三连音按每 `num` 个音一组，6 个三连音八分画两条 `3` 括号 | 已完成 |
| M3 | 嵌套反复解析修正 | P0 | 17 bars 的共享起点内外两层反复完整展开，不再漏掉外层反复 | 已完成 |
| M4 | 上扫 / 下扫音频差异 | P1 | 上扫高音弦先出，下扫低音弦先出，A/B 可辨 | 已完成 |

执行顺序按 `M1 → M2 → M3 → M4`。`M1`、`M2`、`M3`、`M4` 均已完成；第一批收口。

## M1–M4 验收口径

### M1 GP 播放页返回按钮

- 代码落点：`js/components/sheet-reader.js` 的 `openGpLiteRecord()` / `openGpLiteDraft()`；`gp-lite/engine/pages/player.template.html` 的 `APP_MODE` / `app-back`。
- 根因方向：`openGpLiteDraft()` 会给 native 设置 `app=1`，`openGpLiteRecord()` 当前没有，导致 `APP_MODE` 不成立、`app-back` 不显示。
- 验收：真机 360×900 从书架打开 `.gp` 记录，左上角返回按钮可见；点击回到书架；草稿入口和普通阅读器返回不回归。
- 当前结果：`npm run check` 通过；干净构建 dev APK `dist/dev/GuitarShell-dev-20261204-1229-efa384b.apk`（`efa384b`），已覆盖安装到 Android 13 真机 `ca14b16`。真机从书架打开 `17 bars test.gp` 后左上角返回按钮可见，点击回到书架；GT 草稿入口返回按钮正常；无头 Edge 360×900 模拟 native 得到 `app=1`、`body.app-mode` 成立，非 native 不带 `app=1` 且返回按钮隐藏。
- 证据：`dist/gp-import-samples/extracted/render/m1-gp-back-real-1080x2400.png`、`m1-gp-return-real-1080x2400.png`、`m1-draft-back-real-1080x2400.png`。
- 边界：只修 GP 记录入口参数与返回显示，不改全局层级栈。

### M2 三连音分组修正

- 代码落点：`gp-lite/engine/proto/tab-render-svg.js` 的 `drawTuplets()`。
- 根因方向：当前会把连续相同 `num/den` 的 tuplet 合并成一条括号，导致 6 个三连音八分只画一条跨 6 个音的 `3`。
- 验收：17 bars 第 6 小节显示两条 `3` 括号，每条覆盖 3 个音；普通单组三连音、非连续 tuplet 不回归。
- 边界：只改分组与括号绘制，不改节奏解析和播放 tick。
- 当前结果：`drawTuplets()` 改为每个 `num` 个音收口一次；新增 `gp-lite/engine/tests/tab-render-tuplet.test.mjs`，断言 17 bars 第 6 小节有 6 个 tuplet 音、SVG 出现 2 个 `tuplet-mark` 且无 `NaN`。全量单测 `73/73` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。
- 构建与真机：dev APK `dist/dev/GuitarShell-dev-20261204-1240-38948ce-dirty.apk`（`0.2.3-dev.20261204-1240` / `versionCode 144`，`5,088,079` 字节，SHA-256 `16972130EF253D1D5F10604384C96A4D76D66302670C5D970350563208FA142B`）已覆盖安装到 Android 13 真机 `ca14b16`。17 bars 第 6 小节显示两条 `3` 括号；第 10 小节连续三组三连音也按组显示，不再出现跨组合并。
- 证据：`dist/gp-import-samples/extracted/render/m2-m6d.png`（真机第 6 小节两条括号）、`m2-m6e.png`（真机第 10 小节连续三组分组）、`m2-tuplet-m6-720.png` 与 `m2-tuplet-m6.svg`（第 6 小节单独渲染，2 个 `3` 括号）、`m2-done.png`（测试结束回书架）。

### M3 嵌套反复解析修正

- 代码落点：`gp-lite/engine/proto/gpif.js` 的 `buildGpPlayOrder()` / `collectEndingGroups()`；`gp-lite/engine/proto/play-plan.js` 的 `buildPlayPlan()` 读取结果。
- 复现样本：`gp-lite/samples/gp/17-bars-test/17-bars-test.gp`。
- 结构：`m11` 为 `Repeat start`；`m12` 为内层 `Repeat end count=2`；`m14` 为外层 `Repeat end count=2` + 第一结尾；`m15` 为第二结尾。
- 正确顺序：`m1–m10 → m11–m12 ×2 → m13 → m14 → m11–m12 ×2 → m13 → m15 → m16–m17`。
- 验收：`play_order` 为 24 步，总 tick `45120`；`repeatBlocks` 至少表达内层 `[11–12]` 与外层 `[11–14]`；第一遍落 `m14`，第二遍落 `m15`；简单反复、count > 2、一二结尾不回归。
- 边界：只补共享起点的嵌套反复，不扩大为完整 GP 反复语义重写；不把当前 20 步结果当正确基线。
- 当前结果：`buildGpPlayOrder()` 改为按每个 `|:` 到下一个 `|:` 之间的全部 `:|` 建块，最后一个为外层、前面为共享起点内层；播放时递归展开内层，外层每遍先展开 body 再附对应结尾。17 bars 得到 `repeatBlocks` 外层 `[11–14]` + 内层 `[11–12]`，`endings` 为 m14 `[1]`、m15 `[2]`，`play_order` 24 步、总 tick `45120`。
- 测试：新增 `gp-lite/engine/tests/gpif-nested-repeat.test.mjs`，断言完整 24 步顺序、`45120` tick、内外层块与两个结尾。全量单测 `74/74` 通过；`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。
- 构建与真机：dev APK `dist/dev/GuitarShell-dev-20261204-1305-f27b7f0-dirty.apk`（`5,089,770` 字节，SHA-256 `843BBB5C2E7B847D93BE7CCA1C18FBC67FC21894FC94D2D974BC0E1D98C99FD4`）已覆盖安装到 Android 13 真机 `ca14b16`。播放页总时长 60.6 s；38.6 s 落在 1 结尾 m14，41.6 s 回到 m11 第二遍，确认外层反复生效。
- 证据：`dist/gp-import-samples/extracted/render/m3-player.png`（Info 显示 `repeat_normalized` 11–14）、`m3-m14-follow.png`、`m3-m11-back-follow.png`、`m3-follow-on.png`（播放结束 60.6 s）。

### M4 上扫 / 下扫音频差异

- 代码落点：`gp-lite/engine/proto/audio-scheduler.js` 的 `collectStrumEvents()`；`gp-lite/engine/proto/gpif.js` 的 `beatStrum()`。
- 目标顺序：上扫高音弦先出，下扫低音弦先出。原链路方向排序已正确，实际问题是固定 `12 ms` 在手机上太弱。
- 验收：同一和弦做上 / 下扫 A/B；单测断言起音顺序；真机听感能分辨。
- 当前结果：`STRUM_STEP_SECONDS` 从 `0.012` 改为 `0.018`；新增 `STRUM_LEVEL_SWING = 0.1`，按起手到收尾把 `velocity` 从约 `1.05` 线性降到 `0.95`。`gpif-strum.test.mjs` 增加 velocity 递减与调度器级断言，确认 Down `[6,5,4]`、Up `[1,2,3]` 的 `when` 分别按 `18 ms` 错开。`gpif-accent.test.mjs` 与 `sheet-p3.test.mjs` 同步更新。扫弦专项 `4/4`、全量单测 `75/75` 通过，`npm run check` 通过。
- 构建与真机：dev APK `dist/dev/GuitarShell-dev-20261204-1324-33e4e4b-dirty.apk`（`5,090,018` 字节，SHA-256 `E5356D4592652A8B382265474DC685A05984635976CA7B2B6695BE1DB629496D`）已覆盖安装到 Android 13 真机 `ca14b16`。17 bars 第 3–4 小节 pause 在 6.3 s 起听，用户确认上下扫有方向差异，`18 ms` 速度合适，力度差略生硬但可接受。
- 证据：`dist/gp-import-samples/extracted/render/m4-m3-ready.png`。
- 边界：不改扫弦采样音源，不做音色专项；音色整体优化仍悬置。

## 回归与发布口径

- 小修回归固定先跑 360×900/deep 一组（四抽一）；触及边界再升级。
- 代码批次完成后跑 `npm run check` 与 GP 引擎单测；`M1`、`M3`、`M4` 需要真机复核。
- 每个阶段性任务完成立即推送 `dev`，不攒批量。
- 未经真机验证的构建保持 dev 版；验证通过后才可改正式版号。

## 后续批次

| 批次 | 包含 | 状态 |
| --- | --- | --- |
| 第二批 `M5–M7` | M5 琶音识别与音效；M6 和弦指法图自动化断言；M7 真实样本缺口补齐 | 未开工 |
| 第三批 `M8–M12` | M8 推弦 / 预推弦 / 释放；M9 普通揉弦；M10 Let Ring / Ghost；M11 震音 / 装饰音；M12 人工泛音 / 复杂泛音 | 未开工 |
| 第四批 `M13–M14` | M13 和弦指法图保真；M14 D.S. / D.C. / Coda / Fine | 未开工 |

完整范围、非目标和验收矩阵见 [docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)。
