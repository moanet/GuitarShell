# CURRENT_TASK-0.3.9-dev-style-base-sheet

- **状态**：阶段三「Shadow DOM 样式基线层抽取（base-sheet）」**已立项**（2026-12-16 用户拍板为下一阶段，先于阶段四播放页专项）；**S0–S5 已完成并经用户本人真机验收通过（2026-12-16，S2 app-dialog 与 S5 七组件同包）；S5.5 真机反馈基线补丁两项均经用户本人真机通过（2026-12-16「没有问题了」）；S6 收口完成（规则 2 转硬失败 `6955e6f`、CHANGELOG 补登 `d53a682`、UI_DESIGN_SPEC 补 §2.9 本地节），本档归档 `docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-style-base-sheet.md` 并重建空根**——S0 裁决 19 项已冻结，S1 基线模块、S2 app-dialog 样板、S3 门禁、S4 色值清零、S5 七组件迁移均已推 dev（详见任务表与执行记录）。本档由本地预制书 `docs/dev/CURRENT_TASK-0.3.8-dev-style-base-sheet.md`（2026-12-15 评审版）启用，已按 v0.3.9 核对漂移（见「技术落点·漂移核对」）。
- **目标版本**：随 dev 累积进下一稳定版，默认末位 +1 为 **0.3.10**（进入 `0.4.x` 需单独决定，构建前锁定、不预占）；验收前不 bump 四处版本字段，dev 包仍为 `0.3.9-dev.<时间戳>` / code 160（VERSIONING.md §2.1/§3）。
- **基线**：当前已发布稳定版 `0.3.9` / `versionCode 160`（2026-12-15，tag `v0.3.9`）。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.8-dev-stage2-appearance.md](docs/archive/0.3.X/CURRENT_TASK-0.3.8-dev-stage2-appearance.md)（阶段二 2a–2d/2c，已随 0.3.9 发布）；阶段一 1a–1e 见同目录 `CURRENT_TASK-0.3.8-dev-stage1-ux-quickfix.md`。
- **依据**：[TASK.md](TASK.md) §4、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)（本地不入库）、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、本档「技术落点 / 验收口径」；预制原件 [docs/dev/CURRENT_TASK-0.3.8-dev-style-base-sheet.md](docs/dev/CURRENT_TASK-0.3.8-dev-style-base-sheet.md)（本地不入库，仅存档）。

> 本文件为阶段三任务书（根文件名仍为 `CURRENT_TASK.md`，归档时才重命名为 `CURRENT_TASK-0.3.9-dev-style-base-sheet.md` 移入 `docs/archive/0.3.X/`，VERSIONING §2.1）；`docs/` 下规范与归档仅本机保留、不随 git 同步（TASK 规则 17），文中 docs 链接只在本机有效。

## 本档目标

把 8 个 Web Component 各自复制的 Shadow DOM 基线层（`:host` 字体/盒模型/安全区、表单控件、按钮三态、弹层壳、焦点环、滚动条）抽成一份共享 `js/ui/base-sheet.js`，经 `adoptedStyleSheets` 注入（带老 WebView `<style>` 降级），并把「基线不得在组件内重复」「App 内颜色只能来自 token」锁进 `npm run check`；同步在 UI_DESIGN_SPEC 补「样式分层归属」。**不追求样式总量下降、不合并组件私有选择器、不重构组件 JS 逻辑 / DOM**（仅允许为复用基线加 class）；分享卡 / 裁剪器两个导出画布豁免主题 token 化。目标是改一处基线只改一处，而非 UI 大扫除。

## 阶段任务表（S0–S6）

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| S0 | 冲突裁决表与取值冻结（立项第一步，不写代码） | P0 | 八组件基线现状 vs 规范逐项拍板 | 产出《基线取值与冲突裁决表》（8 维度），用户逐项确认；「预期视觉变化清单」冻结（弹层圆角 16→18、开关 42×24→44×26 等） | 已完成（`cf10882`） |
| S1 | 建 `js/ui/base-sheet.js` 并接入 | P0 | 七类基线收进一份 CSSStyleSheet，含降级 | 导出 `baseSheet`/`adoptBase()`；单个 shadow root 挂载无异常；`sw.js` 清单加 `./js/ui/base-sheet.js` 且 check 绿；不支持 adoptedStyleSheets 时退回 `<style>` 注入 | 已完成（`8c630da`） |
| S2 | `app-dialog` 迁样板 | P0 | 最小组件验证可行性、层叠顺序与真机表现 | computed 前后一致（S0 冻结的预期变化除外）；深浅弹窗符合冻结口径；组件私有规则能覆盖基线（层叠断言通过）；真机通过 | 已完成（真机通过，`bc8180b`） |
| S3 | `check` 加样式两规则（先告警，不阻断存量） | P0 | 色值与基线重复可被门禁发现 | `npm run check` 输出规则 1/2 报告；规则 1 豁免分享两文件、规则 2 识别 `base-override`；S3 阶段存量只报告不失败 | 已完成（`d0e7dbc`） |
| S4 | 清零 App 内硬编码色值（分享两文件豁免） | P1 | App 内颜色只来自 token | 规则 1 对 App 内组件硬失败通过；分享两文件按专用固定 token / 固定色处理并在 S0 表注明；CDP 前后色值一致 | 已完成（`3b7fe7e`，sw `e1c4003`） |
| S5 | 逐组件迁移（七个，分享两组件按豁免口径） | P1 | 各组件删净重复基线 | 每组件规则 2 计数归零（`base-override` 豁免除外）；视觉零回归（S0 预期变化除外）；每组件单独提交 | 已完成（真机通过，七组件 `ad71784`→`9f88c70`，sw `9582204`） |
| S5.5 | 真机反馈基线补丁：输入框焦点去外环 + 滚动条收细至 4px | P1 | 修 S5 真机发现的两处基线缺陷（①③） | 节拍器设置内 input/select 聚焦仅边框 primary 高亮、无外圈套边（base-sheet 兜底 outline:none）；shadow 与主文档滚动条统一 4px + 半透明滑块（仅位置指示、无拖拽），深浅主题一致 | 已完成（真机通过，`ba537ac`/`4d4d854`） |
| S6 | 规范补节 + 收口 | P1 | 分层归属成文，规则 2 转硬失败 | 本机 UI_DESIGN_SPEC 含「样式分层归属」；规则 2 阈值 0 阻断（豁免就位）；`npm run check` 全绿；CHANGELOG 已核对补登 | 已完成（`6955e6f`/`d53a682`，SPEC 本地） |

> 规则：一行一个可独立验收任务；「验收」列只写可观察现象 / 关键断言，完整落点、CDP 断言、对比度、截图与排查过程放表后「技术落点 / 验收口径 / 执行记录」。原初稿 S1–S6 编号保留，新增 S0 为立项前置；原 S3「三项规则」中的规则 3（全仓字号 / 圆角 / 间距体检）已按用户拍板移出，S3 只留规则 1/2。

## 立项拍板与口径（2026-12-15 评审，4 项用户拍板优先于初稿）

1. **整体后置到阶段二之后、S1–S6 一次立项**：不与阶段一（1a–1e）、阶段二（2a–2d/2c）交叉；2026-12-16 用户确定本档（阶段三）为下一阶段，先于阶段四播放页专项。
2. **share-preview / share-bg-crop 豁免规则 1**：二者是导出给外部的分享图画布，颜色有意固定、不跟随 App 深 / 浅主题；其硬编码颜色不按「只能来自全局 token」清零，改用分享卡专用固定 token（如 `--share-*`）或在 S0 裁决表明确保留固定值，规则 1 扫描对这两个文件豁免。
3. **原规则 3（全仓字号 / 圆角 / 间距体检）移出本档**：门禁只保留规则 1（色值）与规则 2（基线重复），不做全应用数值体检。
4. **立项第一步先出《基线取值与冲突裁决表》**：S0 整理弹层圆角、主 / 次按钮高度、开关尺寸、表单控件、`:host` 等冲突项，逐项给「八组件现状值 / UI_DESIGN_SPEC 规范值 / 建议值 / 预期视觉变化」，交用户拍板冻结后才允许动 S2。

