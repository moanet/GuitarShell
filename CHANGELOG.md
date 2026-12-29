# Changelog

> Guitar Shell 的**完整迭代记录**：逐版本交付、测试结果、关键决策与风险。
> README 只保留精简时间线和当前进度；需要追溯细节时看这里。

> **历史说明**：0.1.21a–c、0.1.22、0.1.23、0.1.25 为未发布的中间记录；其中 0.1.25 有本地验收 APK，无 tag/Release。0.1.26 为稳定快照（tag v0.1.26，Release 460687203）。从 0.1.27 起使用 [Unreleased] + ## [x] 格式。

## [Unreleased]

> 基线 `0.4.2` / `versionCode 168`。

**新增**

- 执行台可选**自动开谱**开关（0.4.3 · 4.3-04.01）：执行台顶栏右侧一个紧凑开关（`aria-pressed` 表状态），**默认关**——关着时一切照旧，点条目上的「开谱」才打开。打开后进入绑了谱的条目即自动展开浮层谱面，无需再点；换到下一条若也绑了谱同样自动开一次（同一条目不会重复开、关掉浮层返回不闪）。只对绑谱条目生效，未绑谱的条目不触发；PDF / GP 走同一条打开路径。开关状态存 `localStorage`（`gs-plan-auto-score`，全局共用一份，不按计划各存），杀进程重开后保持；计划里一条绑谱都没有时不显示该开关，免得白占顶栏。**重开应用回到执行台续跑时不自动弹**——续跑本来就在练，不该被浮层挡住。`localStorage` 不可用或写满时降级为「本次会话内可用、状态不落盘」，不打断练习。
- GP 播放页支持**浮层嵌入**，计划内开谱不再整页跳、执行台不再丢位置（0.4.3 · 4.3-02.01–04）：阅读器新增整屏浮层（顶部一条极窄栏：关闭钮 + 谱名），同源 `iframe` 载入 `gp-lite/player.html?…&embed=1`，主文档不卸载——执行台在后台继续计时、条目位置不变，关掉浮层自动切回原来的页面（计划内开谱会临时借「乐谱」Tab 渲染，关掉即切回计划页，仍读同一轮 `2 / 3 条`）。播放页加 `embed=1` 双模式：只隐藏自带的「返回谱库」钮、保留标题 / 计时 / 更多，尺寸跟随容器并忽略系统安全区；同时以 `postMessage` 上报 `gs-gp-ready` / `gs-gp-request-close` / `gs-gp-timer`，载入失败时外层自动关浮层并提示。不带 `embed` 的直达 URL（双击即开、`file://` 可用）行为一行未改。
- 计划执行台支持**跨页续跑**（0.4.3 · 4.3-01.01–03）：执行态实时落盘到 `gs-plan-run`——新建执行台即写、每完成 / 跳过一条写、计时中每 5 秒写一次，页面隐藏（`visibilitychange`）与卸载（`pagehide`）各再补一次。回到计划页若存在未完成的执行态，直接接着上次那条与计时继续（不再从第 1 条重开），计时按原 `itemStartedAt` 走、会补上离开期间的时长；练习记录的 `runId` 沿用原值，记录页仍按同一次练习归组。三种情况判为过期、直接清掉且不弹提示：超过 24 小时、该计划的条目数已变（增删过条目）、已经走完全部条目。练习收工或数据被整体替换（云同步覆盖本机 / 清空数据）时也清落盘，不残留「幽灵执行台」。隐私模式或 `localStorage` 配额满时降级为纯内存态，不打断练习；`localStorage` 不可用的环境（单测）下静默 no-op。

**修复**

- **PDF / 图片阅读器返回落回原处，不再一律停在书架**（0.4.3 · 4.3-05.01）：`0.4.2 · B1` 只给 GP 做了「记下来处、关掉切回」的记录，PDF / 图片走 `openScore` 没记来源，于是从执行台开 PDF、读完返回会停在书架，得再点「计划」才回得去执行台。现在开谱前记下当时所在的视图，返回时切回该视图——执行台开 PDF 回来仍读 `2 / 3 条`、计时继续；书架直接开的 PDF 仍回书架、不误跳计划；图片谱同构。
- **书架直接点 GP 谱改回整页打开，不再套浮层**（0.4.3 · 4.3-05.02）：`4.3-02` 把「书架点谱」与「计划内开谱」当成同一个入口一起改成浮层，结果从书架看谱也变成「GP 里套 GP」、还丢了整页播放页自带的返回钮。现在按调用来源分流：计划内开谱（`keepPlanRun`）仍走浮层，书架 / 阅读器里点谱回到 `0.4.2` 的整页直达完整播放页。

**变更**

- 播放页与执行台两处观感调整（0.4.3 · 4.3-03.01 / .02）：
  - **GP 计时浮条不再压谱面**：`0.4.2 · D2` 为了不压缩谱面，把浮条改成「浮在谱面右上角」的悬浮层，真机反馈（D2-6）「悬浮条当着谱面了」。现在改回**顶栏正下方一整行淡底条**并回到文档流——计时中谱面与工具行整体下移一行，与音符零重叠；计时不跑时不占高度。横屏矮视口（`max-height ≤ 480px`）再收一档间距与字号。曾评估「横屏收成右侧竖条」，实测会盖住工具行右端的倍速 / 状态 / 折叠钮，已否掉，横屏同样走整行。
  - **执行台中央信息区改左对齐编辑稿**：原来进度 / 模块名 / 条目名 / 时长速度 / 计时全部居中堆在中轴线上，真机反馈「简单又拥挤、没美感」（原 `0.4.2 · F3`）。现改为自上而下：进度 → 条目名（24px 主标题）→ 模块名方框标签 → 时长 · BPM → 练习要求，计时压底右对齐、上方一条全宽细线分开。只动间距 / 字号 / 颜色 / 线条，不加文案、不加字段；随手练那一屏仍走原居中版。（这一版的模块名方框标签与顶栏下的淡底浮条在 `4.3-05.04` / `.07` 按真机反馈又改掉了，见下。）
