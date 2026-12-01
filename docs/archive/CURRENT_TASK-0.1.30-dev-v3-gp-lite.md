# CURRENT_TASK — 0.2.0 发布收口

> 状态：GP-lite V3 已完成并冻结，源码已从 `lab/gp-lite/` 迁入正式目录 `gp-lite/`；`0.2.0` 已构建、真机验收并发布。发布时 `main` / `dev` 同在 `7689178`；发布后文档整理提交 `753506e` 已同步两端。tag `v0.2.0` 指向构建提交 `4a94c2d`。
>
> 基线：上一正式版 `0.1.30` / `versionCode 140`；本版 `0.2.0` / `versionCode 141`。
>
> 构建提交：`4a94c2d`（版本提交 `62540c7` 之后仅测试与文档适配）。APK：`dist/GuitarShell-0.2.0.apk`，4,857,060 字节，SHA-256 `83594AA605588F2071EA6AF22CBE4ADA782C59EA701343BE1634EC841B8BB7BE`。
>
> Release：`v0.2.0`，ID `464439176`，asset `GuitarShell-0.2.0.apk`（asset ID `816369103`），2026-12-01 发布；https://github.com/moanet/GuitarShell/releases/tag/v0.2.0

## 1. 本版目标

把 GP-lite 从实验模块转为正式功能，并让正式包真正内置、可离线：

- `gp-lite/` 是唯一源码位置，`lab/` 只保留后续实验规则，不再放产品代码。
- `npm run www` / `npm run apk:release` 都生成并复制 `gp-lite/player.html`、`gp-lite/editor.html` 到 `www/gp-lite/`。
- `sw.js` 缓存 `./gp-lite/player.html`、`./gp-lite/editor.html`，正式包断网可打开练习。
- 书架 `.gtm` / `.cho` 卡片指向 `gp-lite/player.html`，不再出现 `www/lab`。
- 版本、CHANGELOG、README、任务书、发布说明统一到 `0.2.0`。

## 2. 版本与范围边界

| 项 | 值 |
| --- | --- |
| 版本号 | `0.2.0` |
| versionCode | `141` |
| 变更基线 | `0.1.30` 的用户可见状态 |
| 不包含 | dev 中间态的入口撤销、`.cho` Key / 重复标题等内部修复、lab 内部迁移细节 |
| 不新增 | 一级入口、第二曲库、App 内编辑 / 保存、PDF / 图片 OMR、完整移调、V2-05 ChordPro 转 `.gtm` |

Release notes 只写「新增 / 变更」；没有内容的「修复」段省略。标题只用 `v0.2.0`。

## 3. 已完成

- [x] `git mv lab/gp-lite gp-lite`，75 个 tracked 文件迁移；`DEVLOG.md`、`gp-lite-plan.md` 迁到 `docs/gp-lite/`。
- [x] `lab/README.md` 建立实验区规则；`lab/` 不再参与 www / APK 构建。
- [x] `package.json` 的 `build:gp-lite` 路径更新；`build-player.mjs` / `build-editor.mjs` 的 `ROOT` 与输出路径更新。
- [x] `scripts/build-www.mjs`：稳定 / dev 构建都先生成 GP-lite，再复制到 `www/gp-lite/`，并断言源页面存在。
- [x] `sw.js` 缓存清单加入 `./gp-lite/player.html`、`./gp-lite/editor.html`。
- [x] `js/components/sheet-reader.js` 的 GP-lite URL 改为 `gp-lite/player.html`。
- [x] 14 个 bench 探针路径改为 `gp-lite`；`probe-v3-05` 的播放页 URL 修正为 `/gp-lite/player.html`。
- [x] `.gitignore` 改为忽略 `gp-lite/player.html`、`gp-lite/editor.html`、`gp-lite/bench/*.png`。
- [x] `gp-lite/README.md` 重写为正式模块说明；`gp-lite/samples/README.md` 更新路径。
- [x] `README.md`、`项目目录结构.txt`、`CHANGELOG.md` 的 DEVLOG 链接和目录说明更新。
- [x] 版本 bump：`package.json`、`package-lock.json`、`js/services/version.js`、`sw.js`、`android/app/build.gradle`、README 徽标、`tests/browser/gs_026.py`。
- [x] `CHANGELOG.md` 已写入 `0.2.0` 的「新增 / 变更」，未写「修复」。
- [x] 迁移提交 `948622e`；`main` 已 fast-forward 到该提交。
- [x] `npm run build:gp-lite` 成功：`gp-lite/player.html` 272,684 字节，`editor.html` 226,242 字节（当前工作树 CRLF）。
- [x] 稳定 `npm run www` 成功：`www/gp-lite/player.html` 272,684 字节、`editor.html` 226,242 字节；`www/lab` 不存在。
- [x] 迁移后 `npm run check` 通过；V3-06、V3-05、V3-04、V3-03、V3-02c、V3-02b、V3-01a、V3-01 探针通过。
- [x] L2 发版冒烟：`gs_022`、`gs_023`、`gs_018`、`gs_026` 通过；`gs_018` 已按 V3-06 新阅读器顶栏更新断言。