**评审补充技术修正（已并入下文）**：

- S4 旧快照硬编码色值 = 22 hex + 8 个非 `var()` rgba（共 30）；其余 127 处 rgba 已是 `rgba(var(--*-rgb), a)`（token 化，不算硬编码）。**2026-12-16 按 v0.3.9 重统已降到约 19（11 hex + 8 rgba），见「技术落点·漂移核对」，S0 以正式口径复核。**
- 新建 `js/ui/base-sheet.js` 必须**同批**加入 `sw.js` 的 `ASSETS_TO_CACHE`（check.mjs L75-76 遍历 `js/` 每个 .js，强制要求它出现在 SW 清单，否则 `npm run check` 红）。
- `adoptBase()` 必须做特性检测与运行时降级（老 WebView 退回 `<style>` 注入），不能直接赋值 `shadowRoot.adoptedStyleSheets`。
- S2 必须先验证 `adoptedStyleSheets` 与组件内 `<style>` 的层叠顺序，确保组件私有规则能覆盖基线；若不成立，组件 CSS 也构造为 `CSSStyleSheet`，统一按 `[baseSheet, componentSheet]` 顺序 adopt。
- 规则 2 配套 `/* base-override: 原因 */` 豁免注释机制，否则 S6 阈值 0 会误阻断合法的「有意覆盖」。
- 真机验收补 `share-preview` / `share-bg-crop` 两个导出画布场景。
- `docs/Standard/UI_DESIGN_SPEC.md` 被 `.gitignore` 的 `docs/*` 忽略、`git ls-files` 为空，**未入库**；S6 补节是本机文档改动，不进 git 提交、不随 dev 推送。
- CHANGELOG 按 TASK 规则 13 在**有用户可见变化的提交同批**写 `[Unreleased]`，不等 S6 补账。
- 阶段一 1c 去渐变已随 0.3.9 合入：check.mjs L117-144 已是 1c 后的 gp-lite 纯色守护（旧「强制保留 linear-gradient」段已不存在），S3 直接在最新 check.mjs 追加规则 1/2 即可，无需再先改 / 删该段；新增检查注意与既有 `solidPrimaryButtons`（L82-115）、`gpLiteSolidControls`（L119-144）两段守护风格一致，共用 `fail()` 收集与末尾统一退出码。

## 分层口径（本档确立，S6 写入 UI_DESIGN_SPEC）

| 层 | 载体 | 允许出现什么 |
| --- | --- | --- |
| ① token | `css/layout.css` 的 `:root` / `html[data-theme]` | 只放变量定义，不放选择器规则 |
| ② 基线层 | 新增 `js/ui/base-sheet.js` | `:host` 基础、表单控件、按钮三态、弹层壳、焦点环、滚动条、安全区 |
| ③ 组件层 | 各组件 `xxxCSS` 常量 | 只放本组件专有布局与视觉；禁止重声明 ② 已覆盖的基线，**允许保留「有意偏离基线」的覆盖（须带 `/* base-override: 原因 */`，见 S3）** |
| ④ 页面局部 | 元素内联 `style` | 只放运行时动态值（角度、进度、坐标），禁止静态配色 |

判定：一条声明在两个及以上组件出现且语义相同归 ②；只在本组件成立留 ③。

**两个例外**：① **导出画布例外**——share-preview / share-bg-crop 不跟随主题，规则 1 豁免，走专用固定 token 或在 S0 登记保留固定色；② **合法覆盖例外**——组件确需不同控件值时保留在 ③ 并加 `base-override` 注释，规则 2 统计排除，S6 阈值 0 不阻断白名单。

## 技术落点

### 漂移核对（2026-12-16 立项，HEAD `bb3fa1f` / v0.3.9；旧基线 `da62f98` / v0.3.8）

- `da62f98..HEAD` 之间阶段一 1a–1e、阶段二 2a/2b/2d 已全部落地并随 0.3.9 发布；`js/css/sw.js` 改动：`css/layout.css` +48、`metronome.js` ±54、`settings.js` +194、`sheet-reader.js` +186、`theme.js` +174、`version.js` / `sw.js` 版本 bump、`icons.js` +3。**settings / metronome / sheet-reader 三个文件的行号、色值、CSS 规模已漂移；tuner / practice-log / share-preview / share-bg-crop / app-dialog 未改。**
- 八组件 CSS 常量声明行（符号定位，行号仅起点，S0 以当前文件为准）：`app-dialog.js:9 dialogCSS`、`metronome.js:14 metronomeCSS`、`practice-log.js:11 logCSS`、`settings.js:51 settingsCSS`、`share-bg-crop.js:17 cropCSS`、`share-preview.js:34 previewCSS`、`sheet-reader.js:28 readerCSS`、`tuner.js:59 tunerCSS`。
- 色值快统（临时只读脚本 `%TEMP%\guitarshell\style-base-sheet\count-css.mjs`，只抽 `const xxxCSS = \`...\`` 模板文本、排除 `${}` 插值与 `url(#…)`）：**hex 11 + 非 var rgba 8 = 19**（旧快照 22+8=30）。分布：App 内 metronome 3 hex、settings 6 hex、sheet-reader 0 hex + 1 rgba（约 9 hex + 1 rgba = 10）；分享两组件 share-bg-crop 1 hex + 5 rgba、share-preview 1 hex + 2 rgba（约 2 hex + 7 rgba = 9）。下降主因是阶段二 2b/2d 把 metronome / sheet-reader 颜色 token 化；**settings 因 2a 外观下拉胶囊新增约 2 个 hex（4→6），S0 需确认是否为胶囊硬编码并决定是否 token 化**。精确归属、规则数、独立选择器数、重复基线数由 S0 正式重统（脚本口径仅近似，勿直接当裁决值）。
- 第 9 个组件 `js/components/cloud-sync.js` 在 SW 清单（L51）但当前未发现 `*CSS` 常量（样式载体待 S0 确认）；预制书八组件未含它，**默认不纳入本档**，S0 盘点若发现其有 Shadow DOM 重复基线再决定纳入或明确豁免。
- 版本现状：`package.json` / `version.js` / `sw.js` / `build.gradle` 四处均 `0.3.9` / code 160；`js/ui/` 目录尚不存在（S1 新建，`walkJs('js')` 会递归覆盖，故新文件必须进 SW 清单）。
- SW / dev 口径（已核 `scripts/build-apk.mjs` L104-108）：`apk:dev` 仅经 gradle 参数 `-PgsDevVersionName=<上一稳定版>-dev.<ts>`、`-PgsDevVersionCode=<baseVersionCode>` 覆盖 Android 标识，**不改 sw.js / version.js / package.json**。S1 加清单后 sw.js 字节变化即触发 SW 更新；若需强制清旧缓存可沿用 `CACHE_NAME` 的 `-rN` 手动后缀（`sw.js` L4，不动 `APP_VERSION` 稳定字段），是否升后缀在 S1 按 VERSIONING §2.1/§4 与避坑指南 1 定；正式 bump 留到发版。

### S0 冲突裁决表（立项第一步，先于一切代码）

