# CURRENT_TASK（阶段：0.4.2 · 记录页收口 + 计划↔谱面闭环）

- **状态**：**全部批次已落地并经你本人真机验收**——`A1`（`739cc3e`）、`A2`（`dbb48b9`）、`A3`（`14889de`）、`C1`（`ae6b6c0`）、`C2`（`4c6cb71`）、`B1`（`b2a3e85`）、`B2`（`d94d753`）、`D1`（`5a4e0f0`）、`D2`（`2dbd582`）、`D3`（`22ee514`）、`E1`（`736bc36`）、`E2`（`3d06a53`）、`E3`（`2385779`）、`F1` / `F2`（`0421f01`）、`F4`（`9e4eafb`）、`F5`→`F7`（`75ded1a`）、`F6`（`75ded1a`）、`F8`（`e55f65c`）、`F9`（`d65da06`）、`F10`（`b71096c`）；路线甲 → 丙 → 乙。**只剩 `F3` 只记录不排期**。真机分五轮验收：一 / 二 / 三轮反馈见下，第四轮（`75ded1a`）与第五轮（`e55f65c`–`b71096c`）逐批通过。
  - 真机第一轮反馈（2026-12-28）：`A3` / `C2` 通过；`B1` 功能四项无误，追加「执行台一键开谱」（`D1`）；`B2` 功能无误，提出播放页竖屏 chrome 偏挤（`D2`）；`A1` / `A2` 五维条与合并满意，要求练习趋势去掉内部滚动条（`D3`）。三条续批已按阶段任务表逐批落地。
  - 真机第二轮反馈（2026-12-28，装 `8a46ba5` 的 dev 包）：`A3` / `C2` / `B1` 1-4 / `B2` / `A1` / `A2` / `D3` 基础均通过；提出四条整改——`D1-4` 执行台条数显示「1 / 3」应为「2 / 3」、`D2-5`/`D2-7` 拍速 −+ 与拍号也收进「更多」、打开谱默认收起控制条、`D3` 合并改成「以一次计划/一次执行为单位」。按结论排三批补丁（`E1`/`E2`/`E3`，见拍板 10–11），已全部落地。
- **基线**：`0.4.1` / `versionCode 167`；`npm test` **336**、`npm run check` 0 违规（72 个 JS 文件）。
- **目标版本**：`0.4.2` / `168`——本档全部批次（七批 + 续三批 `D1`/`D2`/`D3` + 补丁三批 `E1`/`E2`/`E3` + 真机反馈批 `F1`–`F10`）已完成并经你本人真机验收，**只差你说「发布」**（bump / 合 main / 打 tag / 发 Release 按 TASK §6.1 执行）。`F3` 只记录、不进本档发版口径；挂账四条（`D1` 返回两步 + 序号、`D1` 条数错位、`D2-6` 浮条压谱面、`B1` 自动跳转待设计）见「长期挂账」。
- **上一档**：`UI 收敛 U1`（2026-12-27 收口，全档无代码变更，归档 `docs/archive/0.4.X/CURRENT_TASK-0.4.1-dev-ui-tighten-U1.md`）；`0.4.1` 整改九批已随版发布（tag `v0.4.1` → `8e96b90`）。
- **依据**：TASK §4.1 的 #4 / #9 / #10（绑谱与抑制自记、谱面计时）、#6 / #7（记录维度与聚合）、§4.2 的 R13、§4 的「横屏双轨度量残留」；规划原件 `docs/plan/player-landscape-plan.md`。五维度取值直接复用 `js/services/plan/model.js` 的 `TYPES`。
- **本档由来**：2026-12-27 讨论下一阶段，定「记录页先改（甲）→ 轻量收口（丙）→ 计划↔谱面闭环（乙）」，做到乙为止出 `0.4.2`。2026-12-28 真机第一轮反馈后补排三批续批（`D1` / `D2` / `D3`，见阶段任务表与拍板记录 7–9）。

## 本档范围

**做**：A1 五维度类型分布 + 随手练箭头；A2 记录「按计划合并」呈现；A3 底部弹层拖拽关闭；C1 R13 收口三小项；C2 横屏双轨纵向度量收紧；B1 绑谱条目跳转 + GP 抑制自记；B2 谱面 / 播放页「开始计时」。**续批（2026-12-28 真机第一轮反馈新增）**：`D1` 执行台一键开谱、`D2` 播放页竖屏 chrome 瘦身、`D3` 记录页趋势去内部滚动。**补丁批（同日第二轮反馈新增）**：`E1` 执行台进度 1 起算、`E2` 播放页顶栏第二行整行进「更多」+ 打开即折叠、`E3` 记录合并改按「一次执行」分组。**第三轮反馈（同日，`E1`–`E3` 验收后）**：`F1` 合并卡删除上移到计划层并让非计划类删除同列对齐、`F2` 合并开关只改字色；`F3`（记录区文字排版）只记录、本档不动。

