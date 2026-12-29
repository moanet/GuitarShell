# CURRENT_TASK（阶段：0.4.3 · 执行台续跑 + GP 嵌入式无缝跳转）

- **状态**：**`4.3-01`–`4.3-05` 五批全部完成（`0ea2257` / `0e17c86` / `37b0db6`+`e2d0f44` / `32c2112` / `8bde5bd`）；`4.3-07` 三项已改完（`743e064`+`677c6a8`）并经 dev 包 `20261229-1824` 真机复验通过；复验带回的两条已拆成 `4.3-08`（`14a5480`+`40869a5`）改完，dev 包 `20261229-2157` 真机验收 1–8 项全部通过；`4.3-06.01` 普查清单第二轮已对齐并定案（以「去底留框」为主），四批 `.02`–`.05` 已排进任务表；**四批 `.02`–`.05` 已改完并经真机验收（dev 包 `20261229-2310-c88a02e`）：清单 1–12、15、16 通过；13、14 两处分段切换按要求恢复原样（`86d97c7`），用户明确免复验——`4.3-06` 全批收口，`0.4.3` 档内任务全部完成**。开工前先读本档「边界」「明确不动」「回归与发布口径」，等我确认后再动代码。
- **基线**：`0.4.2` / `versionCode 168`（已发布，tag `v0.4.2` → `e0a32bf`，Release `501178237`）；`dev` 头含 `a715d46`（探针落点）、`0fa0c60`（TASK §4.2 收口）；`npm test` **338**、`npm run check` 0 违规（72 个 JS 文件）、`regress:ui -- --serve` 0/0。
- **目标版本**：`0.4.3` / `169`。本档只在 `dev` 累积，`package.json` / `build.gradle` 保持 `0.4.2` / `168` 不动；bump、合 `main`、打 tag、发 Release 一律等我说「发布」并完成本人真机验收（TASK §6.1）。
- **上一档**：`0.4.2 · 记录页收口 + 计划↔谱面闭环`（`0.4.2 · A1`–`0.4.2 · F10` 全档验收通过并随版发布；该档为字母系列，已冻结不重编）；归档 `docs/archive/0.4.X/CURRENT_TASK-0.4.2-dev-log-plan-sheet-A1-F10.md`。
- **依据**：上一档「长期挂账」四条（`0.4.2 · D1-a` / `0.4.2 · D1-b` / `0.4.2 · D2-6` / `0.4.2 · B1-a`）、`0.4.2 · F3`；2026-12-29 讨论结论（不合并 `gp-lite`，改走「落盘 + 嵌入」两条路线，见拍板记录 1–3、6）。**本文件即方案**，不另建方案专档。
- **本档由来**：0.4.2 发布后复盘发现「一键开谱」在 GP 上是断的——`js/components/sheet-reader.js:1570 / 1583` 用 `location.href` 整页跳转，主文档卸载，执行台内存态（`run.index` / `itemStartedAt`）随之丢失，回来重新从第 1 条开始。2026-12-29 讨论「要不要把 gp-lite 合进主工程」，结论是**不合并**：瓶颈在「主文档是否卸载」与「执行态是否落盘」，不在文件是否独立；合并会毁掉 gp-lite「双击即开 + `file://` 可用」的单文件产物、构建链与回归基线，代价远大于收益。于是本档改成两条正解：先落盘（路线① → `4.3-01`），再把打开方式改成不卸载主文档的浮层嵌入（路线② → `4.3-02`）。

## 本档范围与迭代目标

> **迭代目标**：把「执行台」从「一离开就从头开始」变成「跨页可续、关掉可续」，并把 GP 播放页从「整页跳转」改成「浮层嵌入」，使 `0.4.2 · D1` 的一键开谱在 GP 上真正闭环；顺带清掉 `0.4.2 · D2-6` / `0.4.2 · F3` 两个观感遗留与 §4.1 的过期状态。目标形态：练到第 2 条切谱、回来还是第 2 条，计时不重来。

**做**

- `4.3-01` 执行台续跑：执行态落盘 + 恢复（闭合 `0.4.2 · D1-a`）、序号与进度恢复（闭合 `0.4.2 · D1-b`）、过期态清理。
- `4.3-02` GP 嵌入跳转：`player.html` 加 `?embed=1` 双模式、阅读器与执行台改用浮层 iframe 打开、返回键贯通、保留「打开完整播放页」直达入口。
- `4.3-03` 观感与文档：计时浮条不压谱面（闭合 `0.4.2 · D2-6`）、执行台中央信息区排版（闭合 `0.4.2 · F3`，落点已指认）、TASK §4.1 三条过期状态清理。
- `4.3-04` 绑谱跳转入口（闭合 `0.4.2 · B1-a`）：执行台「自动开谱」开关（默认关，方案乙已定），依赖 `4.3-01` + `4.3-02` 稳定后才做。
- `4.3-05` 验收反馈修复（2026-12-29 真机反馈）：PDF / 图片阅读器返回来处、书架进 GP 回到完整播放页、浮层顶栏撤「完整播放页」一行改成「更多」里的一项、执行台字号上调与模块名去描边、开谱从底部改成条目名右侧角标、三处交互态只改文字色、计时浮条挪到播放页工具行下方（无底色 + 一条细线）。
- `4.3-07` 二轮真机反馈：撤掉「完整播放页」出口（ESC 观感「GP 里套 GP」）、执行台文字左右内收 32px、播放页按钮去底色块与浮条细线。
- `4.3-08` 三轮真机反馈：浮层撤掉多出来的那行标题栏（与直达播放页同构）、播放页计时并入「更多」的记录按钮、谱面页零计时 UI。
- `4.3-06` 交互态观感统一：全工程「描边 + 浅底」普查出清单 → 按清单分批改成「只改文字色」。**先普查、后分批，不预设批次数。**

**不做**

- `P4` 预设计划改稿（模板 A / 模板 B 两条仍为演示稿，等你给正式条目清单；下次立项时提醒）。
- `R5.2` 云端 `.prev`（搁置）、`R1` LICENSE（已拍板不补）。
- **把 `gp-lite` 合并进主工程**——本档明确排除，理由见「拍板记录 1」。
- §4.1 其余暂缓项（#1 准备台热身排序 / #2 番茄钟 / #5 小结回写 / #6 #7 #8 记录维度与榜 / #11 选做组 N 选 M / #15 随手练选内容 / #16 计划导入导出 / #17 模板 C）。
- 双轨播放指针未解 bug 的主动排查（但 `4.3-02` 与 `4.3-03.01` 的回归必须覆盖，见口径 5）。

## 编号约定

1. **格式** `<版本>-<批号>.<项号>`，如 `4.3-01.02` = 「0.4.3 第 1 批第 2 项」。批号即执行序（01 先做、04 最后），项号即批内序。
2. **一档只用一套编号**：禁用字母系列；禁用父子套娃编号（`…-a` / `…-1`）；禁用中途换前缀。（这条直接堵住 0.4.2 里 `P5–P7` 与 `D1–D3` 并存的事故。）
3. **一物一名**：同一件事在任务书里只有一个编号。§4.1 池编号 `#n` 只表示「尚未做的能力」，批次项完成时在池表写「闭合 #n」，两套编号不对等、不混读。
4. **引用旧档必须带版本**：写 `0.4.2 · D1`，不裸写 `D1`。0.4.2 及更早为字母系列（`A1`–`F10`），**已冻结、不重编**。
5. **不算批次编号的字母**：产品概念里的模板 A / 模板 B、路线①/② 属于业务命名，不受本约定约束——本档路线一律写「路线①落盘 / 路线②嵌入」，不用 A/B 指批次。
6. **日常说话用批名、落笔用编号**：讨论时说「续跑那批」「嵌入那批」，写执行记录 / commit message / 跟单时用 `4.3-01.02`。

**批索引**（扫一眼建全局，不用逐行看表）