新建临时表（放 `%TEMP%\guitarshell\style-base-sheet\`，不入库；结论回填本档与 UI_DESIGN_SPEC），列：**维度 / 八组件现状（文件:行）/ UI_DESIGN_SPEC 规范值 / 建议统一值 / 是否预期视觉变化 / 用户裁决**。至少覆盖 8 维度：

1. `:host`：字体栈（沿用 `PingFang SC, Microsoft YaHei, Segoe UI, system-ui`）、`box-sizing`、`line-height`、基础色 `var(--txt)`、`-webkit-tap-highlight-color`、安全区口径。
2. 表单控件 `input/select/textarea/[contenteditable]`：高度（44/42 并存）、圆角（10/9 并存）、内边距 `10px 12px`、字号 14、边框 `1px var(--line-strong)`、聚焦 `2px var(--accent)` 外圈；`contenteditable` 保留多行高度自适应。
3. 按钮三态：主 46 / 圆角 16 / 字号 15–16（文字 `var(--on-primary)`）、次 44 / 14 / 13–14、文字按钮 44 / 10、禁用整体 `opacity .45–.55` 且不改尺寸、焦点 2px accent + 2px offset。
4. 弹层壳 `.mask/.mask.show/.sheet`：顶圆角 16/18 并存、头部标题 18 粗体 + 关闭钮 44 热区、内容内边距 16、底部动作区 46、遮罩透明度。
5. 开关 `switch/toggle`：现状 42×24 与规范 44×26 差异，明确是否本档统一。
6. 焦点环：统一 `:focus-visible`，2px accent + 2px offset，不用 `outline:none` 裸删。
7. 滚动条：统一 `::-webkit-scrollbar` 宽高与滑块色，走 token。
8. 安全区：`padding-bottom: env(safe-area-inset-bottom)` 做成结构选择器基线（如 `.sheet-footer` / `.actions` 自动带）优先；若做工具类则允许仅给元素加 class、不改结构。

**取值硬性要求**：交集优先——从八组件 `:host` 与控件规则取现有值；冲突时**不得自行选一个**，一律以 `docs/Standard/UI_DESIGN_SPEC.md` 为准；规范未覆盖且组件间冲突的进 S0 表交用户拍板后再写。

### S1 `js/ui/base-sheet.js`（新建）

导出已构造好的 `CSSStyleSheet` 实例与挂载助手；**必须含特性检测与降级**（项目当前零使用 `adoptedStyleSheets`，无先例）：

```js
export const baseSheet = new CSSStyleSheet();
baseSheet.replaceSync(`/* 七类基线，全部 var() 引用 token，不写死颜色 */`);

export function adoptBase(shadowRoot) {
  if (shadowRoot && 'adoptedStyleSheets' in shadowRoot && typeof CSSStyleSheet !== 'undefined') {
    shadowRoot.adoptedStyleSheets = [baseSheet, ...shadowRoot.adoptedStyleSheets];
  } else {
    // 老 WebView 降级：把基线 CSS 文本以 <style> 注入到 shadow 最前
    const style = document.createElement('style');
    style.textContent = baseSheet.cssRules
      ? Array.from(baseSheet.cssRules).map((r) => r.cssText).join('\n')
      : BASE_CSS_TEXT;
    shadowRoot.prepend(style);
  }
}
```

> 基线 CSS 文本同时存为字符串常量 `BASE_CSS_TEXT`（供降级路径），`baseSheet` 由该文本 `replaceSync` 构造，避免两份内容漂移。七类内容与取值来源同 S0 裁决表；基线内**只允许 `var()` 颜色**。

**SW 缓存（硬约束，漏了 check 红）**：`sw.js` 的 `ASSETS_TO_CACHE`（L6 起手动清单，组件在 L45-53）加入 `'./js/ui/base-sheet.js'`；版本 / 缓存后缀按上文「SW / dev 口径」处理，发版时随四处同步。

### S2 `js/components/app-dialog.js`（常量 L9）

- 先确认 S0 已拍板；删 `dialogCSS` 中与 ② 重叠的 `:host`、`button`、`input`、`.mask`、`.btn` 段，保留对话框专有布局。
- 把 `this.shadowRoot.innerHTML` 里的 `<style>${dialogCSS}</style>` 改为：先 `adoptBase(this.shadowRoot)`，再只注入剩余 `dialogCSS`（在 `attachShadow` 后、首次 `innerHTML` 前 adopt，避免首帧无样式）。
- **层叠顺序验证（S2 头号断言）**：用最小用例确认同特异性下组件 `<style>` 私有规则能覆盖 `baseSheet`（基线在下、组件在上）；若 adopted 与 `<style>` 合并顺序导致基线反压组件，则组件 CSS 也构造为 `CSSStyleSheet`，统一 `shadowRoot.adoptedStyleSheets = [baseSheet, componentSheet]`（base 在前），不依赖隐式顺序。S2 不通过禁止进入 S5。

### S3 `scripts/check.mjs`（已有门禁，追加模块）

按现有「守护型」写法（`fail()` 收集、末尾统一 `process.exit(1)`，见 L12-13 / L145-149）新增两项，复用 `walkJs('js')` 遍历，与既有检查共用退出码：

- **规则 1（先告警，S4 清零后转硬失败）**：**先抽取各组件 `const xxxCSS = \`...\`` 模板文本**（勿整文件扫，避免误报 canvas 绘制里的颜色，如 metronome / sheet-reader 的 `drawKnob` / `drawMmKnob`），其内出现 `#[0-9a-fA-F]{3,8}` 或非白名单 `rgba?(数字…)` 字面量即报告；白名单仅允许 `rgba(var(--*-rgb), a)`；**豁免 `share-preview.js` / `share-bg-crop.js`**；排除 `url(#...)` SVG fragment 引用。
- **规则 2（先告警，S6 转阈值 0 硬失败）**：组件 CSS 常量内以 `input|select|textarea|button|[contenteditable` 起头的选择器 → 打印 `组件名: 剩余基线 N 条`；**识别 `/* base-override: 原因 */` 注释并排除对应规则**。S5 期间只告警，S6 收口改阈值 0 阻断。
- **原规则 3 不做**：不新增 `font-size` / `border-radius` / `padding` 数值体检；check.mjs L71-73 已有字号硬失败（禁 9/10.5/11.5px 与 `font-weight:800`），不重复造轮子。
- 与 1c 协调：1c 已合入（见「立项拍板」末条），直接在当前 check.mjs 追加，勿改动 L82-144 既有守护语义。

### S4 硬编码色值清零（数字以 S0 重统为准）

- **App 内（规则 1 硬失败范围，当前约 10 处）**：metronome 3 hex、settings 6 hex、sheet-reader 1 个非 var rgba（另 0 hex）；逐个替换为最贴近的语义 token，找不到对应角色时先在 `layout.css` 补 token 定义（允许新增、不改现有值），不得就近硬凑；替换后做颜色前后对比（见「验收口径 B」）。
- **分享两组件（豁免规则 1，当前约 9 处）**：share-preview 1 hex + 2 rgba、share-bg-crop 1 hex + 5 rgba；不强制主题化，在 S0 裁决表明确口径——优先改「分享卡专用固定 token」（如 `--share-*`，不随主题切换），或经用户确认保留固定色并在规则 1 白名单 / 豁免清单登记理由。
- 其余 `rgba(var(--*-rgb),a)` 已是 token 形式，不动。

### S5 迁移顺序（由小到大，逐个提交）

S2 已先迁 `app-dialog`（样板）；S5 迁其余七个，按当前 CSS 常量规模由小到大：

`share-bg-crop`（约 3.7k 字符）→ `share-preview`（约 5.8k）→ `practice-log`（约 14.5k）→ `settings`（约 15.3k）→ `metronome`（约 23.2k）→ `tuner`（约 23.3k）→ `sheet-reader`（约 38.4k）。

- 分享两组件按 S4 豁免口径迁移（只抽公共基线，保留导出画布专用色）。
- `metronome` / `sheet-reader` / `settings` 与阶段二同文件，**以 0.3.9 定稿后的 token 与组件结构为准重新核对行号、色值与渐变代码**（尤其 `metronome.drawKnob`、`sheet-reader.drawMmKnob` 的圆盘弧已在 2d 改为分段插值 + `--dial-grad-*` token；settings 外观下拉为 2a 新结构）。
- `sheet-reader` 体量最大（CSS 约 38.4k 字符），若单次改动超 200 行，允许拆独立下一档（`S5b`），不在本档硬塞。

### S6 规范与收口

- `docs/Standard/UI_DESIGN_SPEC.md` 新增「样式分层归属」一节，内容即本档「分层口径」四层表、两个例外与判定规则；**该文件本地不入库（`.gitignore` 的 `docs/*`），只改本机文件，不产生 git 提交。**
- 规则 2 改硬失败（阈值 0，`base-override` 豁免机制就位）；`npm run check` 全绿。
- CHANGELOG 按「新增 / 修复 / 变更」三段，在各有用户可见变化的提交同批写 `[Unreleased]`（规则 13），S6 做一次核对，不等发版前补账。
- 任务档按 TASK 规则 15 归档到 `docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-style-base-sheet.md`（本地、不入库），并重建空的根 `CURRENT_TASK.md`。