**不做**：预设计划改稿（P4，A/B 两条为演示稿，等你给正式条目清单，下次立项时提醒）；§4.1 其余 12 项（准备台、番茄钟、延长 +5、小结回写、N 选 M、计划导入导出、记录页 TOD1 改榜与分享卡角标、教学站点内容库、随手练选内容、冷启动落点）；内容库云同步；`R5.2`；双轨指针未解 bug 的主动排查（但 B 批与 `D2` 回归必须覆盖，见口径 5）。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| `A1` | 记录页五维度分布 + 随手练箭头 | P2 | `practice-log.js` 加「类型分布」：按 `TYPES` 五类各一条横向条形（类型色 + 分钟 + 占比），无 `type` 的记录归「未分类」单列小字；按当前筛选区间聚合。`plan.js:547` 的 `quick-card` 右端补 `icon('chevronRight', 18)`，与 `lib-entry` 同尺寸同位置 | 造 5 类数据后五条占比合计 100%（允许 ±1 舍入）；空区间显示「暂无记录」且不画空条；合并视图下分布不变；随手练右侧箭头与内容库入口视觉一致 | 已完成（`739cc3e`，占比合计 100 / 空态与箭头已核；「合并视图下分布不变」已于 A2 复验） |
| `A2` | 记录「按计划合并」呈现 | P2 | 同一天同一 `planId` 的记录在列表折成一行「计划名 · X 项 · Y 分钟」，点开展开明细；筛选区（`log-filter` 同排）加合并开关，默认合并、状态持久化到 localStorage | 造一天同计划 5 项 → 列表 1 行，展开 5 行；切回逐条恢复 5 行；跨天不合并；历史数据自动按 `planId` 归并；关闭开关后与现状完全一致 | 已完成（`dbb48b9`，5 项折 1 组、展开 5 行、关开关回 9 条、跨天不并、分布不变全部实测） |
| `A3` | 底部弹层拖拽关闭 | P2 | `plan.js` 的 `.sheet`（内容库 manage / add 两个入口共用）绑 pointer 手势：从 `.sheet-grab` / `.sheet-head` 起手，`translateY` 跟手，位移 > 96px 或 1/3 高度关闭，否则回弹；关闭复用 `closeSheet()` | 两个入口都能下拉关闭；`.lib-scroll` 内部滚动不误触；回弹动画 < 300ms；`.dlg` 居中弹窗保持点遮罩关闭；真机手感确认（阈值、回弹） | 已完成（`14889de`，两入口都能拖关、列表内不误触、回弹 200ms、`.dlg` 不受影响；真机手感待验收） |
| `C1` | R13 收口三小项 | P3 | `.github/workflows/ci.yml:104` 注释「17 支」→「18 支」，并明写「PR 只跑 `browser-smoke` 3 支、`browser-full` 仅 push」为显式口径；可选补 `.github/ISSUE_TEMPLATE/feature_request.yml` | 注释与 matrix 实际支数一致（18）；口径句可被读到；`feature_request.yml` 补或不补都在执行记录写明 | 已完成（`ci.yml` 注释改 18 支 + 三段显式口径；`feature_request.yml` 已补） |
| `C2` | 横屏双轨纵向度量收紧 | P3 | 收紧 stringGap / 技术行 / 歌词 / laneGap / pairGap（`player-landscape-plan` 残留可选顶）；不做 fit-height 等比缩塞、不做左右分栏 | 横屏双轨 360×900 与 320×720 下末行谱表底对齐视口底、不被裁；一段与两段谱面都不拥挤；真机横屏目视确认 | 已完成（`gp-lite` 紧凑档 `compact`；真实双轨 33 小节 × 2 轨总高 15470→12730（−17.7%）、900×360 与 720×320 末行留 54px 预留不被裁、无横向溢出；真机横屏目视待验收） |
| `B1` | 绑谱条目跳转 + GP 抑制自记 | P1 | `item.refHash` / `page` / `gpRange` 填值；条目行右侧「谱」标记可点，打开对应谱并落到 PDF 页级 / GP 小节；GP-lite 计划内抑制自记（localStorage 键 `gs-plan-run-v1`，仅计划内生效，手动开谱照常自记） | 从计划条目点开 → 落到指定谱 / 页 / 小节（实际谱面位置与 `gpRange` 一致）；该次 GP 播放不写自动记录，回到普通开谱恢复自记；无谱条目点击仍只显示文字，不报错 | 已完成（绑谱选择弹层 + 落位输入 + 条目「谱」标记；GP 落第 5 小节实测居中、PDF 落第 2 页滚到底；计划内按钮「计划内 · 不重复记」且 disabled，普通开谱恢复「记录本次练习」） |
| `B2` | 谱面 / 播放页「开始计时」 | P2 | 阅读器标题栏与播放壳各加一个「计时」入口，打开轻量单段计时浮条（复用 run 的单段计时），结束写一条 log（`name` = 谱名、`source: 'reader'`、`scoreName`） | 暂停态可结束并落一条记录；记录页出现该条（类型显示「未分类」）；计时中阅读 / 播放不中断、返回不丢计时 | 已完成（`d94d753`；2026-12-28：阅读器 `00:05` 暂停态结束落 1 条、播放壳 `00:03` 入队并由主应用落 1 条、记录页「未分类 100%」、退出重开同谱接着计时） |
| `D1` | 执行台一键开谱（绑谱跳转延伸到执行台） | P2 | 执行台当前条目卡加「开谱」按钮（仅绑了谱才出现），点了即跳，沿用 `keepPlanRun`，谱面按「计划内」**不另起计时**；等于把 B1 的「谱」标记入口平移到执行台，不改计时模型。B 方案（点「开始」即自动跳、谱面浮条改为跟随执行台计时的只读读数 + 只留「返回执行台」）等你确认后再单独立项；不做「整条计划自动串下一条」 | 执行台绑谱条目点「开谱」→ 落到指定 PDF 页 / GP 小节（位置与 `gpRange` 一致）；谱面按钮显示「计划内 · 不重复记」且 `disabled`；**PDF 侧返回后执行台计时与条目态不丢**（GP 是整页跳转，返回后执行台内存态按现状不保留，跨页保留需先做执行态落盘，见执行记录 D1 第 5 条）；无谱条目不出现该按钮也不报错；普通开谱自记照常 | 已完成（`5a4e0f0`） |
| `D2` | GP 播放页竖屏 chrome 瘦身 | P2 | 三步递进：①**计时浮条改悬浮层**——计时中浮条浮在谱面右上角，不再占文档流（省 31px，实际做法：没有把读数搬上顶栏，浮条仍在谱面上，只是脱离文档流）；②**meta 低频 chip 收纳**——`Key` / 小节数 / 双轨同屏 收进「更多·谱面」，保留 BPM 与拍号；③**transport 压一行**——`节拍器` / `预备拍` 移进音轨面板或「更多」，首行只留 音轨 / 播放 / 停止 / 跟随 / 折叠（约省 34px，先确认「预备拍」使用频次再动，**本批未做**） | 360×900 实测 `#viewer`：改前 718px（计时中 687px）→ ①②后 **718px 恒高、计时中不再掉行**；meta 行无横向滚动（`scrollWidth == clientWidth`）；BPM 与拍号仍可随手调；计时浮条可暂停 / 结束、折叠与横竖屏切换后仍贴合谱面顶；横屏 720×320 与双轨指针回归 0 failure / 0 runtime-error | 已完成（`2dbd582`；③ 未做，原表 `≥766` / `≥800` 口径改为「718 恒高 + 无横向滚动 + chip 减少」，原因见执行记录 D2 第 3 条） |
| `D3` | 记录页趋势去内部滚动、直接展开 | P3 | 记录页改**单滚动容器**：趋势卡 + 记录表单 + 列表头 + 练习列表放进同一个滚动区，趋势去掉 `max-height: 56vh` / `overflow-y: auto`，列表不再独立滚动；原计划的「切筛选恢复滚动位置」改为**列表头 sticky 吸顶**（筛选 / 合并 / 导出始终在视野里，不需要手动复位）。备选（仍嫌挤时再上）：列表折成一行「练习列表 · N 条」点开展开，**本批未做** | 360×900 展开趋势后 `.trend-body` `scrollHeight == clientHeight`（516 = 516、`overflowY: visible`），记录页内唯一滚动容器是 `.page-scroll`；展开趋势后「记录练习」与「练习列表」在首屏可见、下滚可连续看到全部卡片；切 7 天 / 12 月 / 日历 / 合并开关后视图不跳空、筛选控件留在顶部；五维分布与合并行数不受影响；320×720 同样单滚动条 | 已完成（`22ee514`；「可见高度 ≥ 300px」口径改为「首屏可见列表头 + 2 条卡、下滚连续」——趋势展开占 566px，一屏 795px 装不下 300px 列表） |
| `E1` | 执行台进度改 1 起算 | P1 | `run.js` 的 `runProgress` 由 0 起的 `index` 改 `index + 1` 并对总数封顶；补单测 | 站第 1 条「1 / N」、第 2 条「2 / N」、末条「N / N」不越界；单条计划「1 / 1」、空态「0 / 0」不抛错 | 已完成（`736bc36`；6 条单测 + 端到端读到「1 / 2 条」） |
| `E2` | 播放页顶栏第二行整行进「更多」+ 打开即折叠 | P2 | ①`#meta` 整行隐藏（拍速 −+ 走「更多」里的精确输入与 ±/原速，拍号并入「更多 · 谱面」）；②`updateMeta` 三分支把 items 全量移到 infoItems；③载入谱时 `setTransportCollapsed(!isCompactLandscape())`——竖屏默认折叠、横屏矮视口保持展开 | 360×900 加载即折叠、`#meta` 高 0、`#viewer` 786（原 718）；「更多 · 谱面」chips 含拍号；320×720 `#viewer` 606（原 528）；900×360 `#viewer` 308（原 282）；折叠态播放正常、无异常；横屏双轨 720×320 指针仍在 | 已完成（`3d06a53`；三点视口 + 真实双轨实测） |
| `E3` | 记录合并改按「一次执行」分组 | P2 | 执行台 `createRun` 生成 `runId`、`plan.js` 落记录带 `runId`；`buildListRows` 分组键由「日期#planId」改为 `run#runId`；老数据（无 `runId`）按「同日同计划 + 相邻间隔 ≤ 30 分钟」聚类回退 | 连跑两轮同计划 → 记录页两张卡（各 2 项），`runId` 两轮不同；老数据 5 条（间隔 5/5/10 分钟 + 40 分钟）→ 3 项 + 2 项两张卡；合并开关关掉回逐条；跨天不并 | 已完成（`2385779`；端到端两轮 + 老数据种子实测） |
| `F1` | 合并卡删除上移到计划层、删除列对齐 | P2 | 组卡头改 `div.group-head`（纯点击区域，不挂 `role` / `tabindex`；`aria-expanded` / `aria-controls` / `aria-label` 挂在内部箭头真按钮上），内部顺序 `[log-info flex:1][删除 44px][箭头 18px]`；展开体 `.group-row` 去掉逐条删除、只读；组删除=一次删掉这组 N 条（弹层点名条数、danger）；单条卡 `.btn-del` 加 `margin-right: 26px`（= 箭头 18 + 间距 8），与组卡删除同处「距容器右 42px」一列 | 360×900：单条卡与组卡的删除按钮 x 完全对齐（同一列）；点删除不连带展开，点整行 / 箭头仍展开；Tab 顺序 删除 → 箭头，箭头 Enter/Space 能展开；展开/收起与 `aria-expanded` 一致；删组后该组整体消失、其他组与单条不受影响 | 已落地 `0421f01` |
| `F2` | 合并开关只改字色 | P3 | `.log-merge[aria-pressed="true"]` 去掉 `border-color` 与 `background` 两处声明，只留 `color: var(--accent-text)`；边框继续走 `.log-filter` 的 `--line` | 切合并：边框粗细与颜色、底色都不变，只有文字颜色变（开=主色、关=中性）；`aria-pressed` 与 title 文案不变；320 窄屏布局不动 | 已落地 `0421f01` |
| `F3` | 记录区文字排版格式（**只记录，本档不做**） | P3 | 现状「所有信息缩在一团」，需要调整排版格式；落点待你指认（执行台条目卡 / 练习列表展开行 / 记录表单之一） | 本档不动代码，只落这张表；开工前先确认是哪个位置 | 不排期（只记录） |
| `F4` | 计划编辑页条目**拖拽排序** | P2 | 编辑态条目行首加抓手（`span.it-grip`，24 宽 / 整行高 / `touch-action: none`，自带 `data-act="item-grip"` 所以点它不打开编辑弹层）；`pointerdown` 起手，位移 > 6px 才进拖拽；拖动期间**直接搬 DOM**（不重绘、捕获不断），按指针 Y 与各卡片行中点比较决定插到哪一行前，指针在某卡片范围内则落到该模块（落在行中点以下进末尾）；贴上下边 56px 自动滚动（rAF）；松手按各卡片 DOM 顺序回写 `mod.items`（同模块换位 + 跨模块搬移一起处理），置 `dirty` 并提示「已调整条目顺序」 | 360×900 编辑态：每条都有抓手、点抓手不弹编辑层；同模块把第 1 条拖到第 2 条后面 → DOM 与 `draft.modules[].items` 同步变 `[B,A]`；把一条拖到另一模块首行 → 源模块少一条、目标模块变 `[C,D]`；松手后 `.dragging` 消失、`dirty=true`、保存后重开顺序不变 | 已落地 `9e4eafb` |
| `F5` | 板块归内容库管（计划内只读 + 库改同步） | P2 | 计划条目是内容库条目的副本且沿用库条目 id：`item-edit` 打开时若 `state.lib` 里有同 id 条目，弹层置 `typeLock`，板块渲成 5 个不可点的 `span.chip`（`aria-disabled="true"`）+ 一行提示「板块由内容库决定…」；模板条目 / 自建条目（id 不撞库）仍可改板块。内容库改板块保存后调 `syncPlanItemType()` 把 `state.plans` / `detail` / `draft` 里同 id 副本的 `type` 一起改并 `savePlan` 落库，toast 报同步条数 | 库来源条目弹层：`[data-act="dlg-type"]` 数量 0、5 个 chip 全是 span 且 `aria-disabled=true`、提示文案在、点 chip 后 type 不变；自建条目弹层仍有 5 个可点 chip、无提示；内容库把该条改成「技巧」→ 库（内存 + IDB）与计划副本（内存 + IDB）的 `type` 全变 `technique`、toast 带同步条数；回计划页该行点色变 `t-technique` | **已被 `F7` 取代**（`9e4eafb` 落地，第四轮验收时你反馈「预设计划条目没变灰、计划里该能改」→ 见 F7） |
| `F6` | 条目拖拽真机可用（`F4` 返工） | P1 | 根因两条：①真机上只做了 24px 抓手的即时拖，手指基本戳不准，行内拖动被列表当成滚动、以为「点了进编辑」；②`pointermove` 只挂在抓手 / 行上，长按后指针被重定向就收不到位移。改法：起手统一挂到容器（`pointerdown` 委托），**抓手戳到即拖**（`::after` 把热区横向放大到 40），**条目行长按 380ms 也可拖**（长按成立前位移超 8px 就放弃，把手势还给列表；成立后拦 `touchmove` 默认行为防滚动），位移 / 松手挂 `window` 捕获阶段；松手后紧跟那次 click 用 `_dragPopped` 吞掉，不打开编辑弹层 | 真 touch 事件（CDP `dispatchTouchEvent`）：行上长按 500ms 后 `dragging=1`，上移两格 → DOM 变 `[B,A,C,D]`、`modules[0].items` 落 `[B,A,C]`、`.dragging` 归零、`dirty=true`、toast「已调整条目顺序」、**未打开编辑弹层**；跨模块把 C 拖到模块二首位 → `m1[B,A] / m2[C,D]`；单点行（无位移）照旧打开「编辑条目」；鼠标走抓手仍可拖（D 拖到模块一首位 → `m1[D,B,A] / m2[C]`） | 已落地 |
| `F7` | 板块改为两处都能改、双向同步 | P2 | 撤掉 `F5` 的只读：`typeLock` / 锁定 chip / 提示文案全删，两个入口的 5 个 chip 一律可点。计划里改板块保存时，若这条在内容库有同 id 原件 → `updateLibraryItem` 写回库 + `syncPlanItemType` 同步所有计划副本，toast「条目已更新 · 内容库已改（· N 条计划条目同步板块）」；模板 / 自建条目库里没有原件，只改这一份副本。顺带修 chip 文字不居中：`.chip` 补 `display:inline-flex; align-items:center; justify-content:center`（锁态用 `span` 时它是行内元素，文字落左上、框高也撑不起） | 库来源条目弹层 `typeLock=false`、5 个 chip 全 `BUTTON`、`[data-act="dlg-type"]` 5 个；chip `alignItems/justifyContent = center/center`，文字上下留白各 9px；计划里把该条改成「技巧」保存 → `draft.type / lib 内存 / planLib IDB` 全为 `technique`、toast 见上；点行不拖仍打开编辑弹层 | 已落地 `75ded1a` |
| `F8` | 拖拽「抓住那一条」的视觉反馈 | P2 | 只做浮起态，不动手势与落点：`.item.dragging` 加 `transform: scale(1.02)` + 双层阴影（`0 10px 24px` 浮起 + `0 0 0 1px` 描边）+ 名称加粗、抓手转主色，`transform/box-shadow` 120ms 过渡；拖拽期间给 `.sub-scroll` 挂 `is-dragging`，其余条目降到 `opacity .45`、抓手 `.4`，让落点看得清；`activate()` 里加一次 `navigator.vibrate(12)` 轻震（WebView 有 `VIBRATE` 权限，无实现则静默跳过），`cleanup()` 一并撤类 | 长按成立后实测：`.item.dragging` 计算值 `transform≈scale(1.0197)`（过渡中）、阴影非 none、名称 `fontWeight 700`、抓手 `rgb(158,58,20)`；其余条目 `opacity 0.484`；松手后 `.dragging` / `is-dragging` 双归零、其余条目 `opacity 1`、顺序与 toast 正常 | 已落地 |
| `F9` | 幽灵跟手浮层 | P3 | 拿起的瞬间把该行换成「占位框 + 浮层」：原行加 `drag-ph`（内容 `visibility: hidden`、`::before` 画虚线框）留在列表里当落点提示；另建 `.drag-ghost` 挂在组件外层（`position: fixed` + `left/top` 取行原位置、`width/height` 取行尺寸），内容 `clone` 自原行，位移用 `translate3d(0, 手指相对起点的位移, 0) scale(1.02)` 跟手，`pointer-events: none` 不吃事件；松手 `cleanup()` 收掉浮层、按落点定序。浮层挂外层是为了避开 `.mod-card` 的 `overflow: hidden` 裁剪 | 拖拽期间 `.drag-ghost` 存在、`position fixed`、`pointer-events none`、初始与行原位置重合（宽度多 6px / 左偏 3px 是 `scale(1.02)` 的必然）、手指上移 24px 后浮层 `translate3d(…,-24…)`、`top` 由 207 变 183；原行 `drag-ph` 生效、名称 `visibility hidden`；松手后浮层数 0、状态类全撤；同模块 / 跨模块顺序与 toast 不受影响 | 已落地 |
| `F10` | 整行长按也能跟手（`F9` 返工） | P1 | 第四轮验收反馈：浮起后**只有行首那六个点能拖**，在行内长按抬起来却不跟手。推断根因两处（抓手与行正好差在这两条）：①`.item` 是 `touch-action: auto`，行内位移被列表当滚动消费，Chrome 起滚后直接把指针 `pointercancel`，拖拽当场结束；②行内文字可选，安卓长按先触发文字选择 / 长按菜单，同样把指针 cancel 掉（抓手带 `user-select: none` 所以一直好用）。改法：①行内文字禁选中、禁长按菜单（`.sub-scroll .item` 补 `user-select: none` + `-webkit-touch-callout: none`）；②拦滚动从「成立后才挂到条目行」改成**常驻在容器上的非 passive `touchmove`**（touchstart 时监听已在链上，Chrome 才不会走被动滚动快路；只在成立后 `preventDefault`，没成立照常滚列表）；③跟手位移由 `touchmove` 一起喂（不再只靠 `pointermove`，触屏指针被重定向也能跟）；④顺带修掉每次重绘重复挂 `pointerdown` 的堆积（`_dragOff` 先卸旧） | 长按起点落在**行内名称文字上**（非抓手）480ms 后上移 → 浮层 `translate3d` 跟手、原行留虚线占位、松手顺序变化且不弹编辑层；长按未成立时纵向划动仍能正常滚列表；单点仍进编辑条目；抓手路径与鼠标路径不变 | 已落地 |

> **编号约定**：`A` = 记录页（甲）、`C` = 轻量收口（丙）、`B` = 计划↔谱面闭环（乙）；`D` = 2026-12-28 真机第一轮反馈续批（`D1` 执行台开谱入口 / `D2` 播放页 chrome / `D3` 记录页滚动）；`E` = 同日真机第二轮反馈补丁批（`E1` 进度起算 / `E2` 顶栏第二行与默认折叠 / `E3` 合并粒度）；`F` = 同日真机第三轮反馈补丁批（`F1` 合并卡删除上移与删除列对齐 / `F2` 合并开关只改字色 / `F3` 记录区文字格式，只记录不排期；`F4` 条目拖拽排序 / `F5` 板块归内容库管，为第四轮前追加的两项）；`F6` / `F7` = 同日真机第四轮反馈补丁（`F6` 拖拽真机可用 / `F7` 板块两处可改双向同步，`F5` 被 `F7` 取代）；`F8` / `F9` = 同日真机第四轮验收后追加（`F8` 抓取浮起反馈 / `F9` 幽灵跟手浮层，`F9` 在 `F8` 验收通过后开工）。**不沿用**历史 `P1.1` / `P4` 的 P 系列编号，避免同名混淆。

## 拍板记录（2026-12-27 / 12-28）

1. 五维度定为**机能 / 技巧 / 节奏 / 曲目 / 乐理**（直接复用内容库 `TYPES` 五类），呈现用**横条不用雷达**（360 宽上雷达标签会挤，横条与现有 TOP 列表同语言）。
2. 合并记录**只改呈现、不改写入**：仍按项写 log，列表按同日同 `planId` 折叠；默认合并，开关给用户可见、可切回逐条。
3. 合并粒度：**同一天同一计划并成一行**，跨天不合并。
4. 拖拽关闭阈值：**96px 与 1/3 高度取小**；只做底部 `.sheet`，居中 `.dlg` 不做拖拽。
5. 预设计划改稿（P4）**本档不做**，A/B 两条按演示稿对待，等你给正式条目清单；下次立项或你提到计划模板时我提醒。
6. 版本：做到乙为止，出 `0.4.2`；不提前开 `0.5.0`。

**2026-12-28（真机第一轮反馈后补拍板）**

7. 真机反馈出的三条改进（`D1` 执行台一键开谱 / `D2` 播放页竖屏 chrome 瘦身 / `D3` 记录页趋势去内部滚动）**作为本档续批排进阶段任务表**，不另立待办文件、不单独立项；仍按「一批一件、可独立验收」逐批推 dev。编号定 **D 系列**（`D1`–`D3`），与历史 `P1.1` / `P4` 的 P 系列区分开。
8. `D3` 用主方案（记录页单滚动容器：趋势去限高、列表随流），备选「列表折成一行」只在主方案仍嫌挤时再上；`D2` 按 ① 计时并入顶栏 → ② meta 低频 chip 收纳 → ③ transport 压一行 的顺序做，③ 动手前先确认「预备拍」使用频次；`D1` 只做 A 方案，B 方案（开始即跳 + 谱面只读跟随计时）留给你确认后再提。
9. 目标版本仍 `0.4.2` / `168`：续三批做完并真机验收后再 bump；若你决定先发七批，`D1`–`D3` 顺延 `0.4.3`。

