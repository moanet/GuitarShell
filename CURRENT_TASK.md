# CURRENT_TASK-0.3.12-dev-p4-width

- **状态**：待启动。P4 谱面宽度根治（引擎内部估宽 + 装箱分行 + rest 动态选带）；**P4-1 先量化复现与问题定位，方案冻结后再进改动**，本档先落任务骨架与落点。本批次为引擎排版专项，未出 dev APK、未碰 main/tag/Release。`0.3.12` 为当前已发布稳定版（2026-12-18，versionCode `163`）。
- **基线**：`0.3.12` / `versionCode 163`（2026-12-18 已发布，tag `v0.3.12`；Release 证据见 TASK.md 基线表与 CHANGELOG）；dev 累积默认末位 +1 为 `0.3.13`，不预占版本号，进 `0.4.x` 需单独决定；构建前按 VERSIONING.md 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.12-dev-wide-container.md](docs/archive/0.3.X/CURRENT_TASK-0.3.12-dev-wide-container.md)（宽屏容器适配：外层容器限宽居中 + 标题栏口径对齐，已随 dev 提交 `7bc6944`，本地归档，`docs/` 不入库）。
- **依据**：[TASK.md](TASK.md) §4 / §5、[docs/plan/score-width-plan.md](docs/plan/score-width-plan.md)（本地 ignored）、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)。

## 本档目标

排版引擎内部按符号真实占用算宽、按真实宽度装箱分行：替代「列数 × 固定 pitch」的估宽，横屏密集小节一行 3–4 个而非硬塞 5 个；rest 按附近窗口各弦音符动态选最空弦间。**只动引擎估宽 / 装箱 / 选带**，外层容器宽度口径已随宽屏档收口，本档不回退。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| P4-1 | 量化复现与问题定位 | P0 | 浏览器三视口 + 样谱量化密排 / 窄 box 现象，区分估宽偏差还是装箱上限，冻结方案 | 有可复现基线（视口 / 样谱 / 现象）；结论指明改动面在 `naturalWidthOf` / `packedLinePlans` / rest 选带 | 已完成（待提交） |
| P4-2 | 真实列宽估宽 | P0 | `naturalWidthOf` 按音符 / 品数字位数 / 装饰音 / 箭头 / rest / 歌词 / 和弦图真实占用累加，替代列数 × 固定 pitch | 各类型符号估宽与实际绘制宽度偏差在阈值内；疏 / 密小节不再整体偏密 | 待启动 |
| P4-3 | 装箱分行重写 | P0 | `packedLinePlans` 按真实宽度定每行小节数；横屏密集小节一行 3–4 而非硬塞 5 | 横屏密排 box 明显放宽、不再拥挤；行宽利用合理，无多余换行 / 孤行 | 待启动 |
| P4-4 | rest 动态垂直选带 | P1 | rest 按附近窗口各弦音符选最空弦间，替代固定上移 B/G 弦间 | rest 不与附近音符贴叠；横 / 竖屏 rest 落位合理 | 待启动 |
| P4-5 | 多谱回归 + 门禁 | P0 | 疏 / 密 / 双轨 / 横屏多谱回归，三视口 × 深浅主题，`npm test`、`npm run check` 通过 | 无横滚 / 拆行回归；测试与 check 全绿；竖屏 B 口径不回归 | 待启动 |

> 规则：一行一个可独立验收的任务；「验收」列只写一两句可观察现象或关键断言；「状态」列只写简短结论 + 提交 hash。完整选择器 / 行号、阈值、用例与踩坑放表后「执行记录 / 技术落点」。

## 执行记录（紧凑）

> 每个任务完成后追加一小节：关键断言 + 异常 + 提交 hash；完整证据随档归档 `docs/archive/`（本地不入库），不堆进任务书。