- 浮层里不再有任何「完整播放页」出口（0.4.3 · 4.3-05.03 → 4.3-07.03）：浮层顶栏原来除了关闭钮和谱名，还多一行「完整播放页」，真机看下来像「GP 里套 GP」，先（`4.3-05.03`）把它挪成播放页自带「更多」面板里的一项；再一轮真机验收的结论是「浮层与完整播放页已经是同一套界面，这个入口就该整个去掉」，于是（`4.3-07.03`）连「更多」里那一项一起撤掉，播放页 DOM 与 `gs-gp-request-full` 消息通道、外层的同名分支一并删除。浮层内现在没有任何往外跳的出口，关闭浮层即回原页面。
- 执行台信息区字号上调、模块名回纯文字（0.4.3 · 4.3-05.04）：真机反馈「字号还是太小」——进度与模块名提到 12px、时长速度与练习要求提到 14px（行高 1.6），条目名 24 与计时 30 不动；模块名那圈方框描边标签（`border` + `--r-chip` + 内边距）整个去掉，改纯文字灰字，层级靠字号而不是框线区分。
- 「开谱」从底部按钮改成条目名右侧角标（0.4.3 · 4.3-05.05）：底部原来挤着「跳过 / 开谱 / 完成」三键，真机要求别把开谱放底栏。现在开谱做成条目名标题行右侧的图标角标（只有绑了谱的条目才出现），点它仍是原来的开谱行为；底部只剩「跳过 / 完成」两键并自动撑满，320 宽不挤，条目名换两行时角标贴右、不压字。
- 交互态去掉描边与填充底色，只改文字色（0.4.3 · 4.3-05.06）：执行台「自动开谱」开关开态原本是 accent 描边 + 浅底，现在开 = accent 文字、关 = 灰文字，无边框无底色；本批同时把模块名、计时浮条的底色一并去掉。这条口径定为全局规范（本档口径 7），其余「描边 + 浅底」控件留 `4.3-06` 普查后分批改。
- GP 播放页计时浮条从「顶栏下方」挪到「工具行下方」（0.4.3 · 4.3-05.07）：`4.3-03.01` 改回整行淡底条时放在顶栏正下方，真机看下来位置仍偏上、淡底也不好看。现在挪到工具行下面（紧贴倍速 / 状态那一行之下、谱面之上），去掉 `rgba(var(--accent-rgb), .07)` 底色；计时功能保留（计划内本来已隐藏），计时不跑时不占高度。（这一版留的那条 1px 下细线在 `4.3-07.07` 也去掉了，见下。）
- 执行台正文左右各留 32px 安全距（0.4.3 · 4.3-07.04）：`4.3-03.02` 的左对齐排版左右各只给了 24px，真机反馈文字几乎贴屏边、「向中间收拢一点，给左右两边留安全距离」。现在 `.center-body.run-body` 左右内边距 24px → 32px，360 / 320 两档都生效；条目名与练习要求的换行宽度相应收窄，不再顶到屏幕边缘。
- 播放页「暂停 / 结束记录 / 音轨」去底色块，计时浮条去细线（0.4.3 · 4.3-07.07）：真机反馈这几个按钮还带着一圈描边和填充底色、「不好看」。现在暂停与结束记录（`.timer-do`）改纯文字——不描边、不填底色，暂停用正文色、结束记录用 accent 字加粗，点按热区靠伪元素向外扩补足；工具行「音轨」入口（`.track-entry`）同样只留 accent 字色；计时浮条下面那条 1px 分隔线（`4.3-05.07` 留的）一并去掉，整条纯文字。仍属 `4.3-05.06` 起定的「交互态只改文字色」口径。
- 发布工具链四项自愈（0.4.2 实战暴露，均按实际踩坑改）：
  - **TLS 自动重跑**：本机 Node 不认系统证书库（代理 / 杀软中间人证书），`release-publish.mjs` 与 `release-finalize.mjs` 的 `fetch` 原本直接失败、要人工记得加 `--use-system-ca`。现在两个脚本都识别 `UNABLE_TO_VERIFY_LEAF_SIGNATURE` 后**带 `--use-system-ca` 自动重跑自己一次**（`GS_CA_RETRY=1` 防死循环），只留一行提示；仍失败才退回提示设置 `NODE_EXTRA_CA_CERTS`。0.4.2 实战验证：不加任何参数直接跑，自动重跑后 API 预检通过。
  - **工作区脏判定改按内容**：原来用 `git status --porcelain`，只要行尾（CRLF↔LF）不一致就报 M，0.4.2 真被 `gp-lite/editor.html` / `player.html` 的纯行尾差异挡住过一次 dry-run。改为 `git diff` + `git diff --cached` + 未跟踪文件（不含 `.gitignore` 忽略项）取并集，纯行尾差异不计；脏了仍硬阻断并列出文件名。0.4.2 实战验证：真改两个脚本时报出且仅报出这两个文件，恢复行尾后放行。
  - **token 兜底取 git 凭据**：`GS_GH_TOKEN` 未设时，原脚本直接没 token（publish 会被拦），而本机 token 只在 git 凭据管理器里，每次手工 `git credential fill` 再注入环境变量容易漏。现在两个脚本在环境变量缺失时自动读 `git credential fill`（`protocol=https / host=github.com`），只在本机读、不落盘不打印，预检里注明「未设环境变量，已从 git 凭据管理器取得」。0.4.2 实战验证：全程没设环境变量，dry-run 与 `--publish` 都直接跑通。
  - **收口档 idle 判定收紧**：`release-finalize.mjs` 原判定把 `# CURRENT_TASK（阶段：0.4.2 …）` 也当成空闲模板，于是把归档 Copy 判成「已执行」而拒打。现在只认 H1 正好是 `# CURRENT_TASK`、或括号里写明「空闲」两种；带阶段说明的一律当任务档，正常打印 Copy 与重建提示。0.4.2 实战验证：同一条命令改前报「根已是空闲模板」，改后正常打印 `Copy-Item … CURRENT_TASK-0.4.2-dev-log-plan-sheet-A1-F10.md`。
  - **APK 版本核对进脚本**：每版发布前都要人肉 `aapt dump badging` 核 `versionName` / `versionCode`（防打错 dev 包），`release-publish.mjs` 现在自己做：`GS_AAPT` → PATH → `ANDROID_HOME` / `ANDROID_SDK_ROOT` 三段找 aapt，找到就比 `versionCode` 与 `versionName`（不符直接失败），找不到就跳过并在预检里说明。0.4.2 实测三条路径：未找到 aapt 时打印「跳过」、指定 `GS_AAPT` 时打印 `✅ com.guitarshell / 0.4.2 / 168`、故意给 `--code 167` 时硬失败「APK versionCode=168 与期望 167 不符」。发布后补齐开发机环境：用户级 `ANDROID_HOME` / `ANDROID_SDK_ROOT` 设为 `D:\Android\Sdk`（此前四处全空，默认必然跳过），现走默认路径即打印 `✅ com.guitarshell / versionName 0.4.2 / versionCode 168`；Gradle 构建仍按 `android/local.properties` 的 `sdk.dir`，不受影响。
- **探针临时产物收口（2026-12-29）**：`gp-lite/bench` 的 17 个 `probe-*.mjs` 原先各自 `mkdtempSync(os.tmpdir())`，跑一次就往 `%TEMP%` 丢一份 Edge 独立 profile（单次 5k–7k 文件，Windows 登录要枚举用户 profile 内容，直接拖慢欢迎界面）。新增 `gp-lite/bench/_tmp.mjs`，口径与 `tests/browser/_tmp.py` 一致（Windows 且有 D 盘 → `D:\guitarshell-tmp\bench`；其它平台或 D 盘不可写 → 回退系统临时目录；`GS_TMP_ROOT` 可覆盖），17 个脚本改走它。验证：18 个文件 `node --check` 全过、落点与覆盖口实测生效；顺带清掉 `%TEMP%` 里此前遗留的 16 项本项目产物（12-24 ~ 12-28 的构建 / 回归日志与旧截图）。

## [0.4.2] — 2026-12-29

> 版本号 `0.4.2` / `versionCode 168`。本版为 `0.4.1` 发布后的 dev 累积（`0.4.2` 阶段：记录页收口 → 轻量收口 → 计划↔谱面闭环，含续批 `D1`–`D3`、补丁批 `E1`–`E3`、真机反馈批 `F1`–`F10`），按 `0.4.1 → 0.4.2` 净变化归纳为 **8 项新增 / 7 项修复 / 8 项变更**（已发布内容仅此三段；收口期的发布工具链自愈改进属代码改动，留在 `[Unreleased]` 跨版）。
> 发布：tag `v0.4.2`（指向版本提交 `e0a32bf`），Release ID `501178237`，asset `GuitarShell-0.4.2.apk`（asset ID `959689545`），本地 `dist/GuitarShell-0.4.2.apk`（`5,360,991` 字节，SHA-256 `7F9831184A9AA99E1C8E967891D7F749D6D65163A686C11ACEDF51F48396A65D`）；GitHub API 上传一次成功，远端 digest 与本地一致。
> 验证：`npm run check` 通过（v0.4.2，72 个 JS 文件，SW 缓存与版本一致）；`npm test` **336/336**；`npm run regress:ui -- --serve` **0 failure / 0 runtime-error**；正式包已装机 `ca14b16` 核对 `versionName=0.4.2 / versionCode=168`，`apksigner` v1 + v2 均通过、证书 SHA-256 与历史一致。功能面以你本人对 0.4.2 dev 包的逐批真机验收为准（`F10` 通过后本版仅版本号与文档变更），发布按你当轮「可以发布，出正式版」指令执行。

**新增**