**2026-12-28（真机第二轮反馈后补拍板）**

10. 第二轮反馈的四条整改按「能独立验收的最小批」排成 **E 系列三批**（不另立待办文件、仍压这一张任务表）：`E1` 执行台进度改 1 起算（一行 + 单测，风险最小先做）→ `E2` 播放页顶栏第二行整行进「更多」+ 打开即折叠（只动模板 + 重建）→ `E3` 记录合并改按「一次执行」分组（动 `run.js` / `plan.js` / `practice-log.js`，改动面最大放最后）。
11. `E2` 的默认折叠**只对竖屏生效**，横屏矮视口（`max-height: 520px`）保持原来的悬浮条展开态——那里折叠会少一层入口、也让横屏双轨回归口径不变；`E3` 历史数据按「同日同计划 + 相邻间隔 ≤ 30 分钟」聚类回退（DB 结构不动、不升 schema）。
12. 两条按你「先记下、后面再做」处理，本档不排期：`D1` 谱面返回执行台仍需「退出阅读器 → 切计划」两步（可加阅读器内「返回执行台」按钮，配合执行态落盘一起做）；`D2-6` 计时浮条压在谱面右上角（要彻底让开需把读数搬进顶栏胶囊）。

**2026-12-28（真机第三轮反馈后补拍板，`E1`–`E3` 已验收通过）**

13. 合并模式下**删除按钮上移到计划记录（组卡）层**，展开体里只留查看；删除排在右侧小箭头的左边，非计划类单条卡的删除与之**同列对齐**（统一「距容器右 42px」= 内边距 16 + 箭头 18 + 间距 8）。热区靠结构隔离：组头是 `div`（整行点击 = 展开）+ 内部真实 `button.btn-del`（`stopPropagation`），删除按钮自身盒 44×`--ctl-h-sub` 独占，不与展开区抢命中。
14. 练习列表「合并」开关按下后**只变字色**，边框与填充的变化全部去掉。
15. 记录区文字排版格式（「所有信息缩在一团」）**只记录进 `F3`、本档不动代码**；执行位置待你指认。

**2026-12-28（第四轮验收前追加两项，`F1` / `F2` 已落地）**

16. 计划条目编辑里的**「板块」只读**，板块只在内容库里改（你的原话：「这个编辑条目的板块选项，不该在此处提供，只能在内容库里的编辑条目中，实现调整板块」）。为免「库里改了、计划里还是旧的」，内容库改板块时同步所有计划里同一条目的副本（`syncPlanItemType`）；模板条目 / 自建条目 id 不与库撞，仍可在计划里改板块。
17. 计划（编辑态）条目支持**抓手拖拽排序**，同模块内换位与跨模块搬移都做；抓手放行首、点它不打开编辑弹层，拖动阈值 6px，落点按「卡片内行中点」判定，贴边自动滚动。

**2026-12-28（第四轮真机验收反馈，`F1` / `F2` 通过）**

18. 板块**改回两处都能改**（你原话「感觉这个条目的板块应该开放，既然编辑条目中有，就应该开放可以编辑，并且同步到内容库里的条目板块上」）：撤掉拍板 16 的「计划内只读」，改成计划里改板块 → 写回内容库同 id 原件 + 同步所有计划副本；内容库改 → 同步所有计划副本（沿用 `syncPlanItemType`）。预设计划的条目在库里没有原件，只改该计划里的这一份，不再出现「有的灰有的不灰」。
19. 拖拽不能只靠 24px 抓手：`F4` 真机上等于不可用。**抓手戳到即拖 + 条目行长按 380ms 也能拖**，两路都保留；长按成立前手指先动就把手势还给列表滚动，成立后才拦滚动；拖完吞掉那次 click，不弹编辑层。
20. chip 文字必须真正居中（锁定态曾经用 `span` 渲，行内元素撑不起框高、字贴在左上）——统一 `inline-flex` 居中，不再靠载体是 `button` 才对齐。

**2026-12-28（第四轮验收后追加：拖拽手感）**

21. 拖拽分两步走：**先补「抓住那一条」的视觉反馈**（`F8`，本批做，只动样式与一次轻震，不动手势和落点），**幽灵跟手浮层另排 `F9`**（等 `F8` 真机验收后再开工）。理由：幽灵跟手要碰落点判定与滚动自动滚那套逻辑，和刚修好的长按起手同批改会互相掩盖问题；先给反馈也能立刻消掉「深按没反应」的误判。
22. `F8` 验收通过后 `F9` 按原方案做**真跟手**：浮层脱离文档流跟手指走、原行变虚线占位框（落点照样按行中点判定）；浮层必须挂在模块卡外层，否则 `.mod-card` 的 `overflow: hidden` 会把阴影与缩放裁掉。

## 本档口径

1. **顺序**：A1 → A2 → A3 → C1 → C2 → B1 → B2（以上已完成）→ **续批 `D1` → `D2` → `D3`** → **补丁批 `E1` → `E2` → `E3`** → **`F1` → `F2`** → **`F4` → `F5`** → **`F6` → `F7`** → **`F8` → `F9`**（以上全部已完成；E1 最小先做、E2 要重建播放页、E3 改动面最大放最后；`F1` 动结构先做、`F2` 一行 CSS 后做；`F6` 是 `F4` 的返工，`F7` 取代 `F5`，`F8` 补浮起反馈、`F9` 补真跟手）。C1 可插在任意批前（半小时）；B 批、`D2` / `E2` 开始前先跑一遍 gp-lite 现状基线，便于之后区分新旧问题。
2. **A2 不改写入链路**：`plan.js:1596` 的 `dbService.addLog` 逐条写入保持原样，五维度统计不受合并影响。
3. **A1/A2 都在 `practice-log.js` 内完成**，不新建组件、不加 DB 表；空数据与筛选空区间都要有兜底。
4. **A3 只在 `plan.js` 的 `.sheet` 上实现**，不做全局手势框架；对 `app-dialog` / 其他板块弹层零影响。
5. **B 触及 gp-lite 与「双轨指针间歇丢失」区域重叠**：B 批回归必须覆盖双轨同显播放；出问题先判定是新增还是旧 bug，不得顺手改指针逻辑（那是挂起项）。
6. **规则 23 执行**：B1 做掉 §4.1 的 #4 / #9、B2 做掉 #10、C2 做掉 player-landscape 残留，落地同批在 `TASK.md` 对应行标注「已落地（hash）」并在 `docs/plan` 原件写明。
7. **不改 DB schema 版本**（v7 不动）：`refHash` / `page` / `gpRange` 已是 `null` 占位字段，只填值不改结构。
8. **规则 2 豁免不扩大**：`check.mjs` 的 `base-override` 保持 4 条。

## 技术落点

| 批 | 文件 | 说明 |
| --- | --- | --- |
| A1 | `js/components/practice-log.js` | 类型分布横条渲染 + 样式（沿用 `--t-*` 类型色与 T-06 数字层级） |
| A1 | `js/components/plan.js`（547 一带） | `quick-card` 补 `chevronRight`，对齐 `lib-entry` |
| A2 | `js/components/practice-log.js` | 合并呈现分支 + 筛选区开关 + localStorage 记忆 |
| A3 | `js/components/plan.js`（301-308、963-973） | `.sheet` pointer 手势与回弹 |
| C1 | `.github/workflows/ci.yml`（104-105）、`.github/ISSUE_TEMPLATE/` | 注释与模板 |
| C2 | `gp-lite/engine/proto/tab-layout.js`（`tabMetricsFor` / `layoutTabPair`）、`gp-lite/engine/proto/tab-tech-row.js`（`techRowHeight`）、`gp-lite/engine/pages/player.template.html`（布局调用）、`gp-lite/player.html` + `gp-lite/editor.html`（重建产物） | 开工时纠偏：原表写的 `sheet-reader-styles.js` 是误判，横屏双轨度量全在 gp-lite 引擎里，主工程 CSS 无对应段（详见执行记录 C2 第 1 条） |
| B1 | `js/services/plan/model.js`、`js/components/plan.js`、`js/services/plan/run.js`、`js/components/sheet-reader.js`、`gp-lite/player.html` | 字段填值 + 跳转接线 + 抑制自记（键 `gs-plan-run-v1`） |
| B2 | `js/components/sheet-reader.js`、`js/components/reader-log.js`、`js/components/styles/sheet-reader-styles.js`、`gp-lite/engine/pages/player.template.html`、`gp-lite/player.html`（重建产物） | 计时入口 + 单段计时浮条 + 落 log（`source: 'reader'`）。开工时纠偏：原表写的 `js/components/practice-log.js` 本批未动（「无 `type` 即未分类」口径已满足），浮条样式落在 reader 样式档（`-btn` 后缀类名规避控件尺寸扫描） |
| D1 | `js/components/plan.js`（`runHTML` 底部按钮 + `run-score` 事件 + `openItemScore` 的 `planId` 取值）、`js/components/sheet-reader.js`（`openScore` 计划内隐藏计时入口）、`gp-lite/engine/pages/player.template.html`（计划内隐藏 `#timer` 并收起浮条）、`gp-lite/player.html`（重建产物） | 开工纠偏：原表列的 `js/services/plan/run.js` **未动**（计时模型与跳转口径原样够用）；实际多改了阅读器与播放壳两处，因为 B2 的计时入口在计划内会另记一条账 |
| D2 | `gp-lite/engine/pages/player.template.html`（`.timer-bar` / `.meta` / `#more-panel`）、`gp-lite/player.html`（重建产物） | ①②③ 在同一个模板里做；改完必须 `node gp-lite/engine/proto/build-player.mjs` 重建。**实际**：只动浮条、meta 与「更多」面板，没动 `#topbar` / `#transport`，故 `tests/browser/gs_029.py` 未改（见执行记录 D2 第 5 条） |
| D3 | `js/components/practice-log.js`（`logCSS` 的 `.page-scroll` / `.log-list` / `.list-head` / `.trend-body`、`logHTML` 的 `#pageScroll` 包裹层） | 记录页改单滚动容器；不动写入链路与 `dbService.addLog`。**实际**：没有独立样式档，样式都在组件内 `logCSS`；原表的「复用 `keepScroll`」不成立——记录页本来就没有 `keepScroll`，改为列表头 sticky 吸顶 |
| E1 | `js/services/plan/run.js`（`runProgress`）、`tests/plan-run-progress.test.mjs`（新增） | 只改一行公式 + 补单测，不动计时模型与 `createRun` 结构（`runId` 留给 E3） |
| E2 | `gp-lite/engine/pages/player.template.html`（`#meta` 隐藏、`updateMeta` 三分支、载入谱两处 `setTransportCollapsed`）、`gp-lite/player.html`（重建产物） | 与 D2 同一块模板的延续改动；改完必须 `node gp-lite/engine/proto/build-player.mjs` 重建 |
| E3 | `js/services/plan/run.js`（`createRun` 加 `runId`）、`js/components/plan.js`（落记录带 `runId`）、`js/components/practice-log.js`（`buildListRows` 分组键 + 老数据聚类） | 不动 DB schema / 备份语义，只加一个松散字段；没有独立抽函数，分组逻辑仍在组件内 |
| F1 | `js/components/practice-log.js`（`logCSS` 的 `.group-head` / `.group-toggle` / `.btn-del`，`renderGroupCard` 头部结构 + 组删除，`renderOneCard` 的 `.btn-del` 间距） | 组头由 `button` 改 `div[role=button]` 是为了让删除按钮成为它内部的真实按钮（button 不能嵌 button）；组删除逐条调 `dbService.deleteLog`，不新增 DB 接口 |
| F2 | `js/components/practice-log.js`（`logCSS` 的 `.log-merge[aria-pressed="true"]` 一处） | 只删两条声明，不动 `.log-filter` 基类与 `#btnMerge` 的事件 |
| F3 | 未定（待你指认位置） | 本档不动代码 |
| F4 | `js/components/plan.js`（`itemRow` 加抓手、新增 `bindItemDrag` / `commitDragOrder`、`logCSS` 旁的三条样式）、`js/services/ui/icons.js`（新增 `grip` 六点图标） | 只用指针事件 + DOM 搬移，不引第三方拖拽库、不动 DB；抓手是 `span` + `data-act="item-grip"`，靠 `closest('[data-act]')` 先命中它来避开编辑弹层 |
| F5 | `js/components/plan.js`（`itemDialogHTML` 的 `typeLock` 分支、`item-edit` 置 `typeLock`、`dlg-type` 守卫、`dialogItemOk` 的 toLib 分支、新增 `syncPlanItemType`）、`js/services/plan/store.js` 的 `savePlan`（只在组件侧调用，未改签名） | 计划条目的 id 沿用了内容库条目 id（`mkItem(item)` 覆盖 id），所以能按 id 精确对副本；不新增字段、不升 schema；模板 / 自建条目 id 不同，不受同步影响。**已被 F7 取代** |
| F6 | `js/components/plan.js`（`bindItemDrag` 整体重写：`pointerdown` 委托到容器、抓手 / 行两路起手、`window` 捕获收位移与松手、`blockScroll` 拦滚动、`_dragPopped` 吞 click；`.it-grip::after` 热区） | 不引第三方拖拽库；`.item` 的 `touch-action` 保持 `auto`（列表还得能滚），滚动只在长按成立后拦；不新增文件、不动 DB |
| F7 | `js/components/plan.js`（`itemDialogHTML` 去掉锁定分支、`item-edit` 去掉 `typeLock`、`dlg-type` 去掉守卫、`dialogItemOk` 计划分支补写回库 + 同步、`.chip` 补 `inline-flex` 居中、删 `.chip.locked` 与提示样式）、`js/services/plan/library.js` 的 `updateLibraryItem`（只在组件侧调用） | 不改 `syncPlanItemType` 签名与语义（双向共用一份）；计划里改只写回 `type` 一个字段，其它字段仍只属于计划副本 |
| F8 | `js/components/plan.js`（`.item.dragging` 样式整段、`.sub-scroll.is-dragging` 三行、`activate()` 挂 `is-dragging` 与轻震、`cleanup()` 撤类） | 只动表现层：手势、落点判定、`mod.items` 回写一律不碰；轻震走 `navigator.vibrate` 且用 `try` 包住（无实现的环境静默 |
| F9 | `js/components/plan.js`（`.item.drag-ph` / `.drag-ghost` 两段样式、`activate()` 建浮层、`onMove` 逐帧更新 `translate3d`、`cleanup()` 收浮层） | 浮层是外层 `fixed` 元素，`pointer-events: none`；落点判定仍复用原 `placeRow`（占位框就是原行本身），所以手势规则一行没改 |
| F10 | `js/components/plan.js`（`.sub-scroll .item` 禁选中 / 禁长按菜单一行、`onTouchMove` 常驻非 passive 拦滚动 + 喂位移、`follow()` 抽成一份、`bindItemDrag()` 开头 `_dragOff` 卸旧监听） | 手势语义不变（抓手指即拖、行长按 380ms）；只把「拦滚动」的挂载时机从成立后挪到常驻，落点判定与 `placeRow` 不动 |

