# CURRENT_TASK — 0.1.30 dev：V2-03 ChordPro 接回播放器完成，待 V2-04

> 状态：V1 已关闭；V2-00 模板归位、V2-01 多段文本六线谱、V2-01A 播放线接口、V2-02 ChordPro 接回编辑器、V2-03 ChordPro 接回播放器均已完成（2026-11-30）。下一步 V2-04 和弦级光标，开工前先按本文第 8 节拍板结果写验收。
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)。
> 总规划：[docs/Sheet Music Engine/lab/gp-lite-plan.md](docs/Sheet%20Music%20Engine/lab/gp-lite-plan.md)（本地实验区，gitignored）。
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.30-dev-m9-chordpro.md](docs/archive/CURRENT_TASK-0.1.30-dev-m9-chordpro.md)。

## 1. 命名口径

- `M0–M9`：GP-lite 历史里程碑（Milestone），冻结，不再新增；不是 App 版本号。
- `V1.0`：M0–M7 第一版练习闭环。
- `V1.1`：M8–M9 导入增量，已验收。
- `V2-01` 起：第二切片功能里程碑，不再续 `M` 编号；`V2-00` / `V2-01A` 是前置门禁 / 重构，不计功能编号。
- 任务书用主题命名，不只写编号。

## 2. V1 收口（已完成）

7.6 已通过，V1 正式关闭：

- 连续播放：390×900，循环 1–8，连续 300 秒，30 次采样，13 次循环回绕，0 崩溃；
- 切后台：CDP 生命周期模拟隐藏后自动暂停，`tick` 不重置，恢复后能继续播放；
- 旋转：900×390 ↔ 390×900，8 小节和循环区间保持，当前小节连续；
- 控制台：30 次采样 0 个未捕获错误。

只跑验收，不新增功能。7.2 / 7.3 / 7.7 等已由用户确认，不再重开。V2-00、V2-01、V2-01A、V2-02、V2-03 已完成，V2-04 未开始。

## 3. V2-00 验收（已完成）

- 把 M8 的导入 CSS / 弹窗 HTML / `buildImportText` / 导入事件与 `window.__editor` 接口回填 `editor.template.html`；
- 从模板重建 `editor.html`，重建结果与修复前文件 **字节一致**（SHA-256 `65DBFCFE…367F94`），说明 M8 是唯一漂移；
- 三份样谱全部通过真实“导入文本”弹窗：`test-4bars.gtm` 4 小节、`test-8bars-lyrics.gtm` 8 小节、`test-8bars-arpeggio.gtm` 8 小节，均 0 Error、0 控制台错误；
- parser 未改。

## 4. V2-01 验收（已完成）

- 两段文本六线谱按出现顺序合并：`test-multiblock-8bars.gtm` 两段各 4 小节，合计 8 小节；
- 输出 `.gtm` 保留 2 条 `@` 和弦行、2 组 `e|…E|`；状态栏显示“8 小节 / 2 段”；
- 逐段校验：每段必须正好 6 行；缺弦、重复弦、悬空和弦 / 歌词、12 行粘连均报错，并指出段号 / 行号；
- 三份原有 M8 样谱回归通过，均 0 issue、0 控制台错误；parser 未改。

## 5. V2-01A 验收（已完成）

- `player.html` 增加内部 `playheadMode`，默认 `tick`，可选 `chord`；
- 定位拆为 `locateTickPlayhead` / `locateChordPlayhead` / `locatePlayhead`，绘制拆为 `drawTickPlayhead` / `drawPlayhead`，播放循环仍只调用 `updatePlayhead`；
- `tick`：播放线仍是一条竖线，暂停 / 播放 / 切模式回画后坐标一致，30 秒循环、切后台、旋转回归通过；
- `chord`：可切换、暂不绘制；非法模式被拒绝；播放中切到 `chord` 不打断音频，切回 `tick` 继续画线；
- 初始化、切模式、播放中切换均 0 控制台 / 运行时错误。

## 6. V2-02 验收（已完成）

- 头部新增「打开 .cho」；「导入文本」也能识别 ChordPro，不再报“下一步再做”；
- ChordPro 进入只读模式：源码 `readOnly`，面板标“ChordPro 源码 / 只读 · 文件名”，保存 `.gtm` 禁用；
- 右侧复用 `chordpro-core.js` 渲染只读弹唱谱，保留段落、注释、和弦行、行内和弦与歌词；
- 8 小节样谱：8 行正文、16 个和弦、2 个段落，0 issue；问题行可点击跳源码；
- `.cho` 不转 `.gtm`、不保存；打开 `.gtm` 立即恢复可编辑并重新启用保存；
- 960 宽与 390 宽均通过，M8 / V2-01 / M3 回归通过，`build-editor.mjs` 重建哈希一致。

> V2-03 起，ChordPro 的“试听”改为“播放”，保存仍禁用；V2-02 当时的“试听禁用”只是当时状态。

## 7. V2-03 验收（已完成）