- 记录页「练习趋势」新增**类型分布**（0.4.2 A1）：趋势框底部按内容库五维标签（机能 / 技巧 / 节奏 / 曲目 / 乐理）各画一条横向占比条，颜色沿用 `--t-*` 类型色，无 `type` 的记录归「未分类」（灰 `--muted-soft`，仅在有条目时出现）。聚合区间与上面的趋势一致——「近 7 天」取今天起回推 7 天、「近 12 月」取当月首日回推 12 个月；百分比按 `Math.round` 取整，行末 `title` 带分钟数与精确占比。区间内无记录时只显示「近 7 天 / 近 12 月暂无记录」，不画空条。
- 计划页「随手练」卡片右端补 `chevronRight` 箭头（0.4.2 A1），与下方「内容库」入口的箭头同尺寸（18）、同右边界、同色，点开语义一眼可见。
- 记录页「练习列表」新增**按计划合并**（0.4.2 A2）：同一天同一 `planId` 的条目折成一行「计划名 · N 项 · 总分钟 · 时间区间」，点整行展开成逐条明细（名称 / 时长 / 时刻 / 删除）；列表头新增「合并」开关，与导出、时间筛选同排，默认开启，状态存 `localStorage`（`gs_log_merge`）。分组键带日期，跨天不会并到一起；只合并 2 条以上的组，单条组退化为普通卡片；手动打卡与随手练没有 `planId`，一律单条。列表写入链路（`dbService.addLog`）未改，合并在呈现层完成；合并生效时计数显示「X 行 · Y 条」，关掉开关与原来逐条视图完全一致。
- 计划页底部弹层支持**下拉关闭**（0.4.2 A3）：内容库（库管理）与「添加条目」两个弹层都能按住顶部小短横或标题栏往下拖，位移实时跟手（上推只给少量阻尼）；松手超过 `min(96px, 弹层高度/3)` 就滑出并关闭（200ms 过渡、复用原 `closeSheet()`），否则回弹复位。弹层内列表仍走自身滚动，在列表里拖不会误关；居中对话框（`.dlg`）不受影响，仍点遮罩关闭。小短横本体 36×4，用 `::after` 把热区横向放大到约 196×24。
- 计划条目支持**绑谱跳转**（0.4.2 B1）：条目编辑弹层的「绑谱」由自由文本换成「选择乐谱」——从书架全部谱里挑一份（列表右侧标 GP / PDF / 图片 / 文本），选定后按类型只问一件事：PDF 填「第几页」（留空按上次阅读位置）、GP 填「起小节」（支持 `3` 或 `3-8`，取起小节），可随时「更换 / 解除」；绑了谱的条目行尾出现小「谱」标记，点它直接打开对应谱面并落到指定位置——GP 落到该小节（双轨整段对齐、横屏按视觉中心）、PDF 落到该页。绑定信息存 `refHash`（谱内容哈希，跨设备稳定）+ `page` / `gpRange` + `bindKind`，清单导出照旧。计划内打开 GP 时播放页不再重复记账：按钮变为「计划内 · 不重复记」并禁用，这一次的时间只算在计划执行台；从书架手动开谱仍照常「记录本次练习」（普通开谱会清掉计划内标记）。未绑谱的条目行为不变，点击只进编辑弹层。
- 谱面阅读器与 GP 播放页各加一个**单段计时**入口（0.4.2 B2）：阅读器标题栏右侧多一个秒表按钮（「更多」左侧），播放页顶栏同样一个，点一下就在标题栏下方展开一行计时浮条——圆点 + `mm:ss` 读数 + 「暂停 / 继续」+「结束记录」。计时按谱走（`gs-reader-timer-v1` 存 `{scoreRef, scoreName, startedAt, accMs, running}`），翻页 / 播放 / 切走都不中断，退出阅读或离开播放页再回来同一份谱会接着走，换谱才丢弃；暂停态也能直接结束。结束时落一条练习记录：`name` 取谱名、`source: 'reader'`、不带类型标签，因此记录页的类型分布里归「未分类」，累计次数与趋势照常统计。既有的「打卡」弹窗（含时长、BPM、存进度）保持原样，两条入口互不干扰。
- 计划执行台新增**一键开谱**（0.4.2 D1）：执行台当前条目底部多一个「开谱」按钮，只在条目绑了乐谱时出现，点了直接跳过去——PDF 落到绑定页、GP 落到起小节，位置与计划里设的一致；计时仍由执行台记，跳过去的谱面按「计划内」处理（阅读器与播放页的计时入口都隐藏、播放页「记录本次练习」显示「计划内 · 不重复记」并禁用），不会重复落第二条。未绑谱的条目底部仍是「跳过 / 完成」两枚按钮。注意 GP 是整页打开，跳走后返回主界面执行台的这一轮会重新开始（PDF 在应用内打开，返回后计时与进度不丢）；要跨页保留执行台需要先做执行态落盘，留待后续。
- 计划编辑页条目支持**拖拽排序**（0.4.2 F4，含真机手感打磨 F6 / F8 / F9 / F10）：编辑态每条行首多一个六点抓手（24 宽、整行高、`touch-action: none`），**戳到抓手即拖**，`::after` 把热区横向放大到 40；**在条目行任意位置长按 380ms 也能拖**（长按成立前手指先动就放弃、把手势还给列表，成立后才拦滚动）。拖动时那一条会被「拎」起来——脱离文档流的浮层整条贴着手指走（`translate3d` 逐帧跟位移、`scale(1.02)` + 浮起阴影、名称加粗、抓手转主色），原位置留一个虚线空框当落点提示，其余条目降到 45% 透明；抓住那一下有一次 12ms 轻震。落点按「指针落在那张卡片、再和各行中点比」判定，同模块换序、拖到别的模块也能搬过去，贴上下边 56px 自动滚动；拖动期间直接搬 DOM 不重绘，松手才按各卡片当前顺序回写数组，提示「已调整条目顺序」并标脏。真机踩到的两处坑也一并修掉：行内 `touch-action: auto` 会让位移被列表当滚动消费（浏览器起滚后直接 `pointercancel` 掉指针），行内文字可选会先触发文字选择 / 长按菜单（同样 cancel 掉指针）——现在编辑态行内禁选中禁长按菜单，拦滚动改成常驻的非 passive `touchmove`（只在拖拽成立后 `preventDefault`，未成立时列表照常滚），跟手位移同时由 `touchmove` 驱动。点抓手 / 轻点行（无位移、无长按）仍是打开编辑弹层，拖完紧跟那次 click 被吞掉。实测 360×900 真 touch：长按成立 → 浮层 `fixed` 与原行重合、上移 24px 后 `translateY -24`；松手顺序 `[B,A,C]`、`mod.items` 同步、toast 出、`dialog` 为空；跨模块 `m1[B,A] / m2[C,D]`；鼠标走抓手照旧。

**修复**

