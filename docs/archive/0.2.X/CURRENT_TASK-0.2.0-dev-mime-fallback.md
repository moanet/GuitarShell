# 当前任务：0.2.x 练习连续性第四批 F（MIME 兜底）

> 起始稳定版本：`0.2.0` · 分支：`dev` · 状态：已完成（2026-12-01）
>
> 目标版本：不预设；未实机验证的构建保持 dev。
>
> 前序任务书：[A / B 上次位置与小节循环](docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-practice-ab.md)、[C 常亮](docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-wakelock.md)、[D 手动补记（真机暂缓）](docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-practice-record.md)、[E 横屏](docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-landscape.md)。

## 1. 本轮目标

只补“文件名、扩展名、MIME 都不可靠”时的文本乐谱识别：

- V3-02b 已解决 `.gtm` / `.cho` 在 Android 文件选择器被报 `application/octet-stream`、文件灰显不可选的问题；本轮不重复改 `accept`。
- 当文件名为空、无扩展名，或被系统截断到无法判断格式时，读取文件前 8 KB 做文本谱兜底。
- 能识别 GP-lite 六线谱（`# syntax=tab` 或 `e|` 谱表）与 ChordPro（`{title: ...}`、`[C]` 等），分别补 `.gtm` / `.cho` 扩展名，让书架角标和 GP-lite 入口正常工作。
- 识别失败、二进制、任意普通文本仍按原逻辑失败，不扩大导入范围。

## 2. 行为口径

- **优先级**：显式 `format` > 文件名扩展名 > MIME > PDF 文件头 > 文本内容兜底。已有格式判定不动。
- **文本兜底触发**：仅当 `detectScoreFormat()` 返回空且 PDF 文件头不匹配时执行。
- **GP-lite 六线谱**：前 8 KB 命中 `# syntax=tab`，或至少两行 `e|` / `B|` / `G|` / `D|` / `A|` / `E|` 谱表，判为 `gtm`。
- **ChordPro**：命中 `{title: ...}`、`{start_of_*}`、`{comment: ...}` 等指令，或至少两个 `[C]` / `[Am]` 类和弦标记，判为 `cho`。
- **命名**：原文件名没有任何扩展名时，分别补 `.gtm` / `.cho`；已有扩展名（包括未知 `.bin`）不改名，避免覆盖用户命名。
- **二进制**：含 NUL 或无法按 UTF-8 读取的前 8 KB 直接判失败，不尝试当文本导入。
- **系统选择器**：不尝试修改 Android DocumentsUI 把 `.gtm` 显示成 `BIN file` 的宿主行为；该现象不影响选中和导入，保持现状。

## 3. 非目标

- 不做自定义原生文件选择器，不改 WebView 文件选择链路。
- 不改 Android `accept`、MIME 映射或 `AndroidManifest` 的 intent filter。
- 不把任意 `.txt` / 代码 / JSON 自动当乐谱；没有谱面特征的普通文本仍只按原有 `.txt` 扩展名或 `text/plain` 进入文本阅读器。
- 不改 GP-lite Parser、ChordPro Parser、书架 UI、封面、备份或云同步结构。
- 不升版本号、不构建正式 APK、不发 Release。

## 4. 代码落点

- `js/services/score/score-text-sniff.js`：新增纯函数模块。
  - `sniffScoreText(blob)`：读取前 8 KB，返回 `{ kind: 'gtm' | 'cho' | '', text }`。
  - `withScoreExtension(name, kind)`：仅对无扩展名文件补 `.gtm` / `.cho`。
- `js/components/sheet-reader.js`：
  - 在 `handleFiles()` 的 PDF 文件头兜底之后、判失败之前调用文本 sniff。
  - 命中后 `format = TEXT`，用补过扩展名的名称写入 `addScore()`，并同步 `existingScores`。
  - 未命中时保持原有失败计数和提示。
- `tests/score-text-sniff.test.mjs`：纯函数单测，覆盖 GTM / ChordPro / 普通文本 / 二进制 / 扩展名补全。
- `tests/browser/gs_022.py`：导入批次增加一个无扩展名、`application/octet-stream` 的 GTM 文件，断言生成 `无后缀六线谱.gtm` 且角标为 `GT`。