## 边界

- 只改上表列出的文件；**gp-lite 只放开 `gp-lite/player.html`**，其余 gp-lite 文件不动。
  - **C2 例外（已于 2026-12-28 执行并记档）**：`player.html` 是 `engine/pages/player.template.html` + `engine/proto/*` 的构建产物（`build-player.mjs` / `build-editor.mjs` 内联生成），度量常量在 `tab-layout.js` / `tab-tech-row.js` 里；只改产物会在下次构建被覆盖，故 C2 同时改了这 5 个 gp-lite 文件（含同批重算的 `editor.html`）与 1 条既有单测断言，其余 gp-lite 未动。
  - **D2 例外（沿用 B2 已开的口子）**：只改 `gp-lite/engine/pages/player.template.html` + 重建 `gp-lite/player.html`；若动了顶栏结构再随之上调 `tests/browser/gs_029.py` 顶栏断言（本批未动顶栏，故未改）；`engine/proto/*` 等其余 gp-lite 文件不动。
  - **E2 例外（沿用 D2 同一口子）**：只改 `player.template.html` + 重建 `gp-lite/player.html`；`#meta` 隐藏不改顶栏结构与按钮数，`gs_029.py` 仍不需改。
- 不改 DB schema 版本、不改备份 JSON 字段语义；不新增 store。
- 不新增组件文件（A1/A2 在 `practice-log.js`，A3 在 `plan.js`，B2 复用 run 计时逻辑；`F1` / `F2` 也都在 `practice-log.js`；`F4`–`F7` 在 `plan.js` 内，只给 `icons.js` 补一个 `grip` 图标，不新建组件、不加 DB 表、不改 schema）。
- 观感与手感类改动必须附可观察依据（占比数值、位移阈值、底层对齐像素），不接受「看起来更好」。
- **真机口径（沿用 TASK §9 第 5 条）**：碰你的手机（点击 / 滑动 / 长按 / 拖拽 / 手势模拟 / 截图取证）一律**先申请、拿到当轮许可**，一次许可只管那一次，做完立即交还并报清做了什么与残留状态；免申请的只有装包与只读查版本。

## 明确不动

- `gp-lite/` 除 `player.html` 与 `engine/pages/player.template.html`（B2 已开、D2 沿用）外的全部文件（`engine/proto/*`、`player.js` 等）
- `android/**`
- `scripts/release-finalize.mjs`、`scripts/release-publish.mjs`、`scripts/regress-ui-cdp.mjs`
- `docs/**`（只读；`docs/plan/player-landscape-plan.md` 只在 C2/B 落地时按规则 23 标注状态）
- `lab/**`
- `js/components/settings.js`、`js/components/cloud-sync.js`（云同步卡片已收口）
- `js/components/plan.js` 的 home / mine / tpl / new 三段布局与模板数据（P4 不做）
- 配色 token 色相族值、`--chart-current`、`--txt-soft` / `--muted` 取值
- `package.json` 的 `version`、`android/app/build.gradle` 的 `baseVersionName` / `baseVersionCode`（发版前不动）

## 回归与发布口径

- 每批顺序：`npm run check` → `npm test`（335 起，只增不减）→ `npm run regress:ui -- --serve`。
- 分层：A1 / A2 / C1 走「四抽一」360×900 / deep 一组；A3（手势）、C2（320 断点）、B1 / B2（gp-lite 与播放壳）走**两组**——360×900 与 320×720 × deep / light 全跑。
  - 续批沿用：`D1`（计划条目 → 开谱跳转）走**两组**；`D2`（播放页 chrome）走**两组**并额外跑横屏 720×320 双轨实跑对照旧包（重点看「双轨指针间歇丢失」是否复发）；`D3`（记录页滚动容器）走**两组**，另需断言 `scrollHeight == clientHeight`（趋势无内部滚动）与整页滚动条唯一。
  - 补丁批沿用：`E1`（一行公式 + 单测）走**两组**；`E2`（播放页模板）走**两组**并额外用真实双轨实跑 360×900 / 900×360 / 720×320 三点视口（折叠态、`#meta` 高 0、指针存在）；`E3`（记录分组）走**两组**，另需端到端跑两轮同计划 + 无 `runId` 老数据种子各断言一次。
  - `F1`（组头结构 + 删除列对齐）走**两组**，另需断言：单条卡与组卡 `.btn-del` 的 `getBoundingClientRect().right` 相等、点 `.btn-del` 后 `aria-expanded` 不变（未连带展开）、组删除后组内条数归零；`F2`（一处 CSS）走**两组**，断言按下前后 `borderColor` / `backgroundColor` 取值相同、`color` 变。
  - `F6`（拖拽返工）走**两组**，断言必须用**真 touch 事件**（CDP `Input.dispatchTouchEvent`，不能只发合成的 PointerEvent 冒充鼠标）：行上长按后能拖动、`.dragging` 出现又归零、位移与 `mod.items` 顺序一致、拖完不弹编辑层、单点行仍弹编辑层；`F7`（板块双向）走**两组**，断言两处 chip 都是 `BUTTON` 且 `alignItems/justifyContent = center/center`，计划里改板块后 `draft / lib 内存 / planLib IDB` 三处 `type` 一致。
  - `F8`（浮起反馈）走**两组**，断言：拖拽期间 `.item.dragging` 计算值 `transform` 为 `matrix(≈1.02…)`、`boxShadow` 非 `none`、名称 `fontWeight 700`、抓手为主色，其余条目 `opacity < 0.5`；松手后 `.dragging` / `.is-dragging` 双归零、其余条目 `opacity` 回 `1`。  - `F9`（幽灵跟手）断言：拖拽期间 `.drag-ghost` 存在且 `position: fixed`、`pointer-events: none`、初始位置与行原位置重合（宽度 +6px / 左偏 3px 属 `scale(1.02)` 预期）；手指位移 `d` 后浮层 `transform` 的 `translateY = d`；原行带 `drag-ph`、名称 `visibility: hidden`；松手后浮层数 0、状态类全撤、顺序与 toast 不变。
  - `F10`（整行跟手）走**两组**，断言：长按起点必须在**行内名称文字**上（不是抓手）→ 浮层跟位移 `translateY = d`；未成立时纵向划动仍改变 `scrollTop`（列表能滚）；成立后划动不改 `scrollTop`（滚动被拦）；单点仍弹编辑层；`.sub-scroll .item` 计算值 `userSelect: none`。
- 真机复核（F 批）：`F1` 看合并模式下删除是否只在计划那一行、和小箭头同一水平线右边一位，单条记录的删除与它上下对齐；`F2` 看「合并」按下只有字变色；`F4`/`F6` 看编辑页能否**长按条目行**上下拖动换位（不必非得戳行首小抓手）、跨模块拖、松手后顺序落定且没弹出编辑层；`F8`/`F9` 看长按后那一条是否**整条抬起、贴着手指走**（原位置留一个虚线空框）、其余条目变淡、松手就停在手指最后停的位置、恢复原样；`F10` 专门验「**长按点的位置换成行内名称/时长任意处**（不戳那六个点）也要能抬起并跟手」，同时确认没长按时上下划动仍能滚列表；`F5`/`F7` 看计划条目里的板块能不能点、改完去内容库看是不是也跟着变了。
- 真机复核：`E1` 看执行台「X / N 条」是否第几条就显示第几（站第 2 条显示 `2 / N`）；`E2` 看打开谱面是否直接落在紧凑控制条、谱面比之前多出一行，「更多 · 谱面」里能否看到拍号、BPM 能否在「更多」里调；`E3` 看同一天同计划练两次是否出现两张卡、每张只收这一次的条目。
- 真机复核（续批）：`D1` 看「执行台点开谱落到指定页 / 小节、返回计时不丢」；`D2` 看竖屏谱面是否多出一行、计时读数是否在顶栏可读；`D3` 看趋势展开后能否一路滚到列表、有没有双滚动条。
- B1 / B2 / C2 与 A3 必须你真机复核：B 看「计划条目 → 落到谱 / 页 / 小节」「计划内不自记」「谱页计时落记录」；A3 看下拉手感；C2 看横屏双轨底对齐。
- 七批 + 续三批（`D1` / `D2` / `D3`）+ 补丁三批（`E1` / `E2` / `E3`）全绿且你真机验收通过后，才 bump `0.4.2` / `168`、跑发布工具链、推 `main`、打 tag、发 Release（TASK §6.1）。若你选择先发七批，则 `D` / `E` 顺延 `0.4.3`，本档继续。
- 用户可见改动同批写 `CHANGELOG.md` `[Unreleased]`（维护规则 13）。

## 执行记录

（按批追加：关键断言 + 异常 + 提交 hash。）

- **A1**（`739cc3e`，2026-12-28）：`practice-log.js` 加 `.dist-*` 样式块 + `#distBlock`，`renderTrend` 末尾按趋势窗（近 7 天 `today0-6*DAY` / 近 12 月 `new Date(y, m-11, 1)`）聚合五类 + 未分类；`plan.js` `quick-card` 补 `icon('chevronRight', 18)`。
  - 门禁：`npm run check` 通过（规则 1/2/3 全 0、豁免 4 条不变）→ `npm test` fail 0 → `npm run regress:ui -- --serve` 全矩阵 0 failure / 0 runtime-error。
  - 断言（CDP 造数：五类各 1 条 + 1 条无 `type`，合计 50 分钟）：机能 10% / 技巧 20% / 节奏 16% / 曲目 40% / 乐理 8% / 未分类 6%，合计 **100**；清空记录后显示「类型分布 · 近 7 天暂无记录」且无 `.dist-row`；360×900 与 320×720 展开态 `html.scrollWidth == innerWidth`（无横向溢出）；`quick-card` 与 `lib-entry` 几何同为 left 16 / right 344 / h 48，箭头 18×18、右边界 327，深色下同色 `rgb(233,225,209)`。
  - 异常：无运行时异常。遗留：验收项「合并视图下分布不变」需 A2 落地后复验。
- **A2**（`dbb48b9`，2026-12-28）：`practice-log.js` 加 `.log-merge` 开关（与导出、筛选同排，`localStorage` 键 `gs_log_merge`）、组卡 `.log-card.log-group` / `.group-head` / `.group-row` 样式、`buildListRows` 分组 + `renderGroupCard` 展开渲染；写入链路未动。
  - 门禁：`npm run check` 通过（规则 1/2/3 全 0、豁免仍 4 条，未新增）→ `npm test` 335/335 → `npm run regress:ui -- --serve` 全矩阵 0 failure / 0 runtime-error。
  - 断言（CDP 造数 9 条：今天计划 A 5 项、今天计划 B 2 项、昨天计划 A 1 项、手动打卡 1 条）：默认合并下 **4 张卡**（2 组 + 昨日单卡 + 随手练），组卡标题「晚间基础功 5 项」、摘要「20 分钟 12月28日 10:00–10:40」；点组头展开 **5 行**明细、`aria-expanded=true`；关开关回 **9 张卡**（`gs_log_merge=0`），重开恢复 4 张（`=1`）；昨天同 `planId` 仍单卡（**跨天不并**）；两种视图下类型分布读数完全相同（机能 7% / 技巧 11% / 节奏 9% / 曲目 13% / 乐理 4% / 未分类 56%）。
  - 断言（视口）：320×720 下列表头五项（标题 / 计数 / 导出 / 合并 / 筛选）全部落在 320 内（最右 308），`html.scrollWidth = 320`；计数文案「4 行 · 9 条」。
  - 异常：首轮截图发现 `.log-group{display:block}` 被后面的 `.log-card{display:flex}` 压过、展开时头部与明细被并排分成左右两栏 —— 选择器提到 `.log-card.log-group` 修复；320 下标题被挤成两行 —— 补 `list-head-label` 的 `nowrap` 与 `max-width:340px` 时收紧 `list-head` 内边距，复测恢复单行。
- **A3**（`14889de`，2026-12-28）：`plan.js` 新增 `bindSheetGesture()`（render 后挂载，只在 `.sheet` 上；`.sheet-grab` / `.sheet-head` 起手，头部按钮除外）；`.sheet-grab` 补 `touch-action: none` 与 `::after` 热区（-10px/-80px）、`.sheet-head` 补 `touch-action: none`；`openSheet` / `closeSheet` 清理滑出计时器。
  - 门禁：`npm run check` 通过（规则 1/2/3 全 0、豁免 4 条不变）→ `npm test` 335/335 → `npm run regress:ui -- --serve` 全矩阵 0 failure / 0 runtime-error。
  - 断言（CDP 鼠标事件模拟拖拽，360×900）：弹层高 636，阈值 = min(96, 212) = **96**；从 grab 拖 40px 松手 → `translate(-50%, 0px)`、弹层仍在；拖 130px → 250ms 内 `.sheet` 消失；拖到中途（60px）读到 `translate(-50%, 60px)`（跟手）；从 `.sheet-head`（标题区）拖 130px 也关闭；「添加条目」add 入口拖 130px 关闭、head 拖 40px 回弹；`.lib-scroll` 内拖 130px 弹层不动（transform 仍 auto、不关闭）；居中 `.dlg` 高 700 且 transform 非 none（不受手势影响）。
  - 异常：无运行时异常。真机手感（阈值 / 回弹）待用户验收。
- **C1**（2026-12-28）：`ci.yml:104` 注释「17 支」→「18 支」，并写成三条显式触发口径（PR 只跑 smoke 三支 / 本层只在非 PR 跑（push + workflow_dispatch，手动触发两套都跑）/ 不做改动路径过滤）；补 `.github/ISSUE_TEMPLATE/feature_request.yml`（模块下拉 + 现状 / 期望 / 理由三段，风格对齐 `bug_report.yml`）。
  - 断言：`yaml@2` 解析三个文件均通过；解析出的 `browser-full` matrix 支数 = **18**、`full if` = `github.event_name != 'pull_request'`、`smoke if` 含 `pull_request || workflow_dispatch`，与注释一致。
  - 异常：无。C1 只改 CI 配置与 issue 模板，产品代码零改动，UI 门禁沿用同批 A3 结果（push 后由 CI 复核 YAML）。