- 浏览器全量脚本 `gs_022` 的 DB 版本断言写死 `v6`，而 0.4.1 里 DB 已升到 `v7`（R8 给 `logs` / `scores` 补 `uid`），CI `browser-full (gs_022)` 自 `44b4fde` 起连续红、其余全量支全绿（本地同样的 `AssertionError`）：断言改为从 `js/services/storage/db.js` 现读 `DB_VERSION` 再比对，并补 `logs` / `scores` 两个 store 存在断言，以后升版不再过期。验证：本地 `360×900 / deep` 复跑 exit 0；推 dev 后 CI run `52102537617` 全绿（19 success / 1 skipped）。
- UI 回归的清理函数（`scripts/regress-ui-cdp.mjs` 的 `CLEAN_FN`）用 `indexedDB.databases()` 枚举库名，库被页面连接占用时 Chromium 会以「Uncaught (in promise)」形式抛 `InvalidStateError`，导致每轮稳定多算 1 条 runtime-error（位置固定在 `CLEAN_FN` 第 9 行）：改为直接 `open('GuitarShellDB')` 清 `plans` / `planLib`（库不存在时 open 建空库，页面随后 open v7 按 `contains` 补齐表，无副作用）。验证：`regress:ui -- --serve` 同 profile 连跑两遍 0 failure / 0 runtime-error。
- 浏览器回归 `gs_029`（阅读器外壳）把顶栏「直接工具钮」写死为 **2 个**，0.4.2 B2 给标题栏加了「计时」钮后连带三条断言假红（顶栏三段 / 按钮 40 视觉 44 热区 / 图标统一主文字色），而几何实测三钮均为 40×40、圆角 12、`::after -2px`、svg 18、同色：断言改为四段口径——**3** 个直接工具钮且顺序为 返回 → 计时 → 更多，并同时校验三钮的视觉与热区、同色。验证：本地 `360×900 / deep` 与 `320×720 / light` 两档均「通过」；`npm run check` 通过、`npm test` 335/335。
- UI 回归的「乐谱排序下拉」段偶发假红：前面段落开过谱面后阅读器仍停在谱上，书架工具栏（含 `#sortBtn`）不在可见态，断言直接判 `#sortBtn` 不存在（`scripts/regress-ui-cdp.mjs` 弹层段）。改为读到按钮缺失时先 `readerToShelf()`（点 `#btnBack` 退回书架再重读一次），仍不可达则按 SKIP 记录，不再假红。验证：`regress:ui -- --serve` 连跑 0 failure / 0 runtime-error。
- 计划执行台进度条**起算错一位**（0.4.2 E1）：`runProgress` 直接拿 0 起的 `index` 拼文案，站在第 2 条时显示「1 / 3」、看完最后一条显示「3 / 3」但实际才到第 3 条——改为 `index + 1` 并对总数封顶，第 1 条「1 / N」、第 2 条「2 / N」、走到末尾恒为「N / N」，空计划 / 空执行态返回「0 / 0」不抛错。新增 6 条单测（`tests/plan-run-progress.test.mjs`）覆盖起算、末条封顶、跳过推进、单条计划与空态。
- 计划条目里的「板块」改一边另一边不生效（0.4.2 F7，取代最初 F5 的「只读」做法）：计划条目是内容库条目的副本，最初把计划里的板块锁成只读、只允许回内容库改——真机上「预设计划」的条目是模板自带 id、库里没有原件，锁不生效，锁态 chip 的文字还贴在框左上。现在撤销只读：计划与内容库两处的 5 个板块 chip 都能点；**计划里改板块 → 写回内容库同 id 原件并同步其余计划副本**（toast「条目已更新 · 内容库已改 · N 条计划条目同步板块」），内容库改 → 同步所有计划副本（沿用 `syncPlanItemType`）；模板 / 自建条目库里没有原件，只改这一份副本。顺带修 chip 排版：`.chip` 补 `inline-flex` + 双向居中，不再靠「载体是 button」才对齐。实测：库来源条目弹层 `typeLock=false`、5 个 chip 全为可点按钮、`alignItems/justifyContent = center/center`、文字上下留白各 9px；计划里把该条改成「技巧」保存 → 草稿、内容库内存、`planLib` 落库三处 `type` 全为 `technique`。
- `gp-lite/player.html` 补齐 0.4.0 的类型色与遮罩 token（原先只在 `css/layout.css` 落地，GP 播放壳漏提交）：深色抬升面 `#2E2922 → #262220`（差 16 偏褐显脏，收到差 9、靠边框与投影表达抬升）、机能 `#D29C56 → #D9CD7D`（浅色 `#A8691A → #856F14`）、曲目 `#E4735E → #D98CB9`（浅色 `#B4402B → #8C3661`，均避开 `--primary` / `--danger` 撞色）、浅色遮罩 `rgba(42,37,32,.38) → rgba(0,0,0,.38)`（暖褐遮罩让整屏泛肉色）。壳内配色与主工程一致；`player.html` 在缓存清单内，`sw.js` 的 `CACHE_HASH` 同批按内容重算。

**变更**

- GP 播放页横屏双轨**纵向度量紧凑档**（0.4.2 C2）：命中横屏矮视口（`(orientation: landscape) and (max-height: 520px)`，与 CSS 同一断点）时，整套纵向度量收紧一档——弦距 `stringGap` 16→13（宽屏）/ 14→12（中宽）/ 12→11（窄屏），和弦行 24→20、和弦到谱面 14→10，谱面上下留白 8→5，节奏带 30→24（符干 22→18），歌词行 24→20、歌词间距 4→2，技术行单行 15→12（间距 6→4、行高 9→8），轨名行 14→12；双轨内部间距 `laneGap` 10→6、小节对之间 `pairGap` 18→10。竖屏与编辑器预览不传该档、数值与改动前逐项一致。实测真实双轨谱（33 小节 × 2 轨）：整谱总高 15470 → 12730（**−17.7%**），900×360 与 720×320 滚到底末行谱底距视口底 54（既有预留值），末行完整不被裁，无横向溢出；单段谱面系统高 218→181。
- GP 播放页竖屏**瘦身两处**（0.4.2 D2）：①计时浮条不再占一行——点顶栏秒表后，计时胶囊浮在谱面右上角（`00:00` + 状态 + 暂停 + 结束记录），谱面区域不再因为开计时被压矮 31px，折叠控制条、横竖屏切换后浮条都会自动贴回谱面顶；②顶栏第二行只留拍速与拍号，原来挤在同一行的 `Key`、小节数、`双轨同屏 / 单轨`、`Capo`、`变拍` 收进「更多」面板新增的「谱面」区块，窄屏不再出现横向滚动。「节拍器 / 预备拍」两个常用开关仍在首行不动（首行 6 个控件 + 折叠钮在 360 宽下装不进一行）。
- 记录页**只剩一条滚动条**（0.4.2 D3）：练习趋势展开后不再出现自己的滚动条，趋势卡、记录练习表单、练习列表连着一起滚，一路往下就能看到全部记录；「练习列表 + 导出 / 合并 / 筛选」那一行改成吸顶，滚到列表深处时它仍停在顶部，随时能切筛选，不用先滚回去。
- GP 播放页顶栏第二行**整行收进「更多」**，打开谱面默认收起控制条（0.4.2 E2）：拍速 −/+ 与拍号不再占顶栏（拍速调节在「更多」里本来就有精确输入与 ±/原速），拍号连同 `Key`、小节数、调弦、`Capo`、`变拍`、单/双轨一起进「更多 · 谱面」区块；顶栏只剩 返回 / 谱名 / 计时 / 更多 一行。打开谱子默认落在折叠态（只剩 音轨 / 播放 / 停止 / 节拍器 / 倍速 / 展开钮），要看「跟随 / 预备拍 / 状态」点展开钮即可；横屏矮视口仍是原来的悬浮条展开态，不变。实测 360×900 谱面高 718 → **786**（+68），320×720 从 528 → **606**，横屏 900×360 从 282 → **308**，折叠态播放正常、无运行时异常。
- 练习记录合并**改成按「一次执行」分组**（0.4.2 E3）：原来同一天同一计划的记录会全部并成一张卡（练了三次也只是一大坨），现在每练一次计划就单独一张卡，这一次练的条目收在里面，卡头照旧是「计划名 · N 项 · 分钟 · 时间区间」。执行台每开一轮生成 `runId`，记录按它精确归组；历史记录没有 `runId`，按「同一天同一计划、相邻两条间隔 ≤ 30 分钟」聚成一轮，超过空档就断成另一轮，所以老记录也能看出「练了几次」。合并开关与默认合并口径不变，关掉仍是逐条视图。
- 合并模式下的删除按钮**上移到计划层并统一对齐**（0.4.2 F1）：原来同一次练习的每一条都带一个「删除」，现在只在「计划名 · N 项」那行有一个——组卡头由 `<button class="group-head">` 改成 `div.group-head`（button 不能嵌 button），内部顺序 `[计划信息 flex:1][删除 44×44][箭头 18×18]`：点整行（含箭头、含空白）仍展开 / 收起，点删除只删不展开；展开体变成只读，只剩条目名 / 时长 / 时刻；箭头是真按钮，承载 `aria-expanded` / `aria-controls` / `aria-label`，键盘 Tab 到它就是合规入口。组删除弹层写「删除这次练习的记录」+「这次练习的 N 条记录会从本机删除，且无法撤销」，明细列计划名 / 条数 / 开始时间，确认后逐条调 `dbService.deleteLog`（不新增 DB 接口）。单条卡（非计划记录）的删除按钮补 `margin-right: 26px`（= 箭头 18 + 间距 8），与组卡删除落在同一列「距容器右缘 42px」。实测 360×900：单条卡与组卡 `.btn-del` 的 `left 257 / right 301 / 44×44` 完全相同，箭头左缘 309、与删除间距 8，展开体内删除按钮数为 0；删组后该组整体消失、单条卡不受影响；合并开关与计数口径不变。
- 「合并」开关按下**只变字色**（0.4.2 F2）：`.log-merge[aria-pressed="true"]` 去掉 `border-color` 与 `background` 两处声明，只留 `color: var(--accent-text)`，边框继续走 `.log-filter` 基类的 `--line`。实测按下前后 `borderColor` 恒为 `rgb(228,223,211)`、`backgroundColor` 恒为 `rgb(253,251,246)`，只有 `color` 在 `rgb(158,58,20)` ↔ `rgb(43,39,34)` 切换。门禁：`npm run check` 通过、`npm test` 336/336。
- 发布工具链三项 P1 收口（0.4.1 实战遗留）：①`scripts/release-publish.mjs` 的 dry-run 也把「工作区不干净」列为硬阻断（原先只警告、0.4.1 靠人工 `git stash` 绕开），并直接打印 stash 处理命令；②`scripts/release-finalize.mjs` 的归档目录从硬编码 `docs/archive/0.3.X` 改为按 `--ver` 推导 `docs/archive/<major.minor>.X` 并做存在性检查（目录不存在即失败、提示先建目录或核对版本主线），同时把空闲入口 H1（`CURRENT_TASK（空闲 · 待下一阶段立项）`）判定为 idle，不再误打印可直接复制的归档 Copy；③`regress:ui` 新增 `--serve`：自起 8123 静态服务与 9422 headless Edge（`spawn` + `windowsHide`，等价隐藏窗口；退出按 PID `taskkill /T /F`；profile 固定复用 `%TEMP%\guitarshell\ui-regress-edge`），不带参数时行为不变。验证：`npm run check` 通过、`npm test` 335/335、`regress:ui -- --serve` 连跑两遍 0/0、跑完 8123 / 9422 均释放；dry-run 在脏工作区实测 exit 1、`finalize --ver 0.4.1` 实测打印 `docs/archive/0.4.X`。