## 4. 待完成

- [x] 版本 bump 提交 `62540c7`；测试 / 任务书提交 `4a94c2d`；发布构建从干净提交完成。
- [x] `npm run apk:release` 成功：`dist/GuitarShell-0.2.0.apk`，4,857,060 字节，SHA-256 `83594AA605588F2071EA6AF22CBE4ADA782C59EA701343BE1634EC841B8BB7BE`。
- [x] `aapt`：`com.guitarshell` / `versionName 0.2.0` / `versionCode 141`；APK 内含 `assets/public/gp-lite/player.html`、`editor.html`，无 `assets/public/lab/`。
- [x] `apksigner`：证书 SHA-256 `ca6d27b23e55e5009b6e27c3918ed08c87ce4ed2aec7fff65e3c2f461715ac4e`，与发布证书一致。
- [x] 真机 `ca14b16` 关键路径：书架 `GT` / `CHO` 角标正确；`.gtm` / `.cho` 直达练习；播放、暂停、页面跟随、BPM 77、变调夹 0–7 品、Android 返回键、断网启动与打开均通过。
- [x] 创建 draft Release，`tag_name=v0.2.0`、`target_commitish` 指向构建提交；上传 APK，核对 asset。
- [x] asset 成功后打 tag、publish；发布后 `main` 合回 `dev`。
- [x] 发布后回填 `CHANGELOG`、`TASK`、`DEVLOG` 的 Release / asset / SHA-256 信息。

## 5. 验收口径

- `npm run check`：`v0.2.0`，SW 缓存与版本一致。
- 稳定 `www`：存在 `www/gp-lite/player.html`、`editor.html`，不存在 `www/lab`。
- APK：`versionName=0.2.0`、`versionCode=141`、包名 `com.guitarshell`、release 签名正确。
- 真机：`ca14b16`，Android 13 / SDK 33，竖屏 390 宽；书架 `.gtm` / `.cho` 均可进入 GP-lite，播放、返回键、离线缓存正常。
- Release：标题 `v0.2.0`；notes 仅「新增 / 变更」；asset 名称 `GuitarShell-0.2.0.apk`。

## 6. 已知非阻断

- `probe-v2-03` 的「960 播放必须滚动」旧断言在 V3-06 紧凑排版后不再成立：8 行 `.cho` 在 960×900 内已完整显示，`scrollTop=0`。V3-06 长谱滚动、V2-04 和弦高亮与真机 120 小节长谱均通过；不把旧断言当 `0.2.0` 阻断。
- `.gtm` 在 Android DocumentsUI 仍可能显示 `BIN file`，但可导入并生成为 `GT` 卡片；不阻断。
- Windows `core.autocrlf=true` 下 `git diff --check` 会把 CRLF 新增行报 trailing whitespace；不是逻辑问题。
- `gp-lite/chordpro.html` 暂留为 M9 历史独立预览页，不参与构建；`chordpro-core.js` 是构建依赖，保留在 `gp-lite/`。

## 7. 入口

- 发布规则：[docs/VERSIONING.md](docs/VERSIONING.md)
- 手工清单：[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)
- GP-lite 模块：[gp-lite/README.md](gp-lite/README.md)
- 开发流水：[docs/gp-lite/DEVLOG.md](docs/gp-lite/DEVLOG.md)
- 冻结规划：[docs/gp-lite/gp-lite-plan.md](docs/gp-lite/gp-lite-plan.md)