```markdown
### P4-1 量化复现与问题定位（已完成，待提交）
- **探针**：`lab/p4-probe/probe.mjs`（本地试验台，不入库）；直接 import `layoutTab` / `layoutTabPair`，跑构造样本（单轨疏 4 四分 / 单轨密 8 八分 / 双轨密）+ 真实内置 GTM，三宽度 1200 / 760 / 360，提取每小节 cols、box 宽、natural 估算、列距、行宽利用率。
- **现状两条路径**：
  - 单轨 `layoutTrack`：`naturalWidthOf` 估自然宽 → `packedLinePlans` 贪心装箱 → 整行 natural 等比 scale 放大填满 tools（两端对齐，行利用率恒 100%）。
  - 双轨 `layoutTabPair`：不按 natural 装箱；`maxPerLine` = `hasStrum||densest≥6 ? 1 : min(measuresPerLine(width), floor(tools/(48×1.35×maxBeats)))`，小节均分进行，列宽按拍数（capacity/480）均分。
- **量化结论**：
  1. **估宽区分度不足**：`natural = pad(40) + cols×columnPitch`，pitch 为固定常量（max(13, 字号×0.62+3.5)）；实测疏 4 列 natural=92、密 8 列 natural=144。未计入两位数品数、和弦图、扫弦箭头、装饰音/rest/歌词、同列多弦双音。natural 偏小 → 装箱判断偏松。
  2. **装箱上限不按真实内容宽**：单轨贪心受偏小 natural 影响，真实 GTM 1200 宽一行塞 7 小节、box 压到 158、列距 14.8；双轨 `measuresPerLine` 纯按宽度分档（<600→1 / <1024→2 / ≥1024→3），1200 宽双轨密只放 2 小节（box 576、列距 67 偏宽），行内列宽按拍数均分、不看小节内符号多少。
  3. **孤行**：真实 GTM 1200 宽首行 7 小节、第 8 小节独占整行（box 1152、列距 158.9），长尾留白；行数均分在 natural 偏差下产生尾行孤行。
  4. **窄屏密排偏紧**：360 宽密排列距 13.9，刚够一位数字（一位数半宽约 5.2，列距阈值 ≈13.4），两位数品数不够。
- **改动面定位**：`naturalWidthOf` 改真实符号占用累加；`packedLinePlans` 与双轨 `maxPerLine` 按真实自然宽装箱、每行小节数随密度收放，`measuresPerLine` 宽度分档降为参考；双轨列宽在拍数均分上叠加自然宽权重；装箱分行避免尾行独占。rest 选带归 P4-4。
- **异常 / 未覆盖**：内置 GTM 偏疏，本机探针未覆盖用户库真实密排 GP 谱，密排极端样本留 P4-5 多谱回归；双轨 A/B 各成一行 system 是正常上下轨布局，非重复 bug。


### P4-2 真实列宽估宽（待启动）
- 关键断言：待填。
- 异常：无。

### P4-3 装箱分行重写（待启动）
- 关键断言：待填。
- 异常：无。

### P4-4 rest 动态垂直选带（待启动）
- 关键断言：待填。
- 异常：无。

### P4-5 多谱回归 + 门禁（待启动）
- 关键断言：待填。
- 异常：无。
```

## 已定口径

1. **边界**：只改引擎内部估宽 / 装箱 / 选带；外层容器限宽居中已随宽屏档收口，不回退、不重复调。
2. **竖屏口径不变**：不横滚、不拆行、保留一行多完整小节预读；P4 改动不得破坏竖屏 B 口径。
3. **方案冻结**：P4-1 量化定位后再冻结实现细节，不预设 pitch 替换值或每行小节数上限；横屏目标「一行 3–4 密集小节」为方向，具体以回归观感为准。
4. **验收**：独立 dev 包交本人真机验收；助手 ADB / 截图 / 自动化不算验收。

## 技术落点

> 以 `0.3.12` 为准，行号会漂移；本档进引擎布局逻辑，改动面以 P4-1 定位结论为准。

- **`gp-lite/engine/proto/tab-layout.js`**
  - `naturalWidthOf`（L364–373）：现 `cols × columnPitch` + pad；弱起小节 / 长音小节已有特判。
  - `packedLinePlans`（L375–392）：贪心装箱，`need > tools` 或 `line.length >= perLineMax` 换行。
  - 双轨 `maxPerLine`（L205–208）：`measuresPerLine(width)` 硬分档 + `tools/(48×1.35×maxBeats)` 压缩；`columnWidths` 按拍数均分（L217–229）。
  - 宽度常量：`measurePadLeft/Right`、`measureGap`（L356–358）、`columnPitch`（L359）；纵向 `laneGap=10` / `pairGap=18`（L243–244）。
  - 主入口 `layoutTabPair`（L150）；rest 事件列等距（L871–877）。
- **`gp-lite/engine/proto/layout.js`**：`measuresPerLine(width)`（L141–145）纯宽度分档上限。
- **`gp-lite/engine/pages/player.template.html`**：`currentWidth()` 行宽取值、双轨渲染调用处。
- **`gp-lite/engine/proto/tab-render-svg.js`**：列宽避让 / 符号绘制相关。
- **回归测试**：`sheet-b2.test.mjs`、`sheet-b5.test.mjs`、`sheet-e2e.test.mjs`、`tab-render-tuplet.test.mjs`、`tab-render-tie-dense.test.mjs`、`sheet-layout-spacing.test.mjs`；按改动面补密排估宽 / 分行用例。
- **规范同步**：`TAB_RENDER_SPEC.md` 列宽 / 装箱章节。
- **回归基线**：浏览器三视口（横 838×358 / 竖 393×873 / 窄 360×800）× 深 / 浅主题；门禁 `npm test`、`npm run check`；UI / 排版改动补本人真机复核。