## [0.4.1] — 2026-12-27

> 基线 `0.4.0` / `versionCode 166`。本版为 0.4.0 发布后的 dev 累积：整改剩余 R7–R10（R2 CI 截图路径、R9 CHANGELOG 分卷 + 协作入口、R10 三类导出 + 弹层键盘可达性、R7 拆超大组件、R8 记录级合并同步），追加批 R11（壳内导出后缀）与 R12.1–R12.3（云同步卡片收口 / 表单精简 / 观感微调），以及 R4 本机错误日志环、R6 单测补强、R3 版本与缓存键工具链、R5.1 云端覆盖丢计划、R5.3 恢复原子写、调音器两处交互修复。净变化 **4 项新增 / 11 项修复 / 18 项变更**。
> 发布：tag `v0.4.1`（指向版本提交 `8e96b90`），Release ID `499444315`，asset `GuitarShell-0.4.1.apk`（asset ID `951727940`），本地 `dist/GuitarShell-0.4.1.apk`（`5,339,223` 字节，SHA-256 `E0A1A65BFB4B48C8A2A782E94F084B59B353CE3327ECAC39B362205E945863F7`）；远端 digest 与本地一致。
> 验证：`npm run check` 通过（v0.4.1，72 个 JS 文件，SW 缓存与版本一致、硬编码色值 0 处、控件尺寸写死 0 处）；`npm test` **335/335** 通过；`npm run regress:ui` 同 profile 连跑两次 **0 failure / 0 runtime-error**；浏览器脚本 17 → 18 支（新增 `gs_033`）。本版按当轮指令**豁免真机验收**（用户明确「这次不再真机验收，直接打包正式版发布」），发布前装机 `ca14b16` 核对 `versionName=0.4.1 / versionCode=167`。

**新增**

- 本机错误日志环（R4）：App 启动即监听未捕获错误与未处理的 Promise 拒绝，环形保留最近 50 条（单条正文截 4 KB，带时间 / 来源 / 版本），只写 `localStorage`、不上传不进备份；设置「关于」新增「诊断日志」行，显示条数、可查看最近 5 条、可一键清空（缓存键 `r38`）。
- services 层单测补强收尾（R6）：新增 `webdav-upload` 5 条（首次上传顺序「PUT 临时 → 校验大小 → 删正式 → MOVE」、MOVE 被代理挡住后回退正式文件 PUT、401 立即中止不换线、临时文件大小不符、删旧备份失败）与 `backup-schema-compat` 5 条（老备份无 `schema` / `schema` 写成字符串 `"4"` / `plans` 为 null / `schema 3` 却带 `plans` / 校验层拒绝非数组），`npm test` 296 → 311。
- 三类数据一键导出（R10）：记录页「练习列表」行右侧新增 30×30 导出钮，一次把练习记录 / 计划 / 内容库导出为三份 UTF-8 BOM 的 CSV（Excel 双击直开；计划按条目展开，一行一条目，含计划名 / 模块列）；网页端合并成 `guitarshell-export-<YYYYMMDD>.zip` 一次下载，Android 壳内按既有结论「WebView 不认 blob 下载」改走原生 `SaveBackup` 逐个写入 `Download/GuitarShell`。新增 `js/services/export/csv-export.js`（CSV 拼装 + store 模式 zip + CRC32，零依赖，配 10 条单测覆盖转义 / 行数 / 表头 / zip 结构与 CRC）。
- 记录级合并同步（R8）：云同步从「整包覆盖」扩出「合并同步」模式。① DB 升到 **v7**，`logs` / `scores` 补稳定 `uid`——新记录走时间戳式 `newUid()`，历史记录在升级事务里按内容派生（新增 `js/services/storage/uid.js`：`deriveUid('score'|'log', …)` 双种子 FNV-1a 32 位，同一份内容在任何设备算出同一个键），备份导出 / 恢复一并带 `uid`，老备份没带就按同法派生、不与已有记录重复入库。② 新增 `js/services/storage/merge-sync.js`：`mergeList` 按 uid 求并集、同键取较新（scores 看 `updatedAt || createdAt`、logs 看 `createdAt`，时间相等保留本机避免反复抖动），`mergeSnapshot` 一次合四表，`describeMergeStats` 输出「练习记录新增 2、更新 1 条」式摘要；**只增改、不传播删除**，删除仍只由「覆盖本地」承担。③ `dbService.mergeAll` 把四表合并写回放在同一事务（无同键 → `add`，同键较新 → 覆盖内容但保留本机自增 id），`backup.mergeBackup` 复用恢复侧的乐谱解码（解码失败一条都不写），云同步卡片新增「合并同步」按钮、保留「覆盖本地 / 上传备份」兜底，`cloudSync.merge()` 走 stat → 下载 → 确认弹层（明写「只新增和更新，不删除本机已有的数据」）→ 合并 → 刷新统计与列表。新增 14 条单测（uid 派生 5 + 合并规则 9，含「连合三次结果不变」「本机较新不被覆盖」「本机已删记录不被拉回」）。验证：`npm run check` 通过（72 个 JS 文件、规则 1/2/3 全 0 + 豁免 4 条）、`npm test` **335/335**、`npm run regress:ui` 同 profile 连跑两次 **0 failure / 0 runtime-error**；CDP 手测：本机 2 条记录 + 1 份乐谱、云端 2 条记录（其中一条与本机「共同B」同 uid）+ 1 份乐谱 + 1 个计划，第一次合并 scores +1 / logs +1 / plans +1，第二次全部 `kept`、四表计数不变，本机独有记录与乐谱未被删；空表单点「合并同步」提示「请先填写账号」，云端没有备份时提示「云端还没有备份，先上传一次再合并」并正确退出忙态。

**修复**