## 5. 验收

- `node --experimental-default-type=module tests/score-text-sniff.test.mjs` 通过。
- `GS_WIDTH=360 GS_HEIGHT=900 GS_THEME=deep python tests/browser/gs_022.py` 通过；原有 TXT / MD / CHO 卡片不变，新增无后缀 GTM 卡片名称与 `GT` 角标正确。
- `npm run check`、`npm run www` 通过；`gp-lite/player.html` / `editor.html` 不因本轮改动漂移。
- 真机 `ca14b16`：把一个无扩展名、内容为 `# syntax=tab` 的文件放入 Downloads，从书架导入后生成 `*.gtm` / `GT` 卡片，点卡片能进 GP-lite 并播放。
- 已知格式的 `.gtm` / `.cho` / PDF / 图片导入不回退；未知二进制仍失败，不被误收。
- `git status` 只包含本批改动；提交并推送 `dev`。

## 6. 风险

- **误判普通文本**：只用 `# syntax=tab`、谱表行、ChordPro 指令和和弦标记，不按“看起来像文本”放行。
- **编码差异**：只按 UTF-8 读前 8 KB；GBK 等非 UTF-8 文本可能识别失败，按原逻辑拒绝，不静默乱码入库。
- **文件名改写**：仅无扩展名时补后缀；已有扩展名不动，避免 `foo.bin` 变成 `foo.bin.gtm` 或覆盖用户命名。
- **导入耗时**：每个未识别文件只多读 8 KB；批量导入 PDF 已先走文件头，不会重复读大文件。
- **系统 UI**：`.gtm` 在 DocumentsUI 仍可能显示 `BIN file`，属于 Android 宿主行为，不在本轮修复范围。

## 7. 完成定义

- 无扩展名 / 通用 MIME 的 GTM、ChordPro 文件能导入并正确进入书架与 GP-lite。
- 原有格式判定、PDF 文件头兜底、书架角标与导入失败提示不回退。
- `CHANGELOG.md` 的 `[Unreleased]` 已记录 F；`CURRENT_TASK.md` 状态改为“已完成”并写实际验收。
- 提交并推送 `dev`；版本号、正式 APK、Release 均不在本批处理。

## 8. 实际验收（2026-12-01）

- 单测：`score-text-sniff.test.mjs` 10 项全部通过，覆盖 GTM syntax、两行谱表、单行不误判、ChordPro 指令、两个行内和弦、普通文本不误判、NUL 二进制拒绝、无扩展名补后缀、已有扩展名不改名、空名与未知类型。
- 工程门禁：`npm run check` 通过，`v0.2.0`，44 个 JS 文件，SW 缓存与版本一致。
- 浏览器回归：`GS_WIDTH=360 GS_HEIGHT=900 GS_THEME=deep python tests/browser/gs_022.py` 通过；`无后缀六线谱.gtm` 显示 `GT`，原 TXT / MD / CHO / PDF 断言未回退。
- 构建：`npm run build:gp-lite` / `npm run www` 通过，`player.html` 25 模块 / 317,932 字节，`editor.html` 19 模块 / 227,879 字节。
- 真机（`ca14b16`，1080×2400，`dev 2017`）：
  - `f-known.gtm` 导入为 `GT`，确认导入链路正常。
  - `f-noext2`（无扩展名，`# syntax=tab`）导入为 `GT`，点开进入 GP-lite 并显示六线谱；书架标题显示 `f-noext2`，内部已补 `.gtm`。
  - `0-noext`（无扩展名 GTM）导入为 `GT`。
  - `0-cho`（无扩展名 ChordPro）导入为 `0-cho.cho`，卡片 `CHO`；点开进入 GP-lite，显示标题、`Capo 2`、两行和弦与歌词，`2 小节`可播放。
- 宿主行为：Android DocumentsUI 仍把无扩展名文件显示为 `BIN file`，属于系统文件选择器，按非目标不改。
- 未升版本、未发 Release。
