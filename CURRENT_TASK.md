# CURRENT_TASK-0.3.9-dev-ci-real-tests

- **状态**：已完成（2026-12-16）。**C1–C6 全部完成**：C1 `735555e` 统一 `npm test` 入口；C2 `6fd32b5` CI 接入 Node 单测并完成红绿门禁（坏提交 `f4f2519` 红 / 还原 `cdb2114` 绿）；C3 `580264d` 三条 CDP 脚本加 `suppress_origin=True` 修新版 Chromium 握手；C4/C5 `58c9cb4` 新增 `browser-smoke` job（Ubuntu Chrome 158 串行 `gs_028/030/032`，run `49848197431` 三脚本 exit 0、111 PASS / 0 FAIL、job 42s）并上传日志 + 8 张截图 artifact；C6 文档与门禁同批对齐。纯工程档，不产生用户可见行为变化、不预占版本号、不碰发布。
- **基线**：`0.3.9` / `versionCode 160`（2026-12-15 已发布，tag `v0.3.9`；Release ID / asset 与 APK 哈希见 [TASK.md](TASK.md) 基线表与 [CHANGELOG.md](CHANGELOG.md)）；dev 累积默认末位 +1 为 `0.3.10`，本档不 bump 版本号，构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：Palette Lab 三项文档收尾（本地实验档，任务书 [docs/plan/palette-lab-plan.md](docs/plan/palette-lab-plan.md)，2026-12-16 完成、`docs/` 不入库）；此前阶段三 base-sheet 与②预节拍选择器均已真机验收并归档 [docs/archive/0.3.X/](docs/archive/0.3.X/)。
- **依据**：[TASK.md](TASK.md) §4 回归分层与 §6.1 发布门禁 CI 条、[tests/browser/README.md](tests/browser/README.md)、[CHANGELOG.md](CHANGELOG.md)、预制书 [docs/plan/CURRENT_TASK-0.3.9-dev-ci-real-tests.md](docs/plan/CURRENT_TASK-0.3.9-dev-ci-real-tests.md)（本地 ignored）、[docs/plan/README.md](docs/plan/README.md) 立项规范。

> 本档为 CI 真机测试接入专项任务书（2026-12-16 立项，由 `docs/plan/` 预制书复制并按根档范式融合常驻边界）。把 Node 单测（66 个测试文件 / 254 用例）与三条关键浏览器冒烟（`gs_028` / `gs_030` / `gs_032`）接入 GitHub Actions：Node 单测每次 push/PR 必跑；三条 Python 冒烟在 Ubuntu 无头 Chrome 串行执行，失败可直接看 stdout 与截图。**C1/C2 先行（可独立交付），C3–C5 浏览器冒烟第二批，C6 贯穿。**

## 本档目标

0.3.9 的 CI（`.github/workflows/ci.yml`）仍只有一个 `static-checks` job（Node 20 跑 `npm run check` + Python `compileall`），Node 单测与三条浏览器冒烟靠「开发者本机记得跑」，动态 import 运行时报错、只在真实交互下暴露的回归没有自动化兜底。本档把它们接入 CI：Node 单测每次 push/PR 必跑（fail 必须 0；无真实 GP 样本时 skip 属预期）；三条 Python 冒烟在 Ubuntu 无头 Chrome 串行执行，失败可直接看 stdout 与截图。纯工程、不产生用户可见变化、不预占版本号、不碰发布。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| C1 | 统一 Node 测试入口 | P0 | 一条跨平台命令跑全部 Node 测试 | 根目录 `npm test` 输出 `# tests 254 / # pass 254 / # fail 0`（本机 v22.23.2 实测 254/254/0/0、约 10s；CI 无真实样本时 skip 另记，fail 必须 0） | 已完成（`735555e`） |
| C2 | CI 跑 Node 测试 | P0 | push/PR 上测试不通过即红 | setup-node 升 22（实跑 v22.23.5）并加 `npm test`；首跑 254/237 pass/17 skip/fail 0；临时坏用例验证 job 红、删除还原后复绿（最终不留坏断言） | 已完成（`6fd32b5`；红绿 `f4f2519`→`cdb2114`） |
| C3 | 修 CDP 握手兼容 | P0 | 新版 Chromium 下三条脚本可连，断言不改 | `gs_028/030/032` 三处 `create_connection` 加 `suppress_origin=True`；不再出现 `403 Forbidden`，断言条数与本地一致 | 已完成（`580264d`） |
| C4 | CI 跑三条浏览器冒烟 | P0 | 真实交互在 CI 执行 | 新增 `browser-smoke` job，三条串行退出码均 0；job 总时长 < 10 分钟 | 已完成（`58c9cb4`；run `49848197431`，42s） |
| C5 | 失败可诊断 | P1 | 红了能直接看现场 | artifact 含三条 stdout 日志与 `gs_028/030` 截图；缺 `websocket-client`（退出码 2）单独标注为环境问题 | 已完成（`58c9cb4`；artifact `browser-smoke-logs`） |
| C6 | 门禁与文档同批 | P1 | 规则落到唯一事实源 | TASK §4/§6.1、`tests/browser/README.md`、CHANGELOG `[Unreleased]` 同步；`npm run check` 通过 | 已完成（文档随本批提交） |