- 安卓壳内「导出」得到的四份文件后缀全被追加成 `.json`（`guitarshell-export-…-logs.csv.json` / `…-README.txt.json`），Excel 双击按 JSON 解析失败（R11，R10 验收漏项）：`SaveBackupPlugin` 把 `MediaStore` 的 `MIME_TYPE` 与 `MediaScanner` 的 MIME 都写死 `application/json`，MediaStore 见文件名后缀与 MIME 不符就按 MIME 补后缀；改为 `resolveMime()` 按扩展名兜底（`.csv → text/csv`、`.txt / .md / .cho → text/plain`、其余 `application/json`），`save()` 支持调用方显式传 `mimeType` 并贯穿两条写入路径，`practice-log.js` 的 `saveFilesNative()` 逐个文件传该值；备份 JSON 不传参数、行为不变。真机复验四份后缀恢复为 `.csv` / `.txt`、字节数与修前一致，回读 `logs.csv` BOM 与中文表头正常。
- 调音器「设置 → 调弦 → 自定义调弦」整页点哪都退回设置主页、弦位音高选不了：给关闭 / 返回图标钮补 `::after` 热区时漏了定位上下文，热区按最近的定位祖先铺开、盖住整页并接管点击；补齐 `position: relative` 后热区落回按钮自身（缓存键 `r31`，回归脚本加命中断言防复发）。
- 调音器「自定义调弦 → 选音高」弹层打开瞬间，背后设置面板整体上跳约 125px 再 200ms 回弹：`openNotePicker` 用 `scrollIntoView` 定位当前音高，会把祖先（含弹层外壳）一起滚动；改为只算列表自身 `scrollTop`（缓存键 `r32`，回归脚本加逐帧位移断言防复发）。
- 回归脚本 `runtime-error` 计数过滤 Edge 自身遥测上报（`appType: edgeChromium` / app error sampling），不再把浏览器内部噪声算进失败。
- 云端「覆盖本地」会静默丢掉练习计划与内容库（R5.1）：下载侧校验只返回 `scores / logs`，把 `schema / plans / planLib` 裁掉，`restoreBackup` 因此走「不动本机计划」分支；改为本地恢复与云端下载共用 `backup.validateBackupPayload`，完整 payload 原样透传（缓存键 `r33`，新增 5 条载荷校验单测）。
- 云端覆盖确认弹层的「云端」行与恢复完成提示补上计划数（含内容库条数）；空备份判定把「只有计划的备份」也算有数据，但预置内容库条目不参与判定（否则空备份警告会永久失效）。
- 恢复备份「先把库清空、再导入」是两段独立事务，导入中途失败（配额不足 / 记录非法 / 进程被杀）会让本机数据被清掉且无法回滚（R5.3）：改为所有乐谱解码成功后才动库，清空与写回落在同一个 IndexedDB 事务（`db.replaceAll`），失败整体回滚；乐谱数据损坏时直接报「第 N 份乐谱数据无效」且不碰库（缓存键 `r34`，新增 4 条恢复链路单测）。
- 云同步「覆盖本机」或设置「清空数据」之后，计划板块与内容库仍显示替换前的内容、必须杀掉 App 重开才更新：`plan.js` 的 `boot()` 用 `_loaded` 旗标只读一次库，且只监听 `app-tab-changed`、不监听 `gs-data-changed`（全项目仅书架监听该事件）；补上监听后重新读库并回计划首页（缓存键 `r35`）。
- 云同步失败一律只显示「连接失败，可重试」，401（错填登录密码）、断网、超时看起来一模一样：`webdav` 的错误对象补 `status` / `code`，新增 `describeCloudError()` 分档为凭据 / 权限 / 路径 / 服务端 / 超时 / 网络 / 未知，并各给一句下一步提示；折叠行改为「原因 + 下一步」，最近一次失败留 `gs_cloud_last_error` 并一直回显为「上次失败 <时间>：<原因>」（上传 / 下载成功也不清除，只由下一次失败覆盖；缓存键 `r36` → `r37`，新增 10 条单测）。
- 浏览器回归 `gs_016` 在 CI 上必红（Linux runner）：截图输出路径写死 `os.environ.get("TEMP", r"C:\Users\Mao\AppData\Local\Temp")`，runner 没有 `TEMP` 且该目录不存在，`write_bytes` 抛 `FileNotFoundError`；改用 `tempfile.gettempdir()`，与 `gs_026 / 028 / 029 / 030` 写法一致（本地 Windows 出图路径不变）。
- 通用弹层关闭后焦点回不到触发按钮（R10）：`app-dialog` 只记 `document.activeElement`，从组件 Shadow DOM 内打开时拿到的是 host 元素（不可聚焦），`focus()` 静默失败、焦点掉到 `body`；改为穿透多层 `shadowRoot` 取真实聚焦元素作为回还点，关闭后正确落回原按钮；顺带补 Tab / Shift+Tab 在弹层内闭环（可聚焦元素过滤、末→首与首→末回环、焦点逃逸后拉回），与既有 `role=dialog` / `aria-modal` / `aria-labelledby` / 初始焦点 / Esc 构成完整键盘路径；新增 `tests/browser/gs_033.py`（19 条，四组视口 / 主题全绿）并进 CI 全量层，matrix 由 17 支变 18 支。

**变更**