## 验收口径（可观察断言，S0 后细化）

**A. 结构断言**：`js/ui/base-sheet.js` 存在并导出 `baseSheet` / `adoptBase`；S1 阶段在**单个** shadow root 挂载无异常（「八组件全部引用」是 S5 后终态，不在 S1 验收）。S5 完成后 `grep -l adoptBase js/components/*.js` 返回 8 个文件（cloud-sync 若纳入则 9）。每个组件 `xxxCSS` 中不再出现 `:host`、`input`、`select`、`textarea`、`[contenteditable`、`.mask` 起头的规则（`base-override` 注释豁免的除外；`sheet-reader` 若拆档须在任务档写明剩余数）。

**B. 视觉零回归（CDP 前后对比）**：对每个迁移组件，迁移前后各抓一次 `getComputedStyle`（穿透 Shadow DOM：CDP `DOM.getDocument` 开 `pierce`，或页面内 `shadowRoot.querySelector`），断言容器宽高、`border-radius`、`padding`、`font-size/font-weight`、`background-color`、`border`、`box-shadow` 逐一相等；弹窗类另加遮罩透明度与关闭钮 44×44 热区。**层叠覆盖断言**：构造一个组件私有规则与基线同特异性的用例，确认组件规则生效（基线不反压）。S0 已裁决需修正的项（弹层圆角 16→18、开关 42×24→44×26 等）单列「预期变化」清单，不混进回归断言；清单外差异一律视为回归。分享卡 / 裁剪器不做「主题零回归」，改为验证**导出成品图与迁移前一致**（固定配色、遮罩、裁剪结果）。

**C. 门禁**：`npm run check` 全绿，新增规则 1/2 按 S3 口径输出；`sw.js` 清单含 `js/ui/base-sheet.js` 且版本一致（dev 阶段按 VERSIONING 口径）。`node --test gp-lite/engine/tests/*.test.mjs` 通过数与改动前一致（本档不碰 gp-lite，仅作防误伤兜底）。`npm run regress:ui` 跑 360×900 / deep 一组（四抽一），结果与改动前基线一致；触及主题 token、原生壳或单组失败时升级两组。

**D. 真机（用户本人执行，助手 ADB / 截图 / 自动化不算验收）**：深浅两主题各过一次——设置抽屉、确认弹窗、练习记录表单、调音器设置、节拍器面板、阅读器（覆盖 settings / app-dialog / practice-log / tuner / metronome / sheet-reader）；**补**练习记录分享卡预览、分享背景裁剪（share-preview / share-bg-crop）各一次，确认导出图配色与裁剪正常。输入框聚焦环、按钮按下反馈、弹层顶圆角、滚动条表现正常；控制台无 `CSSStyleSheet` / `adoptedStyleSheets` 相关报错；老 WebView 降级路径（如可模拟）不报错。

**E. 体量（估算，完成时以 `git diff --stat` 实测回填）**：新增约 220–280 行（`base-sheet.js` + check 两条规则）；净减约 300–500 行重复基线声明。

## 执行记录（紧凑）

> 每个任务完成后在任务表后追加一个小节；**只写关键断言 + 异常 + 提交 hash**，完整证据（CDP 原始输出、对比度、截图清单、排查过程、真机验收原话）随档归档 `docs/archive/`（本地不入库），不堆进任务书。无异常写「无」。S0–S5 已完成并真机通过（2026-12-16）；S5.5 两项均真机通过（用户「没有问题了」）；S6 收口完成（`6955e6f`/`d53a682`，SPEC §2.9 本地），本档归档并重建空根。

```markdown
### S<ID> <任务名>（`<提交 hash>`）
- 关键断言：<通过数 / 关键 computed 值 / 真机或自动化结论，一两句>
- 异常：<误报 / 踩坑 / 处理；无则写「无」>
```

### S0 冲突裁决表与取值冻结（`cf10882`）
- 关键断言：8 维度 19 项经用户「全部按建议」冻结；11 项预期视觉变化清单已列入「已定口径」；完整文件:行明细存 `%TEMP%\guitarshell\style-base-sheet\基线取值与冲突裁决表.md`（不入库），结论已回填本档。
- 异常：盘点新发现弹层壳类名分散（另有 `.settings-mask/.settings-sheet/.action-sheet/.modal-box/.bm-panel/.drawer`）、开关三种尺寸（44×26 / 42×24 / 38×22）、遮罩透明度 6 种（.56–.82）；cloud-sync 核实无独立样式、豁免；色值复核仍为 19（11 hex + 8 rgba）。

### S1 建 `js/ui/base-sheet.js` 并接入（`8c630da`）
- 关键断言：导出 `BASE_CSS_TEXT`/`baseSheet`/`adoptBase()`；七类基线（:host/表单/按钮/.mask/焦点环/滚动条/安全区）收进一份 CSSStyleSheet，颜色全 var()；特性检测 + 老 WebView `<style>` 降级 + WeakSet 幂等；`sw.js` 清单加 `./js/ui/base-sheet.js`，`npm run check` 绿（47 JS、SW/版本一致）；TEMP Node mock 验证 adopted/降级两路径与幂等通过。
- 异常：dev 不 bump APP_VERSION，按 TASK.md §8 避坑指南 1 + 任务书 L70 将 CACHE_NAME 后缀 r3→r4 强制清旧缓存（发版随 0.3.10 自然重建）；开关/checkbox/弹层私有壳类名不统一，不进基线选择器，留 S5 逐组件改值；真实浏览器挂载与层叠顺序留 S2 接 app-dialog 时 CDP 验证。

### S2 `app-dialog` 迁样板（`bc8180b`，CDP 已过·待真机）
- 关键断言：`adoptBase(sr, dialogCSS)` 双路径落地；Edge 158 CDP 360×900 深浅共 46 项断言全过（双 adopted 数组 `[base,comp]` 层叠、基线 r14/min-h44/padding10-16/14/700/border-box/焦点环/`.mask` 用 `var(--mask)`+blur2/`:host` 字体；组件私有 `.box` r18、h3 16、`.extra` r9 与颜色变体保留；360 无溢出、`@media` 360 适配正常）；`npm run check` 绿；Node mock 验证降级双 `<style>` DOM 顺序、现代双 adopted 数组顺序与幂等；`npm run regress:ui` 深浅两组 + 320 边界 0 失败 0 异常。
- 异常（关键架构发现，影响 S5 模式）：实测 **adoptedStyleSheets 同特异性会反压 shadow 内 `<style>`**——`.btn:disabled` 组件 `.55` 被基线 `.5` 压过（即任务书 L117 预警情形）。按 fallback 改为：组件 CSS 也构造为 CSSStyleSheet，统一 `adoptedStyleSheets=[baseSheet, componentSheet]`，数组顺序保证组件在后胜出；降级路径改为基线/组件双 `<style>`（基线 prepend 最前、组件次之）。另修正时序：`adoptBase` 必须在 `innerHTML` 之后调用，否则降级 prepend 的基线会被 innerHTML 覆盖。**S5 起其余七组件统一沿用此模式：innerHTML 只放纯 HTML（删掉 `<style>${css}</style>`），CSS 文本传 `adoptBase(sr, css)`。** 缓存：S2 改了清单内 base-sheet.js/app-dialog.js，按 TASK.md §8 避坑指南 1 将 CACHE_NAME 后缀 r4→r5 强制刷新（dev 不 bump APP_VERSION，发版随版本自然重建）。
- 待真机确认：① `.extra` 全宽次级钮 S0 未裁决，S2 保留 r9/13px/600 私有外观并加 `base-override` 注释（不套 `.btn` 基类），真机复核是否也统一 r14；② 已批准的预期变化在真机观感：遮罩 deep `.68→var(--mask)=.6`、light 转中性 `.38`，主按钮 r9→14 且高约 44，h3 18→16，键盘焦点环 accent-text→accent 实色；③ 真机视觉验收须用户本人（headless CDP 不算真机），验收前 dev 保持 0.3.9 不 bump。CDP 脚本与原始输出留 `%TEMP%\guitarshell\style-base-sheet\s2-app-dialog-cdp-v2.mjs`（S6 归档前保留）。

