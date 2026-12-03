# 当前阶段任务表

> 状态：C 已真机验收并归档（2026-12-02）；真机记录见 `CURRENT_TASK-0.2.0-dev-editor-syntax-help.md` 的「统一真机验收」
> 基线：`0.2.0` · `dev` 最新提交
> 本文件是阶段开发入口：讨论阶段目标、边界、代码落点和验收标准，并列出本阶段任务表。这里的「阶段任务表」就是本轮开发的任务总表，不是跨阶段长期 backlog；长期路线看 `TASK.md`。开始 C 时，本文件改名为 `CURRENT_TASK-0.2.0-dev-gp-lite-seek.md`，不再同时保留 `CURRENT_TASK.md`。

## 阶段任务表

| 顺序 | 任务 | 状态 | 单项任务书 |
| --- | --- | --- | --- |
| A | 播放页谱面文字禁选 | 已真机验收，已归档 | `docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-text-selection.md` |
| B | 从头播放 | 已真机验收，已归档 | `docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-play-from-start.md` |
| C | 点击谱面定位播放头 | 已真机验收，归档于本文件 | `docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-seek.md` |
| D | 编辑页语法帮助 | 已真机验收，已归档 | `docs/archive/CURRENT_TASK-0.2.0-dev-editor-syntax-help.md` |

**验证节奏**：A–D 逐项开发，每项只跑 `360×900 / deep` 单组回归；期间不构建 APK、不占用真机。D 完成后构建一个 dev APK 统一覆盖 A–D 真机验收，2026-12-02 已通过并归档。

## 当前单项：C 点击谱面定位播放头

**状态**：代码完成，浏览器 360×900 / deep 与真机统一验收均通过

**目标**：在未开启循环时，单击谱面把播放头定位到点击位置；暂停时只移动播放头并保持暂停，播放中定位后继续播放。开启循环时，单击仍执行现有“点小节选循环”，不改变 B 的手势。

**交互口径**：

- GTM：按点击位置反算小节内 tick，吸附到最近的 `1/4` 拍（120 tick）；重复小节按当前播放位置取最近的一遍。
- ChordPro：按点击所在行的小节和横向位置，吸附到最近的和弦起点；点在歌词空白处也取该小节内最近的和弦；该小节没有和弦时不动作。
- 只有「循环」未勾选时才定位；循环勾选时保留 `pickLoop` 的现有行为。
- 暂停时定位只移动播放头，保持暂停，状态显示“已定位 第 X 小节 · 第 Y 拍”；播放中定位后重新从目标 tick 继续播放，不进入暂停。
- 移动超过 8px、按住超过 700ms 或滚动时不定位；沿用现有手势阈值。
- 不改变「从头」、暂停 / 继续、上次位置、循环选段和加速逻辑。

**代码落点**：

- `gp-lite/engine/proto/tab-layout.js`：如现有字段不足，补 x → tick 的纯函数（`tickToX` 已有，优先复用 box 的 `tickStart` / `tickEnd` / `padLeft` / `padRight`）。
- `gp-lite/engine/pages/player.template.html`：把 `#stage` 的 pointer 手势拆成“选循环”和“定位”两个分支；补 GTM 点击反算、ChordPro 行 / 和弦命中、`seekToTick()` 和状态文案。
- `gp-lite/bench/probe-v4-01.mjs`：补暂停定位、播放中定位、1/4 拍吸附、ChordPro 和弦吸附、循环勾选不定位的断言。
- `gp-lite/player.html` 由 `npm run build:gp-lite` 生成，不手改。

**验收**：

- 循环未勾选时，GTM 点击小节内任意位置，播放头落到最近 1/4 拍；暂停时保持暂停，播放时跳转后继续；点击右边界不越界。
- ChordPro 点击和弦或歌词空白，播放头落到该小节最近和弦起点；无和弦小节不动作。
- 循环勾选时，点击仍只选循环小节，不移动播放头。
- 滚动、拖动和长按不误触发；`npm run check`、`npm run build:gp-lite` 通过；`probe-v4-01.mjs` 在 360×900 / deep 单组通过。

## 本轮目标

## 边界