- 全局设置里的云同步卡片收口（R12.1）：设置抽屉滚动容器 `.body` 改 `scrollbar-gutter: stable` 并把滚动条收细到 8px，展开云同步卡片时不再因滚动条出现而整列变窄（卡片宽度由跳变改为恒宽）；删掉折叠头下的独立状态说明行，状态与失败原因（含下一步提示）统一写在「测试连接」下方那一行，收起态仍由折叠头右侧的短句摘要 + 圆点承担，同一状态不再出现两遍；去掉常驻的「上次失败 <时间>：<原因>」后缀（当轮失败本来就会显示原因 + 重试，圆点变红即表示最近失败过）。
- 云同步表单精简（R12.2）：页首只留「坚果云 WebDAV · 手动上传 / 下载」，把「用应用密码、不填登录密码」挪到应用密码输入框下方、改成强调色 + 加粗 + ⚠ 的提示行，占位文案也改成「应用密码（不是登录密码）」；备份路径与同步通道收进「高级」二级折叠（默认收起，行尾显示当前路径，配自定义通道时追加「自定义通道」）；已记住密码时账号区收成一行脱敏摘要（如 `cu***@163.com · 已记住密码` + 「更换」），点「更换」才展开两个输入框，未保存凭据时照旧直接展开；折叠态四个输入框仍留在 DOM（只 `hidden`），`readForm()` 取值路径不变；顺手修掉 `display:flex` 盖住 `[hidden]` 导致「更换」后摘要不消失的问题。
- 云同步卡片观感二次微调（R12.3）：滚动条不再自写 `8px`，粗细回到 `base-sheet` 全局档（与书架同一条 `*-webkit-scrollbar` / `scrollbar-width: thin` 规则），只保留滑块颜色；「上次同步」状态行去掉背景、边框与圆角，改为纯文字（保留 `min-height` 防止状态换行时下方按钮跳动）；记住密码下方的提示整行删除（勾选态的 AES 长句、未勾选态的「只在本次填写中有效」）、`setHint()` 失去调用者一并移除；页首说明 / 账号区 / 「高级」/ 「测试连接」之间加三条 `--line-soft` 的 1px 淡分隔线（`<hr class="cloud-rule">`，挂在固定位置，不随「高级」折叠消失）。
- CHANGELOG 按大版本分卷（R9）：2506 行的单文件拆成主文件 + `changelog/CHANGELOG-0.1.md`（0.1 及更早，含全部 0.0.x 与「历史专题：阅读进度双轨制」）/ `-0.2.md` / `-0.3.md` 三卷，只搬不删、历史 `[Unreleased]` 段原样留卷；主文件保留 `[Unreleased]` + `0.4.0` + 版本索引表（拆前 99 段 / 1287 条，拆后三卷合计一致）；新增最小 Issue 模板 `.github/ISSUE_TEMPLATE/bug_report.yml` + `config.yml` 与根目录 `CONTRIBUTING.md`。
- 浏览器回归脚本收敛并接入 CI 分层（R2）：17 支脚本按 360×900/deep 全量复跑 **17/17 绿**（修三处落后一版的旧期望：`gs_015` 的 `cloud.failure` 对象化与两处文案、`gs_019` 卡片名去扩展名、`gs_024` 排序菜单多出「最近阅读」）；CI 改为 PR 只跑 3 支冒烟、push `main`/`dev` 与手动触发跑 17 支 matrix（`fail-fast: false`，每支独立日志与截图 artifact）。
- 版本号与 SW 缓存键不再靠手工维护（R3）：新增 `npm run bump -- <x.y.z> [--code N]`，一次改齐 `package.json` / `version.js` / `sw.js` / `build.gradle`（名称 + code）/ README 徽标并跑 `check`；缓存键改由 `scripts/cache-hash.mjs` 按 `ASSETS_TO_CACHE` 实算成 `-hXXXXXXXX`，`check` 每次自动回填并对残留的 `rNN` 后缀判失败，`sw.js` 删掉 30 余行手写注释链。
- 控件档位补齐四档（只加档位、既有值不变）：`--r-pill: 999px`（胶囊 / 圆形钮）、`--r-float: 18px`（浮层 / 抽屉 / 仪表）、`--r-icon: 12px`（图标钮）、`--ctl-h-chip: 32px`（密集小格）。
- 样式门禁规则 3 从「只认 `.btn*` 起头」扩到控件白名单（`-btn / -chip / -opt / -toggle / -step / -act / -tab / -tool / -switch / -seg / -fld / -in` 及 `btn / chip / switch` 裸类），取值已 token 化（含 `var()`）与 `50% / auto / inherit` 等几何值不再计数；已迁移组件单独成名单、必须 0 条。扩面后实测其它组件存量 64 处（书架 22 / 调音器 19 / 节拍器 14 / 记录 7 / 设置 1 / 分享预览 1）。
- 练习计划板块残留裸值转档位：圆角 13 处、字号 27 处、高度 4 处改为引用 `--r-* / --fs-* / --ctl-*`，显示值一律不变；「必做 / 选做」18 高状态标按观感登记 `base-override` 例外。
- 其余六个板块组件（节拍器 / 调音器 / 记录 / 书架阅读器 / 设置 / 分享两组件 + 通用弹层）同值换档位：控件 `height` / `border-radius` / `font-size` 全部改引 `--ctl-* / --r-* / --fs-*`，**显示值零变化**；规则 3 存量 64 → 0，上述组件一并进「已迁移名单」。
- 触控热区补到 44px（视觉尺寸不变）：调音器关闭钮、阅读器卡片编辑角标补 `::after` 负向外扩；节拍器预备拍选项与练习 HUD 按拍板 E 直接收 44。
- 无档位对应的例外按观感登记 `base-override`：节拍器旋钮步进 28 / 开关 44×26、调音器若干 26–28 小钮、记录趋势胶囊 30 与范围分段 30、设置外观选项 38、阅读器顶栏钮 40 与更多菜单 42、图标类字号（24 / 18 / 20）。
- 样式门禁规则 3 转硬失败（`STYLE_BTN_LITERAL_STRICT = true`）：七个板块组件存量 0 后，任何新增控件裸 `height / border-radius / font-size` 直接 fail；`UI_DESIGN_SPEC` §6 例外表与 §7 偏差表同步回填。
- 阅读器样式串与显示层纯函数外提（R7 Step 1，纯重构、行为零变化）：`js/components/sheet-reader.js` 中 635 行的 `readerCSS` 模板串原样搬到 `js/components/styles/sheet-reader-styles.js`（`export const readerCSS`），书架卡片显示层的 `escapeHtml / formatBadge / scoreTitleOf` 搬到 `js/services/score/score-display.js`；`SheetReader` 仍按 `adoptBase(this.shadowRoot, readerCSS)` 一次性注入，选择器、数值、注释、函数签名一字未改。`sheet-reader.js` **4063 → 3404 行**；`sw.js` 缓存清单 +2（78 个文件，键 `h86f911b0 → h17d2da7c`）；`scripts/check.mjs` 的主按钮 4 条扫描路径改指 styles 文件、`BTN_MIGRATED_FILES` 登记 `sheet-reader-styles.js`；`gp-lite/engine/tests/sheet-s4-library-width.test.mjs` 改为「组件 + 样式」两文件拼接读取，后续再拆不会失效。验证：`npm run check` 通过（58 个 JS 文件、规则 1/3 各 0 处、规则 2 剩余基线 0 + 豁免 4 条）、`npm test` **321 全绿**、`npm run regress:ui` **0 failure / 0 runtime-error**（深浅 × 360×900 五 Tab + 三弹层 + 计划专项，320×720 深浅五 Tab）。
- 阅读器页级书签与拆分建卡外提（R7 Step 2a，纯搬移、行为零变化）：`initLogic()` 闭包里两段整体搬到独立模块——`js/components/reader-bookmarks.js`（`createReaderBookmarks`，页级书签增删 / 徽标 / 列表）与 `js/components/reader-split.js`（`createReaderSplit`，页码输入 / 页码选择器 / 缩略图预览 / 建卡事务）；模块入口接收「组件实例 + 闭包兄弟函数」，`this.` 改 `R.`、元素仍在模块内 `$()` 查询，事件绑定随代码一起搬、注册顺序与原来一致。`sheet-reader.js` **3403 → 2990 行**；`sw.js` 缓存清单 +2（实算 80 个文件，键 `h17d2da7c → h6a283492`）。验证：`npm run check` 通过（60 个 JS 文件、规则 1/2/3 全 0 + 豁免 4）、`npm test` **321 全绿**、`npm run regress:ui` 连跑两次 **0 failure / 0 runtime-error**，另用 CDP 手测 PDF 示例：书签面板开合 / 添加后徽标 `1` / 删除后徽标归 `0` 且隐藏、拆分弹窗提示「原谱共 2 页 · 将抽取第 1–1 页，共 1 页」与取消关闭、缩放 `100% → 125% → 100%`，均与改动前一致。
- 阅读器四段闭包整体外提（R7 Step 2b，纯搬移、行为零变化）：`js/components/reader-pdf.js`（`createReaderPdf`：PDF 库按需加载 / 懒渲染窗口 / 预载半径 / 淘汰与分辨率切换，235 行）、`js/components/reader-covers.js`（`createReaderCovers`：封面水化，`revokeCoverUrls` 仍挂实例，67 行）、`js/components/reader-text.js`（`createReaderText`：文本谱 DOM 构建与滚动行高亮，131 行）、`js/components/reader-log.js`（`createReaderLog`：练习记录表单 / 弹窗 / 打卡提交，97 行）；模块入口收「组件实例 + 闭包兄弟函数」，`this.` 改 `R.`，元素仍 `$()` 现查，绑定随代码搬。`sheet-reader.js` **2990 → 2547 行**；`sw.js` 缓存清单 +4（84 个文件，键 `h6a283492 → h1ad81aec`）。搬移中发现两处遗留引用（日志模块止锚点外的 `bindBackdrop(logModalMask, closeLogModal)`、`renderList` 内的 `revokeCoverUrls()`），当轮一并改为模块内绑定与 `this.revokeCoverUrls()`，启动期零异常。验证：`npm run check` 通过（64 个 JS 文件、规则 1/2/3 全 0 + 豁免 4 条）、`npm test` **321 全绿**、`npm run regress:ui` 连跑两次 **0 failure / 0 runtime-error**，CDP 手测 PDF 示例 2 页均 `loaded` 且有 canvas、书架封面 2 张、文本谱 16 块且当前行高亮恒 1 块、练习记录弹窗开→进度文案「文本谱 · 开头」→干净关闭→返回书架。
- 阅读器导入 / 禅定与手势 / 迷你节拍器三段闭包整体外提（R7 Step 2c，纯搬移、行为零变化）：`js/components/reader-import.js`（`createReaderImport`，208 行：`handleFiles` 单文件与批量导入、格式嗅探与查重、`handleInputChange` 与 5 个 file input 绑定、动作面板按钮、相机 / 相册 / 手机文件导入）、`js/components/reader-zen.js`（`createReaderZen`，331 行：`setMmFaded / setZoomFaded / fadeReaderChrome` 虚化状态机、`revealZenControls / hideZenControls / cancelZenHold / startZenHold` 与 `setZenLock`、单页全屏、键盘翻页、拖拽与滚轮、双指缩放）、`js/components/reader-mini-metronome.js`（`createReaderMiniMetronome`，223 行：旋钮初始化与绘制拖动、拍号菜单开合与 `applyMiniTimeSig / renderMmTimeSig`、起停、± 步进、设置读取）。`sheet-reader.js` **2547 → 1910 行**，R7 的 **< 2000 行目标达成**；`sw.js` 缓存清单 +3（实算 87 个缓存文件，键 `h1ad81aec → hf7438217`）。搬移中一并修掉三处归属 / 声明冲突（迷你节拍器三行 DOM 常量误落 zen 段、`$` 在模块 ctx 中重复声明、mini 模块解构名与内部 `const` 重名），启动期零异常。验证：`npm run check` 通过（67 个 JS 文件、规则 1/2/3 全 0 + 豁免 4 条）、`npm test` **321 全绿**、`npm run regress:ui` 新 profile 首跑 1 条已知 CLEAN_FN 清理期 runtime-error、同 profile 随后连跑 **0 failure / 0 runtime-error**（其间出现过一次历史已知 profile 复用累积的 4 条 B 组弹层 FAIL，再跑即 0/0），CDP 手测：迷你节拍器起停（`playing` 类切换）、旋钮拖动 BPM `120 → 30`、`±` 步进 `30 → 31`、拍号菜单 `hidden` 开合与 `aria-expanded` 切换、选 3/4 后按钮文案与 `mmTsNum/mmTsDen` 均为 3/4；禅定开启 `zenLock.show`、`viewer` 轻点后 `revealed` + `aria-hidden=false`、长按 1 秒解锁、`zoomIn 1.25 → zoomOut` 回位、返回书架；导入 5 个 `onchange` 均为 function，PC 路径点导入直接触发文件选择（`isMobile` 分支，无动作面板）。
- 节拍器样式串 / 结构串 / 预节拍选择器三块外提（R7 Step 3a，纯搬移、行为零变化）：`js/components/styles/metronome-styles.js`（`metronomeCSS`，372 行，原样搬走无插值）、`js/components/metronome-markup.js`（`metronomeHTML`，195 行，10 处 `` `${icon(...)}` `` 插值随常量一起搬，模块内 `import { icon }`）、`js/components/metronome-prebeat.js`（`createMetronomePrebeat`，122 行：`openPrebeatPicker / closePrebeatPicker / renderPrebeatOptions / positionPrebeatSheet / applyPrebeat` + `followAudioPrebeat / followAudioPrebeatMode` 点击绑定 + 选择器遮罩 `bindBackdrop`）；`metronome.js` **2589 → 1905 行**，R7 的 < 2000 行目标同样达成。联动：`sw.js` 缓存清单 +3（实算 70 个缓存文件）；`scripts/check.mjs` 主按钮扫描路径由 `metronome.js` 改指 `styles/metronome-styles.js`，`BTN_MIGRATED_FILES` 登记 `metronome-styles.js`。验证：`npm run check` 通过（70 个 JS 文件、规则 1/2/3 全 0 + 豁免 4 条）、`npm test` **321 全绿**、`npm run regress:ui` 同 profile 连跑两次 **0 failure / 0 runtime-error**，CDP 手测节拍器 140×46「开始/停止」双向切态、`.main-inner` 12px 内边距与 3 个信息格证明样式串与结构串生效、设置面板宽 400 开→遮罩三段点击关闭、跟练模式下预拍「2 小节」打开出 3 个选项并回填 `prebeatBars=2`、预拍模式（勾循环后）出 2 个选项并 `aria-expanded` 切换。

