# Changelog

> Guitar Shell 的**完整迭代记录**：逐版本交付、测试结果、关键决策与风险。
> README 只保留精简时间线和当前进度；需要追溯细节时看这里。

> **历史说明**：0.1.21a–c、0.1.22、0.1.23、0.1.25 为未发布的中间记录；其中 0.1.25 有本地验收 APK，无 tag/Release。0.1.26 为稳定快照（tag v0.1.26，Release 460687203）。从 0.1.27 起使用 [Unreleased] + ## [x] 格式。

## [Unreleased]

## [0.3.8] — 2026-12-14

**变更**

- 全局双主题配色重构：深色由暖棕黑调整为中性炭灰暖黑底 + 暖金强调（中性暗室金），浅色由暖米白调整为中性暖白底 + 日落橙红强调；正文、次要文字、分隔线、卡片与抬升面、强调色等全套 token 同步，整体更中性通透，改善旧版深色沉闷发灰、浅色偏大众的观感。品牌 Logo 三色、成功 / 危险语义色与调音器红指针保持不变。
- 12 处主操作按钮由强调色到主色的纵向渐变统一改为纯色主色填充（深色暖金、浅色橙红），文字改用对应主色上的对比色；进度条、TAP 表面、仪表槽、弹层 / 抽屉表面、分享裁剪参考线与分享卡等功能 / 表面微渐变保留，调音器圆盘弧渐变暂保留、后续再优化。
- 浏览器地址栏主题色、PWA 安装色、设置外观主题胶囊、Android 系统栏 / 导航栏与冷启动启动屏背景同步为新底色，消除冷启动与系统栏的新旧色台阶。
- GP-lite 播放页深色谱纸底色与强调色对齐全局新配色（浅色播放页保留既有砖红强调，留待播放页外壳专项统一）。

## [0.3.7] — 2026-12-14

> 版本号 `0.3.7` / `versionCode 158`。本版为 `0.3.6` 发布后的 dev 累积（`0.3.6-dev-ui-consistency` 档，UI-1~6 + M1 + T1 共 8 项），按 `0.3.6 → 0.3.7` 净变化归纳：7 项用户可见的 UI 一致性修复 / 优化；T1 为入库浏览器回归脚本（`gs_032`，无用户可见变化）。
> 发布：tag `v0.3.7`（指向版本提交 `c8e3ffe`），Release ID `481451815`，asset `GuitarShell-0.3.7.apk`（asset ID `879069676`），本地 `dist/GuitarShell-0.3.7.apk`（`5,226,090` 字节，SHA-256 `9F3BB8F075FADE4BE094ECBF1D9D7ECBEE7E94417E89EC730021668D5BA4C78F`）；Node fetch（`--use-system-ca` 走 Windows 证书库）上传一次成功，远端 digest 与本地一致。
> 验证：`npm run check` 通过（v0.3.7，46 个 JS 文件，SW 缓存与版本一致）；T1 新增 `tests/browser/gs_032.py` 跨页冒烟 26/26；UI-1~6 与 M1 均经用户本人真机 / 浏览器验收通过（dev 候选包 `0.3.6-dev.20261214-1723`、`0.3.6-dev.20261214-1757`，用户原话「真机，1-5 都没有问题。m1 也没有问题」「没有问题，都验证通过了」）；正式包 `0.3.7`/158 已覆盖安装真机 `ca14b16`（release 同签名，证书 SHA-256 `CA6D27B2…15AC4E` 与 0.3.6 一致），按用户当轮指示「这次不再安排真机测试，可以直接发布」豁免正式包复测；相对已验收 dev 包仅版本号 / BUILD_STAMP 与文档差异，无功能代码改动。

**修复**

- 乐谱库排序下拉在菜单展开后再点触发按钮或遮罩无法收回、表现为闪关重开：全屏遮罩 `#sortScrim` 原先在 `pointerdown` 阶段立即隐藏，真机触摸的兼容 click 在遮罩移除后穿透到刚露出的 `#sortBtn`，按钮见菜单已关又重新打开（鼠标合成事件因 `preventDefault` 抑制兼容 click 不复现，触摸路径必现）；改用项目统一的 `bindBackdrop`，仅在 pointerdown/pointerup 都落在遮罩、click 阶段才关闭，整个手势期间遮罩保持为 click 目标，从根因消除穿透。
- 调音器设置「A4 校准」区块恢复为与相邻设置项一致的标准卡片：此前 `.a4-section` 用 `padding:0;border:none;background:transparent` 把 `.sheet-section` 卡片外壳归零，使 A4 区块在「调音」「调准反馈」等卡片之间无底色、无边框、风格割裂；删除该归零覆盖并移除冗余 class，A4 区块沿用标准卡片（`surface-deep` 底、1px `--line` 细边、12px 圆角、9px 内边距），深/浅主题下与相邻卡片 computed style 完全一致，步进器与 440/442 快捷档功能不变。
- 浏览器 / PWA 主题色同步到木色 B1 的 `--bg0`：`meta[name=theme-color]` 运行时常量（`theme.js`）、`index.html` 静态 meta 与首屏内联脚本、`manifest.json` 的 `theme_color` / `background_color` 原仍为旧暖黑 / 旧米白（`#121110` / `#F3EDE3`），与配色专项后的 `--bg0`（deep `#171108` / light `#F4F1EA`）不一致，浏览器地址栏与 PWA 安装 / 启动屏会沿用旧色；现连同 PWA manifest 一并同步为新两套色（manifest 为静态单套，固定 deep `#171108`）。真机状态栏 / 导航栏由原生 `ThemeBarsPlugin` 与 `styles.xml` 控制，不受网页 meta 改动影响。
- GP-lite 播放页（打开 gp / gtm / cho 后的播放页）顶部标题栏与系统状态栏、下方功能栏底色不一致、呈现一条异色带：`.shell` 顶部安全区内边距条与 `#topbar` 原先统一铺 `--surface-deep`（深 `#221809` / 浅 `#FBF8F1`）渐变与实色，而 `.meta` 功能行透明露出 body 的 `--bg0`（深 `#171108` / 浅 `#F4F1EA`），使 `#topbar` 与 `.meta` 之间、以及原生状态栏（`MainActivity` 已设为 `--bg0`）与安全区条之间各有一道色差；现把 `.shell` 顶部渐变与 `#topbar` 背景统一改为纯 `--bg0`（对齐主 App `.app-header` 配色专项任务 3 范式），并显式保持 `#topbar` 无下边框，`.meta` 本就透明、自然同色，状态栏 → 安全区 → 标题栏 → 功能栏整条无色带；底部播放控制条与各 chip 控件样式不动。
- GP-lite 播放页顶部 BPM 条紧凑化（UI-4）：未调速时「原速」按钮原先用 `visibility:hidden` 常驻保留 26px 空位（0.3.5 为防 −/+ 随「原速」显隐漂移而采用的占位方案），使 BPM 胶囊右侧长期空出一截、整条偏长；现改为未激活 `display:none` 完全不占位、调速后 `.is-on` 才展开（与「更多」面板 `#bpm-reset` 的 `hidden` 切换一致），393dp 下 BPM 胶囊由 145px 收至 118px。`#meta-bpm-text` 由写死 `width:50px` 改为 `width:4.9em`（按最长整数「240 BPM」实测约 4.82em 校准并留亚像素余量，`em` 随 10/11px 字号缩放），配合等宽数字，84→100 位数变化与连续点按 −/+ 时按钮坐标保持不变（CDP 实测 `+` 按钮 x 恒为 94）；「原速」位于 −/+ 右侧，其展开只让胶囊变宽、右侧相邻 chip 让位 26px，不移动 −/+ 自身，复位后布局完全恢复。极端小数 BPM（加速 ramp）仍按旧策略在定宽框内溢出但不推布局。
- 普通阅读器（pdf / 图片 / txt / md）标题栏对齐 GP-lite 播放页顶栏（UI-3）：`guitar-sheet-reader` 工具栏原先用 `--viewer` 底色并带 1px `--line` 下边框，返回 /「…」纯图标钮（`.tool-btn.icon-only`）继承 `.tool-btn` 的 1px `--line-strong` 细框与 `--surface-raised` 填充，标题栏因此有一条通栏细线、两个图标钮也带细框；现把 `#readerToolbar` 底色统一为 `--bg0`（与 UI-2 定稿的 GP-lite 顶栏、主 App `.app-header` 同色）并去掉下边框，返回 / 更多图标钮改为透明底、无边框（对齐 GP-lite `.icon-btn`，保留 40×40 视觉尺寸与 `::after` 热区，按下给 `--surface-hover` 浅底反馈）；更多弹层内的文字按钮本就无边框，不动。393dp 深 / 浅双主题下 pdf / 图片 / txt / md 四类样张 CDP 107 项断言全过（toolbar 与两钮的 computed 底色 / 边框 / 尺寸、toolbar 与内容区零间隙、四类内容真实渲染、更多弹层开合），并经用户本人真机验收通过。
- 普通阅读器阅读区底色对齐标题栏（UI-6）：UI-3 把标题栏 `#readerToolbar` 统一为 `--bg0` 后，标题栏下方的内容滚动区 `.viewer` 与全屏态 host（`:host(.reader-fullscreen)`）仍沿用旧 `--viewer`（深 `#120D05` / 浅 `#E3DCCB`），与标题栏 `--bg0`（深 `#171108` / 浅 `#F4F1EA`）压出一条底色分界（浅色主题尤明显）；现把这两处 `var(--viewer)` 一并改为 `var(--bg0)`，标题栏 / 全屏底 / 内容区 / 组件根全部同色、消除色带。`--viewer` token 定义保留（`gp-lite/player.html`、`lab/audio-lab.html` 各有独立副本，主 App 阅读器已不再引用）；PDF 页仍以 `--surface-deep` 卡片底 + 投影浮于统一底色上，图片格式为不透明 PNG 直出（`sheet-reader.js` 图片分支直接 append `<img>`、不包 `.page-box`，靠自身纸面分层），txt/md 章节高亮、当前行与分隔线、悬浮缩放 / 节拍器控件均不变。393dp 深 / 浅双主题 × pdf / 图片 / txt / md 四类 CDP 96 项断言全过（toolbar / viewer / host 三底色均为 `--bg0` 且两两相等、间隙 0、四类内容渲染与纸张投影 / 悬浮控件回归），并经用户本人真机验收通过。

## [0.3.6] — 2026-12-14

> 版本号 `0.3.6` / `versionCode 157`。从 `0.3.5` 之后做的是**三阶段 dev 累积合并发布**：先收「三页 UI 统一 + 节拍器旋钮齿轮音」（`0.3.5-dev-ui-unify-dial-sound`），再做「木色 B1 双强调配色 + 三位置外壳统一 + 底栏线性图标」（`0.3.5-dev-theme-wood-b1-shell`），最后收口真机验收遗留的 F1–F7（`0.3.5-dev-theme-accept-fixes`）。以下按 `0.3.5 → 0.3.6` 的净变化归纳。
> 发布：tag `v0.3.6`，Release ID `480662018`，asset `GuitarShell-0.3.6.apk`（asset ID `875716758`），本地 `dist/GuitarShell-0.3.6.apk`（`5,224,932` 字节，SHA-256 `BF5AC7E0D4D31015C8F4E48160E264A865463B1444C330B4E00C2DD5A93AE945`）。上传走 Node fetch（`--use-system-ca` 走 Windows 证书库）一次成功，远端 digest 与本地一致。
> 验证：全量单测 **254 项**通过（66 个测试文件：gp-lite 引擎 65 + 根 `tests` 1；F6 记录的 253 为仅 gp-lite 口径），`npm run check` 通过（v0.3.6，46 个 JS 文件，SW 缓存一致）；浏览器回归 F6 全量 27 项矩阵 14 PASS / 13 FAIL，13 项 FAIL 经基线 worktree `01a1ad7` 复跑证实为预存测试脚本 / 规格债务（另立「浏览器回归债务清理」档 D1–D8，只建档不开工）；真机验收分三批 dev 包由用户本人完成——ui-unify 包 `1647/1713/1747`、wood-b1 包 `2125-6012562`、accept-fixes 包 `20261214-0022-79b4a5b`（F1–F5）与 `20261214-0106-cb827a3`（F7）；正式包按用户当轮指示「这次也不实机验证了，cb827a3 这一版验证过可以了」豁免真机复测，相对已验收 `cb827a3` dev 包仅 CHANGELOG / CURRENT_TASK 文档与版本号 / BUILD_STAMP 差异、无功能代码改动；APK v1/v2 签名有效，证书 SHA-256 `CA6D27B2…15AC4E`（完整 `ca6d27b23e55e5009b6e27c3918ed08c87ce4ed2aec7fff65e3c2f461715ac4e`）与 0.3.5 一致。

**新增**

- 节拍器旋钮新增齿轮棘轮音效（`c73c9ea`，音量微调 `7f50475`）：拖动圆弧旋钮或点按 ± 时发出克制的金属齿轮声（3.6 kHz 带通噪声 + 金属泛音，复用单例 AudioContext/master，不新建上下文），仅在用户手势且 BPM 整数实际变化时触发、30 ms 节流，外部同步 / 变速 ramp 不响；节拍器设置弹层新增「旋钮音效」开关，默认开启、持久化、开启时试听一声，无震动，AudioContext 不可用时静默降级。

**修复**

- 节拍器与调音器底部「设置」按钮字体不一致、切换 Tab 时字体 / 基线跳变（`07739b0`）：根因是节拍器 `.bottom-settings` 未声明 `font-family`，命中 Chromium 对 `<button>` 的 UA 默认字体（Arial），而调音器按钮显式 `font-family:inherit`；补 `font-family:inherit; padding:0`、裸文本包 `<span>`、图标 14→15，两按钮 computed 字体 / 字重 / 字号 / 字距与文字包围盒像素级一致。
- 节拍器「开始 / 停止」按钮文字视觉左偏（`f92615d`）：旧实现无 flex、靠 UA 居中，手写空格叠加 `letter-spacing:5px` 的末字尾距使重心左移；改为 `inline-flex` 居中、文字包 `<span>` 并以 `margin-right:-5px` 抵消末字距，开始 / 停止两态墨迹中心与按钮中心偏差为 0，按钮宽度不跳。
- 调音器初始「0.0 Hz」读数左偏、小数点不对中轴（`cb827a3`）：`.freq-val` 把「数字 + 右侧 Hz 单位」当整体居中，右侧 Hz 挤占使数字左移，最短的「0.0」最明显；在 `#freqNum` 左侧加一个与右侧 Hz 同字号 / 字重 / 字距但 `visibility:hidden` 的隐形占位，形成「隐形 Hz｜数字｜真实 Hz」三栏对称，配合等宽数字使小数点落在屏幕中轴，多位读数同步居中。
- 节拍器主界面底色偏浅、与其他 Tab 不一致（`b1a4f8e`）：宿主由 `linear-gradient(var(--bg1),var(--grad-end))` 提亮渐变改为平 `var(--bg0)`，与乐谱 / 记录 / 调音器宿主统一，信息栏仍为 `--surface-deep` 填充卡、靠底色差分层。
- 品牌 logo 浅色模式随主题变色（`baf888c`，dev 内部反复、相对 v0.3.5 净变化为零）：木色配色档一度把 `--brand-*` 接入 B1 token，本档将深 / 浅品牌色回退到 v0.3.5 固定值（深 `#131216/#B0763F/#FBEACE`、浅 `#FFFFFF/#A46B40/#FBEACE`），并确立「品牌 logo 色不随主题 token 改」口径；最终外观与 v0.3.5 一致，故不计入 GitHub Release note 的净变化。

**变更**

- 全局主题切换为木色 B1 双强调配色（配色专项 `0.3.5-dev-theme-wood-b1-shell` 任务 2）：深色「深夜琴房」纸底 `--bg0 #171108`、卡片 `--surface-deep #221809`、木铜金主色 `--primary #C98F4E`（on `#241705`）、蜂蜜金强调 `--accent #E8B96A`、文字 `#F7EBD2/#EBDFC6`；浅色「暖纸日光」米纸底 `--bg0 #F4F1EA`、近白卡 `--surface-deep #FBF8F1`、灰米描边 `--line-strong #CFC6B4`、玫瑰木棕主色 `--primary #5E4032`（on `#FFFDF9`）、金棕强调 `--accent #B07E35`；全套 `--*-rgb` 派生与 card-bg / mask / shadow / glow 同步。成功 / 危险语义色与调音器红色指针 `--tuner-needle` 保持原值，不被木色覆盖。
- 外壳三位置统一为木色纸底（配色专项任务 3）：顶栏 logo 栏、页面宿主、底部导航栏背景统一为 `--bg0`，消除通栏色块差；底栏恢复顶部 1px 细线作为唯一通栏分隔（顶栏维持无下边框）；调音器宿主渐变改平为纯色；乐谱库筛选栏并入纸底，搜索框与排序下拉在浅色 / 深色下均加 `--line-strong` 描边，解决浅色改色后控件边界不清。
- 底部导航升级为线性图标 + 文字 + 主色短杠（配色专项任务 4，A 版几何）：四个 Tab 各配一枚 21px 线性 SVG 图标（乐谱 / 节拍器 / 调音器 / 记录，1.8 描边、圆角线帽，风格统一），图标在上、11.5px 文字在下，选中态用标题色加粗 800，下方 22×3 圆角主色短杠绝对定位、贴近底栏下缘；底栏底部内边距增至 13px 给短杠留位，保留安全区适配、44px 热区外扩与阅读全屏 / 播放页隐藏逻辑。
- 谱面播放页纸色与强调色接入木色 B1 主题（配色专项任务 6）：深色谱纸由暖黑 `#171411` 调整为与全局 `--score-paper` 同源的暖棕黑 `#1C1409`（略亮于页面底 `#171108`，谱纸层次更清楚），深色谱面强调（播放头、当前行、导航记号等）由旧铜金 `#D99E6A` 统一为 B1 蜂蜜金 `#E8B96A`，与播放页动态播放头同源、无色差；浅色谱纸维持纯白 `#FFFFFF` 浮于米纸底，浅色强调沿用 2026-12-08 确定的砖红 `#C8562A`（播放页浅色例外，与谱面渲染同源），五线 / 音符整体配色与渲染算法不动。
- 原生壳系统栏与启动屏接入木色 B1 主题（配色专项任务 5）：Android 状态栏 / 导航栏底色与启动屏 WebView 背景由旧暖黑 / 米白（#181512 / #F8F2E8）统一为 B1 纸底（深 #171108 / 浅 #F4F1EA），浅底深图标、深底浅图标；冷启动 starting window 同步为深纸底 #171108（默认深色），启动屏 splash.html 深 / 浅背景层同步 B1 bg0 / bg1，蜗牛轨道等品牌动画色与几何保留，冷启动到主界面底色连贯、无明显色差台阶。
- 记录页「练习趋势 / 记录练习 / 练习列表」改为卡片化布局（`74b215c`，A2 方案）：趋势与记录表单改为 bg0 上的 raised 卡片（左右 16、圆角 14、1px 描边、48 高折叠头），去掉通栏 `border-bottom`；练习列表保留统一小标题 + 独立 `.log-card` 小卡流（不做卡中卡），模块间距统一 12，logo 栏与首卡留 12 呼吸；折叠 / 展开、分享、筛选、日历 / 趋势双视图、日期下钻、删除等交互不回退。
- 节拍器 / 调音器 / 记录三页描边与分隔线统一（`157e4c6`、`7e5a38f`）：填充控件默认不叠描边、选中 / 聚焦才显示主色边（深色主题去冗余边、浅色保留必要边界，底部暖边保留），误用的 `--scroll` 线色归并到 `--line-strong`；删除 `.app-header` 通栏下边框与 `tab-reader` 机制，四个 Tab 顶栏统一无分隔线，层次靠底色差与卡片描边区分。
- 调音器「设置」按钮下沉到左下角、与节拍器同规格对齐（`7a056a3`）：调音器容器左右内边距 20→16，设置键移出 `.action-row` 单独沉底（x16、72×44、圆角 14、暖边 + raised 填充），「开始调音」主按钮保留在原 action-row 居中位置不动。
- 正式壳隐藏顶部版本胶囊（`2a7f4c6`）：`isNativeShell() && !isDev` 时隐藏 `#appVersion` 并跳过静默线上版本检查，开发壳（`BUILD_STAMP` 非空）、网页与 WinPC 浏览器仍显示构建号 / 版本；关于页版本行不变。
- 设置 → 外观主题色板改为胶囊状双色（`7cdaf3f`）：由旧四段方块改为高 36、全圆角的两段胶囊，仅保留背景 `--bg0` 与主色 `--primary`（去掉低频出现的成功绿等多余色块），保留 `--line-strong` 描边区分浅色背景段；旧 palette 5 个文件整体存档到 `docs/Standard/palette/archive-v0.3.5-legacy/`，根目录 palette HTML 仅换 B1 色值、版式不动并重导 PNG（本地 docs，不入库）。
- 乐谱库顶部筛选标签由椭圆胶囊改为扁条胶囊（`64210ed`）：视觉高 32、字号 13、`padding:0 15px`、两端全弧 999（扁后呈条状而非椭圆），`::before` 伪元素把触控热区上下外扩到约 44，标签行高 44 与「管理」钮中心对齐；仅改顶部筛选标签，谱卡角标与标签弹层不动。

## [0.3.5] — 2026-12-12

> 版本号 `0.3.5` / `versionCode 156`。从 `0.3.4` 之后做的是**谱面播放与外壳 UI 的小步收尾**：播放顺序（反复 + To Coda）、双轨跟随与调弦标注、BPM 步进与节拍器调度、主 Tab 移到底部，以及顶栏 / 谱纸 / 细线 / 底栏居中几轮真机 UI 收口。以下按 `0.3.4 → 0.3.5` 的净变化归纳。
> 发布：tag `v0.3.5`，Release ID `479598492`，asset `GuitarShell-0.3.5.apk`（asset ID `870701705`），本地 `dist/GuitarShell-0.3.5.apk`（`5,219,566` 字节，SHA-256 `D5CE0DFF6C21BB2027CCA79C2402AC58F70395E5F9714669D0B877A283DB6350`）。上传走 `HttpClient` + `StreamContent` 流式，一次成功，远端 digest 与本地一致。
> 验证：全量单测 **253 项**通过（新增 To Coda 落在反复段内用例），`npm run check` 通过（v0.3.5，46 个 JS 文件，SW 缓存一致）；真机验收分三批 dev 包由用户本人完成——A–E 包 `2152-3ac5ae5`、F1/F2 包 `2258-32ba0fb`、F3 包 `2323-18b22b9`（F3 于 2026-12-12 确认）；正式包按用户当轮指示「这次我也不实测了，可以直接发布」豁免真机复测，相对已验收 F3 dev 包（`18b22b9`）仅 CHANGELOG / CURRENT_TASK 文档与版本号 / BUILD_STAMP 差异、无功能代码改动；APK v1/v2 签名有效，证书 SHA-256 `CA6D27B2…15AC4E` 与既有 release 证书一致。

**新增**

- 播放页顶栏常驻调弦标记：特殊调弦除在轨首标注一次外，顶栏 meta 行常驻调弦 chip（排在 meta 最前），滚动到谱面中段仍能确认调弦。

**修复**

- 带反复与 To Coda 的谱整段漏播、部分小节点不动：To Coda 落在反复段内时改为「最后一次经过才跳尾段」（判据用展开顺序里这之后是否还有同小节，不依赖 `jumped`），`雨下一整晚.gp` 播放顺序由 36 步变为 84 步（1–68 + 21–34 第二遍 + 69–70），35–68 全部进入播放顺序且可点；点击不在播放顺序内的小节给状态提示，不再静默。
- 特殊调弦在每行重复标注、挤占行高：改为每轨只在首行标一次（双轨 A / B 各一次），第 2 行起回收约 14 px 行高。
- 双轨播放时 B 轨底部符尾被裁、当前行不在视口中部：改为「A 行 + B 行」整对可见并按整对居中跟随（当前行落在视口约 45%–55%），滚动一次到位、不加过渡动画，开头 / 结尾不强行居中。
- BPM 的 −/+ 按钮随位数变化、「原速」出现 / 消失而漂移：BPM 文本定宽 50 px + 等宽数字，「原速」改 `visibility` 常驻占位（宽 26 px），连续点击两键屏幕坐标位移为 0。
- 播放中开关节拍器会打断演奏：节拍器 click 从主排程拆为独立 `AudioScheduler`，音符排程 `click:false`；开关只重建 click（当前 tick 接回，count-in 挂在正式开播时刻），不暂停、位置连续，变拍号与逐步加速的下一遍速度同步到 click。
- 播放页谱纸周边一圈对比色底框（浅色主题下像一圈阴影）：窗口化渲染时白纸 rect 未铺满 viewer 露出 `--viewer` 底色（顶部 `padTop=8`、右侧 `width-2`，滚动中段同样露出）；播放页 viewer 改用与 `tab-render-svg.js` `THEMES.surface` 同源的 `--score-paper`（深 `#171411` / 浅 `#FFFFFF`），全局 `--viewer` 不动（主 App GTM 阅读器仍用）。

**变更**

- 主导航由顶部移到屏幕底部：乐谱 / 节拍器 / 调音器 / 记录四个 Tab 固定在底栏，去边框 / 去填充 / 去胶囊，默认 14/500 muted、选中 14/700 heading 并在文字下方显示 16×2 主色短横；文字与短横作为整体在按钮内垂直居中（短横常驻隐形槽位，切换时文字不跳）；进入阅读全屏或 GP-lite 播放页时底栏自动隐藏、返回恢复，不占空占位；热区由 `::after inset:-4px 0` 外扩，不小于 44。
- 顶部品牌栏、原生状态栏与乐谱库筛选栏统一为 `--surface-deep`（深 `#181512` / 浅 `#F8F2E8`），三段连成一条微微抬起的顶栏；移除 `html,body` 顶部 primary 暖色光晕；筛选栏收紧（`padding 8px 12px 10px`、`gap 6`）、搜索栏整体上抬，把更多空间让给谱卡列表。
- 全局细线精简（方案 A）：设置齿轮去圆框改纯图标（hover 8% primary 浅底、44 px 热区不变）；搜索框 / 排序按钮去默认描边（保留 `surface-raised` 填充，`1px transparent` 占位防抖动，聚焦 / 展开才显 primary 边）；去掉筛选栏与列表间隔线、底栏顶部分隔线（靠 `surface-deep` 与 `bg0` 底色差分层）；谱卡 / 筛选胶囊 / 版本胶囊 / 封面占位 / 选中态描边保留（浅色下承担边界识别）；弹窗 / 底部面板 / 下拉菜单等浮层内部线不动。
- 播放页顶栏 `#topbar` 与原生状态栏统一 `--surface-deep`，负 margin 横向出血、顶部内边距条同色渐变补齐，620 px 与横屏断点（含挖孔补偿）同步；底栏底色与顶栏一致。

## [0.3.4] — 2026-12-12

> 版本号 `0.3.4` / `versionCode 155`。从 `0.3.3` 之后做的是**音频专项 `0.3.x` 的第五阶段 S5**：A7b 琶音延音 / A3 Let Ring / A4 Ghost 弱化，外加 A11 双轨双音色核对。**本轮音频专项到此收尾**（原 S6 已取消，A11 并入本档核对，不动代码）。以下按 `0.3.3 → 0.3.4` 的净变化归纳。
> 发布：tag `v0.3.4`，Release ID `479343529`，asset `GuitarShell-0.3.4.apk`（asset ID `869463739`），本地 `dist/GuitarShell-0.3.4.apk`（`5,213,706` 字节，SHA-256 `6ECFFEED894134958744486DA287F9578B29A94336C55AE0F044A925C73C0132`）。上传走 `HttpClient` + `StreamContent` 流式，一次成功。

**量现状（三份真实 `.gp` 谱面）**：琶音 3 处（5 音 1 处、6 音 2 处，步长 60 ms，旧口径每音各截 0.5 s，收尾是一条 0.5–0.8 s 的阶梯）；let_ring 2 处（70 BPM，一小节 3.429 s）；ghost 三份谱面 0 处。

**新增**

- 琶音共享尾巴：和弦内琶音不再逐音截 0.5 s，改取各音自然时值里最晚的落点作整串音的公共尾巴，尾巴按 ticks 存（`arpeggioTailTicks`），调速后重算。实测尾巴 2.4–2.667 s，五个 / 六个音同刻收。
- Ghost 音色层：`createSampledNote` 新增 `ghost` 入参，一级 1.5 kHz 低通（Q 0.7）+ 衰减缩到 60%，电平仍是 0.45。
- 试听台新增「延音（S5：A7b / A3 / A4）」组 6 卡（`a7b` / `a7b2` / `a3` / `a3b` / `a4` / `a4b`）。
- 单测 252 项（新增 `audio-s5.test.mjs` 7 项）。

**修复**

- 琶音像「分家的单音串」：原实现每个音各起一条采样、各自 0.5 s 截断；改为共享尾巴后听感是一个和弦在铺开。
- Let Ring 只改时值不改衰减形状：延音包络由「0.92 → 0.72 平台 + 末端 exp 到 0.0001」改为满电平指数衰减到 20%，收尾段再落到 5%（`RING_FLOOR` / `RING_TAIL`），`sustain` 分支与吉他循环段分支两处同时生效。
- Ghost 只是「小声音」：原来仅把 velocity 乘 0.45、音色不变，现在压低高频并缩短衰减。

**变更**

- 琶音尾巴上限单独常量 `ARPEGGIO_TAIL_MAX_SECONDS = 4`；扫弦（brush）保持 18 ms 步长 / 0.5 s 封顶不变。
- 播放页 `createNote` 把 `event.ghost` 透传给 tone 层。
- A11 双轨双音色核对结论：**按现状保留，代码不动**。四条全过 —— 两轨音色可辨、S/M/双轨互切不静音不串台、切音色暂停并保留播放位置、双库常驻 19.7 MB（最坏钢琴 + 电钢，预算 24）、复音仍按全局 12 音。

## [0.3.3] — 2026-12-12

> 版本号 `0.3.3` / `versionCode 154`。从 `0.3.2` 之后做的是**音频专项 `0.3.x` 的第四阶段 S4**：A8 击弦 / 勾弦 / 滑弦。以下按 `0.3.2 → 0.3.3` 的净变化归纳。
> 发布：tag `v0.3.3`，Release ID `479305381`，本地 `dist/GuitarShell-0.3.3.apk`（`5,211,237` 字节，SHA-256 `40E12FC95101775844A47FFDA18328EFD1B2296ACDD16B83273E044375C1BA97`）。**APK 首次上传时连接被远端中断，当时按既定口径跳过；事后补传成功，asset ID `869309531`，远端大小 `5,211,237` 字节与本地一致。**

**量现状（三份真实 `.gp` 谱面）**：滑弦 37 处（间隙 0.167 / 0.214 / 0.333 s，旧 glide 仅 20–33 ms = 间隙的 7%–11%，跨度 2–7 半音）；勾弦 11 处（间隙 0.143–0.167 s，硬切）；击弦 19 处（间隙 0.143–0.5 s，硬切）。

**新增**

- 连音落点机制：击 / 勾 / 滑到达目标音时另起一条目标音高的采样体（body），老音 50 ms 让位。此前只是把老采样的 `playbackRate` 拉快，采样能量已衰减，结果是「第二下没冲击力 / 滑弦像变调」。
- 滑弦补手指摩擦噪声（1700→2300 Hz 带通扫描，铺满整段 glide，峰值 0.09）与落点小音头（7 ms / 1100 Hz）。
- 滑弦跨度 ≥3 半音分段滑（每段约 1.5 半音，2 品 1 段、7 品 5 段）。

**修复**

- 滑弦听不出滑动：glide 由「间隙 × 10%（20–50 ms）」改为「间隙 × 75%（夹 50–260 ms）」，落点仍精确在目标拍；复测 glide 0.125–0.25 s（p50 0.161），落点误差 0 ms。
- 击弦第二下偏弱、与勾弦分不开：过渡压到 4 ms、噪声改 16 ms / 带通 1100 Hz / 峰值 0.32；勾弦保持 9 ms / 2000 Hz / 0.18 并带「切换前 20 ms 掉 25 音分」。
- 试听台滑弦卡只写 `glideSeconds` 未写 `mode` 会被当硬切（等于从未验到 glide）；`normalizeBends` 现在缺省按滑音处理，并加 `legato` 标记避免推弦误触发 body。

**变更**

- 落点力度关系：击弦 0.62 / 勾弦 0.45 / 滑弦 0.7（相对原音）。
- 试听台 A8 补五张卡（`a8h` / `a8p` / `a8s` / `a8s2` / `a8s4` 十六分间隙 / `a8s3` 大跨度），A 段统一改成「各拨一次」的真实对照。
- 单测 245 项（新增 `audio-s4.test.mjs` 6 项）。

## [0.3.2] — 2026-12-12

> 版本号 `0.3.2` / `versionCode 153`。从 `0.3.1` 之后做的是**音频专项 `0.3.x` 的第三阶段 S3**：装饰音被吞（结转）、A1 推弦、A2 揉弦、A12 非延音音包络。以下按 `0.3.1 → 0.3.2` 的净变化归纳。
> 发布：tag `v0.3.2`，Release ID `479265649`，asset `GuitarShell-0.3.2.apk`（asset ID `869142248`，`5,208,531` 字节，SHA-256 `C866FF2494D0E13A7D6F20745F7C28B1088CDF2E977156B8E2AC067E6B656694`）。

**新增**

- 推弦（A1）：预推弦 / 推高 / 释放三种口径分开。推高走 120–200 ms 指数滑音（`playbackRate` 指数斜坡），起点叠一记 9 ms、带通 1.1 kHz、峰值 0.13 的拨片噪声；预推弦起音就在目标音高、不补噪声；释放 100–180 ms 回落，经独立 `bendGain` 把音量压到 72%。循环换 tempo 时 glide 按当前速度重算。
- 揉弦（A2）：拨弦后 150 ms 起振、120 ms **线性**渐入，速率 5–6 Hz（默认 5.5）、深度 35–50 音分（默认 40）；每周期 ±0.22 Hz 速率漂移 + 0.66–0.94 Hz、深度×0.22 的慢速音分漫游；音量随同一条 LFO 起伏 ±1.5 dB，走独立 `vibGain` 不动音符包络。太短（放不下延迟 + 渐入 + 一个半周期）的音符不揉。
- 非延音音包络（A12）：改为满电平保持到收尾段、只在末尾 60–250 ms 收掉（`release = clamp(时长×0.28, 0.06, 0.25)`），衰减交给采样本身的自然衰减；`flatEnvelope: false` 保留老包络仅供试听台对照。
- 试听台同步补卡：A1 推弦 / 预推弦 + 释放两张，A2 四张（无 vs 有、5.0 vs 6.0 Hz、35 vs 50 音分、推弦到顶再揉），A12 三张（0.67 s 对照、0.67 s 上推弦、八音短音串）。

**修复**

- 双音 / 多音同刻的装饰音被吞：《世外桃源.gp》第 24 小节两个装饰音听不清。装饰音原先在 tie / legato 合并之后才处理，同弦 0→2 品击弦型的 `hopo_origin` 装饰音会被并进前一个音的 hammer，不再单独拨弦。改为在合并之前对带 `grace` 修饰的音先无条件发一次拨弦、末尾按 tick 稳定排序，全谱 10 处装饰音全部产出（此前 4/10）。
- 短音符上的推弦第二个音、揉弦后半段听不见：原先非延音音用一条 `1 → 0.0001` 的指数曲线铺满整个音符时长，与音长无关（25% 处 −20 dB、50% 处 −40 dB、75% 处 −60 dB），音符中途才出现的音必然被吃掉。
- 揉弦起振的「呲」声：渐入原用指数斜坡（0.0001 → 40 音分），前 90 ms 只有 1.6 音分、最后 20 ms 猛跳 31 音分，形成半音级音高台阶。改为线性渐入，并让 LFO 从零相位在起振点对齐启动。

**变更**

- 非延音音的衰减不再跟着音符时值走：单音有了延续感，短音串从「一粒一粒」变成连贯的一句；`cut` / palm mute / Ghost 的短包络不受影响（它们靠更短的时值收尾）。
- 推弦与揉弦可以共存：原先带推弦的音会直接把揉弦取消（`vibrato = null`），现在保留揉弦、起振推迟到「最后一处推弦滑音结束 + 60 ms」，推弦段内绝不叠揉弦。
- 试听台 A1 两张卡改用 `sustain` 长音，包络对照卡的 A 段改为显式老包络，避免默认值翻转后 A/B 关系反了。

## [0.3.1] — 2026-12-12

> 版本号 `0.3.1` / `versionCode 152`。从 `0.3.0` 之后做的是**音频专项 `0.3.x` 的第二阶段 S2**：A6 泛音、A5 震音、A10 装饰音三项技巧发声，以及泛音多音同时响的修复。以下按 `0.3.0 → 0.3.1` 的净变化归纳。
> 发布：tag `v0.3.1`，Release ID `479195559`，asset `GuitarShell-0.3.1.apk`（asset ID `868776602`，`5,204,367` 字节，SHA-256 `F743A7E3293CD5EE7D090EF4AB2B7AC0E4A8CF2C1A188D27F033C44FCD638C7A`）。

**新增**

- 泛音（A6）：自然泛音按谐波表算音高（12 品 +12、7 品 +19、5 品 +24、19 品 +31，另补 4 / 9 / 16 品的 +28 半音），不再落到同品普通音高；音色单独一路「隐形第 5 套」（不进音色面板），把 1–24 次泛音都铺出来，5–24 次振幅 0.12–0.36 撑「清脆」，高次按 0.55 倍/阶加快衰减，起音 1.0 ms，另叠 16 / 20 / 24 次的高频「叮」，衰减比普通音短 10%。人工泛音与 pinch 沿用该音色、音高按实际品位 + 八度。
- 震音（A5）：改为**同音重拨**——每个周期重新起一条 buffer 把同一个音再拨一次，四指轮转 p-a-m-i（拇指厚、无名指与食指薄），每下叠落指时间 ±2.5% 周期、力度 ±6%、音分 ±0.8 cent 的确定性随机量；主体留 0.55 垫底，周期按谱面 `period_ticks` 换算后乘 1.25（120 BPM 下 12.8 次/秒）。
- 装饰音（A10）：时长按 BPM 取三档（≤70 → 0.25 s、≥120 → 0.18 s、中间线性），符值只决定落点；装饰音事件不再带 `cut`。

**修复**

- 泛音「太闷」：初版近正弦 + 2/3 次分音听着不如原版，改为铺满 1–24 次并把 5–24 次抬到 0.12–0.36（2–6 kHz 占比 6.6% → 23.9%，80 ms 谱心 4.72×，强于木吉他的 3.44×）。
- 震音「像机关枪、每下都一样」：去掉两音交替（震音只发主音），从 buffer 12 ms 处起播跳过拨片瞬态，改用四指轮转 + 每下随机量，并把整体速度放慢 25%。
- 双音 / 和弦自然泛音「先后响」：泛音 buffer 原先在排程里同步渲染（单条 1.95 s 桌面 350–360 ms、手机更久），超出 100 ms 前视窗口后，同和弦后一个音的起播点已经过去、被推迟到下一拍。渲染改复数旋转逐样本乘加（单条 9–21 ms），并加 64 条 buffer 缓存 + 按下播放前按谱面预渲染；同一拍的多音现在同刻起播。

**变更**

- 泛音音高口径改动后，导入报告按新口径标注；表外品位的自然泛音退回同品普通音高并单列为降级项。
- 试听台同步：A5 卡「同音重拨 · 慢速」0.078 s / 16 次，A6 卡标注 1–24 次泛音、1.0 ms 起音、0.55 倍/阶、2–6 kHz 占 24%。

## [0.3.0] — 2026-12-12

> 版本号 `0.3.0` / `versionCode 151`。从 `0.2.9` 之后做的是**音频专项 `0.3.x` 的第一阶段 S1**：音频链路 L0（软膝压缩 + 小房间混响 + 复音归一 + 12 音上限）、去掉 0.5 s 全局截断（A7a）、四件乐器音色库（A0，离线预渲染）、音色面板迁移（A9）。以下按 `0.2.9 → 0.3.0` 的净变化归纳。
>
> 发布：tag `v0.3.0`，Release ID `478571469`，asset `GuitarShell-0.3.0.apk`（asset ID `866428026`，`5,196,554` 字节，SHA-256 `75A4D744F431D43B453A9C1A3126C70D00188412B78C35F98C2F090751EC403A`）。

**新增**

- 音频总线：`noteBus` 从「直连硬限幅」改为**软膝压缩**（threshold −12 dB、knee 6、ratio 4、attack 3 ms、release 120 ms）+ **小房间混响**（0.9 s 生成式 IR，干湿 85:15）+ 软削波上限 −1.00 dBFS；同一次起音的复音归一按「起音音数」算定即锁，另加 12 音复音上限与 20–40 ms release。
- 四件乐器音色（**离线预渲染**，纯 JS DSP 合成）：木吉他、电吉他、钢琴、电钢，各 3 档力度（pp / mf / ff）、按弦选源；首次切换约 250 ms 渲染完成，单套常驻 5.9–10.5 MB，切音色 300 ms 内出声。
- 节拍器 click 电平重新标定（普通 0.30 / 重拍 0.46），与单音齐平，不再需要压低音色来迁就 click。

**修复**

- 长音被压到 0.5 s：非延音音符改为按自身时值发声（到同弦下一音或小节末），保留 8 s 绝对上限；全音符、延音都能响完。
- 延音段「基频抖动」：循环长度改为**整数个基频周期**（钢琴 66.003 / 电钢 60.005 / 木吉他 63.002 / 电吉他 72.001 个）+ 稳态尾段，接缝跳变 ≤0.1× 样本步长。
- 电钢「第一个峰回落又弹起」：FM 载波在 `J0(index)` 过零处被抹掉，改为干基频 + 逐样本 `J0` 补偿，基频起伏收敛到 2 dB 内。
- 钢琴「像管风琴 / 炸」：慢衰减压到约 −2.9 dB/s、高次泛音更快衰、播放端按 `decayTau` 指数续衰，不再是一条平线。
- 木吉他「干瘪」（几乎只有基频）：补 2–5 次泛音与尾音，1–2 kHz 能量占比 0.2% → 1.3%、−6 dB 用时 0.35 → 0.45 s。
- 窄画布下密排小节的首列被压：改成整小节等比缩小（字号与扫弦箭头同比例，从 0.98 到 0.68 逐档试算取第一个塞得下的），列位保持均分；340 / 360 下 16 列小节的列距从「首距 10、其余 19」变为一律 17.3 / 17.0，393 不触发、观感不变。

**变更**

- **音色列表由 5 个占位音色换成 4 件乐器音色**：`tri` / `tri2` / `sawTri` 落到木吉他，`saw2` / `pick` 落到电吉他，旧偏好自动迁移并写回；默认木吉他。
- 稀疏长音小节判定由「列数 ≤ 2」放宽到「列数 ≤ 3」（同时要求单音时值 ≥ 小节容量的 50%），3 列的二分音符小节也独占一行。
- 技术行上限由 2 行放宽到 3 行；一列上的标记超过 3 个时先压字号与行距（字号下限 7.5），压到下限仍放不下的才按优先级丢弃。

## [0.2.9] — 2026-12-11

> 版本号 `0.2.9` / `versionCode 150`。从 `0.2.8` 之后做的是**六线谱排版专项 W1–W11**：扫弦谱行宽重构（一小节不再被拆成两行）、扫弦箭头几何与落点、连音弧与技术行分离、稀疏长音小节与全音符符干、装饰音击弦弧归属；另修掉 GP 谱返回时主界面 logo 闪烁与 PDF 拆分加载失败。以下按 `0.2.8 → 0.2.9` 的净变化归纳。
>
> 发布：tag `v0.2.9`，Release ID `478135667`，asset `GuitarShell-0.2.9.apk`（asset ID `865271658`，`5,177,180` 字节，SHA-256 `C76807DC83BBC896FA686359C8EC0EBAA428F73C678188DB66724FC5BF9F9E38`）。

**新增**

- 六线谱技术行：`PM` / `sl.` / `h` / `p` / `vib.` / `T` / `AH`·`NH`·`PH` 与推弦幅度等文字类标记统一上移到六线谱顶线上方，谱内部只保留必须指向弦位的形状；技术行按行数计入系统高度，不再压住品数字。
- 新增 16 分混合密度样谱 `test-beams-mixed.gtm` 与对应引擎用例，覆盖 16 分连梁、密排混排与双附点，作为本轮排版改动的共同回归样本。
- 打包链路新增静态自检：`build-player.mjs` / `build-editor.mjs` 引用的模块必须都有定义，两份单文件都必须含技术行模块，避免单文件在顶层解构拿到 `undefined` 导致整页停摆。

**修复**

- 扫弦谱把一小节拆成多行：废掉「52px/列估预算 + 全局降级成一小节一行」，改为按内容算列宽 + 行级装箱；一小节不再跨行，≤8 列小节每行 ≥2 个，16 列密集小节 1 个/行，列宽 ≥13px、紧邻列补 3px 呼吸缝。
- 从 GP 谱返回主界面时左上角 logo 闪一下（大谱更明显）：主界面品牌图标由 192 PNG 改为内联 SVG，深浅两版走 CSS 变量，切主题只换颜色不重绘。
- 扫弦箭头被推到左邻列音符上：箭头不再按列中点均分定位，改为贴本列数字（本列距 2dp、与左邻列 ≥6dp），列距大时也不会飘到左侧第一个音上。
- 连音弧右端被目标品数字挡住：弧与滑音线改为画在品数字之后，并放宽右端净距，勾弦 2-0、滑音线的弧尾完整可见。
- 稀疏长音小节被压成窄条：列数 ≤2 且含满小节时值的小节独占一行；整小节全音符不再画符干（此前看上去像四分音符）。
- 装饰音击弦弧挂到前一个音：单装饰音带 `hopo_origin` 时只画装饰音到主音的短弧，`h` 落在装饰音与主音之间，不再从更早的 0 拉长弧。
- 跨行延音线在源音贴行尾时起始半弧消失：端点按行尾内缩重算，判据放宽到 2dp，不再出现孤立的后半弧。
- PDF 拆分报 `pdf-lib.esm.min.js` 加载失败：服务层拆分后动态 `import` 相对路径少退一级，已改回 `js/lib/` 下的真实位置。

**变更**

- 扫弦箭头规格全行统一：杆宽 1.2、头 7×8、重音不再加粗；起止只由该拍实际发声音符决定，不铺满六线，单弦按 1.5 弦距兜底。
- 连音线口径：保留弧、被连到的右侧音符不打印数字，该音符列位仍按 tick 占位，不压缩间距；滑音保持原文案 + 曲线。
- 小节内列宽按时间比例分配、字形宽固定、13px 最小宽兜底，不要求跨小节一致；行尾剩余空白平均摊到小节间隙。
- 谱面样张与回归一律按真机宽度 `393dp` 渲染，窄画布（如 340）触发列位松弛后会出现「箭头全挤在第一列」的假象，不再作为判断依据。

## [0.2.8] — 2026-12-11

> 版本号 `0.2.8` / `versionCode 149`。从 `0.2.7` 之后完成三件 UI / 谱面专项：渐变主按钮去掉顶边深色细线（P1）、谱面告警移入「更多」底部（P2）、节奏符杠分组重写（P3），并在真机验收期修掉附点位置、密排品数字重叠、调音器整页空白、符尾层数判定四处连带问题。以下按 `0.2.7 → 0.2.8` 的净变化归纳。
>
> 发布：tag `v0.2.8`，Release ID `477776366`，asset `GuitarShell-0.2.8.apk`（asset ID `864125393`，`5,163,574` 字节，SHA-256 `E0C275642E43B67AA8075C80FE039D9525AC48FD9519464421BE30AF3FD41195`）。

**新增**

- 无新增功能。

**修复**

- 暖金渐变主按钮顶边有一道 1px 深色细线（浅色主题明显）：残留边框改 `border: 0`，原地被 1px 边框占掉的尺寸用内边距补回，按钮外观尺寸不变。涉及乐谱「导入」、播放、「节拍器开始」、「保存本次练习」、「备份到文件」、「上传备份」等 8 处。
- 谱面附点位置错误：改画在符干右侧、自身符梁上方；不再把附点当作品数旁的上标点，密排时也不会压在品数上。
- 密排小节里相邻品数字互相压字：按品数字实际宽度计算列间距，紧邻列之间补 3px 呼吸缝；判定音符横向位置由整格均分改为按列锚点分段插值。
- 节奏符杠分组不按拍：次级梁改为整段连成一根、组首组尾用短梁收口，遇到休止一律断开；复合拍（6/8、9/8、12/8）按三个八分音符一组；三连音跨拍组时仍连成一梁；符尾层数改按记谱时值判定（不再被三连音压缩后的实际时长带偏）。
- 调音器页整页空白（只剩顶栏与 Tab）：`js/components/tuner.js` 样式模板里的一处注释把模板字符串提前截断，组件注册失败；同时把工程语法门禁改为按 ES module 解析，这类错误以后会在提交前被拦下。

**变更**

- 谱面告警提示从谱面上方移到「更多」面板底部，不再挤占谱面高度；出现错误级问题时额外弹一次一次性提示，多条合并计数。
- 回归口径补充：涉及浅色按钮与谱面几何的改动，除 360×900 / deep 之外，加跑 360 / 390 浅色、横屏与 768 / 1280 宽网页。

## [0.2.7] — 2026-12-08

> 版本号 `0.2.7` / `versionCode 148`。从 `0.2.6` 之后完成 GP-lite 播放页 UI 规范统一（U0–U6）：外壳 token 对齐、触控热区与状态、面板弹层化、系统原生界面清零。以下按 `0.2.6 → 0.2.7` 的净变化归纳。
>
> 发布：tag `v0.2.7`，Release ID `473943081`，asset `GuitarShell-0.2.7.apk`（asset ID `851064292`，`5,156,565` 字节，SHA-256 `489A039338529EDDE250EAE943468C54ACAE95EB3CF5C841C7D23F68B5200F9C`）。

**新增**

- 无新增功能。

**修复**

- 播放页三处遗留缺陷：音轨选择器文字色引用不存在的 `var(--text)`；浅色主题辅助文字落在页面底色上对比度只有 4.09:1；360 宽下信息条最后一个 chip 被切掉半截，改为尾部渐隐加右留白。
- 播放页命中区不足：返回 / 更多、播放与「从头」、勾选项、BPM 步进、信息条 chip、面板关闭键统一补到 44 高，视觉尺寸不变。
- 暂停后「回到播放位置」在窄屏被压成竖排长条：控制条按钮不再参与压缩，暂停态状态块让位。

**变更**

- 播放页色板、字号、圆角、阴影改为使用 `css/layout.css` 的语义 token，页面不再自持 16 个写死色值；顶栏标题、返回与更多图标与阅读器同一套语法，文本字形与 emoji 图标换成内联 SVG；浅色主题强调色定为砖红，深色仍为暖金。
- 播放页系统原生控件全部换成页内自绘：音轨 A / B / 同屏与预备拍改分段按钮，变调夹与双轨每轨音色改锚定菜单，音色候选与循环起止改底部选择器（共 7 个 `<select>`）；6 个勾选项、2 处滑杆、4 个数字输入自绘，数字越界只在行内提示。不再出现系统下拉列表、系统校验气泡与数字 spinner。
- 「更多」与「双轨控制」改为带遮罩的底部弹层：标题 16、底部「完成」、下滑关闭，Esc 与 Android 返回键优先关面板 / 选择器。
- 播放控制条：播放按钮与「从头」同尺寸；全局控件补按下态与键盘焦点环，并支持 `prefers-reduced-motion`；「更多」面板底部说明行移除。

## [0.2.6] — 2026-12-06

> 版本号 `0.2.6` / `versionCode 147`。从 `0.2.5` 之后累积 GP 谱面可读性、文本谱时值、书架入口与横屏 / 宽屏布局收口；以下按 `0.2.5 → 0.2.6` 的净变化归纳。
>
> 发布：tag `v0.2.6`，Release ID `471326283`，asset `GuitarShell-0.2.6.apk`（asset ID `841578932`，`5,148,883` 字节，SHA-256 `8C3FC3337DA877D035E66D528789B391AB719FEECB9DC5E6AE1655BB7B3E3348`）。

**新增**

- 无新增功能。

**修复**

- GP 谱面小节序号与反复 / 导航标记避让（S1）：反复小节标记、`x2` / `x3`、D.S.、D.C.、Coda、Fine 与小节序号分区绘制；结尾房子编号与小节号不再重叠，变拍号右移到小节号之后。
- GP 小节内逻辑拍格与符杠分组（S2）：按拍号预置隐形拍格，`4/4` 四等分、`3/4` / `2/4` 按拍、`6/8` 按 `3+3` 分组；符杠按拍组连接，孤立八分 / 十六分补符尾。
- 文本六线谱时值：`parser.js` 的 `applyColumnSustainDurations()` 改为按源码横向槽位计算，每个音延续到下一个任意起音，最后一个音延续到小节末；数字之间没有起音的 `-` 就是延音。`test-8bars-arpeggio.gtm` 第 1/5 小节第一个音、第 2/6 小节最后一音为四分，第 2/6 小节第 4 音恢复八分，其余音全部八分。
- Android 横屏左侧白条（S5）：`MainActivity` 在 `super.onCreate()` 后调用 `WindowCompat.setDecorFitsSystemWindows(getWindow(), false)`，DecorView 不再按 `fitsSystemWindows` 自动内缩；横屏内容铺满。WebView 上下按系统栏高度整体让位，主界面与播放页顶栏在竖屏、横屏都保持在状态栏下方，左右仍只按挖孔局部避让，不再出现贯穿全高的空白带。

**变更**

- 书架卡片：移除 `.gtm` / `.cho` 卡片上的「源码 / 原谱」二级按钮及其点击打开逻辑，卡片本体仍直接进入练习页；避免标签误触打开原阅读器。
- Web 谱库宽度：删除 `.filter-bar` / `.shelf-view` 的 `max-width:1400px` 与 1200 以上固定六列，保留 `repeat(auto-fill, minmax(190px,1fr))` 与窄屏断点；宽屏按列数铺满，卡片大小感不变。
- 工程维护：GP 测试夹具从 `dist/` 归位到 `gp-lite/engine/tests/fixtures/gp/`；5 份自建合成谱入库，第三方真实样本与 `device-boundary/` 仅本地保留并在 `.gitignore` 排除；测试中的 `dist/gp-import-samples/...` 路径改为新夹具路径。
- 工程维护：新增 `npm run check:workspace` 并接入 `npm run check`；`dist` 只允许 APK / 7z 备份，测试文件禁止引用 `dist/`，违规时直接失败并列出路径。
- 工程维护：`docs/` 只保留 README 直接引用的 6 张截图，其余文档、素材与 `项目目录结构.txt` 加入 `.gitignore`，不再同步 `main` / `dev`。
- 工程维护：`check-workspace` 增加 Git 索引校验；`docs/` 只允许 6 张截图入库，`项目目录结构.txt` 禁止入库，误加时提交前直接失败。

## [0.2.5] — 2026-12-06

> 版本号 `0.2.5` / `versionCode 146`。从 `0.2.4` 之后累积 GP 导入 v3 的 M16–M20；双轨控制面板经用户真机验收通过后随本版发布。以下按 `0.2.4 → 0.2.5` 的净变化归纳，M18–M20 的内部迭代过程见验证记录。
>
> 发布：tag `v0.2.5`，Release ID `471050195`，asset `GuitarShell-0.2.5.apk`（asset ID `840269757`，`5,143,802` 字节，SHA-256 `2BC2798283AE712F2C44F418F0DC3B3506BA094B51873A9F55B2A0D02FB49C96`）。

**新增**

- GP 装饰音本音显示（M16）：`drawGraces()` 在斜线小音符左侧绘制装饰音本音品数；`BeforeBeat` / `OnBeat` 两种挂法都显示，同一主音前连续多个装饰音按谱面顺序逐个绘制，不再只画一个斜线。`grace-mark` 带 `data-grace-fret` / `data-grace-on-beat` / `data-grace-label-position` / `data-grace-index` / `data-grace-count`。
- GP 双轨控制面板（M20）：同屏音轨选择器后新增 `A/B 轨` 入口，点开底部「双轨控制」抽屉；A/B 两张轨卡集中轨名、调弦、`Capo`、小节数、44px 高的 `M 静音` / `S 独奏`、0–100 轨音量与每轨音色。轨音量是相对「更多」总音量的增益，播放中实时生效；轨音色独立覆盖全局音色，切换时暂停并保留 tick。`pairVolume` / `pairVoice` 与 `viewMode`、M/S 一起写入 `gpMeta`，重开恢复；旧记录缺字段时默认 100、跟随当前全局音色。静音 / 独奏操作集中在面板，谱面轨头只在有状态时显示不可点的 `M` / `S`。
- GP 双轨同屏（M19）：`layoutTabPair()` 让 A/B 两条 6 弦轨上下堆叠，按小节序号共用列宽与一条竖直播放线，短轨尾部补空小节；A 轨头在页顶、B 轨头紧贴 A 谱表下方，各自显示轨名、调弦与 `Capo`；播放页音轨选择器新增「同屏」，同屏默认两轨同时发声，支持每轨静音 / 独奏（`S` 优先于 `M`），隐藏全局变调夹并按每轨 `capo` 发声；单轨 / 同屏切换保留 tick，`viewMode` 与双轨 M/S 写入 `gpMeta`，重开恢复。
- GP 双轨导入与二选一播放（M18）：`parseGpif()` 自动采用前两条 6 弦非打击乐轨，也接受 `trackIndexes`；`makeScore()` 接受 `tracks`，轨 id 固定 `guitar-1` / `guitar-2`，`score.metadata` 写入 `track_count` / `track_ids` / `track_names` / `selected_track_id`。导入报告新增 `used_tracks` / `unused_tracks` 与逐轨原因；7 / 8 弦可跳过，整份只有 7 / 8 弦才拒绝。`tab-layout` / `tab-render-svg` / `tab-timeline` / `play-plan` / `audio-scheduler` 显式接收 `trackIndex`。播放页顶部新增 A/B 轨选择器，只显示、只播放当前轨；切轨保留 tick，播放中切轨停止并进入暂停；选择写入 `gpMeta.selectedTrackId`，重新打开恢复上次选择；B 轨按小节保持一行，首屏显示 `Capo N 品`。新增 `gpif-multitrack.test.mjs` 9 条，含真实双轨样本 A「音轨 1」/ B「Steel Guitar」、B 轨 261 个 `LetRing` 音符与 `capo 1` 断言。

**修复**

- GP 连续装饰音顺序与连音线（M16）：`gpif.js` 的 `graceNotesOf()` 改为按弦返回装饰音数组，并保留每个装饰音的 `HopoOrigin` / `HopoDestination`，连续多个 `GraceNotes` Beat 合并到同一主音，不再用后一个覆盖前一个；`audio-scheduler.js` 按顺序生成多个短音，`tab-layout.js` 的 `graceGapsOf()` 按装饰音数量加宽（多装饰音 `14 + 12 × n` dp），`tickToX()` 从行宽中扣除空隙，`xToTick()` 二分反查。修复 `一了白了.gp` 第 3 小节 `3-h-5-p-3` 只显示 `5` 的问题，现显示 `3`、`5` 两个装饰音，连音线只覆盖 `3→5` 与 `5→主音` 并标出 `h` / `p`，不再从 `0` 画到主音。

**变更**

- 无功能变更。

**测试**

- GP 和弦图 golden（M17）：`gpif-chord-diagram.test.mjs` 新增 1200 宽 golden 用例，使用 `fixtures/gp7-chord-diagrams.gpif` 断言 8 张图、C / Cm / D / Dm、`baseFret=5` 的 D / Dm、`data-source="gp"`、`5fr` 与横按胶囊，再与 `proto/snapshots/tab-gp-chord-diagram.svg` 逐字对比；快照读取按 CRLF → LF 归一化。

**验证**

- 2026-12-06 M20：GP 引擎全量 136/136 通过，`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）；`npm run build:gp-lite` 生成 `player.html` 529,999 字节、`editor.html` 393,708 字节。Edge 360×900 真实双轨样本覆盖入口 / 面板两卡 / 44px 按钮 / 无横向溢出 / 无 `data-pair-action`、默认 497 事件、A 音量 0 时轨总线增益 0 且不暂停、切音色暂停保留 tick、`gpMeta` 重开恢复与旧记录兼容；浅色 / deep 面板检查通过。dev APK `GuitarShell-dev-20261206-1651-7e97ca9.apk`（5,143,819 字节）已装真机 `ca14b16`，首页 `dev 1651`；助手自检同屏顶栏 `Key C major` 完整、面板两卡与关闭正常；用户本人真机验收通过，确认以该 dev 版作为 `0.2.5` 发布。

- 2026-12-06 M16 连续装饰音修正：`gpif-trill-grace.test.mjs` 新增同弦连续两个 `GraceNotes` 用例与真实 `一了白了.gp` 断言；GP 引擎全量 131/131 通过，`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。真实第 3 小节解析为装饰音 `[3,5]`，SVG 输出 `data-grace-count="2"` 的 `3`、`5` 两个 `grace-mark`；360 宽预览与放大图检查通过。

- 2026-12-06 M16 连音线 / H-P 修正：用户反馈 `0→3` 长弧、`5-p-3` 的 `p` 缺失、`h` 与下方 `3` 重叠。`gpif.js` 为装饰音保留 `hopo_origin` / `hopo_destination`；`tab-render-svg.js` 在多装饰音时抑制前一真实音到主音的长弧，改画 `3→5` 与 `5→主音` 两条 `grace-slur`，标 `h` / `p`，品数固定在斜线左侧，字母抬高避免碰字；`tab-layout.js` 多装饰音空隙改为 `14 + 12 × n` dp。`gpif-trill-grace.test.mjs` 增加两条短弧、`h` / `p` 文本和左侧品数断言；GP 引擎全量 131/131 通过，`npm run check` 通过。360 宽预览、放大图与 6 倍细节检查通过。

- 2026-12-06 dev 复验包：构建 `0.2.4-dev.20261206-1527`（versionCode 145，`adf5c10`，5,130,298 字节），安装到 `ca14b16` 并启动；真机复看待用户本人确认。

- 2026-12-06 M18 真机反馈修正：`gpif-multitrack.test.mjs` 新增真实 B 轨 33 个 system、每小节一段断言；真实双轨 Edge 探针通过，B 轨 `capo` 值 `1`、首屏显示 `Capo 1 品`、状态文案含 `Capo 1 品`、无 `NaN`；预览检查通过，B 轨已恢复一小节一行。

- 2026-12-06 dev 复验包：构建 `0.2.4-dev.20261206-1508`（versionCode 145，`0b9bb85`），安装到 `ca14b16` 并启动；真机抽查 B 轨 `Capo 1 品` 首屏可见、一小节一行。M16 样本 `一了白了.gp` 已推到 `/sdcard/Download/`，M16 真机复看仍待用户本人确认。

- 2026-12-06 M17：`gpif-chord-diagram.test.mjs` 6/6 通过；GP 引擎全量 120/120 通过；`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。只补测试与快照，未改和弦图渲染行为。

- 2026-12-06 M18：`gpif-multitrack.test.mjs` 9/9 通过；GP 引擎全量 129/129 通过；`npm run check` 通过（`v0.2.4`，46 个 JS 文件，SW 缓存一致）。Edge 360×900 探针覆盖合成与真实双轨导入、A/B 选择器、播放中切轨保留 tick、B 轨重排、单轨隐藏选择器、deep 主题与重新打开恢复 B；真实样本 `难忘的一天 尾奏solo 新修指法 练习.gp` 的 B 轨 33 小节、261 个音符全部 `LetRing`。预览通过。真机验收待做。

## [0.2.4] — 2026-12-04

> 版本号 `0.2.4` / `versionCode 145`。从 `0.2.3` 之后的 dev 累积；GP 导入 v2 M1–M15 收口，M13 / M14 / M15 已完成开发侧真机抽查，并经用户确认发布。

**新增**


- GP 导航（M14）：`gpif.js` 新增 `parseDirections()`，读取 `MasterBar/Directions` 的 `Target` / `Jump`，归一化 `fine` / `segno` / `segno_segno` / `coda` / `double_coda` 与 `da_capo` / `da_segno` / `da_segno_segno` / `da_coda` / `da_double_coda`，`DaCapoAlCoda` / `DaSegnoAlFine` 等组合拆成 `jump + al`。`navigationContext()` 决定 To Coda / Coda / DoubleCoda / Fine 落点，`applyDirections()` 在反复展开后的 `baseSteps` 上执行一次 D.S. / D.C. 回跳与一次 Coda 跳转；同一 `Coda` 出现两次时第一个作 To Coda、最后一个作尾段，`Coda` + `DoubleCoda` 并存时单 `Coda` 作 To Coda、`DoubleCoda` 作尾段。`tab-layout.js` 增加 `navRowHeight = 14` 的导航行，`tab-render-svg.js` 新增 `drawNavigationMarks()` 绘制 `Segno` / `Segno Ⅱ` / `Coda` / `Coda Ⅱ` / `Fine` / `D.C.` / `D.S.` / `D.S.S.` / `→Coda` / `→Coda Ⅱ`；报告新增 `structure.directions` 与“导航 N 处”摘要。新增 `gpif-directions.test.mjs` 9 条，覆盖 D.S. al Coda、D.C. al Fine、Da Coda、Coda + DoubleCoda、目标缺失 Warning 与真实样本。
- GP 和弦指法图保真（M13）：新增 `entryFromDiagram()`，GP `Diagram` 为 6 弦时优先按 `base_fret`、`Fret`、`Fingering` 转成谱面条目，缺失弦记 `-1`；`inferBarres()` 只在同一手指同品的多个落点跨度 ≥ 2 时补横按。`tab-render-svg.js` 把 `span.diagram` 传给 `resolveChordEntry()`，GP 图带 `data-source="gp"`，内置库 / 生成候选仍是回退。真实 18 份 `.gp` 共 89 张图：65 张与内置库相同、12 张不同、12 张原本无库、0 张超出四品窗口；`一了白了` 的 G、`没那么简单` 的 Bb / Csus2 / F/A、`诗人的眼泪` 的 Gmaj7 均保留 GP 原 Voicing。`gpif-chord-diagram.test.mjs` 扩到 5 条。
- GP 人工 / 复杂泛音：`model.js` 把 `fret.harmonic` 改为 `{ fret, type, hfret, midi, fallback }`，保留 `natural` / `artificial` / `pinch`；`gpif.js` 新增 `pitchMidiOf()` / `harmonicMidiOf()` / `harmonicOf()`，人工 / pinch 优先读 `ConcertPitch` / `TransposedPitch` 的实际音高，缺失时按 `openMidi + fret + 12` 兜底并标记 `fallback`；自然泛音继续按同品普通音高发声。`audio-scheduler.js` 覆盖实际 MIDI 并输出 `harmonic_type` / `harmonic_fallback`；`tab-render-svg.js` 对人工 / pinch 加 `AH`；报告改为 `natural_harmonic` / `artificial_harmonic_fallback`。`gpif-harmonic.test.mjs` 3 条覆盖解析、发声与 360 宽谱面。真实首轨 `Artificial` / `PinchHarmonic` 为 0，只用合成夹具验证。
- GP 震音 / 装饰音：`gpif.js` 新增 `trillOf()`，兼容 Note 直下 `<Trill>` 与 `Property name="Trill">`，节点文本按辅助音 MIDI 读、按本弦空弦换算品数，写 `modifier.trill`（周期 120 tick、最多 16 次）；新增 `graceNotesOf()` 读取 Beat 级 `<GraceNotes>BeforeBeat</GraceNotes>` / `OnBeat`，装饰音 Beat 不占小节时间，`BeforeBeat` 提前 60 tick、`OnBeat` 提前 30 tick，主音 tick 不被改写。`audio-scheduler.js` 生成主音前的 `cut` 短事件与 trill 交替计划；`tone-voices.js` 把 trill 转成主音 / 辅助音 `step` 硬切换，有 trill 时不叠 vibrato、有推弦时不叠 trill；`tab-render-svg.js` 画 `trill-mark`（`tr`）与 `grace-mark`（斜线小音符）；报告新增“震音”“装饰音”计数并移出降级。`gpif-trill-grace.test.mjs` 5 条覆盖解析、装饰音不占时值、trill 调度、360 宽渲染与音高切换。真实 `Grace` 首轨口径 6 份 35 处，`白色公路.gp` 首轨 18 处；`Trill` 真实样本仍为 0。
- GP Let Ring / Ghost：`gpif.js` 在 Note 与 Beat 两处读取 `LetRing`、`Ghost`，写入 `fret.let_ring` / `fret.ghost`，报告新增“Let Ring”“幽灵音”计数并移出降级。`audio-scheduler.js` 按同弦下一个起音或本小节末截断 Let Ring，不跨过下一次拨弦；幽灵音力度乘 `0.45`，仍正常发声。`tab-render-svg.js` 给幽灵音画品数左右括号，Let Ring 只体现为发声延长。`gpif-letring-ghost.test.mjs` 3 条覆盖延长 / 力度 / 二者叠加、报告和 360 宽渲染。
- GP 揉弦：`gpif.js` 同时读取 Note 与 Beat 上的普通 `Vibrato`，新增 `modifier.vibrato`（`strength` / `rate_hz` / `depth_cents`），`stats.vibrato` 与 `mapped` 的“揉弦”计数；`VibratoWTremBar` 仍保留在降级并改称“摇把颤音”，降级检测同时检查 Note 与 Beat。`audio-scheduler.js` 输出 `event.vibrato`，`tone-voices.js` 用 `5.5 Hz` LFO 调制 `detune`，`Slight` 32 音分、`Wide` 60 音分；`tab-render-svg.js` 画 `vibrato-mark` 波浪线。同一音与推弦冲突时推弦优先，不叠加 LFO。`gpif-vibrato.test.mjs` 4 条覆盖映射 / 降级、调度、360 宽渲染与推弦冲突。
- GP 推弦：`gpif.js` 同时解析 `Bend` 的 `BendPoint`（`BendOffset` 0–60、`BendValue` 按 1/4 音）和 GP8 简式 `Bended`（`BendOrigin*` / `BendDestination*` 按全音百分比）；新增 `modifier.bend`，`audio-scheduler.js` 生成 `step` / `glide` 推弦计划，`tab-render-svg.js` 画 `bend-mark` 箭头与音程文字；报告将推弦计入 `mapped.bend`，不再记为降级。真实样本 `guitarpro8__faulty.gp` 解析 98 小节、144 处推弦，360 宽谱面 144 个推弦标记、无 `NaN`；`gpif-bend.test.mjs` 4 条覆盖全音推弦、释放、预推弦与 GP8 简式结构。谱面与报告已完成；用户反馈音频不好，音频部分后续重做。
- GP 琶音：`gpif.js` 同时读 Beat 直下 `<Arpeggio>` 与旧式 `Property`，`kind.strum.technique` 区分扫弦 / 琶音并保留 `Up` / `Down`；音频按 `60 ms` 逐音展开、不套扫弦力度衰减；谱面画波浪箭头与箭头头部；导入报告新增“琶音”计数。`model.js`、`audio-scheduler.js`、`tab-render-svg.js`、`editor.html`、`player.html` 同步。新增 `gpif-arpeggio.test.mjs` 4 条；真实样本 `还是会寂寞.gp` 解析 63 小节、18 个琶音、0 扫弦。
- GP 和弦图解析：`parseChordDiagram()` 读取 `DiagramCollection` 的弦数、品数、`baseFret`、`Fret` 与 `Fingering`，支持 GP8 的 `Index` / `Middle` / `Ring` / `Pinky` 枚举指法与高把位；`chordEvents` 与 `measure.chords` 携带 `diagram`。新增 `gpif-chord-diagram.test.mjs` 3 条与真实 GP7 夹具 `gp7-chord-diagrams.gpif`，覆盖 C / Cm / D / Dm、`baseFret=5` 与时间跨度。
- GP 真实样本审计：新增 [docs/GP_REAL_COVERAGE-0.2.3.md](docs/GP_REAL_COVERAGE-0.2.3.md)，对 18 份真实曲谱 `6,610` 音符做四类计数与 7 项缺口逐项核对；混合 tuplet 与跨小节结尾有真实样本，其余 5 项书面豁免。补双附点、3/1 + 3/2 混合 tuplet、Slide `8/64/128` 结构守卫，不把合成样本冒充真实覆盖。

**修复**

- 谱面：和弦图与三连音同时出现时，`chordToStaffGap` 从 14 dp 增至 30 dp，三连音括号不再压住指法图。
- 谱面：休止符读取 `AugmentationDot`，附点时值继续计入 `duration`，并在休止符右侧绘制 `rest-dotted-mark`。
- GP 播放页返回按钮：`openGpLiteRecord()` 在 native 下补齐 `app=1`，与草稿入口共用 `appendNativeAppParam()`；GP 记录进入播放页后 `APP_MODE` 成立，左上角 `app-back` 恢复显示。GT 草稿入口保持 `draft=1&app=1`，非 native 不加 `app=1`。
- 三连音分组：`drawTuplets()` 改为每累计 `num` 个音收口一次，连续三连音不再合并成一条跨 6 个音的括号；17 bars 第 6 小节的 6 个三连音八分改为两条 `3`，第 10 小节连续三组也按组显示。新增 `tab-render-tuplet.test.mjs`。
- 嵌套反复：`buildGpPlayOrder()` 对每个 `|:` 收集到下一个 `|:` 之前的全部 `:|`，最后一个作外层、前面作共享起点内层；播放时递归展开内层，外层每遍先展开 body 再附对应结尾。17 bars 从旧的 20 步 / `37440` tick 修正为 24 步 / `45120` tick，外层 `[11–14]` 与内层 `[11–12]` 同时进入 `repeatBlocks`，第一遍落 m14、第二遍落 m15。新增 `gpif-nested-repeat.test.mjs`。
- 上下扫听感：`STRUM_STEP_SECONDS` 从 `12 ms` 调到 `18 ms`，新增 `STRUM_LEVEL_SWING = 0.1`，扫弦起手弦 `velocity` 约 `1.05`、收尾约 `0.95`；方向排序与 `offsetSeconds` 消费链保持原逻辑。`gpif-strum.test.mjs` 增加力度递减和调度器级起音断言，`gpif-accent.test.mjs`、`sheet-p3.test.mjs` 同步更新。

**变更**

- 无功能变更。

**验证**


- 2026-12-04：GitHub Release [`v0.2.4`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.4) 已发布，ID `469158360`；asset `GuitarShell-0.2.4.apk`，asset ID `832156056`，`5,119,533` 字节，digest `sha256:9ec759c5bd4c09f29caf2cd2a7b6ecaaaf2c7ce47e05a69da14a312b1ae91750`；tag 指向 `897e9d2`。正式包已安装到 Android 13 `ca14b16`，`versionName 0.2.4` / `versionCode 145`。
- 2026-12-04 M14：`gpif-directions.test.mjs` 9/9 通过；全量 `114/114` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。真实样本 `Shape of my heart.gp` 54 小节 / 93 步，m46 `D.S.` 回 m9、m32 `To Coda` 转 m47 `Coda Ⅱ`；`雨下一整晚.gp` 70 小节 / 36 步，m34 `DaCoda` 直接进 m69 `Coda`；`诗人的眼泪.gp` 38 小节 / 61 步，m38 `Fine` 只作记号。三份 `0` 条 `direction_*` Warning，360 宽预览无 `NaN`。dev 包 `dist/dev/GuitarShell-dev-20261204-1913-0c20ef5-dirty.apk`（`5,119,071` 字节，SHA-256 `D324CD52D1675B1ABA9C5F372B02897C84CDC708E29F225552D35B8AFA716229`）安装到 Android 13 `ca14b16`。`Shape of my heart` 第 9 小节 `Segno`、第 32 小节 `To Coda`、第 46 小节 `D.S.`、第 47 小节 `Coda Ⅱ` 可见；m46 播放后进度 `240.0 / 364.0 s` 回到 m9，m32 播放后 `336.5 / 364.0 s` 进入 m47。`雨下一整晚` m34 `→Coda` 可见，播放后 `104.6 / 108.0 s` 落到 m69。`诗人的眼泪` m38 `Fine` 可见，61 步未截断。三份无 `direction_*` Warning、无 `NaN`。
- 2026-12-04 M13：`gpif-chord-diagram.test.mjs` 5/5 通过；全量 `106/106` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。360 宽真实样本 `一了白了.gp` 预览、720 宽高把位 `没那么简单.gp` 预览均无 `NaN`；G / Em / Csus2 / F/A 等图带 `data-source="gp"`。M14 dev 包 `0.2.3-dev.20261204-1913` 安装到 Android 13 `ca14b16`。`一了白了` 4 小节 / 8 和弦，`F7M` / `Em` / `Am` / `G` / `F` / `G/B` 的 GP 图弦位与开弦 / 闷弦标记一致；`没那么简单` 12 小节 / 10 和弦，`F(no5)` / `C/E` / `Bb` / `F/G` / `Csus2 3fr` / `F/A 5fr` / `C7M` / `Dm/C` 逐小节可见，`3fr` / `5fr` 标签、横按条与按弦点正确，无 `NaN`。
- 2026-12-04 M12：`gpif-harmonic.test.mjs` 3/3 通过；全量单测 `104/104` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。合成样本 `m12-harmonic-test.gp` 1 小节 4 音符，`mapped 泛音 4`，`degraded` 为自然泛音 1 + 人工 / pinch 缺实际音高 1，事件 MIDI `[67, 73, 73, 90]`，360 宽 3 个 `AH`、无 `NaN`；真机 Info 显示“泛音 4、降级 2 类 / 2 项”，G 弦 12 品菱形无 `AH`、B 弦 2 品两处与高音 E 7 品菱形带 `AH`，播放 2.4 s 正常结束。真实 `白色公路.gp` 首轨 6 处自然泛音，Info 显示“泛音 6、降级 1 类 / 6 项：自然泛音按同品普通音高 6”，播放 2.0 / 171.4 s 正常；真实首轨人工 / pinch 为 0。dev 包 `dist/dev/GuitarShell-dev-20261204-1609-43901e2-dirty.apk`（`5,109,845` 字节，SHA-256 `F8BFAEE66154B67A5C4E3805A1E96CE483189BBA2AF29EEF04C7B498E102DF9D`）安装到 Android 13 `ca14b16`。
- 2026-12-04 M11：`gpif-trill-grace.test.mjs` 5/5 通过；全量单测 `100/100` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。合成样本 `m11-trill-grace-test.gp` 1 小节 3 音符，Info 显示“音符 3、震音 1、装饰音 1；降级 0 类 / 0 项”，第 1 小节高音 E 7 品上方 `tr`、B 弦 7 品左侧斜线小音符可见，播放 2.0 s 正常结束。真实 `白色公路.gp` 首轨 40 小节 454 音符、`装饰音 18`、`degraded` 仅自然泛音 6，360 宽 18 个 `grace-mark`、无 `NaN`；真机 Info 与解析一致，第 2 小节 D 弦 2 品左侧倚音斜线可见。dev 包 `dist/dev/GuitarShell-dev-20261204-1544-7cce39b-dirty.apk`（`5,106,250` 字节，SHA-256 `8429D921C61B5F31AE84E269EB2A723AB9E4A5D86A1AA7EF4414EC1C320D26A5`）安装到 Android 13 `ca14b16`；真实样本因导入器按内容哈希去重，使用附标记副本 `m11-white-road-v2.gp` 导入，乐谱内容不变。谱面 / 报告已确认；用户反馈震音没有震动感、装饰音谱面只显示主音未显示装饰音本音，两项转后续重做，不阻塞 M12。
- 2026-12-04 M10：`gpif-letring-ghost.test.mjs` 3/3 通过；全量单测 `96/96` 通过，`npm run check` 通过。真实样本 `白色公路.gp` 首轨 40 小节 472 音符，`Let Ring 2`、`degraded` 仅自然泛音 6（无 Let Ring），两处均延到小节末，360 宽无 `NaN`；`难忘的一天 尾奏solo 新修指法 练习.gp` 的 261 处 `LetRing` 位于第 2 轨，首轨读取口径下不计入 App 覆盖，`trackIndex: 1` 解析器校验为 261。合成样本 `m10-letring-ghost-test.gp` 2 小节 8 音符，`Let Ring 2 / 幽灵音 2`，第 1 小节 `(5)`、第 2 小节 `(7)` 括号可见。dev 包 `dist/dev/GuitarShell-dev-20261204-1522-8e077d0-dirty.apk`（`5,101,079` 字节，SHA-256 `EBDC9E5886CEB450A331379AAEF786E00839829E9D6B554CC846E3A6D840A653`）覆盖安装到 Android 13 `ca14b16`；真实样本 Info 显示“Let Ring 2”，合成样本 Info 显示“Let Ring 2 / 幽灵音 2”，播放 4.0 s 正常结束。用户反馈 Let Ring 延长时值正确但没有自然渐弱、Ghost 弱化不够明显，音频转后续重做。
- 2026-12-04 M9：`gpif-vibrato.test.mjs` 4/4 通过；全量单测 `92/92` 通过，`npm run check` 通过。合成样本 `m9-vibrato-test.gp` 2 小节 8 音符，普通揉弦 4、摇把颤音降级 1，360 宽 4 个 `vibrato-mark`、无 `NaN`；真实样本 `guitarpro8__faulty.gp` 98 小节，普通揉弦 0，`VibratoWTremBar` 22 处 Beat 属性覆盖 48 个音符，全部进入“摇把颤音”降级。dev 包 `dist/dev/GuitarShell-dev-20261204-1503-9b5fffe-dirty.apk`（`5,099,944` 字节，SHA-256 `95A614B50DF098F2628EB12D630FE7E11CD111FE4718638AFB7DFEA70F415A98`）覆盖安装到 Android 13 `ca14b16`；导入合成样本后 Info 显示“揉弦 4 / 摇把颤音 1”，第 1 小节首音、第 2 小节第 1/2/4 拍有波浪标记，第 2 小节第 3 拍摇把颤音无标记。用户反馈听不出揉弦与普通音的差别，音频转后续重做。
- 2026-12-04 M8：`gpif-bend.test.mjs` 4/4 通过；全量单测 `89/89` 通过，`npm run check` 通过。真实样本 `guitarpro8__faulty.gp` 的 144 处 `Bended` 全部进入 `mapped.bend`，`degraded` 仅剩 1 项技巧目标缺失；360 宽谱面 144 个 `bend-mark`、无 `NaN`。dev 包 `dist/dev/GuitarShell-dev-20261204-1438-59a9d0d-dirty.apk`（`5,098,001` 字节，SHA-256 `C9A9E3B51965C8DB03B4DEA79087AC6AA08D5DB4D3794B269CF7866614EA2811`）覆盖安装到 Android 13 `ca14b16`；打开 Marooned 后 Info 显示“推弦 144”，第 33 小节可见上推箭头与 `½` 音程文字。谱面 / 报告已确认；用户反馈推弦音频不好，音频待重做。
- 2026-12-04 M4：`gpif-strum.test.mjs` 4/4 通过，覆盖 18 ms 偏移、力度递减与调度器实际 `when`；全量单测 `75/75` 通过，`npm run check` 通过。dev 包 `dist/dev/GuitarShell-dev-20261204-1324-33e4e4b-dirty.apk`（`5,090,018` 字节，SHA-256 `E5356D4592652A8B382265474DC685A05984635976CA7B2B6695BE1DB629496D`）覆盖安装到 Android 13 `ca14b16`；17 bars 第 3–4 小节确认上下扫有方向差异，18 ms 速度合适，力度差略生硬但可接受。
- 2026-12-04 M3：`gpif-nested-repeat.test.mjs` 1/1 通过，断言 17 bars 完整 24 步顺序、总 tick `45120`、外层 `[11–14]` + 内层 `[11–12]`、m14 `[1]` / m15 `[2]`；全量单测 `74/74` 通过，`npm run check` 通过。dev 包 `dist/dev/GuitarShell-dev-20261204-1305-f27b7f0-dirty.apk`（`5,089,770` 字节，SHA-256 `843BBB5C2E7B847D93BE7CCA1C18FBC67FC21894FC94D2D974BC0E1D98C99FD4`）覆盖安装到 Android 13 `ca14b16`；播放页总时长 60.6 s，38.6 s 在 1 结尾 m14，41.6 s 回到 m11 第二遍。
- 2026-12-04 M2：`tab-render-tuplet.test.mjs` 1/1 通过；全量单测 `73/73` 通过，`npm run check` 通过（`v0.2.3`，46 个 JS 文件，SW 缓存一致）。dev 包 `dist/dev/GuitarShell-dev-20261204-1240-38948ce-dirty.apk`（`5,088,079` 字节，SHA-256 `16972130EF253D1D5F10604384C96A4D76D66302670C5D970350563208FA142B`）覆盖安装到 Android 13 `ca14b16`；17 bars 第 6 小节两条 `3` 括号，第 10 小节连续三组也按组显示。
- 2026-12-04 M1 真机：dev 包 `dist/dev/GuitarShell-dev-20261204-1229-efa384b.apk`（`5,087,903` 字节，SHA-256 `ED2720A895BFD62EAAE738549E8EE4E284F8296742D04646B903261935ADA5BB`）覆盖安装到 Android 13 `ca14b16`。从书架打开 `17 bars test.gp`，左上角 `← 返回` 可见并点击回到书架；GT 草稿 `八小节弹唱骨架` 左上角返回正常。无头 Edge 360×900 模拟 native 得到 `?app=1`、`body.app-mode` 成立；非 native 不带 `app=1` 且返回按钮隐藏。
- 2026-12-04 M5：`gpif-arpeggio.test.mjs` 4/4 通过；全量 `79/79`，`npm run check` 通过。dev 包 `dist/dev/GuitarShell-dev-20261204-1342-3d0fd41-dirty.apk` 安装到 Android 13 `ca14b16`；真实琶音谱导入报告“琶音 18 / 扫弦 0 / 875 音符”，第 6 小节波浪箭头正常，播放推进到 20 s / m6–m7。60 ms 听感待用户确认。
- 2026-12-04 M6：`gpif-chord-diagram.test.mjs` 3/3 通过；全量 `82/82`，`npm run check` 通过。真实 GP7 夹具解析出 C / Cm / D / Dm，C 的 `frets` / `fingers`、`start_tick 0` / `end_tick 480` 与 `baseFret=5` 均已断言。
- 2026-12-04 M7：全量 `85/85`，`npm run check` 通过；18 份真实样本 `0 Error`、`4 Warning`（均为既有 `voice_conflict`），四类合计已映射 `8,549` / 降级 `16` / 忽略 `7` / 不支持 `0`。`一了白了.gp` 与 `白色公路.gp` 360×900 渲染无 `NaN`，分别出现 12 个 tuplet 标记与 5 个结尾括号。

## [0.2.3] — 2026-12-03

> 版本号 `0.2.3` / `versionCode 144`。M2–M9 GP 导入累积；正式版隐藏 Info，17 bars 样本归档。

**新增**

- GP 技巧谱面映射：GPIF 的 `Tie`、`HopoOrigin` / `HopoDestination`、`Slide` 映射为现有 `kind.tie` 与 `modifier.hammer` / `pull` / `slide`，六线谱恢复延音弧、`h` / `p` 与滑音 `s`；`kind.tie` 支持弦号，`findTieSource()` 按弦过滤，和弦内同 tick 多弦 tie 不再报 `ambiguous`。`gpif-import.test.mjs` 9/9 通过；`白色公路` 360×900 与 Android 13 真机 `12-faulty`（Marooned）技巧显示复核通过。
- GP 技巧发声映射：播放层按 `tie -> legato -> tie` 发声链生成事件，tie 延长时值且目标音不重复拨弦，h/p 目标音不重新拨弦、在同一条振荡器上改音高，slide 从源音连续滑到目标音高；`model.js` 的 h/p/slide 支持显式 `target_tick` / `target_string`，`tone-voices.js` 支持 `bends`、8 秒长音与延音平台包络。新增 `audio-techniques.test.mjs` 6 条，全部 32 个测试入口通过，`npm run check` 通过；`白色公路` 360×900 实际播放无 console error，Android 13 `dev 1729` 播放 Marooned 的 m27 勾弦与后续滑音、延音路径无 WebAudio 异常。
- GP 扫弦映射：GPIF 的 Beat `Brush/Direction` 映射为 `kind.strum`，真实样本 `三套二节奏练习.gp` 解析出 32 个扫弦（16 下 / 16 上）；谱面画箭头，音频按方向以 12ms 展开且被扫弦覆盖的 note 不重复拨弦；`techStats` 增加扫弦计数。新增 `gpif-strum.test.mjs` 3 条。
- GP 歌词映射：GPIF 的 Beat 级 `<Lyrics><Line>` 写入 `measure.lyrics`，按 Beat `tick` / `duration` 对齐，`-` / `_` 延音延长前字；真实样本 `guitarpro8__lyrics-placement-below-tab.gp` 解析出 `A/B/C/D` 四拍，`techStats` 增加歌词计数并进入 `技巧映射` Info；无歌词谱不增加歌词行。新增 `gpif-lyrics.test.mjs` 3 条。
- GP 重音映射：普通音符 `<Accent>` 写 `modifier.accent`，扫弦拍首重音保留 `kind.strum.accent`；谱面普通音符画品数上方短横线，扫弦箭头加粗到 `4.2`；播放层重音 `velocity 1.25`、普通 `1`，`makeNote()` 把力度传给 `createToneNote()` 的 `level`；`techStats` 增加重音计数。真实样本 `三套二节奏练习.gp` 解析出 12 个重音扫弦。新增 `gpif-accent.test.mjs` 3 条。M9 修正：`Accent` 是位掩码，`0x01` 为断音、`0x04` / `0x08` 才是重音，`0x10` tenuto 不计重音。
- GP 记号收口：休止按 `duration` 画全 / 二分横块与四分 / 八分折线；`AugmentationDot` 与 `PrimaryTuplet` 写入 `modifier.dotted` / `tuplet` 并画附点与三连音括号；自然泛音显示菱形并按同品普通音高发声；`PalmMute` 写入 `fret.palm_muted`，画 `PM`、力度 0.55、时长上限 0.18s；`Staccato` 写入 `modifier.cut`，画品数上方小点、时长上限 0.12s；`Muted` 仍是 `x` 且静音。新增 `gpif-notation.test.mjs` 3 条，合成样本覆盖 3/4 与 6/8，真实 6/8 样本 `再见了 最爱的人.gp` 播放器 chip 与布局通过。
- GP 结尾 / 反复 / 双声部：`1 3` 多遍结尾、repeat count > 2 与跨小节结尾组统一进入 `metadata.play_order` 和 `report.structure`；repeat close 的 `count` 写入 `measure.repeat_count`，结尾组写回 `ending_start` / `ending_end` / `ending_label`，跨小节结尾画一条连续顶线，跨 system 续段不重复编号。双声部同弦冲突改为 `Warning · voice_conflict`，保留主声部、冲突声部不发声，并计入 `report.degraded`。新增 `gpif-repeat.test.mjs` 6 条。
- GP 滑音与循环边界：`Slide@Flags` 按位拆分为滑入（16 / 32）与滑出（1 / 2 / 4 / 8 / 64 / 128），滑入只在目标音写 `modifier.slideIn` 并画独立进入线，不再错误配对下一个音；`slide` 与 `slideIn` 分开计数，报告可见“滑音 11、滑入 6”。循环起点落在 tie 目标时，目标音独立起音，不再被循环外源音吞掉；循环加速后长音、bend 与 slide 按当前遍 tempo 重算，跨遍长音在循环边界截断。新增 `gpif-slide-loop.test.mjs` 7 条。
- GP 导入报告：`parseGpif()` 新增 `report`，统一给出轨号 / 轨名、6 弦调弦、capo、初始 BPM、初始拍号、小节数、原始音符数、首末发声 tick、反复结构，以及已映射 / 降级 / 忽略 / 不支持四类类型与数量；播放器 Info 改为 `Info · import_report`，原 `technique_map` 不再单独输出。`mapped` 与 `techStats` 对账，`degraded` 扫 note 级推弦、揉弦、`LetRing`、`Ghost`、`Tap`、`Slap`、`Pop`、`Trill`、`GraceNote`、泛音发声口径与技巧目标缺失，`ignored` 汇总变速 / 非采用轨，变拍号改由 `structure.timeSignatureChanges` 记录，`Muted` 死音与手掌闷音分开计数。新增 `gpif-import.test.mjs` 报告对账断言，`gpif-notation.test.mjs` 补合成样本报告字段。
- GP 重音位掩码 / 曲中变拍 / GP5 拒绝：`Accent` 按位拆分，`0x01` 断音写 `modifier.cut` 并画品数上方小点，`0x04` / `0x08` 才写 `modifier.accent`，`0x10` tenuto 不计重音；`measure.time_signature` 逐小节写入，`audio-scheduler` 按所在小节生成 click，`tab-render-svg` 在变化小节起点标注拍号，播放器 chip 显示“变拍 3/4、6/8”，`report.structure.timeSignatureChanges` 记录变化小节，`ignored` 不再包含变拍号；GP3–GP5 文件头允许 1 字节长度前缀，前 64 字节命中 `FICHIER GUITAR` 即返回 `gp_old_format`。新增 `gpif-meter.test.mjs` 2 条，扩充 `gpif-accent.test.mjs` 与 `gpif-import.test.mjs`。
- GP3–GP5 选择器可达性：`detectScoreFormat()` 的 `GP_EXTENSIONS` 增加 `gp3/gp4/gp5`，文件输入 `accept` 同步加入 `.gp3/.gp4/.gp5`；真实 `.gp5` 不再被当成未知格式、只弹“没有找到支持的格式”，而是进入 GP 分支并给出“检测到 GP3–GP5 旧格式”的专用提示。新增 `score-format.test.mjs` 2 条。

**变更**

- M8–M12 音频听感统一转专项：用户反馈 M8 推弦、M9 揉弦、M10 Let Ring / Ghost、M11 震音、M12 泛音均未达到听感要求；已汇总到 [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)（A1–A6），建议单独一版集中处理。第三批 M8–M12 已归档，音频问题不阻塞第四批 M13–M14。
- 播放器 Info 只对 dev 可见：正式构建隐藏 `Info` 诊断块，`Warning` / `Error` 仍保留；dev 构建通过播放器 `v` 中的 `-dev.` 或本地 `dev=1` 显示全部诊断。正式版不再把“变拍 / 结尾 / 导入报告”等调试信息堆在曲谱上方。
- 17 bars 样本整理：`gp-lite/17 bars test/` 移入 `gp-lite/samples/gp/17-bars-test/`，文件统一为 `17-bars-test.gp` / `.gpx` / `.gp5`；README 按 App 实际解析重写，明确第 16 小节为单声部、和弦列不生成和弦图、`.gp5` 只走拒绝路径；`gpif-import.test.mjs` 的真实 `.gp5` 路径同步。

**验证**

- dev 包 `dist/dev/GuitarShell-dev-20261203-1729-cc84f2a-dirty.apk`，`5,065,632` 字节，SHA-256 `0B2F45C8E1888147949307BF7039146D38869B08645E0135E9C445893E9A14F4`；`versionName 0.2.2-dev.20261203-1729` / `versionCode 143`，已覆盖安装到 Android 13 真机 `ca14b16`。
- 2026-12-03 GP 导入直接映射 M1：新增 `gpif-mapping.test.mjs` 4 条（休止 / 和弦跨度、附点 / 三连音、泛音 / 闷音、3/4 与 6/8），4/4 通过；全量 `node --test` 52/52，`npm run check` 通过（46 个 JS 文件）。矩阵确认附点 720、三连音 160、泛音 `note.fret.harmonic`、闷音 `note.fret.muted`；扫弦 / 歌词 / 重音 / 切音仍缺实现，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M2：`gpif-strum.test.mjs` 3/3 通过；全量 `node --test` 55/55，`npm run check` 通过（46 个 JS 文件）。真实样本 `三套二节奏练习.gp` 3 小节、99 音符、32 扫弦（16 下 / 16 上），`techStats.strum = 32`；360×900 页面可见箭头。歌词 / 重音 / 切音仍缺实现，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M3：`gpif-lyrics.test.mjs` 3/3 通过；全量 `node --test` 58/58，`npm run check` 通过（46 个 JS 文件）。真实样本 `guitarpro8__lyrics-placement-below-tab.gp` 1 小节 4 拍，歌词 `A/B/C/D` 对齐 `tick 0/480/960/1440`，`techStats.lyrics = 4`；360×900 播放器页面可见歌词行与“技巧映射：歌词 4”。重音 / 切音仍缺实现，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M4：`gpif-accent.test.mjs` 3/3 通过；全量 `node --test` 61/61，`npm run check` 通过（46 个 JS 文件）。真实样本 `三套二节奏练习.gp` 32 个扫弦、12 个重音扫弦，`techStats.accent = 12`；合成样本覆盖普通单音重音与扫弦拍内多弦只计一次；360×900 播放器页面可见加粗扫弦与“技巧映射：扫弦 32、重音 12”。切音仍缺实现，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M5：`gpif-notation.test.mjs` 3/3 通过；旧测试改为新行为断言后全量 `node --test` 64/64，`npm run check` 通过（46 个 JS 文件）。合成样本 `m5-notation.gp` 的 `techStats` 为休止 2、附点 1、三连音 3、泛音 1、手掌闷音 1、切音 1，360×900 页面可见全部记号；真实 `白色公路.gp` 泛音 >= 6，真实 `再见了 最爱的人.gp` 播放器 chip 为 `6/8`、2 小节、`total = 2880`、无 NaN。Note 级手掌闷音 / 切音与 3/4 目前只有合成样本，版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M6：`gpif-import.test.mjs` 报告对账 1 条 + `gpif-notation.test.mjs` 报告字段断言通过；全量 `node --test` **65/65 通过**，`npm run check` 通过（46 个 JS 文件）。真实 `Marooned` 报告为轨 1「David Gilmour」、98 小节、708 音符、发声 `17280–183360`、已映射 1176 / 降级 163 / 忽略 5 / 不支持 0；合成 `m5-notation.gp` 为 4 小节、17 音符、已映射 26 / 降级 1 / 忽略 2。360×900 报告页显示全文，无 NaN。版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M7：`gpif-repeat.test.mjs` 6/6 通过；全量 `node --test` **71/71 通过**，`npm run check` 通过（46 个 JS 文件），`npm run build:gp-lite` 重生成 `player.html` / `editor.html`。真实 `guitarpro7__repeat-close-alternate-endings.gp` 为 repeat count 4、`1 3` / `2` 两组结尾，`playOrder = [0,1,0,2,0,1,0,2,3,4]`，无 `ending_span` 不支持项；`白色公路.gp` 第一结尾 19–22 小节、第二结尾 23 小节，19–22 均带 `ending_start=18` / `ending_end=21`；`诗人的眼泪.gp` 第 1–4 小节冲突 1/2/2/1，共 6 个被覆盖音符，4 条 issue 均为 `Warning`，报告“降级 1 类 / 6 项”。360×900 预览无 NaN。版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M8：`gpif-slide-loop.test.mjs` 7/7 通过；全量 `node --test` **78/78 通过**，`npm run check` 通过（46 个 JS 文件），`npm run build:gp-lite` 重生成 `player.html` / `editor.html`。真实 `难忘的一天 尾奏solo 原速.gp` 为 33 小节、283 音符，`slide = 11`、`slideIn = 6`、`technique_target = 0`；`Marooned` 保持 `slide = 28`、`technique_target = 1`，`白色公路.gp` 保持 `slide = 12`。360×900 预览无 NaN。版本保持 `0.2.2` dev。
- 2026-12-03 GP 导入直接映射 M9：`gpif-accent.test.mjs` 4/4、`gpif-meter.test.mjs` 2/2、`gpif-import.test.mjs` 12/12、`score-format.test.mjs` 2/2；全量 `node --test` **85/85 通过**，`npm run check` 通过（v0.2.2，46 个 JS 文件），`npm run build:gp-lite` 重生成 `player.html` / `editor.html`。17 bars 为 `accent = 1`、`cut = 12`、`muted = 12`，第 4 小节 `accent = 0`；第 9 小节 3 个四分 click、第 10 小节 6 个八分 click、第 11 小节恢复 4 个四分 click；`report.ignored = []`，`timeSignatureChanges` 为第 9/10/11 小节；`.gp5` 返回 `gp_old_format`。360×900 预览无 NaN。
- 2026-12-03 M8/M9 真机批次（dev 2250，Android 13 `ca14b16`）：17 bars 导入成功，第 4 小节第 1、5 个八分为 `x`、第 3、7 个八分为切音点、无重音；第 9 小节 `3/4`、第 10 小节 `6/8`、第 11 小节 `4/4` 标签可见，第 10 小节按 3 组两音连梁显示 6/8；打开节拍器从第 9 小节播放到第 10/11 小节，拍号与分组一致。选择真实 `17-bars-test.gp5` 弹出“部分 GP 谱无法导入 / 检测到 GP3–GP5 旧格式”，专用拒绝路径确认可达。
- M9 dev 包 `dist/dev/GuitarShell-dev-20261203-2250-3617aca-dirty.apk`，`5,087,776` 字节，SHA-256 `81DC3A0BB7197F8DB6B3FCF0E1E617CEF3402FC86A39C2BCF0D99DD2B10A16EF`；`versionName 0.2.2-dev.20261203-2250` / `versionCode 143`，已覆盖安装到 Android 13 真机 `ca14b16`。文件名带 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`，构建内容为 `3617aca`。
- 2026-12-03 M9-E Info 收口：dev 包 `dist/dev/GuitarShell-dev-20261203-2322-4712abc-dirty.apk` 在 `ca14b16` 打开 17 bars，播放器顶部正常显示 5 条 Info（`time_change`、2 条 `ending`、`repeat_normalized`、`import_report`）；同一设备覆盖 `0.2.3` 正式包后 Info 区块消失，顶栏 `变拍 3/4、6/8`、`Key C major`、`17 小节` 保留，谱面视口从约 468px 恢复到更大高度。
- 2026-12-03：GitHub Release [`v0.2.3`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.3) 已发布，ID `467958889`；asset `GuitarShell-0.2.3.apk`，asset ID `827814439`，`5,087,947` 字节，digest `sha256:a9a6609295270466691281aeb3bd7bcc8af66a30edb4c19f16896bcc7d1a39cd`；tag 指向 `83b5ba2`。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2147-b4251c8-dirty.apk`，`5,084,791` 字节，SHA-256 `7DD92B86EBADF0E603997D7D847C9480C6900689DFC1FE7B83191E28D45019D9`；`versionName 0.2.2-dev.20261203-2147` / `versionCode 143`，已包含 M2–M8，尚未做本轮真机验收。文件名带 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`，构建内容为 `b4251c8`。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2048-e1a9fd5-dirty.apk`，`5,078,689` 字节，SHA-256 `16E6C704133C24626253AD395F3030D7B0166E1BF79F74BB23DA6BF5441F179A`；`versionName 0.2.2-dev.20261203-2048` / `versionCode 143`，已包含 M2–M6，尚未做本轮真机验收。文件名带 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`，构建内容为 `e1a9fd5`。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2116-02eab71-dirty.apk`，`5,081,365` 字节，SHA-256 `8CB8AA594A5B8D5F134B5EB8C336DF1E00970C5D40E0DFAA954A6026F9086BC7`；`versionName 0.2.2-dev.20261203-2116` / `versionCode 143`，已包含 M2–M7，尚未做本轮真机验收。文件名带 `-dirty` 来自未跟踪的 `gp-lite/17 bars test/`，构建内容为 `02eab71`。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-1949-f203d59.apk`，`versionName 0.2.2-dev.20261203-1949` / `versionCode 143`，已包含 M2 扫弦、M3 歌词、M4 重音；尚未做本轮真机验收。
- 统一 dev 包 `dist/dev/GuitarShell-dev-20261203-2022-1d7faf2.apk`，`5,074,520` 字节，SHA-256 `70D24AED0C75C43DF631CD39C1603C87DDCA824D77656120B613F024BB7E375C`；`versionName 0.2.2-dev.20261203-2022` / `versionCode 143`，已包含 M2–M5，尚未做本轮真机验收。

## [0.2.2] — 2026-12-03

> 版本号 `0.2.2` / `versionCode 143`。从 `0.2.1` 之后的 dev 累积；四项新增与两项修复均已在 dev 包真机验收，正式包最终复核按用户决定跳过。

## [Unreleased]

**新增**

- GP-lite 音符音量：更多面板新增「音量」滑杆，只控制音符 / 试听音符，不改变节拍器 click。`50%` 对齐旧版音符响度，默认 `75%`，`100%` 约 `+12 dB`，`0%` 静音；全局记忆，切谱不重置。浏览器探针 360×900 / deep 与真机听感复核通过。
- GTM 六线谱暗色：渲染器改用与播放器一致的暖黑 token（底色 `#171411`、谱面文字 `#EAE3D9`、弦线 `#5A5046`、强调 `#D99E6A`），覆盖背景、弦线、品数、和弦指法图、歌词、连音线、扫弦、循环高亮与播放头；播放页按 `gs_theme` 传入主题，切换主题时重绘当前可视窗口，浅色保持原样。浏览器探针 360×900 / deep 通过，浅色 / 暗色切换无残留蓝黑或白底。
- 阅读器自动全屏：图片、PDF、TXT / Markdown 点击进入即铺满 App 视口，隐藏 GuitarShell 标题栏与四 Tab，保留 Android 状态栏；顶栏常驻 44px，左侧返回、标题紧挨返回左对齐并省略，右侧三个点，更多菜单从顶栏下方展开。移除手动全屏按钮与 `F` 快捷键；`Esc` 非禅定直接回书架，禅定中先解锁；Android 返回不再经过“退出全屏”第二层。`gs_022` 在 360×900、360×800 与 320×800 浏览器回归通过，含长标题、禅定、返回与自动全屏断言。
- 内置示例谱：首次空库启动自动注入 5 份示例（GTM 八小节弹唱骨架、CHO 晨练和弦、TXT 小星星、两页和弦图 PDF、单页和弦图 PNG），统一 `示例` 标签与 `示例-` 前缀；按 `fileHash` 去重，播种中断后下次启动补齐，已有乐谱用户升级不塞入，删除后不自动补，清空本机数据后下次启动恢复。样谱进入备份 / 云同步 / 删除流程；构建复制 `samples/builtin`，Service Worker 预缓存 5 份资产。`gs_031` 360×900 首次启动、封面、PNG / PDF 自动全屏、去重、重播种与备份恢复路径通过，并完成真机首启与覆盖升级复核。

**修复**

- 禅定模式顶栏固定：进入禅定不再隐藏 44px 顶栏，标题、返回、更多保持原位，谱面与内容不再上移；返回可点并直接回书架，更多禁用，Android 系统返回 / 边缘滑动仍被禅定锁拦截。`gs_022` 360×900 / 360×800 通过，顶栏、内容位移、返回与禁用状态均有断言。
- GP-lite 音量滑杆焦点环：点按 / 拖动不再出现系统蓝色焦点框；Android WebView 的 tap highlight 置为透明，键盘 Tab 聚焦保留 `2px` 暖色 `--accent-soft` 细环。音量映射、持久化与节拍器隔离不变，探针 360×900 / deep 通过。

**验证**

- 统一 dev 包 `dist/dev/GuitarShell-dev-20261202-1601-add470b.apk`，`5,015,649` 字节，SHA-256 `6402F75BE7F64BD1E41A291EBFBCF95438D3EEDA3A83C39D303110229FAA1089`；`versionName 0.2.1-dev.20261202-1601` / `versionCode 142`，`adb install -r` 覆盖安装到真机 `ca14b16`（`23049RAD8C` / Android 13），A/B/C/D 关键路径通过。
- 禅定顶栏 / 音量焦点环 dev 包 `dist/dev/GuitarShell-dev-20261202-1652-b947351.apk`，`5,015,696` 字节，SHA-256 `50BD2F1BB1D7405F70DEF89015EFE60630CEC62DC513F9CFAF6F6D8F44B58D3B`；`versionName 0.2.1-dev.20261202-1652` / `versionCode 142`，已覆盖安装到真机 `ca14b16`；禅定通过，音量滑杆仍有短暂蓝色框。
- 音量 tap highlight 修复包 `dist/dev/GuitarShell-dev-20261202-1701-2f28f59.apk`，`5,015,741` 字节，SHA-256 `EFE317D19CB70AC3D5714472D277B2B5B7FF9A08DB21D5F80AF3853F2D2757D5`；`versionName 0.2.1-dev.20261202-1701` / `versionCode 142`，已覆盖安装到真机 `ca14b16`。
- 2026-12-02 真机复测通过：禅定顶栏、页面返回、系统边缘返回、更多禁用均符合；GP-lite 音量滑杆点按 / 拖动的蓝色框已消失。任务书归档到 `docs/archive/CURRENT_TASK-0.2.1-dev-reader-zen-volume.md`。
- 浏览器：`gs_022` 360×900、`gs_031` 360×900 通过；A 音量与 B 暗色探针 360×900 / deep 通过；`npm run check` 通过（45 个 JS 文件，SW 缓存与版本一致）。
- 2026-12-03 发版前 L2：`gs_022`、`gs_023`、`gs_018`、`gs_031` 在 360×900 / deep 通过；GP-lite 音量 / 暗色探针通过。
- 2026-12-03：GitHub Release [`v0.2.2`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.2) 已发布，ID `467301555`；asset `GuitarShell-0.2.2.apk`，asset ID `825737653`，`5,015,730` 字节，digest `sha256:1306af62615ebda12d91ef4865a24a744f79b8b16d0d83b01ad085b82ae3f6da`；tag 指向 `acfff8f4e431b589edcb73b40bf15c651d1e1110`。正式包最终真机复核按用户决定跳过。

## [0.2.1] — 2026-12-02

> 版本号 `0.2.1` / `versionCode 142`。从 `0.2.0` 之后的 dev 累积；GP-lite 练习交互 A–D 与练习连续性改动均已真机验收。

> GP-lite 实验与 V3 开发流水已移入 `docs/history/gp-lite/DEVLOG.md`（仅本地参考，不入库），本段只保留面向稳定版的变更。
> 本版包含 GP-lite 谱面禁选 / 从头播放 / 点击定位 / 编辑页语法帮助，以及横屏、补记、常亮、上次位置、循环与加速等练习连续性改动。

## [Unreleased]

**新增**

- GP-lite 谱面文字禁选：播放页 `#stage` 及其子节点禁用文字选择、长按呼出和拖动 / 右键菜单，避免练习时误选谱面；不影响编辑页、输入框、按钮和更多面板。
- GP-lite 从头播放：暂停且位置超过起点时，播放按钮右侧出现「从头」；循环开启时从循环起点开始，重走预备拍；普通「继续」仍从暂停位置恢复。
- GP-lite 点击谱面定位：循环未勾选时，单击 GTM 谱面按 `1/4` 拍吸附，单击 ChordPro 歌词或和弦按最近和弦起点定位；暂停只移动播放头，播放中继续播放；循环勾选时保留点小节选循环。
- GP-lite 编辑页语法帮助：源码面板标题行新增入口，内置 GTM / ChordPro 两段支持项、最小示例和常见错误；支持关闭按钮、遮罩点击与 Esc，断网可用，窄窗口不溢出。
- GP-lite 横屏练习：进入播放页后跟随系统旋转开放横屏，退出、切后台或返回主应用恢复竖屏；主应用仍锁竖屏。横屏下压缩顶部信息与播放控制，六线谱宽度上限从 760 放宽，长谱每行可容纳更多小节；不新增横屏按钮，不改 PWA manifest 的竖屏锁定。
- GP-lite 手动补记练习：播放器“更多”面板新增“记录本次练习”，只累计实际播放时长（暂停、切后台不计），播放满 1 分钟后可写入一条 `GP-lite · 曲名` 记录；每次页面会话最多一条，不自动记录、不合并同曲同日。记录先进入待同步队列，返回主应用后落库并刷新练习记录页。2026-12-02 用户真机验收通过。
- GP-lite 练习页常亮：页面可见时优先通过原生 `KeepAwake` 保持屏幕常亮，Web 端回退 Screen Wake Lock；切后台、退出练习页立即释放，回前台或从往返缓存恢复时重新申请。练习中暂停看谱、调手型也不熄屏，不新增开关。
- GP-lite 记住上次练习位置：按 `score:<scoreId>:<内容哈希>` 保存 `tick`、可视位置、BPM、变调夹、循环与加速配置；书架、阅读器与文件选择器统一传 `scoreId`，无 `scoreId` 时用内容哈希兜底。重新打开同一份谱恢复到上次 tick 并停在暂停态，不自动播放。
- GP-lite 点小节循环：循环开启后点谱面小节，第一次选中单节、第二次以两次点击为范围、第三次重新从单节开始；选中范围高亮，起止下拉保留用于精确调整。播放中改范围暂停并保留 tick。
- GP-lite 逐步加速：循环内按目标 BPM、步进和每 N 遍在循环边界升速，到目标后保持；关闭循环、改范围、手动改 BPM、停止都会退出加速并保留当前 BPM；重新打开恢复配置但不自动开始。

**修复**

- 无扩展名或 MIME 为 `application/octet-stream` 的文本谱导入：文件名 / 扩展名 / MIME 都不可靠时，读取前 8 KB 识别 GP-lite 六线谱与 ChordPro，分别补 `.gtm` / `.cho` 后入库；普通文本与二进制仍按原逻辑拒绝，不改 Android 系统文件选择器的 `BIN file` 文案。
- GP-lite 补记时间按点击时保存，不再被主应用落库时间覆盖。
- 循环边界回调按真实边界生效，不再因 lookahead 提前把播放头拉回循环起点，也避免把下一遍 BPM 记到当前遍。
- 加速到目标后暂停 / 继续不再把目标自动抬高；重新打开仍保留目标、步进与遍数配置。
- 关闭循环再开启保留原加速目标；只有用户主动勾选加速时才把不高于当前 BPM 的目标抬到可加速区间。
- 循环开启后，加速行的「每 __ 遍 + __」不再显示空白；空值回退到「每 2 遍 +5」，步进 / 遍数越界夹到 `1–20` / `1–8`。

**变更**

- 网页版 GP-lite 的 `gp-lite/player.html` / `editor.html` 未入库导致 404；生成页已提交，并刷新 Service Worker 缓存，`.cho` 可从书架正常进入练习。
- 文档目录重组：生效规范移入 `docs/Standard/`，旧 GP-lite 流水与制谱引擎资料归档到 `docs/history/`（仅本地参考，不入库）；根文档、目录树与链接同步更新。
- 服务层按功能域拆分：`js/services/` 的 28 个文件移入 `storage / audio / share / score / app / ui` 六个子目录，只改路径与 import，不改业务行为。

**验收**

- 统一 dev 包 `dist/dev/GuitarShell-dev-20261202-1423-54401f8.apk`，`4,878,720` 字节，SHA-256 `C7FD0171E22C5809725D766C015292060EB5397DB895303827880A61EA15CBBF`；`versionName 0.2.0-dev.20261202-1423` / `versionCode 141`，`adb install -r` 覆盖安装到真机 `ca14b16`（`23049RAD8C` / Android 13），顶栏显示 `dev 1423`。
- A 通过：ChordPro 歌词行与 GTM 六线谱区域各长按滑动 1.3 秒，均未出现文本选择手柄或系统选择菜单。
- B 通过：播放到 `2/2` 小节后暂停成功，显示「继续」「从头」「已暂停 1/2 小节」；点「从头」重新进入「预备拍 1/4」并从起点播放。实测暂停按钮有效命中在 `163,400` 附近，`163,367` / `150,360` 未触发，仅记录为坐标偏差。
- C 通过：ChordPro 播放中点击 `520,760` 定位到第 1 小节第 3 拍并暂停；GTM 暂停态点击第 6 小节定位到第 6 小节第 1 拍。循环勾选时点小节选循环的分支本轮未复测。
- D 通过：APK 的 `body.app-mode` 按设计隐藏编辑 / 打开入口，改在真机 Chrome 通过 `adb reverse` 打开编辑页；CDP 360 视口下 `innerWidth=360`、页面与正文 `scrollWidth` 分别为 `360` / `321`，弹层 `322×860.4`，卡网格单列 GTM 3 张 / ChordPro 3 张，无页面级横向溢出；关闭按钮、遮罩点击、Android 返回键均关闭并将焦点还给「语法帮助」；内容内联，无外部资源依赖。
- 测试结束，设备已停在书架；本地 HTTP 服务、`adb reverse` 与 CDP forward 已清理。D 的 APK WebView 入口不在本阶段范围。
- 正式版 `dist/GuitarShell-0.2.1.apk`，`4,879,021` 字节，SHA-256 `1FFE0A0CF7413B737B8F1B3871DFE6CE9171B65E8F04AA4EF39B967CA6A5B354`；`aapt` 校验 `com.guitarshell` / `0.2.1` / `142`，`apksigner` v1 / v2 校验通过；真机 `ca14b16` 覆盖安装后顶栏显示 `v0.2.1`，书架数据保留，恢复位置、播放 / 暂停、从头、点击定位、横屏与更多面板均复核通过。
- GitHub Release [`v0.2.1`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.1) 已发布，ID `465924291`；asset `GuitarShell-0.2.1.apk`，asset ID `821032555`，`4,879,021` 字节，digest `sha256:1ffe0a0cf7413b737b8f1b3871dfe6ce9171b65e8f04aa4ef39b967ca6a5b354`；tag 指向 `6efa0f56031038f89787c7e877bd5c728a4beb7c`。

## [0.2.0] — 2026-12-01

> 版本号 `0.2.0` / `versionCode 141`。GP-lite 从实验模块转为正式功能，以 `0.1.30` 用户可见状态为基线；不含 dev 中间态和内部迁移细节。

## [Unreleased]

**新增**

- GP-lite 全屏练习视图：书架中的 `.gtm` / `.cho` 卡片可直接进入，支持六线谱与和弦谱渲染、播放 / 暂停 / 继续、播放线、页面跟随、预备拍、节拍器和循环。
- 练习速度控制：BPM 30–240 可调，原速一键复位；提供音色切换与试听。
- `.gtm` 变调夹：0–7 品，只改变播放音高，不改谱面、和弦名和解析结果；`.cho` 不显示变调夹控件。
- 书架 `.gtm` 导入与 `GT` 角标；`.cho` 使用 `CHO` 角标。卡片保留「源码 / 原谱」二级按钮，可回到原阅读器。
- 桌面与 Web 端支持 ChordPro 编辑并保存 `.cho`；Android App 内只读。
- GP-lite 页面随正式包内置并纳入离线缓存，断网也能打开练习。
- Android 返回键优先回到书架。

**变更**

- `.cho` 卡片默认从原阅读器改为 GP-lite 练习视图，原谱入口保留为二级按钮。
- 阅读器顶栏收为「返回 / 标题 / 更多」，打卡、保存进度、书签和拆分收进「更多」。

- GitHub Release [`v0.2.0`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.0) 已发布，ID `464439176`；asset `GuitarShell-0.2.0.apk`，asset ID `816369103`，`4,857,060` 字节，digest `sha256:83594aa605588f2071ea6af22cbe4ada782c59ea701343be1634ec841b8bb7be`；tag 指向 `4a94c2d692d479a0f3c45596278dca6391c99852`。

## [0.1.30] — 2026-11-30

> 版本号 `0.1.30` / `versionCode 140`。从 `0.1.29` 后的 dev 累积；分享卡、字体、记录页、日历双视图与色板描边均已真机验证并发布。

## [Unreleased]

**新增**

- 日历支持日期下钻：点有记录的日期把练习列表筛到当天，列表头出现 `11月30日 ×` chip；再点同日或点 chip 清除，切换全部 / 近7天 / 近30天自动清日期；日期筛选不写入 `localStorage`。

**修复**

- 分享卡背景色板选中环修复：首个默认背景选中时，左侧 3px 选中描边被横向滚动容器裁切；色板内边距由 `4px 2px` 改为 `5px 6px`，左右各留出描边空间，颜色、选中逻辑与导出不变。

**变更**

- 分享卡第 5 套预设 `brass` 由「炭黑黄铜」替换为图片背景「蜗牛爬吉他」：固定 `42%` 压暗 + 统计区局部补暗、浅色文字，`brass` id 保留兼容旧选择；新增 `share-bg-snail-guitar.jpg` 并纳入 `www` 与离线缓存。
- 分享卡页脚：图片预设 `brass` 与两套自定义背景不再绘制线稿蜗牛；其余 5 套默认预设保留。页脚横线固定 `x=400 → 984`、长 584，不因蜗牛移除而移动或缩短。
- 展开 / 折叠 / 下拉箭头统一为内联 SVG chevron：记录页「练习趋势」「记录练习」、筛选下拉，以及全局设置四张折叠卡全部移除 `▸` / `▾` 文本三角；状态改用旋转过渡。
- 全局字体收口：清掉残留的 `9px`、`10.5px`、`11.5px` 与 `font-weight: 800`，按角色统一到 `11 / 10 / 700`；`scripts/check.mjs` 增加静态守卫；`12 / 13 / 15` 等历史字号仍按“触达即改”，不新增。
- 练习趋势拆成「趋势 / 日历」双视图：趋势保留柱状图和 TOP5；日历显示近 5 周 × 7 天，周一开头，顶部一 / 三 / 五、左侧月份，日期格 35–40px 可点；热力图不再与柱状图、TOP5 同屏堆叠。

**验收**

- `npm run check` 通过；`gs_023.py` 单组 `360×900 / deep` 171/171 通过，第 5 套 `photoBg=1`、六套背景画面互异；新增六套预设、两套自定义与回退预设的页脚蜗牛显隐断言；实际 Canvas 预览已更新为无页脚蜗牛版本。C 包真机验证通过。
- `gs_027.py` 单组 `360×900 / deep` 50/50 通过；`gs_028.py` 同组通过；新增「三处箭头均为线性 SVG」「设置折叠箭头均为线性 SVG」断言。C 包真机验证通过。
- 字体收口：`npm run check` 通过；`gs_027.py` 50/50、`gs_028.py`、`gs_026.py`、`gs_029.py` 在 `360×900 / deep` 通过；`gs_026.py` / `gs_029.py` 浅色同组通过；设置抽屉、阅读器、调音器人工查看无换行 / 截断 / 溢出。`gs_026.py` 的版本断言同步到 `v0.1.30`。C 包真机验证通过。
- 日历双视图：`gs_028.py` 新增「双视图默认趋势」「切到日历隐藏趋势图」「日历 5 周 × 7 天」「顶部标签对齐」「日历格可点尺寸」「切回趋势恢复图表」断言；`360×900 / deep`、浅色与 `320×900 / deep` 通过，360 宽日期格约 40px、320 宽 35px，35 格无横向溢出。D 包真机确认无误。
- 日历下钻：`gs_028.py` 新增当天筛选、日期 chip、`aria-pressed`、同日取消与时间范围清除日期断言；`360×900 / deep`、浅色与 `320×900 / deep` 通过；下钻后 3 条、清除后 6 条，chip 与选中格无挤压。D 包随双视图真机确认。
- 分享卡色板描边：`gs_023.py` 新增「选中描边不被色板裁切」断言；`360×900 / deep` 与 `320×900 / deep` 均 172/172 通过，首个默认色块左侧留白 6px、上下各 5px；360 / 320 人工查看选中环完整。2026-11-30 E 包真机确认无误。
- 正式版 `dist/GuitarShell-0.1.30.apk`，`4,719,753` 字节，SHA-256 `C7E1AA6B4867E56D9C6492A2C3820209C42C35733A0592A625C38C98F787F819`；`aapt` 校验 `com.guitarshell` / `0.1.30` / `140`，`apksigner` v1 / v2 校验通过；真机 `ca14b16` 覆盖安装后顶栏显示 `v0.1.30`，书架数据保留，分享卡预览与首个默认背景选中环复核完整。
- GitHub Release [`v0.1.30`](https://github.com/moanet/GuitarShell/releases/tag/v0.1.30) 已发布，ID `462993716`；asset `GuitarShell-0.1.30.apk`，asset ID `811463815`，`4,719,753` 字节，digest `sha256:c7e1aa6b4867e56d9c6492a2c3820209c42c35733a0592a625c38c98f787f819`；tag 指向 `30503d9b83333104d66afc7ba26068f50ef0b409`。

## [0.1.29] — 2026-11-29

> 版本号 `0.1.29` / `versionCode 139`。以 `0.1.28` 后的 dev 累积为内容；UI v1.2 三项、记录页收口、分享卡 D2 与预览修复、PDF 导入兜底均已完成真机验证。

## [Unreleased]

**新增**

- 练习记录页时间范围筛选：`全部 / 近7天 / 近30天`，应用内暖色浮层替代原生 `select`；只影响列表，累计统计与趋势仍按全部记录；筛选状态写入 `localStorage`。
- 练习记录页顺序调整：`练习趋势`置顶，`记录练习`与`练习列表`两个独立块相邻排列。

**修复**

- 分享卡预览框去掉 1px 深色描边与 `#241B15` 深色打底，画布由 `object-fit: contain` 改为 `fill`；修复浅色背景预览边缘露黑边/暗缝，裁切页黑底保留。
- PDF 导入格式识别兜底：文件名 / MIME 都无法识别时读取文件前 1KB 查找 `%PDF-`，修复 Android 超长文件名后缀被截断、MIME 为 `application/octet-stream` 时部分 PDF 无法导入；空文件名回退为“未命名乐谱”。

**变更**

- 分享卡片字号提升（D2）：顶部 logo 64、品牌 40、日期 38；正文标签 50、今日大数字 200、统计值 72 / 后缀 36、主练名 74、题记 40；统计块左移到 x=650 并重排基线，题记最大宽放宽到 860。
- 移除练习记录页卡片内联编辑与 `dbService.updateLog`；卡片正文不可点，单条记录只保留删除，删除沿用现有确认弹窗。
- UI v1.2 Tab 胶囊：字号 14/600，选中 14/700 + `--primary` 实心 + `--on-primary` 文字；去掉渐变与阴影，320 档 `padding: 9px 10px`。
- 调音器指针：红色 4px，`--tuner-needle` 取 `--danger`，调准转 `--success`；指针、中心刻度、调准音名、弦位选中光晕全部移除；仪表 80、频差条 52 不变。
- 调音器 Hz 读数：20/600 + 单位 11/400，`--txt` / `--muted`，tabular-nums；音分标签保持 10。
- 设计决策关闭：14/16 圆角不合并；调音器弦位试听 pulse 继续保留；节拍器 BPM 键盘 `adjustPan` 不修。
- Android 手机端固定竖屏：`MainActivity` 增加 `android:screenOrientation="portrait"`；不跟随系统自动旋转，平板/分屏不强制。
- 新增 `docs/Standard/SHARE_CARD_SPEC.md`：把 9:16 画布、D2 版式、六套预设与两套自定义背景、预览容器、保存 / 分享写成长期契约；UI 规范与 BRAND 互相链接。

**验收**

- `npm run check` 通过；`gs_030.py` 360/320 deep 通过；`gs_026.py` 360/320、deep/light 四组合通过。
- `gs_023.py` 单组 `360×900 / deep` 160/160 通过：分享卡尺寸、预览框无深色描边、画布铺满、D2 字号下的格言 26px / 860 宽、6 套背景、自定义背景、保存 / 分享 mock 全覆盖。
- `gs_028.py` 单组 `360×900 / deep` 通过（47 项）：趋势置顶与两独立块相邻、无原生 `select`、自定义浮层 14 圆角 / 44 行高 / 不溢出、筛选计数与持久化、点外部 / Escape 关闭、卡片正文不进入编辑也不写库、删除后筛选保持、趋势展开。
- `gs_022.py` 单组 `360×900 / deep` 通过；253 字符、无 `.pdf` 后缀、`application/octet-stream` 的 PDF 按文件头导入为 `PDF · 3 页`。
- UI v1.2 最终 dev 包 `GuitarShell-dev-20261129-0041-da26230-dirty.apk`，`4,484,413` 字节，SHA-256 `B2C73F46DE843EFDB95F97E4F5736A0A474881169030EAB9617270DF2AA749C4`；真机 360/320、浅/深复验通过。
- 本批记录页 dev 包 `GuitarShell-dev-20261129-1321-53251e6-dirty.apk`，`4,485,803` 字节，SHA-256 `F819BA8A25027184118BE04377F4462DBA74CFDD30488A3692152EB2FD8F1354`；真机 `ca14b16` 顺序 / 筛选浮层 / 无编辑 / 删除 / 趋势关键路径通过。
- D2 分享卡 dev 包 `GuitarShell-dev-20261129-1409-3bde4ba-dirty.apk`，`4,485,796` 字节，SHA-256 `29BE54D8F13A5A907E5ECD5E9DAF5DEB8AB7366DA5FE2F12D4172D55F299D2FC`；真机复核顶部 / 正文 / 曲名开关观感通过。
- 预览黑边修复 dev 包 `GuitarShell-dev-20261129-1421-b7b196e-dirty.apk`，`4,485,809` 字节，SHA-256 `B71B3C7AFE35715DC3EC896BB122E077BC94B68BBFFB7D42ED48F098FB989424`；真机逐套查看 6 套背景，浅橡木 / 亚麻纸 / 墨绿台呢 / 炭黑黄铜 / 午夜蓝均无黑边或暗缝。
- PDF 导入兜底 dev 包 `GuitarShell-dev-20261129-1449-71e319b-dirty.apk`，`4,486,473` 字节，SHA-256 `A4CBFF32564EE8E7B8783438F20B50EA86B83869B55172608631C23D2258A565`；真机 `ca14b16` 长名 PDF 导入正常，70–80 MB / 400–600 页 PDF 加载与渲染正常。
- 正式版 `dist/GuitarShell-0.1.29.apk`，`4,486,457` 字节，SHA-256 `D7B4278AF017E3DEA65037A7B75A43922AA50C7C74B5A7B7EFD86925DB05FE70`；`aapt` 校验 `com.guitarshell` / `0.1.29` / `139`，`apksigner` v1 / v2 校验通过；真机 `ca14b16` 安装后顶栏显示 `v0.1.29`，用户确认“没有问题”。
- GitHub Release [`v0.1.29`](https://github.com/moanet/GuitarShell/releases/tag/v0.1.29) 已发布，ID `462142196`；asset `GuitarShell-0.1.29.apk`，asset ID `807468527`，`4,486,457` 字节，digest `sha256:d7b4278af017e3dea65037a7b75a43922aa50c7c74b5a7b7efd86925db05fe70`。

## [0.1.28] — 2026-11-28

> 版本号 `0.1.28` / `versionCode 138`。UI 规范 `v1.1` 全站推广（U1–U5）；已完成三轮真机测试与两轮反馈修复，用户确认终稿后发布。

## [Unreleased]

**新增**

- 无新增功能；本版以 UI 统一、体验修复与发布收口为主。

**变更**

- 阅读器禅定模式：解锁长按时间由 1.5 秒缩短为 1 秒；进入禅定时自动全屏，解锁后恢复进入前的全屏状态。
- 节拍器主界面提示条去掉背景填充与边框，仅保留 42px 占位高度和提示文字，开关 Swing / 变速 / 倒计时时表盘不再跳动。
- 移除顶部品牌栏与关于页 Logo 的外层阴影，保留原有圆角与尺寸。
- UI 规范 `v1.1` 样板落地：节拍器主界面与设置面板统一字号、控件高度、双主题和 320/360 边界；有固定底部“完成”的上下文设置不再放头部 X。
- U1 调音器主体按 `v1.1` 收口：弦位 44 / 14、序号与音分 10、设置 14 / 700、A4 14；320 主按钮不小于 140×46，主按钮阴影统一。
- U2 乐谱书架按 `v1.1` 收口：筛选与页面边距 12，搜索 / 排序 / 标签 / 管理 44，卡片 14 / 12，封面 8，标题 14、辅助 11；桌面 ≥1400 保持 6 列。
- U3 练习记录按 `v1.1` 收口：统计 11 / 14、表单标题 14 / 摘要 11、输入 44、主按钮 46、列表头 14（含列表图标与 12px 安全区）、详情 11、删除 44；折叠 49，首屏 6 条完整可见，趋势与分享卡不回归。
- U4 阅读器按 `v1.1` 收口：五段工具栏总高 63→47，按钮 40 视觉 / 44 热区 / 12 / 18 / 11，徽标 10 / 700 / 14；迷你节拍器播放 36、步进 32、进度条关闭 22 视觉不变并补 44 热区，Toast 14 圆角。
- U5 全局外壳按 `v1.1` 收口：Tab 显式 16 / 可见 37.2，补 44 热区与焦点环；版本胶囊、设置按钮、抽屉关闭补 44 热区；抽屉折叠行 / 动作行热区 44，云同步输入 44；全局 Toast 14；头部保持两行、总高 91.2。
- 调音设置同步为固定头部 + 可滚动内容 + 底部完成，移除重复的头部 X；自定义调弦返回箭头和音高选择器 X 保留。

**修复**

- 修复节拍器 BPM 输入时表盘被键盘压缩：Android 软键盘模式由 `adjustResize` 改为 `adjustPan`，键盘弹出时表盘尺寸保持不变、BPM 输入保持可见；收起键盘后布局恢复。
- 修复阅读全屏按钮图标偏移：切换全屏时不再用 `⤢ / ⤡` 文本字符替换 SVG，改用 `maximize / minimize` 线性图标，并统一按钮内边距与行高。
- 修复 0.1.28 真机反馈：练习记录列表头增加 12px 固定安全区，列表前补线性图标并与上方标题左对齐，三处标题图标统一文字色。
- 修复 0.1.28 第二轮真机反馈：记录区三处标题统一为四字“记录练习 / 练习趋势 / 练习列表”，图标与文字起点均为 36px；趋势行分享按钮高度 44→32、上下各留 8px，并沿用 `--bg2` 行底色；移除趋势行触控后残留的 hover 底色，分享按钮与左侧文字始终同色；近 7 天 / 近 12 月分段按钮高度 44→30、字号 12。
- 修复 0.1.28 真机反馈：书架排序从原生 `<select>` 改为按钮下方应用内下拉（三项 44 高、当前项打勾、点外部/返回关闭）；去掉标签行 4px 底部留白，标签与管理垂直对齐。
- 修复 0.1.28 真机反馈：阅读器工具栏底色改为与阅读区一致，按钮 46→40 视觉高并保留 44 热区，工具栏总高 47；返回 / 打卡 / 存进度 / 书签统一主文字色，去掉“打卡”“拆分”特殊色。
- 修复 0.1.28 真机反馈：分享卡预览限制为 430px 高并保持 9:16，弹窗内容在 360×800 / 320×800 一屏内完整显示，导出仍为 1080×1920。

**发布**

- tag `v0.1.28` 指向 `b1158bf`；GitHub Release `461597757`；asset `GuitarShell-0.1.28.apk`，`4,484,172` 字节，SHA-256 `3483C121DB96F5850159CA047118D0E265C6E876685EBDF84A379B911167FFCA`。
- 任务书归档：UI 规范与 U1–U5 从 [CURRENT_TASK-0.1.27-ui-spec-v1.1.md](docs/archive/0.1.X/CURRENT_TASK-0.1.27-ui-spec-v1.1.md) 开始；dev 体验批次见 [CURRENT_TASK-0.1.27-dev-ui-batch.md](docs/archive/0.1.X/CURRENT_TASK-0.1.27-dev-ui-batch.md)。
- `main` 已推送；`dev` 已同步到发布收尾提交，下一轮从 `dev` 继续。

## [0.1.27] — 2026-11-28

> 版本号 `0.1.27` / `versionCode 137`。设置底部弹层与防误触、阅读全屏返回、9:16 分享卡与全局文字禁选；真机验收通过后发布。

## [Unreleased]

**新增**

- 分享卡改为固定 `1080×1920`（9:16）：页头保持原尺寸，今日时长、右侧统计、主练曲名与页脚按 1920 高度重新分配；页脚横线 `y=1660`、蜗牛贴线、题记 `y=1756`，底部保留约 `164px` 安全区。
- 自定义背景裁切框改为 9:16，确认后导出 `1080×1920` JPEG；六套预设的纹理与暗角随 `CARD_H` 延伸到 1920，1440 高度处无接缝。
- 阅读全屏新增独立 `reader-fullscreen` 返回层级：进入全屏时叠加在 `reader` 层之上，按返回先退全屏、乐谱保持打开；退出全屏、Esc、关闭乐谱都会同步注销该层，禅定 `zen-lock` 与弹窗仍优先拦截。
- 单页 PDF / 单张图片进入全屏后垂直居中：内容容器至少占满视口高度，最后一页去掉底部 `margin`；内容高于视口时容器自然增高，从顶部开始滚动，不裁掉谱面顶部。
- 调音器设置底部 sheet 支持下滑关闭：顶部把手与标题栏始终可拖；内容区仅在 `scrollTop === 0` 且向下拖时接管；阈值取面板高度 25% 与 `96px` 的较小值（最低 `48px`），未达阈值回弹；自定义调弦编辑页或预设下拉打开时禁用整页手势，返回键仍按原层级后退。
- 新增共用手势模块 `js/services/sheet-swipe.js`，同时处理触摸与鼠标 / 触控笔：触摸走 `touchstart / touchmove / touchend`，鼠标走 pointer 通道，触摸时跳过 pointer，避免同一手势执行两次。
- 节拍器设置从居中模态改为底部弹层：宽度 90%、桌面最大 `400px`（与调音器一致），高度上限动态算到拍点闪动模块上沿、顶部留 `6px`，CSS 兜底 `80dvh`；顶部圆角与安全区、顶部把手、固定标题栏与 `32px` 圆形关闭按钮，内容区独立滚动。
- Swing 增加独立启用开关 `swingEnabled`：默认关闭并禁用滑杆；首次勾选且数值为 0 时置 `25%`；取消勾选保留数值、引擎立即归 0，再勾选恢复原值；音频跟练进入时自动关闭启用但保留数值，跟练期间开关与滑杆禁用。

**修复**

- 旧版 3:4 自定义背景不再被横向拉伸：分享卡按图片原始比例 `cover` 居中裁切到 9:16，原图与 IndexedDB 存储键保持不变，用户在裁切页重新调整后才生成新图。
- 修复分享卡预览在 9:16 下被 flex 压缩、底部保存按钮被裁掉的问题：预览面板子项改为不收缩，内容自然撑高并在浮层内部滚动。
- 修复 320 宽下分享卡预览与裁切页横向溢出：`.mask` / `.sheet` / `.panel` 改为 `box-sizing:border-box`，面板宽度改用 `min(100%, …)` 计入内边距。
- 修复全屏安全区被内联 `padding: 20px 0` 覆盖的问题：非文本谱改用容器 CSS 统一控制内边距，进入全屏时顶部 / 底部改用 `env(safe-area-inset-*)`；文本谱仍保持自身零内边距版式。
- 倒计时预设与自定义分钟只修改分钟数，不再自动勾选“倒计时”；启用仅由复选框控制；已勾选且运行中改分钟仍重启计时。
- 修复设置弹层轻点被当成拖动、吞掉后续 `click` 的问题：按下后先进入 `pending`，移动超过 `6px` 才真正拖动；按钮、输入框、标签等交互元素不参与下滑手势。网页端调音器叉号与节拍器关闭按钮恢复可点。
- 修复手势状态残留：在已滚动内容区按下、未开始拖动时不再占用 `touchId`；`touchend` 无论是否产生拖动都会清理；异常中断后的新手势会主动复位；多指抬手时复位 `touchMulti`。

**变更**

- 分享卡不再提供 3:4：固定输出 `1080×1920`，不新增比例切换器；自定义背景上传后的自动中心裁切目标同步改为 9:16，背景画布高度由 `1440` 改为 `1920`。
- 单页居中仅对 `PDF 1 页` 与单张图片生效；文本谱、多页 PDF 不进入居中状态，多页仍从顶部起排、页间距保持 `15px`。
- 全局界面文字默认不可选中：`html / body` 与 8 个组件的 Shadow DOM 统一 `user-select:none`、`-webkit-touch-callout:none`，拖动或长按不再误选页面文字；`input / textarea / select / contenteditable` 保留 `user-select:text`，输入框仍可正常选字、复制与粘贴。
- 倒计时未勾选时禁用预设分钟按钮与自定义分钟输入框（降透明度、不可点击）；勾选后才能调整，减少误触开启。
- `sheet-reader.js` 的 mini 节拍器按 `swingEnabled === true` 读取 Swing，关闭时向引擎传 `0`。
- `sw.js` 缓存清单新增 `./js/services/sheet-swipe.js`。

**验收**

- 分享卡实际导出 PNG 解码为 `1080×1920`；预览 canvas backing store 与导出尺寸一致。页脚横线 `y=1660`、题记基线 `y=1756`，题记底部到画布底边保留约 `158px`。
- 旧 3:4 背景兼容：`600×800`、每 `100px` 一条网格的测试图渲染到卡片后，网格峰值间距为 `240px`（cover 缩放 2.4），未出现横向拉伸（拉伸应为 `180px`）；原图与存储键未改写。
- 9:16 裁切回归：`300×533` 取景框比例 `0.5625`，画布 `298×531`，初始 `zoom=1.00`；`processCustomBackground` 与 `encodeBackgroundCanvas` 均输出 `1080×1920` JPEG（合成图分别 `29,251 / 18,210 bytes`）。
- 320 / 360 宽预览回归：360×800 下 `.sheet 328×763`、canvas `298×530`，保存按钮 `y=723` 可见；320×800 下 `.sheet 288×692`、canvas `258×459`，保存按钮 `y=687` 可见；320×640 下内容 `690 > 606`，滚动 `84px` 后保存按钮 `y=565` 可见。`scrollWidth` 均为视口宽，无横向溢出。
- 320×640 裁切页回归：面板 `292×578`、取景框 `230×409`（比例 `0.5625`），确认按钮 `y=551` 可见，无横向溢出。
- 六套预设延伸检查：`y=1438 / 1441` 两行平均亮度差均小于 `1.3`（最大 midnight `1.19`），1440 高度处无接缝；底部无暗角截断线。
- 360×800 / 320×800 / 668×891 浏览器回归通过：节拍器面板分别为 `324×632`、`288×632`、`400×723`，顶部均为 `y=168`（拍点模块上沿 `174` 之上留 `6px`）；内容 `clientHeight 558 / 558 / 649`、`scrollHeight 1857 / 1870 / 1785`，标题栏与关闭按钮固定；`scrollWidth` 等于视口宽，无横向溢出。
- 网页端指针点击叉号通过（无位移与 `10px` 轻微移动均可关闭）；调音器叉号同步恢复，`220ms` 后 `hidden=true`。
- 倒计时未勾选时 6 个预设与自定义输入均 `disabled`，点“10”不改变当前 `20` 分钟；勾选后控件恢复，再点“10”写入 `10` 分钟且复选框保持勾选。
- 调音器 sheet 360 宽 `324×453`、320 宽 `288×451`；人为撑高内容后，`scrollTop=150` 时从内容区下滑不关闭且 `scrollTop` 不变，回顶后可关闭；把手长拖关闭，220ms 后 `hidden=true`；编辑页 / 预设下拉打开时拖把手不关闭。
- 节拍器把手长拖关闭、短拖 `40px` 回弹；内容 `scrollTop=300` 时从内容区下滑不接管。
- Swing 默认关闭、勾选后 `25%`、取消保留 `25` 且 HUD 隐藏、再勾选恢复 `25`；倒计时点“10 分钟”和自定义 7 分钟均不改复选框，手动勾选后 HUD 显示“Swing 25% · 倒计时 7分”。
- 全屏返回回归通过：非禅定第一次返回只退全屏（`reading` 仍为 true），第二次返回才退谱；禅定连续两次返回仍保持全屏与锁定；全屏中打开书签弹窗，返回先关弹窗、全屏保持；`closeReader()` 后 `reader-fullscreen` 类、全屏状态与层级均无残留。
- 单页居中回归通过（668×891）：短单页 PDF 页面 `668×334`、顶部 `y=279`；单张图片 `668×334`、顶部 `y=279`；高单页 PDF 页面 `653×3265`、顶部 `y=20`，`scrollHeight 3305`、`scrollTop 0`，从谱面顶部可滚动。双页 PDF 不进入单页居中（页间距 `15px`），文本谱同样不进入。
- 全局禁选已核对：`html / body` 与 `guitar-sheet-reader / metronome / tuner / practice-log / settings` 的文本 `user-select` 均为 `none`；各组件内 `input / select` 为 `text`，练习记录输入框可正常 `setSelectionRange` 选字。
- 浅色主题回归通过（668×891）：预览 `.sheet 400×859`、canvas `349×620`、保存按钮 `y=824` 可见；裁切面板 `420×715`、取景框 `300×533`（比例 `0.5625`），确认按钮可见。
- 真机回归通过（Android 13+，1080×2400）：dev APK `0.1.26-dev.20261128-1425` / `versionCode 136`，包名 `com.guitarshell`，签名证书 SHA-256 与稳定版一致。节拍器与调音器设置底部 sheet 可下滑关闭；节拍器 sheet 系统返回关闭且不退出页面；阅读全屏第一次返回回到谱面、第二次返回书架；单张横向图片全屏后垂直居中；分享卡预览 9:16，显示曲名开关可切换，系统返回关闭浮层；保存到相册的实际 PNG 为 `1080×1920`、`712,443 bytes`。
- 用户确认保留“默认不显示曲名”，不再压缩该留白。
- 深夜 / 浅色主题下 320 宽设置面板配色正常；发布前 `npm run check` 通过：`v0.1.27，42 个 JS 文件，SW 缓存与版本一致`。

**发布**

- 提交 `a451e89 release: 0.1.27` 推送 `main`；tag `v0.1.27` 指向 `a451e89`。
- GitHub Release `v0.1.27`：ID `461378259`，asset ID `803650485`，`https://github.com/moanet/GuitarShell/releases/tag/v0.1.27`。
- 资产 `GuitarShell-0.1.27.apk`，`4,481,910` 字节，SHA-256 `69E820B5D1158D9E34BDAE210F41E4EB6EAF89D453F3785B053964C266EC0EA0`；`aapt` 校验 `com.guitarshell`、`versionCode 137` / `versionName 0.1.27`、`minSdk 22` / `targetSdk 34`，`apksigner` v1 / v2 签名有效，证书 SHA-256 为 `ca6d27b23e55e5009b6e27c3918ed08c87ce4ed2aec7fff65e3c2f461715ac4e`。GitHub asset digest 与本地一致。
- 当前任务归档：[docs/archive/0.1.X/CURRENT_TASK-0.1.27.md](docs/archive/0.1.X/CURRENT_TASK-0.1.27.md)。

## 0.1.26 — 练习记录页表单折叠（合并 0.1.25 发布，2026-11-27）

> 版本号 `0.1.26` / `versionCode 136`。练习记录表单默认折叠为今日摘要行，趋势与记录列表上移；同时带上 `0.1.25` 书架长按改动。真机验收通过后发布 `v0.1.26`。

**改动**

- 记录页表单改为「摘要行 + 展开表单」：默认折叠，摘要行最小高度 `48px`，显示铅笔图标、`记录本次练习`、`今天 N 次 · M 分钟`（无记录时为 `今天还未打卡`）与右箭头。
- 点按整行展开原有三个输入框与保存按钮；展开不自动聚焦、不主动弹键盘；收起时输入框失焦，软键盘随之收起。
- 收起不清空未保存草稿；再次展开，曲目 / 时长 / BPM 原样保留。
- 保存成功清空字段并自动折叠；校验失败保持展开，toast 与输入内容不变。
- 今日摘要改为随 `loadLogs` 刷新；保存、删除记录后次数 / 分钟同步更新。
- 表单展开高度压到约 `214px`，折叠总高 `49px`；页面顺序保持「表单摘要 → 练习趋势 → 记录列表标题 → 列表」，趋势仍默认收起。
- 360×800、6 条记录时，折叠状态首屏完整显示 6 条记录；首条记录顶部从 `281px` 上移到 `225px`。
- `0.1.25` 一并发布：书架卡片禁选、`contextmenu` 阻止、500ms 长按进入批量管理、10px 移动 / 滚动取消与松手点击抑制。

**验收**

- `gs_028.py` 360 / 320、深夜 / 浅色均通过：默认折叠、摘要行 48px、两项数字强调、趋势 / 表单独立折叠、草稿保留、空内容不收起、保存自动折叠、摘要更新、趋势切换与分享入口正常、无横向溢出、console 无异常。
- `gs_024.py` 360 冒烟通过；`npm run check` 通过：`v0.1.26，41 个 JS 文件，SW 缓存与版本一致`。
- 正式包 `dist/GuitarShell-0.1.26-release.apk`，`4,558,301` 字节，SHA-256 `5AB03B5B7A669D81F025F574F2B00E074679C703D9BAF1BC90162F8E1BABC801`；`aapt` 校验 `com.guitarshell`、`versionCode 136` / `versionName 0.1.26`、`minSdk 22` / `targetSdk 34`，`apksigner` v1 / v2 签名有效。
- 真机验收通过：进入记录页表单折叠、列表明显上移；展开录入正常，收起键盘正常，保存后自动折叠；`0.1.25` 书架长按同时复验通过。

**发布**

- tag `v0.1.26` 指向 `b5175ef`（tag object `91cb6a17043a969f0337dd99053f386628578df9`）。
- GitHub Release `v0.1.26`：ID `460687203`，asset ID `800763012`，`https://github.com/moanet/GuitarShell/releases/tag/v0.1.26`。
- 上传资产 `GuitarShell-0.1.26-release.apk`，GitHub digest `sha256:5ab03b5b7a669d81f025f574f2b00e074679c703d9baf1bc90162f8e1babc801`；下载复核 SHA-256 与本地一致。
- `0.1.25` 未创建独立 tag / Release，已由 `0.1.26` 覆盖发布。
- 当前任务归档：[docs/archive/0.1.X/CURRENT_TASK-0.1.26.md](docs/archive/0.1.X/CURRENT_TASK-0.1.26.md)。

## 0.1.25 — 书架文件名禁选与长按批量管理（真机验收通过，跳过发布，并入 0.1.26，2026-11-27）

> 版本号 `0.1.25` / `versionCode 135`。书架卡片禁用系统文本选择，长按 500ms 进入批量管理并选中该谱；按用户决定不单独创建 tag / GitHub Release，随 `0.1.26` 一起发布。

**改动**

- `.score-card` 增加 `user-select: none`、`-webkit-user-select: none` 与 `-webkit-touch-callout: none`；书架卡片 `contextmenu` 统一 `preventDefault()`，长按标题不再弹“复制 / 分享 / 全选”原生菜单。
- 禁选范围只限书架卡片；阅读器正文、设置输入框、标签弹窗输入框保持可选择 / 可编辑。
- 新增长按手势：普通模式下 `pointerdown` 启动 500ms 计时器，移动超过 10px、`pointerup`、`pointercancel`、`pointerleave` 或书架滚动均取消。
- 长按触发后把该谱加入 `selectedIds` 并调用现有 `setManageMode(true)`，重绘后卡片显示选中态，批量条显示“已选 1 份”。
- 增加松手 click 抑制：`setManageMode` 重绘后产生的点击不会打开阅读页，也不会立刻取消选中；抑制在 pointerup 后下一 tick 自动解除。
- 重绘、切 Tab、组件断开时清理长按计时器与按压上下文，避免旧卡片计时器误触发。
- 保留“管理 / 完成”显式入口；普通短按仍进入阅读，管理态短按继续切换选中。

**验收**

- `gs_022.py` 360 / 320 均通过：卡片与标题 `userSelect=none`、`contextmenu` 已阻止、长按进入管理并选中、批量条“已选 1 份”、未打开阅读页、松手点击不取消选中、退出管理清空选择、移动 / 滚动取消长按、搜索输入框仍可选择 / 编辑。
- `npm run check` 通过：`v0.1.25，41 个 JS 文件，SW 缓存与版本一致`。
- 正式包 `dist/GuitarShell-0.1.25-release.apk`，`4,557,843` 字节，SHA-256 `0F2064BF5D222295B8898A2980810941923D9FA35201C6639DDCC5730F54C291`；`aapt` 校验包名 `com.guitarshell`、`versionCode 135` / `versionName 0.1.25`、`minSdk 22` / `targetSdk 34`，`apksigner` 校验 v1 / v2 签名有效。
- 真机验收通过：长按不弹系统复制 / 分享 / 全选菜单，进入批量管理并选中该谱；短按正常进入阅读；滚动不误触；批量标签与批量删除正常。

**状态**

- 按用户决定跳过单独发布：未创建 `v0.1.25` tag / Release；代码提交 `f2790ae`，改动已随 `0.1.26` 发布。
- `0.1.25` 不是独立正式版；当前最新正式版为 `0.1.26`（Release `v0.1.26`）。

## 0.1.24 — 云同步内嵌全局设置（已发布，2026-11-27）

> 版本号 `0.1.24` / `versionCode 134`。云同步从阅读页独立弹窗迁入全局设置，真机验收通过后发布 `v0.1.24`。

**改动**

- 新增 `js/components/cloud-sync.js`，云同步从阅读页独立弹窗迁入全局设置第五张折叠卡：默认 40px 摘要行，展开后为服务说明、账号、应用密码、记住密码、备份路径、同步通道、测试连接、状态行与“覆盖本地 / 上传备份”。
- 云同步摘要支持 `尚未同步 / 待同步 / 已同步 / 状态读取失败`，任务中显示 `正在上传 / 正在下载 / 正在测试连接`，失败后显示 `上传失败 / 下载失败 / 连接失败` 与 `重试 / 关闭`。
- 任务生命周期独立于抽屉：关闭抽屉、遮罩、右滑、Esc 只收起界面，上传 / 下载 / 测试继续；重新打开并展开后仍能看到进度与取消。
- 上传前只在云端确实存在文件时进入覆盖确认；修复 PROPFIND 返回 405（`exists: null`）被误判为“云端已有文件”而卡住的问题。
- 下载保留本机 / 云端份数、备份时间、本机未同步改动提示；空备份继续使用危险确认与“先导出本地备份”；恢复后写同步点、派发 `gs-data-changed` / `log-updated` 并刷新统计。
- 记住密码仅安全上下文显示整行；加密说明恢复为“AES-GCM / IndexedDB / 密钥不可导出 / 不写进备份”；非安全上下文改为每次手填。
- 原生返回保护改为只阻止退出并提示“云同步仍在进行”，不再提供“取消同步并退出”；控制器通过 `gs-cloud-task` 同步 busy 状态给 `BackGuard` 与 `beforeunload`。
- 删除阅读页旧云同步弹窗 DOM、任务条、CSS、`open-cloud-sync` 监听、整段云同步闭包与内部打包 / 恢复函数；清理残留的 `cloudCancel` / `cloudModalMask` 绑定，修复 `SheetReader.initLogic()` 中断导致书架数据刷新监听与后续初始化未注册的问题。
- 版本号同步到 `0.1.24` / `versionCode 134`，README 版本徽标、`package.json` / `package-lock.json`、`js/services/version.js` 与 `sw.js` 同步。

**验收**

- `gs_015.py` 整体改到设置 Shadow Root：表单 / 动作、上传取消、关闭抽屉继续、失败 / 重试、空备份覆盖确认与恢复后书架归零全部通过。
- `gs_023.py` 360 / 320 均 `156/156`；`gs_027.py` 360 / 320 均 `49/49`，`errors: []`；新增浅色云同步展开检查，输入框、禁用态与说明文字对比度正常。
- `gs_016.py`、`gs_018.py`、`gs_019.py`、`gs_020.py`、`gs_021.py`、`gs_022.py`、`gs_024.py` 通过，覆盖 PDF 拆分、阅读页层级、相册导入、节拍器、WebDAV 服务层、文本谱与书架。
- `npm run check` 通过：`v0.1.24，41 个 JS 文件，SW 缓存与版本一致`。
- 真机验收通过。正式包 `dist/GuitarShell-0.1.24-release.apk`，`4,557,192` 字节，SHA-256 `D3810DCA2DD25ABF4CD085CCB00749A784B9DA00089875FBD2E158666F9EF768`；`aapt` 校验包名 `com.guitarshell`、`versionCode 134` / `versionName 0.1.24`、`minSdk 22` / `targetSdk 34`，`apksigner` 校验 v1 / v2 签名有效。
- GitHub Release `v0.1.24` 已正式发布（Release ID `460619080`，https://github.com/moanet/GuitarShell/releases/tag/v0.1.24 ）；tag 指向 `4b09c17`，APK asset ID `800552130`，远端大小 `4,557,192` 字节、SHA-256 与本地一致。

## 0.1.23 — 全局设置折叠摘要与外观主题网格（已提交 main，未构建 APK，2026-11-27）

> 版本号 `0.1.23` / `versionCode 133`。按用户决定跳过真机验收，本版不构建 APK、不创建 tag / GitHub Release、不上传安装包，只提交 `main`。云同步保持原样，留给 `0.1.24` 内嵌。

**改动**

- 设置抽屉删除标题下副标题“本地优先 · 数据只留在这台设备”，标题区只留“全局设置”和关闭按钮，垂直居中。
- 外观、数据与备份、存储与缓存统一为 40px 折叠摘要行：24px 图标盒、13px / 700 标题、右侧 11.5px 摘要、16px 箭头；默认收起，一次只展开一张；标题行是整行按钮，带 `aria-expanded` / `aria-controls`。
- 外观折叠行显示当前主题与另一套主题提示；展开后为主题网格，由 `THEME_OPTIONS` 驱动固定两列，主题按钮改用 `data-theme-choice`，不再使用 `themeDeep` / `themeLight` id。
- 数据折叠行显示“x 份乐谱 · x 条练习”，说明改为“备份含进度、书签与练习记录”；备份、恢复、清空移入展开体，Android 备份路径提示留在展开体底部。
- 存储改用同一套折叠结构，总量作为摘要值；展开体保留统计、配额、清理按钮。
- 关于不折叠：删除品牌副标题“本地优先的练琴工作站”，删除盾牌与“你的谱子，只待在你的机器里”整块；新增全宽“无账号 │ 本地优先 │ 默认不上传”，11px muted，两项之间为 1px 细竖线。
- `js/services/icons.js` 删除不再使用的 `shield` 图标路径。
- 320 宽数据折叠行把标题与统计上下排，保持 40px 行高、完整计数与单行说明；360 宽保持右侧单行摘要。
- 版本号同步到 `0.1.23` / `versionCode 133`，README 版本徽标、`js/services/version.js` 与 `sw.js` 缓存名同步。

**验收**

- 重写 `tests/browser/gs_027.py`：折叠行尺寸 / 对齐、单开互斥、主题网格两列、浅色边框、数据摘要不省略、关于细线承诺行、360 / 320 无横向溢出、内容不超过一屏、云同步入口事件；360 / 320 均 `49/49`，`errors: []`。
- 更新 `tests/browser/gs_023.py`：关于三项属性、主题网格、数据摘要与存储折叠；360 / 320 均 `155/155`。
- `npm run check` 通过：`v0.1.23，40 个 JS 文件，SW 缓存与版本一致`。
- 按用户决定跳过真机验收；未构建 APK，未创建 tag / GitHub Release，未上传安装包。

## 0.1.22 — 全局设置行组件与信息层级收口（已构建，未发布，2026-11-27）

> 版本号 `0.1.22` / `versionCode 132`。只改全局设置抽屉的标题行、动作行、云同步信息层级、关于页本地优先文案，以及 README / TASK 构建说明归位；不改任何数据行为。UI 设计规范 v0.1 仅作评审稿存档，本版未执行。

**改动**

- 五张设置卡的标题行统一：图标盒 `24×24`、圆角 8、图标 16，标题 `13px / 700`，行最小高 36、底距 10；存储标题行高 40，整行可点。
- 数据、云同步、存储三组动作按钮统一高 40、圆角 12；“备份到文件 / 从文件恢复”与两个清理按钮继续等分，“管理”最小宽 64，“清空本机数据”仍为 30 文本按钮。
- 云同步改为三层：服务说明 `10.5px`、状态短句 `12px / 600` + 6px 状态点、细节行 `10px`。状态点为 never 灰、pending 强调、clean 成功、unknown 危险；“打开”改为“管理”，仍调用原 `openCloud()`。
- 关于品牌副标题改为“本地优先的练琴工作站”；新增 18px 盾牌 + “你的谱子，只待在你的机器里” + “无账号 · 默认不上传 · 备份由你手动保存”；删除“零构建 Web Components”和重复的无账号文案。
- README「本地运行与构建」并入 `TASK.md §7「构建与发布速查」`，README 只保留入口；TASK §9 文档索引同步，README 不再负责构建命令。
- 320 宽把关于品牌间距收紧到 `7px`、版本徽标横向内边距收紧到 `6px`，保证“本地优先的练琴工作站”单行。

**验收**

- `gs_023.py` 更新并通过：云同步三层、四种状态点、管理按钮 40 高 / 最小宽 64、关于本地优先文案与版本 / GitHub 入口；360 宽 `153/153`。
- 新增 `gs_027.py`：标题图标 24×24、标题 13px、左边缘与 8px 间距、普通行高 36、存储行高 40、所有动作 40 / 圆角 12、清空 30、320 / 360 无横向溢出、滚到底关于卡完整可见、浅色按钮边框、管理按钮事件；360 与 320 均 `33/33`，`errors: []`。
- `npm run check` 通过：`v0.1.22，40 个 JS 文件，SW 缓存与版本一致`。
- 按用户决定跳过真机验收；本版只提交 `main`，不创建 tag / GitHub Release，不上传 APK。

**构建**

- APK `dist/GuitarShell-0.1.22-release.apk`，`4,559,168` 字节，SHA-256 `7D39C872AB04776794446F3257562BFDBA8A9BBA8FA13044CCB23FE16DE1E2C8`；`versionCode 132` / `versionName 0.1.22`。
- `aapt dump badging` 复核包名 `com.guitarshell`、`versionCode 132` / `versionName 0.1.22`；`apksigner verify` 签名校验通过，证书 SHA-256 `ca6d27b23e55e5009b6e27c3918ed08c87ce4ed2aec7fff65e3c2f461715ac4e`。
- `0.1.21d` 仍是最新正式版；`0.1.22` 为待发布构建。

## 0.1.21d — 调音器主界面排版四次收口（已发布，2026-11-27）

> 版本号 `0.1.21d` / `versionCode 131`。接续未发布的 `0.1.21c`，删除静态提示、把实时反馈放回仪表盘上方、标题贴近大读数、按钮组紧跟弦位行；不改检测、试听、A4 与设置弹层内部。

**改动**

- 删除“首次使用请允许麦克风”静态提示及 `.action-block`，避免静态文案占用实时反馈位置。
- `.status-text` 回到读数区内、频率下方 `8px`、仪表盘上方；初始为空，“拨动琴弦…” / “偏低” / “偏高” / “音准完美！”等实时反馈仍由原检测逻辑写入。
- 容器顶部内边距 `28px → 48px`，388×828 下标题顶部 `119px → 139px`；`.note-name` 增加 `-20px` 上提，抵消 72px 字体上沿空白，标题与可见大读数空隙约 `24px`。
- `.display-area` 改为 `clamp(150px, calc(50vh - 228px), 222px)`、顶部对齐，给实时反馈留出固定 19px 行高。
- `.action-row` 去掉 `margin-top: auto`，作为弦位行后的 flex 子项；容器 `gap: 12px` 使弦位行到按钮为 `12px`，与音分曲线到弦位行一致。
- 设置按钮 `72×44`、开始按钮 `140×46`（320 宽 `132×46`）保持不变。

**验收**

- `gs_026.py` 更新：标题 offset 44–54px 且行盒贴合 -12–-4px、按钮组间距 11–13px 且底距 ≥150px、两段间距差 ≤1px、初始静态文案为空、实时反馈距频率 6–10px 且位于仪表上方并居中、仪表中心误差 ≤12px。
- 388×828 深色：标题 `139px`、读数区 `186px`、仪表中心 `414px`、设置 `(20,588,72,44)`、开始 `(124,587,140,46)`、底部留白 `195px`、弦位到按钮 `12px`。
- 320×900 深色：读数区 `222px`、仪表中心 `450px`、设置 `(16,624,72,44)`、开始 `(94,623,132,46)`、底部留白 `231px`。
- 360×900 浅色：读数区 `222px`、仪表中心 `450px`、设置 `(20,624,72,44)`、开始 `(110,623,140,46)`、底部留白 `231px`。
- 三组 `errors: []`；`gs_025.py` 节拍器回归通过；`npm run check` 通过：`v0.1.21d，40 个 JS 文件`。
- 用户真机观感确认“已经很接近想要的效果”，本轮调音器主界面收工。

**构建**

- APK `dist/GuitarShell-0.1.21d-release.apk`，`4,558,620` 字节，SHA-256 `33350F4424C70908B9D64A64B274FBBDAEC97764EA2AF0394F5141B47EBA1F41`；`versionCode 131` / `versionName 0.1.21d`。
- GitHub Release `v0.1.21d`（Release `460404007`，asset `799878660`）；tag / Release 标题严格为 `v0.1.21d`，远端 APK 下载复核大小与 SHA-256 一致。
- `0.1.21c` 由本版接续；调音器界面本轮收工，后续先做 UI 设计规范文件，再进入 `0.1.22`。

## 0.1.21c — 调音器主界面排版三次收口（已构建，未发布，由 0.1.21d 接续，2026-11-27）

> 版本号 `0.1.21c` / `versionCode 130`。接续未发布的 `0.1.21b`，继续收口主界面：标题下移、提示移到开始按钮下方、按钮组上移、仪表盘保持视觉中心；不改检测、试听、A4 与设置弹层内部。

**改动**

- 容器顶部内边距 `10px → 28px`，“标准调弦 / A4”下移 18px，不再贴住顶部导航。
- 提示文案从标题块移到底部，放在“开始调音”按钮下方 `6px`，改为“首次使用请允许麦克风”。
- 新增 `.action-block` 包裹动作行与提示；设置与开始按钮底边距屏幕底 `78px`，接近节拍器底部按钮位置，提示底边距屏幕底 `53px`。
- `.display-area` 改为 `clamp(160px, calc(50vh - 208px), 242px)`，抵消标题下移与提示移出的高度变化，仪表盘中心继续对齐屏幕中线。
- 设置按钮 `72×44`、开始按钮 `140×46`（320 宽 `132×46`）保持不变。

**验收**

- `gs_026.py` 新增：标题下移 22–34px、按钮组底距 74–84px、提示在按钮下方 4–8px 且底距 48–58px、仪表中心误差 ≤12px。
- 388×828 深色：标题顶 `119px`、读数区 `206px`、仪表中心 `414px`、设置 `(20,705,72,44)`、开始 `(124,704,140,46)`、提示底距 `53px`。
- 320×900 深色：开始 `132×46`、中心偏移 `0`、仪表中心 `450px`、无横向溢出。
- 360×900 浅色：布局一致，`errors: []`；`gs_025.py` 节拍器回归通过；`npm run check` 通过：`v0.1.21c，40 个 JS 文件`。
- 按用户要求本轮未连接手机，未做真机验收。

**构建**

- APK `dist/GuitarShell-0.1.21c-release.apk`，`4,558,648` 字节，SHA-256 `CEC76FD0A9F14855488D3FE28D674284B11FA3E474070B4968BED85FFC984A03`；`versionCode 130` / `versionName 0.1.21c`。
- 只提交并推送 `main`，不打 `v0.1.21c` tag、不创建 GitHub Release、不上传 APK。
- `0.1.21b` 由本版接续；调音器界面继续打磨完善后再进入 `0.1.22`。

## 0.1.21b — 调音器主界面排版二次收口（已构建，未发布，由 0.1.21c 接续，2026-11-27）

> 版本号 `0.1.21b` / `versionCode 129`。接续未发布的 `0.1.21a`，只重排调音器主界面：提示文字归位标题块、仪表盘成为视觉中心、底部按钮对齐节拍器；不改检测、试听、A4 与设置弹层内部。

**改动**

- 新增 `.head-block`，把“标准调弦 / A4”和提示文字收进同一标题块；提示改为 `14px` 暖金单行、水平居中，紧贴标题下方 `5px`，不再放在大读数区频率下方。
- `.display-area` 从弹性吸收高度改为固定高度 `clamp(160px, calc(50vh - 214px), 236px)`，让指针仪表盘中心落在屏幕中线；音分曲线、弦位行随之上移。
- 底部动作行改为 `height: 46px` + `margin-top: auto` 贴底；开始按钮 `140×46` 绝对水平居中，320 宽降为 `132×46`。
- “调音设置”改为“设置”，尺寸对齐节拍器底部按钮：`72×44`、圆角 `14`、字号 `13`，仍固定在动作行左下。
- 动作行底部继续使用容器 `max(28px, env(safe-area-inset-bottom, 0px))` 安全区。

**验收**

- `gs_026.py` 新增：提示在标题下且居中、设置按钮 `72×44` 文案“设置”、开始按钮宽度 ≤150 且中心偏移 0、仪表中心与屏幕中心误差 ≤12、底部间隙 24–40。
- 388×828 深色：读数区 `200px`、仪表中心 `414`（屏幕中心 `414`）、按钮底距 `28px`；设置 `(20,755,72,44)`、开始 `(124,754,140,46)`。
- 320×900 深色：读数区 `236px`、仪表中心 `450`（屏幕中心 `450`）、开始 `132×46` 中心偏移 0，无横向溢出。
- 360×900 浅色：读数区 `236px`、仪表中心 `450`、设置与开始按钮同排居中，`errors: []`。
- `gs_025.py` 节拍器圆盘回归通过；`npm run check` 通过：`v0.1.21b，40 个 JS 文件`。
- 按用户要求本轮未连接手机，未做真机验收。

**构建**

- APK `dist/GuitarShell-0.1.21b-release.apk`，`4,558,615` 字节，SHA-256 `CB5D01E522BD787ABB20AB383C13FAB994F11B0CADD55D3415D8648C23769802`；`versionCode 129` / `versionName 0.1.21b`。
- 只提交并推送 `main`，不打 `v0.1.21b` tag、不创建 GitHub Release、不上传 APK。
- `0.1.21a` 由本版接续；调音器界面继续打磨完善后再进入 `0.1.22`。

## 0.1.21a — 调音器真机反馈收口（已构建，未发布，由 0.1.21b 接续，2026-11-27）

> 版本号 `0.1.21a` / `versionCode 128`。接续未发布的 `0.1.21`，只处理真机反馈：主界面中下部与底部安全区、A4 去“恢复 440”、开关暖金、自定义音高改应用内选择器；不改调音检测、试听、A4 数据与 0.1.20 防闪现逻辑。

**改动**

- 读数区由无限 `flex: 1` 改为 `flex: 1` + `max-height: clamp(200px, 40vh, 360px)`，容器底部改用 `max(28px, env(safe-area-inset-bottom, 0px))`；中下部整体上移，388×828 下按钮底距屏幕底 `78px`。
- 调音设置仍是底部弹层，补 `24px` 起步的安全区；没有改成全屏页面。
- A4 校准删除“恢复 440”按钮及其样式、事件绑定，恢复默认直接点 `440` 快捷档。
- 调准反馈开关改为节拍器同款 `42×24` 暖金开关；预设选中勾由绿色改为 `--accent-text`。
- 自定义调弦六弦字段从原生 `<select>` 改为自绘按钮；点开新增应用内音高选择器：底部弹层、4 列共 39 个 D2–E5 音高、选中暖金，注册 `tuner-note-picker` 层。
- 返回顺序补齐：音高选择器 → 自定义编辑器 → 设置主页 → 关闭调音设置；关闭设置 / 退出编辑器时同步收起选择器。
- 弦位行加 `white-space: nowrap`，320 宽“自动”不再折成两行。

**验收**

- 浏览器 `gs_026.py`：360 深色、320 深色、360 浅色全部通过，`errors: []`；新增底部安全区、读数区封顶、自动按钮不折行、A4 无恢复按钮、开关仍为两行、自绘音高选择器 39 项与返回层级断言。
- 388×828 手机尺寸额外通过：读数区 `331px`、底部间隙 `78px`；主界面、设置弹层、音高选择器均无裁切。
- 自定义编辑器 `select` 数量为 `0`、六弦按钮为 `6`；重复 E2 仍按 slot 建目标并持久化。
- `gs_025.py` 节拍器圆盘回归通过；`npm run check` 通过，`v0.1.21a，40 个 JS 文件`。
- 按用户要求本轮未连接手机，未做真机验收。

**构建**

- APK `dist/GuitarShell-0.1.21a-release.apk`，`4,558,577` 字节，SHA-256 `D76F33133457F3CE7A79531A1F5F5B0D8F075D160633D466735BD165FF82BB61`；`versionCode 128` / `versionName 0.1.21a`。
- 只提交并推送 `main`，不打 `v0.1.21a` tag、不创建 GitHub Release、不上传 APK。
- `0.1.21` 未发布，由本版接续；调音器界面继续打磨完善后再进入 `0.1.22`。

## 0.1.21 — 调音器与调音设置视觉打磨（已构建，未发布，由 0.1.21a 接续，2026-11-27）

> 版本号 `0.1.21` / `versionCode 127`。重排调音器主界面，收窄调音设置弹层，并把调弦预设改成两行自绘下拉；不改调音检测、试听、A4 数据与 0.1.20 的防闪现聚焦逻辑。

**改动**

- 主界面从顶部起排，大读数区弹性吸收高度；“调音设置”移到底部动作行、位于“开始调音”左侧。
- 顶部“标准调弦 / A4”改为无边框状态行，调弦名放大到 `19px`；A4 偏离时显示 `A4 442`，不再带“·”。
- 设置弹层宽度收窄为 `90%`、最大 `400px`，去掉 `TUNER SETTINGS` 英文眉标。
- 调弦改为两行：自绘预设下拉 + 自定义调弦入口；预设、菜单选择、返回层级与自定义编辑器语义保持。
- A4 改为标题独占一行，控件下一行；控件行 `[−] 440 Hz [+] 440 442 恢复 440` 在 320 宽仍保持单行。
- 320 宽压缩设置按钮字号与间距，避免“调音设置”换行；不靠横向滚动兜底。

**验收**

- 浏览器 `gs_026.py`：360 深色、320 深色、360 浅色全部通过，`errors: []`；覆盖底部入口、顶部起排、面板宽度、预设下拉、返回层级、A4 单行与旧自定义调弦流程。
- 静态检查：`npm run check` 通过，`v0.1.21，40 个 JS 文件`；`tuner.js` ES module 语法复核通过。
- 按用户要求本轮未连接手机，未做真机验收；0.1.20 防闪现代码保持不变，待后续真机补验。

**构建**

- APK `dist/GuitarShell-0.1.21-release.apk`，`4,557,722` 字节，SHA-256 `F2C4F61CFE3742EACC3C43E9684542A469A48E9063571409134CE04CD1300452`；`versionCode 127` / `versionName 0.1.21`。
- 本轮只提交并推送 `main`，不打 `v0.1.21` tag、不创建 GitHub Release、不上传 APK。

## 0.1.20 — 调音设置打开闪现修复（已发布，2026-11-27）

> 版本号 `0.1.20` / `versionCode 126`。只修复打开“调音设置”时主界面“开始调音”按钮向上顶、约半秒后消失的闪动；不改调音算法、调弦数据与设置面板视觉。

**修复**

- 根因：`openSettings()` 给底部弹层启动入场动画后立即聚焦关闭按钮，此时按钮仍在 `translateY(100%)` 的屏幕外位置，Android WebView 为露出聚焦元素触发视口滚动补偿，把主界面整体上推；动画结束后视口复位，形成闪动。
- 关闭按钮改为 `focus({ preventScroll: true })`，旧环境回退普通 `focus()`；保留键盘可访问性，不引入布局或动画改动。

**验收**

- 真机逐帧：修复前打开瞬间主界面整体上移，“开始调音”从原位被顶走；修复后按钮保持原位，只有弹层正常向上滑入并覆盖。
- 浏览器 `gs_026.py` 360 深色、320 深色、360 浅色全部通过，运行期无异常；`npm run check` 与 `tuner.js` ES module 复核通过。
- Android 13 真机反复开关“调音设置”无闪动；返回键只关面板、停留调音器；A4 440 与标准调弦保持；logcat 无 `FATAL EXCEPTION` / `Uncaught TypeError`。

**构建**

- APK `dist/GuitarShell-0.1.20-release.apk`，`4,510,404` 字节，SHA-256 `74BC76BE1E1394195A5D8D15645E041646CC382D62F9FF674F6991B1DCC70E56`；`versionCode 126` / `versionName 0.1.20`。

**范围外**

- 调音器主界面与“调音设置”弹层的整体视觉打磨已记入 `TASK.md` backlog，转入后续专项版本；本版不动五段比例、状态条 / 弦位行密度、分组节奏与底部安全区。

**对比**：[v0.1.19...v0.1.20](https://github.com/moanet/GuitarShell/compare/v0.1.19...v0.1.20)

## 0.1.19 — 调音器主界面与调弦预设（已发布，2026-11-27）

> 版本号 `0.1.19` / `versionCode 125`。把调音器收成五段主界面，加入五种调弦预设与自定义调弦、A4 校准收纳、弦号与点弦试听；目标弦身份从音名改为弦位 `slot 0–5`，重复音高不再丢弦。

**主界面**

- 自上而下固定为状态条、大读数、音分尺与曲线、弦位行、主按钮。状态条常驻当前调弦名与“调音设置”入口；A4 偏离 440 时才追加 `· A4 442`。
- 弦位行改为 `自动` + 六根弦位按钮，小字标 `6–1`；音名沿用 `E6 / A5 / D4 / G3 / B2 / e1` 的大小写与弦号写法。
- 点弦 = 选中该弦并播放该弦标准音；试听约 1 秒自动收束，高亮保留。原单独“标准音”、A4 步进、提示音 / 震动开关全部移入底部“调音设置”。

**调弦**

- 新增 `js/services/tunings.js`：预设、音名解析、自定义校验、localStorage 读写与目标频率生成。
- 内置 `标准调弦 E2 A2 D3 G3 B3 E4`、`Drop D D2 A2 D3 G3 B3 E4`、`Open G D2 G2 D3 G3 B3 D4`、`Open D D2 A2 D3 F#3 A3 D4`、`DADGAD D2 A2 D3 G3 A3 D4`。
- 自定义调弦支持名称与六根弦下拉；保存后以 `custom` 预设持久化。音域下限放到 D2（`NOTE_MIN_MIDI=38`），上限 E5（`NOTE_MAX_MIDI=76`）。
- 目标身份改为弦位 `slot`；`foldToGuitarFundamental()` 优先按当前弦位折叠，再回退音名。自定义里两根弦同为 E4 时，`e/3` 与 `e/1` 仍是两个独立目标。

**设置与反馈**

- “调音设置”弹层分三块：调弦（五个预设 + 自定义入口）、A4 校准（`− / +`、440 / 442 快捷、恢复 440，范围 430–450）、调准反馈（提示音 / 震动）。改动即时生效，无保存 / 取消页。
- 提示音只负责进入 ±5 音分时“叮”一声，与标准音试听解耦；关掉提示音后点弦仍会响。
- 标准音试听加入 250ms `AudioContext.resume()` 上限与 1080ms 自动收束，避免无声卡 / 无音频设备时永久停在“准备中”。

**返回键与层级**

- 首次真机验收发现“调音设置”未接入 `ui-layer` 层级栈，面板打开时按原生返回键会直接退出应用。
- 已补 `registerLayer` / `bindBackdrop`：设置打开注册 `tuner-settings` 层；返回时若自定义编辑器可见，先退回设置主页，否则关闭面板；外点遮罩只关闭一层，不穿透；组件卸载时注销层级与监听。
- `gs_026` 增加两级返回与外点断言，浏览器与真机双重复验。

**验证**

- 新增 `gs_026.py`：覆盖默认状态、A4 440 / 442、五个预设、自定义重复音高、弦号、点弦试听与自动收束、返回键层级；360 深色 / 320 深色 / 360 浅色均通过。
- `gs_024` 360 / 320、`gs_025` 360、`gs_018` 360、`gs_020` 360 / 320、`gs_022` 360、`gs_023` 360 / 320 `138/138` 均通过；`npm run check` 通过，`v0.1.19，40 个 JS 文件`。
- Android 13 真机 `ca14b16`：覆盖安装保留数据；预设、A4 442、自定义重复 E4、点弦试听、麦克风检测均通过；设置底部两行完整可见；修复后返回键只关面板；logcat 无运行期异常。
- APK `4,510,209` 字节，SHA-256 `4AD4214104B49EECAD119FBB4E2F0294BE1625F2ED8E6C5A669EAB9D8EE65942`；`versionCode 125` / `versionName 0.1.19`；`apksigner` 证书 SHA-256 与 0.1.18 一致。

**发布**

- 提交 `e711542 feat: 0.1.19 调音器主界面与调弦预设`，推送 `main`；tag `v0.1.19` 指向 `e711542`。
- GitHub Release 标题 `v0.1.19`，Release ID `459677559`，https://github.com/moanet/GuitarShell/releases/tag/v0.1.19 。
- APK asset ID `796843888`，https://github.com/moanet/GuitarShell/releases/download/v0.1.19/GuitarShell-0.1.19-release.apk 。
- 远端 APK 复核 `4,510,209` 字节、SHA-256 `4AD4214104B49EECAD119FBB4E2F0294BE1625F2ED8E6C5A669EAB9D8EE65942`，与本地一致。

## 0.1.18 — BPM 圆盘非线性（已发布，2026-11-26）

> 版本号 `0.1.18` / `versionCode 124`。只调节拍器 BPM 圆盘的数值分布与刻度，不改节拍、音频、计时、变速和记录逻辑。

**非线性映射**

- 30–250 BPM 不再线性铺满 270°；锚点为 `30→0°`、`60→34°`、`90→78°`、`120→135°`、`150→192°`、`180→236°`、`250→270°`。
- `120 BPM` 固定在圆盘顶部中心；`60–180` 覆盖 `202°`（`74.8%`），`90–150` 覆盖 `114°`（`42.2%`）。
- 0–60 与 180–250 两端压缩：30–60 为 `1.13°/BPM`，180–250 为 `0.49°/BPM`，常用速度段为 `1.90°/BPM`。
- 绘制与拖动反算共用同一张锚点表 `bpmAngle()` / `angleBpm()`，不再维护第二套线性换算。

**刻度与视觉**

- 圆盘外圈每 10 BPM 一个刻度，30 的整数倍加长；`30 / 60 / 90 / 120 / 150 / 180 / 250` 数值标在环外。
- 标签字号随圆盘在 8–10px 缩放，颜色取 `--muted`；标签半径落在 `r + lineW * 1.45`，320 宽下不被端点手柄压住。
- 深色 / 浅色主题均能读；360 / 320 不裁切、不溢出，中心 BPM 数字与开始按钮不被遮挡。

**验证**

- 新增 `gs_025.py`：七个锚点按下读数与目标一致；55 点全弧扫描单调递增 30→250；中心输入与 `− / +` 正常；环外标签有实际像素。
- 360：画布 `328×328`，标签像素 `211`；320：画布 `288×288`，标签像素 `235`；均无横向溢出；360 浅色主题通过。
- `gs_020` 360 / 320、`gs_022` 360、`gs_018` 360、`gs_023` 360 `138/138`、`gs_024` 360 均通过；`npm run check` 通过。
- Android 13 真机：120 / 60 / 120 拖动 / `+` / `−` 均正确；临时 320dp 复核标签不裁切；logcat 无运行期异常。
- APK `4,501,168` 字节，SHA-256 `389623266D3E90131CA1B6C9D02F6D64599F1226E76324D176274DCBD83AB568`；`apksigner` 证书 SHA-256 与 0.1.17 一致。

**发布**

- 提交 `dd2a853 feat: 0.1.18 BPM 圆盘非线性与刻度`，推送 `main`；tag `v0.1.18` 指向 `dd2a853`。
- GitHub Release 标题 `v0.1.18`，Release ID `459581100`，https://github.com/moanet/GuitarShell/releases/tag/v0.1.18 。
- APK asset ID `796473888`，https://github.com/moanet/GuitarShell/releases/download/v0.1.18/GuitarShell-0.1.18-release.apk 。
- 远端 APK 复核 `4,501,168` 字节、SHA-256 `389623266D3E90131CA1B6C9D02F6D64599F1226E76324D176274DCBD83AB568`，与本地一致。

## 0.1.17 — 线性图标与搜索行收口（已发布，2026-11-26）

> 版本号 `0.1.17` / `versionCode 123`。去掉用户可见 Emoji，统一为 24×24、`stroke-width 1.8` 的 inline SVG 线性图标；书架搜索行同步收口。不改数据模型、云同步判定、分享卡视觉与读谱核心。

**图标系统**

- 新增 `js/services/icons.js`：统一 `fill=none`、`stroke=currentColor`、圆角线帽、`aria-hidden`，包含设置、节拍器、调音器、练习记录、阅读页与格式占位所需路径。
- 顶部全局设置齿轮、设置页五个分区、节拍器设置按钮与五个分区、调音器标准音 / 提示音 / 震动 / 麦克风 / 停止、练习记录趋势 / 分享 / 保存 / 时长 / BPM / 页码全部替换为 SVG。
- 阅读页导入、文件夹、禅定锁、迷你播放 / 停止、书签、拍照、相册、选择文件、阅读位置、云同步、覆盖本地、上传备份、封面格式占位、空状态、选中勾、翻页箭头、缩放 / 全屏、卡片编辑铅笔全部替换为 SVG。
- 节拍器 BPM `− / +`、阅读页迷你播放 `− / +`、调音器 A4 `− / +` 也改为 SVG；只保留 `×`、`✕`、`▸`、`▾` 作为纯排版控件。
- 动态文案去掉 Emoji：倒计时改为 `倒计时 14:57` / `倒计时 15分`；调音器改为 `标准音 E2 播放中...` / `音准完美！`；项目自有 JS 中 `Extended_Pictographic` 命中为 0（第三方 `pdf-lib` 除外）。

**书架搜索行**

- 导入按钮改为 36×36 图标按钮，`aria-label=导入乐谱`；文件夹按钮保持 36×36，并在 `≤640px` 隐藏。
- 搜索占位改为 `搜谱名 / 标签 / 拼音`；`≤380px` 搜索字号 12px、排序 `min-width: 88px`，360 / 320 均无横向溢出。
- 修复 `renderList` 中局部变量 `icon` 遮蔽图标函数导致卡片空白的问题；练习记录详情改为可换行、每个条目 `white-space: nowrap`，避免窄屏把“25 分钟”拆成单字。

**验证**

- 浏览器：`gs_024.py` 360 / 320 均通过，新增导入按钮尺寸、搜索占位、搜索过滤、日志详情 3 图标与无溢出断言；`gs_020.py`、`gs_022.py`、`gs_023.py` 360 / 320 均通过，`gs_023` 为 `138/138`。
- 静态检查：`npm run check` 通过，`v0.1.17，39 个 JS 文件`。
- Android 13 真机：393dp 复核书架、设置抽屉、节拍器、调音器、练习记录、阅读页与迷你播放；临时 360dp / 320dp 复核书架和节拍器；测试后 `wm size reset`，分辨率已还原。
- APK `4,500,068` 字节，SHA-256 `C74576E0D504BE7EAA62C0861B2BE868F902CB9A57FE7BF80A7835E1253B8FBC`；`apksigner` 校验通过，证书 SHA-256 与 0.1.16 一致。

**发布**

- 提交 `a84c1d0 feat: 0.1.17 线性图标与书架搜索行收口`，推送 `main`；tag `v0.1.17` 指向 `a84c1d0`。
- GitHub Release 标题 `v0.1.17`，Release ID `459513652`，https://github.com/moanet/GuitarShell/releases/tag/v0.1.17 。
- APK asset ID `796252933`，https://github.com/moanet/GuitarShell/releases/download/v0.1.17/GuitarShell-0.1.17-release.apk 。
- 远端 APK 复核 `4,500,068` 字节、SHA-256 `C74576E0D504BE7EAA62C0861B2BE868F902CB9A57FE7BF80A7835E1253B8FBC`，与本地一致。

## 0.1.16 — 四项小修与构建兜底（已发布，2026-11-26）

> 版本号 `0.1.16` / `versionCode 122`。只做四项界面小修，并给 APK 构建增加 JDK 自动定位；不改数据模型、分享卡视觉、云同步判定与读谱核心。

**界面小修**

- 节拍器：点 `3 / 5 / 10 / 15 / 20 / 30` 任一时间档会同时勾选倒计时并启用；自定义分钟在 `change` / 失焦 / Enter 提交时启用；运行中改时长会重启倒计时；取消勾选后档位保留选中但降低透明度。
- 书架：`341–380px` 区间封面收窄到 72px（含边框）、标题 12.5px；卡片 `min-height` 保持 148px，320px 仍为单列。
- 设置：云同步状态改用短文案，本机有改动显示“待同步”；云同步详情页保留原时间与明细。
- 书架：移除卡片右上角常驻删除 X，保留左上编辑与管理态批量删除。

**构建兜底**

- `npm run apk:release` / `apk:debug` 改走 `scripts/build-apk.mjs`，自动定位 JDK 17–21，优先 `JAVA_HOME`，找不到时回退 `C:\Users\Mao\.jdks`；JDK 25 会被跳过并给出明确错误。
- 用户环境变量 `JAVA_HOME` 已固定到 `C:\Users\Mao\.jdks\jbr-21.0.11`；构建脚本同时在子进程内设置 `JAVA_HOME` / `PATH`，不依赖终端当前状态。

**验证**

- 浏览器：`gs_020.py`、`gs_022.py`、`gs_023.py` 在 360 / 320 均通过；`gs_023.py` 为 138/138。
- 静态检查：`npm run check` 通过，`v0.1.16，38 个 JS 文件`。
- Android 13 真机：时间档自动启用并倒计时至 `14:57`；设置显示“待同步”；书架无删除 X；临时 360 分辨率复核封面 72px、标题 12.5px、卡片高度约 148px，测试后已还原分辨率。
- APK `4,493,972` 字节，SHA-256 `12D35A7635DB8BB9882341A597C21E0D40EE0F40B07260D53F84ADACA58587AA`；证书 SHA-256 与 0.1.15 一致。

**发布**

- 提交 `e2b529a feat: 0.1.16 四项界面小修与构建 JDK 兜底`，推送 `main`；随后 `8ff095c docs: 记录 0.1.16 已推送 main`。
- tag `v0.1.16` 指向 `8ff095c`；GitHub Release 标题 `v0.1.16`，Release ID `459445063`，https://github.com/moanet/GuitarShell/releases/tag/v0.1.16 。
- APK asset ID `796001994`，https://github.com/moanet/GuitarShell/releases/download/v0.1.16/GuitarShell-0.1.16-release.apk 。
- 远端 APK 复核 `4,493,972` 字节、SHA-256 `12D35A7635DB8BB9882341A597C21E0D40EE0F40B07260D53F84ADACA58587AA`，与本地一致。

## 0.1.15 — 分享卡定稿与双自定义背景（已发布，2026-11-26）

> 版本号 `0.1.15` / `versionCode 121`。只改练习分享卡与其背景设置：六套默认背景定稿，自定义背景从 `6+1` 扩为 `6+2`，压暗范围放宽到 `0%–90%`。不新增卡片模板，不改数据模型、读谱、节拍器、调音器、云同步与备份格式。

**分享卡视觉定稿**

- 六套背景继续使用不对称编辑排版：左上品牌与日期，左侧超大练习时长，右侧两行打卡统计，下方「今日主练」，页脚右半段金线加格言。
- 页脚蜗牛定稿：细线同心壳、身体不填色、无拖尾、头部左侧无竖线、触角两段轻弧；中央不再放音孔或同心圆。
- 卡片固定 1080×1440；六套背景 id 与参数保持不变。

**双自定义背景**

- 背景色板从 7 个扩为 8 个：6 套默认 + 2 套自定义；每套自定义仍只承载一张图，不是同卡叠两张图。
- 两套自定义各自保存图片、裁切结果与压暗值：第 1 套沿用 `gs_share_bg_asset` / `gs_share_bg_dim`，第 2 套使用 `gs_share_bg_asset_2` / `gs_share_bg_dim_2`；旧自定义自动成为第 1 套。
- 两个自定义入口各自有缩略图、更换、移除与独立压暗；切换时互不覆盖。
- 压暗滑块改为 `0%–90%`、步进 2、默认 `30%`；修复 `Number(value) || 60` 会把 `0` 当成默认值的问题。
- 孤儿清理同时保留两套自定义背景资产，避免第二套被误删。

**验证**

- `npm run check` 通过：`v0.1.15，45 个 JS 文件，SW 缓存与版本一致`（发布时含尚未剥离的制谱引擎原型）。
- 发布后整理：原型代码移出版本库，现为 `v0.1.15，38 个 JS 文件`；原型不计入发行检查。
- `gs_023.py` 360 / 320 均 **136/136**：8 个色板、两个自定义入口、第二套裁切与缩略图、默认 30%、0% 下限、两套压暗值独立持久化、移除回退。
- `gs_022.py` 与 `gs_018.py` 360 宽通过；本版未改读谱、层级与手势，冒烟无回归。
- release APK `4,485,708` 字节，SHA-256 `32C4A077031656F5B65126F6A3B1E8A819475505ED302D242548613F33E444B2`；`versionCode 121` / `versionName 0.1.15`；证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。

**发布**

- 提交 `c20e9f4 feat: 0.1.15 分享卡定稿与双自定义背景`，推送 `main` 与 tag `v0.1.15`。
- GitHub Release `v0.1.15`：Release ID `459320875`，APK asset ID `795578839`，https://github.com/moanet/GuitarShell/releases/tag/v0.1.15 。
- 远端 APK 复核 `4,485,708` 字节、SHA-256 `32C4A077031656F5B65126F6A3B1E8A819475505ED302D242548613F33E444B2`，与本地一致。

**内部**

- 制谱引擎 M1–M3 是**本地实验，不入库**：原型代码在 `js/sheet/proto/`，验收脚本在 `tests/sheet-m*.test.mjs`，两者已从版本库移除并由 `.gitignore` 排除；`scripts/check.mjs` 对 `js/sheet` 整棵子树豁免发行检查，`sw.js` 不含相关缓存项。
- 三组 Node 测试本地可跑：M1 31 条、M2 16 条、M3 22 条，共 69 条通过；尚未接入 App 界面，不改变用户行为。

## 0.1.14c — 设置页瘦身与手势收口（已构建并真机验收，2026-11-24）

> 版本号 `0.1.14c` / `versionCode 120`。只改全局设置抽屉的信息层级、密度与手势，不改备份 / 恢复 / 清空 / 云同步 / 存储数据行为。与 `0.1.14a` 分享卡片、`0.1.14b` 自定义背景合并为一个 `v0.1.14c` Release。

**抽屉骨架**

- 宽度由 `min(88vw,380px)` 改为 `80vw / max-width:360px`；360 实测 `288px`、320 实测 `256px`，无横向溢出。
- 分区固定为 外观 → 数据与备份 → 云同步 → 存储与缓存 → 关于；头部去英文 eyebrow，标题 20px、副标题 10.5px；body / card / 按钮整体收紧；Shadow DOM 全元素 `box-sizing:border-box`，空状态不占位。

**外观与数据**

- 外观改为两等分分段控件，保留 `data-theme-choice` / `themeDeep` / `themeLight` / `aria-pressed`；每段三枚 6px 主题色点，文案「深夜琴房」「暖纸日光」，选中主色底 + 描边；点按即切换、全站同步。
- 数据与备份合并为一张卡：`10 份乐谱 · 13 条练习` 单行裸统计，备份 / 恢复并排，清空改为右对齐文本按钮；说明缩短为「备份含乐谱、进度、书签与练习记录；Android 存到 Download/GuitarShell。」

**云同步、存储与关于**

- 云同步压缩为标题、单行说明、状态与右侧「打开」同行；说明「坚果云 WebDAV · 手动上传 / 下载，密码本机加密。」
- 存储卡默认折叠：标题行常驻显示总占用与箭头，展开后显示曲谱 / 图片缓存、配额与张数、两个清理按钮；重新打开设置回到折叠并把 body 滚回顶部。张数提示由「自定义背景」缩为「背景」，避免窄屏末字换行。
- 关于卡压缩：GitHub 图标移到标题行右侧，36px 图标、名称、版本与简称；说明改为两行「零构建 Web Components / 无账号 · 默认不上传。」

**手势**

- 右滑关闭：水平位移 >10px 且明显压过纵向才判定；松手 `dx≥64` 且 `dx > |dy|*1.5` 关闭；纵向优先不误关；第二根手指落下即取消主指针判定；关闭后 450ms 吞掉 click，避免滑过按钮误触；`open()` 重置抑制、折叠与滚动位置。
- Android WebView 部分机型不派发横向 `pointermove`，真机右滑首次失效；补 `touchstart / touchmove / touchend` 兜底，阈值与 pointer 一致，横向才 `preventDefault`，纵向滚动不受影响。
- 点遮罩沿用 `bindBackdrop`，只在遮罩按下与抬起同点关闭；Esc 与 Android 返回键仍走 `ui-layer` 只关抽屉。

**验证**

- `npm run check` 通过：`v0.1.14c，38 个 JS 文件，SW 缓存与版本一致`。
- `gs_023.py` 360 / 320 均 **129/129**：新增抽屉宽度、分区顺序、两段控件与切换、数据合并、清空文本按钮、存储折叠 / 展开 / 箭头 / 重开回折叠、配额张数、无横向溢出、点遮罩关闭、短横滑、纵向滚动、双指横滑、右滑关闭；旧存储断言改到「背景」。
- release APK `4,461,833` 字节，SHA-256 `0ADE3E8DDDEB43E7B72E2C0E75A89BD6FEE31C92A6EB98F5E3AE783446158C97`；`versionCode 120` / `versionName 0.1.14c`；证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 真机 `ca14b16` 覆盖安装：10 张谱 / 13 条练习保留；首页 `v0.1.14c`；设置五分区一屏、外观切换深浅、存储折叠与展开、点外部关闭、短横滑不关、纵向滚动不关、右滑关闭、返回键关闭均通过；云同步弹窗、备份落盘与恢复文件选择器均可用。
- 备份按钮实测生成 `Download/GuitarShell/GuitarShell-backup-20261124-233125.json`，未覆盖旧备份、未改写数据。

**状态**

- 与 0.1.14a / 0.1.14b 合并发布 `v0.1.14c`：GitHub Release `456978682`，APK asset `787794514`；远端下载 `4,461,833` 字节、SHA-256 `0ADE3E8DDDEB43E7B72E2C0E75A89BD6FEE31C92A6EB98F5E3AE783446158C97`，与本地一致。

## 0.1.14b — 自定义背景与轻量裁切（已构建并真机验收，2026-11-24）

> 版本号 `0.1.14b` / `versionCode 119`。给练习卡片加第 7 套「自定义背景」：相簿选图 → 3:4 轻量裁切 → 1080×1440 JPEG → 压暗蒙版 → 资产统计与孤儿清理。六套预设背景参数与卡片坐标不变，不升 IndexedDB 版本，不上传任何图片。

**第 7 个色板与工具行**

- 预览色板 6 → 7：末尾 28px「自定义」入口，无图时虚线 `＋`，有图时缩略图 + 暖色选中描边；窄屏 320 横向滚动，不压缩预设色板。
- 选中自定义后出现工具行：`压暗 60%` 滑块（60–90、步进 2）、`更换图片`、`移除`；未选中时工具行隐藏，已存资产和指针保留，切回预设不删除。
- 处理期间保存 / 分享 / 曲名 / 色板 / 滑块 / 更换 / 移除互斥禁用，文案「正在处理背景…」；取消选图静默恢复，不弹错误。
- 移除采用“两次点击”内联确认（第一次变「再点一次移除」，3 秒复原），避开 `app-dialog` 层级低于预览的问题。

**轻量裁切页**

- 新增 `js/components/share-bg-crop.js`：fixed z-index 1470，独立 `ui-layer`，返回键只关裁切页；取景框 3:4（360 宽实测 300×400，320 宽 266×354.65），初始 `cover` 铺满、1.0×。
- 单指 / 鼠标拖动定位，双指 1×–3× 捏合，双击或「恢复居中」复位；边界钳制，任何时候不露黑边。
- 确认按同一映射导出 1080×1440：`scale=max(1080/iw,1440/ih)*zoom`、`sw=1080/scale`、`sh=1440/scale`、`sx=cx-sw/2`、`sy=cy-sh/2`；屏幕坐标与缩放比不写入资产。
- 点遮罩 / 关闭 / 取消 / 返回键都不改背景；处理失败 toast「图片处理失败：…」保持裁切页可重试。
- 修复 `open()` 竞态：先 `_setBusy(true)`，加载完成再启用按钮；回归以 `dataset.zoom==='1.00'` 为就绪条件。
- 真机补修双击：触屏 WebView 不触发 `dblclick`，改为手动判定——`pointerup` 单指、非 mouse、位移 ≤8px、间隔 <320ms，且距上次 tap <36px / <340ms 时复位；`open()` 清空 `lastTap/tapStart/pointers`。

**压暗与卡片**

- 新增 `js/services/share-bg.js`：`gs_share_bg` / `gs_share_bg_asset` / `gs_share_bg_dim` 三键；选图、解码、压缩、资产增删、失效回退集中管理。
- 压缩：优先 `createImageBitmap`，回退 `Image` + object URL；输出 JPEG 1080×1440，质量 `0.82 → 0.72 → 0.62`，>900 KB 拒绝，源图 >20 MB 拒绝；保留无裁切页的自动中心裁切入口作为数据层回退。
- `share-card.js` 新增 `CUSTOM_SHARE_BG`：strong `#FBF4E9`、muted `#F1E9DE`、accent `#F0B67A`；黑底 cover 绘制 + 全局压暗 + 上下渐变 + 0.38 径向暗角；`dataset.background='custom'`、`dataset.customDim`。
- 压暗范围从初版 70–90 / 默认 78 调为 **60–90 / 默认 60**：78% 时卡片接近全黑；按纯白图测算，60% 下 strong ≈5.26:1、muted ≈4.77:1、accent ≈3.19:1，满足 ≥5 / ≥4.5 / ≥3。
- 修复默认值 bug：`localStorage` 空值时 `Number(null)=0` 被钳到 70%，现空值直接返回 60。

**资产、统计与清理**

- 复用 `assets` store，`kind:'share-bg'`、无 `scoreId`，字段 `blob/mime/width/height/bytes/sourceName/createdAt`；不升 `DB_VERSION`。
- 替换顺序：先新增资产、写指针、切 `custom`，再删旧资产；旧资产删除失败留孤儿。移除先清指针再删资产，删除失败仍回退 `walnut`。指针失效 / 类型不符 / 图片损坏时清指针并回退。
- `storage-stats.js` 新增 `backgroundCount/backgroundBytes/imageCount/imageBytes`；`usage` 无精确估算时改为 `scoreBytes + imageBytes`。
- `findOrphanAssets()`：`share-bg` 仅保留 `gs_share_bg_asset` 指向者，其余判孤儿；未知 kind 判孤儿；当前使用中的背景即使选预设也保留；封面规则不变。
- 设置页第三格改「图片缓存」（id 仍 `coverUsage`），配额提示「封面 X 张 · 自定义背景 Y 张」，清理说明明确只删失去引用的封面与背景副本；`清理封面缓存` 仍只删 `kind==='cover'`。

**相簿兼容修复**

- 小米设备上系统 `ACTION_PICK_IMAGES` 的 `PhotoPickerActivity` 创建后立即 `app-request finish`，直接 `am start` 同样秒退，表现为点 `＋` / 导入「从相簿选择」无反应；属设备 / MediaProvider 问题。
- `GalleryPickerPlugin.java` 新增 `buildMiuiGalleryIntent`：`Build.MANUFACTURER` 为 Xiaomi 且 `com.miui.gallery/.picker.PickGalleryActivity` 可解析时优先 `ACTION_GET_CONTENT` + `CATEGORY_OPENABLE` + `image/*`（多选带 `EXTRA_ALLOW_MULTIPLE`）；否则 Android 13+ Photo Picker，再退 `OPEN_DOCUMENT`、`GET_CONTENT`。修复后单张与多选均正常。

**验证**

- `npm run check` 通过：`v0.1.14b，38 个 JS 文件，SW 缓存与版本一致`；`package.json` 使用 `0.1.14-b`，展示版本统一 `0.1.14b`。
- `gs_023.py` 在 360 / 320 均 **111/111 通过**：新增处理输出尺寸与中心裁切、资产/指针、统计、孤儿保护、清封面不删背景、移除回退、3:4 与 1× 初始、双指 2×、恢复居中、确认 custom、工具行、缩略图、默认 60%、滑块 70% 重绘、持久化、对比度、替换资产 8→9、旧资产删除、二次确认移除、回退 felt。
- release APK `4,460,163` 字节，SHA-256 `17E732A3E6D8342532A4D39354FFE3AF3DE827E186C91F77AE85743A908253E8`；`versionCode 119` / `versionName 0.1.14b`，证书 SHA-256 保持 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 真机 `ca14b16` 覆盖安装：10 张谱、13 条练习保留；相簿拉起、裁切、单指拖动、恢复居中、双击复位、确认导出、预览、压暗 60%↔88%、保存到相簿、更换、二次确认移除、设置统计「图片缓存 392 KB / 封面 6 张 · 自定义背景 1 张」、清理未引用均逐项通过；保存卡片为 `GuitarShell-practice-20261124-2229.png`（1080×1440，1,865,714 字节）。
- 真机误导入的测试谱 `GS_testbg-…` 已删除，书架恢复 10 份。

**状态**

- 提交并推送 `main`；tag / GitHub Release 仍按既有节奏压到 `0.1.14c` 验收后统一发布。

## 0.1.14a — 练习卡片核心（已构建并真机验收，2026-11-24）

> 版本号 `0.1.14a` / `versionCode 118`。只做分享卡片：新版式、60 条格言、6 套参数化背景、原生保存相册与预览底栏。六套背景视觉仍是**暂定稿**，后续会继续调整；不改读谱、书架、禅定、拆分与云同步，不升 IndexedDB 版本。

**版式与格言**

- 卡片重新收口为 1080×1440：logo 48px 与品牌中线对齐；标题 / 日期 baseline 240；主数字 190px；两列裸文字统计 baseline 730；主练标签 32px / 898、曲名 49px / 988；页脚线 1242、题记右对齐 1338。
- 去掉 BPM、竖纹、35 下划线、统计盒框、底部 `GUITAR SHELL` 和「本地练习记录」；`walnut` 保持原渐变 + 暗角，不再加竖向木纹。
- 新增 `js/services/quotes.js`：60 条格言全部启用，字段压到 `{id,text,lang,author,source}`；FNV-1a 32bit + `gs-quote-v1-YYYYMMDD` 按日抽取，同日稳定；卡片只显示正文，不显示作者 / 出处，句尾不画 `。` / `.`。
- 曲名独立开关：默认隐藏；打开后显示今日时长最长的一条，超宽截断；格言始终留在页脚，不随曲名开关变化。

**六套背景（暂定）**

- `walnut` 深胡桃木、`oak` 浅橡木、`linen` 亚麻纸、`felt` 墨绿台呢、`brass` 炭黑黄铜、`midnight` 午夜蓝。
- 统一 `drawBackground(ctx, preset)` + 种子化纹理 / 噪点瓦片，避免六份绘制代码；浅色两套用深墨文字，深色四套用米白文字。
- 预览曲名开关下加 6 个 28px 色板，选中暖色描边；选择写入 `localStorage gs_share_bg`，重开沿用。
- 当前纹理、配色与色板样式均标记为暂定，后续仍会继续改；参数化结构、持久化与对比度验收不回退。

**保存与分享**

- `ShareCardPlugin.java` 重写为分享 / 保存共用 PNG 解码校验；新增 `saveToGallery`：Android 10+ 走 MediaStore 写 `Pictures/GuitarShell`（`IS_PENDING`），Android 6–9 申请 `WRITE_EXTERNAL_STORAGE` 后写公共 Pictures 并扫描；失败删除半成品，文件名清洗并强制 `.png`。
- JS 新增 `saveShareCard` / `shareShareCard`：原生走相册或系统分享；网页保存走下载，分享仅在 `navigator.canShare({ files })` 时显示并优先 `navigator.share`。
- 预览底栏改为「保存到相册」主按钮 `flex:2` + 「分享」次按钮 `flex:1`，去掉底部「取消」；保存 / 分享完成后都不自动关闭预览。
- 忙时按钮文案「正在保存… / 正在打开…」，两按钮、曲名开关和背景色板互斥禁用；保存失败 toast 明确原因，预览仍可重试。

**验证**

- `npm run check` 通过：`v0.1.14a，36 个 JS 文件，SW 缓存与版本一致`；`package.json` 使用合法 semver `0.1.14-a`，展示版本统一为 `0.1.14a`。
- `gs_023.py` 在 360 / 320 均 **75/75 通过**：统计与 Blob 大小、封面 / 孤儿清理、卡片尺寸、60 条格言、6 套背景 hash 互异、色板 28px、默认 / 持久化、文字对比度、底栏 2:1 与无取消、网页分享显隐、保存 / 分享忙时互斥、保存失败提示、预览保持打开、原生 `saveToGallery` / `share` mock 和全程零 WebDAV。
- release APK `4,448,777` 字节，SHA-256 `929E3A3C3E241A46E28D9146E1E4A3EA6036ADE80AD66FC3AB15502C71D5C084`；`versionCode 118` / `versionName 0.1.14a`，证书 SHA-256 保持 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 真机 `ca14b16` 覆盖安装：10 张谱、13 条练习与封面保留；首页徽标 `v0.1.14a`；记录页 155 分钟 / 今日 3 次 / 连续 3 天。
- 真机保存：`/sdcard/Pictures/GuitarShell/GuitarShell-practice-20261124-2121.png`，626,207 字节，PNG 1080×1440；MediaStore 行 `width=1080 / height=1440 / relative_path=Pictures/GuitarShell/`；系统相册打开可看，保存后预览不关闭并 toast「已保存到相册」。
- 真机分享：MIUI 系统分享面板显示 PNG 缩略图与文件名；取消返回后预览仍在。

**状态**

- 功能与文档完成后提交并推送 `main`；tag / GitHub Release 仍按既有节奏压到 `0.1.14c` 验收后统一发布。

## 0.1.13 — 存储与缓存 + 练习卡片分享（已并入 v0.1.14c，2026-11-24）

> 版本号 `0.1.13` / `versionCode 117`。只加「能看清空间、能安全清缓存」和「把今天的练习生成一张图」两件事；不改读谱、禅定、书架、拆分与云同步，不升 IndexedDB 版本。

**存储与缓存**

- 全局设置「数据管理」与「云同步」之间新增「存储与缓存」卡：三格显示总占用 / 曲谱文件 / 封面缓存，副行显示系统配额、持久存储状态与封面张数。
- 总占用取 `navigator.storage.estimate().usage`，提示明确「系统统计（含网页缓存）」；系统不提供精确值时退化为曲谱 + 封面合计。曲谱文件按 `fileBlob.size` 求和、封面按 `assets` 的 `bytes` 求和，都不解码图片。
- 打开设置时调用一次 `navigator.storage.persist()`，结果只影响提示文案，不阻塞、不弹错；`granted` 记入 `localStorage gs_storage_persist`。
- 「清理封面缓存」：单事务删除全部 `kind === 'cover'` 资产并把乐谱 `coverAssetId` 置空，弹窗列出张数与预计释放；乐谱、进度、书签、标签、练习记录都不动。清理后书架下次进入按需重建，冷启动实测从 9 张（含 3 张旧孤儿）重建为 6 张。
- 「清理未引用缓存」只删 `scoreId` 无主或 `coverAssetId` 不指向它的孤儿资产；无孤儿时只提示「没有未引用的缓存」，不弹确认。
- 新增 `js/services/storage-stats.js`；`db.js` 新增 `getAllAssets()`、`clearCoverAssets()`、`deleteAssetsByIds()`。

**练习卡片分享**

- 记录页「练习趋势」标题行右侧新增「📤 分享卡片」。今日无记录只提示，不生成空卡。
- 新增 `js/services/share-card.js`：按本地 00:00–次日 00:00 统计今日分钟与最高 BPM，连续打卡含今天向前算；Canvas 绘制 1080×1440 PNG，固定深木色底、木纹、Logo、日期、大号分钟、BPM / 连续打卡两块、可选「今日主练」与「本地练习记录 · 不上传任何数据」页脚。曲名默认隐藏，取今日时长最长一条，超宽自动截断。
- 卡片版式经过一次真机观感调整：主数字、统计块与曲名下移并加大统计块高度，3:4 版面上下更均衡。
- 新增 `js/components/share-preview.js`：预览浮层含曲名开关、取消与分享按钮，注册层级栈，返回键 / 遮罩可关。
- 新增原生 `ShareCardPlugin.java`：PNG 写入 `cacheDir/cards/`，经现有 FileProvider 发 `ACTION_SEND` 系统分享面板；网页端仍用 `<a download>` 下载。两条通道都不发网络请求。

**验证**

- `npm run check` 通过：`v0.1.13，35 个 JS 文件，SW 缓存与版本一致`。
- `gs_023.py` 在 360 / 320 均 **26/26 通过**：统计数字与 Blob 大小一致、封面清理后指针置空且乐谱保留、封面可重建、孤儿清理只删孤儿、卡片 1080×1440、默认无曲名、开关前后像素变化、网页下载触发、全程零 WebDAV 请求。
- release APK `4,441,306` 字节，SHA-256 `A80478B5D1E5120FB20AF6968CAAF1E0796E42193DB1BF1804AEDA7F590DCF3E`；`versionCode 117` / `versionName 0.1.13`，证书 SHA-256 保持 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 真机 `ca14b16` 覆盖安装：10 张谱 / 11 条练习保留，徽标 `v0.1.13`；设置卡三格与提示正常；封面清理弹窗 9 张 / 252 KB，执行后 `0 B`，冷启动后重建 6 张 / 186 KB；未引用缓存空态提示正常；补打卡 30 分钟 / 120 BPM 后预览卡片、曲名开关与 MIUI 分享面板均通过。

**状态**

- 已提交 `2d055ca feat: 0.1.13 存储统计与练习卡片分享` 并推送 `main`；未单独创建 tag / GitHub Release，改动随 `v0.1.14c` 发布。

> 版本号 `0.1.12b` / `versionCode 116`。只读书架布局与禅定交互，不改数据层、读谱格式与既有功能。

**书架**

- `.shelf-view` 补 `min-height:0`、`overflow-y:auto`、`-webkit-overflow-scrolling:touch` 与 `overscroll-behavior:contain`，成为独立纵向滚动容器；条目多时在书架内部上下滑，外层栏目不动。
- 手机 2 列（≤340px 单列），卡片改成横向：左封面、右书名 / 类型 / 标签；封面固定 84px 宽、3:4，不再被挤扁。
- 卡片加 `box-sizing:border-box` 与 `min-height:148px`。此前 CSS Grid 会在条目变多时把卡片压成 18px 的细条，内容被 `overflow:hidden` 裁掉，书架因此永远撑不出滚动高度；固定最小高度后卡片与滚动同时恢复。
- 书名 13px、最多两行，类型 10px，标签完整显示。点击、编辑、删除与批量管理逻辑不变。

**禅定模式**

- 锁定后 `wheel` / `touchstart` / `touchmove` / `pointerdown` / `pointermove` 全部拦截，不再手动修改 `scrollTop/scrollLeft`；`:host(.zen-active) .viewer` 设 `overflow:hidden` 与 `touch-action:none`，手指与鼠标滚轮都不能滚动。
- `:host(.zen-active) .toolbar { display:none !important; }`，阅读工具栏不再只是隐藏，而是完全不占位；谱面顶部上移到 App 头部下方，长谱 / 多页谱获得更多纵向空间。
- 轻点浮出解锁条、长按 1.5 秒解锁、`L` 短按 / 长按行为不变；解锁后工具栏与正常滚动恢复。

**验证**

- `npm run check` 通过：`v0.1.12b，32 个 JS 文件，SW 缓存与版本一致`。
- `gs_022.py` 360 / 320 通过：新增 `cardHeight >= 140`、书架 `scrollHeight > clientHeight`、`scrollTop` 可变化，以及禅定 `toolbarDisplay:none`、`viewerOverflow:hidden`、`viewerTouchAction:none`、滚轮前后 `scrollTop` 不变。
- release APK `4,429,070` 字节，SHA-256 `8DC2893860C5DA518C5018C4D3B97FA84491AD298D8C3D0E58884F12871322BF`；`versionCode 116` / `versionName 0.1.12b`，证书 SHA-256 保持 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 真机 `ca14b16` 覆盖安装：原谱与练习记录保留；书架 2 列 4 行，封面 84×112，书名 / 类型 / 标签完整；14 张谱时可在顶部与底部之间自由滚动。禅定下工具栏消失，上滑前后画面一致，点击浮出解锁条，长按解锁后恢复。
- 临时 4 张“溢出测试”谱已从书架批量删除，`/sdcard/Download/GuitarShell/` 下临时文件已清理。

**状态**

- 已提交 `ae99976 feat: 0.1.12b 书架滚动与禅定锁屏优化`，推送到 `main`，创建并推送 tag `v0.1.12b`。
- 已发布 GitHub Release `v0.1.12b`（Release ID `456404769`，https://github.com/moanet/GuitarShell/releases/tag/v0.1.12b），APK asset 已上传。

## 0.1.12a — 禅定模式阅读化修正（已构建并真机验收，2026-11-24）

> 版本号 `0.1.12a` / `versionCode 115`。只修 0.1.12 禅定模式的阅读体验，不改数据层、读谱格式与既有功能。

**禅定模式**

- 锁屏遮罩改为完全透明并 `pointer-events:none`，谱面亮度、滚动与双指缩放不再被遮罩阻断；禅定时只隐藏阅读工具栏、缩放控件、迷你节拍器、相邻谱例翻页热区与进度横幅，避免误切谱。
- 解锁按钮默认隐藏；在谱面上轻点（650ms 内、位移不超过 10px）才从底部浮出紧凑解锁条，双指缩放和拖动不会误触发。
- 长按解锁从 3 秒缩短到 1.5 秒，按钮内进度条同步；短按、移出、取消和窗口失焦都会取消计时。
- 桌面 `L` 短按进入禅定；锁定后按住 `L` 1.5 秒解锁，`keyup` 或窗口失焦取消。锁定期间 `PageDown`、`+`、`Space`、`Esc` 等快捷键被拦截。

**试用谱例**

- 新增 `samples/trial-scores/`：`试用-小星星.txt`、`试用-茉莉花.cho`、`试用-送别.md`、`试用-晨练和弦.cho`，覆盖 TXT / ChordPro / Markdown 三种格式，均为 UTF-8。
- 4 份文件已推送至真机 `/sdcard/Download/GuitarShell/`，可直接从导入入口选择试用。

**验证**

- `npm run check` 通过：`v0.1.12a，32 个 JS 文件，SW 缓存与版本一致`。
- `gs_022.py` 在 360 / 320 通过：透明遮罩、点击浮出、短按 1 秒仍锁、1.7 秒解锁、`L` 短按进入与长按解锁、锁定期快捷键拦截。
- release APK `4,428,909` 字节，SHA-256 `1F62F7DD15B0CCE25E8E006992C1E941B7DB281A8144BAC704A7D46D076572E7`；`versionCode 115` / `versionName 0.1.12a`，证书 SHA-256 保持 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 真机 `ca14b16` 覆盖安装：书架与练习数据保留，书架徽标 `0.1.12a`；透明禅定下谱面完整可见，点击浮出解锁条，长按 1.7 秒解锁并恢复工具栏。

**状态**

- 本轮未单独创建 tag 或 GitHub Release，改动随 `v0.1.12b` 发布。

## 0.1.12 — 读谱底座（已发布 v0.1.12，2026-11-24）

> 版本号 `0.1.12` / `versionCode 114`。把读谱页从“文件查看器”补成阅读底座：PDF / 图片封面、TXT / Markdown / 轻量 ChordPro、禅定锁屏、桌面键盘。不做 OMR、页段/行段循环、自动滚屏、文本书签/目录/搜索、蓝牙踏板。

**数据与格式**

- `DB_VERSION` 从 `3` 升到 `4`，新增 `assets` store（`keyPath: 'id'`、`autoIncrement`、`scoreId` 索引），封面资产与 `scores` 分表存放。
- `scores` 新增 `format` / `pageCount` / `coverAssetId`；`deleteScore` 在 `[scores, assets]` 事务中级联删除该谱资产，`clearAllData` 清空 `assets`。
- 备份 schema 从 `2` 升到 `3`，导出/恢复保留 `format`、`pageCount`；不导出封面资产，恢复后按需重新生成。
- 新增 `js/services/score-format.js`：显式 `format` 优先，其次 PDF / 图片 MIME 与扩展名，再次 `text/plain` / `text/markdown` / `.txt` / `.md` / `.markdown` / `.cho` / `.chordpro`；未知格式不再静默当图片。

**封面与书架**

- 新增 `js/services/cover-cache.js`：PDF 用现有 `pdf.js` 只渲染第 1 页，宽 320px、最大高 520px、暖白底、JPEG 0.78；图片等比缩到 320px；文本谱不生成封面。
- 封面写入 `assets` 并回填 `coverAssetId` / `pageCount`；同谱复用，并发请求复用同一 Promise；资产丢失时清指针重生成；失败只 `console.warn`，不阻塞书架。
- 书架卡片改为 3:4 封面、无封面时 `📄` / `🖼️` / `📝` 占位；先出占位再异步补封面；底部显示 `PDF · N 页` / `图片` / `TXT` / `MD` / `CHO`；标签徽标改静态块，避免与封面重叠。

**文本谱**

- 新增 `js/services/text-score.js`：去 BOM、统一换行、去 NUL；支持 `{title/artist/capo/key}`、`{section}`、`{comment}`、`{start_of_*}`、Markdown 标题、`【段落】`、`[主歌]`、纯和弦行与行内 `[C]`。
- 阅读页新增 `.text-sheet`：标题 / 作者 / Capo / Key、段落标题、和弦行、行内和弦着色；等宽、`pre-wrap`、最大宽 900px，保留空格换行。
- 当前阅读行按视口 46% 高度高亮，滚动后用 rAF 节流更新；缩放改为字号缩放。
- 文本谱进度按“第 1 页 + 滚动比例”保存/恢复；隐藏书签和拆分；保留返回、打卡、存进度、迷你节拍器、缩放 / 全屏。

**禅定锁屏**

- 缩放控件新增锁按钮；锁定后全屏遮罩覆盖谱面、工具栏、翻页热区、迷你节拍器与缩放控件，显示“禅定模式 / 长按 3 秒解锁”与 3 秒进度圈。
- 必须连续长按 3 秒；松手 / 移出 / 取消重置。锁定期间返回键被层级栈吞掉，不关闭阅读页；关闭阅读页强制解锁。
- 锁定不停止已播放的迷你节拍器；键盘只提供锁定，不提供解锁绕过。

**桌面键盘**

- 阅读页无弹窗、输入框未聚焦时：`PageUp` / `PageDown` 翻屏，`↑` / `↓` 滚 80px，`Home` / `End` 到顶/底，`+` / `=` / `-` 缩放，`F` 全屏，`L` 锁定/解锁，`Space` 播放/暂停迷你节拍器，`Esc` 先退全屏、再关阅读页。
- 弹窗、拆分选择器、书签面板、记录弹窗打开时不拦截；`contenteditable` / 输入框聚焦不拦截。

**Android 文件选择器边界**

- 真机发现 DocumentsUI 把 `.cho` 识别为 `application/octet-stream`（显示 BIN），原 `accept` 只写扩展名时文件灰显不可选。
- `inputSingleFile` / `inputMobileFile` 的 `accept` 增加 `application/octet-stream`；格式仍由 `detectScoreFormat` 判定，未知二进制只计失败，不会被当成图片。

**测试**

- `npm run check` 通过：`v0.1.12，32 个 JS 文件，SW 缓存与版本一致`。
- 新增 `tests/browser/gs_022.py`（端口 `9357`）：文本三格式导入与渲染、滚动高亮、58% 进度恢复、PDF 封面 320×427、锁屏短按/长按/返回键、键盘七键、IndexedDB v4 三 store；320 / 360 均通过。
- `gs_015` / `gs_016` / `gs_018` / `gs_019` / `gs_020` / `gs_021` 全量复跑通过；旧脚本固定 `indexedDB` 版本 3 改为按当前版本打开，兼容 DB v4。
- release APK `4,428,186` 字节，SHA-256 `9339ED821C605020E36A968CFE8EA8C8E0E68DBC91D70B97989D29F74E33CBEB`；包名 `com.guitarshell`，`versionCode 114` / `versionName 0.1.12`，`minSdk 22` / `targetSdk 34`，v1 / v2 签名与证书 SHA-256 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E` 不变。
- 真机 `ca14b16` 覆盖安装：版本 `0.1.12`，原 6 张乐谱 / 10 条练习保留，老 PDF 卡自动补封面；真机导入 TXT / MD / CHO 并通过 DocumentsUI 选择 `.cho`，文本标题/段落/行内和弦渲染正确；锁屏短按 1 秒无效、长按 3.4 秒解锁、遮罩正常。
- 测试谱与临时文件已从真机删除，最终书架恢复 6 张。
- 已推送 `main` 并发布 GitHub Release `v0.1.12`：`https://github.com/moanet/GuitarShell/releases/tag/v0.1.12`；Release ID `456339351`，APK asset ID `785820396`，远端下载复核 SHA-256 一致。

**边界**

- 不做 PDF / 图片 OMR，不做逐音评分与音频转谱。
- 不做页段 / 行段循环、自动滚屏、节拍器联动滚屏。
- 不做文本谱书签 / 目录 / 搜索 / 手动行锚点。
- 不做蓝牙键盘 / 踏板映射，不做长按快进；不改云同步协议，封面资产不进备份。

## 0.1.11b — 双主题 UI 联动与顶部导航分割线（已发布 v0.1.11b，2026-11-23）

> `0.1.11a` 仅作为本地真机试用标记，不单独发布；`v0.1.11b` 汇总 `0.1.11` 之后的两轮 UI 收口。版本号 `0.1.11b` / `versionCode 113`。

**日间模式启动动画**

- `android/app/src/main/assets/splash.html` 合并为单文件双主题版本：原生通过 URL hash `#deep` / `#light` 选择主题，页面在 head 最前面读取 hash 落 `html[data-theme]`，避免先闪错色。
- 深色沿用原生产版；日间模式使用暖纸底色、棕色轨道与浅色文字，中心同心圆对齐 `icon-gShell-flat-light.svg` 的黑 / 棕 / 黑三层结构。
- 几何、随机起点、10 秒一圈、16 段拖尾、80° 实体段、0.45 不透明度与三点闪烁均未改；保留 `prefers-reduced-motion` 降级。
- `MainActivity` 新增原生主题偏好 `gs_native/gs_theme`，冷启动读取主题后加载对应启动层，并同步状态栏、导航栏；`ThemeBarsPlugin.setTheme()` 负责持久化，保证下次冷启动跟随当前主题。

**界面图标联动**

- `js/services/theme.js` 新增 `FAVICON_PATHS` 与 `syncThemeImages()`；切换主题时同步页头品牌图标、全局设置「关于」图标与 32 / 192 favicon。
- 新增浅色图标 `icon-gShell-light-32.png` / `-192.png` / `-512.png`，已接入 `scripts/build-www.mjs` 与 `sw.js` 缓存清单。
- Android 桌面启动图标保持静态；系统启动窗口仍为固定深色底，日间模式冷启动可能有极短深色系统层。

**顶部导航分割线**

- `css/layout.css` 的 `.app-header` 去掉渐变底色、`box-shadow` 与 `backdrop-filter`，改为透明背景 + `border-bottom: 1px solid var(--line)`，与全局设置标题栏的分割线一致。
- 选中态标签去掉向外的 `0 4px 14px` 投影，只保留内高光，让四个标签与下方内容连成同一平面，不再有浮起的分割感。

**README**

- 「下载与安装」删掉历史版本与版本更新描述，只保留最新 Release 下载、安装说明、网页版入口与校验值指引。

**验证**

- `npm run check` 通过：`v0.1.11b，29 个 JS 文件，SW 缓存与版本一致`。
- Edge 360 宽双主题实测：日间 / 深色顶部均只保留 1px 分割线，选中标签无外投影；全局设置标题栏风格一致。
- release APK `4,417,334` 字节，SHA-256 `E858F6ED95CB8BBB6DCC3C1C4001B8FF4E8E06E21E3C8E33CC23B8B0E4DEDDA7`；包名 `com.guitarshell`，`versionCode 113` / `versionName 0.1.11b`，`minSdk 22` / `targetSdk 34`，v1 / v2 签名通过，证书 SHA-256 保持 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 已覆盖安装 `ca14b16`，书架 6 张乐谱与练习数据保留，书架徽标 `0.1.11b`；日间模式冷启动浅色启动动画与浅色状态栏正常。

**状态**

- 已推送 `main`；GitHub Pages 随 `main` 部署网页版。
- 已发布 GitHub Release `v0.1.11b`，APK 已上传并以 Release 页面为准。

## 0.1.11 — WebDAV 可恢复写入（已发布 v0.1.11，2026-11-23）

> 版本号已同步为 `0.1.11` / `versionCode 111`。只收口 WebDAV 写入技术债，不新增用户功能，不改备份格式与同步 UI。

**坚果云实测边界**

- `OPTIONS` 返回 `DAV: 2`，`Allow` 含 `MOVE`；普通 `MOVE` `201`。
- 目标已存在时 `MOVE` 返回 `409`，带 `Overwrite: T` 也不覆盖；不能单次 `MOVE` 原子替换。
- 单文件 `DELETE` 成功；空目录 `DELETE` 返回 `OperationNotAllowed`，与本版本无关。

**浏览器 CORS 边界**

- 自定义域名 `dav.noamet.ccwu.cc` 与 `workers.dev` 的 `OPTIONS` 只返回 `Access-Control-Allow-Methods: GET,PUT,DELETE,PROPFIND,OPTIONS`，缺少 `MOVE`，浏览器预检会直接拦截。
- 本地 `proxy/proxy.js` 原先同样缺少 `MOVE`，且没有重写 `Destination`；已同步放开 `MOVE`、把 `Destination` 指回 `https://dav.jianguoyun.com/...`，并去掉转发给上游的 `Host` / `Origin` / `Referer`。
- 自定义域名 Worker 不在本仓库内，未重新部署；App 端必须有 `MOVE` 失败后的兜底路径。

**可恢复写入**

- `js/services/webdav.js` 上传改为：`PUT <path>.uploading` → `PROPFIND` 校验 `getcontentlength` → `DELETE` 正式文件（404 视为首次上传）→ `MOVE` 临时文件到正式文件。
- 首次 PUT 仍走候选端点与 5xx 回退；临时文件写成功后，后续 PROPFIND / DELETE / MOVE 锁定同一端点，避免跨通道替换。
- 大小不一致时只删除临时文件，不碰正式文件；`DELETE` 旧文件失败时保留临时文件，错误提示“临时文件已保留”。
- `MOVE` 使用绝对 `Destination` 与 `Overwrite: F`，避免覆盖替换过程中另一台设备刚写入的文件。
- `MOVE` 被 CORS 预检拦截、代理不转发、返回 409 / 非 2xx 时，自动回退 `PUT 正式文件 → PROPFIND 校验 → DELETE .uploading`；回退失败保留临时文件。
- `download()` 在正式文件 404 时回退 `GET .uploading`；正式文件 200 但不是完整 JSON 时也改用临时文件；`sheet-reader.js` 不再在 `stat` 为 `exists:false` 时提前拦截下载。

**测试**

- 新增 `tests/browser/gs_021.py`（端口 `9356`）：正常序列 `PUT → PROPFIND → DELETE → MOVE`、`Destination` / `Overwrite`、大小不一致、MOVE 409 回退、CORS TypeError 回退、回退 PUT 失败、下载回退、半截 JSON 回退、无备份、首个端点 503 后锁端点，九组全部通过。
- `gs_015.py` mock 适配 `PUT / PROPFIND / DELETE / MOVE`，云同步取消、失败重试、退出确认全部通过。
- `gs_016.py` / `gs_018.py` / `gs_019.py` / `gs_020.py` 全部通过。
- `npm run check` 通过 `v0.1.11 / 29 个 JS`；`python -m compileall -q tests/browser` 通过。

**状态**

- 版本、`sw.js` 缓存名、`js/services/version.js`、`android/app/build.gradle` 已同步为 `0.1.11` / `versionCode 111`。
- release APK `4,373,460` 字节，SHA-256 `C6BAA0E6F4B3B437F399EB232DDB24643566B26179B42B9163CA87F82795CAAE`；包名 `com.guitarshell`，`minSdk 22` / `targetSdk 34`，v1 / v2 签名与证书指纹不变。
- 真机 `ca14b16` 覆盖安装成功，书架徽标 `0.1.11`，原有 6 张乐谱与 10 条练习记录保留。
- 真机用测试路径 `GuitarShell/backup-cors-test.json` 实际上传一次，上传完成、状态“本机已是最新”，测试连接显示“云端已有备份”；未触碰正式 `GuitarShell/backup.json`，自定义域名 CORS 不含 MOVE，因此实际走的是 PUT 回退。测试文件与遗留测试目录已由用户删除。
- 自定义域名 Worker 参考源码已补在 `proxy/cloudflare-worker.js`，包含 `MOVE` 放行与 `Destination` 重写；替换该 Worker 后即可走原子 `MOVE`。
- 2026-11-23 21:13 用户部署该 Worker 后再次上传，Cloudflare Worker Logs 确认 `MOVE https://dav.noamet.ccwu.cc/dav/GuitarShell/backup.json.uploading` 返回 `201`；自建域名已走原子替换，不再回退 `PUT`。
- 已推送 `main`；CI 与 GitHub Pages 工作流均成功，网页版已部署 `0.1.11`。
- 已发布 GitHub Release `v0.1.11`（Release ID `455427768`，tag 指向 `4aa7358`），APK asset ID `782951194`，远端下载复核大小 `4,373,460` 字节、SHA-256 与本地一致。

## 0.1.10 — 节拍器设置分组与说明（已发布 v0.1.10，2026-11-23）

> 版本号已同步为 `0.1.10` / `versionCode 110`。只调整节拍器设置面板的视觉分组、拍号快捷格、细分说明与定时快捷档；不关节拍引擎、存档结构、原生插件。
>
> 本 Release 同时汇总 `0.1.7` / `0.1.8` / `0.1.9` 三个开发版本的全部改动（均已并入 `v0.1.10`）。

**设置面板**

- 设置项从平铺改为 5 张卡片：基础节奏、重音与反馈、高级练习、节奏型、音频跟练与测速。卡片沿用全局设置抽屉的 `card-bg` / 1px 边框 / 16px 圆角 / 小图标卡头；面板仍是居中弹窗，不改成右侧抽屉。
- “拍号”快捷格移除 `8/8`，保留 `2/4`、`3/4`、`4/4`、`5/4`、`6/8`、`7/8`、`9/8`、`12/8`，4×2 两行；自定义输入仍支持 `8/8`，旧存档和旧节奏型不受影响。
- “拍内细分”每个按钮改为两行：短标签 + 8.5px 小字说明；`title` / `aria-label` 补完整说明，例如 `十·休3` 为“十六分音符，第 3 位休止”。桌面可悬浮查看，手机直接读小字。
- “倒计时自动停”增加 `3 / 5 / 10 / 15 / 20 / 30` 六个快捷片，一行 6 个；保留自定义分钟输入，默认仍 15。点快捷片只改时长，不自动开启倒计时。
- 节拍闪光条、震动反馈移到重音模式下方，改成“名称 + 一句说明”的两行结构；Swing、变速、倒计时收进“高级练习”；音频卡片标题改为“音频跟练与测速”。
- 设置弹窗关闭后再打开时回到顶部，不再停留在上次滚动位置。

**测试与真机**

- `npm run check` 通过 `v0.1.10 / 29 个 JS`；`python -m compileall -q tests/browser` 通过。
- 新增 `gs_020.py`，320 / 360 与深色 / 浅色通过：5 张卡片顺序、8 个拍号不含 `8/8`、自定义 `8/8` 可应用、11 个细分说明与 `title`、6 个定时片一行、点 `10` 与自定义 `7` 的状态同步、关闭重开回到顶部、无横向溢出。
- `gs_015.py`、`gs_016.py`、`gs_018.py`、`gs_019.py` 320 宽无回归。
- 真机 `ca14b16`（Android 13）覆盖安装成功，书架徽标 `0.1.10`、原有 6 张乐谱保留；设置面板顶部、初级 / 重音卡、定时卡、节奏型与音频卡均可滚动查看；点 `10` 后快捷片与自定义输入同步，恢复 `5` 后 HUD 显示 5 分钟；点 `十·休3` 后主界面细分同步，已恢复 `四分`；滚到底部关闭再打开，面板回到顶部。

**APK**

- release APK `4,371,265` 字节，`versionCode 110` / `versionName 0.1.10`，包名 `com.guitarshell`，`minSdk 22` / `targetSdk 34`，v1 / v2 签名通过，证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- SHA-256 `311EA1E6C236C0855B74EE63F60B94465CCF6D0825317FB474875691EDB45498`；路径 `dist/GuitarShell-0.1.10-release.apk`。
- 已提交并推送 `main`，创建 tag `v0.1.10` 并发布 GitHub Release，APK 已上传并复核。

## 0.1.9 — 原生相册导入（开发完成，真机验收通过，已并入 v0.1.10，2026-11-23）

> 版本号已同步为 `0.1.9` / `versionCode 109`。只做一件事：把 Android “从相册选择”从 WebView 文件选择器改为系统 Photo Picker，最多 20 张；不碰相机、PDF 文件选择与阅读页交互。

**原生 `GalleryPickerPlugin`**

- 新增 `android/app/src/main/java/com/guitarshell/GalleryPickerPlugin.java`，`@CapacitorPlugin(name = "GalleryPicker")`，在 `MainActivity.onCreate()` 注册。
- Android 13+ 使用 `MediaStore.ACTION_PICK_IMAGES` + `MediaStore.EXTRA_PICK_IMAGES_MAX`；系统没有可处理 Activity 时回退 `ACTION_OPEN_DOCUMENT`；12 以下直接走 `ACTION_OPEN_DOCUMENT`（`image/*`、`EXTRA_ALLOW_MULTIPLE`、`CATEGORY_OPENABLE`），再不可用回退 `ACTION_GET_CONTENT`。
- 不新增运行时权限；Photo Picker / SAF 自带读取授权。`limit` 夹在 `1..20`，结果同时兼容 `ClipData` 多选与单 URI。
- 选中的 URI 用 `ContentResolver.openInputStream()` 流式复制到 `cache/gallery-picker/`，后台线程执行，避免 20 张时主线程 ANR；返回 `{ path, name, mimeType, size }`，不返回 base64。
- 文件名优先 `OpenableColumns.DISPLAY_NAME`，清洗路径分隔符与控制字符；Photo Picker 返回纯数字媒体 ID 时改为 `照片-yyyyMMdd-HHmmss-<短 UUID>.<ext>`，避免书架出现 `1000031294-...`。扩展名按原文件名或 MIME 推断。
- 单个文件复制失败删除半成品并继续其余；全部失败 reject `PICK_COPY_FAILED`；用户取消 reject `PICK_CANCELLED`；没有可用相册 reject `PICK_UNAVAILABLE`。每次选择前清理缓存目录中超过 24 小时的文件。

**JS 接入**

- 新增 `js/services/gallery-picker.js`：`isNativeGalleryAvailable()`、`pickGalleryImages({ limit, onPicked })`、`takeGalleryFiles()`。
- `pickGalleryImages` 调原生插件拿到缓存路径后，逐个 `Capacitor.convertFileSrc(path)` → `fetch` → `blob`，组装 `File`；串行读取，最多 20 张，单个失败计数，全部失败抛 `GALLERY_FETCH_FAILED`。
- 阅读页动作面板的“拍照 / 从相册选择 / 选择文件”从 `<label for>` 改为真实按钮，先关面板再触发对应入口；原生不可用、没有 Photo Picker 或 `PICK_UNAVAILABLE` 时回退隐藏 `inputGallery`。
- 原生取消静默返回，不弹错误 toast；导入仍复用 `handleFiles`，内容哈希、重复检测、标签、书架刷新不变。
- Web input 一次超过 20 张只取前 20，导入完成 toast 追加“一次最多 20 张，已取前 20 张”。

**测试与真机**

- `npm run check` 通过 `v0.1.9 / 29 个 JS`；`python -m compileall -q tests/browser` 通过。
- 新增 `gs_019.py`，320 / 360 通过：Web 回退触发 input、21 张截断到 20、原生 `PICK_CANCELLED` 不增卡、mock 原生两路径经 `convertFileSrc` + `fetch` 复用 `handleFiles` 新增两张卡、服务层返回 `File` 且无 base64、失败计数正确。
- `gs_015.py` / `gs_016.py` / `gs_018.py` 320 / 360 无回归。
- 真机 `ca14b16`（Android 13）确认点“从相册选择”打开 `com.android.providers.media.photopicker.PhotoPickerActivity`，不再进入文件管理；单张导入成功、卡片可在书架显示；5 张多选显示 `Add (5)`；选满 20 张后点第 21 张提示 `Select up to 20 items`，Add 仍为 20；取消选择不新增卡片、不弹错误；全程无存储权限弹窗。用户确认 20 张完整导入正常，第 21 张会被系统拦截。
- Android 12 及以下 SAF 回退按用户决定永久跳过真机验证；`ACTION_OPEN_DOCUMENT` / `ACTION_GET_CONTENT` 代码保留，不作为验收缺口。
- 真机导入测试卡已全部删除，临时推入媒体库的 21 张测试图已从设备清理。

**APK**

- release APK `4,370,166` 字节，`versionCode 109` / `versionName 0.1.9`，包名 `com.guitarshell`，`minSdk 22` / `targetSdk 34`，v1 / v2 签名通过，证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- SHA-256 `BE9692312CBC5E0811DD14D73C04A2F2857659F966A088633BCD4E22818588C9`；路径 `dist/GuitarShell-0.1.9-release.apk`。
- 覆盖安装到 `ca14b16`，系统与书架徽标均为 `0.1.9`，原有书架数据保留。
- 已提交并推送 `main`；按要求未单独创建 tag、不发布 GitHub Release，改动已并入 `v0.1.10`。

## 0.1.8 — 阅读工具栏、双指缩放与统一返回层级（开发完成，已并入 v0.1.10，2026-11-23）

> 版本号已同步为 `0.1.8` / `versionCode 108`。只做四项交互收口：阅读页五段式工具栏、手机双指缩放、弹窗外点关闭 / 表单有改动才确认、系统返回按层级逐层关闭。相册 Photo Picker 单独留给 0.1.9。

**统一层级栈**

- 新增 `js/services/ui-layer.js`：`registerLayer({ id, close, scope, blocksNavigation })`、`setLayerScope(scope)`、`closeTopLayer()`、`getLayerDepth()`、`isNavigationBlocked()`、`syncNativeLayerDepth(force)`、`bindBackdrop(mask, close)`。
- 同 id 再次注册会替换旧层并返回取消函数；层数变化时同步原生 `BackGuard.setLayerDepth({ depth })`。
- 原生层数按当前四页 Tab 的作用域统计：切到节拍器时阅读页层数归 0，返回键不会误关后台阅读页；切回乐谱恢复为 1。
- 阅读页与书架管理模式标记 `blocksNavigation:false`，属于页面状态，允许四页切换并保留滚动 / 阅读状态；导入面板、弹窗、设置抽屉等模态层则锁住四页 Tab 与右上角设置入口。
- `bindBackdrop` 在 `pointerdown` / `pointerup` 记录起点与终点都在遮罩，最后在 `click` 阶段关闭。不能直接在 `pointerup` 移除遮罩，否则浏览器随后补发的 `click` 会落到下层搜索框、管理按钮或页签，形成点击穿透。
- `BackGuardPlugin.java` 新增 `layerDepth`、`setLayerDepth`、`getLayerDepth`；`MainActivity.onBackPressed()` 在 `layerDepth > 0` 时通过 `evaluateJavascript` 派发 `gs-back-request`，层数为 0 且云同步 busy 时保留 `gs-cloud-exit-request`，其余才退出。
- `js/main.js` 初始化同步一次层级深度，监听 `gs-back-request` 调 `closeTopLayer()`；未消费时把原生深度归零。

**阅读页工具栏**

- `.toolbar` 改 `flex-wrap:nowrap`、`gap:6px`、`padding:8px 12px`；新增 `.tool-btn`，`flex:1 1 0`、`min-width:0`、高 46px、竖排图标 + 11px 标签。
- 五个按钮统一细描边 + 表面底，文案固定 `返回 / 打卡 / 存进度 / 书签 / 拆分`；拆分仅 PDF 显示，图片谱其余 4 项等宽。
- 图标改为内联线性 SVG；`打卡` / `拆分` 只保留强调色，不再混用灰底、绿底、棕橙渐变、透明描边。
- 书签角标独立为 `bookmarkBadge`，`updateBookmarkBadge()` 只更新角标与 `aria-label`，不覆盖按钮文字；图标/标签 `pointer-events:none`，保证 `elementFromPoint` 命中按钮本身。

**双指缩放**

- 删除未声明的 `initialDistance` / `initialScale` 赋值，改为 `pinchState` + `pinchDistance()`。
- `touchstart` 两指时记录初始距离、初始缩放与双指中点内容坐标；`touchmove` 使用 `passive:false`，两指时 `preventDefault()`，按距离比计算 `1..6` 的缩放，调用 `applyScale()` 后按当前双指中点修正 `scrollLeft/scrollTop`，保持手指下谱面不跳。
- `touchend` 剩余触点少于 2 时清空，`touchcancel` 直接清空；`applyScale()` 增加 1..6 夹取；PDF 位图仍依赖 `refreshPdfResolution()` 防抖重渲。

**弹窗外点与表单脏确认**

- 应用确认框、设置抽屉、节拍器设置、导入动作面板、记录练习、编辑信息、云同步、标签、书签、拆分弹窗、拆分页码选择器全部注册层级并接 `bindBackdrop`。
- 导入面板打开时点四页 Tab 不切页，只提示「先关闭当前窗口」；点面板外只关面板，不聚焦搜索框、不进入管理、不切换页面。
- 记录练习、编辑信息、拆分建卡记录表单初始值，只有实际改动时才在关闭前弹「放弃本次…？」；未改动直接关闭；取消确认保留弹窗和输入。
- `splitBusy` 时关闭被拒绝；云同步外点只隐藏弹窗，不取消后台任务。
- 修复 `guitar-app-dialog` 无详情时仍显示空白横框：`.details` 的 `display:flex` 覆盖了 `hidden`，新增 `.details[hidden], .extra[hidden], .message[hidden] { display:none !important; }`。

**浏览器验收**

- `npm run check` 通过 `v0.1.8 / 28 个 JS`；`python -m compileall -q tests/browser` 通过。
- `gs_015.py`、`gs_016.py` 复跑通过，云同步退出确认、拆分缩略图 / picker / 自动纠正无回归。
- 新增 `gs_018.py`，320 / 360 宽通过：五个按钮同排、高 46、宽 54 / 62；双指 120→220 得 `scale 1.83`、`scrollLeft 133` / `scrollTop 122`；无改动外点关闭、脏确认与取消保留、详情空白框隐藏；书签、picker、阅读页、管理模式的层级深度序列与预期一致。
- 新增导入面板回归：模态时点节拍器 Tab 仍停留乐谱；真实触摸点落在搜索框坐标时面板关闭、`searchClicks == 0`、搜索框未聚焦；阅读页切到节拍器时原生深度归 0，切回恢复 1。

**APK 与真机**

- release APK `4,365,515` 字节，`versionCode 108` / `versionName 0.1.8`，包名 `com.guitarshell`，`minSdk 22` / `targetSdk 34`，v1 / v2 签名通过，证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- SHA-256 `89086CAFC05D5402E04ED94F0AABF59AB455A5F3EF817498F4734DC95FD5C7E3`；路径 `dist/GuitarShell-0.1.8-release.apk`；APK 内 `assets/public/sw.js` 为 `APP_VERSION = '0.1.8'`。
- 覆盖安装到 `ca14b16`，系统显示 0.1.8，书架徽标 `v0.1.8`；阅读页 → 书架 → 桌面返回链路正确，打卡弹窗无改动只关弹窗、有改动弹放弃确认。
- 实机复核导入面板：打开后点节拍器 Tab 停留乐谱并提示「先关闭当前窗口」；点搜索框区域只关面板，搜索框未聚焦；再打开后点管理按钮区域只关面板，未进入管理模式。
- 双指缩放的实机手势未脚本化（系统拒绝 `sendevent` 写 `/dev/input`），本轮以浏览器合成双指事件 + 代码审查为证据；实机手感已由用户确认正常。
- 已提交 `main`；按要求未单独创建 tag、不发布 GitHub Release，改动已并入 `v0.1.10`。

**已知边界**

- 相册导入仍维持 0.1.7 行为，Android WebView 的 `image/*` 可能落到文件选择器；0.1.9 用原生 Photo Picker 一次最多 20 张，缓存文件 + `Capacitor.convertFileSrc`。
- 返回层级只覆盖 JS 已注册的浮层；Home / 上滑杀进程属于系统底层行为，无法拦截，不按 bug 处理。
- `touch-action` 仍保留 `pan-x pan-y`，否则单指拖动会失效；双指缩放依赖 JS 接管。
- 本轮只更新并提交 `main`，按要求未单独创建 tag、不发布 GitHub Release，改动已并入 `v0.1.10`。

## 0.1.7 — 同步退出保护与拆分页预览（真机验收通过，已并入 v0.1.10，2026-11-23）

> 版本号已同步为 `0.1.7`；只做两项收口：云同步进行中的退出确认，以及拆分弹窗的起止页缩略图、页码选择与顺序自动纠正。

**云同步退出保护**

- `sheet-reader.js` 新增 `gs-cloud-task` 状态事件，detail `{ busy, text }`；开始、失败、取消、完成、关闭失败提示时同步发布。
- `js/main.js` 维护应用级 `cloudTask`，状态变化同步到原生 `BackGuard.setBusy({ busy })`。
- 网页端 `beforeunload` 在同步忙碌时阻止直接离开，交由浏览器确认。
- 新增原生 `BackGuardPlugin`（`BackGuard`），提供 `setBusy` / `exitApp`；`MainActivity.onBackPressed()` 在 busy 时向 WebView 派发 `gs-cloud-exit-request`，不直接退出。
- 应用内确认弹窗：标题「云同步仍在进行」，正文说明可能中断上传、云端备份可能不完整，详情显示当前任务；取消「继续同步」，确认「取消同步并退出」，危险样式。
- 确认退出后先派发 `gs-cloud-cancel-request`，等任务进入空闲再 `exitApplication()`；1200ms 未完成则兜底退出。
- `exitApplication()` 优先调用 `BackGuard.exitApp()`，网页环境回退 `window.close()`。
- 未引入 `@capacitor/app`，沿用现有自定义 Capacitor 插件模式。

**拆分页预览与自动纠正**

- 拆分弹窗起止页输入下方新增两张缩略图卡片：页码标签、低分辨率页面渲染、加载 / 空态。
- 缩略图按约 160px 宽渲染，完成调用 `page.cleanup()`；防抖 140ms，串行渲染起止页，token 防止旧任务覆盖。
- 点缩略图打开轻量页码选择器：标题随起止页变化，顶部「使用当前阅读页 Pn」，5 列数字网格，标出当前值与当前阅读页，自动滚动到选中项。
- 起止页顺序自动纠正：改起始页大于结束页时抬高结束页；改结束页小于起始页时压低起始页。
- 非法页码、越界范围仍保留原校验：禁用「建卡」并显示具体错误。
- 修缩略图加载态被 `display:flex` 覆盖的问题：`[hidden]` 现在强制 `display:none`，渲染完成后不再残留“加载中…”。

**浏览器验收（2026-11-23）**

- `npm run check` 通过。
- `gs_015.py` 通过：同步中派发 `gs-cloud-exit-request` 弹出确认，标题、正文、按钮文案正确；点「继续同步」后弹窗关闭且任务仍在运行；随后取消、失败、重试、返回流程与 0.1.5 一致。
- `gs_016.py` 在 320 / 360 宽通过：320 弹窗宽 `280`、缩略图 `115×180`；360 弹窗宽 `320`、缩略图 `135×206`；均无横向溢出。
- 起止页默认 `P2 / P2`，两 canvas 渲染成功、加载态隐藏、卡片在视口内；页码选择器 3 个按钮、选中 `2`、无横向溢出。
- 反向输入 `3 → 2` 自动变 `2–2`；选择起始页 3 得 `3–3`，选择结束页 1 得 `1–1`。
- 原 0.1.6 流程全部保留通过：建卡 `三页测试 · P2-3.pdf` 2 页、原卡 3 页、标签继承、重开、书签、进度、再次拆 1 页、图片卡无拆分、坏 PDF 报错、最终 4 条记录。

**APK 构建（2026-11-23）**

- release APK 已构建：`4,361,030` 字节，`versionCode 107` / `versionName 0.1.7`，包名 `com.guitarshell`，`minSdk 22` / `targetSdk 34`，v1 / v2 签名通过，证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- SHA-256 `0C9F698950F06B5B364B1C1784E1F03300324F89DD913D745AE9F934DEBE4953`；本地路径 `dist/GuitarShell-0.1.7-release.apk`。
- APK 内 `assets/public/sw.js` 已确认 `APP_VERSION = '0.1.7'`；dex 已确认包含 `com.guitarshell.BackGuardPlugin`；Manifest 已确认 `enableOnBackInvokedCallback=false`，确保返回键走 `onBackPressed` 拦截。
- 已覆盖安装到测试设备 `ca14b16`，系统显示 `versionCode=107` / `versionName=0.1.7`；启动后书架版本徽标为 `v0.1.7`。

**真机验收**

- 用户确认两项功能在实机上运行良好。
- 本轮只提交 `main`，按要求未单独创建 tag、不发布 GitHub Release；0.1.7 未单独发布，改动已并入 `0.1.10`。

**已知边界**

- Android Home / 上滑杀进程属于系统底层行为，无法拦截，不按 bug 处理；退出确认只覆盖返回键与网页关闭。
- WebDAV `PUT` 覆盖上传在进程被强杀时仍可能留下不完整远端文件；本版未做临时文件 + MOVE，保留为后续技术债。
- 页码选择器是数字网格，不是全页面缩略图；不做按目录自动识别曲目。
- 真机返回键拦截、确认后退出、网页 `beforeunload` 行为待验收。



## 0.1.6 — 乐谱拆分建卡（已发布，2026-11-23）

> 版本号已同步为 `0.1.6`；补读谱器最后一个硬缺口：多曲 PDF 选中页段生成独立新卡，原谱保留。0.1.5 未单独发布，本版是 0.1.4 之后的首个正式 Release。

**拆分核心**

- 引入 `pdf-lib 1.17.1` 浏览器 ESM 包：`js/lib/pdf-lib.esm.min.js`（`523,417` 字节），MIT 许可证放在 `js/lib/pdf-lib.LICENSE.md`。
- 新增 `js/services/pdf-split.js`：`splitPdfPages(fileBlob, startPage, endPage, title)` 动态加载 `pdf-lib`，复制页段生成新的 PDF Blob；返回 `{ blob, pageCount, byteLength, sourcePages }`。
- 校验整数页、`1..总页数`、起始页不大于结束页；加密 / 损坏 PDF 读取失败时不写记录。
- `pdf-lib` 只在点击“拆分”后加载，不进入首屏执行路径；拆出的新卡是独立 PDF，不依赖原谱记录或原 Blob。

**拆分入口与弹窗**

- PDF 阅读工具栏新增 `✂ 拆分`，图片阅读不显示；返回书架、打开别的谱时自动隐藏并收起弹窗。
- 拆分弹窗默认起始页为当前阅读页，结束页同起始页；显示原谱总页数与“将抽取第 a–b 页，共 N 页”。
- 新卡名默认 `${原谱名} · Pn` 或 `${原谱名} · Pn-m`，可手动改；手动改后不再随页段变化。
- 新卡继承原谱标签；建卡成功后自动补 `.pdf`、刷新书架并 toast 提示，不自动跳转，避免打断当前阅读。
- 非法页段禁用“建卡”；提交中禁用字段与按钮，避免重复点击。

**版本与缓存**

- `package.json` / `package-lock.json` / `js/services/version.js` / `sw.js` 同步为 `0.1.6`。
- `android/app/build.gradle` 改为 `versionCode 106` / `versionName "0.1.6"`；README 徽标同步。
- `sw.js` 缓存清单加入 `js/services/pdf-split.js` 与 `js/lib/pdf-lib.esm.min.js`。

**浏览器验收（2026-11-23）**

- `npm run check` 通过：`v0.1.6`，27 个 JS 文件，SW 缓存与版本一致。
- `python tests/browser/gs_016.py` 在 320 与 360 宽均通过；320 / 360 弹窗宽度分别为 `280` / `320`，无横向溢出，按钮可点。
- 3 页 fixture 从第 2 页打开拆分，默认起止页均为 `2`；拆 2–3 页后新卡 2 页、原卡仍 3 页，标签 `练习 / 待练` 继承。
- 新卡可重新打开、加书签、保存第 2 页进度；可再次拆出 1 页新卡，说明拆分入口对拆出的卡同样可用。
- 图片卡不显示拆分按钮；损坏 PDF 拆分报错，记录数未增加。
- release APK 已构建：`4,357,120` 字节，`versionCode 106` / `versionName 0.1.6`，SHA-256 `D397762F6A1A19FEEAA29E8BD79D9B74AE4D49BEEAB61329BC9F4E11F18BC76C`，v1 / v2 签名通过，证书 SHA-256 仍为 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- APK 内已确认包含 `assets/public/js/lib/pdf-lib.esm.min.js`、`assets/public/js/services/pdf-split.js` 与新版 `sw.js`。
- 真机验收通过：用户确认拆分建卡流程、新卡阅读与数据操作正常。
- 已发布：功能提交 `de69c1b`，annotated tag `v0.1.6`；GitHub Release ID `455078757`，APK asset ID `781883921`。
- 发布地址：`https://github.com/moanet/GuitarShell/releases/tag/v0.1.6`；远端资产 `4,357,120` 字节，digest `sha256:d397762f6a1a19feeaa29e8bd79d9b74ae4d49beeab61329bc9f4e11f18bc76c`，下载复核一致。
- GitHub Pages 已随 `main` 自动部署 0.1.6，线上 `sw.js` 的 `APP_VERSION` 已确认为 `0.1.6`；GitHub 最新 Release 为 `v0.1.6`，含 1 个 APK 资产。

**已知边界**

- 独立 PDF 会额外占用页段体积；大 PDF 复制页面可能短时占用较多内存。
- 只复制页面内容，不保证保留原 PDF 的书签、表单、附件等文档级结构。
- 首版不做页预览缩略图、批量拆分、按目录自动识别、删除原谱，也不保存“拆分自哪本谱”的来源关系。

## 0.1.5 — 交互一致性与云同步韧性（真机验收通过，已并入 0.1.6，2026-11-23）

> 版本号已同步为 `0.1.5`；不铺新功能，只补 0.1.4 暴露的焦点一致性与云同步长任务缺口。

**批量标签焦点**

- 打开批量打标签弹窗不再自动聚焦标签输入框。
- 点“已有标签”快捷标签只切换选择，不再把焦点塞回输入框、弹键盘。
- 与编辑乐谱信息弹窗行为统一。

**云同步韧性**

- 超时下调：上传 `60s`、下载 `30s`、元信息 / 探测 `12s`；本地代理 `10s cap` 不变。
- `webdav.js` 增加任务级 `AbortController`：`beginTask()` / `cancelTask()` / `isCancelled()` / `endTask()`。
- 浮动状态胶囊改为可交互，忙碌时显示“取消”；取消后请求中止、胶囊消失、按钮恢复。
- 失败时胶囊切换为失败态，显示错误、`重试` 与关闭按钮；重试复用当前表单重新执行。
- 错误保留在云同步弹窗状态行，关闭胶囊后再次打开仍能看到上次错误。
- 打包备份不可中断，但打包结束后会检查取消标记，不再继续上传。
- 已完成的 PUT 不可撤销；取消仅对进行中的请求生效。

**回归与 CI**

- 新增 `scripts/check.mjs` / `npm run check`：版本同步、JS 语法、静态 import、SW 缓存、原生弹窗、README 徽标。
- 新增 `tests/browser/gs_015.py`：批量标签焦点、云同步取消 / 失败重试 / 超时配置。
- 新增 GitHub Actions `CI`：push / PR 执行静态检查与 Python 脚本编译。

**浏览器验收（2026-11-23）**

- 批量标签弹窗打开与点快捷标签后，焦点都为 `null`，未弹键盘。
- 云同步超时 `60s / 30s / 12s`，取消、失败重试、错误保留均通过。
- 320 宽失败胶囊宽 `288px`，无横向溢出；360 宽宽 `308.375px`，无溢出。
- `npm run check` 通过：`v0.1.5`，25 个 JS 文件，SW 缓存与版本一致。
- release APK 已构建：`4,147,309` 字节，`versionCode 105` / `versionName 0.1.5`，SHA-256 `5D9B313A25933B642995AA6918E00116427192D0E3E15D7FE8CEF52DA01534D9`，v1 / v2 签名通过。
- 真机验收通过；按计划不单独发布 0.1.5，不打 tag、不创建 GitHub Release，与后续功能一起跨版本发布。
- GitHub Actions CI 首次运行通过：`static-checks` 成功；GitHub Pages 随 `main` 自动部署 0.1.5 作为开发预览，正式 APK 下载仍为 0.1.4。

## 0.1.4 — 书架管理收口（已发布，2026-11-23）

> 版本号已同步为 `0.1.4`；浏览器与真机验收通过，最终 APK 已构建、上传 GitHub Release 并复核远端 SHA-256。

**统一确认弹窗**

- 新增 `js/components/app-dialog.js`：`showConfirm()` / `showAlert()`，挂载 `document.body`，支持标题、正文、详情行、危险按钮、附加操作，z-index `1400`。
- 替换单谱删除、编辑删除、批量删除、节拍器自定义节奏型删除、云上传覆盖、云下载覆盖、空备份保护、普通恢复覆盖、清空数据、PDF 打开失败、练习记录删除、版本更新提示。
- 遮罩 / Esc / 取消返回 `false`，确认返回 `true`；连续弹窗时前一个自动返回取消。

**书架卡片入口**

- 标签徽标改为左下角只读展示：`#标签` / `#首个 +N`，无标签不渲染；`pointer-events: none`，不再承担编辑入口。
- 左上角新增常驻铅笔按钮，打开“编辑乐谱信息”；右上角只保留 hover 删除。管理模式下徽标、编辑、删除全部隐藏。
- 移除单谱标签弹窗入口，标签弹窗只保留批量打标签用途。

**编辑弹窗快捷标签**

- 编辑乐谱信息弹窗新增“已有标签（点击即填入 / 再点取消）”，打开时不自动聚焦名称栏，点快捷标签也不抢输入框焦点；键盘只在手动点输入框时出现。
- 快捷按钮按使用次数降序、同频按 `localeCompare('zh-CN')`；标签按完整 token 匹配、忽略大小写。
- 输入框自由编辑会同步刷新快捷按钮选中态；保存时按输入框解析结果写入。

**批量管理**

- 标签行增加“管理 / 完成”；进入管理后卡片显示选择标记，底部操作条显示已选数量、全选、打标签、删除、退出。
- 全选只选当前可见卡片；管理期间禁用搜索、排序、标签筛选。
- 批量打标签只做“追加 / 移除”，移除模式只列所选乐谱实际持有的标签。
- 批量删除显示数量与谱名摘要，完成后自动退出管理。

**记录删除修复**

- `js/components/practice-log.js` 删除练习记录改用 `showConfirm()`；浏览器实测原生 `window.confirm` 调用计数为 0。

**云同步非阻塞**

- 云同步检查、打包、上传、下载、测试连接不再显示全屏 `loading`，改为浮动 `.cloud-task` 旋转胶囊；云同步弹窗打开时同一文案显示在弹窗底部状态行。
- 云同步弹窗底部“取消”改为“返回”；点击上传 / 下载且表单有效后弹窗自动收起，回到书架看浮动状态。
- `buildBackupPayload({ showLoading: false })` 支持静默打包；上传 / 下载 / 测试期间三个按钮同时禁用，避免并发。
- 网络超时上限未下调：upload `90s` / download `45s` / meta `20s`，但不再阻塞界面。

**验收**

- 浏览器 Edge headless + CDP：无标签卡无徽标、单标签 `#流行`、多标签 `#流行 +2`；编辑按钮 `top/left:6px`；徽标 `left/bottom:6px` 且 `pointer-events:none`。
- 编辑弹窗 3 个快捷标签；点击 `流行` 填入、再点移空；保存后标签数组正确。
- 记录页 1 条记录点击删除 → 应用内“删除练习记录”，确认后本地 0 条，未触发原生确认。
- 节拍器设置 6 个节奏型点击删除 → 应用内“删除节奏型”，未触发原生确认。
- 打开编辑弹窗与点快捷标签后，焦点都不落在名称 / 标签输入框。
- 点击上传后云同步弹窗立即收起，浮动胶囊显示；任务结束后胶囊消失、按钮恢复。
- 云同步底部按钮文案为“返回”。
- 320 / 360 宽度书架与批量操作条无横向溢出；`node --check` 通过。
- `js/` 扫描已无原生 `confirm(` / `alert(` 调用。

**构建与发布**

- 版本：`versionCode 104` / `versionName 0.1.4`；包名 `com.guitarshell`。
- `npm run apk:release` BUILD SUCCESSFUL（1m20s）。
- 最终 APK：`4,145,781` 字节；SHA-256 `56CF329C0F9EC0873D47BC179C4FA94D14A937F7167732A608B20BA4C3BD32D7`。
- v1 / v2 签名通过；证书 SHA-256 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 本地正式包：`dist/GuitarShell-0.1.4-release.apk`。
- GitHub Release：[v0.1.4](https://github.com/moanet/GuitarShell/releases/tag/v0.1.4)，Release ID `454620001`，标题 `v0.1.4`；远端资产下载复核 SHA-256 与本地一致。
- GitHub Pages 已部署 `0.1.4`，线上 `sw.js` 读取版本为 `0.1.4`。

## 0.1.3 — 数据可靠性：内容哈希去重与同步状态（已发布，2026-11-22）

> 版本已同步为 `0.1.3`；release APK 已构建、校验并上传 GitHub Release。

**内容哈希去重**

- 新增 `js/services/file-hash.js`：优先 SHA-256，浏览器不支持时回退 FNV-1a 64；结果带算法前缀 `sha256:` / `fnv1a64:`，避免跨算法误判。
- 新增 `js/services/score-dedup.js`：有哈希时只认哈希；旧记录没有哈希时保留“名称 + 大小”兼容回退。
- 导入时先显示“正在校验 文件名...”，哈希失败只警告、不阻断导入。
- 同一批导入的重复文件也会即时加入候选，改名后的同一份 PDF 只入库一次。
- 旧库同尺寸无哈希记录按需计算并写回 `fileHash`，回填使用 `{ touch: false }`，不会把维护动作算成用户改动。

**云同步状态**

- 新增 `js/services/sync-state.js`，统一读写 `gs_cloud_sync:<path>` 与状态文案。
- 读谱页云同步弹窗、全局设置云同步卡片共享同一状态摘要。
- 状态覆盖：未同步、上次同步后有本机改动、本机已是最新、状态读取失败。
- 打开弹窗、切换云路径、上传成功、下载成功后立即刷新。
- 同步状态只代表本机记录与云端同步点，不代表云端真实内容。

**数据字段**

- `dbService.addScore()` 写入 `updatedAt`；`updateScore()` 默认刷新 `updatedAt`，可通过 `{ touch: false }` 跳过。
- 本机改动时间取 `createdAt / updatedAt / lastReadAt` 的最大值。
- 本地备份、云备份、恢复流程均保留 `fileHash` 与 `updatedAt`。

**验收**

- 真实导入 UI：同一批导入 `练习曲A.pdf` 与改名副本，提示“成功 1 本 / 跳过重复 1 本”；再次导入改名副本仍跳过；导入不同内容正常新增。
- 单元测试：相同内容同哈希、不同内容不同哈希；哈希相同命中、同名同大小但哈希不同不命中、旧记录同尺寸惰性回填后命中。
- 浏览器：数据/同步/备份全量测试通过；360×800 与 320×800 下 reader / settings 无横向溢出，云同步状态可见。
- 真机：覆盖安装 0.1.2 后旧数据保留、版本显示 `0.1.3`；导入去重、云同步状态、备份恢复均通过。
- `node --check` 通过 `file-hash.js` / `score-dedup.js` / `sync-state.js` / `db.js` / `backup.js` / `sheet-reader.js` / `settings.js` / `sw.js`。

**构建与版本**

- `npm run apk:release` BUILD SUCCESSFUL（JDK 21，37s）。
- `aapt`：包名 `com.guitarshell`，`versionCode 103`，`versionName 0.1.3`。
- APK `4,136,009` 字节；SHA-256 `43A86823D6ED11B91A527493953FAB48D1D133C13FD9E264E905D910310A5DF1`。
- v1 / v2 签名校验通过；证书 SHA-256 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 本地正式包：`dist/GuitarShell-0.1.3-release.apk`。

**发布**

- 代码提交 `77e6554` 已推送 `main`。
- annotated tag `v0.1.3` 指向 `77e6554`，tag 对象 `4a2f27c4a453f660d8e454637899db3d3bb4cc34`，已推送。
- GitHub Release `v0.1.3` 已正式发布（公开、非草稿、非预发布）：`https://github.com/moanet/GuitarShell/releases/tag/v0.1.3`。
- 资产 `GuitarShell-0.1.3-release.apk` 已上传，大小 `4,136,009` 字节；远端下载复核 SHA-256 与本地一致。
- `releases/latest` 已指向 `v0.1.3`。

## 0.1.2 — 节拍器界面收尾与设置按钮统一（已发布，2026-11-21）

> 版本已同步为 `0.1.2`；release APK 已构建、校验并上传 GitHub Release。

**节拍器界面**

- 主界面移除顶部设置栏，设置按钮移到左下、TAP 移到右下，两者同宽同高并左右镜像。
- 练习 HUD 移到圆盘下方；音频跟练双行 HUD 与练习信息共用同一位置。
- 设置面板改为固定头部：标题在左、“完成”在右；内容区独立滚动，删除底部“完成”按钮。
- 底部信息条与按钮整体上提：HUD 与按钮间距 10px；360×800 下 HUD 距圆盘约 35px，底部留白 64px。
- 设置按钮边框与字体样式统一到 TAP：`--line-warm` 边框、品牌强调色文字、`14px / 800 / 1.5px` 字距；背景保留中性表面色。
- 闪动条高度跟随拍点实际高度：4/4 为 24px，7/8 为 19px，32 拍为 11px；双轨总高与单轨一致，隐藏时保留同高占位，不推动圆盘或按钮。

**拍点色块**

- 色块位于拍点下方，宽度跟随拍点组实际宽度；4/4 与四个拍点对齐，32 拍跟随换行后的拍点组。
- 色块二合一：拍点同步闪动 + 计时 / 变速进度条。
- 八分音符每拍闪两次；三连、十六分及休止变体回退为每拍闪一次。
- 设置页新增“节拍闪光条（拍点同步）”开关；关闭后隐藏闪动，但计时 / 变速开启时仍显示进度。
- 计时进度按已用时间填充；变速进度按当前 BPM 在起始→目标区间中的比例填充；双轨时上计时、下变速。

**计时 / 变速自动记录**

- 计时到 0、变速到达目标并保持设定小节数后自动停止并写入记录。
- 两者同时开启时只记录先自然完成的一次；手动停止、切 Tab、迷你节拍器抢占、内部重启与应用退出均不记录。
- 新增记录字段：`source / mode / auto / minutes / durationSec / bpm / bpmStart / bpmEnd / plannedMinutes`。
- 记录页显示实际时长、BPM 区间与“自动”徽标；趋势累计优先使用 `durationSec`，旧记录继续兼容 `minutes`。

**音频拍号推测**

- 音频分析新增 2/4、3/4、4/4、6/8 候选推测，基于 RMS 包络、正向差分与 bar-lag 自相关。
- 设置页显示“拍号推测：3/4（置信度 100%）”或“不确定”；低置信度不填充。
- 推测结果只自动填入拍号输入框，不自动应用；必须手动点“应用”才改变实际拍号与重音。
- 用户手动改过拍号输入框后，后续分析不覆盖；换音频或清除音频时重置旧建议。

**验收**

- 真机：布局、色块闪动/计时变速进度、自动记录、拍号推测均通过；底部位置与间距确认合理。设置按钮边框/字体微调未再实机验证。
- 浏览器：360×800 / 320×800 无横向溢出；设置面板滚动时“完成”固定；4/4、7/8、32 拍色块与拍点同高；隐藏闪动条不造成位移。
- 自动记录：计时自然结束只写 1 条；手动停止不增加；计时+变速同时开启只新增先完成的一条。
- 拍号：3/4 样本显示建议并填入输入框，信息栏仍为旧拍号；点“应用”后才变为 3/4。
- `node --check` 通过 `metronome.js` / `audio.js` / `audio-analysis.js` / `practice-log.js` / `sw.js` / `version.js`。

**构建与版本**

- `npm run apk:release` BUILD SUCCESSFUL（JDK 21）；`cap sync` 已把 `www` 资源同步进 Android。
- `aapt`：包名 `com.guitarshell`，`versionCode 102`，`versionName 0.1.2`。
- APK `4,131,436` 字节；SHA-256 `B0AE1A31A719CFB378DA52EF7BEFEA92454F4358675B0181998A9D98E51B4F90`。
- v1 / v2 签名校验通过；证书 SHA-256 `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E`。
- 版本已同步：`package.json` / `package-lock.json`、`js/services/version.js`、`sw.js`、Android `versionCode 102` / `versionName 0.1.2`。

**发布**

- 代码提交 `8b3887c` 已推送 `main`；发布记录另提交 `b4c8cf2`。
- annotated tag `v0.1.2` 指向 `8b3887c`，tag 对象 `ad489599e11edf63ffc06733f73b3f272d9bee27`，已推送。
- GitHub Release `v0.1.2` 已正式发布（公开、非草稿、非预发布）：`https://github.com/moanet/GuitarShell/releases/tag/v0.1.2`。
- 资产 `GuitarShell-0.1.2-release.apk` 已上传，大小 `4,131,436` 字节；远端下载复核 SHA-256 与本地一致。
- `releases/latest` 已指向 `v0.1.2`。

## 0.1.1 — 节拍器练习增强与启动动画提速（已发布，2026-11-21）

> 版本已同步为 `0.1.1`；release APK 已完成实机验证并正式发布（`com.guitarshell` / `versionCode 101` / `versionName 0.1.1`，GitHub Release `v0.1.1`）。

**节拍器 A 批：交互与基础能力**

- **BPM 长按步进**：`− / +` 支持长按连续加减，单击只加减 1；实测长按 520ms 从 120 到 123，真实单击 194 → 195。
- **拍号**：保留 9 个内置拍号（2/4、3/4、4/4、5/4、6/8、7/8、8/8、9/8、12/8）；新增自定义拍号，分子 1–32、分母 1–64。
- **细分**：扩到 11 种，包含四分、八分、三连、三连三种休止位、十六分、十六分四种休止位；休止位不发声但仍占拍。
- **Swing**：改为 0–100%、1% 步进，滑块与 HUD 同步。
- **音色**：6 种（正弦 / 方波 / 三角 / 木鱼 / 电子 / 短促）；木鱼与电子为独立合成。
- **TAP 与 32 拍**：TAP 补提示、8 次取样窗口与 2.5 秒自动重置；32 拍 / 64 分母下拍点自动缩小，避免挤出屏幕。
- **设置面板**：内容超高时内部滚动，360×800 下无横向溢出，主界面不被撑开；浏览器验收通过。

**节拍器 B 批：音频、节奏型与震动**

- **音频跟练**：选择本地音频后解码为 `AudioBuffer`，支持首拍偏移、预节拍（无 / 1 / 2 / 4 小节）、单曲循环与每次循环预节拍；音频与节拍器共用开始时刻，停止时淡出。
- **本地 BPM / 调性分析**：新增 `js/services/audio-analysis.js`，纯前端、不上传。BPM 搜索 50–200，调性分析 80–2000Hz / 8192 点 FFT；14 秒 120 BPM click track 实测 `120 BPM`、`A#m`（click track 的调性无实际音乐意义）。
- **节奏型**：6 个内置节奏型（4/4 流行、4/4 摇滚、3/4 圆舞曲、6/8 摇篮、7/8 复合、Swing 4/4）；支持保存、应用、删除；实测保存后 7 个，应用「4/4 摇滚」得到 `accent/sub/beat/sub`。
- **震动反馈**：重音 40ms / 次重音 30ms / 普通 18ms，静音拍不震动；刷新后保留。
- **音频播放能力**：`audio.js` 的 `startMetronome` 暴露 `startTime`，新增 `playBuffer()`，支持 `when / offset / loop / volume / onEnded`，停止时用 gain 淡出。

**音频跟练 / 音频测速（本轮）**

- 设置面板「音频」分组新增 `音频跟练` 与 `音频测速` 两个勾，同一行；只能二选一或全不选，勾选一个自动取消另一个。
- 内部状态为 `off / follow / tempo`，随 `guitar_metronome_settings` 持久化；刷新恢复，非法值回落 `off`。
- **跟练**：保留原逻辑，开始播放音频、分析后应用 BPM；进入跟练自动关闭「变速练习」和「Swing」，相关控件置灰；退出跟练立即停止音频，节拍器继续。运行中切跟练不半途插入音频，提示「重新开始后播放音频」。
- **测速**：分析后自动调整 BPM；点「开始」只跑节拍器，不播放音频；自动关闭变速，Swing 可保留。
- **全不选**：音频仍可载入和分析，但不自动改 BPM；开始只跑节拍器，已有音频也不播放。
- **跟练 HUD**：沿用原练习 HUD 位置改为两行：第一行文件名（过长单行省略），第二行 `音频跟练 · 120 BPM · 调性 A#m`，有倒计时继续追加；未选音频显示「音频跟练 · 未选择音频 / 开始不会播放」。
- **模式切换**：跟练运行中换音频，会停止、重新分析、更新 BPM、重新对齐并播放新音频；切测速 / 全不选立即停音频，节拍器保持运行。

**同期准备的其他更新**

- **信息架构调整**：Tab 统一为 `乐谱 / 节拍器 / 调音器 / 记录`；有乐谱默认进乐谱，无乐谱默认进节拍器，1.2 秒读库超时或异常回退节拍器；乐谱零数据空状态同时给「导入第一份乐谱」与「先用节拍器」，搜索无结果仍显示独立提示。`js/main.js` 新增统一 `setActiveTab()` 与 `app-request-tab`；`db.js` 新增只读条目数的 `getScoreCount()`；360px 以下 Tab 增加紧凑规则。
- **README 云同步文档**：新增「坚果云 WebDAV 同步」章节，写明应用密码申请、账号 / 应用密码 / 路径 / 同步通道填写、旧设备上传与新设备覆盖本地、冲突提示、密码本机加密、隐私边界与常见问题。同步仍为手动，不后台自动上传、不自动合并。
- **调音器切换爆音修复**：`audio.js` 的 `tone()` 在输出后串入独立淡出 GainNode，`stop()` 默认用 35ms 指数淡出后再停振荡器；`tuner.js` 切换弦 / 重播标准音时传入 35ms 淡出。浏览器采样验收中，快速 A2→B3→E4 切换的停止窗口最大采样跳变约 `0.0189`，同一采集链路的硬切对照组为 `0.1765`。
- **启动动画提速**：`MainActivity` 的原生启动层从「显示 1200ms + 淡出 260ms」压缩为「显示 800ms + 淡出 200ms」，总时长由约 `1.46s` 降至 `1.00s`；淡入仍为 `160ms`，`splash.html` 的蜗牛随机起点、拖尾、三点闪烁与系统栏配色均未改。

**验收与版本**

- 360×800 设置面板 `clientHeight 725 / scrollHeight 1470`，无横向溢出；音频模式行宽 318，两个勾顶部对齐；320 宽度下仍保持一行。
- 音频模式二选一 / 全不选、控件置灰、刷新恢复均通过；测速开始音频句柄为空；跟练开始音频句柄存在；跟练运行中换音频可重新分析并播放。
- 跟练 HUD 实测第一行文件名、第二行 `音频跟练 · 120 BPM · 调性 A#m`；文件名 `nowrap / ellipsis`。
- `node --check` 通过 `metronome.js` / `audio.js` / `audio-analysis.js`；浏览器 console 异常 0。
- 启动动画代码口径为 `800 + 200 = 1000ms`；`0.1.1` release APK 已随版本完成实机验证，未单独记录首帧 / 完全消失的秒表实测值。
- 版本已同步：`package.json` / `package-lock.json`、`js/services/version.js`、`sw.js` 与 Android `versionCode 101` / `versionName 0.1.1`。
- release APK `4,127,969` 字节；SHA-256 `C73E31F114F9F19FE6DF19DD70E1E9EA58AE1224AAEBF1304609FF85E2BE66BB`；包名 `com.guitarshell`；v1 / v2 签名校验通过。

**发布**

- `v0.1.1` annotated tag 指向代码提交 `066e8b4`，已推送 `origin`。
- GitHub Release `v0.1.1` 已正式发布：`https://github.com/moanet/GuitarShell/releases/tag/v0.1.1`。
- 资产 `GuitarShell-0.1.1-release.apk` 已上传（`4,127,969` 字节）；通过 GitHub API 重新下载后 SHA-256 与本地一致；用户确认实机验证通过。

## 0.0.8.10 — 暖纸日光 · 日间模式（已真机验收，UI 终版）

- **新增日间主题**：按用户提供的浅色九色色板新增「暖纸日光 · 日间模式」：背景 `#F3EDE3`、卡片 / 面板 `#FCF8F1`、主品牌 `#8F552C`、辅品牌 `#F3E8D6`、强调 `#C7863F`、常规文字 `#2A2520`、次要文字 `#7C7165`、成功 `#506E1B`、危险 `#A63E36`；边框 `#E5DAC8`。保留深色「复古木质 · 深夜琴房」原值不变。
- **双主题切换**：新增 `js/services/theme.js`，主题持久化在 `localStorage` 的 `gs_theme`，首次启动仍为深色；设置抽屉「外观」改为两张可点按主题卡，带 `aria-pressed` 与「使用中」标签，点按即切换，不再弹 Toast。
- **防启动闪色**：`index.html` 在样式表前内联读取 `gs_theme`，先落 `data-theme`、`color-scheme` 和 `meta[name=theme-color]`；浅色启动不会先闪深色。
- **全链路 token 化**：`css/layout.css` 重写为深 / 浅双主题 token，页面渐变、Header、Tabs、Toast、滚动条、焦点描边、遮罩、阴影、RGB 辅助色全部主题化；`sheet-reader.js`、`metronome.js`、`practice-log.js`、`tuner.js` 四个 Shadow DOM 组件完成换肤，硬编码色基本清零。
- **Canvas / SVG 跟随主题**：节拍器主 Canvas 与读谱迷你节拍器 Canvas 改为从 CSS 变量读取颜色，监听 `gs-theme-changed` 后重绘；练琴趋势 SVG 改为 `.bar` / `.bar.current` / `.axis-label` class，颜色走 `--chart-bar` / `--chart-current` / `--muted`，切主题无需重绘。
- **Android 系统栏**：新增 `ThemeBarsPlugin` 并在 `MainActivity` 注册，公开 `applyThemeSystemBars(String theme)`；深色状态栏 / 导航栏 `#0E1013` + 浅色图标，日间 `#F3EDE3` + 深色图标。`theme.js` 同时支持 `Plugins.ThemeBars` 与 `Capacitor.nativePromise('ThemeBars', 'setTheme')` 两条调用路径，兼容零构建 Capacitor 壳。
- **修复窄屏遮挡**：读谱「上次读到的位置」提示条改为按工具栏真实高度定位，390px 下工具栏换行时不再盖住「书签」按钮。
- **浏览器验收**：390×844 / 360×800 浅色均无横向溢出；`theme=light`、`meta=#F3EDE3`、`bg0=#F3EDE3`、`bg1=#FCF8F1`、`primary=#8F552C`、`heading=#2A2520`；设置抽屉 `active=light`、日间卡 `aria-pressed=true`；切回深色 `meta=#121110`、`primary=#B87B4C`、`heading=#F3E8D6`；书架卡片 `rgb(245,236,221)`、读谱工具栏 `rgb(252,248,241)`、记录当前柱 `rgb(143,85,44)`、调音器按钮渐变 `rgb(199,134,63)→rgb(143,85,44)`；`errors: []`。
- **Android 构建**：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 20` / `versionName 0.0.8.10`；`dexdump` 已含 `ThemeBarsPlugin`；APK 内含 `assets/public/js/services/theme.js`、`version.js`、`css/layout.css` 与 `assets/splash.html`。
- debug APK `5,133,204` 字节；SHA-256 `F1DA1EC0AF3A16C6DBF65251E02BFFD7F87AE422BCA8CD0BEF71071E33FFB29D`；debug 签名 v1 / v2 校验通过。
- 版本：网页 / SW `APP_VERSION = 0.0.8.10`；`package.json` / `package-lock.json` `0.0.8.10`；Android `versionCode 20` / `versionName 0.0.8.10`。
- **真机验收通过**：用户 2026-11-20 在手机上确认双主题与浅色系统栏效果良好，明确 `0.0.8.10` 作为 UI 终版冻结；Android 构建、APK 签名与浏览器回归一并通过。
- **发布**：代码与文档提交 `b9a0b17` 并推送 GitHub `main`，GitHub Pages 已上线 `APP_VERSION = 0.0.8.10`；GitHub Release `v0.0.8.10` 已上传 `GuitarShell-B1-spike-0.0.8.10-debug.apk`，重新下载 SHA-256 与本地一致，并已按真机确认转为正式 Release：`https://github.com/moanet/GuitarShell/releases/tag/v0.0.8.10`。

## 0.0.8.9 — 启动动画提速 + 蜗牛随机起点（已真机验收）

- **启动时长压缩**：真机反馈 `0.0.8.8` 的启动层 2.3 秒偏慢；`MainActivity` 显示时间改为 `1200ms`，淡出改为 `260ms`，总时长约 `1.46s`，落在 1–1.5 秒目标区间。
- **蜗牛随机起点**：`android/app/src/main/assets/splash.html` 的 `A_START` 由固定 `120°`（七点钟）改为 `Math.random() * 2π`，每次启动从轨道随机角度顺时针爬行；10 秒一圈、16 段渐隐拖尾、80° 实体段、0.45 不透明度、品牌文案与三点闪烁全部保持不变。首圈拖尾继续从随机起点裁剪，不会出现整圈亮起。
- **随机性验收**：浏览器连续重载 4 次，采样起点角度为 `-149.9°` / `91.4°` / `-52.1°` / `18.6°`，确认每次不同；启动页仍无滚动溢出，JS 错误列表为空。
- **Android 构建**：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 19` / `versionName 0.0.8.9`；APK 内含 `assets/splash.html` 与最新 `sheet-reader.js`；`classes4.dex` 已含 `MainActivity`。
- debug APK `5,102,363` 字节；SHA-256 `909EBA4D90F6A3E1993149B08F1DE3E5B46622322C316025E490206DA02E05CA`；debug 签名 v1 / v2 校验通过。
- 版本：网页 / SW `APP_VERSION = 0.0.8.9`；`package.json` / `package-lock.json` `0.0.8.9`；Android `versionCode 19` / `versionName 0.0.8.9`。
- **验收与发布**：按用户确认标记 `0.0.8.9` 实机验收通过；代码与文档提交推送 GitHub `main`。GitHub Release `v0.0.8.9`（Pre-release）已上传 `GuitarShell-B1-spike-0.0.8.9-debug.apk`，下载后 SHA-256 与构建产物一致：`https://github.com/moanet/GuitarShell/releases/tag/v0.0.8.9`。

## 0.0.8.8 — UI 终版：书架单行省略 + 附件终稿启动动画（已真机验收，启动时长由 0.0.8.9 修正）

- **书架标题单行省略**：`js/components/sheet-reader.js` 的 `.score-name` 从两行 clamp / `word-break: break-all` 改为 `display: block` + `width: 100%` + `white-space: nowrap` + `overflow: hidden` + `text-overflow: ellipsis`。超长文件名只占一行，尾部显示省略号；完整名称继续放在卡片 `title` 属性里，长按 / 悬浮可看全名。
- **书架验收**：390×844 下标题宽 `147px`、高 `17px`、`scrollWidth=504`、`clientWidth=147`，`whiteSpace=nowrap` / `textOverflow=ellipsis`；360×800 下宽 `132px`、高 `17px`，同为单行省略；卡片标签与书架布局不变。
- **启动动画终稿接入**：把 `splash-preview/splash-final-dark.html` 复制为 `android/app/src/main/assets/splash.html`，保留轨道 G（`#A46B40`）、奶白蜗牛、16 段线性渐隐拖尾、10 秒一圈、从七点钟方向顺时针爬行、三点闪烁；布局改成全屏，适配安全区，不再显示 300×540 手机外框。
- **原生启动层**：`MainActivity` 在 Capacitor 加载应用的同时叠加全屏 WebView 动画层，显示 2.3 秒后以 380ms 淡出并销毁；动画层拦截触摸，加载期间不会误触底层页面；系统状态栏 / 导航栏同步 `#0E1013`，`AppTheme.NoActionBarLaunch` 背景改为深色，原 Capacitor 蓝色 X 启动图不再出现。
- **启动页验收**：390×844 下 `.phone` 为 390×844、SVG 226×226、`scrollWidth=390` / `scrollHeight=844`，无滚动溢出；蜗牛在 0.9 秒与 1.8 秒的 `transform` 不同，拖尾 16 条 path 正常；360×800 下 SVG 209×209、`scrollWidth=360`，无横向溢出；JS 错误列表为空。
- **Android 构建**：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 18` / `versionName 0.0.8.8`；APK 内含 `assets/splash.html`、`assets/public/js/components/sheet-reader.js` 与 `assets/public/sw.js`；`classes4.dex` 已含 `MainActivity` 与 `splash.html` 字符串。
- debug APK `5,102,350` 字节；SHA-256 `D1DEC29D8A54B7E3418F687358A7335FCD8041AED3E61E9ABDFDD4777DB99614`；debug 签名 v1 / v2 校验通过。
- 版本：网页 / SW `APP_VERSION = 0.0.8.8`；`package.json` / `package-lock.json` `0.0.8.8`；Android `versionCode 18` / `versionName 0.0.8.8`。
- **真机反馈**：书架长标题单行省略、启动动画视觉与系统栏衔接通过；唯一问题是启动层 2.3 秒偏慢，由 `0.0.8.9` 缩短到约 1.46 秒并改为随机起点。

## 0.0.8.7 — 数据管理归拢 + Android 原生备份（已真机验收）

- **数据管理全部收进设置抽屉**：本地备份、从文件恢复、清空乐谱与练习记录、云同步入口统一放在右侧全局设置里；读谱页顶部不再保留备份 / 恢复 / 云同步按钮。
- **云同步入口迁移**：设置抽屉「云同步」卡片点击后自动切到读谱页并打开原有坚果云 WebDAV 弹窗；账号、应用密码、路径、同步通道与冲突检测逻辑保持不变。
- **读谱书架精简**：书架态隐藏读谱工具栏，只保留「导入 + 搜索 + 排序 + 标签 + 书架」；导入按钮放在搜索行最左侧，移动端仍打开拍照 / 相册 / 文件选择，桌面端保留文件夹导入图标；打开谱面后工具栏只显示返回、打卡、存进度、书签。
- **顶部齿轮右对齐**：品牌行改为整行布局，齿轮固定在右上角，左右留白与 26px 品牌图标对称（390px 宽下均为 20px）；版本徽标留在标题旁。
- **Android 原生备份**：新增 `SaveBackupPlugin` 与 `MainActivity` 注册；API 29+ 用 MediaStore 写入 `Download/GuitarShell/`，API 22–28 申请 `WRITE_EXTERNAL_STORAGE` 后写入公共 Download；返回真实文件名、路径与 content URI。
- **修复「提示成功但没有文件」**：Android WebView 不处理 `<a download>` + blob，旧实现只有 toast。现在 `js/services/backup.js` 新增 `saveBackupFile()`，壳内走 `Capacitor.nativePromise('SaveBackup', 'save')`，网页端继续浏览器下载；设置抽屉成功后显示实际保存路径。
- **备份文件名**：增加秒级时间戳，改为 `GuitarShell-backup-YYYYMMDD-HHmmss.json`，避免连续备份同名覆盖；备份 schema 仍为 2，恢复格式不变。
- **Service Worker**：缓存清单补入 `settings.js` 与 `backup.js`，PWA 离线不会漏文件；`APP_VERSION` 与缓存名同步 `0.0.8.7`。
- **浏览器验收**：390×844 下版本徽标 `v0.0.8.7`；品牌图标左距 20px、齿轮右距 20px、齿轮 27px；书架工具栏 `display:none`，搜索行依次为导入 74px、搜索 164px、排序 104px，标签栏与书架正常；设置抽屉宽 344px，云同步卡片可见；点击云同步后自动切到读谱页且 `cloudModalMask` 为 `modal-mask show`；打开谱面后工具栏恢复，仅返回 / 打卡 / 存进度 / 书签；Android UA 下导入按钮打开 `action-sheet-mask show`，文件夹按钮隐藏；网页端 `saveBackupFile()` 正确回退为 `native:false` / 浏览器下载目录；JS 错误列表为空。
- **真机验收通过**：用户确认 `0.0.8.7` 实机验收通过，原生备份实际落盘、`Download/GuitarShell` 路径可见；设置抽屉数据管理 / 云同步入口、读谱书架精简、齿轮右对齐均通过。此前无连接设备时保留的 `SaveBackup` MediaStore 写盘风险已关闭。
- **Android 构建**：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 17` / `versionName 0.0.8.7`，`WRITE_EXTERNAL_STORAGE maxSdkVersion=28`，启动图标仍为 `res/mipmap-*/ic_launcher_gshell.png`；`classes4.dex` 已包含 `SaveBackupPlugin`。
- debug APK `5,125,523` 字节；SHA-256 `414A360C03210AB4C9345E88DD5D321FF52075A4E2AA8A5244205B3A35577F43`；debug 签名 v1 / v2 校验通过。
- 版本：网页 / SW `APP_VERSION = 0.0.8.7`；`package.json` / `package-lock.json` `0.0.8.7`；Android `versionCode 17` / `versionName 0.0.8.7`。
- **发布**：`0.0.8.7` 代码与文档已推送 GitHub `main`，GitHub Pages 已上线 `APP_VERSION = 0.0.8.7`；未创建 tag / Release。

## 0.0.8.6 — 全局设置抽屉 + 读谱热区缩小（已真机验收）

- **读谱翻页热区缩小**：`navPrev` / `navNext` 从原来的整屏高度（`top:56px; bottom:120px`）改为谱面中线附近 `170px` 高、`7%` 宽的短条，JS 按 viewer 高度居中定位；保留左右翻页点击，不再用大片灰色区域盖住谱面。左右热区继续 `outline:none` + 点按高亮透明。
- **全局设置抽屉**：顶部标题栏版本徽标右侧新增齿轮入口，打开右侧抽屉。抽屉含：
    - **数据管理**：本机乐谱 / 练习记录条数、当前存储占用；本地备份 JSON、从备份文件恢复、清空乐谱与练习记录（二次确认）。恢复 / 清空后广播 `gs-data-changed` 与 `log-updated`，读谱书架和练习记录页即时刷新。
    - **外观**：展示当前唯一的「复古木质 · 深夜琴房」主题与九色 token，为后续多主题切换预留位置。
    - **关于**：自有图标、产品定位、当前版本 `v0.0.8.6`，明确无账号、默认不上传云端。
- **备份服务抽离**：新增 `js/services/backup.js`，统一打包 / 下载 / 解析 / 恢复；保留既有备份格式（`APP_VERSION`、`BACKUP_SCHEMA=2`、scores base64 + logs），与读谱页旧备份完全兼容。
- **继承 0.0.8.5**：启动图标 G 已真机确认「非常完美」；木鱼音色、全局按钮 / 读谱箭头无蓝色选中框继续保留。
- **浏览器验收**：390×844 下版本徽标 `v0.0.8.6`；齿轮 27px、无 outline / 点按高亮；设置抽屉宽约 344px，读到 1 份乐谱 / 4 条练习，`v0.0.8.6`，页面无横向溢出；备份载荷 scores=1 / logs=4 且恢复往返成功，非法 JSON 正确报「备份文件不是有效 JSON」；读谱箭头热区实测 `170×27px`、垂直居中，`outline-style=none`、`-webkit-tap-highlight-color=rgba(0,0,0,0)`。
- **验收与发布**：用户已确认 0.0.8.6 实机验收通过；代码与文档随 `0.0.8.7` 一起提交推送 GitHub，未单独创建 tag / Release。
- 版本：网页 / SW `APP_VERSION = 0.0.8.6`；`package.json` / `package-lock.json` `0.0.8.6`；Android `versionCode 16` / `versionName 0.0.8.6`。
- **Android 构建**：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 16` / `versionName 0.0.8.6`，启动图标仍为 `res/mipmap-*/ic_launcher_gshell.png`。
- debug APK `5,091,753` 字节；SHA-256 `A5B276B56256B6BF264E9C1E1F5DF34E5C9F20596325F234559C11114F1A1BE9`；debug 签名 v1 / v2 校验通过；真机已验收。

## 0.0.8.5 — 启动图标 / 按钮选中框 / 木鱼音色修正（图标已真机验收）

- **修复 0.0.8.4 未通过项：Android 启动图标**：放弃自适应前景铺满方案（真机上 G 撑满、背景被 MIUI 染棕）；改为独立 legacy 资源 `@mipmap/ic_launcher_gshell` / `ic_launcher_gshell_round`，按参考图右侧 `GShell` 比例把源图缩至约 95% 居中，G 约占图标 74%，四周保留近黑 `#0E1014` 留白，圆角半径约 22%；同时覆盖 mdpi / hdpi / xhdpi / xxhdpi / xxxhdpi，避开系统自适应背景着色。
- **清除按钮蓝色矩形选中框**：全局 `css/layout.css` 去掉按钮 focus-visible 琥珀 outline，改为 `button:focus, button:focus-visible { outline: none !important }` + `-webkit-tap-highlight-color: transparent`，并对 `html / body / *` 统一关闭点按高亮；`metronome.js` / `practice-log.js` / `tuner.js` / `sheet-reader.js` 四个 Shadow DOM 组件各自在样式顶部统一清除按钮、label、input、select 的 outline 与点按高亮。覆盖顶部四页切换、记录页“保存这次练习 / 练习趋势 / 近 7 天 / 近 12 月”、标题右侧版本徽标、读谱左右翻页热区 `div.nav-zone`（`navPrev` / `navNext`）及其他按钮。
- **节拍器音色**：`TIMBRES` 用“木鱼”替换“三角”；`audio.js` 新增 `woodblock` 独立合成（木腔双正弦共振 + 短带通噪声瞬态 + 75ms 指数衰减），不是仅改标签；`setTimbre` 接受 `woodblock`，旧存档 `triangle` 自动迁移；节拍器与读谱迷你节拍器共用，音色同步生效。
- **已在 0.0.8.4 真机验收通过并保留**：读谱单页提示“上次读到的位置”+ 2 秒停留；记录页默认“记录本次练习”+“练习记录列表”、“练习趋势”折叠、累计统计移入趋势底部；顶部标题栏 26px 自有品牌图标。
- **已推送**：`0.0.8.5` 代码、图标资源、README 与 CHANGELOG 已提交并推送 GitHub；测试 APK 继续本地交付，不创建 Release。
- 版本：网页 / SW `APP_VERSION = 0.0.8.5`；`package.json` / `package-lock.json` `0.0.8.5`；Android `versionCode 15` / `versionName 0.0.8.5`。
- **浏览器验收**：390×844 下版本徽标 `v0.0.8.5`；顶部四页切换、版本徽标、记录页保存 / 趋势 / 近 7 天 / 近 12 月、节拍器设置面板全部按钮、读谱书架 / 谱面工具栏按钮计算样式 `outline-style = none`、`-webkit-tap-highlight-color = rgba(0,0,0,0)`；读谱左右热区 `navPrev` / `navNext` 同时确认无 outline、点按高亮透明，全页蓝色高亮计数为 0；音色列表为“正弦 / 方波 / 木鱼”，`audioEngine.click({type:'woodblock'})` 无异常。
- **Android 构建**：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 15` / `versionName 0.0.8.5`，启动图标为 `res/mipmap-*/ic_launcher_gshell.png`（不再走 `mipmap-anydpi-v26` 自适应 XML）。
- debug APK `5,110,820` 字节；SHA-256 `4CE1F9B59ADC73C9049974A9E5E7C4994F40062E20B0D1A051FF53D7311BDAAE`；debug 签名 v1 / v2 校验通过；启动图标已真机确认通过。读谱左右箭头热区偏大，转 `0.0.8.6` 缩小。

## 0.0.8.4 — UI 细节修正第一版（图标未通过，已被 0.0.8.5 取代）

- **读谱恢复提示**：单页谱由“上次读到上次的位置”改为“上次读到的位置”；提示条显示后停留 2 秒自动收起，与底部“已恢复上次练习速度”提示一致；多页谱仍显示具体页码。
- **自有品牌图标**：顶部标题栏移除吉他 emoji，改用 `icon-gShell-192.png` 作为 26px 品牌图标；Android 使用 `icon-gShell-512.png` 重新生成 mdpi / hdpi / xhdpi / xxhdpi / xxxhdpi 的 `ic_launcher.png`、`ic_launcher_round.png` 与自适应前景 PNG；自适应背景色统一 `#0E1014`，移除默认白色 / 青色背景。
- **记录页排版**：默认只展示“记录本次练习”表单 + “练习记录列表”；原“累计打卡 / 累计分钟”大统计栏删除并收进趋势面板底部；“练习趋势”改为一行折叠栏，显示近 7 天 / 近 12 月摘要，点击展开图表、TOP 排行和累计统计；累计值字号 13px，与趋势标题一致。
- **浏览器验收**：390×844 下记录页默认 `trend-box collapsed`，统计元素高度 0；展开后图表 / TOP / 累计正常，`scrollWidth = 390`；读谱测试数据提示文案为“上次读到的位置 · 11月20日 13:40”，2 秒后 `display:none`；顶部图标 26×26，页面无 JS 异常。
- **未发布**：本轮只生成测试 APK，未提交、未推送 GitHub，等待真机确认。
- 版本：网页 / SW `APP_VERSION = 0.0.8.4`；`package.json` / `package-lock.json` `0.0.8.4`；Android `versionCode 14` / `versionName 0.0.8.4`。
- Android 构建：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 14` / `versionName 0.0.8.4`。
- debug APK `5,029,116` 字节；SHA-256 `C88C51EBC356CE3E242C094E443FB467A408D161C87A34AED020BDB927BCB274`；真机复测待确认。

## 0.0.8.3 — UI 复古木质重构（真机验收通过并推送）

- **视觉方向**：从赛博极客青绿风整体切到「复古木质 / 深夜琴房 / 咖啡馆」；取消青蓝、亮绿与霓虹发光，统一暖木、低饱和、大圆角。
- **9 色 token**：`--bg0 #121110`、`--bg1 #1E1B18`、`--line #2C2622`、`--primary #B87B4C`、`--secondary #F3E8D6`、`--accent #D99E6A`、`--txt #EAE3D9`、`--muted #8A8075`、`--success #6B8E23`、`--danger #B54A42`；`css/layout.css` 保留 `--cyan / --amber / --green / --red` 旧变量别名，避免组件样式断裂。
- **全局外壳**：深黑棕底 + 极淡木棕 / 橄榄径向光晕；header 深木棕渐变、暖色阴影；tabs 胶囊圆角、active 半透明木棕；toast、版本徽标、placeholder、滚动条、focus-visible 同步暖化；`theme-color` / manifest 背景改 `#121110`。
- **节拍器**：播放按钮木棕渐变、运行中铁锈红；拍点方块木棕 / 琥珀 / 奶白；旋钮轨道深木色，进度奶白 → 琥珀 → 木棕，手柄奶白光晕；设置面板、细分 / 拍号 / 音色、range、数字输入全部暖化。
- **调音器**：仪表深木面板；命中音名 / 指针 / 中心刻度橄榄绿；音分曲线琥珀；弦按钮、A4 校准、标准音、反馈按钮木棕 / 橄榄；开始按钮木棕渐变、停止铁锈红渐变。
- **读谱**：工具栏 / 筛选 / 卡片 / 弹窗全部木质化；主按钮与云同步木棕渐变；标签高亮半透明木棕 + 奶白文字；卡片 hover 木棕边框 + 暖阴影；迷你节拍器播放木棕渐变、圆环奶白 → 木棕、停止铁锈红。
- **练琴记录**：统计数字琥珀；打卡按钮木棕渐变；柱状图木棕、今日奶白；TOP 进度条深木 → 琥珀；输入框、分段切换、卡片、删除按钮统一木质调。
- **浏览器验收**：390×844 视口依次检查节拍器 / 读谱 / 记录 / 调音四页；版本徽标 `v0.0.8.3`，`body` 计算色 `rgb(18,17,16)`，四页 `scrollWidth = 390` 无横向溢出；打卡按钮、调音开始按钮均为木棕渐变。
- **真机验收**：用户确认 UI 复古木质重构通过；代码与 README 推送 GitHub。
- 版本：网页 / SW `APP_VERSION = 0.0.8.3`；`package.json` / `package-lock.json` `0.0.8.3`；Android `versionCode 13` / `versionName 0.0.8.3`。
- Android 构建：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 13` / `versionName 0.0.8.3`。
- debug APK `4,983,212` 字节；SHA-256 `0D8A8B8D0BC6A1C3307E5E90840351486750AA3AEFF590D29E6A73F5AE6175C1`；真机视觉效果待复测。

## 0.0.8.1 — C1b 原生插件通道修正（真机验收通过）

- **问题**：`0.0.8.0` 的 `wakelock.js` 只读取 `window.Capacitor.Plugins.KeepAwake`。零构建壳只注入 `native-bridge.js`，没有 `Plugins` 命名空间，原生路径会静默落空并回退 Web，原生 `FLAG_KEEP_SCREEN_ON` 实际不会生效。
- **修正**：`getNativePlugin()` 改为优先使用 `Capacitor.Plugins.KeepAwake`（若未来引入 `@capacitor/core`），否则使用 `Capacitor.nativePromise('KeepAwake', 'enable' / 'disable' / 'isEnabled', {})` 直连原生桥。
- **模拟壳验证**：临时把 `window.Capacitor` 设为 `isNativePlatform: () => true` 并提供 `nativePromise`，`acquire` 后 `mode=native / active=true`，调用记录为 `KeepAwake:enable`；`release` 后 `active=false`，调用记录追加 `KeepAwake:disable`。
- 版本：网页 / SW `APP_VERSION = 0.0.8.1`；`package.json` / `package-lock.json` `0.0.8.1`；Android `versionCode 12` / `versionName 0.0.8.1`。
- Android 构建：`cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 12` / `versionName 0.0.8.1`。
- debug APK `4,982,163` 字节；SHA-256 `DD20784171785CEA6710FBA913CB70C92E90488D0A7053AEFDA7608E83A098A0`；真机常亮效果待复测。

## 0.0.8.0 — C1b 屏幕常亮首包（已被 0.0.8.1 取代）

- **新增常亮服务**：`js/services/wakelock.js` 统一管理屏幕常亮，按 reason 引用计数，允许节拍器 / 读谱 / 调音同时持有；`acquire` / `release` 幂等，`wakeLockState()` 供调试。
- **双路径**：壳内优先调用 Capacitor 原生插件 `KeepAwake`（Android `FLAG_KEEP_SCREEN_ON`）；原生不可用时回退 `navigator.wakeLock.request('screen')`。原生插件调用失败会标记并自动回退，不阻塞页面。
- **接入点**：节拍器 `start()` 申请 / `stop()` 与 `onStop` 释放；读谱 `openScore()` 申请 / `返回书架`、切走读谱页、组件卸载释放；调音 `isListening = true` 后申请 / `stopTuner()` 释放。
- **可见性恢复**：`visibilitychange` 时页不可见则释放，回到前台仍有 reason 则自动补申请；`pagehide` 清空 reason，避免冷启动残留。
- **原生层**：新增 `KeepAwakePlugin.java`（`enable` / `disable` / `isEnabled`），`MainActivity.onCreate()` 在 `super.onCreate()` 前注册；Manifest 补 `WAKE_LOCK`，用于 WebView 内 Web Wake Lock 回退路径。
- **未引入前台服务**：后台 / 锁屏节拍器已由 `0.0.7.2` 真机验证续响；本轮不再叠加 Android 14 前台服务类型 / 通知权限复杂度。`FLAG_KEEP_SCREEN_ON` 只作用于窗口，切后台不会继续耗电。
- 版本：网页 `APP_VERSION = 0.0.8.0`；`sw.js APP_VERSION = 0.0.8.0` 并补缓存 `js/services/wakelock.js`；`package.json` / `package-lock.json` `0.0.8.0`；Android `versionCode 11` / `versionName 0.0.8.0`。
- 浏览器验证：节拍器启动 `active=true / mode=web / reasons=['metronome']`，停止后 `active=false`；打开谱面 `reasons=['reader']`，返回书架清空；用合成音频流启动调音 `reasons=['tuner']`，停止 / 切页后清空；同时申请两个 reason 后只释放一个，常亮仍保持。
- Android 构建：`npm run cap:sync` → `gradlew assembleDebug` BUILD SUCCESSFUL；`aapt` 确认 `versionCode 11` / `versionName 0.0.8.0` 与 `WAKE_LOCK`；`dexdump` 在 `classes4.dex` 找到 `KeepAwakePlugin`。
- debug APK `4,981,896` 字节；SHA-256 `DAB9E4467D72F222B18FD71A01D241BED75C30F28DD14380CE5AB64A6167CD14`；真机常亮效果待复测。
- 已知问题：零构建壳没有 `Capacitor.Plugins` 命名空间，原生路径未真正生效；由 `0.0.8.1` 修正。

## 0.0.7.3 — B1-spike 体验修复（真机验收通过）

- **mini 节拍器步进**：`mmMinus` / `mmPlus` 此前只有按钮、没有事件绑定；现按 `±1 BPM` 步进，调用 `updateMmBpm()`，播放中同步 `mmHandle.setBpm()`，并广播 `bpm-changed` 给主节拍器。
- **提示音干扰**：调准“叮”触发后设 420ms 检测保护窗（覆盖 0.32s 音效尾音 + 扬声器/采集延迟）；窗口内 `updatePitch()` 直接跳帧，不采样、不清历史，指针和音分读数保持上一帧。
- **读谱全屏**：缩放列新增 `⤢ / ⤡` 全屏按钮，顺序为 `＋ / − / 全屏`；全屏用 `:host(.reader-fullscreen)` 固定层覆盖整个视口并隐藏工具栏，壳内跳过原生 Fullscreen API，避免 WebView reject / 闪退。
- **控件渐隐**：`＋ / − / 全屏` 与 mini 节拍器共用“谱面交互即 0.15 透明度、指针进入控件即实体化”的状态机；刚打开谱面保持实体化。
- 版本：网页 `APP_VERSION = 0.0.7.3`；Android `versionCode 10` / `versionName 0.0.7.3`；debug APK 5,009,621 字节，SHA-256 `1D863853C4FE5E7C712C1D1C5B3FDDD1AB9F64BADC00B049D5BCBC8B536A55F9`。
- 本地验证：mini 步进 `120 → 121 → 119`，播放中 handle 同步 `119 → 120 → 119`；合成麦克风采样确认提示音窗口内 `lastAnalysisAt` 冻结约 420ms 后恢复；594×891 全屏下工具栏 `display:none`、host 覆盖 `594×891`。
- B1-spike `0.0.7.2` 已在真机验收，后台 / 锁屏节拍器可持续发声；C1b 继续补常亮、长时 Doze 与音频焦点兜底。
- `0.0.7.3` 三项修复已真机复测通过。

## 0.0.7.2 — 标准音低音弦响度补偿（真机验收通过）

- 调音器标准音试听按弦号设置电平：E2 `0.36` / A2 `0.34` / D3 `0.30` / G3 `0.28` / B3 `0.25` / E4 `0.22`，低音 E/A 明显加强，高音 e 保持原响度。
- 低频弦（<140Hz）补入 2/3/4 次谐波；中频弦（140–220Hz）补入 2/3 次谐波，让手机小喇叭更容易推出可听的中频泛音。
- 网页端音频图实测 RMS：E2 `0.290`、A2 `0.275`、D3 `0.219`、G3 `0.206`、B3 `0.168`、E4 `0.148`，低音相对高音 e 提升约 5–6dB。
- Android `versionCode 9` / `versionName 0.0.7.2`；debug APK `4,976,609` 字节；SHA-256 `E38AC5D2D26E11A4D7CB8626D7E35153D5F6F4BDCA491CBF78AA5640E22ABCCC`。
- 提交 `81ceb95`，tag `v0.0.7.2`；GitHub Release 以 **Pre-release / 测试性质** 发布，资产 `GuitarShell-B1-spike-0.0.7.2-debug.apk`。

## 0.0.7.1 — B1-spike 真机反馈修复（已并入 0.0.7.2 推送）

真机测试集中反馈 5 个问题，均先改网页端再回灌 APK：

- **调音器标准音不响**：参考音改为基音 + 2/3 次谐音；试听前 `await audioEngine.resume()`，并用 `refEpoch` 防止连续点击 / 切页时旧异步恢复偷偷发声。网页端确认 `AudioContext` 为 `running`、Analyser 有信号；实际扬声器可听性留真机复测。
- **导入文件面板挤压**：`sheet-reader.js` 中卡片 22px 圆形按钮与底部操作面板的 `.action-btn` 样式冲突；拆为 `.card-actions .action-btn` / `.action-sheet .action-btn`。面板改为整行横排、`max-height:80vh` 可滚动、底部安全区。360px 下按钮 `320×55`。
- **节拍器圆形主体缩放**：`.practice-hud` 改为固定 `42px` 常驻占位，`.show` 只控制 `opacity/visibility`；HUD 文案压缩为 `Swing 50% · 变速 120→160 · 每2小节 · ⏳15分`。360px 下开关 HUD 前后 `knobCanvas` 均为 `656×656`（CSS 328px），`knobWrap` 高度不变。
- **云同步键盘遮挡**：弹窗顶部对齐 + 内部滚动、`max-height:100%`；`cloudUser/cloudPass/cloudPath/cloudBase` focus 后 `scrollIntoView`；viewport 补 `interactive-widget=resizes-content`，Android `MainActivity` 补 `adjustResize`。360×420 短视口下账号/密码仍在可视区。
- **读谱排序栏文字显示不全**：`.search-inp` 补 `min-width:0`；`.sort-sel` 补 `flex:0 0 auto; min-width:104px; max-width:42vw`。360px 下排序框右边界 `344px`，`最新添加` 完整显示。

## 0.0.7.0 — B0 打壳前体检 + B1-spike 预演包

### B0 打壳前体检（已验收，提交 `0800edc`，tag `v0.0.7.0`）

- **manifest 去写死**：`start_url` / `scope` 由 `/GuitarShell/` 改为 `./`；本地根目录、Pages 子目录与未来 APK 本地资源共用一份 manifest。模拟解析：Pages → `/GuitarShell/`，本地 → `/`。
- **SW 清单对齐**：删除未使用的 `base` 死代码；`ASSETS_TO_CACHE` 补入 `js/services/toast.js`。22 个有效缓存项全部存在；离线断网重载后四大模块仍可打开。
- **壳内 SW 策略**：检测到 `window.Capacitor.isNativePlatform()` 为真时跳过 Service Worker 注册，网页端继续注册，避免 APK 内“资源已本地打包又叠一层 SW 缓存”的双缓存风险。模拟壳测试注册调用 0 次、无 registration、应用正常加载。
- **统一轻提示**：新增 `js/services/toast.js`；调音器麦克风失败不再弹 `alert()`，改为停止已建立音轨、复位按钮为「🎤 开启麦克风」、状态文字转红并提示原因。7 条浏览器用例 PASS。
- **安全区**：header 增加 `env(safe-area-inset-top/right/left)`，`.view-section` 预留 `safe-area-inset-bottom`；360px 无横向溢出。
- **360px 结构审计**：四个 Tab 切换均无横向溢出；360×800 下 header 自动换行成 92px 两行；四个页面内容均可完整进入滚动区。窄屏视觉压缩留给 UI 终版，不在 B0 冻像素。
- **壳层风险决策**：manifest 相对路径 / SW 漏缓存 / 壳内双缓存 / WebView alert 割裂 / 安全区 / 键盘顶起 / IndexedDB 配额 / 锁屏音频；B0 只做网页端能验证的部分，真机项交给 B1-spike。

**壳层风险与决策清单**

| 风险 | B0 决策 | 验证状态 |
| --- | --- | --- |
| Pages 子目录 / 本地根目录 / APK 三套路径 | manifest 用相对 `./`，SW 缓存全部相对 SW 根 | ✅ 路径解析 + 本地离线重载通过 |
| SW 漏缓存导致离线白屏 | 缓存清单与实际 import 对齐，补 `toast.js` | ✅ 22 项缓存全部存在；断网重载四大模块可开 |
| APK 内资源已本地打包，再叠 SW 会双缓存 | 壳内跳过 SW 注册，网页端保留 | ✅ 模拟壳测试通过；真机 B1-spike 复核 |
| WebView 原生 `alert()` 割裂 | 麦克风失败改应用内 toast + 状态文字 | ✅ 7 条浏览器用例 PASS |
| 刘海 / 状态栏 / Home Indicator 遮挡 | header 与 view-section 预留 `env(safe-area-inset-*)` | ⏳ 360px 结构通过；真机 B1-spike |
| Android 返回键 / 键盘顶起 / 横竖屏 | 不在网页端假装通过，交给 B1-spike | ⏳ B1-spike |
| IndexedDB 配额 / 文件选择器 / 震动权限 | 记录为宿主风险，B1-spike 逐项实测 | ⏳ B1-spike |
| 锁屏 / 切后台音频焦点 | Web 端先保留现状，C1b 再做前台服务 | ⏳ C1b |

### B1-spike Capacitor 预演包（不发布）

- Capacitor 6.2.3 + Android API 34 + build-tools 34.0.0，包名 `cc.ccwu.guitarshell.spike`，应用名 `Guitar Shell`；权限 `INTERNET` / `RECORD_AUDIO` / `MODIFY_AUDIO_SETTINGS` / `VIBRATE`。
- Web 资源、`toast.js`、`sw.js` 打进 `assets/public`，壳内跳过 SW；debug APK 由 Gradle 8.7 构建。
- 本机 SDK `I:\Tools\android-sdk`；换机需改 `android/local.properties` 或设置 `ANDROID_HOME`。
- 真机待验收：麦克风权限与采样、PDF/图片导入、IndexedDB 配额、锁屏/切后台音频、震动、返回键、状态栏/安全区、键盘顶起。

## 0.0.6.5 — C5 UI 收尾（已验收推送，提交 `492f9c2`）

- 调音器「开启麦克风 / 停止调音」去掉点击高亮与焦点矩形，保留原蓝 / 红胶囊与光晕。

## 0.0.6.4 — C5b 调音器界面（已验收）

- A4 以 `− / 440 Hz / +` 步进 1Hz，430 / 450 边界自动禁用；改动即写入 `guitar_tuner_a4` 并重算六弦目标。
- 标准音按钮在选弦后可用，点击播 1.2 秒参考音；播放期间暂停检测，避免麦克风把扬声器参考音当成琴声。
- 音分曲线记录最近 10 秒偏差（±50¢），100ms 刷新，进入 ±5¢ 转绿。
- 自定义调准音效占位：`audio.js` 的 `CUSTOM_CHIME_URL` 留空，做好音效后放 `assets/` 并同步 `sw.js` 缓存。
- 17 条 C5b 用例 + 9 条六弦精度 / 节拍器共存用例 PASS；六弦逐弦偏差 ≤ 0.02 音分。

## 0.0.6.1～0.0.6.3 — C5a 调音器底层（并入 0.0.6.4）

- **0.0.6.1 YIN**：新建 `pitch.js`，自相关整体换 YIN（差分 → CMNDF → 首个谷 + 抛物线插值）；A4 支持 430–450 校准并写本机 `guitar_tuner_a4`，六弦目标频率由 MIDI 推算、不再写死；`nearestNote` 输出音名 / 八度 / 音分；RMS 门限、置信度 ≥ 0.6、5 帧中值滤波、30fps 节流。
- **0.0.6.1 低音 E2 尾音修复**：基频衰减、二次谐音占主导时，164.8Hz 会被 `foldToGuitarFundamental()` 折回 82.4Hz，自动模式不再跳成 D3、手动 E2 不再误报偏高；停声 500ms 后清空旧读数。31 条 Node 用例 + 20 条浏览器全链路 / 低音衰减复现 PASS。
- **0.0.6.2 离页关麦**：监听 `app-tab-changed`，切离调音页立即关麦、断开分析器、复位按钮与读数；`stopEpoch` 防止「刚点开启就切页」时异步权限回来又偷偷启动。
- **0.0.6.2 / 0.0.6.3 调准反馈**：进入 ±5 音分时播 2093Hz + 4186Hz、0.32 秒衰减的“叮”（与节拍器 60ms 的“哒”区分），并 `navigator.vibrate(50)`；只在刚进入音准区触发，1.2 秒内不重复。提示音 / 震动各有开关，存 `guitar_tuner_feedback_sound` / `guitar_tuner_feedback_vibrate`；不支持震动时按钮置灰。15 条浏览器用例 + 4 条音色用例 PASS。

## 0.0.6.0 — C1a 页级书签 + C4 节拍器满血（已验收推送）

- 页级书签：阅读态「🔖 书签 N」；按页升序显示页码 + 时间，点行跳页并关面板，可单删；同页刷新时间，上限 30 条；存 `bookmarks: [{page, at}]`，随备份 / 云同步。
- 节拍器设置四组：逐拍重音（四态循环 + 圆点着色，静音占拍位）、Swing（0.5 → 0.75）、变速练习（起始 → 目标，每 N 小节递增，**到目标后保持 N 小节再停**）、倒计时（1～180 分钟）。
- HUD 一行摘要（含目标保持进度）；迷你节拍器同步重音 / Swing。
- 33 条 UI + 14 条引擎 + 6 条迷你同步用例 PASS；0.0.6.0 追加 11 条「保持 N 小节」用例 PASS。
- README 全面重构：架构 / 盘点 / 迭代 / 看板归档。

## 0.0.5.15 — C1a + C4（并入 0.0.6.0）

- 页级书签；节拍器逐拍重音 / Swing / 变速 / 倒计时 / 迷你同步。

## 0.0.5.14 — C3 练习趋势（已推送，提交 `4dccd2e`）

- 近 7 天 / 近 12 月手写 SVG 柱状图、今天 / 本月高亮、汇总、TOP5；窄屏可收起，状态存 localStorage。17 条用例 PASS。

## 0.0.5.13 — C2 找谱（已推送，提交 `bcdf253`）

- `pinyin.js` 覆盖 U+3400～U+9FFF 共 27648 字，纯本地；搜索支持中文 / 英文 / 拼音首字母子序列；标签改多选 AND。13 条用例 PASS。

## 0.0.5.12 — B4 PDF 内存（已推送，提交 `acc2e89`）

- 所有页先建 `aspect-ratio` 占位；只保留可见页 ±3 的位图，滚出即 `canvas.width=0` + `page.cleanup()`；位图密度按实际宽度 × min(DPR,2)；渲染串行可取消，关谱 `pdf.destroy()`。
- 实测 40 页首页只活 4 页 11.8MB，滚到第 30 页只保 7 页。

## 0.0.5.11 — B2 音频引擎（已推送）

- 抽出 `audio.js` 单例：共享 `AudioContext` + `masterGain`；节拍只保留一份 lookahead；每路独立总线，停止即静音，掐掉已排队的 100ms 尾音；`setBpm` 把下一拍往回收；调音器改用 `openAnalyser()`，不再 `close()`。

## 0.0.5.10 — B3 入口清理（已推送，提交 `8adc92f`）

- 去掉重复的 `loadComponents()`、`<meta>` 全部回 `<head>`、静态资源只留一份；图标 / manifest / 样式去重。

## 0.0.5.7～0.0.5.9 — A 数据闭环（已推送）

- **云同步多通道**：本地代理（仅 http 调试页）→ 自建域名 `dav.noamet.ccwu.cc` → workers.dev；用户手填通道最高优先，超时 / 5xx 自动换线，全失败才报错。
- **冲突检测**：同步成功后按备份路径存「时点 + etag」；上传前 `stat()` 比对，云端变过就提示；下载前用 `getLocalChangeStamp()` 判断本地是否动过。
- **空备份保护**：0 谱 0 记录时强提示将被清空的数量，取消即不写库。
- **载荷规范化**：`version` 取 `APP_VERSION`、新增 `schema`、恢复前校验结构；补「备份版本 + 文件名转义」。
- **应用密码**：`vault.js` AES-GCM 加密，密钥不可导出、独立库存储；明文不进 localStorage / 备份 / 日志。
- 验收：手机 4G + 电脑「覆盖本地」全链路通过；A 机上传 → B 机再上传弹出「云端被改过」。

## 0.0.5.6 — 基线

- 四大模块可用：节拍器 / 读谱 / 记录 / 调音；阅读进度双轨制成形。

## 历史专题：阅读进度双轨制

- 旧版「返回书架存 scrollTop」有三重问题：iframe 内滚动父级读不到、药丸读书架旧快照、像素值换缩放 / 设备即失效。
- 现方案：统一 Canvas 渲染；存「页码 + 页内比例 + scrollY + 时间戳」；手动档（📍 / 打卡勾选）+ 弱自动档（返回书架必存、每 5 分钟静默存，切走 tab 不写）；打开谱现取最新记录；药丸按页码 + 比例精确跳转；打卡日志带页码；备份 / 恢复 / 云同步共用同一份载荷。