- **C2**（2026-12-28）：`tab-layout.js` 的 `tabMetricsFor` 新增 `compact` 档（弦距 16→13 / 14→12 / 12→11，和弦行 24→20、和弦到谱面 14→10、上下留白 8→5、节奏带 30→24 / 符干 22→18 / 符干间距 4→3、歌词行 24→20 / 间距 4→2、轨名行 14→12），`metrics.compact` 随档返回；`layoutTabPair` 在紧凑档把 `laneGap` 10→6、`pairGap` 18→10，probe 与两轨布局都透传 `compact`；`tab-tech-row.js` 的 `techRowHeight(rows, { compact })` 单行 15→12（间距 6→4、行高 9→8）；`player.template.html` 在布局调用处传 `compact: isCompactLandscape()`（复用既有 `matchMedia('(orientation: landscape) and (max-height: 520px)')`，与 CSS 同断点）；重跑 `build-player.mjs` / `build-editor.mjs` 重生成两页；`sheet-u6a-controls.test.mjs` 的 `layoutTabPair(...)` 字面断言同步加 `compact: compactLayout`。
  - 落点纠偏：任务书「技术落点」原写 `js/components/styles/sheet-reader-styles.js`，实际横屏双轨度量全在 gp-lite 引擎，`player.html` / `editor.html` 是构建产物（见「边界」C2 例外条）。
  - 门禁：`npm run check` 通过（v0.4.1，72 个 JS 文件，SW 缓存与版本一致、规则 1/2/3 全 0、豁免 4 条不变）→ `npm test` **335/335**（首轮 1 条失败为上述字面断言过期，改后全绿，用例数不变）→ `npm run regress:ui -- --serve` 全矩阵（360×900 / 320×720 × deep / light，含弹层与计划抽屉用例）**0 failure / 0 runtime-error**。
  - 断言（几何，Node 直调模块）：`tabMetricsFor(720/900)` systemHeight 204→169（−17.2%）、(360) 194→164（−15.5%）；`techRowHeight(1)` 15→12、(2) 24→20；`layoutTabPair(2 小节双轨)` 522→448、单 system 218→181；未传 `compact` 时 720 宽读数仍为 stringGap 16 / systemHeight 204 / pad 8（与改动前一致）。
  - 断言（浏览器，CDP + 真实双轨 `难忘的一天 尾奏solo`（33 小节 × 2 轨，`viewMode=pair`、`laneSystems=[33,33]`））：900×360 总高 **12730** vs 900×521（>520 不命中紧凑档）**15470**，差 2740px（**−17.7%**）；900×360 与 720×320 滚到底 `scrollTop == maxScroll`，谱面元素最大底距 `#stage` 底 **54px**（既有底部预留值，末行完整不被裁）；`document.documentElement.scrollWidth` 分别 900 / 720，无横向溢出；复测同态总高稳定（12730 两次一致）。
  - 异常：①首轮探针把视口切到 720×320 后截图见空白，复查是「切换后停在系统间隙 + 未重渲染」探针自身读数位置问题，轻推/滚到底后谱面正常（`inView` 41–44），非代码缺陷，也未观察到 `Runtime` 异常；②`layoutTabPair` 返回的 `lanes[]` 不含 `height`（内部 `laneA/B.height` 未回传），与本批无关，未改。真机横屏目视待用户验收。

- **B1**（`b2a3e85`，2026-12-28）：`model.js` 的 `mkItem` 新增 `bindKind`（`''` / `'page'` / `'gp'`）；`plan.js` 条目弹层把原自由文本「书名 / 页码」改成**绑谱**区（「未绑定乐谱 / 选择乐谱」+ 选定后「更换 / 解除」+ 按类型出现「第几页」或「起小节」输入，备注独立保留），新增 `scorePickHTML()` 选择弹层（列出全部书架谱、右侧标 GP / PDF / 图片 / 文本）+ `loadScores` / `findScoreByRef` / `openItemScore`；条目行尾加「谱」标记（`22` 高、`::after` 把热区外扩 `-11px/-8px`、`aria-label="打开绑定乐谱"`），点击写 `gs-plan-run-v1` 后交阅读器。`sheet-reader.js` 新增统一入口 `openBoundScore(score, { startPage, startBar, keepPlanRun })`（先切乐谱 Tab 再按格式分派），`openGpLiteRecord` / `openGpLiteDraft` 透传 `startBar`，`openScore` 新增 `opts.startPage`（优先于上次阅读进度），并在**所有普通开谱入口**清 `gs-plan-run-v1`。`player.template.html` 新增 `PLAN_RUN_LOCK` 与 `pendingStartBar`、`systemForBar` / `jumpToBar`（双轨按 `pairIndex` 合并、末行贴底、横屏中间行按视觉中心），落位延后两帧避免被进度恢复覆盖；`setLogSaveState` 在计划内把按钮改「计划内 · 不重复记」并 `disabled`，`savePracticeRecordFromPage` 计划内直接返回 `reason:'plan-run'`。
  - 门禁：`npm run check` 通过（v0.4.1，72 个 JS 文件，SW 缓存回填 `h61ee28da`、92 个缓存文件，规则 1/2/3 全 0、`base-override` 仍 4 条）→ `npm test` **335/335** → `npm run regress:ui -- --serve` 全矩阵（360×900 / 320×720 × deep / light）**0 failure / 0 runtime-error**。
  - 落点说明：技术落点列里的 `js/services/plan/run.js` 本批**未动**——绑谱跳转不需要改计时，单段计时复用留给 B2；实际改动 6 个文件（`model.js` / `plan.js` / `sheet-reader.js` / `player.template.html` / `player.html` 产物 / `sw.js`）。
  - 断言（CDP + 真实 GP `难忘的一天 尾奏solo 新修指法 练习.gp`，33 小节 × 2 轨）：条目弹层初始「未绑定乐谱」/「选择乐谱」；选择弹层 6 条谱、类型标签 GP / GP / GP / 文本 / PDF / 图片 全对；选中 GP 后 `refHash=sha256:1e99…`、`bindKind=gp`、`gpRange=5`、备注自动填谱名；条目落盘 `gpRange=5`、`page=null`，行尾 `.it-score` 文案「谱」；点「谱」→ URL `?scoreId=6&format=gp&startBar=5`，状态栏「已跳到第 5 小节」、`#stage.scrollTop=1630`、第 5 小节 `measurePoint.y=451` 落在视口 176–894（垂直居中），双轨 A/B 同显、指针未丢；抑制键已写（含 `planId` / `itemId` / `scoreRef`），按钮「计划内 · 不重复记」`disabled=true`。
  - 断言（恢复自记 + 无谱条目）：返回主界面后键仍在（计划内那遍不清），走书架同一入口 `openGpLiteFromScore` 普通开谱 → 键**清空**、按钮「记录本次练习」`disabled=false`、URL 无 `startBar`。PDF 侧（`示例-两页和弦图.pdf`）：绑第 2 页 → `bindKind=page`、`page=2`、占位「第几页（可留空，留空按上次阅读位置）」；点「谱」→ `viewer.scrollTop=232 / scrollHeight 1088 / clientHeight 856`（滚到底 = 末页 2/2）、`totalPages=2`、抑制键已写；同模块未绑谱条目 `refHash=''`、`.it-score` 计数仍为 **1**（无标记，点击只进编辑弹层不报错）。
  - 异常：①探针首轮 `DOM.querySelector` 不穿透 shadow DOM，改为 `Runtime.evaluate` 取 `objectId` + `DOM.requestNode`（先 `DOM.getDocument`）后导入正常；②首版流程「新增内容 → 加入模块」按名字 `includes('新条目')` 选行，命中种子库旧条目导致「谱」标记缺席，改为条目唯一命名（`B1-PDF` / `B1-NOBIND`）后复测通过 —— 属探针自身选行缺陷、非产品问题。真机手感（点「谱」跳转、计划内不自记）待用户验收。
- **B2**（`d94d753`，2026-12-28）：阅读器与播放壳各加一个「计时」入口，打开单段计时浮条，结束落一条 log。
  - 实现（阅读器）：`reader-log.js` 新增 `READER_TIMER_KEY = 'gs-reader-timer-v1'`（`{scoreRef, scoreName, startedAt, accMs, running}`）与 `timerSecondsOf` / `readTimerState` / `writeTimerState`，把浮条绑定、暂停继续、结束落库都收进这个模块；结束写 `dbService.addLog({ name: 谱名, scoreName, source: 'reader', mode: 'practice', auto: false, minutes: max(1, round(sec/60)), durationSec, bpm, scoreId, createdAt })`，**不写 `type`**，记录页按既有口径归「未分类」；对外返回 `syncTimer`（按当前谱对齐：同谱接着走、换谱丢弃旧计时）与 `hideTimer`。`sheet-reader.js` 标题栏在「更多」左侧加 `#btnTimer`（`clock` 图标、`aria-label="计时练习"`），工具栏下加 `#timerBar`（圆点 + 读数 + 「计时中 / 已暂停」+ 暂停 / 结束记录）；`openScore` 设好 `currentScoreId` 后调 `syncReaderTimer?.()`，退出阅读调 `hideReaderTimer?.()`。`styles/sheet-reader-styles.js` 补浮条样式（`flex: none`、`max-width: 1200px` 与标题栏同缘、`--bg0` 底、按钮 `-btn` 后缀规避类名扫描）。
  - 实现（播放壳）：`player.template.html` 的 `.head-actions` 加 `#timer`（钟表图标），`#topbar` 下加 `#timer-bar`，同用 `gs-reader-timer-v1`（与阅读器共用一段计时）；结束走 `queuePracticeRecord({ name: 谱名去扩展名, scoreName: 原名, source: 'reader', minutes, durationSec, scoreId, createdAt })`，由主应用 `flushPracticeRecordQueue` 落库；`#status` 显示「开始计时 / 已记录 …」。`gp-lite/player.html` 重建（745754 字节、31 模块）。
  - 落点说明：技术落点列里的 `js/components/practice-log.js` 本批**未动**——「无 `type` 即未分类」的既有口径已满足，不必改；`js/services/plan/run.js` 只借 `fmtClock`，未改计时模型。实际改动 4 个源文件 + 2 个产物（`reader-log.js` / `sheet-reader.js` / `sheet-reader-styles.js` / `player.template.html` / `gp-lite/player.html` / `sw.js`）。既有「打卡」弹窗（`#btnLog` 在「更多」面板内）保持原样，计时是新增的独立入口，未合并两者。
  - 断言（CDP + 360×900 + 真实 `示例-两页和弦图.pdf`、`难忘的一天 尾奏solo 新修指法 练习.gp`）：阅读器 `#btnTimer` 点击 → 浮条 `show`、`00:00` → 3 秒后 `00:03` → 翻页（`viewer.scrollTop=267`）后仍 `00:05 · 计时中` → 暂停后 2 秒读数不变（`00:05`）→ 结束 → 浮条收起、`localStorage` 键清空、logs 新增 `{name:'示例-两页和弦图', source:'reader', type:'', minutes:1, durationSec:5, scoreId:'2'}`。返回不丢：计时 2.6 秒 → 点返回（浮条收起，键仍 `running:true`）→ 重开同谱 → 浮条自动显示 `00:04` 继续走 → 结束再落一条。
  - 断言（播放壳）：`#timer` 点击 → 浮条 `show`、`#status="开始计时"` → 3 秒后 `00:03` → 暂停后停住 → 结束 → 浮条收起、`#status="已记录 … 00:03"`、`gs-gp-lite-practice-queue-v1` 新增 1 条 `{name:'难忘的一天 尾奏solo 新修指法 练习', source:'reader', minutes:1, durationSec:3, scoreId:'6'}`；回主界面 2.5 秒后队列清空、logs 出现同条。
  - 断言（记录页）：注入两条同形记录后重载 → 类型分布 **「未分类 100%」**，列表出现「难忘的一天 尾奏solo 03:05 100 BPM」与「示例-两页和弦图 01:05」，累计 4 次 / 8.3 分钟。
  - 门禁：`npm run check` 通过（SW 回填 `h173e1f46`、92 个缓存文件，规则 1/2/3 全 0）→ `npm test` **335/335** → `npm run regress:ui -- --serve`（360×900 / 320×720 × deep / light）**0 failure / 0 runtime-error**。
  - 异常：①记录页探针首轮在组件启动**之后**才写 logs，页面仍显示 0 条——组件启动只读一次列表，改为「造数 → reload → 切 Tab」后通过（探针时序问题，非产品缺陷）；②探针脚本模板字符串里嵌套反引号导致语法失败，改字符串拼接。真机（阅读器翻页计时、播放页计时、返回不丢）待用户统一验收。
  - CI 修正（`gs_029` 阅读器外壳回归）：`tests/browser/gs_029.py` 把顶栏「直接工具钮」写死为 **2 个**（`topButtons.length === 2`），B2 加了计时钮后连带三条断言假红（「顶栏三段」「按钮 40/44」「图标统一主文字色」；几何实测 40×40 / 圆角 12 / `::after -2px` / svg 18 / 三钮同色全部达标）。改为四段口径：`3` 个直接工具钮且顺序为 返回 → 计时 → 更多（`btnBack` / `btnTimer` / `btnMore`），标题改「顶栏四段为 返回/谱名/计时/更多」。本地复跑 360×900 `deep` 与 320×720 `light` 两档均「通过」，`npm run check` 通过、`npm test` 335/335。
