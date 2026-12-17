# CURRENT_TASK

- **状态**：空闲。`0.3.11` 为当前已发布稳定版（2026-12-17，versionCode `162`）；阶段四播放页大专项 P0/P1/P1.1/P1.2/P3（横屏悬浮控制条与 chrome 收紧、密集谱面连音线 / 列距 / slide-in 根治、播放跟随当前行视觉居中）已随 `0.3.11` 发布（最终 dev 包 `20261217-2308-fe8543a` 经本人真机验收收口，正式包当轮豁免复测、已装机核对），任务档归档本地 [docs/archive/0.3.X/](docs/archive/0.3.X/)（`docs/` 不入库）。下一候选为 B 组「音轨控制 + 双轨显示重构」（任务书 [docs/plan/track-mixer-plan.md](docs/plan/track-mixer-plan.md)，本地不入库，待启动 B1 lab 原型；原阶段四 P2 双轨 fit-height 已并入其 B5）；P4「宽度根治」独立专项暂缓、视后续需要再启动。新批次动代码前先按规则 11/12 写本档任务书。
- **基线**：`0.3.11` / `versionCode 162`（2026-12-17 已发布，tag `v0.3.11`；Release ID `486638415` / asset `896653536` 与 APK 哈希见 [TASK.md](TASK.md) 基线表与 [CHANGELOG.md](CHANGELOG.md)）；dev 累积默认末位 +1 为 `0.3.12`，进入 `0.4.x` 需单独决定，构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.10-dev-player-landscape.md](docs/archive/0.3.X/CURRENT_TASK-0.3.10-dev-player-landscape.md)（阶段四播放页大专项：横屏 chrome / 悬浮控制条、P3 密集谱面 slur 与列距根治，已随 0.3.11 发布，本地归档，`docs/` 不入库）；更早的阶段三 base-sheet / 预节拍 / CI 与 T1–T4 档见同目录。
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节；B 组规划见 [docs/plan/track-mixer-plan.md](docs/plan/track-mixer-plan.md)（本地不入库）。

> 本文件是空闲模板：无进行中阶段时保持本骨架；新批次开工先把 H1 改为 `CURRENT_TASK-<起始稳定版本>-dev-<主题>`，再填头部元信息、本档目标、阶段任务表与口径。`docs/` 下规范与归档仅本机保留、不随 git 同步（见 TASK.md 开头「docs/ 只保留在本机」说明与 `.gitignore` 的 `docs/*`），文中 docs 链接只在本机有效。

## 本档目标

（待填）立项时用两三句话写清这轮要解决的**用户可感知问题**，以及目标版本是否预占；不写实现方案。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| — | 待立项（下一候选：B 组音轨控制 + 双轨显示重构，任务书 docs/plan/track-mixer-plan.md，先 B1 lab 原型拍板） | — | — | — | — |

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
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，均不手改；`lab/` 为本地试验目录（原型 / 试验页 / 临时验证脚本），已加入 `.gitignore`、不入库，其 `lab/audio-lab.html` 由本机直接 `node lab/build-audio-lab.mjs` 构建（无入库 npm script）。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；触及横屏断点、320/360 布局断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级到两组。
- 主 App 综合 UI 回归（深 / 浅 × 四 Tab + 三弹层 + 320 边界）用 `npm run regress:ui`（`scripts/regress-ui-cdp.mjs`，需自备 8123 静态服务与 9422 Edge CDP，见脚本头注释）；Python 单场景脚本见 `tests/browser/`（索引见其 README），`gs_028/030/032` 三冒烟已接入 CI `browser-smoke`。
- 谱面相关改动按真机宽度 `393dp` 出样张，不用窄画布判断观感（见 `TAB_RENDER_SPEC.md` §7）。
- 音频 / 音色 / 包络类改动先在本地 `lab/` 试验台（`lab/audio-lab.html`，目录不入库）出 A/B 卡，用户亲耳通过后才改产品代码、出 dev 包。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `npm test`（统一跑 `gp-lite/engine/tests` 与 `tests` 下全部 Node 单测，基线数以实际运行为准）必须通过。
- 只在你明确要求时出 dev 包；未经你本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-<起始稳定版本>-dev-<主题>.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`，并同步 TASK.md §4 与 CHANGELOG。
