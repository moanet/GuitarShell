# CURRENT_TASK（阶段：整改剩余 R7–R10）

> 流程：维护规则 11 / 12 / 15。本文件是阶段入口，也是唯一的任务书文件（根目录不出现第二个 `CURRENT_TASK-*`）。本阶段含 4 个批次，**一次只做一件**；每批完成时把该批记录整理成 `docs/archive/0.4.X/CURRENT_TASK-0.4.0-dev-<主题>-<项号>.md`，本文件对应行标完成、继续持有未做的批次；4 批全完再重建空闲入口。
> 状态（2026-12-26）：**阶段任务表已落盘，未开工**；等你看过本文件后逐批执行。
> 基线：`0.4.0` / `versionCode 166`，dev 头 `f0666f0`；`npm test` 311、`check` 0 违规。
> 不含：**R1**（协议待定）、**R5.2**（已搁置，口径 <10 MB 才留 `.prev`）。

## 阶段任务表

| 批次 | 任务 | 代码落点（实测行数 / 现状） | 改法 | 验收（可观察） | 状态 |
| --- | --- | --- | --- | --- | --- |
| `R9` | CHANGELOG 拆分 + ISSUE_TEMPLATE / CONTRIBUTING | `CHANGELOG.md`（2505 行）；`.github/`；根目录 | 0.1–0.3 的历史段按大版本拆成入库的 `changelog/CHANGELOG-0.1~0.3.md`，主文件只留 `[Unreleased]` + 0.4.x 段 + 版本索引；加最小 Issue 模板与 `CONTRIBUTING.md` | 主文件只剩未发布段、0.4.x 与索引；每个旧版本条目在拆分文件里能查到；`.github/ISSUE_TEMPLATE/*.yml` 结构合法 | 未开工 |
| `R10` | 练习记录导出 CSV + 弹层 aria | `js/components/practice-log.js`（734 行）；通用弹层 | 记录页加「导出 CSV」入口，UTF-8 BOM（Excel 直开不乱码），字段按现有记录模型；弹层补 `role="dialog"` / `aria-modal` / `aria-labelledby`、初始焦点、Esc 收起、关闭后焦点归位 | 导出的行数 = 页面记录条数、表头字段对得上；键盘 Tab 在弹层内闭环，关闭后焦点回到触发按钮 | 未开工 |
| `R7` | 拆分超大组件 | `js/components/sheet-reader.js`（4062 行）、`metronome.js`（2589 行） | 三步分开做：①CSS 模板串 → `js/components/styles/*-styles.js`，纯函数 → `js/services/score/`；②手势 / 页段拆分 / 页级书签拆成 `reader-gestures.js`、`reader-split.js`、`reader-bookmarks.js`，组件类只留渲染与绑定；③`metronome.js` 样式 + 调度 / 拍点计算进 `js/services/audio/` | 拆分前后 `check` / `test` / 四组回归全绿且行为零变化；`sheet-reader.js` 行数显著下降（目标 < 1500，按 `docs/plan/component-split-plan.md`）；无循环引用 | 未开工 |
| `R8` | 记录级合并同步 | `js/services/storage/db.js`（`DB_VERSION = 6`）、`js/components/cloud-sync.js`、`js/services/storage/backup.js` | 先 DB v7 给 `logs` / `scores` 补稳定 `uid` 并迁移；再写幂等合并纯函数（并集、同键取 `updatedAt` 较大）；同步面板加「合并同步」模式，保留「上传备份 / 覆盖本地」兜底 | 两台设备各加一条记录，合并后两边都有；重复合并结果不变；冲突条目按时间取值可解释 | 未开工 |

## 执行顺序与理由

1. **R9 先做**：纯文档、零代码风险；顺手把 2505 行的 CHANGELOG 收口，后面三批写条目也轻松。
2. **R10 第二**：改动面小、验收现象清楚；同时修掉弹层 aria，避免 R7 拆组件时再碰同一批代码。
3. **R7 第三**：纯重构、零行为变化，但搬移量最大（4062 + 2589 行），单独一批跑全量回归再确认。
4. **R8 最后**：唯一要动 DB 版本和同步语义，风险最高，前三批收口后再单独做，出问题好回滚。

## 开工前要你拍板的点（到对应批次再问，不提前动手）

- **R8 删除语义**：合并时本机删掉的记录、云端还在，合并后会不会"复活"？①不做删除合并（只增改）②记墓碑 ③删除也靠整包覆盖、合并只做加法。我倾向 ①，执行到 R8 时确认。
- **R10 导出范围**：先只做练习记录（logs）；内容库、计划要不要一起导出，等 CSV 跑通再说。
- **R7 拆分粒度**：`< 1500 行` 是规划里的建议值，要更细（如 `< 1000`）请提前说。

## 回归与发布口径（本阶段统一）

- 每批顺序：`npm run check` → `npm test` → `npm run regress:ui`（深浅两组 × 360×900 + 320×720，不允许四抽一）。
- R7、R8 触及共享底座 / DB 版本，按"大改"口径跑全量；R9 无代码只跑 `check`；R10 跑全量并手测导出。
- 不 bump 正式版本号、不推 `main`、不打 tag、不出 APK；`package.json` 保持 `0.4.0`，直到你说「发布」并本人真机验收（TASK §6.1）。

## 各批边界

- **R9**：只动 `CHANGELOG.md`、新建 `changelog/` 与 `.github/ISSUE_TEMPLATE/`、`CONTRIBUTING.md`；不删任何历史内容（搬移不删除），不改 CI。
- **R10**：只动 `practice-log.js` 与通用弹层；导出失败要有一句可读提示；不改记录数据结构、不改分享卡。
- **R7**：只搬移与分文件，不改函数签名、选择器、数值、`adoptedStyleSheets` 顺序；不新增 token；不动 `index.html` 的 section 结构。
- **R8**：不引入自动同步 / 后台任务 / 新协议（仍 WebDAV）；不改「本地优先、不默认上传」底线；DB v7 必须旧库可读、迁移可重入。

## 明确不动

`gp-lite/**`、`android/**`、`scripts/release-finalize.mjs`、`scripts/release-publish.mjs`、`docs/**`（只读；R9 拆出的历史段放入库的 `changelog/`，放 `docs/` 会丢）。不改色值、不动跳转逻辑。

## 执行记录

（每批完成后回填：提交 hash、门禁与回归结果、实际改动与计划偏差、归档文件名。）
