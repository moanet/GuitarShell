# CURRENT_TASK-0.4.0-dev-version-cache-s9

- **状态**：进行中（开工中，提交推送后回填状态）
- **基线**：`0.4.0` / `versionCode 166`；`dev` 头 `2331a1d`（s8 已推 dev）。
- **目标版本**：不动。本档只改工具链，`package.json` 保持 `0.4.0`。
- **上一档**：s8「诊断日志 + services 单测剩余」[CURRENT_TASK-0.4.0-dev-diag-logs-s8.md](CURRENT_TASK-0.4.0-dev-diag-logs-s8.md)。
- **本档由来**：P2 第 1 项 R3（版本号五处 + SW 缓存键自动化）。2026-12-25 因版本未升、缓存键没改而手改 `-r27`→`-r28`；s6/s7/r38 又出现「只改注释没升键」，真机可能一直在吃旧缓存，必须换掉这套靠记性的机制。
- **规划原件**：[version-ci-tooling-plan.md](docs/plan/version-ci-tooling-plan.md) §1（本地不入库）。

## 本档范围

做：

1. 版本号五处一次改齐：`package.json` / `js/services/app/version.js` / `sw.js` / `android/app/build.gradle`（名称 + code）/ `README.md` 徽标。
2. SW 缓存键改为「`APP_VERSION` + 内容哈希」：按 `sw.js` 里 `ASSETS_TO_CACHE` 的实际文件内容算 sha256，取 8 位，删除手写 `rNN` 与 30+ 行注释链。
3. `check` 自动回填缓存键并禁止手写 `rNN` 回流。
4. 浏览器实测：新缓存名生效、受控页面可离线打开。

不做：不改发版闸口（当轮指令 + 本人真机验收）；不动 `release-finalize.mjs` / `release-publish.mjs` / `build-apk.mjs` 的判定逻辑；不 bump 版本号、不打 tag、不推 main；不动 `BUILD_STAMP` / `BACKUP_SCHEMA` 语义。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S9-1 | 缓存哈希模块 | P2 | 新增 `scripts/cache-hash.mjs`：解析 `ASSETS_TO_CACHE`、按路径排序算 sha256、输出 `hXXXXXXXX`；只覆盖清单内文件，不含 `sw.js` 自身（避免自指） | 清单漏文件 / 路径不存在要报错；同内容两次算同值 | 已完成 |
| S9-2 | SW 换键 | P2 | `sw.js` 改为 `CACHE_NAME = 'guitar-shell-v' + APP_VERSION + '-' + CACHE_HASH`，删 r3–r38 注释链 | 源码无 `rNN` 残留；`www` 复制后键一致 | 已完成 |
| S9-3 | check 自动回填 | P2 | `check.mjs` 调用 `syncCacheHash()`：不一致就写回并打印 `旧 → 新`；出现手写 `rNN` 直接 fail | 改 `css/layout.css` 一个字符后跑 `npm run check`，键自动变化 | 已完成 |
| S9-4 | 版本号一键 bump | P2 | 新增 `scripts/bump-version.mjs <x.y.z> [--code N] [--dry]`：五处同步 + 回填哈希 + 跑 check | `--dry` 列出六条改动；实跑后 `check` 通过 | 已完成 |
| S9-5 | 浏览器实测 | P2 | 独立 headless Edge 加载页面，读 `caches.keys()` 与 `registration.active.state` | 缓存名含 `-hXXXXXXXX`；安装完成后断网仍能打开根路径 | 进行中 |

## 技术落点

- `scripts/cache-hash.mjs`：`parseAssetList` / `cacheAssetPaths` / `computeCacheHash` / `syncCacheHash`。
- `scripts/check.mjs`：版本校验之后调 `syncCacheHash(root)`，把结果打进输出行。
- `sw.js`：`CACHE_HASH` 常量 + 说明注释；`ASSETS_TO_CACHE` 清单本身不动。
- `scripts/bump-version.mjs`：正则定位五处，`README` 同时换徽标与 alt 文案。

## 边界

- 哈希只读清单文件，不读 `gp-lite/` 之外的临时产物；`www/` 是构建副本，不参与哈希。
- 不改 `check` 其它规则（色值 / 基线 / 控件尺寸），不改样式门禁口径。
- 不改 `check-workspace.mjs` 的 dist / docs 规则。

## 明确不动（本档一行不改）

`scripts/release-finalize.mjs`、`scripts/release-publish.mjs`、`scripts/build-apk.mjs`、`android/**`（除 bump 脚本按参数写入的两行版本号）、`js/**` 与 `css/**` 业务代码、`gp-lite/**`。

## 回归与发布口径

- 本档不动 UI 与业务代码，只改工具链：`npm run check` + `npm test` 必须绿；不改缓存清单 → 其余组件回归不必全跑，浏览器只做 S9-5 一条。
- 不构建 APK；不改版本号；不推 main。

## 执行记录

**2026-12-26 施工**

1. `scripts/cache-hash.mjs`：`parseAssetList`（只认 `'./xxx',` 整行条目，注释掉的 `./assets/tuner-ding.mp3` 不参与）/ `cacheAssetPaths`（`./` 映射 `index.html`、去重排序、非文件或缺失直接报错）/ `computeCacheHash`（sha256 前 8 位，前缀 `h`）/ `syncCacheHash`（读取 `CACHE_HASH` → 实算 → 不一致就写回源 `sw.js`）。
2. `sw.js`：头部由 `-r38` 手写后缀改为 `CACHE_HASH` 常量 + `CACHE_NAME = 'guitar-shell-v' + APP_VERSION + '-' + CACHE_HASH`；r3–r38 的 30 余行注释链整段删除（历史留在 CHANGELOG 与任务书）。`ASSETS_TO_CACHE` 清单本身未动。
3. `scripts/check.mjs`：版本校验后调用 `syncCacheHash(root)`，变化时打印 `旧 → 新（N 个缓存文件）`；`CACHE_NAME` 若仍含 `'-r42'` 形态的写死后缀直接 fail。
4. `scripts/bump-version.mjs` + `package.json` 的 `npm run bump`：五处正则替换（`README` 同时换 `version-x.y.z-` 徽标与 `当前版本 x.y.z` alt 文案），`versionCode` 缺省 +1，`--back`… 见用法：`--dry` 只报改动、`--code N` 指定 code；结束回填哈希并 `execFileSync` 跑 check。
5. 缓存键实测：首次 check 把 `h00000000` 回填成 `hfc4a76e9`（75 个清单文件参与哈希）；往 `css/layout.css` 追加一行注释 → 变成 `h60fc8ef2`，删掉后回落到 `hfc4a76e9`（同内容同值，可复现）。

**门禁与实测**

- `npm run check`：三规则全 0；`55 个 JS 文件`；键 `hfc4a76e9`。
- `npm test`：311/311（本档未动业务代码）。
- `bump --dry 0.4.1 --code 167`：正确列出六条改动（package / version.js / sw.js / baseVersionName / baseVersionCode 166→167 / README 徽标），未落盘。
- 浏览器实测（独立 headless Edge + 新 profile，CDP）：`registration.active.state=activated`、`controller=true`、`caches.keys()` 唯一值 `guitar-shell-v0.4.0-hfc4a76e9`、缓存条目 77（75 文件 + `./` 与 `./index.html` 两个别名键）、`./index.html` 与 `./js/main.js` 均命中缓存；按 PID 树结束实例，未碰用户浏览器。

收尾：`%TEMP%\guitarshell\r3\` 与 `r3-edge\` 已删。

