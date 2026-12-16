# CURRENT_TASK

- **状态**：空闲。`0.3.9` 为当前已发布稳定版（2026-12-15）；阶段三 base-sheet、②预节拍选择器、CI 真机测试接入（C1–C6）均已收口并归档本地 [docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-ci-real-tests.md](docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-ci-real-tests.md)（`docs/` 不入库），Palette Lab 调色实验室为本地实验档、已收尾不发版。下一活跃项：阶段四播放页大专项（未立项，规划 [docs/plan/player-landscape-plan.md](docs/plan/player-landscape-plan.md)，可能进 v0.4.0）；发布收口只读脚本可在 0.3.10 发布前插空（[docs/plan/release-tooling-plan.md](docs/plan/release-tooling-plan.md)）；顺序见 [TASK.md](TASK.md) §4。
- **基线**：`0.3.9` / `versionCode 160`（2026-12-15 已发布，tag `v0.3.9`；Release ID / asset 与 APK 哈希见 [TASK.md](TASK.md) 基线表与 [CHANGELOG.md](CHANGELOG.md)）；dev 累积默认末位 +1 为 `0.3.10`，进入 `0.4.x` 需单独决定，构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-ci-real-tests.md](docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-ci-real-tests.md)（CI 真机测试接入 C1–C6：`npm test` 统一入口、Node 单测与 `gs_028/030/032` 浏览器冒烟上 GitHub Actions，本地归档、`docs/` 不入库；阶段三 base-sheet 见同目录 `CURRENT_TASK-0.3.9-dev-style-base-sheet.md`，②预节拍见 `CURRENT_TASK-0.3.9-dev-prebeat-picker.md`）
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节与 §6.1

> 本文件是空闲模板：无进行中阶段时保持本骨架；新批次开工先把 H1 改为 `CURRENT_TASK-<起始稳定版本>-dev-<主题>`，再填头部元信息、本档目标、阶段任务表与口径。`docs/` 下规范与归档仅本机保留、不随 git 同步（见 TASK.md 规则 17），文中 docs 链接只在本机有效。

## 本档目标

（待填）立项时用两三句话写清这轮要解决的**用户可感知问题**，以及目标版本是否预占；不写实现方案。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| — | 待立项 | — | — | — | — |

> 规则：一行一个可独立验收的任务；「验收」列只写一两句可观察现象或关键断言，不写「优化一下」「看着顺」；「状态」列只写简短结论 + 提交 hash。完整失败现象、选择器 / 行号、规格核对、CDP 原始输出、对比度数据、截图清单与排查过程放表后「执行记录」，并按下方紧凑模板控制篇幅。

## 执行记录（紧凑）

> 每个任务完成后在任务表后追加一个小节；**只写关键断言 + 异常 + 提交 hash**，完整证据（CDP 原始输出、对比度、截图清单、排查过程、真机验收原话）随档归档 `docs/archive/`（本地不入库），不堆进任务书。无异常写「无」。

```markdown
### T<ID> <任务名>（`<提交 hash>`）
- 关键断言：<通过数 / 关键 computed 值 / 真机或自动化结论，一两句>
- 异常：<误报 / 踩坑 / 处理；无则写「无」>
```

（空闲时保留本骨架；立项后按任务复制小节。）

## 已定口径

（待填）用户当轮拍板的口径按条目编号追加，写明日期；与旧口径冲突时以新条目为准，旧条目保留但不删。

## 技术落点

（待填）逐个文件写清改动位置与职责边界，便于下一轮直接定位。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：动真机前必须先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束按用户当时意愿清理；只清该任务目录，不碰项目内 `lab/` 与其他任务 TEMP。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，均不手改；`lab/` 为本地试验目录（原型 / 试验页 / 临时验证脚本），已加入 `.gitignore`、不入库，其 `lab/audio-lab/audio-lab.html` 由本机直接 `node lab/audio-lab/build-audio-lab.mjs` 构建（无入库 npm script）。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；触及 320/360 布局断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级到两组。
- 主 App 综合 UI 回归（深 / 浅 × 四 Tab + 三弹层 + 320 边界）用 `npm run regress:ui`（`scripts/regress-ui-cdp.mjs`，需自备 8123 静态服务与 9422 Edge CDP，见脚本头注释）；Python 单场景脚本见 `tests/browser/`（索引见其 README）。
- `gs_028` / `gs_030` / `gs_032` 三条关键浏览器冒烟已接入 CI `browser-smoke`（每次 push / PR 自动跑固定 360×900 / deep 一组，artifact 传日志与截图）；CI 绿不替代本人真机验收，发版前仍按回归分层人工复核。
- 谱面相关改动按真机宽度 `393dp` 出样张，不用窄画布判断观感（见 `TAB_RENDER_SPEC.md` §7）。
- 音频 / 音色 / 包络类改动先在本地 `lab/` 试验台（`lab/audio-lab/audio-lab.html`，目录不入库）出 A/B 卡，用户亲耳通过后才改产品代码、出 dev 包。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `npm test`（统一跑 `gp-lite/engine/tests` 与 `tests` 下全部 Node 单测，基线数以实际运行为准）必须通过。
- 只在你明确要求时出 dev 包；未经你本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-<起始稳定版本>-dev-<主题>.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`。
