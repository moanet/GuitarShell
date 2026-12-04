# CURRENT_TASK-0.2.4-dev-gp-layout-fixes

> 状态：M15 已随 0.2.4 发布（2026-12-04）
> 基线：`0.2.3` / `versionCode 144`（已发布）
> 目标版本：`0.2.4` / `versionCode 145`（已发布）
> 当前批次：`M15` 谱面排版回归
> 关联方案：[docs/GP_IMPORT v2.md](docs/GP_IMPORT%20v2.md)

> **发布授权硬门禁**：任何正式发布（改正式版本号、推 `main`、打 tag、建 Release）必须同时满足：用户当轮明确说“发布”、用户本人已对具体 APK 真机验收通过、版本冻结三项复述一致。助手自测不算验收；历史偏好不算授权。详见 `TASK.md` §6.1。

## 当前阶段

`0.2.4` 候选阶段用户反馈两处谱面问题：和弦指法图与三连音括号重叠；《一了白了》第 1 小节休止符的附点没有画出。

根因一：三连音括号固定在 `staffTop - 18`，占 `staffTop - 24` 到 `staffTop - 14`；和弦图行在 `staffTop - 14` 结束，`chordToStaffGap` 只有 14，括号因此压进指法图底部。修法是在“和弦图 + 三连音同时存在”时把 `chordToStaffGap` 从 14 加到 30，其他谱面行高不变。

根因二：休止符分支只生成 `kind.rest` 和 `duration`，没有把 Beat 的 `AugmentationDot` 写进 `modifiers`；时值已经按附点算对，图上却没有附点。修法是给 rest 写 `modifier.dotted`，`drawRests()` 在符号右侧画 `rest-dotted-mark`。

两项只动 GP-lite 解析与 SVG 渲染，不改音频、导入报告口径和版本号。已验证合成测试、360 宽真实样本和开发侧 `ca14b16` 真机；`0.2.4` 已按用户发布指令推送 `main` / tag 并创建 GitHub Release。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| --- | --- | --- | --- | --- |
| M15 | 和弦图 / 三连音重叠与休止附点 | P1 | 同时出现指法图与三连音时拉开行距；休止符读取附点并绘制，不改变时值 | 已随 0.2.4 发布 |

## 验收记录

- `gpif-mapping.test.mjs` 新增休止附点用例，`tab-render-tuplet.test.mjs` 新增指法图 / 三连音几何用例。
- 全量 38 个测试文件、`116/116` 通过；`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。
- 360 宽《一了白了》预览：第 1 小节休止符右侧出现附点；第 2、3 小节 `F7M` / `Em` / `Am` / `G` 与三连音括号分离，无 `NaN`。
- 0.2.4 正式包：`dist/GuitarShell-0.2.4.apk`，`5,119,533` 字节，SHA-256 `9EC759C5BD4C09F29CAF2CD2A7B6ECAAAF2C7CE47E05A69DA14A312B1AE91750`，已安装到 `ca14b16`，versionName `0.2.4` / versionCode `145`；GitHub Release ID `469158360`，asset ID `832156056`，tag 指向 `897e9d2`。