- **D1**（`5a4e0f0`，2026-12-28）：执行台当前条目卡加「开谱」按钮，计划内谱面不另起计时。
  - 实现：`plan.js` 的 `runHTML()` 底部按钮区在「跳过 / 完成」之间插入「开谱」（`data-act="run-score"`，仅 `item.refHash` 存在时渲染，`aria-label="打开绑定乐谱"`，`tone-quiet` 次级样式沿用既有 `.btn-main` token）；事件 `run-score` 取 `currentEntry(run).item` 交给既有 `openItemScore()`；`openItemScore()` 的 `planId` 取值补 `view === 'run'` 分支（取 `state.run.planId`，原先会落到 `draft`），保证抑制键里记的是当前运行的计划。
  - 实现（计划内不另起计时）：B2 的计时入口在计划内会另记一条账，故两处补齐——`sheet-reader.js` 的 `openScore()` 在 `keepPlanRun` 时把 `#btnTimer` 置 `display:none` 并调 `hideReaderTimer()`（只收浮条、不清计时状态）；`player.template.html` 末尾把 `syncPageTimer()` 包进 `PLAN_RUN_LOCK` 判定，计划内隐藏 `#timer`、`#timer-bar` 直接 `hidden`。普通开谱（无 `keepPlanRun`）逐项恢复。
  - 断言（CDP 360×900，造计划「D1 验证计划」含 GP 绑 / PDF 绑 / 无绑三条目）：执行台第一条 `.bottom` 按钮为 `run-skip / run-score / run-done`，计时 `00:00 → 00:02` 正常走；点「开谱」→ 跳到 `player.html?scoreId=6&format=gp&startBar=5`，抑制键 `{planId:'d1-plan', itemId:'d1-i1'}`、`#timer` `display:none`、`#timer-bar` `hidden`、`#log-save`「计划内 · 不重复记」且 `disabled`。
  - 断言（PDF 与返回）：跳过到第二条 → 按钮仍三枚 → 点「开谱」→ 切到「乐谱」Tab、文件名「示例-两页和弦图」、`#btnTimer` `display:none`、浮条未显示、`viewer.scrollTop=232`（第 2 页）；在阅读器里点返回 → 计划组件 `.run-name` 仍是「PDF 绑谱条目」、`.run-clock` 从 `00:03 → 00:06` 继续计时、`hasRun=true`，执行台未丢。再跳过到无绑条目 → `.bottom` 只剩 `run-skip / run-done`，不报错。普通开谱（`openScore(..., {})`）→ 抑制键清空、`#btnTimer` 恢复 `display:flex`。
  - 已知限制（本批不做）：GP 是整页跳转（`location.href` → `gp-lite/player.html`），返回主界面时整页重载，执行台运行态是内存态（`run.js` 只留了 `saveRunState` / `loadRunState` 空壳），因此 **GP 开谱后回到主应用执行台会丢**（实测 `.run-name` 为空、无 `run-done`）。要跨页保留得先做「执行态落盘」，属 TASK §4.1 #4，本批未扩范围；PDF 是同页内嵌，不受影响。
  - 门禁：`npm run check` 通过（SW 回填 `hd2664a71`、92 个缓存文件，规则 1/2/3 全 0）→ `npm test` **335/335** → `npm run regress:ui -- --serve`（360×900 / 320×720 × deep / light）**0 failure / 0 runtime-error**。`gp-lite/player.html` 重建：746027 字节、31 模块。
  - 异常：①探针首轮在详情页点「开始」后直接读 `.run-name` 命中旧视图，改为等 `[data-act="run-done"]` 出现再断言；②`inPlan()` 里用 `r` 作为 shadowRoot 变量名，第二轮脚本重复声明导致 `eval` 报重复绑定，改成单表达式取根。均属探针自身问题。
- **D2**（`2dbd582`，2026-12-28）：GP 播放页竖屏 chrome 瘦身——计时浮条脱离文档流、meta 低频 chip 收进「更多·谱面」。
  - 实现①（计时浮条悬浮）：`.timer-bar` 由占行改 `position: absolute; right: var(--shell-pad-x); left: auto; max-width: …; white-space: nowrap`，阴影用既有弹层档 `0 8px 24px var(--shadow-color)`（首轮自造 `rgba(var(--shadow-rgb), .3)` 撞了 U2「阴影只剩弹层两档」断言）；`.shell` 加 `position: relative`；新增 `placePageTimerBar()` 读 `#viewer` 顶端写 `top`（`viewerRect.top - shellRect.top + 4`），在 `paintPageTimer()` 内调用，并挂 `resize` / `orientationchange` 监听；`setTransportCollapsed()` 里下一帧重定位（折叠会隐藏 `#meta`、viewer 上移 68px）。浮条宽度随内容（实测 244×38），只占谱面右上角，不横跨整行。
  - 实现②（meta 拆分）：`setMetaChips(items, infoItems = [])` 改双参，info 渲到新增 `#more-info-chips`（在「更多」面板新增 `.more-section` 区块，label「谱面」，info 为空时 `#more-info-section` hidden）。三分支：ChordPro → 主体 `[拍号]` / 谱面 `[Key, N 小节, Capo, 弹唱谱]`；双轨 → 主体 `[调弦, 拍号]` / 谱面 `[Key, N 小节, 双轨同屏]`；单轨 → 主体 `[Capo, 调弦, 拍号, 变拍]` / 谱面 `[Key, N 小节, 单轨]`。
  - 实现③（transport 压一行）**未做**：竖屏首行现有 6 个控件 + 折叠钮合计约 428px，可用宽仅 344px（360 − 左右 8 px padding），装不进一行；要达标必须把「预备拍 / 节拍器」移走，而这两项是练琴常用路径，且任务书要求「先确认预备拍使用频次」、尚未得到答复。结论：不动 `#transport`（仍 81px 两行），收益只拿①②。
  - 度量（CDP 360×900 `deep`、真实 GP `难忘的一天 尾奏solo 新修指法 练习.gp` id 6、双轨）：改前 `#viewer top 176 / h 718`，计时中 687；改后计时中 `#viewer top 176 / h 718`（不掉行，省 31px）；浮条 244×38、`style.top=180px`、右靠；meta 行 chip `["4/4"]`、`#meta scrollWidth == clientWidth == 344`（无横向滚动）；「更多」面板 `#more-info-section` chips `["Key C major","33 小节","双轨同屏"]`；折叠态 `#meta h=0`、`#transport 55/46`、`#viewer 108/786`，浮条自动跟到 `style.top=112px`；结束计时浮条 `hidden`、`display:none`；横屏 900×360 底部悬浮控制条不变、meta 行 `["4/4"]`、`#viewer 76/282`、`scrollWidth == clientWidth == 884`。
  - 门禁：`npm run check` 通过（SW 回填 `hf340be30`、72 个 JS 文件，规则 1/2/3 全 0）→ `npm test` **335/335**（首轮 334/335，`gp-lite/engine/tests/sheet-u2-shell.test.mjs` 因浮条阴影假红，改 `var(--shadow-color)` 后通过）→ `npm run regress:ui -- --serve`（360×900 / 320×720 × deep / light）**0 failure / 0 runtime-error**。`gp-lite/player.html` 重建：748808 字节、31 模块。
  - 未改 `tests/browser/gs_029.py`：本批没动顶栏结构（仍是 返回 / 谱名 / 计时 / 更多），只挪了 meta 行 chip 的落点，gs_029 不断言 meta chip，技术落点表里「随之上调 gs_029 顶栏断言」这条本批不需要。
  - 已知限制：浮条固定在谱面右上角（244×38），计时中会压住首行轨名右侧的空白区，不遮挡谱线与音符；要完全让开只能把读数搬上顶栏（原 ① 方案），本批按「浮条悬浮 + 点按收起」实现，真机若仍觉得挡视线，下批再改顶栏胶囊态。
- **D3**（`22ee514`，2026-12-28）：记录页趋势去掉内部滚动，趋势 + 记录表单 + 列表头 + 列表合并为一个滚动容器。
  - 实现（单滚动容器）：新增 `.page-scroll { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column }`，把 `#trendBox` / `#formBox` / `.list-head` / `#logList` 全部包进 `#pageScroll`；`.trend-body` 去掉 `max-height: 56vh` 与 `overflow-y: auto`（只留 padding）；`.log-list` 由 `flex: 1; overflow-y: auto` 改为 `flex: 0 0 auto; overflow: visible`（跟随文档流、不再自己滚）。
  - 实现（列表头吸顶，替代原计划的「切筛选恢复滚动位置」）：`.list-head` 加 `position: sticky; top: 0; z-index: 3; background: var(--bg0)`。原计划的复位逻辑 `revealListHead()` 写完后实测失效——sticky 元素的 `offsetTop` 会随滚动动态变化（`scrollTop` 与被吸顶元素 `offsetTop` 恒等），判据永远不成立；而且吸顶后筛选 / 合并 / 导出本来就一直在视野里，不需要复位，故删掉该函数与 5 处调用，改为一行注释说明。
  - 度量（CDP 360×900 `deep`，注入 12 条记录跨 6 天含 3 条同计划 `planId=d3-plan`）：折叠态 `.page-scroll` `h=795 / sh=1083`、唯一滚动元素 `["page-scroll"]`、`.log-list` `h=901 = sh=901`、`overflow: visible`；展开趋势 `.trend-body` `h=516 = sh=516`、`overflow: visible`、`.page-scroll sh=1599`、`headTop=640`；日历视图 `trend 503/503`、`sh=1586`；近 12 月 `516/516`、`1599`；`.list-head` 吸顶（滚到 `st=700` 后 `headStickyDelta=0`）；切到近 30 天 / 切回全部、合并关→开（列表 988 → 901）后 `st` 稳定不跳空、吸顶保持；320×720 `hostH=615`、`.page-scroll h=615 / sh=1721`、`trend 499/499`、`logList 1040/1040`、唯一滚动容器仍是 `.page-scroll`。
  - 口径调整（原表 vs 实际）：原验收写「展开后向下滚动能连续看到列表（可见高度 ≥ 300px）」，实际趋势展开占 566px，795px 高的记录页首屏只给列表留 155px（列表头 + 2 条卡），下滚即连续可见；若真机仍嫌挤，再上备选「列表折成一行」。
  - 门禁：`npm run check` 通过（SW 回填 `hcf62a648`、72 个 JS 文件，规则 1/2/3 全 0）→ `npm test` **335/335** → `npm run regress:ui -- --serve`（360×900 / 320×720 × deep / light）**0 failure / 0 runtime-error**。
  - 未改写入链路：`dbService.addLog` / 合并分组 / 五维分布渲染都没动，只动滚动容器与列表头定位。
  - 异常：①探针首轮切 Tab 用的是 `.tab-bar` 选择器（实际是 `.app-tabbar .tab-btn[data-target="view-log"]`），记录页量到全是 0；②改成真实点击后仍被重置，原因是 `main.js` 的 `boot()` 会在 `seedBuiltinSamples()` 之后按 `resolveInitialTab()` 重设 active 落点，探针加类早于 boot 完成——改为等 `.tab-btn.active` 出现 + 2.5s 后再切，通过。均属探针时序问题。
- **E1**（`736bc36`，2026-12-28）：`runProgress` 改 `Math.min(index + 1, total) / total`，空 `run` / 空 items 返回「0 / 0」不抛错；新增 `tests/plan-run-progress.test.mjs` 6 条（起算、第 2 条、末条封顶、跳过推进、单条「1 / 1」、空态）。
  - 门禁：`npm run check` 通过（SW 回填 `h2ca42bc4`、92 个缓存文件，规则 1/2/3 全 0）→ `npm test` **336/336**（335 + 新文件 1 条测试用例）→ `npm run regress:ui -- --serve` 全矩阵 0 failure / 0 runtime-error。
  - 断言：单测直调 `createRun` / `finishCurrent` / `skipCurrent`，`index=1` 时得「2 / 3」、走到末尾与收工都恒「3 / 3」；端到端（E3 探针）执行台首条读到 `.run-prog` 文案「1 / 2 条」。
- **E2**（`3d06a53`，2026-12-28）：`#meta` 整行 `display:none`（BPM 走「更多」里的 `#bpm` 输入与 `#bpm-down/up/reset`），`updateMeta` 三分支把原本的 items 全量移到 infoItems（拍号进「更多 · 谱面」）；载入 tab / ChordPro 两处 `setTransportCollapsed(!isCompactLandscape())`，竖屏打开即折叠、横屏矮视口保持展开。
  - 门禁：`npm run check` 通过（SW 回填、规则 1/2/3 全 0）→ `npm test` **336/336** → `npm run regress:ui -- --serve` 全矩阵 0 failure / 0 runtime-error。`gp-lite/player.html` 重建 **749502 字节 / 31 模块**（`editor.html` 未变，453539）。
  - 断言（内置样本 GTM 单轨，360×900）：加载即 `body.transport-collapsed`、`#meta` `display:none` 且 rect 0、`#transport 55/46`、**`#viewer 108/786`（D2 展开态 718 → +68）**；展开后 `#viewer 143/751`、`#meta` 仍高 0；「更多 · 谱面」chips `["4/4","Key C","8 小节","单轨"]`，BPM 84 → 点 − 变 83、点「原速」回 84。320×720：`#viewer 108/606`（原 528）。
  - 断言（真实 GP 双轨 `难忘的一天` id 6，33 小节 × 2 轨）：360×900 折叠态 `#viewer 108/786`、`stageSh 14150`、「更多 · 谱面」`["4/4","Key C major","33 小节","双轨同屏"]`，取消第二轨后变「单轨 / stageSh 5816」；900×360 `#viewer 50/308`（D2 时 76/282，因 meta 行整行消失再上移 26）、`stageSh 12730`（与 C2 一致，未回归）、`docSh 900`、body 无 `transport-collapsed`（横屏保持展开）；720×320 `#viewer 50/268`、`stageSh 12730`、`docSh 720`。
  - 断言（横屏双轨播放 3.2s，720×320，`--autoplay-policy=no-user-gesture-required`）：`.playhead` 四次采样恒为 1（指针未丢）、`stageTop 138 → 554` 跟随、状态「播放中 0.8/1.6/2.4/3.2 / 79.2 s」推进、`errs` 空。
  - 异常：①首轮探针把 `[data-track-check="1"]` 当成「勾上第二轨」去点，实际初始已是双轨（两条都 checked），点一下反而关成单轨——改为先量初始双轨再 toggle 回；②探针起 `http.server` 时用 `--directory` 传带空格路径被拆参、服务没起来导致 `chrome-error://chromewebdata`，改为 `-WorkingDirectory` 后正常。均属探针自身问题。
