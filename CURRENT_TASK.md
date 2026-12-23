# CURRENT_TASK-0.3.13-dev-ui-tightening

- **状态**：进行中（2026-12-23 开工）。UI 收敛专项按 S 批次落地 dev；本批**不切版本号**，随下一正式版带出。
- **基线**：`0.3.13` / `versionCode 164`（2026-12-18 已发布，tag `v0.3.13`）；dev 头部含 GP-lite 收尾小修（响度 0.25 / 节拍器音量联动 / 双轨默认同显 / 深色暖黑纸），未发版。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.13-dev-gp-lite-polish.md](docs/archive/0.3.X/CURRENT_TASK-0.3.13-dev-gp-lite-polish.md)（GP-lite 收尾小修，已收口）。
- **依据**：[docs/plan/ui-tightening-plan.md](docs/plan/ui-tightening-plan.md)（本地不入库，2026-12-22 拍板 T-01～T-07）、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/palette/token-spec.md](docs/Standard/palette/token-spec.md)、[TASK.md](TASK.md) §4 UI 收敛专项条；对比板 `lab/ui-tightening-board/`。
- **口径边界**：暖白 + 陶土/琥珀**色相不动**；只收紧主色面积、次级控件归一中性语言、修工艺瑕疵。H-1～H-5 不纳入本轮。

## 阶段任务

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S1 | 柱图零值与当前柱（T-01/T-02） | P0 | 0 分钟不画柱身；今日柱改深暖橙 | 0 分钟列无柱身无 0 字；今日柱 `#9E3A14`、普通柱橙不变；深色 token 不动 | 已完成（`ca8af20`） |
| S2 | 分组与操作按钮（T-03/T-04） | P0 | 范围组退中性选中；删除退弱按钮 | 同屏只一组实心；删除按钮无粉底、热区 ≥44px、仍常驻 | 已完成（`ca8af20`） |
| S3 | 乐谱标题与统计数字（T-05/T-06） | P0 | 后缀剥到 meta；数字回归深灰 | 标题不拆 `.pdf/.gpx`、两行省略；统计值深灰加粗，整页最多一处暖色关键值 | 已完成（`ca8af20`） |
| S4 | 次级标签与徽章（T-07） | P1 | 标签/徽章/分享按钮归一中性 | `#标签` 徽章中性胶囊；分享按钮中性底边；仅选中项用主色浅底 | 已完成（`ca8af20`） |
| S5 | 文档同步与回归收口 | P1 | UI_DESIGN_SPEC 与门禁 | 规范补收敛口径；`npm test` / `check` / `regress:ui` 通过；三视口无回退 | 已完成（规范同步见本轮 docs 提交） |

## 已定口径（plan 中「开工再定」项）

1. **T-02**：当前柱只换色（`--chart-current` 浅色改 `#9E3A14`），不加顶部标记 —— 窄柱 / 小值柱加标记会拥挤。
2. **T-04**：弱按钮**常驻**，不做菜单收纳 / 左滑露出 —— 列表项左滑与现有 sheet-swipe 手势语义冲突。
3. **T-05**：卡片视图保留**两行** clamp，`word-break` 改 `normal`，仅超长单词 `overflow-wrap: break-word` 兜底；list / grid-sm 仍单行省略。
4. **T-06**：练习页唯一暖色关键值定为「今天」折叠头的打卡摘要（`form-peek b`）；趋势统计行、练习榜分钟、记录详情、设置用量、书架徽章全部回归深灰 / 中性。
5. **T-07**：选中态用**主色浅底**；`#标签` 徽章、自动徽章、分享按钮统一中性底 + 中性边 + `txt-soft` 字。

## 执行记录

### S1 柱图零值与当前柱（T-01/T-02）
- 代码：`js/components/practice-log.js` `svgBars` 改为 `it.value > 0` 才渲染 rect（零值只留 tooltip「没有记录」，不画柱身、不标 0）；`css/layout.css` 浅色 `--chart-current` 由 `#2B2722` 改 `#9E3A14`（深色 `--chart-current:#F6EFE1` 与 `--chart-bar` 不动）。
- 断言：柱身最小 2px 兜底只作用于正值；零值列宽仍占位（保持 X 轴节奏），轴标签照常显示。

### S2 分组与操作按钮（T-03/T-04）
- 代码：`#segBtns` 加 `class="seg neutral"`，新增 `.seg.neutral .seg-btn.active { background: var(--surface-active); color: var(--heading); }`；`.btn-del` 改透明弱文字按钮（`min-width/height:44px`、`danger-text` 700、12px、`margin-left:8px`，`:active` 淡危险底 8%）。
- 断言：趋势/日历仍实心主色，近 7 天/近 12 月选中为中性浅底 + 深色粗体；删除按钮常驻、无粉底、44px 热区。

### S3 乐谱标题与统计数字（T-05/T-06）
- 代码：`sheet-reader.js` 新增 `scoreTitleOf()`（按 `fileExtension` 剥尾缀，原名保留在 `title`），卡片标题改用剥后缀文案；`.score-name` 断词 `break-word` → `normal` + `overflow-wrap: break-word`；`practice-log.js` `.stats-line .stat-val`/`.top-min` → `txt-soft`、`.log-detail span` 由暖色 700 改 `muted` 600；`settings.js` `.fold-value b` → `heading`。
- 断言：唯一保留暖色的关键值是 `form-peek b`（今天打卡摘要）；list / grid-sm 标题仍单行省略。

### S4 次级标签与徽章（T-07）
- 代码：`practice-log.js` `.share-btn` 改 `line-strong` 边 + `surface-raised` 底 + `txt-soft` 字（`:active` 用 `surface-active`）、`.auto-badge` 改 `surface-sunken` + `txt-soft`；`sheet-reader.js` `.tag-badge` / `.card-tag` 改 `line-strong` 边 + `surface-sunken` 底 + `txt-soft` 字；`.tag-chip.active`（主色浅底 20%）与 `.day-chip` 保持选中态语义不变。
- 断言：书架卡片标签、自动徽章、分享按钮均中性；只有标签筛选真正选中项仍用主色浅底。

### 门禁（本批）
- `npm test` 276/276；`npm run check` 通过（v0.3.13、47 个 JS、硬编码色值 0）；`npm run regress:ui` 0 failure / 0 runtime-error（360×900 深浅×四 Tab + 三弹层、320×720 深浅×四 Tab）。
- 待真机复核：柱图零值列观感、删除按钮触控、卡片标题两行截断、统计行暖色收敛。