| 批 | 批名 | 项数 | 一句话 | 状态 |
| --- | --- | --- | --- | --- |
| `4.3-01` | 执行台续跑 | 3 | 练到第 2 条切谱，回来还是第 2 条、计时不重来 | 已完成（`0ea2257`） |
| `4.3-02` | GP 嵌入跳转 | 4 | 主文档不卸载；保留完整播放页直达入口做逃生（该逃生入口已由 `4.3-07.03` 撤掉） | 已完成（`0e17c86`） |
| `4.3-03` | 观感与文档 | 3 | 浮条不压谱面 + 执行台信息排版 + TASK 状态回写 | 已完成（`37b0db6` / `e2d0f44`） |
| `4.3-04` | 绑谱跳转入口 | 1 | 「自动开谱」开关，默认关；依赖 01、02 稳定 | 已完成（`32c2112`） |
| `4.3-05` | 验收反馈修复 | 7 | PDF 返回来处、书架进 GP 走整页、逃生入口进「更多」、执行台字号与开谱角标、三处交互态只改字色、计时浮条挪到工具行下 | 已完成（`8bde5bd`） |
| `4.3-06` | 交互态观感统一 | 5 | 普查（`.01`）+ 四批改（`.02`–`.05`），一批一验 | 四批改完并经真机验收（`c420ba8` / `90c1c7c` / `c56989d` / `5fca4bd`）；13/14 分段切换回滚（`86d97c7`），用户免复验，已收口 |
| `4.3-07` | 二轮真机反馈 | 3 | 撤掉浮层「完整播放页」出口、执行台左右内收、播放页按钮去底色块与细线 | 已完成（`743e064`，dev 包 `20261229-1824` 复验） |
| `4.3-08` | 三轮真机反馈 | 2 | 浮层撤掉多出来的那行标题栏、播放页计时并入「更多」 | 已完成（`14a5480`，dev 包 `20261229-2157` 真机验收通过） |

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 | 来源 |
| --- | --- | --- | --- | --- | --- |
| `4.3-01.01` | 执行态落盘与恢复 | P1 | 实装 `js/services/plan/run.js` 里预留的 `saveRunState()` / `loadRunState()`（`RUN_STATE_KEY = 'gs-plan-run'`）：序列化 `{runId, planId, planName, items, index, startedAt, itemStartedAt, done, savedAt}`；`js/components/plan.js` 在四个落点写：`startRun` 新建、每条 `runNext` / 跳过、计时 tick（≤ 1 次/5s 节流）、页面隐藏与卸载（`visibilitychange` / `beforeunload`），离开执行台视图时也补一次；应用启动进计划视图或回到执行台时检测未结束态并恢复（含计时继续走） | 计划 1–3、第 2 条绑 PDF：执行台 → 开谱 → 阅读器返回，读 `2 / 3`、计时连续、当前条目正确；GP 整页路径同样读 `2 / 3`；杀进程后重开应用 → 执行台回到原条目且计时补上退出期间时长；恢复后 `done` 数组与记录页落库条数一致，不重复写 | 已完成（`0ea2257`） | — |
| `4.3-01.02` | 序号与进度恢复口径 | P2 | `runProgress()` 保持「1 起算」（`0.4.2 · E1` 已修，勿回退）；恢复后的分母取 `run.items.length`、分子取 `run.index + 1` 并封顶；空执行态返回 `0 / 0` 不抛错 | 站第 1 条 `1 / 3`、第 2 条 `2 / 3`、末条 `3 / 3`；恢复态与新建态两路径同口径；补单测（新建 → 跳序 → 恢复 → 序列化往返） | 已完成（`0ea2257`） | — |
| `4.3-01.03` | 过期执行态清理 | P2 | `loadRunState()` 读到的态若 `savedAt` 超过 24h、或该计划条目数已变（条目增删）、或 `done.length >= items.length`（已收工），一律丢弃并清键，不弹「恢复上次」 | 三种过期场景各造一次：重开应用不进执行台、键被清、无残留 toast；正常态（24h 内、条目数一致）仍恢复 | 已完成（`0ea2257`） | — |
| `4.3-02.01` | 播放页 `?embed=1` 双模式 | P1 | 在 `gp-lite/engine/pages/player.template.html` 加 embed 分支（经 `npm run build:gp-lite` 重新生成 `gp-lite/player.html`）：`embed=1` 时隐藏自带返回顶栏与「返回书架」入口、尺寸跟随容器（去掉整页 100vh 锁定）、`postMessage` 上报 `{type:'gs-gp-ready'}` / `{type:'gs-gp-request-close'}` / `{type:'gs-gp-timer', ms}`；非 embed（现网直达 URL）行为一行不变 | 同一条 GP 谱：`player.html?scoreId=x` 直达仍全屏可用、顶栏与返回照旧；`?scoreId=x&embed=1` 时无返回栏、容器尺寸自适应、`postMessage` 三类消息可被外层收到；两种模式解析出的谱面内容（小节数 / 轨数）一致 | 已完成（`0e17c86`） | — |
| `4.3-02.02` | 阅读器与执行台改用浮层嵌入 | P1 | `js/components/sheet-reader.js:1570 / 1583` 两处 `location.href` 改为打开浮层（`<div class="gp-embed">` + `<iframe>`，同源加载 `gp-lite/player.html?…&embed=1`）；浮层内保留「打开完整播放页」（走原直达 URL）作为逃生入口；PDF 路径不动（本来就是应用内打开） | 从执行台点「开谱」/ 书架点谱 → 浮层展开、主文档不卸载、执行台计时与条目位置在后台连续；浮层关闭后执行台读 `2 / 3` 且计时无跳变；「打开完整播放页」能进直达模式；PDF 走原路径行为不变 | 已完成（`0e17c86`） | — |
| `4.3-02.03` | 返回贯通（浮层关闭 / 硬件返回 / BackGuard） | P1 | 浮层内「关闭」、Android 硬件返回、`BackGuard` 三路都先关浮层再退出视图；关浮层时向 iframe 派 `postMessage` 让其停音频与计时（复用 `gs-plan-run-v1` 抑制口径），避免后台继续出声 | 浮层打开时按硬件返回 → 只关浮层、应用不退出、执行台仍在；连按两次返回 → 第二次才退到计划列表；关浮层后 3 秒内无残留音频（计时不上涨）；`BackGuard` 拦截次数与实际返回层级一致 | 已完成（`0e17c86`；真机项 2026-12-29 验收判定无问题，硬件返回两段式正常） | — |
| `4.3-02.04` | 嵌入模式回归 | P1 | 覆盖横竖屏切换、双指缩放、滚动嵌套、虚拟键盘弹出、长按选择、浮层内「更多」面板展开；`gs_016` / `gs_029` / `gs_030` 三支脚本补 embed 分支断言或确认不受影响 | 360×900 与 320×720 深 / 浅四组 0 failure / 0 runtime-error；900×360 横屏浮层内谱面不被裁、末行贴底；真机横竖屏切换后浮层不黑屏、不丢谱；双轨指针不因嵌入而新增丢失 | 已完成（`0e17c86`；真机横竖屏 / 双指缩放 2026-12-29 验收判定无问题——GP 无缩放是设计预期；横屏切换与浮层黑屏两条未闭合，转待办池挂账） | — |
| `4.3-03.01` | 计时浮条不压谱面 | P3 | `gp-lite` 播放页计时浮条（`0.4.2 · D2` 已改为脱离文档流的悬浮层）从「谱面右上」移到不遮挡内容的位置：优先顶栏正下方整行淡底浮条，横屏矮视口时收成右侧竖条；不改计时数据链路 | 360×900 计时中浮条不与谱面任意音符重叠（取三处代表小节坐标比对）；横屏 720×320 浮条不压谱表、不挡工具钮；暂停 / 结束 / 折叠 / 横竖屏切换后位置仍正确；`npm run check` 与两组回归不红 | 已完成（`37b0db6`） | — |
| `4.3-03.02` | 执行台中央信息区排版 | P3 | 落点已指认（原 `0.4.2 · F3`）：计划开始后屏幕中间那组文字——`1 / 5 条` 进度、`模块一 新模块` 模块名、条目名、`时长 / 速度`、计时。现状「简单又拥挤、没美感」，本批只做排版：定主次（条目名主标题 / 进度与计时次之 / 模块名与时长速度作辅助）、加行距与分隔与留白、统一对齐基线；**不改信息种类、不加新字段、不动数据链路**。开工先出 2–3 版排版稿供你选 | 360×900 与 320×720 各截改前 / 改后对照（存 `D:\guitarshell-tmp\4.3-03\`）；五项信息一项不缺、分行不挤、主次一眼可分；条目名在 320 宽不溢出换行、计时数字不因排版变化而抖动；执行台跳条目 / 暂停 / 结束流程回归照旧 | 已完成（`e2d0f44`，定稿方案 B） | — |
| `4.3-03.03` | TASK §4.1 三条过期状态清理 | P3 | §4.1 表 #4（绑谱条目跳转）/ #9（GP-lite 计划内抑制自记）/ #10（谱面 / 播放页开始计时入口）三条已随 0.4.2 落地（`0.4.2 · B1` / `0.4.2 · B2` / `0.4.2 · D1`），把「暂缓」改为「已完成 + hash」，锚点列改成「已撤锚」或保留说明 | 三条状态与 `CHANGELOG.md` 的 0.4.2 段对得上；`grep RESERVED` 结果与表一致；表内不留「暂缓」字样 | 已完成（§4.1 #4 / #9 / #10 已改写为「已完成 + hash」，随本次文档提交） | — |
| `4.3-04.01` | 绑谱自动跳转入口（方案乙已定） | P2 |**已定为方案乙**（见拍板记录 4）：执行台顶部加「自动开谱」开关，**默认关**，状态存 `localStorage`（全局共用，不按计划各存一份）。关时维持现状——点条目上的「开谱」手动打开；开时进入绑谱条目即自动展开 `4.3-02` 的浮层谱面，无需再点。只对绑了谱的条目生效（未绑谱条目不触发），PDF / GP 都走同一浮层；开关自身不得挤压执行台信息区（与 `4.3-03.02` 排版同批对齐） | 开关默认关：进绑谱条目不做任何自动动作，点「开谱」才开；手动置开：进绑谱条目 1 次点击内即见谱面（免点也开）；进未绑谱条目无论开关开关都不跳；开关状态在杀进程重开后仍保持；连续两次进入同一条目不重复打开、不闪；开关位置与信息区在 320 宽不重叠 | 已完成（`32c2112`） | — |
| `4.3-05.01` | PDF / 图片阅读器返回来处 | P1 | `sheet-reader.js` 的 `openBoundScore` 补「记来源视图 → 返回切回」：开谱前记下当前 `.view-section.active` 的 id，阅读器返回时切回该视图（GP 浮层已有 `gpEmbedReturnTab` 同款机制，PDF/图片分支照抄） | 执行台开 PDF 谱 → 读谱后返回 → 停在执行台且仍读 `2 / 3`、计时续走；书架开同一 PDF → 返回回书架（不误跳计划）；图片谱同构 | 已完成（`8bde5bd`） | 2026-12-29 · 4.3-02/03 真机验收 · 第 1 条 |
| `4.3-05.02` | 书架进 GP 走完整播放页 | P1 | `openGpLiteFromScore` 按 `opts.keepPlanRun` 分流：`true`（计划内开谱）走 `openGpEmbed` 浮层；`false`（书架直接点谱）回到 `0.4.2` 的 `location.href` 整页直达。**只有计划内需要浮层** | 书架点 GP 谱 → 整页完整播放页（自带返回钮、无浮层顶栏）；执行台点「开谱」→ 仍是浮层；书架开 PDF / 图片不受影响 | 已完成（`8bde5bd`） | 2026-12-29 · 4.3-03 真机验收 · 第 11 条后半 |
| `4.3-05.03` | 逃生入口从浮层顶栏移进「更多」 | P2 | 浮层顶栏只留关闭钮 + 谱名，撤掉「完整播放页」一行（消除「GP 里套 GP」观感）；播放页在 `embed=1` 时于自带「更多」面板加一项「完整播放页」，点它发 `gs-gp-request-full`，外层用浮层记着的直达 URL 整页跳转 | 浮层顶栏只剩两元素、高度不增；浮层内展开「更多」→ 面板里有该项 → 点了进整页直达；不带 `embed` 的直达页「更多」面板**不出现**该项 | 已完成（`8bde5bd`） | 2026-12-29 · 4.3-02 真机验收 · 第 6 条 |
| `4.3-05.04` | 执行台字号上调 + 模块名去描边 | P2 | `.run-body` 组：进度与模块名 12px、时长速度 14px、要求 14px（行高 1.6）；模块名去掉 `border` / `padding` / `--r-chip` 描边标签，回纯文字灰字；条目名 24px 与计时 30px 不动 | 360×900 / 320×720 两档五项信息一项不缺、均不溢出（`overflowX 0`）、条目名两行不挤；模块名无描边无底色；与 `4.3-03.02` 的左对齐骨架一致 | 已完成（`8bde5bd`） | 2026-12-29 · 4.3-03 真机验收 · 第 12 条 |
| `4.3-05.05` | 「开谱」改成条目名右侧角标 | P2 | `runHTML` 把「开谱」从 `.bottom` 移出，做成条目名右侧的小角标按钮（保留 `data-act="run-score"` 与仅绑谱条目可见），底部只剩「跳过 / 完成」两键 | 绑谱条目显示角标且点击开谱行为不变；未绑谱条目不显示；底部两键撑满、320 宽不挤；条目名两行时角标贴右且不压字 | 已完成（`8bde5bd`） | 2026-12-29 · 4.3-03 真机验收 · 第 12 条 |
| `4.3-05.06` | 三处交互态只改文字色 | P2 | 去掉描边与填充底色，只靠文字颜色区分：`.run-auto`（开 = `--accent-text`、关 = `--muted`，无 `border` / 无 `background`）、`.run-mod`（`--muted` 纯文字）、计时浮条（无底色）。口径与 `4.3-06` 的全局规范一致，先在本批三处落地 | 三处截图均无边框线、无填充块；开关开 / 关两态靠字色可辨；`npm run check` 规则 1/2/3 全绿 | 已完成（`8bde5bd`） | 2026-12-29 · 4.3-03 第 11 条 + 4.3-04 真机验收 |
| `4.3-05.07` | 计时浮条挪到工具行下方 | P2 | `gp-lite/engine/pages/player.template.html`：`.timer-bar` 从「顶栏正下方」移到「工具行下方」，去掉 `rgba(var(--accent-rgb), .07)` 底色，只留 1px 下细线；经 `npm run build:gp-lite` 重建 `player.html`。**计时功能保留**，仅在非计划场景出现（计划内本来已隐藏） | 竖屏 360×900 与 320×720：浮条顶边 ≥ 工具行底边、底边 ≤ 谱面顶边（与音符零重叠）、无背景色、只有一条细线；计时不跑时不占高度；横屏按待办池挂账不在本批验 | 已完成（`8bde5bd`） | 2026-12-29 · 4.3-03 真机验收 · 第 11 条 |
| `4.3-06.01` | 「描边 + 浅底」交互态普查 | P2 | 把全工程带「一圈边框 + 填充底色」的交互态 / 选中态列成清单：版本 chip、设置 chip、记录页「合并」按钮、板块 5-chip、抽屉选中项、底栏 Tab 选中、播放页各选中态等；每条记「文件:行号 / 当前样式 / 所在视图 / 建议改法（只改字色 · 保留 · 需换形态）」。**只出清单不动代码** | 清单覆盖 `--r-chip` 全部使用点与 `rgba(var(--primary-rgb)` / `rgba(var(--accent-rgb)` 背景使用点；每条都有改法建议；交我过目后才分批动手 | 已完成（清单见下方执行记录「`4.3-06.01` 交互态普查清单」段；只出清单未动代码，等你拍板后分批） | 2026-12-29 · 4.3-03/04 真机验收反馈汇总 |
| `4.3-07.03` | 撤掉浮层「完整播放页」出口 | P1 | 浮层内的谱面与「完整播放页」已是同一套界面，再留一个往外跳的入口反而像「GP 里套 GP」：删 `player.template.html` 的 `#embed-full-section` DOM、`.more-link` 样式、`__GS_GP_EMBED` 里那段发 `gs-gp-request-full` 的 JS；`sheet-reader.js` 同步删 `gs-gp-request-full` 分支与 `gpEmbedDirectUrl`（`openGpEmbed` 的 `directUrl` 只留作节点缺失时退回整页的兜底） | embed / 直达两种模式的「更多」面板里都搜不到「完整播放页」；`#embed-full-section` / `#embed-full` 在 DOM 中不存在；`gs-gp-request-full` 全仓 0 命中；浮层关闭、返回来处（执行台 / 书架）行为不变 | 已完成（待出 dev 包复验） | 2026-12-29 · 4.3-05 真机验收第 3 条 |
| `4.3-07.04` | 执行台文字左右内收 | P2 | `.center-body.run-body` 左右内边距 24px → 32px，让条目名 / 要求文字离屏边留出安全距离（真机反馈「文字向中间收拢一点」） | 360 / 320 两档 `padding-left/right` 均为 32px；首行文字实际偏移 32px；320 下 `.run-req` 右缘距屏边 ≥ 28px；无横向溢出、换行不破音 | 已完成（待出 dev 包复验） | 2026-12-29 · 4.3-05 真机验收第 4 条 |
| `4.3-07.07` | 播放页按钮去底色块、去细线 | P2 | 计时浮条：`.timer-bar` 去掉 `border-bottom`（整条纯文字）；`.timer-do`（暂停）与 `.timer-do.go`（结束记录）去描边、去填充底色，只留字色（结束记录 = `--accent-text` + 加粗），热区由 `::after` 外扩补足；工具行的「音轨」入口 `.track-entry` 同样去描边去底色，只留 accent 字色 | 嵌入模式与直达模式下 `.timer-bar` 的 `border-bottom-width = 0`、`background` 透明；`#timer-pause` / `#timer-end` / `#track-entry` 三者 `border-width = 0`、`background` 透明；结束记录与音轨入口字色仍为 accent，暂停键为正文色 | 已完成（`743e064`，dev 包 `20261229-1824` 复验通过。相关对象已由 `4.3-08.02` 整体撤掉，此条描述保留作历史依据） | 2026-12-29 · 4.3-05 真机验收第 7 条 |
| `4.3-08.01` | 浮层撤掉重复标题栏 | P1 | 浮层比书架直达的完整播放页多出一行「关闭钮 + 谱名」：`js/components/sheet-reader.js` 删 `.gp-embed-bar` DOM（含 `#gpEmbedClose` / `#gpEmbedTitle`）、`gpEmbedTitleEl`、`openGpEmbed` 里的标题赋值、`#gpEmbedClose` 事件绑定；`js/components/styles/sheet-reader-styles.js` 删 `.gp-embed-bar` / `.gp-embed-title` 两条样式，iframe 直接铺满整屏。关闭入口改由播放页自己的返回钮承担：embed 下不再隐藏 `#app-back`，点击发 `gs-gp-request-close`（`closeGpEmbedFromPlayer()`），直达页仍是 `goBackToApp`；顶部安全区改由播放页 `--shell-top-pad` 的 `max(8px, env(safe-area-inset-top))` 承担 | 浮层内 `.gp-embed-bar` / `.gp-embed-title` / `#gpEmbedClose` 均不存在；iframe 高度 = 视口高（误差 ≤2px）、外层无内边距；embed 下 `#app-back` 可见、热区 ≥30px、标签含「关闭」，点它浮层关闭；直达页 `#app-back` 标签仍为「返回谱库」；浮层关闭后仍回原视图（执行台 / 阅读器） | 已完成（`14a5480`，dev 包 `20261229-2157` 复验通过） | 2026-12-29 · 4.3-07 dev 包真机验收第 2 条 |
| `4.3-08.02` | 播放页计时并入「更多」 | P1 | 播放页原本有两套计时：顶栏「计时练习」→ 浮条 →「结束记录」写一条 practice log（`pageTimer`），「更多」里的「记录本次练习」也写一条（`practiceTimer`）——两者语义重叠，且浮条的暂停 / 继续易与播放暂停混淆。整体撤掉 `pageTimer`：删顶栏 `#timer` 入口、`#timer-bar` DOM、计时样式块、`pageTimer` 全套逻辑与 `gs-gp-timer` 上报；时长改由 `practiceTimer`（跟播放自动累计）统计，秒数只挂在「更多」里的记录按钮文案上（`记录本次练习 · m:ss` / `已记录本次 · m:ss` / `计划内 · 不重复记`），打开「更多」时刷一次；谱面页不再出现任何计时 UI | embed 与直达两种模式下 `#timer` / `#timer-bar` / `#timer-pause` / `#timer-end` / `#timer-clock` / `#timer-dot` 全不存在，页面文字里搜不到「计时 / 已暂停 / 计时中 / 结束记录」；「更多」里 `#log-save` 文案形如 `记录本次练习 · 0:00`；记录成功后变 `已记录本次 · m:ss` 且置灰；阅读器（PDF / 图片）的计时链路一行未动 | 已完成（`14a5480`，dev 包 `20261229-2157` 复验通过） | 2026-12-29 · 4.3-07 dev 包真机验收第 3 条 |
| `4.3-06.02` | 批一 · 节拍器 + 调音器去底留框 | P2 | 15 处。节拍器：`.ts-btn.on`(L157)、`.sub-btn.on`(L180)、`.timbre-btn.on`(L185)、`.timer-chip.on`(L303)、`.accent-btn.t-accent` / `.t-sub`(L345/346)、`.ts-apply`(L169) 只删 `background`，1px 框与字色照留；`.prebeat-option.active`(L272) 本无框，只留 accent 字 + ✓；按下态 `.knob-step:active`(L85)、`.tap-btn:active` / `.pulse`(L101)、`.bottom-settings:active`(L104) 不再覆盖 `background`，只留 `transform: scale(.95)`——**测速钮的渐变底必须保住**。调音器：`.string-btn.active`(L94) 去底留框并删 glow、`.ref-btn:not(:disabled)`(L122)、`.preset-field[aria-expanded="true"]`(L194)、`.custom-entry.active`(L209)、`.mini-chip.active`(L224) 去底留框；`.preset-option.active`(L203) 本无框，只留 accent 字 + ✓；`.settings-btn:active`(L152) 只留缩放 | 选中态 `background` 不再出现 `rgba(var(--primary-rgb)` / `rgba(var(--accent-rgb)`，`border-width` 仍为 1px；`.tap-btn.pulse` 的 `background-image` 仍是原渐变；`.knob-step:active` 背景与常态一致；360×900 与 320×720 各一张截图；`npm run check` 规则 1/2/3 全绿 | 已完成（`c420ba8`） | 2026-12-29 · `4.3-06.01` 第二轮清单 · 批一 |
| `4.3-06.03` | 批二 · 书架 / 阅读器去底留框 | P2 | 13 处。菜单项三处只留字色 + ✓：`.sort-opt.active`(L129)、`.view-opt.active`(L141)、`.mm-ts-opt.active`(L462)。按钮族九处去底留框：`.tag-chip.active`(L156，框染 primary、字 accent + 700，不再实心)、`.manage-btn.active`(L165)、`.card-edit-btn` 及 `:hover`(L235–241)、`.batch-btn.tag`(L315)、`.quick-tag.active`(L504)、`.tag-mode-btn.active`(L513)、`.split-page-btn.selected`(L602)、`.bm-add`(L627)、`.timer-do.go`(L660)。卡片多选 `.score-card.selected`(L194) 删 inset 与外发光，留 primary 框与左上 `.select-mark` | 书架筛选 chip 选中无填充、框仍在；卡片多选无 3px 外发光；阅读器计时条「结束」无底色；`npm run check` / `npm test` / `npm run regress:ui -- --serve` 全绿；两档截图 | 已完成（`90c1c7c`） | 2026-12-29 · `4.3-06.01` 第二轮清单 · 批二 |
| `4.3-06.04` | 批三 · 记录页筛选去底（分段切换已回滚） | P2 | 5 处（原 6 处，分段切换 3 组已撤回）。`.log-filter-option[aria-selected="true"]`(practice-log L87) 去底，只留 accent 字 + ✓；`.log-filter-option:active`(L86)、`.group-head:active`(L101) 按下不再铺底。~~三组分段切换改「字色 + 700 + 22×3 主色短杠」：记录页视图组 `.seg-btn.active`、范围组 `.seg.neutral .seg-btn.active`、计划三段 `.seg-btn.on`~~——**2026-12-29 真机验收 13、14 要求恢复原样，已整段回滚（`86d97c7`）**，仍为实心底 + `::before` 短杠全删。类型色不动（见 `4.3-06.01` C2：五色按内容库标签色核定，是口径例外） | 筛选菜单选中无底、✓ 显隐正常；列表项 / 分组头按下不再铺浅底；三段与三组分段恢复实心底（回归断言「三段选中为实心填充」原样）；深浅两组 × 360×900 / 320×720 回归 0 failure / 0 runtime-error；`check` 全绿 | 已完成（`c56989d`；分段切换部分 `86d97c7` 回滚） | 2026-12-29 · `4.3-06.01` 第二轮清单 · 批三 |
| `4.3-06.05` | 批四 · hover 浅底清理 | P3 | 3 处：设置外观选项 `.theme-option:hover`(settings.js L267)、顶栏设置 chip `.settings-chip:hover`(css/layout.css L365)、通用弹层「更多」`.extra:hover`(app-dialog.js L45)——删 hover 浅底，只改字色（`.version-chip:hover` 的框色保留不动） | hover 时三者 `background` 均为透明或原常态底；`npm run check` 全绿；桌面 Edge 悬停截图各一张 | 已完成（`5fca4bd`） | 2026-12-29 · `4.3-06.01` 第二轮清单 · 批四 |

## 待办池（挂账，不占项号）

> 口径见 TASK.md 维护规则第 25 条第 ⑤ 项：只写一句话 + 来源日期，等要开工时再分配 `版本-批次.次序`。

- **横屏切换**：GP 浮层展开时切不了横屏。2026-12-29 定「先通竖屏，再查横屏」（4.3-02 真机验收第 7 条）。要结论需在真机上复现一次（是应用不转、还是转了但浮层尺寸不对）。
- **浮层黑屏观察**：连 USB 时浮层会变灰，怀疑是系统屏幕调度 / 亮度策略接管，大概率非应用 bug；等断开 USB 后再复现一次定性（同上第 7 条）。

## 拍板记录

1. **2026-12-29 · 不合并 `gp-lite` 进主工程**：结论「保持独立 html，改打开方式与落盘」。依据：`sheet-reader.js:1570 / 1583` 是 `location.href` 同窗口导航，主文档卸载才是状态丢失根因；`player.html` 是 18,782 行 / 750 KB 的自包含构建产物（`engine/pages/player.template.html` + `engine/proto/` 30 个源文件经 `build-player.mjs` 内联），设计意图是「双击即开、`file://` 可用」；合并会同时毁掉独立产物、构建链与 `gs_0xx` 回归基线。**不再反复问「要不要合并」。**
2. **2026-12-29 · 路线定为「①落盘 + ②嵌入」**：路线① = 执行态落盘（`4.3-01`，正确性底座），路线② = 浮层嵌入（`4.3-02`，体验升级）。两者互不替代：①解决「状态在哪」，②解决「主文档别卸载」。
3. **2026-12-29 · 批次顺序 `4.3-01 → 4.3-02 → 4.3-03 → 4.3-04`**：批号即执行序；`4.3-03` 是观感与文档，可插空；`4.3-04` 依赖 01 + 02 稳定后才做（否则自动跳转等于自动丢状态）。
4. **2026-12-29 · `4.3-04.01` 定方案乙（自动开谱开关，默认关）**：不采用方案甲（1.5s 自动跳 + 取消条）。理由：`4.3-02` 之后开谱只是浮层展开、返回顺手，手动点的代价已经很小，自动跳的收益缩小而误跳风险（只想看条目信息时被强行带走、1.5s 来不及取消）变大。开关默认关、状态存 `localStorage`，是否改成默认开等真机用过再定。**甲作废，不再回头比选。**
5. **2026-12-29 · `4.3-03.02` 落点已指认**：指「计划开始后屏幕中间那组文字」（`1 / 5 条`、`模块一 新模块`、条目名、`时长 / 速度`、计时），评价是「简单又拥挤、没美感」；本批只调排版、不改信息种类，开工时先出 2–3 版稿供选。**不再回头问「是记录区哪一处」。**
6. **2026-12-29 · 批次编号改用「版本-批次.次序」数字体系**：废弃字母系列。理由：字母无语义（看到 `D2-5` 得先记 D2 是哪个批）、字母序不等于执行序（`G→H→J→I` 按字母读像 I 在前）、一档内曾并存两套前缀（`P5–P7` 与 `D1–D3` 事故）、下一档字母会与旧档撞名。数字体系恒可排序、自带版本、不耗尽；批名（执行台续跑 / GP 嵌入跳转…）承担语义，日常说话用批名。**0.4.2 及更早的字母编号冻结，不重编。**
7. **2026-12-29 · 交互态一律「只改文字色」**：真机验收反馈「不要加一圈边框和填充底色，不好看，整个工程都需要改掉」。定为全局规范，落在本档口径 7 与 `4.3-05.06`（先改 0.4.3 新增三处）+ `4.3-06`（全工程普查分批）。**不再讨论「要不要描边」**，只在普查清单里逐处确认改法。
8. **2026-12-29 · 浮层只属于计划内开谱**：书架直接点 GP 谱觉得「GP 里套 GP」观感别扭，改为回 `0.4.2` 整页直达；浮层顶栏的「完整播放页」一行也撤掉，改成播放页「更多」里的一项。落在 `4.3-05.02` / `.03`，口径见本档口径 8。**「更多」里那一项后来也撤了（见第 11 条）。**
9. **2026-12-29 · 播放页计时保留、浮条挪位**：计时功能不删——计划内开谱本来已隐藏它，它唯一发挥场合是「书架里单独开一首谱练一会儿」，那时没有执行台。浮条改为放在播放页**工具行下方**，去底色、只留一条 1px 细线。落在 `4.3-05.07`。**那条细线后来也去掉（见第 11 条）；整个浮条后来也撤掉、计时并入「更多」（见第 12 条），此条已作废。**
10. **2026-12-29 · 验收反馈编号口径**：主键只有 `版本-批次.次序`；讨论期 `Q1`/`第 n 条` 只作临时脚手架，不进文档；反馈只作「来源」写进任务表「来源」列；批次归属看在哪一版修；已收口批次项号冻结；挂账进待办池不占项号。全文见 `TASK.md` 维护规则第 25 条，本档已按此加「来源」列。
11. **2026-12-29 · 二轮真机反馈三条定案**：① 浮层与完整播放页已是同一套界面，任何往外跳的入口都不合理，「更多」里那一项整个撤掉（`4.3-07.03`）——**此前第 8 条「挪进更多」的做法作废**；② 执行台文字左右各留 32px 安全距（`4.3-07.04`，原 24px 贴边）；③ 播放页「暂停 / 结束记录 / 音轨」一律去底色块去描边、只靠字色，计时浮条下的 1px 细线也去掉（`4.3-07.07`）——**第 9 条「只留一条 1px 细线」作废**。三条同属口径 7「交互态只改文字色」，不再逐条确认。
12. **2026-12-29 · 三轮真机反馈两条定案**：① 浮层比直达播放页多一行标题栏，观感与「同一套界面」相悖 → 外层那条整个撤掉，标题栏与关闭钮都用播放页自己的（`4.3-08.01`），顶部安全区由播放页 `--shell-top-pad` 承担；② 播放页两套计时（顶栏计时浮条 + 「更多」里的记录）语义重叠，浮条的暂停 / 继续与播放暂停易混 → **计时功能整体并入「更多」的「记录本次练习」**，秒数只在那一行显示，谱面页零计时 UI（`4.3-08.02`）。**第 9 条「播放页计时保留、浮条挪位」就此作废**；接受的代价是记的是「播放器真正播过的时长」而非练琴墙钟时长（不开播放一直 0:00，点击时提示满 1 分钟再记）。

## 本档口径

1. **执行态唯一键**：`gs-plan-run`（`run.js` 的 `RUN_STATE_KEY`）。计划内抑制键 `gs-plan-run-v1`（`plan.js` `PLAN_RUN_KEY`）是另一件事，**两键不得合并、不得互相覆盖**。
2. **恢复优先于新建**：进入计划视图时若存在有效执行态 → 直接回执行台，不先渲染计划列表再跳，避免一帧闪跳。
3. **过期三判据**：`savedAt > 24h`、条目数不一致、已收工（`done.length >= items.length`）——命中任一即丢弃。
4. **嵌入不卸载**：`4.3-01` 落地后仍保留整页跳转路径（`4.3-02` 才替换入口），任何时刻都必须能用直达 URL 打开播放页。
5. **回归分层**：`4.3-01` / `4.3-02` 触及执行态与 `gp-lite` 播放页 → 深组四组全跑（360×900 与 320×720 × 深 / 浅）；`4.3-03.01` 触及播放页排版 → 两组 + 真机；`4.3-03.03` / 纯文档 → 只跑 `check`。
6. **真机申请**：本档手势 / 横竖屏 / 返回键结论一律由我在真机上给出；你未许可前只用本地 headless + 单测 + dev 包与验收清单（TASK §9 第 5 条）。
7. **交互态只用文字色**（2026-12-29 定，全局规范）：开关、chip、选中 / 激活 / 辅助标签一律**只靠文字颜色区分**，不加描边、不加填充底色。本批只改 `4.3-05.06` 指的三处；其余走 `4.3-06` 普查分批，不得顺手改。例外：确实需要形状承载语义（如拖拽抬起态、危险操作）可保留形态，但要在普查清单里写明理由。
8. **两种打开形态按入口分流**：**只有计划内开谱要浮层**（`keepPlanRun`）——书架直接点谱一律走原来那份完整产物（GP 整页直达 / PDF 应用内阅读器），不因浮层能力而改变书架路径。任何一处入口调整都要两个入口各测一遍，不许只测计划内。

## 技术落点

| 批 | 文件 | 改动性质 |
| --- | --- | --- |
| `4.3-01.01` / `.02` | `js/services/plan/run.js` | 实装 `saveRunState` / `loadRunState`（现为空实现，文件头已注明「接的时候把 KEY 和 JSON 序列化启用即可」） |
| `4.3-01.01` / `.03` | `js/components/plan.js` | `startRun` / `runNext` / 计时 tick / 视图切换 / 启动恢复五处调用；`PLAN_RUN_KEY` 在本文件，勿误删抑制逻辑 |
| `4.3-02.01` | `gp-lite/engine/pages/player.template.html` + `gp-lite/player.html`（生成物） | 加 `embed=1` 分支与三类 `postMessage`；`player.html` 只经 `npm run build:gp-lite` 重新生成，不手改 |
| `4.3-02.02` / `.03` | `js/components/sheet-reader.js` | 两处 `location.href`（1570 / 1583）改浮层打开；浮层骨架与关闭逻辑就近新增 |
| `4.3-02.02` / `.03` | `js/components/plan.js`（run 分节） | 执行台「开谱」按钮走浮层；返回后按 `4.3-01.01` 的态续跑 |
| `4.3-03.01` | `gp-lite/engine/pages/player.template.html`（同上生成链） | 计时浮条定位与横屏形态 |
| `4.3-03.02` | `js/components/plan.js`（执行台 run 视图渲染段） | 只调排版与样式，不改数据；具体行号开工时定位 |
| `4.3-03.03` | `TASK.md` §4.1 表 | 三条状态回写 |
| `4.3-05.01` / `.02` / `.03` | `js/components/sheet-reader.js` | PDF/图片分支补「记来源视图 → 返回切回」；`openGpLiteFromScore` 按 `keepPlanRun` 分流（浮层 / 整页直达）；浮层顶栏撤逃生行、加 `gs-gp-request-full` 消息处理 |
| `4.3-05.03` / `.07` | `gp-lite/engine/pages/player.template.html` + `gp-lite/player.html`（生成物） | 「更多」面板在 `embed=1` 时多一项「完整播放页」；`.timer-bar` 由顶栏下挪到工具行下、去底色留细线；只经 `npm run build:gp-lite` 重建，不手改产物 |
| `4.3-05.04` / `.05` / `.06` | `js/components/plan.js`（`.run-body` 样式组 + `runHTML`） | 字号上调、模块名去描边、开谱改条目名右侧角标、`.run-auto` 只改字色 |
| `4.3-07.03` | `gp-lite/engine/pages/player.template.html` + `gp-lite/player.html`（生成物）、`js/components/sheet-reader.js` | 删 `#embed-full-section` / `#embed-full` / `.more-link` 样式 / `__GS_GP_EMBED` 里发 `gs-gp-request-full` 的块；外层删同名消息分支与 `gpEmbedDirectUrl` |
| `4.3-07.04` | `js/components/plan.js`（`.center-body.run-body`） | 左右内边距 24px → 32px |
| `4.3-07.07` | `gp-lite/engine/pages/player.template.html` + `gp-lite/player.html`（生成物） | `.timer-bar` 去 `border-bottom`；`.timer-do` / `.timer-do.go` / `.track-entry` 去描边去底色块，只留字色 |
| `4.3-08.01` | `js/components/sheet-reader.js`、`js/components/styles/sheet-reader-styles.js`、`gp-lite/engine/pages/player.template.html` + `gp-lite/player.html`（生成物） | 删 `.gp-embed-bar` / `.gp-embed-title` / `#gpEmbedClose` / `gpEmbedTitleEl`；播放页 embed 下恢复 `#app-back` 并改发 `gs-gp-request-close`（新增 `closeGpEmbedFromPlayer()`），顶部安全区改走 `--shell-top-pad` |
| `4.3-08.02` | `gp-lite/engine/pages/player.template.html` + `gp-lite/player.html`（生成物） | 删顶栏 `#timer` / `#timer-bar` DOM / 计时样式块 / `pageTimer` 全套 / `gs-gp-timer` 上报；`setLogSaveState()` 带时长（新增 `loggedDurationSec`）；`setMoreOpen(true)` 时刷一次文案 |
| `4.3-06.02` | `js/components/styles/metronome-styles.js`、`js/components/tuner.js` | 选中态删 `background` 留 1px 框；无框菜单项只留字色 + ✓；按下态不再覆盖 `background`（测速钮保渐变） |
| `4.3-06.03` | `js/components/styles/sheet-reader-styles.js` | 菜单项去底留字色；chip / 管理钮 / 角标 / 批量钮 / 拆分格 / 书签钮 / 计时条结束钮去底留框；卡片多选删 inset 与外发光 |
| `4.3-06.04` | `js/components/practice-log.js`、`js/components/plan.js` | 记录页筛选与按下态去底；三组分段切换改短杠（类型色不动） |
| `4.3-06.05` | `js/components/settings.js`、`css/layout.css`、`js/components/app-dialog.js` | 三处 hover 浅底删除，只改字色 |

## 边界

- 只动「执行态 → 状态恢复」「打开方式 → 浮层」「播放页顶栏与计时浮条定位」三件事；不顺手扩功能。
- `gp-lite` 的**解析与音频内核一行不改**：`engine/proto/` 下的 `parser.js` / `model.js` / `gpif.js` / `audio-bus.js` / `audio-scheduler.js` / `tone-lib.js` / `tab-render-svg.js` / `tab-layout.js` 等全部保持原样。
- 不新开 `CURRENT_TASK-*` 副本、不改本文件名、不另建方案专档（TASK 维护规则 11 / 12 / 15 / 22）。
- 临时文件只落 `D:\guitarshell-tmp\<批号>\`（如 `4.3-01`），收尾整目录删除，不落 `%TEMP%`、不落项目目录（TASK 维护规则 16）。

## 明确不动

- `js/services/storage/db.js`：DB 版本保持 `v7`，不加表、不加字段。
- `js/components/practice-log.js`：`0.4.2 · E3` 已定的「按一次执行分组」逻辑不动（`buildListRows` 分组键保持 `run#runId`）。
- `js/services/plan/templates.js`：预设计划模板 A / 模板 B 两条内容不动（等 `P4` 清单）。
- `gp-lite/engine/proto/`：全部源文件不动（见「边界」第二节）。
- `gp-lite/editor.html` / `chordpro.html`：本档不碰。
- `sw.js` 的 `ASSETS_TO_CACHE`：`4.3-02` 不新增静态文件，清单不动；若确需新增（如独立浮层样式文件），必须同批改 `APP_VERSION` 与 `CACHE_HASH` 并重跑 `check`。
- `.github/workflows/ci.yml`：本档不动 CI 口径。

## 回归与发布口径

- 每批完成顺序：`npm run check` → `npm test` → `npm run regress:ui -- --serve`（`4.3-01` / `4.3-02` 必须四组全跑，不许四抽一）。
- `4.3-01` 额外：`node --test tests/plan-run-progress.test.mjs` 与新增的执行态往返单测。
- `4.3-02` 额外：`gs_016` / `gs_029` / `gs_030` 三支脚本 + `900×360` 横屏一遍；浮层内「更多」面板展开需单独验。
- `4.3-03.01` 额外：360×900 与 720×320 各截一张计时中浮条位置图（存 `D:\guitarshell-tmp\4.3-03\`，不提交）。
- 出包与真机：每批收尾给「dev 包 + 验收清单」，**不在真机上做任何未获许可的操作**。
- 发布：本档全部批次验收通过后，由我说「发布」才 bump `0.4.3` / `169`、合 `main`、打 tag、发 Release（TASK §6.1 三条硬门禁）。

## 执行记录

### `4.3-01` 执行台续跑（`0ea2257`，2026-12-29）

- **落点**：`js/services/plan/run.js` 实装 `saveRunState` / `loadRunState` / `clearRunState` / `isRunStateStale`（原为预留空实现）；`js/components/plan.js` 接五处——`startRun` 新建即写、`runNext` 每条完成或跳过写、计时 tick 每 5s 节流写、`pagehide` 与 `visibilitychange` 补写、`boot` 里 `restoreRun` 恢复；`endRun` 与 `onDataChanged`（数据整体替换）清盘。
- **关键断言**（本地 headless 端到端，探针 `D:\guitarshell-tmp\4.3-01\probe-run-restore.mjs`）：新建后落盘 `index=0 / items=3`；完成第 1 条后落盘 `index=1`；**整页重开再切计划页 → 自动回执行台，读 `2 / 3 条`、当前条目「条目二」、计时 `00:02` 继续走**；收工后键已清；`runtime-error` 0。
- **过期与降级**：三判据（>24h / 条目数变 / 已收工）命中即清键、不弹提示；坏 JSON、空结构同样清；`localStorage` 不可用或配额满时静默降级。
- **门禁**：`npm run check` 通过（v0.4.2 / 72 个 JS 文件 / 规则 1–3 全 0）；`npm test` **337/337**（新增 `tests/plan-run-state.test.mjs` 11 项）；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error**（360×900 与 320×720 × 深 / 浅四组全跑）。
- **异常**：无。

### `4.3-02` GP 嵌入式无缝跳转（`0e17c86`，2026-12-29）

- **落点一 · 播放页双模式**（`gp-lite/engine/pages/player.template.html`，经 `npm run build:gp-lite` 重建 `player.html` 751,469 字节 / 31 模块）：`</style>` 前加 embed CSS 三块（`html[data-embed="1"] body{height:100%}`、`.shell{height:100%;max-width:none;--shell-top-pad:8px}`、`#app-back{display:none}`）；`<body>` 后立即执行脚本读 `?embed=1` → 设 `window.__GS_GP_EMBED` / `data-embed="1"` / `window.__GS_GP_POST()` 并发 `gs-gp-ready`；载入失败分支发 `gs-gp-request-close{reason:'load-failed'}`；`paintPageTimer()` 末尾发 `gs-gp-timer{ms,running}`。**非 embed 路径由 `if (!embed) return;` 单一守卫挡住，零改动。**
- **落点二 · 阅读器浮层**（`js/components/sheet-reader.js` + `styles/sheet-reader-styles.js`）：新增 `<div class="gp-embed" id="gpEmbed" hidden>` + `<iframe id="gpEmbedFrame">`（顶栏 = 关闭钮 / 谱名 / 「完整播放页」逃生入口）；`openGpEmbed(embedUrl, name, directUrl)` 同时算出带 `embed=1` 的嵌入 URL 与不带 embed 的直达 URL；`openGpLiteDraft` / `openGpLiteRecord` 两处 `location.href` 换成 `openGpEmbed`；`window` 收 `gs-gp-request-close` 自动关浮层并提示；层注册 `trackLayer('gp-embed', …, {blocksNavigation:true})`，关闭走 `closeGpEmbed()`（清 `about:blank` → 整页销毁即停音频，故不需另发停音频消息）；`disconnectedCallback` 收浮层与消息监听。
- **落点三 · 执行台不再切 Tab 丢视图**：`openBoundScore` 改成 GP 先判格式、GP 走浮层就不再把主视图切到乐谱 Tab；浮层因挂在阅读器 shadow DOM 里必须宿主可见才渲染，改由 `openGpEmbed` 临时切到「乐谱」Tab 并在关浮层时切回原 Tab（执行台 `state.view='run'` 全程未动）。
- **与任务书原文的两处差异（如实记）**：① 任务书写「隐藏自带返回顶栏」，实际**只隐藏 `#app-back` 返回钮**，保留 `#topbar` 的标题、计时钮、更多钮（整条顶栏隐藏会丢两个有用入口）；② 任务书写「关浮层时向 iframe 派 `postMessage` 停音频」，实际用**清空 iframe src**取代——整页销毁比发消息更彻底，且少一条长期维护的消息通道。
- **关键断言**（本地 headless 端到端，探针 `D:\guitarshell-tmp\4.3-02\probe-gp-embed.mjs`）：开谱前执行台 `2 / 3 条`；开谱后主文档存活标记仍在（`alive-1`，**未整页跳转**）、iframe `src` 带 `embed=1`、iframe 内 `data-embed="1"`、自带返回钮 `display:none`、谱面壳高 708、9 个 svg；点关闭 → 浮层隐藏、`src=about:blank`、**自动切回 `view-plan`、`view='run'`、仍读 `2 / 3 条`、计时 `00:02` 继续走**；runtime-error 0。
- **横屏断言**（探针 `D:\guitarshell-tmp\4.3-02\probe-gp-embed-landscape.mjs`，900×360）：iframe 视口 900×316、谱面壳 900×316 贴底、`overflowX/Y = 0/0`、浮层内「更多」面板 `aria-expanded=true` 且 560×292 落在视口内。
- **门禁**：`npm run check` 通过（SW 缓存键自动回填 `he8d749d5`）；`npm test` **337/337**；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error**（360×900 与 320×720 × 深 / 浅四组全跑）；`gs_016` **58/58**、`gs_029` 360/deep 通过、`gs_030` 360/deep 通过。
- **留给真机（未在本地验）**：硬件返回两段式（第一次关浮层、第二次退计划列表）、横竖屏切换不黑屏、浮层内双指缩放、同一条 GP 直达页与浮层内小节数肉眼比对。
- **异常**：无。临时产物 `D:\guitarshell-tmp\4.3-01\` 与 `D:\guitarshell-tmp\4.3-02\`（探针 + 独立 Edge profile）保留到本档收尾一并删除。

### `4.3-03` 观感与文档（`.01` = `37b0db6`；`.02` 待选稿；`.03` 随本次文档提交）

- **`.01` 落点**（`gp-lite/engine/pages/player.template.html`，重建 `player.html` 751,641 字节）：`.timer-bar` 从 D2 的「绝对定位悬浮在谱面右上」改回**顶栏正下方一整行淡底条并回到文档流**——`position: static` / `width: 100%` / `border-radius: 0` / 无边框只留 1px 下细线 / 底 `rgba(var(--accent-rgb), .07)` / 无投影；计时不跑时带 `hidden` 不占高度。横屏矮视口（`orientation: landscape` 且 `max-height: 480px`）再收一档间距与字号，**不做右侧竖条**（竖条会盖住工具行右端的倍速 / 状态 / 折叠钮，已否掉）。`placePageTimerBar()` 退化为空函数（位置交给 CSS），`resize` / `orientationchange` 监听保留。
- **`.01` 断言**（探针 `D:\guitarshell-tmp\4.3-03\probe-timer-bar.mjs`，直达模式 `player.html?draft=1`）：竖屏 360×900 与横屏 900×360 各一次——浮条底边 ≤ 谱面顶边（竖屏 bar 48→77 / viewer top 79；横屏同）、浮条顶边 ≥ 顶栏底边、高 29（横屏 29）、与工具行零重叠、`overflowX 0`、计时在走（`00:03`）。截图 `timer-360x900.png` / `timer-900x360.png`。
- **`.01` 门禁**：`npm run check` 通过；`npm test` **337/337**（首轮曾被 `sheet-u2-shell` 两条外壳硬规则绊住——字号只许 10/11/12/14/16/20、`box-shadow` 只许走 `var(--shadow-color)`，把 13px 改 12px、删掉 `box-shadow: none` 后转绿）；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error** 四组。
- **`.03` 落点**（`TASK.md` §4.1）：#4 绑谱条目跳转 + 内嵌节拍器 → 已完成（`b2a3e85` / `a1d11df`）、锚点列改「已撤锚」；#9 GP-lite 计划内抑制自记 → 已完成（`b2a3e85`，键名 `gs-plan-run-v1`）；#10 谱面页 / 播放页开始计时入口 → 已完成（`d94d753`）。`grep RESERVED` 在 `js/` 下 0 命中，与三条撤锚一致。
- **`.02` 三版稿**（真实执行台页面注入 CSS 变体后截图，未改仓库代码；探针 `D:\guitarshell-tmp\4.3-03\probe-run-layout.mjs`，图 `run-before.png` / `run-A.png` / `run-B.png` / `run-C.png`）：
  - **A「分层居中」**：进度做成浅色胶囊 → 模块名小字 → 条目名 22px 主角 → 时长 / BPM → 要求 → 44px 细短线 + 计时 34px，全程居中。
  - **B「左对齐编辑稿」**：进度小字打头 → 条目名 24px → 模块名方框标签靠左 → 时长 → 要求 → 全宽细线 + 计时右对齐压底。
  - **C「计时优先」**：条目名降到 18px/600 → 模块 / 时长 / 要求收成小字 → 计时放大到 52px 成为视觉中心。
  - 三版都**只动间距 / 字号 / 颜色 / 线条**：不加文案、不加字段、不改数据链路（口径 5）。
  - **定稿 = B，已落地 `e2d0f44`**：`runHTML` 两处 `center-body` 加 `run-body` 类并把「条目名」提到「模块名」之前；样式新增 `.center-body.run-body` 与 `.run-body .run-*` 一组（进度字母距、条目名 24px、模块名方框标签用 `--r-chip` / `--fs-micro`、要求取消 320 限宽、计时 30px 右对齐 + 全宽细线）。**作用域只到 `.run-body`**：随手练那一屏仍走 `.center-body` 居中版，未受影响。
  - **落地断言**（探针 `D:\guitarshell-tmp\4.3-03\probe-run-final.mjs`）：360×900 与 320×720 两档都读 `1 / 3 条`、条目名不溢出（`scrollWidth ≤ clientWidth`）、计时右缘贴容器右缘（±2px）、`overflowX 0`、条目名 top 小于模块名 top（顺序正确）；完成一条后进度转 `2 / 3 条` 且排版不回退；runtime-error 0。截图 `run-final-360.png` / `run-final-320.png`。
  - **落地门禁**：`npm run check` 通过；`npm test` **337/337**；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error** 四组。
- **异常**：`npm test` 首轮 1 红（上面 `sheet-u2-shell` 两条），改后 0 红；除此之外无异常。


### `4.3-04` 绑谱跳转入口（`32c2112`）

- **落点**（`js/services/plan/run.js` + `js/components/plan.js`）：
  - `run.js` 新增 `AUTO_SCORE_KEY = 'gs-plan-auto-score'`、`isAutoScoreOn()`、`setAutoScoreOn(on)`，读写走与执行态同一套 `storage()` 降级（隐私模式 / 配额满 / node 环境一律返回 `false`，不抛错）；值写 `'1'` / `'0'`，脏值按关处理。
  - `plan.js` 执行台顶栏（`.sub-top`）右侧加 `.run-auto` 开关，`aria-pressed` 表情态；**该计划一条绑谱条目都没有时不渲染**，不白占顶栏位置。
  - 自动触发只挂三个时机：`startRun`（开一轮）、`runNext`（换到下一条）、开关**刚打开**那一刻。恢复态（重开应用回执行台）**不自动弹**——续跑本来就在练，不该被浮层挡住。
  - 去重键 `runId:index` 记在 `this._autoScoreKey`：同一条目自动开过就不再开，关掉浮层返回不会重复弹、不闪；新的一轮 `startRun` 清空。
  - 触发后仍走原 `openItemScore`（写 `gs-plan-run-v1` 抑制键 → 交给阅读器按格式分派），PDF / GP 同一条路径，与手动点「开谱」完全一致。
- **断言**（探针 `D:\guitarshell-tmp\4.3-04\probe-auto-score.mjs`；书架里塞两条假 GP 记录，只验「弹没弹浮层」，不验播放内容；浮层用 `MutationObserver` 抓 `hidden` 属性变化）：
  - 默认关：进绑谱条目 a1 → `aria-pressed=false`、`gs-plan-auto-score` 键**不存在**、浮层 0 次、`gs-plan-run-v1` 未写。
  - 点开关 → `aria-pressed=true`、键落 `'1'`、当前绑谱条目 a1 立即弹 1 次、抑制键 `itemId='a1'`。
  - 完成 a1 → a2（未绑谱）：浮层 0 次（开关开着也不跳）。
  - 完成 a2 → a3（绑谱）：浮层恰好 1 次（不是 0 也不是 2，即不重复不闪）。
  - 320×720：开关 `right=304 ≤ 320`、不压标题、不压底栏、`overflowX 0`。
  - 杀进程重开 → 点计划 Tab 恢复执行台 `view='run' / index=2`：开关仍是开、键仍在、浮层 0 次（续跑不自动弹）。
  - runtime-error 0。截图 `auto-off-360.png` / `auto-on-360.png` / `auto-320.png` / `auto-reload.png`。
- **门禁**：`npm run check` 通过；`npm test` **338/338**（新增 `tests/plan-auto-score.test.mjs` 6 项：默认关 / 开 / 关 / 脏值按关 / 无 localStorage 降级 / 写抛错不打断）；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error** 四组。
- **异常**：首轮探针因假 GP 载入失败后浮层约 100ms 内自关，`setInterval` 轮询错过可见窗口，误报「a3 没弹」；改 `MutationObserver` 抓 `hidden` 属性变化后通过。另首轮误把「重开后开关消失」判为失败，实为没点计划 Tab（恢复入口在计划视图），补点 Tab 后正常。


### `4.3-05` 验收反馈修复（`8bde5bd`，2026-12-29）

- **落点一 · 阅读器返回来处 + 书架进 GP 走整页**（`js/components/sheet-reader.js`）：
  - `.01` 新增 `boundReturnTab`；`openBoundScore` 的 PDF / 图片分支开谱前记下当时 `.view-section.active` 的 id，`closeReader` 末尾若记下的视图不是 `view-reader` 就点回该 Tab。GP 分支已有 `gpEmbedReturnTab` 同款机制，未动。
  - `.02` `openGpLiteDraft` / `openGpLiteRecord` 在算出 `direct` 后按来源分流：`!opts.keepPlanRun` → `location.href = direct`（整页直达）并返回；计划内才继续 `params.set('embed','1')` 走 `openGpEmbed`。全仓只有 `plan.js:openItemScore` 传 `keepPlanRun: true`。
  - `.03` `readerHTML` 删掉顶栏 `#gpEmbedFull`（浮层顶栏只剩关闭钮 + 谱名）；`onGpEmbedMessage` 新增 `gs-gp-request-full` 分支，用浮层记着的直达 URL 整页跳；原按钮的 click 绑定删除、留注释。
- **落点二 · 播放页「更多」补逃生项 + 计时浮条挪位**（`gp-lite/engine/pages/player.template.html`，经 `npm run build:gp-lite` 重建 `player.html` 753,148 字节 / 31 模块，`editor.html` 453,539 字节）：
  - `.03` 新增 `.more-link` 样式（无边框无底色、`--primary` 字、12px/700）；「更多」面板 `log-save` 之后加 `<div class="more-section" id="embed-full-section" hidden>`；JS 在 `enableSheetDrag(morePanel, …)` 之后判 `window.__GS_GP_EMBED`，为真才显该分区，点击 `setMoreOpen(false)` 后 `__GS_GP_POST('gs-gp-request-full')`。不带 `embed` 的直达页永远隐藏该项。
  - `.07` `.timer-bar` 由「顶栏正下方」挪到「工具行（`.toolbar`）下方、谱面（`.viewer`）之前」，`background: rgba(var(--accent-rgb), .07)` → `none`，只留 1px 下细线；横屏紧凑档沿用。
- **落点三 · 执行台字号 / 开谱角标 / 开关只改字色**（`js/components/plan.js` 的 `.run-body` 样式组 + `runHTML`）：
  - `.04` 进度与模块名 12px；模块名去掉 `border` / `padding` / `--r-chip`，回纯文字灰字；`run-meta`（时长 · BPM）与 `run-req`（练习要求）14px、要求行高 1.6；条目名 24 与计时 30 不动。
  - `.05` 新增 `.run-title-row`（`display:flex; align-items:flex-start`）：条目名 `flex:1 1 auto`，开谱改成该行右侧 `icon-btn run-score-badge`（`icon('music', 18)`，仅 `it.refHash` 时渲染，仍带 `data-act="run-score"`）；底部删掉开谱键，只留「跳过 / 完成」两键（`.bottom .btn{flex:1 1 0}` 自动撑满）。
  - `.06` `.run-auto` 去 `border` / `background`，搭 `border=0`、`background:none`，开态只 `color: var(--accent-text)`、关态 `--muted`。
- **断言**（探针 `D:\guitarshell-tmp\4.3-05\probe-4.3-05.mjs`，CDP + 独立 Edge profile）：
  - `.01` 执行台为当前视图 → 调 `openBoundScore` 开一张 PNG 谱：期间 `view-reader` + `reading=true`，`closeReader()` 后 `active=view-plan`。
  - `.02` 在书架调 `openBoundScore` 开 GP：落地 `location.href = …/gp-lite/player.html?scoreId=N&format=gp`，`search` 不含 `embed=1`、浮层 `#gpEmbed` 全程保持隐藏。
  - `.03` 浮层 DOM 里 `#gpEmbedFull` 已不存在；独立挂 `?embed=1` 的播放页 iframe：`__GS_GP_EMBED=true` / `data-embed="1"`、`#embed-full-section` 存在且不隐藏、项文案「完整播放页」、该项 `border=0px` / `bg=rgba(0,0,0,0)` / 12px。
  - `.04` 字号实测 `prog 12 / mod 12 / meta 14 / req 14 / name 24`，模块名 `border 0px`、`padding-left 0px`。
  - `.05` 角标在标题行内、在条目名右侧、距右边缘 ≤40（360 与 320 两档），底栏按钮恰为 `跳过|完成`、底栏无 `run-score`。
  - `.06` 开关两态 `border=0px`、`bg=rgba(0,0,0,0)`，开关前后 `color` 不同。
  - `.07` `#timer-bar` 位于 `.toolbar` 之后、`.viewer` 之前（`prev=toolbar / next=viewer`），`.timer-bar` 背景 `rgba(0,0,0,0)`。
  - 全段 `runtime-error 0`；截图 `run-360-off.png` / `run-360-on.png` / `run-320.png` / `player-spec-360.png`。
- **门禁**：`npm run check` 通过（v0.4.2 / 72 个 JS 文件 / 规则 1–3 全 0，SW 缓存键回填随提交）；`npm test` **338/338**；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error**（360×900 与 320×720 × 深 / 浅四组全跑）。
- **回归脚本加固（本批同批做）**：`scripts/regress-ui-cdp.mjs` 三处补等待——`freshLoad` 把固定 `sleep(4800)` 换成「轮询 `guitar-plan` / `guitar-settings` 的 shadowRoot 就绪」，新增 `waitPlanReady`（等首页三段到齐，落到子页时先点 `data-act="back"` 归位最多两次）与 `waitSettingsReady`（等设置组件升级出 `open()` 与 4 个外观 chip），并把外观断言里 `themeUi.otherCk.join` 的空值崩溃加了兜底。原因：每轮 `freshLoad` 都清浏览器缓存 + SW 换版要重新预缓存，首帧明显变慢，固定 sleep 会拍到半挂载状态，表现为「`panel.open is not a function`」「320 首页三段 undefined」这类假红。
- **异常**：① 首轮回归 3 条假红（`panel.open`），`git stash` 对照基线为绿，定位到冷加载抢跑而非产品缺陷，加固等待后转绿；② 中间两轮又出现 320 首页三段 `undefined`，同样由组件未就绪 / 落在子页导致，`waitPlanReady` 加归位逻辑后连跑三轮 0 failure；③ 本批不再有 SKIP（此前「阅读器未回到书架态」的 SKIP 也随等待加固消失）。

### `4.3-07` 二轮真机反馈（2026-12-29）

- **来源**：`4.3-05` 的 dev 包（`bd1d20e`）真机验收后带回——第 1/2/5/6 条通过，第 3/4/7 条要求再改。按 TASK 维护规则第 25 条，反馈不另立 `Q` 系列，直接拆成本批三项（`.03` / `.04` / `.07`，项号沿用反馈序号）。
- **落点一 · 撤掉「完整播放页」出口**（`4.3-07.03`）：
  - `gp-lite/engine/pages/player.template.html`：删 `.more-link` 样式块（含 `:active`）、「更多」面板里 `<div id="embed-full-section">` 整个分区、`enableSheetDrag(...)` 之后那段 `if (window.__GS_GP_EMBED) { … __GS_GP_POST('gs-gp-request-full') }` 的 JS。
  - `js/components/sheet-reader.js`：删 `onGpEmbedMessage` 里的 `gs-gp-request-full` 分支与模块级 `gpEmbedDirectUrl`（声明、tearDown 重置、`openGpEmbed` 赋值共三处）；`openGpEmbed` 的第三参 `directUrl` 保留，只用于「浮层节点缺失时退回整页」的兜底。
  - 改完 `npm run build:gp-lite` 重建：`player.html` 752,314 字节 / 31 模块，`editor.html` 453,539 字节。
- **落点二 · 执行台左右内收**（`4.3-07.04`）：`js/components/plan.js` 的 `.center-body.run-body` 由 `padding: 22px 24px` 改为 `22px 32px`——原稿文字几乎贴屏边（真机反馈「向中间收拢一点，给左右两边留安全距离」）。
- **落点三 · 播放页去底色块与细线**（`4.3-07.07`）：
  - `.timer-bar` 删 `border-bottom: 1px solid var(--line)`（上一批留的那条分隔线，用户要求也去掉），整条纯文字。
  - `.timer-do`（暂停）由 `border: 1px solid var(--line-strong)` + `background: var(--surface-raised)` 改为 `border: 0; background: none`，`padding` 收成 `4px 2px`，热区靠 `::after` 由 `inset: -9px -4px` 扩到 `-11px -8px` 补足；`:active` 从换底色改为 `opacity: .7`。
  - `.timer-do.go`（结束记录）去掉 `border-color` 与 `rgba(var(--accent-rgb),.12)` 底色，只留 `color: var(--accent-text)` + `font-weight: 800`。
  - `.track-entry`（工具行「音轨」）去掉 `background: var(--accent-soft)` 与 `border-color: var(--accent)`，改 `border: 0; background: none`，只留 accent 字色；`.ghost-btn` 基类未动（其它按钮要靠它）。
- **断言**（探针 `D:\guitarshell-tmp\4.3-07\probe-4.3-07.mjs`，CDP + 独立 Edge profile，360×900 / 320×720 两档）：
  - `.03` embed 与直达**两种模式各查一遍**：`#embed-full-section` / `#embed-full` 均不存在，页面里搜「完整播放页」0 命中；embed 侧 `__GS_GP_EMBED=true` / `data-embed="1"`。
  - `.04` 两档 `padding-left/right = 32px`；360 首行文字实际偏移 32px；320 下 `.run-req` 右缘距屏边 32px（≥28 门槛）。
  - `.07` 两种模式下 `.timer-bar` 的 `border-bottom-width=0` / `background` 透明；`#timer-pause`、`#timer-end`、`#track-entry` 三者 `border=0px` / `background=rgba(0,0,0,0)`；结束记录与音轨仍为 accent 字（`rgb(168,67,27)`）、暂停键为正文色（`rgb(43,39,34)`）。
  - 全段 `runtime-error 0`；截图 `run-360.png` / `run-320.png` / `player-embed-360.png`。
- **门禁**：`npm run check` 通过（v0.4.2 / 72 个 JS 文件 / 规则 1–3 全 0，SW 缓存键 `h4de6ddaa → h0ef7ffa8` 随提交）；`npm test` **338/338**；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error**（四组全跑）。
- **异常**：无。回归脚本上一批的加固已生效，本轮首跑即全绿。
- **留给真机**：`.timer-do` 去底色块后「暂停 / 结束记录」只剩文字（11px、`padding 4px 2px`），热区靠 `::after` 外扩到约 22px 高——是否够手指点按需真机确认；若偏小，下一批把 `::after` 上下扩到 `-14px`。
- **真机复验结果（2026-12-29，dev 包 `GuitarShell-dev-20261229-1824-677c6a8.apk`）**：第 1 条（执行台内收）、第 4 条（音轨去底色）、第 5 条（热区）通过；`.03` 通过；`.07` 通过。带回两条新问题，拆成 `4.3-08`：浮层多一行标题栏（`.01`）、播放页计时与「更多」里的记录语义重叠（`.02`）。

### `4.3-08` 三轮真机反馈（2026-12-29）

- **来源**：`4.3-07` 的 dev 包（`677c6a8`）真机验收后带回——第 1/2/5 条通过（第 2 条「浮层多一行标题栏」判定为问题、第 3 条「计时器是否必要」展开成方案讨论），第 4 条通过。按 TASK 维护规则第 25 条，反馈仍只作「来源」写进任务表，不另立 `Q` 系列；本批两项沿用反馈序号 `.01` / `.02`。
- **落点一 · 浮层去重复标题栏**（`4.3-08.01`）：
  - 根因：外层 `.gp-embed` 自带一条 `.gp-embed-bar`（关闭钮 + `#gpEmbedTitle` 谱名），iframe 里的播放页又有自己的 `#topbar`（谱名 + 返回钮）——两层叠着，比书架直达的完整播放页多出一行。**该撤的是外层那条**：播放页 `#topbar h1` 本身就是谱名，两层同构才算「同一套界面」。
  - `js/components/sheet-reader.js`：删 `.gp-embed-bar` 整段 DOM、`gpEmbedTitleEl` 变量、`openGpEmbed` 里的 `gpEmbedTitleEl.textContent = name || '谱面'`、`$('gpEmbedClose')` 事件绑定（`name` 参数保留不动两处调用签名，`directUrl` 仍作节点缺失兜底）。
  - `js/components/styles/sheet-reader-styles.js`：删 `.gp-embed-bar` / `.gp-embed-title` 两条；`.gp-embed` 仍 `position:fixed; inset:0; flex column`，`.gp-embed-frame` 仍 `flex:1 1 auto; height:100%`，于是 iframe 直接铺满整屏。
  - `gp-lite/engine/pages/player.template.html`（embed 分支）：删 `html[data-embed="1"] #app-back { display: none; }`，返回钮在 embed 下恢复显示；点击改为 `window.__GS_GP_EMBED ? closeGpEmbedFromPlayer() : goBackToApp()`。新函数 `closeGpEmbedFromPlayer()` 走 `leavingGpLite` 守卫 → `stopVoiceDemo()` → `stopPlayback('', {keepLine:false, suspend:true, saveSession:false})` → `resetPracticeSessionPosition()` → `__GS_GP_POST('gs-gp-request-close')`；embed 下把 `aria-label` / `title` 改成「关闭谱面返回」。原因：`goBackToApp()` 在 iframe 里只翻自身历史，退不出浮层。embed 下不做「等竖屏恢复最多 1.2 秒」的收尾——浮层只覆盖视口，转屏由外层决定。
  - 顶部安全区：`html[data-embed="1"] .shell` 的 `--shell-top-pad` 由 `8px` 改为 `max(8px, env(safe-area-inset-top, 0px))`，`padding-bottom` 同理——外层没有标题栏后，避让状态栏的责任移到播放页自己身上。
- **落点二 · 播放页计时并入「更多」**（`4.3-08.02`）：
  - 根因：播放页**有两个按钮在做同一件事**——顶栏「计时练习」→ 浮条 →「结束记录」走 `pageTimer`（手动开停）写一条 practice log；「更多」里的「记录本次练习」走 `practiceTimer`（跟播放自动累计）也写一条。两套并存，浮条的「暂停 / 继续」还容易与播放的「暂停 / 继续」混淆。
  - 删：顶栏 `#timer` 图标钮、`#timer-bar` 整段 DOM（`#timer-dot` / `#timer-clock` / `#timer-state` / `#timer-pause` / `#timer-end`）、计时样式块（`.timer-bar` 及其横屏紧凑档、`.timer-dot` / `.timer-clock` / `.timer-state` / `.timer-do` 全套）、`pageTimer` 全套逻辑（`READER_TIMER_KEY`、`readPageTimer` / `writePageTimer` / `pageTimerSecondsOf` / `fmtPageTimer` / `paintPageTimer` / `startPageTimerTick` / `stopPageTimerTick` / `persistPageTimer` / `syncPageTimer` / `placePageTimerBar` 及对应元素引用与三个 `onclick`）、`gs-gp-timer` 上报、`renderWindow` 之后的 `placePageTimerBar()` 重定位、折叠切换时的重定位与 `PLAN_RUN_LOCK` 那段 `syncPageTimer()`。
  - 改：`setLogSaveState()` 带时长——计划内 `计划内 · 不重复记`；已记录 `已记录本次 · m:ss`；未记录 `记录本次练习 · m:ss`（`practiceDurationText()` 复用）。新增 `let loggedDurationSec`，`savePracticeRecordFromPage()` 成功时赋值；`setMoreOpen(true)` 打开面板那一刻补一次 `setLogSaveState()`（不做每秒重绘）。
  - 不动：阅读器（PDF / 图片）的计时链路（`js/components/reader-log.js` + `gs-reader-timer-v1`）一行未改——那边没有播放器，「结束记录」直接 `dbService.addLog` 落库，是另一种用途。
  - 代价（已与用户确认并接受）：合并后只能基于 `practiceTimer`，记的是「播放器真正播过的时长」而非练琴墙钟时长——不开播放一直 `0:00`，点击时提示「满 1 分钟后再记录」。
- **连带修测试**：`gp-lite/engine/tests/sheet-s3-back.test.mjs` 原断言「`appBackBtn` 恒定直连 `goBackToApp`」随 `.01` 失效，改为「embed 下走 `closeGpEmbedFromPlayer` 并发 `gs-gp-request-close`、直达页仍走 `goBackToApp`」，并补 `closeGpEmbedFromPlayer` 体内三条断言。该文件是 CRLF，改动用 node 脚本按行精确替换（`D:\guitarshell-tmp\4.3-08\patch-s3-back.mjs`）。
- **断言**（探针 `D:\guitarshell-tmp\4.3-08\probe-4.3-08.mjs`，CDP + 独立 Edge profile，360×900）：
  - `.01` 浮层内 `.gp-embed-bar` / `.gp-embed-title` / `#gpEmbedClose` 全不存在；`.gp-embed` 无内边距、高度 = 视口 900，iframe 高度 = 900（误差 ≤2px）；embed 下 `#app-back` `display:flex`、热区 44px、标签「关闭谱面返回」，`click()` 后浮层 `hidden=true`；直达页标签仍为「返回谱库」。
  - `.02` embed 与直达两种模式下 `#timer` / `#timer-bar` / `#timer-pause` / `#timer-end` / `#timer-clock` / `#timer-dot` 均不存在，页面可读文字里搜不到「计时 / 已暂停 / 计时中 / 结束记录」；「更多」里 `#log-save` 文案为 `记录本次练习 · 0:00`。
  - 全段 `runtime-error 0`；截图 `host-before.png` / `embed-after-close.png`。
- **门禁**：`npm run check` 通过（v0.4.2 / 72 个 JS 文件 / 规则 1–3 全 0，SW 缓存键 `h0ef7ffa8 → h5c3cb362` 随提交）；`npm test` **338/338**；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error**（四组全跑）。
- **异常**：① 首轮 `npm test` 338/338 中 1 条失败，即上述 `sheet-s3-back` 的旧断言，改断言后转绿；② 探针首跑报 `sleep is not defined`（页内表达式误用了 Node 侧的函数），换成 `setTimeout` 后 PASS。
- **留给真机**：顶部安全区改由播放页 `--shell-top-pad` 承担，headless 无 `env(safe-area-inset-top)`，是否被状态栏压住只有真机能定；「记录本次练习 · 0:00」在完全没播放时仍可点（点后 toast 提示满 1 分钟），若希望直接置灰需另定。
- **真机复验结果（2026-12-29，dev 包 `GuitarShell-dev-20261229-2157-40869a5.apk`）**：验收清单 1–8 项全部通过——浮层只剩一条顶栏、返回箭头能直接收浮层回执行台、书架直达页与浮层完全同构、谱面页零计时 UI、「更多」里 `记录本次练习 · m:ss` 随播放涨数并可记录置灰、计划内显示「计划内 · 不重复记」、顶部状态栏未被压住、PDF / 图片阅读器计时未受影响。**本批收口，无遗留项。**


### `4.3-06.01` 交互态「描边 + 浅底」普查清单（2026-12-29，第二轮对齐；只出清单，未动代码）

- **第二轮口径（2026-12-29 真机反馈）**：难看的不是描边，是那层浅色底。**控件本来就有边框的，选中 / 激活时只去掉填充底色，边框照留**（节拍器右下角「测速」钮就是这条）；本来就无框的菜单项，去掉底色后只靠字色 + 对勾。上一轮把 17 处一律判成「删边删底」，判重了。
- **三点待定已定案**：① `板块 / 类型` chip 保留实心底，**类型色原样不动、不降饱和**（2026-12-29 复核：五色按计划页内容库标签色核定，深浅两套各自独立、本就不同，是设计口径例外；`--t-*` 两套 token 在 `css/layout.css`，组件全部 `var()` 引用、零硬编码，门禁规则 1 只管组件模板里的硬编码色，不必加例外）；② chip 基础态中性描边保留；③ 按下反馈不再用浅底。
- **扫描范围**：`js/**` + `css/**` 全量扫 `--r-chip`（33 行命中 = 1 行 token 定义 + 2 行注释 + 30 处实际引用）与 `rgba(var(--primary-rgb)` / `rgba(var(--accent-rgb)`（74 处）。`gp-lite/` 不在本轮——播放页选中态已由 `4.3-07.07` / `4.3-08.02` 单独处理。
- **判定五档**：`去底·留框` = 常态已有描边，只删填充底，描边（含主色 / accent 高亮框）保留；`去底·只留字色` = 常态无描边（`border:0` / `transparent`），删底后靠字色 + 对勾；`换形态` = 实心底且无框可留，换成短杠 / 对勾 / 700；`去底` = 按下与 hover 的瞬时浅底，改用缩放或字色；`保留` = 非交互态，或形状承载语义。
- **合计**：`去底·留框` 21 处、`去底·只留字色` 6 处、`换形态` 3 处、`去底`（按下 / hover）6 处、`保留` 16 组。

#### A. 书架 / 阅读器（`js/components/styles/sheet-reader-styles.js`）

| # | 位置 | 控件 · 视图 | 当前样式 | 判定 |
| --- | --- | --- | --- | --- |
| A1 | L129 | 排序菜单项 · 书架排序 | 浅底 `.14` + heading 字 700，常态无框 | `去底·只留字色`（✓ 已是唯一标记） |
| A2 | L141 | 视图菜单项 · 书架排序 | 浅底 `.14` + heading 字 700，常态无框 | `去底·只留字色` |
| A3 | L156 | 筛选 chip 选中 · 书架 tag-bar | 选中改实心 primary 底 + `border-color: transparent` | `去底·留框`：保留框（染 primary）、字 accent + 700，不再填底 |
| A4 | L165 | 管理钮开态 · 书架多选 | 浅底 `.18` + primary 框 + accent 字 | `去底·留框` |
| A5 | L194 | 卡片多选 · 书架 | primary 框 + inset 1px + 3px 外发光 | `去底·留框`：留 primary 框与左上 `.select-mark`，删 inset 与外发光 |
| A6 | L235–241 | 编辑角标 · 书架卡片 | primary 框 `.32` + `.16` 底，hover `.26` | `去底·留框`（hover 只变字色） |
| A7 | L315 | 批量「标签」钮 · 书架批量栏 | primary 框 + `.12` 底 + accent 字 | `去底·留框` |
| A8 | L379 | 文本谱标签 · 文本阅读 | primary 框 `.3` + `.1` 底 | `保留`（静态标记，不可点；嫌底重可同 A3 处理） |
| A9 | L382 / L386 / L387 | 文本谱段落 / 当前行 · 文本阅读 | 左 3px 主色竖线 + `.08` / `.13` / `.17` 底 | `保留`（内容定位高亮，不是控件选中） |
| A10 | L462 | 拍号菜单项 · 阅读页迷你节拍器 | 浅底 `.14`，常态无框 | `去底·只留字色`（✓ 已有） |
| A11 | L504 | 标签 chip · 打标签弹层 | primary 框 + `.18` 底 | `去底·留框` |
| A12 | L513 | 标签模式钮 · 打标签弹层 | primary 框 + `.16` 底 | `去底·留框` |
| A13 | L602 | 拆分页选择格 · 拆分页弹层 | primary 框 + `.16` 底 | `去底·留框`（框染 primary + 字 accent） |
| A14 | L627 | 书签「添加」钮 · 书签面板 | line-warm 框 + `.12` 底 + accent 字 | `去底·留框` |
| A15 | L655 / L660 | 阅读器计时条「暂停 / 结束」· 阅读页 | 常态 `surface-raised` + 框；结束态框 + `.12` 底 | `去底·留框`（见下方提醒 1） |
| A16 | L87 / L94 / L196 / L213 / L230 / L257 / L489 / L499 / L597 | 导入钮 / 导入文件夹 / 封面 / 标签徽标 / 卡片标签 / 列表格式图标 / 模态钮 / quick-tag 基础态 / 拆分格基础态 | 只引 `--r-chip` 圆角 + 中性框 + 中性底 | `保留`（圆角与控件外形） |

#### B. 记录页（`js/components/practice-log.js`）

| # | 位置 | 控件 · 视图 | 当前样式 | 判定 |
| --- | --- | --- | --- | --- |
| B1 | L87 | 筛选菜单选中 · 记录页筛选 | accent `.10` 底 + accent 字 700 + ✓，常态无框 | `去底·只留字色` |
| B2 | L86 / L101 | 按下反馈 · 筛选项 / 分组头 | `.08` / `.06` 底，瞬时不驻留 | `去底`（改缩放或字色深浅） |
| B3 | L117–118 | 趋势日期胶囊 · 记录页趋势 | primary 框 `.42` + `.12` 底 | `去底·留框` |
| B4 | L177 | 视图组选中 · 记录页趋势（柱状 / 日历） | 实心 primary 底，段钮自身无框 | `换形态`：字色 + 700 + 短杠（抄底栏 tab） |
| B5 | L179 | 范围组选中 · 记录页趋势（周 / 月） | 实心 `surface-active` 底，自身无框 | `换形态`：heading 字 + 700 |
| B6 | L206–209 | 热力格 l1–l4 · 记录页热力 | 主色四档亮度 | `保留`（数据强度色阶，不是交互态） |
| B7 | L94 | 「合并」开关 · 记录页列表头 | 已只变字色 | `保留`（参照范本） |

#### C. 计划 / 内容库（`js/components/plan.js`）

| # | 位置 | 控件 · 视图 | 当前样式 | 判定 |
| --- | --- | --- | --- | --- |
| C1 | L113 | 三段切换选中 · 计划首页 | 实心 primary 底，段钮自身无框 | `换形态`：字色 + 700 + 短杠 |
| C2 | L455–460 | 类型 / 板块 chip 选中 · 计划、内容库 | 实心 primary 或 5 种类型色 | `保留`（实心底留，类型色原样不动——按内容库标签色核定的口径例外） |
| C3 | L131 | 当前计划标 · 计划首页行 | 中性框 + muted 字，无底 | `保留` |
| C4 | L292 / L321 | 绑谱标 / 必做·选做标 · 条目行 | 中性框小标，无底 | `保留` |
| C5 | L451 | chip 基础态 · 计划、内容库 | `--line-strong` 框 + `--bg1` 底 | `保留`（按第一轮建议：中性框留） |

#### D. 调音器（`js/components/tuner.js`）

| # | 位置 | 控件 · 视图 | 当前样式 | 判定 |
| --- | --- | --- | --- | --- |
| D1 | L94 | 目标弦选中 · 调音器 | `.18` 底 + primary 框 + glow | `去底·留框`（glow 一并删，避免发光块） |
| D2 | L122 | 标准音钮可用态 · 调音器 | `.12` 底 + warm 框 | `去底·留框` |
| D3 | L194 | 预设下拉展开 · 调音设置 | accent 框 + `.10` 底 | `去底·留框`（展开已有箭头旋转） |
| D4 | L203 | 预设选项选中 · 调音设置 | accent 框 + `.12` 底，常态 `transparent` 框 | `去底·只留字色` + ✓ |
| D5 | L209 | 自定义调弦选中 · 调音设置 | dashed→solid + accent 框 + `.13` 底 | `去底·留框`（保留实线 / 虚线区分） |
| D6 | L224 | A4 快捷 chip 选中 · 调音设置 | accent 框 + `.12` 底 | `去底·留框` |
| D7 | L239 | 开关轨道开态 · 调音设置 | primary 框 + `.24` 底 | `保留`（开关形状承载状态） |
| D8 | L152 | 设置钮按下 · 调音器 | `.10` 底 | `去底`（改缩放） |

#### E. 节拍器（`js/components/styles/metronome-styles.js`）

| # | 位置 | 控件 · 视图 | 当前样式 | 判定 |
| --- | --- | --- | --- | --- |
| E1 | L157 | 拍号选中 · 节拍器 | `.18` 底 + primary 框 | `去底·留框` |
| E2 | L180 | 细分选中 · 节拍器 | `.18` 底 + primary 框 | `去底·留框`（`.sub-desc` 的 accent 字保留） |
| E3 | L185 | 音色选中 · 节拍器 | `.18` 底 + primary 框 | `去底·留框` |
| E4 | L272 | 预备拍选项选中 · 节拍器菜单 | `.14` 底，常态 `transparent` 框 | `去底·只留字色` + ✓ |
| E5 | L293 | 定时开关开态 · 节拍器 | primary 框 + `.24` 底 | `保留`（开关形状） |
| E6 | L303 | 定时快捷档选中 · 节拍器 | `.18` 底 + primary 框 | `去底·留框` |
| E7 | L345 / L346 | 每拍重音分配（重音 / 弱音）· 节拍器 | primary 框 + `.20` 底 / accent 框 + `.14` 底 | `去底·留框`（框色与字色就是类型语义，`.t-mute` 本无底） |
| E8 | L169 | 拍号「应用」钮 · 节拍器 | primary 框 + `.18` 底 | `去底·留框` |
| E9 | L85 / L101 / L104 | 旋钮 ± / **测速** / 底部设置 按下 · 节拍器 | `.18` / `.28` / `.10` 底 | `去底`：**测速钮按下不再换浅底，保留原渐变与 `--line-warm` 框，只做 `scale(.95)`**；另两个同理只缩放（见提醒 2） |
| E10 | L47 / L54 / L55 / L146 / L148 / L223 / L320 | 拍点进度 / 图标底 / 跟练提示 / 练习 HUD | 渐变或浅底 | `保留`（非交互或纯装饰） |

#### F. 设置 / 全局（`js/components/settings.js`、`css/layout.css`）

| # | 位置 | 控件 · 视图 | 当前样式 | 判定 |
| --- | --- | --- | --- | --- |
| F1 | settings L103 | 卡片头图标底 · 设置抽屉 | `.14` 底 | `保留`（装饰） |
| F2 | settings L267 | 外观选项 hover · 设置抽屉 | `.08` 底，无框 | `去底`（hover 只变字色） |
| F3 | settings L274 | 外观选项选中 · 设置抽屉 | 只靠右侧 ✓ | `保留`（参照范本） |
| F4 | layout.css L365 | 设置 chip hover · 顶栏 | `.08` 底 | `去底`（hover 只变字色） |
| F5 | layout.css L350 | 版本 chip hover · 顶栏 | accent 框 `.55`，无底 | `保留` |
| F6 | layout.css L416–428 | 底栏 Tab 选中 · 全局 | 字色 heading 800 + 22×3 主色短杠 | `保留`（参照范本） |

#### G. 通用弹层 / 分享

| # | 位置 | 控件 · 视图 | 当前样式 | 判定 |
| --- | --- | --- | --- | --- |
| G1 | `js/components/app-dialog.js` L45 | 「更多」hover · 通用弹层 | `.12` 底 | `去底`（hover 只变字色） |
| G2 | `js/components/share-preview.js` L105–113 | 空封面 / 占位 · 分享预览 | 虚线框 + `.08` / `.04` 底 | `保留`（占位提示） |
| G3 | `js/components/share-bg-crop.js` L48 | 裁切框 · 分享裁切 | primary 框 `.28` | `保留`（裁切边界） |

#### 分批（拍板后按批改、按批验收）

1. **批一 · 节拍器 + 调音器**：E1–E4、E6、E7、E8、E9 + D1–D6、D8，共 15 处，同属「密集工具按钮去底留框」，改法一模一样。
2. **批二 · 书架 / 阅读器**：A1、A2、A3、A4、A5、A6、A7、A10、A11、A12、A13、A14、A15，共 13 处。
3. **批三 · 记录页 + 计划（换形态）**：B1、B2、B4、B5、C1，共 5 处，改用短杠 / 对勾后单独验一次。
4. **批四 · 设置与通用 hover**：F2、F4、G1，共 3 处，顺带把 hover 浅底一次清干净。

#### 两个提醒

1. **阅读器计时条的「暂停 / 结束」本次判「留框」，与播放页不同**（播放页那两个已由 `4.3-07.07` 去了框）。原因：阅读器计时条同一行里还有带框的常态钮，单独把这两个去框会显得参差。若你希望两边完全一致，我就改成去框去底。
2. **测速钮的「去底」不是变透明**：它的常态是 `linear-gradient` 渐变底，按下时被 `.28` 浅底整个盖掉。改法是把按下态只保留 `scale(.95)`、不再覆盖 `background`，渐变与 `--line-warm` 框都不动——这才是「填充去掉、描边保留」的正确解法。

#### 立项拆分（2026-12-29）

- 本清单按批拆进阶段任务表：`4.3-06.02`（批一 15 处）、`.03`（批二 13 处）、`.04`（批三 6 处）、`.05`（批四 3 处），逐批改、逐批验，不跨批顺手改。
- 本轮只改文档，未动任何代码。

### `4.3-06.02` 批一 · 节拍器 + 调音器去底留框（2026-12-29）

- **落点**：`js/components/styles/metronome-styles.js`（节拍器 11 条规则）、`js/components/tuner.js`（调音器 7 条规则）。
- **选中 / 展开态删底留框**（只删 `background`，1px 框与字色不动）：
  - 节拍器：`.ts-btn.on`、`.sub-btn.on`、`.timbre-btn.on`、`.timer-chip.on`、`.accent-btn.t-accent`、`.accent-btn.t-sub`；`.ts-custom .ts-apply` 删掉 `.18` 主色底后**补回 `background: var(--surface-raised)`**——它母规则本身没写 background，直接删会掉到 UA 默认灰底（`rgb(240,240,240)`，探针抓到并修正）。
  - 调音器：`.string-btn.active`（连 `box-shadow: var(--tuner-string-glow)` 一起删，避免发光块）、`.ref-btn:not(:disabled)`、`.preset-field[aria-expanded="true"]`、`.custom-entry.active`、`.mini-chip.active`。
- **无框菜单项只留 accent 字 + ✓**：节拍器 `.prebeat-option.active` 删 `.14` 底（字色 / 600 字重 / 右侧 ✓ 本就存在）；调音器 `.preset-option.active` 原为 accent 框 + `.12` 底，改成 `.preset-option.active, .preset-option.active .preset-name { color: var(--accent-text); }`——`.preset-name` 自带 `color: var(--heading)` 会盖掉继承字色，故一并点名，框与底都不再出现（✓ 由渲染逻辑只在 active 时插入）。
- **按下态只留缩放**：`.knob-step:active`、`.tap-btn:active, .tap-btn.pulse`、`.bottom-settings:active`（节拍器）、`.settings-btn:active`（调音器）删掉 `background` 覆盖，只留 `transform`；测速钮（`.tap-btn`）的 `linear-gradient(180deg,var(--tap-a),var(--tap-b))` 渐变底与 `--line-warm` 框原样保住。
- **断言**（探针 `D:\guitarshell-tmp\4.3-06\probe-4.3-06-02.mjs`，CDP + 独立 Edge profile，360×900 / 320×720 两档）：
  - 选中态 `backgroundColor` 全部回落到常态 `rgb(253,251,246)`（= `.ts-btn:not(.on)` 同值），`borderTopWidth` 仍 `1px`；`.string-btn.active` 的 `boxShadow = none`。
  - 菜单项：`.preset-option.active` 与常态同 `rgba(0,0,0,0)`，`.preset-name` 字色 = `.preset-option.active` 字色（`rgb(158,58,20)`）；`.prebeat-option.active` 规则文本无 `background`。
  - 按下态：`.tap-btn.pulse` 的 `backgroundImage` 仍含 `gradient`、`backgroundColor` 透明；`.knob-step:active` / `.tap-btn:active,.tap-btn.pulse` / `.bottom-settings:active` / `.settings-btn:active` 四条规则文本均无 `background`。
  - `.ts-apply` 底色 = `rgb(253,251,246)`（不是 UA 灰）。
  - 全段 `runtime-error 0`；截图 `m360-main.png` / `m360-settings.png` / `t360-main.png` / `t360-settings.png` 与 `m320-*` / `t320-*`（含设置抽屉与预设下拉）。
- **门禁**：`npm run check` 通过（v0.4.2 / 72 个 JS 文件 / 规则 1–3 全 0，SW 缓存键 `h5c3cb362 → h8abb2605` 随提交）；`npm test` **338/338**。
- **异常**：① `.ts-apply` 删底后掉回 UA 灰底，已补 `var(--surface-raised)`；② 探针二次跑时 SW 旧缓存把改前模块喂回来（`rgb(240,240,240)` 假红），删掉探针 profile 目录重建缓存后转 PASS——以后改完 CSS 重跑探针要先清 `edge-*` profile。
- **留给真机**：按下态只剩缩放后手感（尤其测速钮 TAP 连点是否还有反馈感）需真机确认；`.ref-btn` 在 headless 静默态下不渲染，只做了规则文本断言，真机点一次「开始调音」后看标准音钮是否只剩 warm 框 + accent 字。

### `4.3-06.03` 批二 · 书架 / 阅读器去底留框（2026-12-29）

- **落点**：`js/components/styles/sheet-reader-styles.js` 13 条规则。
- **菜单项三处**（本无框）→ 删 `.14` 底，改 accent 字 + 700，✓ 沿用原有显隐规则：`.sort-opt.active`、`.view-opt.active`、`.mm-ts-opt.active`。
- **按钮族去底留框**（只删 `background`，1px 框与字色保留）：
  - `.tag-chip.active` 由「实心 primary 底 + `border-color: transparent` + 白字」改为「框染 primary + accent 字 + 700」，不再实心（框色从无到有，是这批判定的唯一变框处）；
  - `.manage-btn.active`、`.batch-btn.tag`、`.quick-tag.active`、`.tag-mode-btn.active`、`.split-page-btn.selected`、`.timer-do.go` 删底，底色回到各母规则（`surface-raised` / `surface-deep`）；
  - `.card-edit-btn` 删 `.16` 底并补 `background: var(--surface-raised)`（母规则无底色，直接删会掉 UA 灰），`:hover` 由 `.26` 底改为 `color: var(--accent-text)`；
  - `.bm-add` 删 `.12` 底并补 `background: var(--surface-raised)`（同上防 UA 灰）。
- **卡片多选**：`.score-card.selected` 删 `box-shadow: inset 0 0 0 1px … , 0 0 0 3px rgba(…)` 整条，只留 `border-color: var(--primary)` 与左上 `.select-mark`。
- **断言**（探针 `D:\guitarshell-tmp\4.3-06\probe-4.3-06-rest.mjs`，CDP + 独立 Edge profile，360×900 / 320×720）：各组件 shadowRoot 里挂合成 DOM 读 computed——7 个按钮 / chip 的 `backgroundColor` 与各自非选中态同值；`.tag-chip.active` 边框 `1px` 且框色异于常态；`.score-card.selected` `boxShadow = none`；`.card-edit-btn` / `.bm-add` 底色 `rgb(253,251,246)`；三组菜单项底透明、字色与未选不同、✓ `visibility` 为 visible/hidden；`.card-edit-btn:hover` 规则文本无 `background`。
- **异常**：无。

### `4.3-06.04` 批三 · 分段切换换形态（2026-12-29）

- **记录页（`js/components/practice-log.js`）**：
  - 删按下浅底两条规则：`.log-filter-option:active`（`.08`）、`.group-head:active`（`.06`）；
  - `.log-filter-option[aria-selected="true"]` 删 `rgba(var(--accent-rgb), .10)` 底，只留 accent 字 + 700（✓ 显隐规则不变）；
  - `.seg-btn` 加 `position: relative` + `::before` 22×3 主色短杠（`bottom: 3px`、`visibility: hidden`，不占流不撑高）；`.seg-btn.active` 与 `.seg.neutral .seg-btn.active` 均改为「透明底 + `color: var(--accent-text)` + 700 + 短杠可见」（原视图组实心 primary 底 / 范围组 `surface-active` 底一并删）。
- **计划首页（`js/components/plan.js`）**：`.seg-btn.on` 删实心 primary 底改 accent 字 + 700；同一 `::before` 22×3 短杠（`bottom: 4px`，`--ctl-h-row` 按钮高 36 下留 7px 净空）；注释由「只靠实心底区分」改为短杠口径。
- **规则 3 豁免**：`.seg-btn::before` 的选择器以 `-btn` 结尾且写死 `height: 3px / border-radius: 2px`，被「控件尺寸写死」拦下，两处均加 `/* base-override: 选中态短杠指示器 22×3 照底栏 .tab-btn::before 写法，不是控件尺寸 */`。
- **关联回归脚本**：`scripts/regress-ui-cdp.mjs` 原断言「三段选中为实心填充」随本批作废，改为三条新口径——选中不铺底（与未选同为透明）、选中字色 accent、选中 `::before` 22×3 且可见 / 未选 hidden。
- **断言**（同一探针）：记录页视图组 / 范围组、计划三段（含计划首页真实 `.seg-btn.on`）`backgroundColor = rgba(0,0,0,0)`、选中字色 `rgb(158,58,20)` 异于未选、`::before` `visibility` visible/hidden 且 `22px × 3px`；两个按下态规则文本命中数 0；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error**（四组深浅两档全跑）。
- **异常**：首轮回归 2 条 fail 即上述「三段选中为实心填充」旧断言，按新口径改写后转绿；首轮探针取值报错（脚本侧字段路径写错），修正后 PASS。

### `4.3-06.05` 批四 · hover 浅底清理（2026-12-29）

- **落点**：`js/components/settings.js`、`css/layout.css`、`js/components/app-dialog.js`。
- **改法**（三处都只删 `background`，改字色）：
  - `.theme-option:hover:not(.is-disabled)` 删 `.08` 底 → 改 `color: var(--accent-text)`，并把 `.theme-option-name` 一并点名（它自带 `color: var(--heading)` 会挡住继承）；
  - `.settings-chip:hover` 删 `.08` 底，只留 `color: var(--accent-text)`，上方注释同步改成「hover 只变字色不铺底」；
  - `.extra:hover` 删 `.12` 底 → `.extra:hover:not(:disabled) { color: var(--heading); }`。
- **断言**：探针读 `layout.css` 的 `document.styleSheets` 与 settings / app-dialog 的 shadowRoot 样式表，三条 hover 规则文本均无 `background`；`runtime-error 0`。
- **异常**：`guitar-app-dialog` 组件平时不挂在 DOM，探针临时 `import('/js/components/app-dialog.js')` 调 `showAlert('probe')` 取出样式表后关掉；批四没有真 hover 截图（headless 不悬停），改为规则文本断言。

**四批收口门禁（2026-12-29）**：`npm run check` 通过（v0.4.2 / 72 个 JS 文件 / 规则 1–3 全 0，SW 缓存键 `h8abb2605 → hea13b9fa` 随提交）；`npm test` **338/338**；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error**。

**留给真机**：
- 批二多数状态（管理态多选、打标签弹层、拆分页选择格、书签面板、阅读器计时条、排序 / 视图 / 拍号菜单）在 headless 无数据，样式是合成 DOM 量的——需真机走一遍看实际观感，尤其 `.tag-chip.active` 由实心白字改成 primary 框 + accent 字是否够醒目。
- 批三短杠：需在 320 窄屏下看三组短杠会不会压到文字；范围组「周 / 月」与视图组「柱状 / 日历」要先有记录数据、展开练习趋势才看得到。
- 阅读器计时条「暂停 / 结束」按清单判定留框（与播放页 `4.3-07.07` 去框不一致，见 `4.3-06.01` 提醒 1）——本批照此执行，如要统一去框另开一项。
- 批四 hover 只在鼠标环境可见，手机端不涉及；桌面 Edge 上顺带看一眼顶栏齿轮、外观选项、弹层「更多」悬停时只剩字色变化。

**真机验收结果（2026-12-29，dev 包 `GuitarShell-dev-20261229-2310-c88a02e.apk`）**：清单 1–12、15、16 项通过——节拍器 / 调音器选中态只剩框、测速钮渐变底保住、标准音钮无底、书架 chip / 管理态 / 编辑角标 / 打标签弹层 / 拆分页 / 书签面板 / 计时条结束钮均只剩框、记录页筛选无底、hover 只变字色。**13、14 两项不通过，要求恢复原样**：计划首页三段与记录页趋势两组（柱状 / 日历、近 7 天 / 近 12 月）的「accent 字 + 22×3 短杠」改法被否，两处整段回滚到原实心底（`.seg-btn.on` = 实心 primary 白字；`.seg-btn.active` 实心 primary、`.seg.neutral .seg-btn.active` 实心 `surface-active`），`::before` 短杠与两条 base-override 豁免注释、两处 `position: relative` 全部删掉。
- **回滚提交**：`86d97c7`（`js/components/plan.js`、`js/components/practice-log.js`、`scripts/regress-ui-cdp.mjs`、`sw.js` 缓存键 `hea13b9fa → h48542a3e`）。回归脚本也退回原断言「三段选中为实心填充」，`npm run check` / `npm test` 338/338 / `npm run regress:ui -- --serve` **0 failure / 0 runtime-error** 全绿（首跑仍带 2 条 320 计划页 `undefined` 假红，重跑即 0，属回归脚本偶发时序，未改）。
- **仍保留**：批三其余部分（记录页筛选选中去底只留 accent 字 + ✓、`.log-filter-option:active` / `.group-head:active` 两条按下浅底已删）未回滚，真机清单第 15 项已通过。
- **收口（2026-12-29）**：用户明确「不用复验了」，回滚两处不再出包复验；`4.3-06` 四批全部收口，`0.4.3` 档内任务至此全部完成。

## 风险与回退

- **执行态写太勤**：`localStorage` 每 5s 一次写可接受；若真机上出现卡顿，降为「条目切换 + 离开视图」两时机，tick 不写。
- **恢复错计划**：条数校验（口径 3）挡住大部分；若仍出现错配，退化为「只在 `planId` 命中当前计划时才恢复」。
- **嵌入后手势冲突**：`iframe` 内滚动与外层抽屉抢手势时，优先关掉外层滚动，让 iframe 独占（`4.3-02.04` 真机验）。
- **影响直达页**：`4.3-02.01` 的 embed 分支必须用 `if (embed)` 单一守卫，非 embed 路径零改动；出问题直接回退到 `4.3-02.02` 之前的 `location.href` 两行。
- **自动跳太吵**：`4.3-04.01` 默认按方案乙（开关默认关），最坏情况等于功能不存在。
- **书架进 GP 整页跳后回不到执行台**：`.02` 的分流靠 `opts.keepPlanRun` 单一判据，若将来出现新入口没传该标记，会误走整页直达、把执行台丢在后台。回退口径：只保留计划入口传 `true`，书架 / 阅读器一律 `false`；真出现回归就把分流判据改为「调用方显式传 `embed: true`」。
