# CURRENT_TASK-待立项（0.4.0 已发布后）

- **状态**：**当前没有进行中的批次**。`0.4.0` 已于 2026-12-24 发布（tag `v0.4.0` → `1051743`）；此前两档任务书均已归档：练习计划 [CURRENT_TASK-0.3.14-dev-plan-s1](docs/archive/0.3.X/CURRENT_TASK-0.3.14-dev-plan-s1.md)、UI 体系收口 [CURRENT_TASK-0.3.14-dev-ui-system-s2](docs/archive/0.3.X/CURRENT_TASK-0.3.14-dev-ui-system-s2.md)。
- **基线**：正式版 `0.4.0` / `versionCode 166`（tag `v0.4.0`）；`package.json` = `0.4.0`。
- **下一步**：候选工作见 [TASK.md](TASK.md) §4「活跃待办」。你定方向后，我按维护规则 11/12/15 先落任务书、复述三句、等你放行再动手。

## 候选方向（仅备查，未立项，不含实施细节）

1. **其它七个组件的档位迁移**（建议第一顺位）：节拍器 / 调音器 / 记录 / 书架 / 设置 / 分享两组件，沿用 s2 已验证的角色类与 token 口径，每板块一批独立验收；同批带上 `plan.js` 14 处 `border-radius` 裸数值 token 化。
2. **0.4.x 主题色小专项**：深浅 `--primary` 色相同族化（s2 拍板 E① 顺延，无排期）。
3. **练习计划续做**：从 TASK §4.1 暂缓清单里挑（准备台排序 / 番茄钟 / 绑谱跳转 / 随手练选内容 / 计划导入导出等），逐条都有预留锚点。
4. **暂未解 bug 排查**：GP-lite 双轨播放指针仅在 Edge 复现的间歇丢线（排查档已存，不进当前排期）。
5. **发布工具链优化**：0.4.0 已完成第三次实战，暴露的待优化点见 [docs/plan/release-tooling-plan.md](docs/plan/release-tooling-plan.md) §7.5。

> 新批次开工时把本文件改写为对应任务书（H1 用 `CURRENT_TASK-<基线版本>-dev-<主题>-<分段号>`），本节候选方向随之作废或迁进任务表。
