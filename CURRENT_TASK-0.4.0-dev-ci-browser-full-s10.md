# CURRENT_TASK-0.4.0-dev-ci-browser-full-s10

- **状态**：进行中（本地验证完成 17/17，待提交推 dev）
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
| S10-1 | 17 支全量审计 | P2 | 逐支跑一遍并记录 exit code / 首个失败点 | 每支都有一行结论（绿 / 红在哪步） | 已完成：3 红，14 绿 |
| S10-2 | 分类与修绿 | P2 | 现行 UI 相关修到绿；历史快照标 `legacy` 头注释并退出 CI 候选 | 有效集全绿；legacy 脚本头有失效版本与接管脚本 | 已完成：3 支修绿，无 legacy；全量复跑 17/17 |
| S10-3 | CI 分层 | P2 | `ci.yml` 加 `browser-full` matrix + artifact + 汇总，快速层保留 | 本地按 job 步骤模拟全跑通过；YAML 可解析 | 已完成：PyYAML 解析 3 jobs / 17 scripts |
| S10-4 | 文档 | P2 | `tests/browser/README.md` 更新覆盖表与 legacy 规则；`CURRENT_TASK.md` 记有效集 | 文档与实际脚本一致 | 已完成 |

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

**2026-12-26 审计（360×900 deep，本地 Edge）**

首轮 17 支：14 绿 / 3 红，单支耗时 2–20 秒。

| 脚本 | 首轮失败点 | 判定 | 修法 |
| --- | --- | --- | --- |
| gs_015 | `cloud.failure` 取 `.text` 得空，断言 `== "上传失败"` | 现行 UI，期望旧 | s7 把 `failure` 改成对象 → 取 `title：reason`；toast 与「已从云端恢复…」改用 `startswith`（实际已带原因与计划数） |
| gs_019 | `hasNative1` 找 `native-1.jpg` | 现行 UI，期望旧 | 卡片名已去扩展名 → 改找 `native-1` / `native-2` |
| gs_024 | 「排序为应用内下拉」`sortOpts.length === 3` | 现行 UI，期望旧 | 排序菜单已加「最近阅读」共 4 项 → 断言 `>= 3` |

判定：三支都在守现行 UI，只是期望落后一个版本，**没有需要标 `legacy` 的脚本**，因此全量层直接覆盖 17 支全集。

**收敛验证**

- 三支单独重跑：绿（gs_015 连修三处文案断言后转绿）。
- 全量复跑：**17/17 exit=0**（日志在 `%TEMP%\guitarshell\ci-audit\final-*.log`）。

**CI 分层**

- `ci.yml`：`on` 加 `workflow_dispatch`；`browser-smoke` 加 `if: pull_request || workflow_dispatch`，保留 3 支；新增 `browser-full`（`if: event != pull_request`）：17 支 matrix、`fail-fast: false`、每支 `Run <script>` 步骤写独立 log + exit 码 + `/tmp/gs_*.png` 截图、`Upload <script> artifacts`（`if: always()`）。
- `PyYAML` 解析：jobs = `static-checks / browser-smoke / browser-full`，matrix 17 项。
- `tests/browser/README.md` 新增「CI 分层」小节与本轮三处旧期望说明、`legacy` 规则。

**未验证 / 风险**

- 无 `GS_GH_TOKEN` 与 `gh` CLI，GitHub Actions 的真实运行结果我这边看不到；推 dev 后由 Actions 页面给出结论。本地按 job 步骤逐条对齐（Python 3.12 / websocket-client / Noto CJK / `GS_BROWSER` 探测 / 360×900 deep）已验证绿；Linux 与 Windows 的差异点主要是字体与路径，脚本本身用 `/tmp` 与相对 fixtures，已有 3 支在 CI 长期跑绿的先例。
- 副作用：为校验 YAML，本机 `pip install pyyaml`（仅本地工具，不进仓库、不进 package.json）。
- 临时目录 `%TEMP%\guitarshell\ci-audit\` 收尾删除。

