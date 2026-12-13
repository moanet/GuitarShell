# CURRENT_TASK

- **状态**：待立项（`0.3.5` 已于 2026-12-12 发布，上一档「谱面播放与外壳 UI 收尾」已归档；下一轮方向待定，横屏布局 / 谱面拥挤与连音线渲染专项见 [TASK.md](TASK.md) 第 4 节活跃待办）
- **基线**：`0.3.5` / `versionCode 156`（2026-12-12 已发布，tag `v0.3.5`，Release `479598492`）
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.4-dev-score-playback-ui.md](docs/archive/0.3.X/CURRENT_TASK-0.3.4-dev-score-playback-ui.md)
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

> `docs/GP_AUDIO_ISSUES.md` 已于 2026-12-12 冻结，只作历史口径参考；新的音频改动另起任务档，并把口径写进本文件。

## 本档目标

（待填）立项时用两三句话写清这轮要解决的**用户可感知问题**，以及目标版本是否预占；不写实现方案。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| — | 待立项 | — | — | — | — |

> 规则：一行一个可独立验收的任务；验收列必须写成可观察的现象或可跑的断言，不写「优化一下」「看着顺」；完成即在状态列写「已完成」并附提交 hash 与关键证据。

## 已定口径

（待填）用户当轮拍板的口径按条目编号追加，写明日期；与旧口径冲突时以新条目为准，旧条目保留但不删。

## 技术落点

（待填）逐个文件写清改动位置与职责边界，便于下一轮直接定位。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；触及 320/360 布局断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级到两组。
- 谱面相关改动按真机宽度 `393dp` 出样张，不用窄画布判断观感（见 `TAB_RENDER_SPEC.md` §10）。
- 音频 / 音色 / 包络类改动先到 `lab/audio-lab.html` 出 A/B 卡，用户亲耳通过后才出 dev 包（见上一档归档）。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（当前基线 **253 项**）必须通过。
- 只在你明确要求时出 dev 包；未经你本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-<起始稳定版本>-dev-<主题>.md`，再重建空的 `CURRENT_TASK.md`。