- 编辑器在 ChordPro 下启用「播放」，把当前 `.cho` 通过草稿带到播放页；保存 `.gtm` 仍禁用；
- 播放页「打开 .gtm / .cho」按扩展名 / 内容分流：`.cho` 进入只读弹唱谱，`.gtm` 回到原六线谱；
- 弹唱谱 8 行 / 8 小节，标题、速度、Key、和弦与 2 个段落保留；390 / 960 均正常；
- 播放页不画 SVG、不画任何播放线 / 和弦光标；声音与循环禁用，`playheadMode='chord'` 仅作内部模式；
- 节拍器独立开关；预备拍开启时先数 4 个 click（76 BPM 下约 3.0 秒），结束后按行滚动；暂停 / 继续不重数；
- 2 小节短谱可播到结束，显示“播放结束 · 2 / 2 小节”，按钮变“重播”；
- 打开 `.gtm` 回到 `tab`、8 小节、`playheadMode='tick'`；
- 探针 `probe-v2-03.mjs` 通过：编辑器 → 播放器、直接打开 `.cho`、8 行 / 8 小节、无 SVG / 无播放线、预备拍、滚动、暂停 / 继续、结束重播、`.gtm` 回退、390 宽，全程 0 控制台错误；
- 回归 `probe-v2-02` / `probe-v2-00` / `probe-v2-01` / `probe-m3` / `probe-v2-01a` / `probe-7-6` 通过；
- 模板漂移已处理：V2-01A 的 `playheadMode` / 定位 / 绘制曾只在生成的 `player.html` 中，现已补回 `player.template.html`，重建后仍生效；
- 重建产物：`player.html` 243,619 字节 / SHA-256 `4BABAADCB4EC2DB9D954D9DB3981BCE70C6C32E17DD2E5C51F00217FDDDF6651`；`editor.html` 217,735 字节 / SHA-256 `960FD5ED923D88D83051D0D7059CD2F2264A5097F79AC593829CB796478F9A14`；未升版本号、未构建 APK。

## 8. V2-03 拍板结果（已写死）

- **和弦光标粒度**：选「和弦起点高亮」。V2-04 只高亮当前和弦的起点 token，切换时高亮跳转；不画和弦区间横线、不画和弦边界竖线、不做音符级光标。
- **V2-05 指法来源**：选「chord-library 查表」。只用 `lab/engine/proto/chord-library.js` 已有条目；未收录和弦标 issue，不猜、不回退成 base chord。B9 搜索器不进入 V2-05，`B9-sort` 的 F / Bm / Bb 排序暂不修。
- **ChordPro 时间映射**：一行 = 一小节 = 4/4 = 1920 ticks；行内多个和弦按出现顺序均分这一小节。V2-04 / V2-05 共用，不各自猜。

V2-05 第一版只做“和弦 + 歌词 → `.gtm` 骨架”：固定节奏（每拍下扫或整小节和弦），不做自动编配、不做自动前奏 / 间奏。

## 9. V2 顺序

| 编号 | 目标 | 边界 |
| --- | --- | --- |
| V2-00 | 模板归位（已完成 2026-11-30） | M8 导入 UI / 逻辑已回填模板；模板重建产物与修复前字节一致；三个 M8 样谱导入通过；未改 parser |
| V2-01 | 多段连续六线谱顺序合并（已完成 2026-11-30） | 两段以上按顺序合并；每段正好 6 行；缺弦 / 重复 / 粘连显式报错；不做并行多轨 |
| V2-01A | 播放线接口（前置重构，已完成 2026-11-30） | `player.html` 增加内部 `playheadMode`，取值为 `tick` / `chord`；定位 / 绘制已抽出；`chord` 只留接口、暂不绘制；`tick` 行为不变 |
| V2-02 | ChordPro 接回编辑器（已完成 2026-11-30） | 打开 / 导入 `.cho` + 只读预览；不转 `.gtm`、不保存；模板漂移已在 V2-00 处理 |
| V2-03 | ChordPro 接回播放器（已完成 2026-11-30） | 滚动 + 节拍器 / 预备拍；不做音符光标、不做自动伴奏；三项拍板见第 8 节 |
| V2-04 | 拍号 / 和弦时长 + 和弦级光标 | 按第 8 节「起点高亮」实现；不做区间横线 / 边界竖线 / 音符级光标 |
| V2-05 | ChordPro 转 `.gtm` | 独立任务；等 V2-04 后再决定是否需要；按第 8 节查表口径与固定节奏生成 |

## 10. 不做

- MusicXML、Guitar Pro、PDF / 图片识别；
- 多轨、WYSIWYG、正式曲库 / App 入口；
- V2-04 未开工前不提前画和弦光标；未升版本号、不构建 APK。

## 11. 文档分工

- `CURRENT_TASK.md`：当前迭代 / 活台账；只写现在要做什么。
- `gp-lite-plan.md`：v1 / v2 总规划与完成度。
- `task_lab.md`：[引擎原型历史台账](docs/Sheet%20Music%20Engine/lab/tasks/task_lab.md)，已冻结，不再更新 GP-lite 状态。
- `lab-backlog.md`：[未完成实验项](docs/Sheet%20Music%20Engine/lab/lab-backlog.md)，从 `task_lab` 与冻结前 `worklog` 抽出。
- `worklog.md`：[历史实验流水](docs/Sheet%20Music%20Engine/lab/tasks/worklog.md)，记录 `P3-a → M4`，已冻结，不再追加。