- 只改 GP-lite 播放页、编辑页及其测试、探针和生成物；不改主应用书架、原生壳、数据库结构、版本号和正式发布流程。
- A 只处理播放页文字选择；编辑页仍允许正常选中源码文本。
- B 只增加“从头播放”入口和对应状态；不改变暂停 / 继续的现有语义，不新增自动重播。
- C 只在「循环」未勾选时生效；循环勾选时保留现有“点小节选循环”的行为，不新增模式切换。定位粒度：GTM 吸附到最近的 1/4 拍，ChordPro 吸附到最近的和弦段。
- C 播放中点击定位后继续播放；暂停中点击只移动播放头，保持暂停。拖动、滚动和长按不触发定位。
- D 内置帮助，点击后以弹窗或底部弹层展示，不占用编辑页常驻空间；不新增在线依赖，不改 parser 的支持范围。
- 不做拖拽播放头、波形定位、自动滚屏、OMR、Guitar Pro / MusicXML 解析。

## 代码落点

- A：已归档，见 `docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-text-selection.md`。
- B：已归档，见 `docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-play-from-start.md`。
- C：`gp-lite/engine/proto/tab-layout.js` 复用 `tickToX` 的 box 字段或补 x → tick 辅助函数；`gp-lite/engine/pages/player.template.html` 的 pointer 手势、`pausedTick` / `lastTick`、`updatePlayhead()` 与 ChordPro 和弦段映射；补布局单测和浏览器探针。
- D：`gp-lite/engine/pages/editor.template.html` 的帮助入口与弹层；必要时新增帮助内容模块；`gp-lite/engine/proto/build-editor.mjs` 生成 `gp-lite/editor.html`；补编辑器探针。
- 每个任务完成后按 `npm run build:gp-lite` 重新生成页面，不手改生成物。

## 验收标准

- A：GTM 与 ChordPro 播放页长按、拖选均不出现文字选择和高亮；播放按钮、下拉框、复选框不受影响；编辑页仍可选中源码。该项真机确认并入 D 后统一验证。
- B：暂停在曲中时出现「从头」入口，点击后回到起点（循环开启时为循环起点）、走预备拍并播放；播放中、已在起点或空谱时不显示；原有暂停继续和上次位置恢复不回退。真机确认并入 D 后统一验证。
- C：循环未勾选时，GTM 点击小节内任意位置，播放头落到最近 1/4 拍；暂停时保持暂停，播放时跳转后继续；ChordPro 点击和弦或歌词落到最近和弦段；滚动、拖动超过位移阈值不误触发。循环勾选时点击仍只选循环小节。真机手势确认并入 D 后统一验证。
- D：编辑页源码栏可打开语法帮助，弹层内分 GTM / ChordPro 两段，含支持项、最小示例和常见错误；不挤压常驻页面，支持关闭按钮、遮罩点击和 Esc；断网可用；窄窗口不溢出。
- 共同：`npm run check`、`npm run build:gp-lite` 通过；每项浏览器按 360×900 / deep 单组回归通过；提交并推送 `dev`。A–D 期间不构建 APK、不测真机；D 完成后只构建一个 dev APK，统一覆盖 A–D 真机验收。
- 本阶段不升版本、不构建正式包、不发 Release。

## 实现结果

- `tab-layout.js` 新增 `xToTick(box, x)`，与 `tickToX` 共用 `tickStart` / `tickEnd` / `padLeft` / `padRight`，边界夹紧。
- 播放页把 `#stage` 指针手势拆成“选循环”和“定位”：循环勾选时仍走 `applyLoopPick`；未勾选时 GTM 按 box 反算并吸附 `1/4` 拍，ChordPro 按行内横坐标取最近和弦起点。
- 暂停定位只设置 `pausedTick`、播放头和状态，不启动音频；播放中定位调用 `startPlayback(target, { countIn: false })` 继续播放；按压期间滚动、位移超过 8px 或按住超过 700ms 取消。
- `probe-v4-01.mjs` 在 `360×900 / deep` 单组通过，新增 9 项 C 断言，总计 35 项；`sheet-b7b` 补 `xToTick` 可逆断言，8 项通过；`npm run check`、`npm run build:gp-lite` 通过。
- 本项代码与浏览器回归完成后，随统一 dev 包完成真机验收；记录见 `CURRENT_TASK-0.2.0-dev-editor-syntax-help.md` 的「统一真机验收」。
