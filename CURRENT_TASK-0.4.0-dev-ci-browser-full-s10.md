# CURRENT_TASK-0.4.0-dev-ci-browser-full-s10

- **状态**：未开工（任务书已落，开始审计后回填执行记录）
- **基线**：`0.4.0` / `versionCode 166`；dev 头 = s9 提交（`CURRENT_TASK-0.4.0-dev-version-cache-s9.md`）。
- **目标版本**：不动。
- **上一档**：s9「版本号与 SW 缓存键自动化」。
- **本档由来**：P2 第 2 项 R2。CI 现在只跑 `gs_028 / gs_030 / gs_032` 三支；`tests/browser/` 实有 17 支，多数是历史快照（2026-12-25 曾一次修掉 6 支对 0.4.0 已失效的期望），直接全量上 CI 会先红一片，所以要「先收敛、后扩面」。
- **规划原件**：[version-ci-tooling-plan.md](docs/plan/version-ci-tooling-plan.md) §2（本地不入库）。

## 本档范围

做（阶段一，先收敛）：

1. 本地按 CI 口径把 17 支脚本全部跑一遍（`GS_WIDTH=360 GS_HEIGHT=900 GS_THEME=deep`），记录每支 exit code 与首个失败断言。
2. 按「还在守现行 UI」与「只是旧版本快照」分两类：前者修到绿；后者在文件头加 `# legacy:` 说明（哪一版起失效、由哪支脚本接管）并从 CI 候选剔除，**文件保留不删**。
3. 写出「当前有效集」清单，落进 `tests/browser/README.md` 与 `CURRENT_TASK.md`。

做（阶段二，再扩面）：

4. `.github/workflows/ci.yml` 保持 PR / push 快速层 `gs_028 / gs_030 / gs_032`；新增 `browser-full` job：`strategy.matrix` 覆盖有效集、`fail-fast: false`、每脚本独立日志与 exit 文件、末尾汇总 `overall`；触发为 push 到 `main` / `dev` + `workflow_dispatch`。
5. artifact 上传全部脚本日志与 `/tmp/gs_*.png` 截图，不再写死三支。

不做：不删任何脚本；不改业务代码去迁就旧断言（旧断言失真就标 legacy）；不改本地「四抽一」回归口径（CI 扩面 ≠ 发版前必须全量）；不动 `scripts/regress-ui-cdp.mjs`。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S10-1 | 17 支全量审计 | P2 | 逐支跑一遍并记录 exit code / 首个失败点 | 每支都有一行结论（绿 / 红在哪步） | 未开工 |
| S10-2 | 分类与修绿 | P2 | 现行 UI 相关修到绿；历史快照标 `legacy` 头注释并退出 CI 候选 | 有效集全绿；legacy 脚本头有失效版本与接管脚本 | 未开工 |
| S10-3 | CI 分层 | P2 | `ci.yml` 加 `browser-full` matrix + artifact + 汇总，快速层保留 | 本地按 job 步骤模拟全跑通过；YAML 可解析 | 未开工 |
| S10-4 | 文档 | P2 | `tests/browser/README.md` 更新覆盖表与 legacy 规则；`CURRENT_TASK.md` 记有效集 | 文档与实际脚本一致 | 未开工 |

## 技术落点

- `tests/browser/gs_*.py`：只在断言 / 期望层修正，或在文件头加 `# legacy:`；不改 fixtures 语义。
- `.github/workflows/ci.yml`：`browser-full` job 的 matrix 用 `script: [gs_028, gs_029, ...]`，`if: always()` 上传 artifact，`overall` 汇总决定 job 结论。
- `tests/browser/README.md`：「当前覆盖」补有效集 / legacy 两栏。

## 边界

- 审计产物只放 `%TEMP%\guitarshell\ci-audit\`，任务结束整目录删。
- 每支脚本用独立 profile + 独立 CDP 端口（脚本自带），收尾不按进程名通杀浏览器。
- 不改 `gs_*` 的 CDP 端口分配与静态服务自动拉起逻辑。

## 明确不动（本档一行不改）

`js/**`、`css/**`、`gp-lite/**`、`android/**`、`scripts/regress-ui-cdp.mjs`、`scripts/check.mjs`、`sw.js`。

## 回归与发布口径

- 本档不改业务代码与样式：`npm run check` + `npm test` 只需保持绿，不做 UI 四组回归。
- CI 扩面后，PR 快速层仍需在 3 支冒烟内给出结论；发版门禁口径不变。
- 不构建 APK、不改版本号、不推 main。

## 执行记录

（待审计后回填）
