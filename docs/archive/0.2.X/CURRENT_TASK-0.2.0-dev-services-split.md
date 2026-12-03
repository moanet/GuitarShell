# 当前任务：js/services 按功能域拆分

> 起始稳定版本：`0.2.0` · 分支：`dev` · 状态：已完成（2026-12-01）

## 目标

把 `js/services/` 的 28 个文件按功能域拆为 `storage / audio / share / score / app / ui` 六个子目录，消除目录速览里“其余服务”兜底的边界模糊。只做目录与 import 搬迁，不改业务行为。

## 范围

- 移动服务文件，并更新 `js/main.js`、`js/components/*.js`、服务内部相对 import。
- 同步 `sw.js` 缓存清单、`scripts/check.mjs`、`scripts/build-www.mjs`、`gp-lite/bench/probe-v3-05.mjs`。
- 更新 `项目目录结构.txt`、`TASK.md` 的服务层边界说明、`CHANGELOG.md` 的 `[Unreleased]`。

## 非目标

- 不改业务逻辑、UI、函数边界或数据格式。
- 不升版本号、不构建 APK、不发 Release。
- 不动 Android 原生代码与 `android/app/src/main/assets/public/` 生成副本。

## 验收

- `npm run check` 通过，静态 import 与 SW 缓存清单无缺失。
- `npm run www` 构建通过。
- 至少跑 `gs_015`、`gs_028`、`gs_030` 三组浏览器冒烟。
- `git status` 只包含本批改动，`docs/history` 仍保持本地不入库。

## 验收结果

- `npm run check`：`v0.2.0，42 个 JS 文件，SW 缓存与版本一致`。
- `npm run www`：通过，生成 `gp-lite/player.html`、`gp-lite/editor.html` 与 `www/`。
- `gs_015`（360×900 / deep）：通过，云同步请求、取消、失败重试与空备份恢复均正常。
- `gs_028`（360×900 / deep）：全部断言通过，练习记录、筛选、趋势与日历正常。
- `gs_030`（360×900 / deep）：全部断言通过，全局外壳、设置抽屉与 Toast 正常。
- `项目目录结构.txt`、`README.md`、`TASK.md`、`CHANGELOG.md` 与 `docs/Standard/` 中的旧路径已同步；`docs/archive/`、`docs/history/` 保留历史原样。

## 风险

- 多层相对路径容易漏改，必须用静态 import 检查兜底。
- SW 缓存路径漏项会导致离线加载失败。
- `www` 重建会覆盖 `android` 生成副本，但该目录本来被忽略，不纳入提交。
