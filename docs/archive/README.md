# 历史任务书与冻结专项

这里保存已完成的迭代任务书和已冻结的专项方案，只用于追溯当时的范围、验收和决策过程。

## 已冻结专项

- 2026-12-03：[GP_IMPORT-2026-12-03.md](0.2.X/GP_IMPORT-2026-12-03.md)：首版 GP 导入专项；随 `0.2.3` 发布，7.1 直接映射整体通过；和弦指法图的自动化专项断言作为测试覆盖缺口保留，不影响首版门禁。后续议题转入 [`GP_IMPORT v2.md`](../GP_IMPORT%20v2.md)。
- 2026-12-04：[GP_IMPORT v2.md](../GP_IMPORT%20v2.md)：GP 导入 v2（冻结于原路径，未移入 archive）；M1–M15 的可用性 / 解析 / 导入报告与已发布谱面收口；音频 A1–A6 转独立音频版本，M16/M17 转 v3。

## 历史任务书

- 2026-12-06：[CURRENT_TASK-0.2.4-dev-gp-pair-controls.md](0.2.X/CURRENT_TASK-0.2.4-dev-gp-pair-controls.md)：M20 双轨控制面板；同屏新增 `A/B 轨` 入口与底部抽屉，集中两轨 M/S、每轨音量与每轨音色；随 `v0.2.5` 发布。
- 2026-12-04：[CURRENT_TASK-0.2.4-dev-gp-layout-fixes.md](0.2.X/CURRENT_TASK-0.2.4-dev-gp-layout-fixes.md)：M15 和弦图 / 三连音重叠与休止附点；随 `v0.2.4` 发布；0.2.4 发布后未及时归档，本日补归档。
- 2026-12-04：[CURRENT_TASK-0.2.3-dev-gp-import-batch4.md](0.2.X/CURRENT_TASK-0.2.3-dev-gp-import-batch4.md)：第四批 M13 和弦指法图保真、M14 D.S. / D.C. / Coda / Fine；合并真机通过，随 `v0.2.4` 发布。
- 2026-12-03：[CURRENT_TASK-0.2.2-dev-gp-import-mapping-M9.md](0.2.X/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M9.md)：M9 收口 `v0.2.3`；`Accent` 位掩码、断音 / 切音、小节级 3/4 与 6/8、按小节节拍器、GP3–GP5 专用拒绝，正式版隐藏 Info，17 bars 样本归档并发布。
- 2026-12-03：[CURRENT_TASK-0.2.2-dev-gp-import-mapping-M6.md](0.2.X/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M6.md)：M6 导入报告；`parseGpif().report` 统一轨号 / 调弦 / capo / BPM / 拍号 / 小节数 / 首末 tick 与已映射 / 降级 / 忽略 / 不支持四类计数，Info 改为 `import_report`，全量 65/65。
- 2026-12-03：[CURRENT_TASK-0.2.2-dev-gp-import-mapping-M5.md](0.2.X/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M5.md)：M5 记号收口；休止符、附点 / 三连音、自然泛音、手掌闷音、切音与 3/4 / 6/8 视觉补证，新增 3 条测试并全量 64/64。
- 2026-12-03：[CURRENT_TASK-0.2.2-dev-gp-import-mapping-M4.md](0.2.X/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M4.md)：M4 重音；普通音符写 `modifier.accent`，扫弦箭头加粗，播放力度 1.25 / 1 接入 `createToneNote()`，真实样本 12 个重音扫弦与 3 条新测。
- 2026-12-03：[CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md](0.2.X/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M3.md)：M3 歌词；确认 Beat 级 `<Lyrics><Line>` 并写入 `measure.lyrics`，真实样本 A/B/C/D、播放器截图与 3 条新测。
- 2026-12-03：[CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md](0.2.X/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M2.md)：M2 扫弦；确认 `Brush/Direction` 并落 `kind.strum`，真实样本 32 扫弦、音频不重复拨弦、360×900 截图与 3 条新测。
- 2026-12-03：[CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md](0.2.X/CURRENT_TASK-0.2.2-dev-gp-import-mapping-M1.md)：M1 直接映射矩阵证据；新增 4 条映射测试与真实样本统计，扫弦 / 歌词 / 重音 / 切音仍缺实现。
- 2026-12-03：[CURRENT_TASK-0.2.2-dev-gp-import.md](0.2.X/CURRENT_TASK-0.2.2-dev-gp-import.md)：GP 导入解析、导入链路与 S5 技巧发声；整体验收未通过，转直接映射验收档。
- 2026-12-02：[CURRENT_TASK-0.2.1-dev-reader-zen-volume.md](0.2.X/CURRENT_TASK-0.2.1-dev-reader-zen-volume.md)：禅定顶栏固定 + GP-lite 音量焦点环，真机通过。
- 当前标准与发布规则在 [`docs/Standard/`](../Standard/)。
- 当前阶段任务表是 [`CURRENT_TASK.md`](../../CURRENT_TASK.md)；执行期间文件名保持不变，文件内 H1 写 `CURRENT_TASK-<起始稳定版本>-dev-<主题>`，阶段完成归档时再重命名为同名 `.md`；分段任务可在文件名与 H1 末尾加 `-Mx`。
- 任务书里的 `docs/UI_DESIGN_SPEC.md`、`docs/VERSIONING.md` 等旧路径按当时目录记录，可能不再可点；不要按旧路径找当前标准。
