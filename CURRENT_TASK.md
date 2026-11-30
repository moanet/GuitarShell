# CURRENT_TASK — 0.1.30 dev：GP-lite V3 产品化（V3-01 → V3-04）

> 状态：V1 已关闭；V2-00 至 V2-04 已完成，V2-05「ChordPro 转 `.gtm`」已关闭。GP-lite 源码、模板、构建、测试和探针已迁入 `lab/gp-lite/`，`docs/Sheet Music Engine/` 冻结为历史归档。V3-01 已完成，下一项 V3-02。
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
> 版本边界：V3-01 至 V3-03 仍保持 `0.1.30`，只出 dev 构建；V3-04 验收通过后统一进入 `0.2.0`。`0.2.0` 之后的所有更新在 `v0.2.x` 版本号下开发。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)。
> 总规划：[lab/gp-lite/gp-lite-plan.md](lab/gp-lite/gp-lite-plan.md)（只做到 V3-04，之后冻结，不再新增 V4 / V5）。
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.30-dev-v2-04-gp-lite.md](docs/archive/CURRENT_TASK-0.1.30-dev-v2-04-gp-lite.md)。
> 迁移说明：[docs/Sheet Music Engine/MIGRATION-2026-11-30-gp-lite.md](docs/Sheet%20Music%20Engine/MIGRATION-2026-11-30-gp-lite.md)。

## 1. 当前结论

GP-lite 作为“单轨六线谱 / 弹唱练习引擎”已经基本够用，不再继续往引擎里堆功能。V2 收在 V2-04，V2-05 关闭。

后面只做产品闭环，按 V3-01 → V3-04 顺序推进，一项验收通过再开下一项，不并行。

## 2. 版本与阶段边界

| 阶段 | 版本 | 内容 | 出口 |
| --- | --- | --- | --- |
| V3-01 | `0.1.30` dev | ChordPro 可编辑 + 保存 `.cho` | 编辑 / 保存 / 重开一致，进播放页 |
| V3-02 | `0.1.30` dev | App 真机收口 | dev APK 真机全链路通过 |
| V3-03 | `0.1.30` dev | 练习增强：移调 / 变调夹，或段落循环 | 只选一项，验收通过 |
| V3-04 | `0.1.30` → `0.2.0` | 发布收口 | `0.2.0` APK / Release |

**硬边界：**

- V3-01 至 V3-03 不升版本号，只出 dev 构建；
- V3-04 之前不允许把 `0.2.0` 写进正式版本号；
- V3-04 验收通过后才进入 `0.2.0`；
- `0.2.0` 之后的新需求全部在 `v0.2.x` 下开发，不再回填 V2 / V3 编号；
- GP-lite 规划书到 V3-04 为止，V3-04 完成后冻结。

## 3. V3-01：ChordPro 可编辑 + 保存 `.cho`（已完成）

### 目标

把 ChordPro 从“只读预览”补成“可编辑、可保存”的完整闭环。

### 范围

- 打开 `.cho` 后源码可编辑，不再 `readOnly`；
- 编辑器实时重解析，右侧预览随源码更新；
- 保存 `.cho`：下载 / 另存为，保留原文件名；
- 未保存修改有明确状态提示；
- 解析 Error / Warning 行内显示，点击跳源码行；
- “播放”使用当前编辑后的 `.cho` 草稿，不读旧文件；
- 打开 `.gtm` 仍回到原六线谱编辑模式，互不污染。

### 不做

- 不做 WYSIWYG、不做拖拽和弦；
- 不把 `.cho` 转成 `.gtm`；
- 不做自动编配、自动前奏 / 间奏；
- 不扩 ChordPro 语法，只支持现有子集。

### 验收

- 改标题 / 拍号 / 和弦 / 歌词后保存，重新打开内容一致；
- 保存文件名仍为 `.cho`，不变成 `.gtm`；
- 解析错误能定位到行，修正后错误消失；
- 编辑后直接播放，播放页使用新内容；
- 390 / 960 宽正常，0 控制台错误；
- `probe-v2-02` / `probe-v2-03` / `probe-v2-04` 回归通过。