### S3 `check` 样式两规则（`d0e7dbc`）
- 关键断言：`npm run check` exit 0 且打印规则 1/2 报告；规则 1 只抽 `xxxCSS` 模板（canvas 绘制色天然排除），App 内非豁免文件命中 8 处（metronome L211 `var(--danger,#e5484d)` 回退 1、settings L256–258 外观胶囊渐变 6、sheet-reader L88 `rgba(0,0,0,.18)` 1）；规则 2 命中 13 条裸元素规则（metronome 3 / practice-log 2 / settings 2 / share-bg-crop 1 / share-preview 1 / sheet-reader 2 / tuner 2，app-dialog 已归零），行号与选择器同 TEMP 原型一致；分享两文件规则 1 豁免、规则 2 仍查（D9 公共基线仍迁移）；`base-override` 前导注释豁免经临时注释端到端验证（13→12、豁免 0→1）后已还原；既有 47 JS / SW / 12+4 主 CTA 守护全绿。
- 口径决策：① 规则 1 不扫 CSS 注释（注释不渲染，避免 metronome L23–25 历史说明里的 `#1E1B18/#FCF8F1` 制造噪音），故 App 内真实 8 处 vs S0 近似「约 10」差 2 个注释 hex；② `var(--token, fallback)` 内 fallback hex 如实报告，S4 裁决去留；③ 白名单 `rgba(var(--*-rgb),a)` 用括号配对解析（嵌套 `var()` 不能用 `[^)]*`，原型首版误报已修）；④ 文件内 `STYLE_COLORS_STRICT` / `STYLE_BASE_DUP_STRICT` 双开关默认 false（告警不阻断），S4 / S6 各置 true 即转硬失败，命中走既有 `fail()` 统一退出码。
- 异常：无；临时验证注释已还原，提交前 `git status` 仅剩 check.mjs。

### S4 清零 App 内硬编码色值（`3b7fe7e`，sw `e1c4003`）
- 关键断言：规则 1 置硬失败（`STYLE_COLORS_STRICT=true`）后 `npm run check` exit 0，App 内非豁免文件命中 0 处；规则 2 仍 13 条告警（S6 才转硬失败），分布 metronome 3 / practice-log 2 / settings 2 / share-bg-crop 1 / share-preview 1 / sheet-reader 2 / tuner 2、app-dialog 0。8 处 App 内裸色等价替换、computed 零变化：metronome L211 删 `var(--danger,#e5484d)` 冗余 fallback（`--danger` 两主题均定义）；settings L256–258 外观胶囊 6 个 hex 属跨主题预览色板，抽成 4 个不随 `data-theme` 切换的固定 token（`--preview-deep-bg/light-bg/deep-primary/light-primary`，layout.css 顶部独立 `:root` 块）；sheet-reader L88 菜单阴影 `rgba(0,0,0,.18)` 改固定 `--shadow-popover`（浅主题 `--shadow-color` 是暖棕、不能直接替换，故新增固定阴影 token 保两主题 computed 不变）。CDP 探针法（shadowRoot 内临时挂探针读 computed 后删除）深浅两主题各 9 项共 18 断言全 PASS（胶囊 6 色两主题均解析为固定 token 的 rgb、菜单阴影两主题均 `rgba(0,0,0,.18)`、`--danger` 深 `#b54a42`/浅 `#a63e36` 且 shadow 内可解析）；临时注入 `#ff00ff` 反向验证 check exit 1 并报 `metronome.js:16 #ff00ff`，还原后 exit 0。
- 异常：① 修复规则 2 一个真实行号 bug——`firstNonSpace` 先把 head 区域注释压缩成单空格再取 index、却把该索引当原始 `headRaw` 偏移算 `selRel`，头部区域含注释时行号偏上（注入 probe 时 input 实际 L17 误报 L16）；改为注释等长替换（`' '.repeat(m.length)`）后再匹配，修复后注入场景正确报 L17、干净基线行号不变。② 提交前 `git diff --check` 报 metronome.js:211 / sheet-reader.js:88 两个 trailing whitespace，字节级核实行尾无空格（HEAD 同），根因是这两个文件在 git 索引中历史即为 CRLF（`git ls-files --eol`：`i/crlf w/crlf`，其余 4 个改动文件 `i/lf`），`core.autocrlf=true` 不规范化 CRLF blob、`core.whitespace` 未含 `cr-at-eol`，git 把新增行尾 `\r` 提示为尾随空白；pre-commit 仅跑 `node scripts/check-workspace.mjs`（不跑 `git diff --check`），不阻断提交。未整文件转 LF（会产生数千行行尾 diff、混入格式噪音），保持原 CRLF；日后若统一行尾应另开 `.gitattributes` + renormalize 独立提交，不混进功能提交。
- 豁免与缓存：分享两文件按 D9-1 整体豁免规则 1、保留固定值，S4 无代码改动（规则 2 仍扫，公共基线留 S5 迁）；S4 改了被 SW 缓存的 layout.css + 3 个组件 js，按 TASK.md §8 避坑指南 1 将 `CACHE_NAME` 后缀 r5→r6（check.mjs 为 Node 脚本，不进 SW 缓存）。