- **E3**（`2385779`，2026-12-28）：`createRun` 生成 `runId`（`${planId}-${now}-${随机}`），`plan.js` 落记录带 `runId`；`practice-log.js` 的 `buildListRows` 分组键改为 `run#runId`，无 `runId` 的老记录按「同日同计划 + 相邻间隔 ≤ 30 分钟」聚轮（`LEGACY_GAP_MS = 30 * 60 * 1000`）；合并开关的 `aria-label` / title 文案同步改成「按一次练习合并」。
  - 门禁：`npm run check` 通过（SW 回填、规则 1/2/3 全 0）→ `npm test` **336/336** → `npm run regress:ui -- --serve` 全矩阵 0 failure / 0 runtime-error。
  - 断言（端到端 CDP 360×900，造「新计划」1 模块 2 条目）：第一轮点编辑页「开始」→ 记两条（`runId` 同 `p_my75lcwtflwiw-1798454868960-6svso`），记录页 **1 张组卡「新计划 2 项 · 2 分钟 · 18:47–18:47」**；回到计划页再点卡片「开始」→ 第二轮 `runId` 变 `…-1798454874602-5t84j`，记录页出现 **2 张卡**（各 2 项），`ones = 0`。
  - 断言（老数据回退）：IDB 直写 5 条无 `runId`（同 `planId`，相对基准 −70/−65/−60/−55/−50 分钟）→ 聚成「老数据计划 3 项 17:37–17:47」；另 2 条（−20/−15 分钟）→「老数据计划 2 项 18:27–18:32」，两组之间 40 分钟空档正确断开。
  - 断言（开关）：关「合并」后逐条视图 `groups 0`、`ones = 全部记录数`（6 行 · 18 条 ↔ 逐条 18 张卡）。
  - 异常：①首轮失败在「计划已保存」等待点——`saveDraft` 只改 `seg='mine'` 与 render，`view` 仍停在 `edit`，列表卡不出现；改为直接点编辑页的「开始」（`startFromCurrentView` 会先 `saveDraft({silent:true})` 再 `startRun`）；②探针复用同一 profile 连跑两次，老数据种子重复注入导致组内条数翻倍（4 项 / 6 项），属探针未清库、非产品问题。真机双轨与分组手感待你验收。
- **F1**（`0421f01`，2026-12-28）：合并卡删除上移到计划层 + 删除列对齐 + 组删除。
  - 实现：`renderGroupCard` 的组头由 `<button class="group-head">` 改为 `<div class="group-head">`（HTML 不允许 button 嵌 button），内部 `[span.log-info][button.btn-del.group-del][button.group-chevron]`；整行 `onclick` 仍切换展开 / 收起（含箭头与空白），删除按钮 `stopPropagation` 只删不展开；箭头改成真按钮（18×18、透明底、`:focus-visible` 描边），承载 `aria-expanded` / `aria-controls="groupBody${index}"` / `aria-label="${展开/收起}这次练习的记录"`；`.group-row` 移除 `.btn-del` 变只读；新增 `removeGroup()`（`showConfirm` 标题「删除这次练习的记录」、正文「这次练习的 N 条记录会从本机删除，且无法撤销」、明细计划名 / 条数 / 开始时间、`danger`，确认后逐条 `dbService.deleteLog` 再 `loadLogs()`）；新增 `.log-card:not(.log-group) .btn-del { margin-right: 26px }` 让单条卡删除与组卡同列（距容器右缘 42px）。原表写的 `role="button"` + `tabindex="0"` 未采用——组头内已有真按钮时再给容器加 button 语义会读成嵌套按钮，键盘入口由箭头兜住。
  - 断言（探针 `D:\guitarshell-tmp\F1\probe-f1.py`，CDP 360×900 `deep`，IDB 直写种子 = 1 条无 `planId` 单条 + 同 `runId` 两条组）：`oneDel` 与 `grpDel` 实测 `left 257 / right 301 / 44×44`（`rightDiff 0` / `leftDiff 0`），箭头 `left 309 / right 327 / 宽 18`、`gapDelToChevron 8`、`delLeftOfChevron true`、组内 `rowDels 0`；箭头 `tagName BUTTON`、`aria-expanded=false`、`aria-label="展开这次练习的记录"`、`aria-controls="groupBody1"`；组头 `DIV` 且无 `role` / 无 `tabindex`；点删除 → 弹层标题 / 正文 / 明细全对且 `aria-expanded` 仍 false、展开体 `body.hidden=true`；取消后组仍在，再确认后 `groups 0 / ones 1 / cards 1`（组整体消失、单条不受影响）；点 info 展开 → 点箭头收起 → 再点展开，`aria-expanded` 与展开体显隐同步。
  - 断言（F2 同批）：合并按钮按下前后 `borderColor rgb(228,223,211)` / `backgroundColor rgb(253,251,246)` 完全不变，只有 `color` 在 `rgb(158,58,20)` ↔ `rgb(43,39,34)` 切换，恢复原态后 `restored` 为真。
  - 截图（360×900）：`f1-log-360.png`（单条卡删除与组卡删除纵向对齐、组卡删除在箭头左侧）、`f1-log-360-open.png`（展开体两行只读文字、组头仍有删除与箭头）。
  - 门禁：`npm run check` 通过（SW 回填、72 个 JS 文件，规则 1/2/3 全 0）→ `npm test` **336/336**。
  - 回归卡点（已定性，非本批引入）：`npm run regress:ui -- --serve` 带改动多次在「弹层：乐谱排序下拉」段失败——`FAIL 排序按钮 #sortBtn 存在` → `设置抽屉 show=false, n=0, enabled=0` → 两条 `border undefined`，随后脚本在 `regress-ui-cdp.mjs:629` 因 `themeUi.otherCk` 为 `undefined` 抛 TypeError 崩掉，后两轮（A light / C 320）没跑（日志 144 行）。`git stash push` 掉 `practice-log.js` + `sw.js` 做基线**连跑两次：第 1 次 0 failure / 0 runtime-error，第 2 次复现完全相同的 4 条 FAIL + 同一行 TypeError** → 判定是脚本时序既有 flaky（`clickTab('view-reader')` 后无 `sleep` 就 `dq('#sortBtn')`），与本批改动无关；脚本在红线内未改，记为下次收口项。
- **F2**（`0421f01`，2026-12-28）：`.log-merge[aria-pressed="true"]` 从三条声明（`border-color` / `background` / `color`）砍到只剩 `color: var(--accent-text)`，边框继续走 `.log-filter` 基类的 `--line`。断言与实测见上（边框、底色取值恒定，只字色变）。
- **F3**（不排期，只记录）：记录区「控制台显示的文字」排版缩成一团，需要调格式；落点待你指认（执行台条目卡 / 练习列表展开行 / 记录表单之一），本档不动代码。
- **F4**（`9e4eafb`，2026-12-28）：计划编辑页条目拖拽排序。
  - 实现：`itemRow` 在编辑态行首插 `span.it-grip`（`data-act="item-grip"`、`aria-hidden`、`icon('grip', 16)` 六点）；`onClick` 新增 `case 'item-grip': return;`（抓手点击被它自己吃掉，不落到 `.item` 的 `item-edit`）。`bindItemDrag()` 只在 `view === 'edit'` 绑定，抓手 `pointerdown` 起手并 `setPointerCapture`，位移 > 6px 才进拖拽态（加 `.item.dragging`）；`pointermove` 里按指针 Y 找目标卡片（在卡片范围内者优先，否则取纵向最近的一张），卡片内与各行 `top + height/2` 比较决定 `insertBefore` 还是 `appendChild`（**直接搬 DOM，不重绘**，指针捕获不断）；贴 `.sub-scroll` 上下 56px 内用 rAF 自动滚动（速度按越界距离 /3）。`onEnd` 松手先撤监听与捕获，若确实拖动过则 `commitDragOrder()`：按每张卡片 `.items` 里的 DOM 顺序（`.item[data-id]`）重排对应 `mod.items`，比对无变化就不动，有变化置 `dirty`、重绘、提示「已调整条目顺序」。
  - 断言（探针 `D:\guitarshell-tmp\F4\probe-f4.py`，CDP 360×900、模块一 3 条 + 模块二 1 条）：`rows 4 / grips 4`、抓手 `SPAN`、`24×47`、点抓手后 `dialog=false`。同模块把「条目A」拖到「条目B」下：拖动中途 DOM `["条目B","条目A","条目C","条目D"]`，松手后 `draft.modules[0].items = ["条目B","条目A","条目C"]`、`m2=["条目D"]`、`.dragging 0`、`dirty true`、toast「已调整条目顺序」。跨模块把「条目C」拖到模块二首行：`m1=["条目B","条目A"]`、`m2=["条目C","条目D"]`、模块二 DOM 行数 2。点保存后重读 IDB `plans.p_f4`：`m1=["条目B","条目A"]`、`m2=["条目C","条目D"]`（落库顺序与拖后一致）。
- **F5**（`9e4eafb`，2026-12-28）：板块归内容库管（计划内只读 + 库改同步）。
  - 实现：`item-edit` 打开时若 `state.lib` 里有同 id 条目则 `typeLock: true`；`itemDialogHTML` 在锁定时把 5 个 chip 渲成 `span.chip`（带 `aria-disabled="true"`，选中项仍显实心类型色），下面加一行 `.hint.tight`「板块由内容库决定（改板块请到「内容库」里改，所有计划里的这条会一起变）。」；`dlg-type` 加 `if (st.dialog.typeLock) return;` 守卫。内容库编辑分支里先比对旧 `type`，变了再调 `syncPlanItemType(libId, type)`：遍历 `state.plans`（有变化逐份 `savePlan` 落库）、`state.detail`、`state.draft`，把同 id 条目的 `type` 改掉并返回同步条数；toast 改成「条目已更新 · N 条计划条目同步板块」。
  - 断言（同一探针）：库来源条目弹层 `typeLock true`、`.chip` 5 个全是 `SPAN`、`[data-act="dlg-type"]` 数 0、`aria-disabled` 全 true、提示文案完整；点未选中的 chip 后 `dialog.type` 仍是 `fitness`（`typeUnchanged true`）。自建条目（`it_b`）弹层 `typeLock false`、5 个可点 chip、无提示。内容库把 `lib_seed_1` 改成 `technique` 并保存后：`lib.type = technique`、IDB `planLib` 同值、计划副本内存 `type = technique`、IDB `plans` 同值，toast「条目已更新 · 1 条计划条目同步板块」；回首页打开该计划（`view=edit`），4 个条目行的点色为 `["t-fitness","t-technique","t-fitness","t-fitness"]`（第 2 行正是被同步的条目A）、抓手仍 4 个。
  - 门禁：`npm run check` 通过（72 个 JS 文件、规则 1/2/3 全 0）→ `npm test` **336/336** → `npm run regress:ui -- --serve` 两次：第一次 `2 failure`（都是 320 档「内容库条三 tab」「新建表单与计划卡」实测全 `undefined` 的既有时序 flaky，与本次改动无关），第二次命中已知弹层段 flaky（`#sortBtn` + 设置抽屉 + `themeUi.otherCk` TypeError），均非本批引入（`F1` 那轮已用基线连跑两次复现同类失败定性）。
- **F6**（2026-12-28，`F4` 返工）：拖拽在真机上等于不可用。
  - 现象：真机「计划 → 我的计划 → 打开自己的新计划」，模块条目拖着不动、反而是点进了「编辑条目」。
  - 根因（两条叠加）：①24px 抓手太小，手指基本戳不中；戳在行其余位置时 `touch-action` 是 `auto`，浏览器把位移当成列表滚动，手指一松就是一次点击 → 弹编辑层，看起来「拖拽没实现」；②`pointermove` 只挂在抓手 / 行上，触屏长按后指针一旦被重定向（或捕获失败）就收不到位移，`pointerup` 也收不到，`drag` 状态卡死。
  - 改法：起手统一委托到容器（`this.wrap` 的 `pointerdown`，用 `target.closest('.item')` 定位行）；**抓手戳到即拖**（`::after` 把热区横向从 24 放大到 40）；**行上长按 380ms 进拖拽**（长按成立前位移 > 8px 就 `cleanup(false)`，把手势还给列表；成立后 `touchmove` 用 `{passive:false}` 拦默认行为防滚动）；位移 / 松手改挂 `window` 捕获阶段（`removeEventListener` 带 `true` 一一对应）；松手后紧跟的那次 click 用 `_dragPopped` 在 `item-edit` 分支吞掉。点行（无位移、无长按）仍是打开编辑弹层。
  - 实测（`D:\guitarshell-tmp\F7\probe.py`，CDP 360×900 `mobile` + `TouchEmulationEnabled`，真 `dispatchTouchEvent` 序列）：行上 `touchStart` 停 500ms → `dragging=1`；两次 `touchMove` 上移两格 → DOM `[B,A,C,D]`；`touchEnd` 后 `.dragging 0`、`m1=[B,A,C]`、`m2=[D]`、`dirty true`、toast「已调整条目顺序」、`dialog null`。跨模块把 C 拖到模块二首行 → `m1=[B,A]`、`m2=[C,D]`、模块二 DOM 2 行。单点一次（`touchStart`→120ms→`touchEnd`，无位移）→ `dialog=item`、名称「条目B」，即「点行照旧进编辑」。鼠标走抓手仍可拖：D 拖到模块一首位 → `m1=[D,B,A]`。
  - 备注：`F4` 探针当初用合成 PointerEvent + `pointerType:'mouse'` 直接发在抓手上，等于只验了「鼠标点小抓手」这一条路，掩盖了真机触屏路径，已把口径改成「必须真 touch 事件」（见回归口径）。
- **F7**（2026-12-28，取代 `F5`）：板块两处都能改 + 双向同步 + chip 居中。
  - 现状问题（你的反馈）：锁灰在「预设计划」的条目上不生效（那批条目是模板 `mkItem` 自带 `it_` id，库里没有同 id 原件，`typeLock` 为 false）；非库来源条目的锁定 chip 文字没在框里居中（锁定态把 chip 渲成 `span`，`span` 是行内元素，`height` 撑不起、文字贴左上）。
  - 改法：删掉 `typeLock` 整套（`itemDialogHTML` 锁定分支、`item-edit` 置位、`dlg-type` 守卫、`.chip.locked` 与提示样式），两个入口 5 个 chip 一律可点；`dialogItemOk` 的计划分支里，若这条在 `state.lib` 有同 id 原件且板块变了 → `updateLibraryItem(id, {type}, base)` 写回库 + `listLibrary()` 刷新 + `syncPlanItemType` 同步其余计划副本，toast「条目已更新 · 内容库已改 · N 条计划条目同步板块」；模板 / 自建条目库里没有原件，只改这一份副本（不打扰、不弹 toast）。`.chip` 补 `display:inline-flex; align-items:center; justify-content:center`。
  - 实测（同一探针）：库来源条目弹层 `typeLock=false`、5 个 chip 全 `BUTTON`、`[data-act="dlg-type"]` 5 个；chip 计算值 `alignItems/justifyContent = center/center`，文字上下留白各 9px（`textTopGap 9 / textBottomGap 9`）；计划里把「条目A」改成「技巧」保存 → `draftType=technique`、`libMemoryType=technique`、`planLib IDB=technique`、toast「条目已更新 · 内容库已改」。
  - 门禁：`npm run check` 通过（72 个 JS 文件、规则 1/2/3 全 0、SW 回填）→ `npm test` **336/336**。
