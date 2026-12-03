# 当前阶段任务表

> 状态：A 已真机验收并归档（2026-12-02）；真机记录见 `CURRENT_TASK-0.2.0-dev-editor-syntax-help.md` 的「统一真机验收」
> 基线：`0.2.0` · `dev` 最新提交
> 本文件是阶段开发入口：讨论阶段目标、边界、代码落点和验收标准，并列出本阶段任务表。这里的「阶段任务表」就是本轮开发的任务总表，不是跨阶段长期 backlog；长期路线看 `TASK.md`。开始 A 时，本文件改名为 `CURRENT_TASK-0.2.0-dev-gp-lite-text-selection.md`，不再同时保留 `CURRENT_TASK.md`。

## 阶段任务表

| 顺序 | 任务 | 状态 | 单项任务书 |
| --- | --- | --- | --- |
| A | 播放页谱面文字禁选 | 已真机验收，归档于本文件 | `docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-text-selection.md` |
| B | 从头播放 | 已真机验收，已归档 | `docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-play-from-start.md` |
| C | 点击谱面定位播放头 | 已真机验收，已归档 | `docs/archive/CURRENT_TASK-0.2.0-dev-gp-lite-seek.md` |
| D | 编辑页语法帮助 | 已真机验收，已归档 | `docs/archive/CURRENT_TASK-0.2.0-dev-editor-syntax-help.md` |

**验证节奏**：A–D 逐项开发，每项只跑 `360×900 / deep` 单组回归；期间不构建 APK、不占用真机。D 完成后构建一个 dev APK 统一覆盖 A–D 真机验收，2026-12-02 已通过并归档。

## 当前单项：A 播放页谱面文字禁选

**状态**：代码完成，浏览器 360×900 / deep 通过；真机长按验证后置到 D 完成后统一进行

**目标**：播放页 `#stage` 内的 GTM 六线谱和 ChordPro 谱面不再被长按、拖选或系统菜单选中；不改变播放、滚动、点击小节等既有交互，不影响编辑页源码选择。

**实现口径**：

- 只在 `#stage` 及其子节点禁用 `user-select`，并关闭 WebKit 长按呼出；不使用全局样式。
- 在 `#stage` 内拦截 `selectstart`、`dragstart`、`contextmenu` 的默认行为，范围可验证且不外溢。
- 不修改 DOM 结构和渲染结果；不碰输入框、按钮、下拉框和 `#more-panel`。

**验收**：

- GTM 与 ChordPro 下，`#stage` 计算样式为 `user-select: none`；浏览器内选择、长按事件被拦截。真机长按与系统菜单在 D 完成后统一确认。
- 播放按钮、循环复选框、BPM 输入、更多面板不受影响；编辑页仍可正常选中源码。
- `npm run check`、`npm run build:gp-lite` 通过；`probe-v4-01.mjs` 在 360×900 / deep 单组通过，补 A 的选择拦截断言。

## 本轮目标

补齐 GP-lite 的四个练习体验：谱面文字不可选中、暂停后可从头播放、未开启循环时可点击谱面定位播放头、编辑页可随时查看语法说明。四项都不改变现有乐谱解析和播放调度的核心口径。

## 边界

- 只改 GP-lite 播放页、编辑页及其测试、探针和生成物；不改主应用书架、原生壳、数据库结构、版本号和正式发布流程。
- A 只处理播放页文字选择；编辑页仍允许正常选中源码文本。
- B 只增加“从头播放”入口和对应状态；不改变暂停 / 继续的现有语义，不新增自动重播。
- C 只在「循环」未勾选时生效；循环勾选时保留现有“点小节选循环”的行为，不新增模式切换。定位粒度：GTM 吸附到最近的 1/4 拍，ChordPro 吸附到最近的和弦段。
- C 播放中点击定位后继续播放；暂停中点击只移动播放头，保持暂停。拖动、滚动和长按不触发定位。
- D 内置帮助，点击后以弹窗或底部弹层展示，不占用编辑页常驻空间；不新增在线依赖，不改 parser 的支持范围。
- 不做拖拽播放头、波形定位、自动滚屏、OMR、Guitar Pro / MusicXML 解析。

## 代码落点

- A：`gp-lite/engine/pages/player.template.html` 的 `#stage` 样式与选择 / 长按事件；`gp-lite/engine/proto/build-player.mjs` 生成 `gp-lite/player.html`；补浏览器探针。
- B：`gp-lite/engine/pages/player.template.html` 的播放控制区、`startPlayback()` 调用与状态文案；补暂停 / 循环 / 预备拍探针。
- C：`gp-lite/engine/proto/tab-layout.js` 补 x → tick 的反算或辅助函数；`gp-lite/engine/pages/player.template.html` 的点击命中、`pausedTick` / `lastTick`、`updatePlayhead()` 与 ChordPro 和弦段映射；补布局单测和浏览器探针。
- D：`gp-lite/engine/pages/editor.template.html` 的帮助入口与弹层；必要时新增帮助内容模块；`gp-lite/engine/proto/build-editor.mjs` 生成 `gp-lite/editor.html`；补编辑器探针。
- 每个任务完成后按 `npm run build:gp-lite` 重新生成页面，不手改生成物。

## 验收标准

- A：GTM 与 ChordPro 播放页长按、拖选均不出现文字选择和高亮；播放按钮、下拉框、复选框不受影响；编辑页仍可选中源码。该项真机确认并入 D 后统一验证。
- B：暂停在曲中时出现「从头」入口，点击后回到起点（循环开启时为循环起点）、走预备拍并播放；播放中、已在起点或空谱时不显示；原有暂停继续和上次位置恢复不回退。真机确认并入 D 后统一验证。
- C：循环未勾选时，GTM 点击小节内任意位置，播放头落到最近 1/4 拍；暂停时保持暂停，播放时跳转后继续；ChordPro 点击和弦或歌词落到最近和弦段；滚动、拖动超过位移阈值不误触发。循环勾选时点击仍只选循环小节。真机手势确认并入 D 后统一验证。
- D：编辑页源码栏可打开语法帮助，弹层内分 GTM / ChordPro 两段，含支持项、最小示例和常见错误；不挤压常驻页面，支持关闭按钮、遮罩点击和 Esc；断网可用；窄窗口不溢出。
- 共同：`npm run check`、`npm run build:gp-lite` 通过；每项浏览器按 360×900 / deep 单组回归通过；提交并推送 `dev`。A–D 期间不构建 APK、不测真机；D 完成后只构建一个 dev APK，统一覆盖 A–D 真机验收。
- 本阶段不升版本、不构建正式包、不发 Release。