### 完成情况

- `lab/gp-lite/engine/pages/editor.template.html`：ChordPro 源码改为可编辑；保存按钮切为「保存 .cho」；新增 `chordProDirty`，输入后状态栏 / 文件名显示「未保存」；保存后清除；`scheduleRefresh()` 在 ChordPro 下改为调用 `refreshChordPro()`；`saveDownload()` 支持 `.cho` 下载并返回 `{ name, text }`；`.gtm` 保存逻辑不变。
- `lab/gp-lite/bench/probe-v3-01.mjs`：17 项通过。覆盖打开后非只读、改标题 / 速度 / 调 / 和弦 / 歌词、未保存标记、保存 `.cho`、重开一致、`.gtm` 不污染、编辑后直接播放、390 截图、0 控制台错误。
- 回归：`probe-v2-02`、`probe-v2-03`、`probe-v2-04`、`probe-v2-01a`、`probe-v2-01`、`probe-v2-00` 全部通过；`npm run check` 通过（`v0.1.30`，42 个 JS 文件）。
- 旧 `probe-v2-02` / `probe-v2-03` 中「ChordPro 只读 / 保存禁用」断言已按 V3-01 新口径更新为「可编辑 / 保存启用」。
- dev `www/lab/gp-lite/` 同时生成 `player.html` 与 `editor.html`。
- 截图：`lab/gp-lite/bench/v3-01-chordpro-edited-960.png`、`lab/gp-lite/bench/v3-01-chordpro-player-390.png`。

## 4. V3-02：App 真机收口（未开工）

### 目标

让 dev APK 里的 GP-lite 不再是“桌面实验页”，而是真机可用的完整链路。

### 范围

- dev APK 加载最新 `lab/gp-lite/player.html` / `editor.html`；
- Android 文件选择打开 `.gtm` / `.cho`；
- 保存到下载目录或应用可写目录；
- 返回键、横竖屏、切后台、恢复播放；
- 100+ 小节长谱滚动与播放性能；
- 深色模式、字体、WebView 兼容；
- 真机走通“打开 → 播放 → 编辑 → 保存 → 再打开”。

### 验收

- 真机完整链路通过，不崩、不丢播放位置；
- 切后台自动暂停，恢复能继续；
- 旋转后当前小节 / 和弦连续；
- 长谱滚动不卡死、不白屏；
- 0 控制台未捕获错误；
- 只出 dev 构建，不升正式版本号。

## 5. V3-03：练习增强（未开工，只选一项）

优先级：

1. **移调 / 变调夹**（建议先做）：ChordPro 与 `.gtm` 都能受益，吉他用户高频；
2. **段落循环**：主歌 / 副歌反复练，比整曲循环更实用。

只选一项，不同时做。验收按选项单独写死。

## 6. V3-04：发布收口（未开工）

- 汇总 V3-01 至 V3-03；
- 版本号从 `0.1.30` 升到 `0.2.0`，`versionCode` 按 `VERSIONING.md` 递增；
- 更新 `CHANGELOG.md`、`README.md`、`TASK.md`；
- 构建正式 APK，真机验收；
- GitHub Release 标题只用 `v0.2.0`，说明只写「新增 / 修复 / 变更」三段；
- 发布后 GP-lite 规划书冻结，后续更新进入 `v0.2.x`。

## 7. 不做

- PDF / 图片 OMR；
- Guitar Pro / MusicXML 解析；
- 多轨、WYSIWYG、SoundFont；
- 自动编配、自动前奏 / 间奏；
- V2-05 ChordPro 转 `.gtm`；
- 在 `docs/Sheet Music Engine/` 继续改代码。

## 8. 文档分工

- `CURRENT_TASK.md`：当前迭代活台账，只写现在要做什么；
- `lab/gp-lite/gp-lite-plan.md`：GP-lite 总规划，只做到 V3-04；
- `docs/archive/`：历史任务书归档；
- `lab/gp-lite/README.md`：目录、构建、探针；
- `docs/Sheet Music Engine/`：历史归档，不再更新代码。