### S5 逐组件迁移七组件（代码 `ad71784`→`9f88c70`，sw `9582204`；CDP 已过·待真机）
- **提交链（按迁移顺序，均已推 dev）**：share-bg-crop `ad71784` → share-preview `15830ba` → practice-log `b8cf7db` → settings `01b02e3` → metronome `8523b0a` → tuner `2342f75` → sheet-reader `9f88c70`；缓存后缀 r6→r7 `9582204`（APP_VERSION 维持 0.3.9，dev 不 bump）。S2 app-dialog `bc8180b` 已先行、不计入 S5。
- **关键断言**：`npm run check` 规则 1 硬失败 0 处；规则 2 全仓剩余 0 条、`base-override` 豁免 4 条（metronome `input.knob-num`/`input.pattern-name`、tuner `input.custom-name`、sheet-reader `input.modal-inp`），S6 可安全置阈值 0。七组件各自 CDP 360×900 深浅两主题全 PASS（每主题断言数 crop 43 / preview 52 / practice-log 27 / settings 34 / metronome 54 / tuner 51 / sheet-reader 约 70），覆盖 computed 零回归、组件私有层叠胜出、弹层显隐、关闭钮热区、焦点环 CSSOM、无横向溢出；`npm run regress:ui` 深浅 ×360/320 四 Tab + 排序/设置抽屉/调音器设置三弹层 0 failure、0 runtime-error。统一落地 D1（删散落 host/表单恢复/tap-highlight/全局 outline 重复，主 Tab 四组件保留 `--bg0`、浮层 host 透明）、D4（弹层圆角 18、对话框标题 16、遮罩 `var(--mask)`+blur2、关闭钮热区 44）、D6（焦点环 accent 2px/offset2、删五处全局 `outline:none!important`）、D7（基线细滚动条，preview `.swatches`/sheet-reader `.tag-bar` 有意隐藏特异性胜出保留）、D8（safe-area 保留）。
- **各组件要点**：① share-bg-crop/preview 按 D9 保留导出画布固定色（crop `#000` 底+九宫格参考线、preview 色板白/深边），只迁公共基线；D3-2 按钮 r11→14/min-h44，D4-3 关闭钮 `::after` 热区（crop inset-7、preview inset-6），preview `.sheet` r20→18、D5-1 `.slider` 38×22 保留加豁免。② practice-log 字体栈补全（清单⑩，Android 无可见变化）；旧 `!important` 全局压制解除后 `.heat-cell.selected/.today` 状态轮廓恢复（设计本有、非新增样式）；`.inp` 已合规交基线、`.btn-submit` 46/r16 不动；D8-2 是否补 safe-area 留真机。③ settings 浮层 host 透明、`.mask` 删私有背景交基线、`.cloud-field input` 紧凑 12px/pad0 10 加豁免（D2-2）、`.cloud-remember` 15px 勾选不在 D2-4 统一范围、`.close::after` 已合规不动。④ metronome `.settings-mask` 就地改 `var(--mask)`+blur2；补审 S0 漏审的单类 input 特异性陷阱（`.knob-num` 34px 旋钮大数字、`.pattern-name` 节奏名提权 `input.xxx` 保私有外观，各加豁免）；`.switch` 44×26 已合规不动。⑤ tuner D5 开关 42×24→44×26、thumb16→20、`.switch-row` 补 min-h44；双遮罩 `.settings-mask`/`.note-picker-mask` 就地改值；`.editor-actions button` r9/13（D3-3）与 `.custom-name`（自然高约 39px）提权加豁免；`#settingsTitle`（tabindex=-1）刻意无环。⑥ sheet-reader 体量最大：`.modal-inp` 提权 `input.modal-inp` 保 `--surface-deep` 内嵌底并显式 `min-height:auto/line-height:normal` 抵消基线 44/1.4（CDP 外框 rectHeight 零回归、差≤3px），checkbox 16→20；三弹层 `.action-sheet/.modal-box/.bm-panel` r16→18、`.modal-box h3` 18→16、`.bm-close::after` inset-12 补热区；补审第三个遮罩 `#bookmarkMask`（原 `.55` 无 blur，S0 audit 漏列）；`.nav-zone` 为无 tabindex 的 div、刻意无环。
- **异常 / 踩坑**：① headless `document.hasFocus()=false` 致真实 `:focus`/`:focus-visible` 伪类不匹配（activeElement 正确但 matches=false），焦点断言改 CSSOM 规则存在性，真实键盘环与聚焦边框留真机；② `getComputedStyle().height` 受 box-sizing 语义影响（border-box 报外高、content-box 报内容高，modal-inp 有基线 45px vs 移除基线 16px 是语义差、非回归），零回归高度改用 `getBoundingClientRect().height`；`display:none` 祖先内元素无布局，测量前须先打开弹层；CSSOM `cssText` 冒号后带空格，字符串匹配须先去空格（D7 一次误报即此）；③ 跨 shadowRoot 同名 id（metronome/tuner 均有 `settingsMask`），组件内查询限定 `host.shadowRoot`；④ metronome/sheet-reader/tuner 为 `i/crlf w/crlf`，`git diff --check` 对新增行 `\r` 提示属已知、pre-commit 仅跑 check-workspace 不阻断，不整文件转 LF（避免数千行行尾噪音），统一行尾另开 `.gitattributes`+renormalize 独立提交；⑤ sheet-reader `.loading` 的 `.7` 是功能状态遮罩（非弹层 backdrop，不在 D4-2 枚举的 .56–.82），保留待 S6/真机定夺。
- **真机验收（待用户本人，助手 CDP/截图/ADB 不算）**：dev 包 `dist/dev/GuitarShell-dev-20261216-1555-9582204.apk`（versionName `0.3.9-dev.20261216-1555` / code 160，HEAD `9582204` 无 dirty）。深浅两主题重点：四主 Tab + 全局设置抽屉、app-dialog 确认弹窗、练习记录表单/热力图/底部提交钮、节拍器底弹设置（旋钮大数字/节奏名输入/开关）、调音器双弹层（开关尺寸/自定义名称紧凑输入/A4 校准卡）、阅读器三弹层（动作表/模态/书签遮罩、modal-inp 圆角与勾选框、书签 × 热区）、分享卡预览与背景裁剪导出图；另看键盘焦点环、按钮按压、弹层顶圆角、遮罩深浅主题观感、shadow 滚动条、安全区；控制台无 `CSSStyleSheet`/`adoptedStyleSheets` 报错。验收通过前 dev 保持 0.3.9 不 bump、不推 main、不发版。
- **真机反馈（2026-12-16，用户本人）**：③ 浅色主题遮罩变淡转中性观感「无感，可以」（D4-2 预期变化真机通过）；① D8-2 practice-log 底部提交钮安全区、② sheet-reader `.loading` 遮罩两项用户未定位到具体位置，授权按助手建议——经 CDP 布局分析 `.btn-submit` 位于可折叠表单卡片内、非贴底固定栏（不贴屏幕底，全局底栏已占位），**决定不补 safe-area、维持现状**；`.loading`（.7）为加载功能状态遮罩、非弹层 backdrop（不在 D4-2 枚举的 .56–.82），**决定保留 .7、不并入 `var(--mask)`**。两项均无代码改动。**2026-12-16 用户确认「这次改动的都可以通过了，S5 转已完成」**（S2 app-dialog 同包一并通过）；同时真机新发现 3 个问题：① 节拍器设置内几乎所有输入框聚焦时，边框 primary 高亮外另套一圈更大的 accent 高亮——根因 metronome.js L139-140 私有 `.settings-panel input/select:focus-visible{outline:2px accent!important;offset:2}` 违反 D2-1（文本输入应只留边框），`!important` 还压过各输入框私有 `outline:none`，属 S5 漏删残留（headless 无真实焦点、`:focus-visible` 不匹配，CDP 未抓到）；② 节拍器设置-音频跟练与测速的「预节拍（小节）」「预节拍模式」仍是原生 `<select>` 系统弹窗（全 App 仅这 2 个，属交互改造、非样式回归）；③ 滚动条偏粗（阅读器/乐谱/节拍器设置/节奏型/记录等；base-sheet 与 layout.css 两处母本均 8px，真机观感粗且滑块用实色棕/橙偏重）。处置（用户已拍板）：①③ 纳入 **S5.5 基线补丁**——删 metronome 输入框/下拉外环（保留 button/.switch 环）、base-sheet 表单基线补 `outline:none` 兜底、layout.css L401-404 按 D2-1 对齐（该全局规则当前无 light DOM 表单命中，属口径对齐）；滚动条两处母本 8→6px、thumb 改 `rgba(var(--scroll-rgb),.55)` 并在两主题新增 `--scroll-rgb`（不改现有 `--scroll` 值）。② 排 **S6 收口后单独立项**：在 metronome 内做轻量应用内选项 sheet（复用 tuner `note-picker` 的 mask+底部 sheet 模式，不抽通用组件），单独打包真机验。

### S5.5 真机反馈基线补丁（代码 `905d511`→`ba537ac`，sw r8→r9，gp-lite 产物 `4613108`；已全部真机通过）
- 关键断言：① 删 metronome `.settings-panel input/select:focus-visible` 外环（保留 button/.switch 环），base-sheet 表单基线补 `outline:none`、`:focus` 边框 primary 在位；③ base-sheet 与 layout.css 双母本滚动条最终 **4px**（8→6→4，真机二次反馈 6px 仍偏粗；用户说明滚动条当前仅位置指示、不支持拖动，可做细），thumb/scrollbar-color 为 `rgba(var(--scroll-rgb),.55)`，两主题 `--scroll-rgb`（深 140,107,61 / 浅 192,106,46，不动原 `--scroll`）。首轮专项 CDP 深浅各 20 项 + 4px 复核 deep 20 项全 PASS；`npm run check` 绿（规则1 0、规则2 剩余 0/豁免 4、SW 一致），首轮 `regress:ui` 深浅×360/320 四 Tab+三弹层 0 failure/0 异常，gp-lite 253/253。
- 真机反馈（2026-12-16，用户本人）：① 聚焦外环「没问题了」，通过；② 滚动条 6px 仍偏粗，「反正目前还没有拖动功能，只是指示位置的功能」，遂再收细至 4px（`ba537ac`，sw r9）；`build:gp-lite` 重新生成 player.html 同步 `--scroll-rgb` token（`4613108`，该页滚动条仅 `.meta` 横向隐藏、不消费此变量，无视觉变化）。
- 异常：headless `hasFocus=false` 致真实 `:focus` 不匹配，脚本开 `Emulation.setFocusEmulationEnabled` 后部分控件可实测聚焦边框，其余以 CSSOM + 非伪类 computed 兜底；首版脚本正则在注入模板字符串被吞反斜杠误报，改 split 解析后通过（TEMP 脚本不入库）。
- 真机结论（2026-12-16，用户本人）：4px dev 包 `0.3.9-dev.20261216-1724`（`4d4d854`）装机后用户回复「没有问题了」，滚动条 4px 与焦点外环均通过，S5.5 收口。②预节拍原生 select 系统弹窗不属本补丁，排 S6 后单独立项（metronome 内轻量底部 option sheet，复用 tuner `note-picker` 模式，不抽通用组件，单独 CDP + 真机）。

