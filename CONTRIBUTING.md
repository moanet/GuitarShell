# 参与与协作

> 本仓库是个人非商用项目，单人维护。下面只写「怎么改、怎么验、怎么发」的固定动作；设计口径与红线以 [TASK.md](TASK.md) 为准，这里不复述。

## 分支

- `dev`：日常开发，所有改动先落这里。
- `main`：只承载已发布/可发布的提交，不直接推。
- 正式版靠 ff 合 `dev` → `main`，发版流程见 [TASK.md](TASK.md) §6 与 `docs/Standard/VERSIONING.md`。

## 改代码的固定流程

1. 动代码前先把这一步写进 [CURRENT_TASK.md](CURRENT_TASK.md)（目标、边界、代码落点、验收标准），根目录只保留这一份任务书。
2. 一次只做一件可独立验收的事，不顺手扩展范围。
3. 提交前依次跑：`npm run check` → `npm test`；触及布局 / token / 手势 / 数据同步时再加 `npm run regress:ui`。
4. 同批把改动写进 [CHANGELOG.md](CHANGELOG.md) 的 `[Unreleased]`，不等到发版补账。
5. 推 `dev` 后确认 CI 绿（`static-checks` + `browser-full`）。

## 不要做的事

- 不手改版本号：用 `npm run bump -- <x.y.z> [--code N]`，一次改齐 `package.json` / `version.js` / `sw.js` / `build.gradle`。
- 不主动改正式版本号、不打 tag、不建 Release、不构建正式 APK —— 只在当轮明确指令下做。
- 不按进程名杀共用进程（浏览器验证只结束自己启动的实例，记 PID 收尾）。
- 临时文件与截图只放 `D:\guitarshell-tmp\<任务名>\`（不落 `%TEMP%`，会撑大用户 profile 拖慢开机登录），不落进仓库。

## 提交信息

- 一行说清改了什么：`fix(test): …` / `docs: …` / `feat(plan): …`。
- 一个提交只做一件事；文档与代码同批时优先拆成两个提交。

## Issue

- 提问题走 Issue 模板（版本、平台、复现步骤、实际 / 期望结果）。
- 能自己改的直接改并说明验证方式，不必先开 Issue。