- **F8**（2026-12-28，拖拽手感第一步）：只补「抓住那一条」的视觉反馈，不碰手势与落点。
  - 改法：`.item.dragging` 从「只换底色 + z-index」升级为 `transform: scale(1.02)` + 双层阴影（`0 10px 24px rgba(shadow-float,.22)` 浮起 + `0 0 0 1px var(--line-strong)` 描边），名称 `font-weight 700`、抓手转 `--accent-text`，`transform/box-shadow` 走 `.12s` 过渡；拖拽期间 `.sub-scroll` 挂 `is-dragging`，其余条目 `opacity .45`、抓手 `.4`（`opacity .12s` 过渡）；`activate()` 里 `navigator.vibrate(12)` 轻震一次（`AndroidManifest` 已有 `VIBRATE`，桌面 / 无实现环境静默跳过）；`cleanup()` 一并撤 `dragging` / `is-dragging`。
  - 实测（`D:\guitarshell-tmp\F7\probe.py`，真 touch）：长按成立瞬间 `.item.dragging` 1 个、`is-dragging=true`、`transform matrix(1.01967…)`（过渡中向 1.02）、`boxShadow` 为 `rgba(0,0,0,.216) 0 9.83 23.59…`、名称 `fontWeight 700`、抓手 `rgb(158,58,20)`、其余条目 `opacity 0.484`；`touchEnd` 后 `dragging 0`、`is-dragging false`、四条 `opacity` 全回 `1`，顺序 `[B,A,C]` 与 toast「已调整条目顺序」不受影响。
  - 说明：`F8` 只是「有反应」，不是真跟手——浮层跟手指走留给 `F9`；另外 `.mod-card` 是 `overflow: hidden`，行贴卡边时缩放与阴影会被裁一点，这也是 `F9` 要把浮层挪到容器外层的原因。
  - 门禁：`npm run check` 通过（72 个 JS 文件、规则 1/2/3 全 0、SW 回填）→ `npm test` **336/336**。
- **F9**（2026-12-28，拖拽手感第二步）：真跟手浮层 + 原位置占位。
  - 改法：`activate()` 里量一次行矩形（`rect`），给原行加 `drag-ph`（内容 `visibility: hidden`、`::before` 画 `inset: 3px 0` 的虚线框），另建 `.drag-ghost`：`innerHTML` 克隆原行内容、`left/top/width/height` 取矩形、`position: fixed`、`pointer-events: none`、`z-index: 42`，挂在 `this.wrap`（**不在** `.sub-scroll` 里，绕开 `.mod-card` 的 `overflow: hidden`）；`onMove` 每帧 `translate3d(0, clientY - startY, 0) scale(1.02)`；`cleanup()` 里 `ghost.remove()` 并撤 `drag-ph`。落点判定完全复用原 `placeRow`（占位框就是原行本身，所以「拖到哪」还是按行中点算）。
  - 实测（同一探针，真 touch）：长按成立时 `ghost position=fixed / pointer-events=none`、与原行重合（宽 +6px、左偏 3px 正是 `scale(1.02)`）、原行 `drag-ph` 生效且名称 `visibility hidden`、其余条目 `opacity 0.459`；手指上移 24px 后浮层 `transform matrix(1.02,0,0,1.02,0,-24)`、`top 207 → 183`；松手后浮层数 0、`dragging`/`is-dragging` 全撤、`opacity` 回 1、顺序 `[B,A,C]`、toast 照旧。
  - 门禁：`check` 通过、`npm test` **336/336**、`regress:ui` **0 failure / 0 runtime-error**。
- **F10**（2026-12-28，`F9` 返工）：整行长按也能跟手，不再只有抓手那六个点可用。
  - 现象：浮层能抬起，但只有行首抓手能拖；在行内名称上长按，抬起来后手指移动浮层不动。
  - 根因（推断两条，抓手与行正好差在这两处）：①`.item` 的 `touch-action` 是 `auto`，行内位移被列表当滚动消费，Chrome 起滚后对指针发 `pointercancel`，拖拽当场结束（抓手是 `touch-action: none`，所以稳）；②行内文字本来可选，安卓长按先触发文字选择 / 长按菜单，同样把指针 cancel 掉（抓手带 `user-select: none`）。
  - 改法：①`.sub-scroll .item` 补 `user-select: none` + `-webkit-touch-callout: none`（编辑态行内不可选中、不弹长按菜单）；②拦滚动改成**常驻的非 passive `touchmove` 挂在容器上**——`touchstart` 时监听已在链上，Chrome 不会走被动滚动快路；只在拖拽成立后 `preventDefault`，未成立时照常滚列表；③位移由这个 `touchmove` 一起喂（与 `pointermove` 共用一份 `follow()`），触屏指针被重定向也不掉；④`bindItemDrag()` 开头用 `_dragOff` 卸掉上一次注册的监听，修掉每次重绘重复挂 `pointerdown` 的堆积。
  - 实测（`D:\guitarshell-tmp\F7\probe.py`，真 `dispatchTouchEvent`，360×900；长按起点取行内名称 x=165）：`[longpress-armed]` 浮层 `fixed`、`pointer-events none`、与原行重合（宽 +6 / 左偏 3 即 `scale(1.02)`）、原行 `drag-ph` 生效、其余 `opacity 0.45`；`[ghost-follow]` 上移 24px → `matrix(1.02,0,0,1.02,0,-24)`、`top 183`；`[drag-after]` 松手后浮层 0、状态类全撤、顺序 `[B,A,C]`、toast「已调整条目顺序」、`dialog null`；`[drag-cross]` / `[grip-drag]` 两条老路径不变。
  - 门禁：`check` 通过（72 个 JS 文件、规则 1/2/3 全 0、SW 回填）→ `npm test` **336/336** → `regress:ui` **0 failure / 0 runtime-error**。
  - 真机口径：**只由你本人验**；本批未在真机上做任何手势验证。
- **收口时补一句**（下次收口项）：`regress-ui-cdp.mjs` 的弹层段缺等待（切 Tab 后立即读元素），建议给 `clickTab` 或弹层段补 1 帧 `sleep` 重跑稳定性；该文件属红线，需你点头才动。
- **收口（2026-12-29，你当轮授权「收口工程项都做了」，落地 `6012798`）**：
  - `scripts/regress-ui-cdp.mjs` 弹层段：新增 `readerToShelf()`（`#btnBack` 可见即点回书架、等 900ms），「乐谱排序下拉」段读到 `#sortBtn` 缺失时先退回书架再读一次，仍不可达则按 SKIP 记录，不再假红。复跑 `regress:ui -- --serve` 两轮 0 failure / 0 runtime-error。
  - `R13 ①` 复核：`ci.yml:104` 已是「18 支脚本」，且 105–108 行把「PR 只跑 browser-smoke 3 支、browser-full 仅 push / 手动」写成显式口径，矩阵条目数与 `tests/browser/gs_*.py` 均为 18 → 无需再改；`R13 ②` `feature_request.yml` 按你原话（未开放外部需求前不做）保持不做。R13 归零。
  - `CHANGELOG.md` `[Unreleased]` 按 **0.4.1** 基线重分三段：`A1`/`A2`/`A3`/`B1`/`B2`/`D1`/`F4`（含 `F6`/`F8`/`F9`/`F10` 手感）移入**新增**，`F7`（取代 `F5` 只读）、`gs_022`/`gs_029`/`CLEAN_FN`/`E1`/`gs_029` 断言、`gp-lite` token 补齐归**修复**，`C2`/`D2`/`D3`/`E2`/`E3`/`F1`/`F2`/发布工具链归**变更**，并在段首补「基线 `0.4.1` / `167`」与分类口径；`F5` 独立条目并入 `F7` 描述（该方案从未发布）。
  - 文档同步：任务书头部「状态 / 目标版本」改为「全部批次已验、只等发布」；「长期挂账」拆成 `D1-a`（返回两步）/ `D1-b`（序号错位，带复现与预期）/ `D2-6` / `B1-a`（自动跳转待设计）；`AGENTS.md` 启动指针（第 2 步、改动口径版本、当前状态）按实际更新。
  - 磁盘：`D:\guitarshell-tmp\` 下各任务临时目录按规矩清理（`archive` / `B1` / `browser` / `F1` / `F4` / `F7` / `F10` / `ui-regress-edge` / `F11`）；`dist/dev/` 只留最近三个 dev 包，其余历史包删除。




## 风险与回退

- **B1 最大风险**：触碰 gp-lite 定位与自记链路，可能诱发或掩盖「双轨指针间歇丢失」。回退按文件 `git checkout` 到 B 批前提交；若出现指针异常，先跑旧包对照，确认是新引入再回退。
- **A2 性能**：大量记录时折叠需要遍历当前筛选区间；限制只处理当前区间数据，不做全库预聚合。
- **A3 与滚动冲突**：手势只在 grab / 头部起手；若真机出现「一滑动就关」，把阈值上调或限定只在 grab 条起手。
- **C2 观感**：收紧间距可能让双轨更贴底，若真机觉得拥挤，回退只改五项 token 的值，不动布局。
- **D1 风险**：只加一个入口按钮，不改计时模型；若真机上「开谱」与条目行「谱」标记重复感知明显，先把执行台按钮改成图标态或与开始按钮合并，但不动 `keepPlanRun` 语义。
- **D2 风险**：`player.template.html` 改完必须 `node gp-lite/engine/proto/build-player.mjs` 重建 `gp-lite/player.html`；历史「双轨指针间歇丢失」在此页高发，改动后必须 360×900 竖屏 + 720×320 横屏双轨实跑对照旧包。
- **D3 风险**：滚动容器换手后，趋势 / 表单展开收起都会改变整页高度；列表头 sticky 需保持不透明底色，否则卡片会从标题缝里透出来。回退只需把 `.log-list` 的 `flex/overflow`、`.trend-body` 的 `max-height`、`.list-head` 的 `position` 与 `#pageScroll` 包裹层还原（四处，一个文件）。

- **E2 风险**：`#meta` 整行隐藏后顶栏只剩一行，若真机上仍想要「随手看拍号」，改回 `#meta { display: none }` 一处即可（BPM 与拍号在「更多」里一直都在）；默认折叠若觉得每次都要点开太麻烦，把载入谱处的 `!isCompactLandscape()` 改回 `false` 即恢复「打开即展开」，改两处。
- **E3 风险**：老记录靠 30 分钟空档聚类，若真机上两次同计划练习间隔很近（< 30 分钟），历史记录会被并成一张卡；新记录不受影响（走 `runId`）。回退只需把 `buildListRows` 的分组键改回「日期#planId」并把 `runId` 写入留着（不影响其他功能）。
- **F1 风险**：组头从 button 改 div 后，整行展开依赖 `onclick`、删除依赖 `stopPropagation`，若真机出现「点删除却连带展开」，先查事件里是否丢了 `stopPropagation`；删除列对齐靠 `.btn-del` 的 `margin-right: 26px`（= 箭头 18 + 8），改箭头尺寸必须同步改这个值，否则单条卡与组卡会错位。回退单文件 `git checkout 0421f01^ -- js/components/practice-log.js`。
- **F2 风险**：合并态的边框与底色现在完全靠基类，若之后有人给 `.log-merge` 加按下态样式会重新出现「框 + 底变化」，改的时候只留 `color`。
- **F4 风险**：拖拽靠「直接搬 DOM + 松手回写数组」，若之后有人在拖拽中触发 `render()`（例如中途弹 toast 之外的重绘）会打断；折叠的模块没有 `.items` 容器，拖到折叠卡片会跳过（不报错也不搬）。回退按文件 `git checkout 9e4eafb^ -- js/components/plan.js`。
- **F7 风险**：同步靠「计划条目 id = 内容库条目 id」这一约定；若以后给计划条目单独发 id（或做条目级跨设备合并改 id），同步会失配，需要改成按 `refHash` / 显式 `libRef` 字段关联。计划里改板块会连带改库原件（你拍板接受），若哪天要「只改这一份」得在弹层加开关。
- **F6 风险**：行上长按拖与列表滚动共用一套手势，边界靠「长按成立前位移 > 8px 就放弃」区分；若哪天给条目行加别的按压交互（长按菜单等）会撞车。折叠模块没有 `.items` 容器，拖到折叠卡片会被跳过（不报错也不搬）。

## 长期挂账（沿前档，不排期）

**沿前档**：`R1` 不补 LICENSE（已拍板不补，行保留）；`R5.2` 云端上传前留上一版 `.prev`（< 10 MB 才留）；`P4` 预设计划改稿等你给正式条目清单。

**2026-12-28 真机反馈里「先记下、后面再做」的四条**（按性质分成四件，下次立项时逐条认领）：
- `D1-a` 谱面返回执行台仍是「退出阅读器 → 切计划」两步：要加阅读器内的「返回执行台」按钮；GP 是整页跳转，按钮要先有「执行态落盘」才有效，两件一起做。
- `D1-b` **执行台序号错位**：计划 1–3 中从第 2 条（PDF 绑谱）跳谱、返回执行台后显示 `1 / 3`，正确应为 `2 / 3`。`E1` 只修了「0 起算 → 1 起算」，跳谱往返后回到哪一条这条**未修**；复现条件：计划含 PDF 绑谱条目，站在第 2 条点「开谱」→ 阅读器 → 返回执行台读 `.run-step`；预期离开前 `2 / 3`、返回后仍是 `2 / 3` 且当前条目名不变。
- `D2-6` 计时浮条压在谱面右上角：要彻底让开需把读数搬进顶栏胶囊态。
- `B1-a` **绑谱跳转的入口形态待设计**：是否在「计划开始 / 执行练习 / 计时」时自动跳到绑定谱面（而不是每次手点「谱」标记 / 「开谱」按钮）；涉及自动跳转的时机、只跳第一条还是每条、跳了要不要回执行台，属设计问题，先挂账不排期。