### S6 规范补节 + 收口（`6955e6f`/`d53a682`；SPEC 本地不入库）
- 关键断言：`scripts/check.mjs` 规则 2 `STYLE_BASE_DUP_STRICT` 置 true（阈值 0），`npm run check` exit 0——规则 1/2 均硬失败、规则 2 剩余 0 条、`base-override` 豁免 4 条（metronome `input.knob-num`/`input.pattern-name`、tuner `input.custom-name`、sheet-reader `input.modal-inp`）不阻断，47 JS / SW 一致；`docs/Standard/UI_DESIGN_SPEC.md` 新增 `### 2.9 样式分层归属（base-sheet）`（四层表 + 两例外 + 判定 + 4 条豁免；该文件 gitignore 不提交）；CHANGELOG `[Unreleased]` 核对补登 S2/S5 视觉统一一条「变更」（S2/S5 提交时漏写，按本档 S6 预定补账；S5.5 focus 修复与滚动条 4px 已在）。
- 异常：无。任务档归档 `docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-style-base-sheet.md`（本地不入库）并重建空根；TASK.md §2/§4 同步移出阶段三。

## 已定口径

（S0 裁决后按条目编号追加，写明日期；与旧口径冲突时以新条目为准，旧条目保留但不删。立项时已冻结的 4 项拍板与分层口径见上「立项拍板与口径」「分层口径」。）

### 2026-12-16 S0 裁决冻结（用户「全部按建议」，19 项）

> 基线 HEAD `5f025aa` / v0.3.9（code 160）。完整「文件:行 + 现状声明」明细在临时裁决表 `%TEMP%\guitarshell\style-base-sheet\基线取值与冲突裁决表.md`（不入库）；下列为 S1–S5 唯一取值依据，行号仅 S0 定位，动手时以符号名 / 选择器重新定位。

**D1 `:host` 基线（S1 进 base-sheet）**

- `:host{ font-family:"PingFang SC","Microsoft YaHei","Segoe UI",-apple-system,sans-serif; color:var(--txt); -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent; }`；另 `:host,:host *,:host *::before,:host *::after{ box-sizing:border-box; }`。
- 表单元素恢复选择：`input,textarea,select,[contenteditable="true"]{ -webkit-user-select:text; user-select:text; -webkit-touch-callout:default; }`。
- **不**在 `:host` 设全局 `line-height`（保持继承）、**不**设 `background`（主 Tab 四组件 metronome/practice-log/sheet-reader/tuner 保留 `var(--bg0)`，浮层四组件 host 透明）。
- 迁移时删除组件内散落的 tap-highlight / user-select / box-sizing 重复声明。

**D2 表单控件**

- 文本类输入基线（`input[type=text/search/number/password/email/url]`、无 type 的 input、`textarea`、`select`、`[contenteditable]`）：高 44、`padding:10px 12px`、圆角 10、字号 14、`border:1px solid var(--line-strong)`、`background:var(--surface-raised)`、`color:var(--txt)`、`box-sizing:border-box`；背景允许组件私有覆盖（如 sheet-reader `.modal-inp` 用 `--surface-deep`）。
- 聚焦口径（D2-1 选 A）：`:focus` 边框保持 `var(--primary)`（0.3.6 描边口径）；键盘 `:focus-visible` 由基线补 `outline:2px solid var(--accent); outline-offset:2px`，**通用焦点环排除文本输入类**，避免 primary 边 + accent 环双重。
- D2-2：settings `.cloud-field input` 保留紧凑（12px 字号、`padding:0 10px`），加 `/* base-override: 云同步紧凑表单 */`，不统一到 14 / `10px 12px`。
- D2-3：sheet-reader `.modal-inp` 圆角 8→10、删除其 `outline:none` 并补 `:focus-visible` 环。
- D2-4：checkbox 统一 20×20（sheet-reader `.modal-check-row input` 16→20；metronome 已 20）。

**D3 按钮**

- 基线只放通用 reset（`button{ font-family:inherit; cursor:pointer; -webkit-tap-highlight-color:transparent; }`）、禁用默认 `opacity:.5`（组件已设 .45–.55 保留）、统一焦点环；可选 `.btn` 基础类：inline-flex 居中、gap 6、min-height 44、`padding:10px 16px`、圆角 14、字号 14 / 700、`border:1px solid transparent`；颜色变体（primary/secondary/cancel/confirm/danger）与 flex 布局留组件层。
- D3-1：app-dialog `.btn` 圆角 9→14（高约 44 不变）。
- D3-2：share-bg-crop / share-preview `.btn` 圆角 11→14（颜色仍按 D9 豁免）。
- D3-3：tuner `.editor-actions button`（r9 / 13px）保留，加 `/* base-override: 二级调弦编辑紧凑双钮 */`。
- 已合规主 CTA 与底部完成钮不动：practice-log `.btn-submit`、tuner `.btn-toggle`、metronome `.play-in-knob`、sheet-reader `.empty-action.primary`、metronome/tuner `.settings-done`（46 / r14）。

**D4 弹层壳**

- 圆角统一 18：sheet-reader `.action-sheet`（L401）、`.modal-box`（L407）、`.bm-panel`（L536）由 16→18；share-preview `.sheet`（L51）由 20→18（规范禁 20）。类名各异，base-sheet 不用统一选择器强覆盖，S5 逐组件改值。
- 标题：app-dialog `h3`（L30）、sheet-reader `.modal-box h3`（L408）由 18→16（对话框标题 16，18 只给品牌名）。
- D4-1：share 两组件 `.title` 15px 保留（导出工具面板，历史字号触达即改、非本档重点）。
- D4-2 遮罩选 A：全部遮罩背景统一 `var(--mask)`（layout.css 深 `rgba(8,6,4,.6)` / 浅 `rgba(42,37,32,.38)`，分主题），blur 统一 2px；替换 `rgba(var(--shadow-rgb),.56/.6/.66/.68/.72/.82)` 魔法数与 0/3/4 不一 blur。**预期浅色主题遮罩变淡、转中性灰、blur 减小（已告知并批准）**。
- D4-3：关闭钮热区补到 44（视觉不变）——share-bg-crop `.close`（视觉 30）加 `::after{inset:-7px}`；share-preview `.close`（32）加 `::after{inset:-6px}`；sheet-reader `.bm-close` 加 padding / `::after` 扩热区；settings `.close` 已有 `::after{inset:-6px}` 不动。
- 内容 / 底部 padding 不强行统一：metronome/tuner 已合样板（content 16、footer `12 16 calc(12+safe)`、done 46）；app-dialog / `.modal-box` pad20 合对话框规范；share 面板与 `.action-sheet` 的形态差异保留。

**D5 开关**

- tuner `.switch-track` 42×24→44×26、`.switch-thumb` 16→20（top 2 / left 3，on 位移 left 21 不变）；颜色走 token 不动；`.switch-row` 热区 S5 用 CDP 核 ≥44，不足补 min-height。
- D5-1：share-preview `.slider` 38×22 保留，加 `/* base-override: 导出画布紧凑开关 */`。
- metronome `.switch` 44×26 已合规，不动。

**D6 焦点环**

- 统一 `:focus-visible{ outline:2px solid var(--accent); outline-offset:2px; }`，作用于 `button,a,[role="button"],[tabindex]:not([tabindex="-1"])`；**排除文本输入类**（按 D2-1）。
- 删除 metronome / practice-log / tuner / settings / sheet-reader 五处全局 `outline:none!important` 裸删（含 `button:focus` 双删）；刻意无环元素保留私有 `outline:none` 并加 `/* base-override: 原因 */`：tuner `#settingsTitle`（tabindex=-1 标题）、sheet-reader `.nav-zone`（透明翻页热区）。
- 环色统一 `var(--accent)` 实色（不用 accent-text / primary / 半透明 accent-rgb）；offset 统一 2（消除现存 1/2/3 并存）。

**D7 滚动条**