> 「验收」列只写一两句可观察现象 / 关键断言；完整口径、落点与踩坑放表后「已定口径 / 技术落点」与「执行记录」。

## 执行记录（紧凑）

> 每完成一个任务追加一小节：关键断言 + 异常 + 提交 hash；完整 CI 日志 / 截图随档归档 `docs/archive/`（本地不入库），不堆进任务书。无异常写「无」。

### C1 统一 Node 测试入口（`735555e`，2026-12-16）

- 关键断言：`package.json` scripts 加 `"test": "node --test \"gp-lite/engine/tests/*.test.mjs\" \"tests/*.test.mjs\""`（glob 加引号交 Node 22 自行展开，Windows PowerShell 与 Linux sh 均适用；`node --test <目录>` 不可用，会把目录当模块报 Cannot find module）。本机 `npm test` exit 0，`# tests 254 / # pass 254 / # fail 0 / # cancelled 0 / # skipped 0 / # todo 0`，duration ~10.2s（本机有 real 样本故 0 skip；CI 无样本时 skip 属口径 2）。
- 异常：无。

### C2 CI 跑 Node 测试（`6fd32b5`，2026-12-16；红绿验证 `f4f2519` / `cdb2114`）

- 改动：`.github/workflows/ci.yml` 的 `setup-node` `20`→`22`，在 Static checks 后新增 `Node unit tests` 步骤 `npm test`（+4/−1）。测试零第三方依赖（66 个文件 import 全为相对路径或 `node:` 内置），CI 无需 `npm install`。
- CI 首跑（run `49843581701`，`6fd32b5`，约 20s，success）：Node 实跑 **v22.23.5**；`npm test` 输出 `# tests 254 / # pass 237 / # fail 0 / # skipped 17`，duration 7.4s——glob 正确展开全部 254 个（排除「0 测试假绿」），17 skip 为 CI 无真实 GP 样本（口径 2），fail 0；Static checks / Python compileall 同绿。
- 红绿门禁验证（按任务书）：新增临时 `tests/zz-ci-redcheck.test.mjs`（`assert.equal(1,2)`，被 `tests/*.test.mjs` 收集；本地先验 tests 255 / fail 1），提交 `f4f2519` 推送 → run `49844641486` **failure**：`Static checks` 仍 success、`Node unit tests` [failure]、后续步骤 skipped，日志 `not ok 255 ... 1 !== 2`、`tests 255 / pass 237 / fail 1 / skip 17`，证明门禁准确拦截；随即 `git rm` 删除该文件、本地恢复 254/254/0，提交 `cdb2114` 推送（首次 push 遇 GitHub 502，退避重试一次成功）→ run `49845283702` **success**，计数恢复 `254 / 237 / 17 / 0`。最终 HEAD 无坏断言；dev 历史保留临时坏提交与一次失败 run（任务书预期）。
- 异常：还原提交首次 `git push` 遇 HTTP 502（GitHub 临时网关错误），重试即成功，非代码问题。

