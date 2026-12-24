# AGENTS.md — GuitarShell AI 助手启动指令

> 本文不是规范，规范以 TASK.md 与 CURRENT_TASK.md 为准；这里只放指针、红线与当前状态，不复述规范内容。

## 一、每次对话开始先做这几步

1. 读 TASK.md §9 用户协作约定、§6.1 发布授权硬门禁、§8 避坑指南、§1 长期边界。
2. 读 CURRENT_TASK.md 的阶段任务表、「边界」、「明确不动」清单。
3. 按固定三句模板复述（每句对应一份文档，冲突以文档为准）：
   - 本批目标 → CURRENT_TASK.md 阶段任务表；
   - 本批不能碰的文件 → CURRENT_TASK.md「边界」与「明确不动」；
   - 验收停在哪一步 → CURRENT_TASK.md「回归与发布口径」+ TASK.md §6.1。
4. 等我确认后再动手；我不发话，不改代码、不提交、不打包。
5. 第 1–3 步是自动启动步骤，读完直接复述，不需要先问我；复述完再等我确认是否动手。

## 二、绝对不做

- 不主动发版：改正式版本号、推 main、打 tag、建 Release，一律等我当轮明确指令 + 我本人真机验收（TASK.md §6.1）。
- 不把门禁全绿 / npm test 通过 / 助手装机截图 / ADB 自检当成真机验收，真机验收只由我本人给出（TASK.md §6.1 第 2 条）。
- 不改 CURRENT_TASK.md「明确不动」清单里的文件；清单以文档为准，本文件不复制（CURRENT_TASK.md「明确不动」）。
- 不一次做多个改动：一批只做一件可独立验收的事，做完停下等我复核（TASK.md 维护规则 11）。
- 临时文件只放 `%TEMP%\guitarshell\<任务名>\`，任务结束整目录删除；不落项目目录、不进 dist/（TASK.md 维护规则 16）。
- 不顺手扩展范围：不改色值、不迁其它组件、不重建原生控件、不动数据契约与跳转逻辑（CURRENT_TASK.md「边界」）。
- 未经我当轮指令，不删已有 tag / Release / 远端分支，不覆盖已发布资产（TASK.md §6.1）。

## 三、改动口径（仅本批有效，换批以 CURRENT_TASK.md 为准）

- 走 dev 分支；每个阶段性任务完成立即推 dev，不攒批量（TASK.md §9 第 3 条）。
- 回归：本批触及 token 与 base-sheet，必须深浅两组 × 360×900 + 320×720 全跑，不允许四抽一（CURRENT_TASK.md「回归与发布口径」）。
- 顺序：`node scripts/check.mjs` → `npm test` → `node scripts/regress-ui-cdp.mjs`。
- 不主动出 APK，只在我说「出包」时构建；未过真机验收前 `package.json` 保持 `0.3.14`，dev 包 `versionName` 带 `-dev.<时间>`（CURRENT_TASK.md「回归与发布口径」）。

## 四、当前状态

- 停在 0.4.0 收尾后：s2「UI 体系收口」U1–U18 已经你本人真机验收全部通过并归档（`docs/archive/0.3.X/CURRENT_TASK-0.3.14-dev-ui-system-s2.md`）；`CURRENT_TASK.md` 现为「待立项」占位，**当前没有进行中的批次**。
- `0.4.0`（练习计划 M1–M9 + UI 收口 U1–U18）已全部在 dev、**未发版**：`package.json` 仍 `0.3.14`，版本号 / `versionCode` / main / tag / Release 等你说「发布」才动。
- 下一批方向待你拍板（候选见 `CURRENT_TASK.md`「候选方向」与 `TASK.md` §4）；批到你定后先落任务书、我复述三句、等你放行再动手。