- 纳入基线，复制主文档 layout.css L378-382 母本：`*{ scrollbar-width:thin; scrollbar-color:var(--scroll) transparent; }`、`*::-webkit-scrollbar{ width:8px; height:8px; }`、thumb `var(--scroll)` radius 999、track transparent。
- share-preview `.swatches`、sheet-reader `.tag-bar` 的 `::-webkit-scrollbar{display:none}` 为有意横向隐藏，特异性更高自动胜出，不豁免、不改动。

**D8 安全区**

- D8-1 选 A：base-sheet 仅提供工具类 `.safe-bottom{ padding-bottom:env(safe-area-inset-bottom,0px); }`、`.safe-top{ padding-top:env(safe-area-inset-top,0px); }` 与写法约定；**不用**结构选择器强制统一各组件基础 padding（现状 10/12/14/16/18/20 不一，避免布局变化与双份 env 叠加）。S5 逐组件把散落 `calc(X + env(...))` 收敛或保留。
- D8-2：practice-log `.btn-submit` 无 safe-area，S5 迁移时 CDP / 真机实测是否贴底（Tab 页底栏可能已让位）再定补不补，S0 登记「待确认」。

**D9 分享颜色豁免 + cloud-sync**

- D9-1：share-preview / share-bg-crop 硬编码色（画布黑底 `#000`、裁剪参考线 / 色板白边与深色边等固定色）**整体豁免规则 1、保留固定值**，不抽 `--share-*` token（导出成品像素一致优先）；S3 规则 1 对两文件豁免并在白名单登记理由。两组件公共基线（`:host` / `.mask` / `.btn` / 焦点 / 滚动条）仍迁移，仅颜色与 D3-2 / D4-1 / D5-1 裁决保留的紧凑尺寸留组件层。
- cloud-sync.js 经核实为 settings shadowRoot 内控制器（`CloudSyncController`，无 `*CSS`、不建 shadow、不注入样式），**不纳入**八组件基线。

### 2026-12-16 S5.5 真机反馈修订（D2-1 补漏 / D7 数值回调；与旧条目冲突以本条为准）

- **D2-1 补漏（焦点外环）**：S5 迁移时 metronome 私有 `.settings-panel button/.switch/input/select:focus-visible{outline:2px accent!important;offset:2}` 中 input/select 两个选择器漏删，真机触摸文本框时 `:focus-visible` 匹配、`!important` 压过各输入框私有 `outline:none`，表现为边框外另套一圈 accent 外环（headless 无真实焦点未抓到）。S5.5 删 input/select 选择器（button/.switch 环保留），base-sheet 表单基线补 `outline:none` 兜底；`css/layout.css` 原全局 `input/select:focus-visible{outline:2px rgba(var(--accent-rgb),.55);offset:2}` 同步按 D2-1 改为 `input/select/textarea:focus{outline:none;border-color:var(--primary)}`（该全局规则当前无 light DOM 表单命中，属口径对齐）。
- **D7 数值回调（滚动条 8→6→4px、滑块半透明）**：真机反馈 8px 偏粗、实色滑块偏重，首轮收至 6px；用户真机再反馈 6px 仍偏粗，并说明滚动条当前仅作位置指示、不支持拖动，遂二次收细至 **4px**（`ba537ac`，sw r9）。base-sheet 与 layout.css 两处母本统一为 `width/height:4px`、`scrollbar-color` 与 thumb 背景 `rgba(var(--scroll-rgb),.55)`（track transparent、radius 999）；两主题新增 `--scroll-rgb`（深 `140,107,61`、浅 `192,106,46`），不改原 `--scroll` 色值（守「新增 token 可以、改值不行」）。本条覆盖 D7 原文与「预期视觉变化清单」第 7 条的 8px 口径（终态 4px 半透明）；share-preview `.swatches`、sheet-reader `.tag-bar` 有意隐藏横向滚动条的豁免不变。**若未来滚动条支持拖动，需重新评估加宽热区。**

**预期视觉变化清单（冻结；S2/S5 CDP 单列，不混入回归断言，清单外 computed 差异一律视为回归）**

1. 弹层圆角 4 容器→18（sheet-reader `.action-sheet` / `.modal-box` / `.bm-panel`、share-preview `.sheet`）。
2. 对话框 / 模态标题 2 处 18→16（app-dialog `h3`、sheet-reader `.modal-box h3`）。
3. 遮罩统一 `var(--mask)` + blur2（浅色主题变淡 / 转中性，已批准）。
4. app-dialog / share 两组件按钮圆角 9 / 11→14。
5. tuner 开关 42×24→44×26、滑块 16→20。
6. 键盘 Tab 焦点环统一 accent 2px / offset2（鼠标 / 触摸不触发 `:focus-visible`，日常视觉基本不变）。
7. shadow 内滚动条变 8px 细暖条（与主文档一致）。
8. 三处关闭钮热区扩到 44（视觉不变）。
9. sheet-reader `.modal-inp` 圆角 8→10 + 键盘环、checkbox 16→20。
10. practice-log 字体栈补全（Android 无可见变化，桌面端对齐）。
11. practice-log 底部安全区待 S5 实测后定。

## 边界与禁止事项

**禁止**：

1. 不得发版：不推 `main`、不打 tag、不建 Release、不改正式版本号；`apk:dev` 出包交用户即止。
2. 不得自行真机验收，也不得以 ADB 安装 / 截图 / 自动化测试冒充用户验收。
3. 不得改动 `css/layout.css` 的现有 token 值（新增 token 可以，改值不行）。
4. 不得批量替换、不得「顺手」重构组件 JS 逻辑或 DOM 结构（仅允许为复用基线加 class）。
5. 不得在 `base-sheet` 里塞任何只有单个组件用得到的规则。
6. 不得为通过 check 而放宽规则或加白名单；白名单只能加「确认不属于基线 / 确属导出画布例外」的选择器或文件，且需在任务档写明理由。
7. 不得遗漏 `sw.js` 缓存清单与版本同步（否则 check 红 / 离线缓存旧文件）。
8. 不得对 share-preview / share-bg-crop 强推主题 token 化（导出画布例外，按 S0 口径处理）。
9. 不得把已移出的规则 3（全仓数值体检）重新加回门禁。
10. 不得在 `docs/Standard/UI_DESIGN_SPEC.md` 改动后声称其已入库（该文件本地不跟踪）。

**发布硬门槛（最高优先级）**：

1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
2. 出包后必须由用户本人把该包装到真机上实测；助手 adb 安装、截图、日志、自动化测试都不算验收（除非用户当轮明确说「不用再实测」）。
3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权。
4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。

**协作与工作区**：

- 每完成一段立即推 `dev`，不攒批量；提交走既有前缀（`feat(style)` / `chore(check)` / `docs(spec)`）。
- 动真机前先告知「开始」并获同意，结束明确交还设备；需要接管时单独请求。
- 临时脚本 / 截图 / 探针放 `%TEMP%\guitarshell\style-base-sheet\`，任务结束删除（当前立项统计脚本随 S0 结束一并清理）。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，均不手改；`lab/` 为本地试验目录（gitignore、不入库），其 `lab/audio-lab.html` 由本机直接 `node lab/build-audio-lab.mjs` 构建（无入库 npm script）。

## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；本档触主题 token、Shadow DOM 样式基线、弹层 / 控件，按偏好升级深 / 浅两组 360×900，并跑 `npm run regress:ui`（`scripts/regress-ui-cdp.mjs`，需自备 8123 静态服务与 9422 Edge CDP，见脚本头注释）与 `npm run check`。
- 谱面相关改动按真机宽度 `393dp` 出样张，不用窄画布判断观感（见 TAB_RENDER_SPEC.md §7）。
- 音频 / 音色 / 包络类改动先在本地 `lab/` 试验台（`lab/audio-lab.html`，目录不入库）出 A/B 卡，用户亲耳通过后才改产品代码、出 dev 包（本档主要是样式，一般不涉及）。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 `node --test gp-lite/engine/tests/*.test.mjs`（基线数以实际运行为准）必须通过。
- 只在用户明确要求时出 dev 包；未经本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.3.X/CURRENT_TASK-0.3.9-dev-style-base-sheet.md`（本地、不入库），再重建空的 `CURRENT_TASK.md`。