### C3 修 CDP 握手兼容（`580264d`，2026-12-16）

- 改动：`gs_028.py:80`、`gs_030.py:77`、`gs_032.py:91` 三处 `create_connection(url, timeout=180)` 各加 `suppress_origin=True`（3 files +3/−3），断言 / 端口 / 截图 / 启动参数不动。
- 验证：`py_compile` 通过；本地 websocket-client 1.9.2 抓包对照（TEMP 起本地 TCP 服务器）证明带该参数时握手无 `Origin` 头、默认时带 `Origin: http://127.0.0.1:<port>`；本地 360×900/deep 串行跑三条均 exit 0（gs_028 六截图、gs_030 两截图、gs_032 26/26），真实浏览器 CDP 握手无 403。
- 异常：无。

### C4/C5 CI 浏览器冒烟与诊断 artifact（`58c9cb4`，2026-12-16）

- 改动：`.github/workflows/ci.yml` 新增独立 `browser-smoke` job（与 `static-checks` 并行）：setup-python 3.12 → `pip install websocket-client` → `apt-get install fonts-noto-cjk` → 自动探测 Chrome 写入 `GS_BROWSER` → 固定 `GS_WIDTH=360 GS_HEIGHT=900 GS_THEME=deep` 串行跑 `gs_028/030/032`（`tee` 存日志、记 `.exit`、退出码 2 单独 warning、任一非 0 则 job 红），跑完把 `/tmp/gs_028_*.png`、`/tmp/gs_030_*.png` 收进 `browser-logs/shots/`；`upload-artifact@v4` 设 `if: always()` 传整个 `browser-logs/`。
- CI 首跑（run `49848197431`，job `153599872344`，`58c9cb4`，**42s**，success）：探测到 `/usr/bin/google-chrome`（Chrome 158.0.8127.88），无需 `--no-sandbox`；`gs_028` exit 0（6 截图）、`gs_030` exit 0（2 截图）、`gs_032` 26/26 exit 0，`overall=0`；全 job **111 个 `[PASS]` / 0 `[FAIL]`**，无 403 / sandbox / Traceback。
- artifact `browser-smoke-logs`（ID `17022798192`，502,444 B）：3 条 `.log` + 3 个 `.exit`（均 0）+ 8 张非空截图（gs_028 六张 60–71KB、gs_030 两张 55–81KB）。
- 异常：首跑即过，未遇 sandbox / 字体 / 路径问题；日志中 `::error::` / `::warning::` 为 GitHub 回显的脚本源码，非真实注解；唯一 `##[warning]` 是 actions/checkout@v4 等仍跑 Node 20 的运行时弃用提示，与本档无关。

### C6 门禁与文档同批（2026-12-16，随文档提交）

- `tests/browser/README.md` 原「CI 只做 Python 语法编译」改为说明 `static-checks` + `browser-smoke` 两个 job 与 artifact 内容；`TASK.md` §6.1 漂移句「CI 的 static-checks/build/deploy 成功；Pages 已部署」对齐为实际两个 job（明确当前无 build/deploy/Pages、CI 绿不替代真机验收），§4 回归分层补「三冒烟已上 CI」、活跃待办移出已收口的 CI 条目并更新当前阶段；`CHANGELOG.md` `[Unreleased]` 按新增 / 修复 / 变更三段补 CI 条目（纯工程、无用户可见变化，CI 证据留本档）。
- 提交前复跑：`npm run check` exit 0（47 个 JS 文件，规则1 硬编码 0、规则2 基线剩余 0、豁免 4，SW 缓存与版本一致）；`npm test` exit 0，`# tests 254 / # pass 254 / # fail 0 / # skipped 0`（本机有真实 GP 样本；CI 无样本时 17 skip 属口径 2）。
- 异常：无。

## 已定口径