## [0.4.0] — 2026-12-24

> 基线 `0.3.14` / `versionCode 165`。本版为 0.3.14 发布后的 dev 累积：练习计划板块 M1–M9（底栏第 5 个 Tab、计划模型与内容库、执行台、随手练、记录）与 UI 体系收口 U1–U18（档位 token + 按钮角色类、计划板块齐档位、真机四轮反馈整改）。
> 发布：tag `v0.4.0`（指向版本提交 `1051743`），Release ID `496321352`，asset `GuitarShell-0.4.0.apk`（asset ID `935397961`），本地 `dist/GuitarShell-0.4.0.apk`（`5,304,485` 字节，SHA-256 `2DD58BE9AFBFC840E4F7553A82958B857E2FFC0A261F6325BA74211C1FA7AF18`）；GitHub API 上传一次成功，远端 digest 与本地一致。
> 验证：`npm run check` 通过（v0.4.0，53 个 JS 文件，SW 缓存与版本一致、硬编码色值 0 处）；`npm test` 277/277 通过；`npm run regress:ui` 0 failure / 0 runtime-error（360×900 深浅×五 Tab + 三弹层 + 计划专项、320×720 深浅×五 Tab + 计划页两条）。本版 `0.4.0` 正式包按当轮指令发布，已装机 `ca14b16` 核对 `versionName=0.4.0 / versionCode=166`。

**新增**

- 练习计划板块：底栏第 5 个 Tab（节拍器与调音器之间），三子 Tab「我的计划 / 预设计划 / 新建」；计划模型与草稿工具、DB v5 新增 `plans` store 并接入备份 / 恢复 / 冲突戳；条目编辑（名称、类型、必做选做、时长、BPM、要求、绑谱留位）；预设模板两条；内容库本机池（五类型筛选、增删改）；执行台（准备 → 逐项计时 → 结束汇总）；随手练纯计时（`planId = null`）；记录页落一条练习。
- 0.4.0 UI 体系收口：新增控件档位 token（`--ctl-h-main` / `--ctl-h-sub` / `--ctl-h-row`、`--r-card` / `--r-list` / `--r-input` / `--r-chip`、`--fs-main` / `--fs-sub` / `--fs-row` / `--fs-aux` / `--fs-micro`）与 `base-sheet.js` 按钮角色类；练习计划五类型色（机能黄 / 技巧蓝 / 节奏绿 / 曲目玫 / 乐理紫）。

**修复**

- 抽屉 + 弹窗叠放时按返回键直接退出应用：浮层返回栈由单槽 `_layerOff` 改为 `Map` 多槽，按层级逐层关闭。
- 新建页开草稿后返回落到「我的计划」而非「新建」；改为保存成功后才切到「我的计划」。
- 弹窗 / 抽屉四周肉色光晕与浅色整屏滤镜感：浮层投影改用中性黑 `--shadow-float-rgb: 0,0,0`，浅色遮罩由暖褐改中性黑。

**变更**

- 练习计划板块 UI 按档位重写：删 10 个自造按钮变体改引角色类；行高收敛 48（裸行）/ 64（卡）；辅助字分说明 11/400 与计数 11/600 两级；区块间距收成跨组 24 / 组内 12。
- 页面内卡、入口条、输入框、类型标签填充统一 `--bg1` + 1px 边框，去掉大面积中亮暖褐面；浮层（弹窗 / 抽屉）边框并入强线档，弱线例外清零。
- 内容库入口条升级为与随手练、三段同级：三个 Tab 下都出现、恒为列表尾行，同宽同缘。
- 新建页去掉「创建」按钮，改为两行「第一步」入口行（点即开草稿）；改名态收掉右侧统计小字，输入框独占整行。
- 全局设置-外观：下拉触发值去框去底，选中项不再用描边与主色填充，只保留右侧对勾。


## 版本索引（历史卷）

历史版本段已按大版本拆进 `changelog/` 目录（2026-12-26，R9 拆卷，只搬不删）。主文件只保留 `[Unreleased]` 与 `0.4.x`。

| 版本段 | 卷文件 | 段数 | 条目数 |
| --- | --- | --- | --- |
| 0.3.0 – 0.3.14 | [changelog/CHANGELOG-0.3.md](changelog/CHANGELOG-0.3.md) | 15 | 148 |
| 0.2.0 – 0.2.9 | [changelog/CHANGELOG-0.2.md](changelog/CHANGELOG-0.2.md) | 13 | 172 |
| 0.1.1 – 0.1.30 + 0.0.x + 历史专题 | [changelog/CHANGELOG-0.1.md](changelog/CHANGELOG-0.1.md) | 69 | 937 |