1. **本机基线（2026-12-16，Node v22.23.2 / npm 10.9.8）**：`gp-lite/engine/tests/*.test.mjs` 65 个 + `tests/*.test.mjs` 1 个，合计 **254 tests / 254 pass / 0 fail / 0 skip**，约 10s。0.3.8 草案的「254 / 237 通过 / 17 跳过」已作废（测试文件扩容、skip 机制变化），CI 首跑以实际计数为准。
2. **CI 的 skip 属预期**：`gp-lite/engine/tests/fixtures/gp/real/` 22 份真实 GP 样本被 `.gitignore` L58 忽略（`git ls-files` 跟踪 0），测试以 `{ skip: !existsSync('...real/xxx') }` 条件跳过（`gpif-import` / `gpif-lyrics` / `gpif-repeat` 等）。CI 无样本时出现 N 个 skipped（N 以 CI 首跑为准）是环境差异，**fail 必须为 0**；不得为消 skip 删用例或改判 pass；真实样本入库脱敏另立档。
3. **三条脚本选取**：`gs_028` 覆盖记录页写入 / 筛选 / 删除（唯一存储语义冒烟）、`gs_030` 覆盖全局外壳与设置抽屉（最易被重构打穿的布局层）、`gs_032` 覆盖书架→GP-lite 跨页端到端（唯一跨文档 / IndexedDB 链路）；互不重叠，对应 TASK「发版前 3 个冒烟」。
4. **只跑固定一组**：`GS_WIDTH=360 GS_HEIGHT=900 GS_THEME=deep`（四抽一）；320 / light 与全矩阵留本地和发版前，CI 不做矩阵。
5. **CDP 握手修法选 `suppress_origin=True`**：新版 Chromium 拒绝带 Origin 的 CDP WebSocket 握手；每条脚本改 `create_connection(...)` 一处即可，对旧版无副作用；不采用 `--remote-allow-origins=*`（放宽安全边界且要在每脚本启动参数重复）。
6. **CI 不得靠放宽断言、加 sleep 或 retry 变绿**；三次以内仍是脚本环境问题先修环境，真回归则回归本体。
7. **浏览器回归双体系分工**：Python `tests/browser/gs_*.py`（17 个单场景，自启 8123 服务、自动探测浏览器）——本档取 `gs_028/030/032` 上 CI；Node `scripts/regress-ui-cdp.mjs`（`npm run regress:ui`，综合布局 / 弹层 / 异常，需手动起 `python -m http.server 8123` 与 Edge `--remote-debugging-port=9422`）——**本档不接 CI**：它硬编码 Edge / Windows 启动注释、需 workflow 自管两个后台进程，且覆盖偏布局、不含存储 / 跨页链路；其色值期望已与 0.3.9 `css/layout.css` 核对一致（deep `#161412` / `#D29C56`、light `#F6F3EC` / `#A83F16`，脚本内 toLowerCase 比较）。Node 套件上 CI 另立后续档（候选 C7）。
8. **CI 现状与 TASK 漂移**：`ci.yml` 仅 `static-checks`（Node 20 + `npm run check` + Python `compileall`），无 test / browser job，也无 build / deploy / Pages job；TASK §6.1 L298「CI 的 static-checks / build / deploy 成功；Pages 已部署」与实际不符。C6 只把该句对齐到实际 job 范围；**是否补 build / deploy / Pages 由用户另定，本档不擅自扩范围**。
9. **截图跨平台**：`gs_028.py` L104、`gs_030.py` L101 已用 `Path(tempfile.gettempdir()) / f"gs_0xx_*.png"`，Ubuntu 落 `/tmp` 可直接 artifact；`gs_032.py` 不截图（收集式断言，以 stdout + CDP 异常日志为主）。
10. **不加 `"type": "module"`**：当前 package.json 无该字段，Node 跑 ESM 语法的 `js/` 会报 `MODULE_TYPELESS_PACKAGE_JSON` 警告（性能提示、非失败，本机实测不影响 254 全绿）；旧档已明确不加（会牵连 `scripts/check.mjs` 的 stdin 语法检查口径），另开小档处理。

## 技术落点

> 行号为 2026-12-16 预制书起点，执行时以当前文件为准。

- **`package.json`**（C1 已落地 `735555e`）：`scripts` 加 `"test": "node --test \"gp-lite/engine/tests/*.test.mjs\" \"tests/*.test.mjs\""`；通配符加引号交 Node 22 展开。
- **`.github/workflows/ci.yml`**（C2/C4 待做）：
  - `static-checks` 的 `setup-node` 由 `20` 升 `22`（`npm run check` 兼容 22；与 `npm test` 的 glob 要求一致），或新增独立 `test` job（建议统一升 22、复用 checkout）；加 `npm test` 步骤（Node 22）。
  - 新增 `browser-smoke` job（`runs-on: ubuntu-latest`）：`setup-python@v5` 3.12 → `pip install websocket-client` → `sudo apt-get update && sudo apt-get install -y fonts-noto-cjk`（断言含像素宽度，缺中文字体会误报）→ 设 `GS_BROWSER=/usr/bin/google-chrome`（ubuntu-latest 预装；若首跑路径不同按 runner 镜像核对）→ **串行**执行 `gs_028.py` / `gs_030.py` / `gs_032.py`（脚本各自自启 `127.0.0.1:8123` 静态服务并复用，并行抢端口；CDP 端口默认 9372 / 9410 / 9412 互不相同）。
  - artifact（`actions/upload-artifact@v4`，`if: always()`）：三条 stdout 重定向日志 + `/tmp/gs_028_*.png`、`/tmp/gs_030_*.png`。
  - 退出码语义：`0` 通过 / `1` 断言失败 / `2` 缺 `websocket-client`；workflow 对 2 单独提示，避免把环境问题误读成回归。
- **`tests/browser/gs_028.py` L80、`gs_030.py` L77、`gs_032.py` L91`**（C3）：`create_connection(url, timeout=180)` 改为 `create_connection(url, timeout=180, suppress_origin=True)`，每条仅一行；断言、端口、截图、启动参数不动。其余 14 个脚本本档不改（若需在新版 Chromium 跑可另开小档统一）。

## 边界

- **发布硬门槛（最高优先级）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- **真机协作**：本档不涉及真机；若后续需动真机，动前先告知「开始」并获同意，结束明确交还设备，需要接管时单独请求。
- 临时验证文件放 `%TEMP%\guitarshell\ci-real-tests\`，任务结束按用户当时意愿清理；只清该目录，不碰项目内 `lab/` 与其他任务 TEMP。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，均不手改；`lab/` 为本地试验目录（原型 / 试验页 / 临时验证脚本），已加入 `.gitignore`、不入库，长期保留。
- **CI 专项禁止**：不迁移 Playwright（现有 CDP 脚本可用，迁移是拿沉没成本换栈，另档再议）；不做 GP-lite 生成物一致性校验（`build:gp-lite` 后 `git diff` 必须为空，另档）；不碰 SW 缓存失败处理、CSP、WebDAV Worker 加固、备份 v2、README 刷新、LICENSE；不加 `"type": "module"`（另开小档）；不擅自补 TASK L298 的 build / deploy / Pages；不把 CI 变成矩阵回归（固定 360×900 / deep 一组）；不靠放宽断言 / sleep / retry 变绿；不碰版本号、不推 `main`、不打 tag、不建 Release；**CI 变绿不等于验收通过**。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；触及 320/360 布局断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级到两组。
- 主 App 综合 UI 回归（深 / 浅 × 四 Tab + 三弹层 + 320 边界）用 `npm run regress:ui`（`scripts/regress-ui-cdp.mjs`，需自备 8123 静态服务与 9422 Edge CDP，见脚本头注释）；Python 单场景脚本见 `tests/browser/`（索引见其 README）。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `npm test`（基线数以实际运行为准）必须通过。
- **合并前自查顺序**：`npm run check` → `npm test` → 三条脚本本地串行跑一遍 → 推 `dev` 观察 CI 首跑；首跑失败按口径 6 分诊，不直接改断言。
- 只在用户明确要求时出 dev 包；未经本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-ci-real-tests.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`，并同步 TASK.md §4/§6.1 与 CHANGELOG `[Unreleased]`。
