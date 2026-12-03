# CURRENT\_TASK-0.2.2-dev-gp-import

> 状态：已归档（S1–S5 完成；GP_IMPORT 整体验收未通过，转入直接映射验收档）
> 归档：2026-12-03
> 基线：
>
> `0.2.2`
>
>  / 
>
> `versionCode 143`
> 目标版本：未定，不预占版本号
> 更新：2026-12-03
> 关联方案：
>
> [docs/GP_IMPORT.md](docs/GP_IMPORT.md)
> 规则：执行期间文件名保持 
>
> `CURRENT_TASK.md`
>
> ，只在文件内写阶段 H1；完成归档时再重命名为同名 
>
> `.md`
>
>  并移入 
>
> `docs/archive/`
>
> 。

## 归档结论（2026-12-03）

* S1–S5 完成；S5 的三个听感修正（h/p 瞬时跳频、击勾瞬态、20–50ms 滑音）已由用户确认“这一版 dev 就这样”。
* GP_IMPORT 整体验收未通过：7.1 直接映射仍有缺实现与待验项，11.2 的降级类型计数不完整，GP4/GP5 样本未补，歌词样本无法成立。
* 版本保持 `0.2.2` / `versionCode 143` dev，未 bump、未发 Release。
* 后续任务转入 `CURRENT_TASK-0.2.2-dev-gp-import-mapping`。

## 阶段任务表



| ID | 任务              | 状态                                                  | 目标                                                                                                                                                        | 边界                                                                |
| -- | --------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| S1 | GP 导入技术验证 spike | 完成（结论 Go）                                           | 验证 GPX 与 GP7/8 自研解析、内部 `Score` 映射、现有播放链路、存储交接、性能与错误路径，产出 Go / No-Go 结论                                                                                    | spike 阶段不改生产代码、不接 UI、不构建 APK、不 bump 版本、不发 Release                 |
| S2 | 首版基础适配          | 完成（有测试）                                             | 落地 `metadata.capo`、`metadata.play_order`、动态弦名与特殊调弦类型；播放器加载谱面时按谱面 capo 初始化                                                                                 | 不写 GP 解析器，不改导入 UI，不构建 APK                                         |
| S3 | 正式 GP 解析器与导入链路  | 完成（Android 13 真机通过）                                 | 自研 GPIF 解析、`Score` 映射、原始 Blob 存储、导入报告、播放器打开与错误页                                                                                                           | 按 `docs/GP_IMPORT.md` 首版边界；不做 GP3–GP5、多轨、7/8 弦、编辑回写               |
| S4 | GP 技巧谱面映射       | 完成（360×900 浏览器 + Android 13 真机）                     | 读 GPIF `Tie`、`HopoOrigin` / `HopoDestination`、`Slide`，映射为现有 `kind.tie` / `modifier.hammer` / `modifier.pull` / `modifier.slide`；按弦号过滤 tie 源音，解决和弦内 tie 歧义 | 不改播放发声层；`Slide Flags` 仅判存在，不完整解码；不做 GP3–GP5、多轨、7/8 弦、编辑回写         |
| S5 | GP 技巧发声映射       | 完成（用户听感确认，dev 1809） | tie 延长时值且目标音不重复拨弦；h/p 目标音不重新拨弦，改为同一条振荡器改音高；slide 连续滑到目标音高，目标音不重新拨弦；保留现有谱面映射语义                                                                             | 不改 UI 结构；不重做音色；`Slide Flags` 方向语义仍不完整；循环起点落在 tie 目标、循环加速后的长音重算未处理 |

## 已拍板（2026-12-03）



* `.gpx` 首版保留，不再按 BCFZ 成本后置。

* 反复 / 结尾：导入器生成 `metadata.play_order`，播放器优先消费；谱面保留 GP 原始 `repeat_start` / `repeat_end` / `ending`，不靠篡改标记适配播放。

* 变调夹：导入写 `metadata.capo`；播放器加载谱面时以谱面 capo 初始化，用户再手动改。

* 非标准调弦：弦名按实际调弦动态生成；已知特殊调弦标注类型（如 `Drop D`），未知类型只标实际弦名。

* 20 MB 长谱不做专项验证；保留解压条目 8 MB 安全保护。

* 小节容量溢出：首版不拆虚拟小节；检测到容量外音符时拒绝并报告，不静默丢音符。

* Android WebView `DecompressionStream`：先做特性检测和明确提示；真机确认不支持再加 inflate 兜底。

* GPIF→`Score` 的 JS 移植已完成；导入入口、原始 Blob 入库、`scoreId` 交接与播放器错误页已接；真实 IndexedDB / WebView 交接已在 Android 13 真机通过，双声部真实冲突样本仍缺。

## 本轮目标

只回答一个问题：**在 “自研解析、首版只读、首轨 6 弦” 的约束下，GPX 与 GP7/8 导入是否能以可控成本实现。**

spike 结束时必须给出：



* 支持格式的实际容器与 XML 结构结论；

* 样本解析成功率与失败原因；

* 映射到内部 `Score` 的字段缺口；

* 现有 GP-lite 渲染 / 播放能否消费；

* 存储与页面交接是否可行；

* 性能上限与是否需要 Web Worker；

* 继续、缩小范围或停止的明确建议。

## 样本输入

样本放在本地临时目录，不提交仓库：



* `dist/gp-import-samples/`：从 alphaTab 测试数据下载的 GP3–GP8 小样本；

* 用户自有样本：`C:\Users\Mao\Documents\世外桃源.gp`、`Never konws tomorrow.gp`、`C:\Users\Mao\Desktop\吉他谱\白色公路\白色公路.gp`、`白色公路前奏.gp5`、`可风.gp5`；

* 后续补充：7/8 弦、非吉他首轨、加密 / 损坏 ZIP/BCFZ、GP8 长谱。

版权约束：第三方谱只在本机验证，不提交、不打包、不随仓库分发。

## 验证清单

### V1. 容器与格式识别



* `.gp` 是否为 ZIP + `Content/score.gpif`；

* `.gpx` 是否为 BCFZ/BCFS 容器，而不是普通 ZIP；

* `.gp3–.gp5` 旧二进制文件头识别；

* 扩展名与实际结构不一致时的判定；

* 加密、截断、ZIP bomb、超大 XML 的拒绝路径。

当前结论：5 份 GPX 文件头均为 `BCFZ`，不是 `PK`；原方案 “GPX = ZIP + Content.xml” 不成立。BCFZ/BCFS 解包已实测可行，JS 0.46–0.91 ms / 份，内部为 `score.gpif`，GPX 已拍板保留首版。

### V2. GPX XML 结构



* BCFZ 解压后 `score.gpif` 的节点层级（实测不是 `Content.xml`）；

* 标题、作者、BPM、拍号、调号、变调夹、调弦；

* 轨、小节、声部、拍、音符、节奏、和弦、歌词、反复、结尾；

* 双声部、空轨、打击乐轨、7/8 弦轨；

* 可选字段缺失、BOM、命名空间、特殊字符。

### V3. GP7/8 XML 结构



* `Content/score.gpif` 的 `GPIF` 根、`GPVersion`、`GPRevision`；

* `MasterBars`、`Bars`、`Voices`、`Beats`、`Notes`、`Rhythms` 的引用关系；

* GP7 与 GP8 的结构差异；

* 多轨、双声部、反复、歌词、和弦、变速、变拍；

* `score.gpif` 缺失、引用断裂、重复 ID 的处理。

### V4. 映射到内部 `Score`

用临时脚本把至少 3 份 GPX/GP7/GP8 样本映射为内部 `Score`，运行 `model.validate()`，并核对：



* 小节数、音符总数、首尾 tick；

* 调弦、变调夹、初始 BPM、初始拍号；

* 简单反复与一二结尾；

* 双声部合并后的音符保留与冲突；

* 打击乐 / 空轨跳过、7/8 弦拒绝、非吉他轨拒绝；

* 品位超过 24、空小节、非标准调弦等边界；

* 当前模型缺口：单速度 / 单拍号、`voice` 只写 0、结尾跨度；`metadata.capo` 与动态弦名已完成基础适配。

### V5. 现有渲染与播放

用手工构造的等价 `Score` 或临时注入方式验证：



* 六线谱、和弦、歌词、反复、结尾能否显示；

* 播放器能否按 tick 播放、循环、逐步加速；

* `tracks[0]`、单一拍号是否立刻出问题；

* 变调夹初始值能被播放器按谱面读取（已适配）；动态弦名与特殊调弦类型已适配；

* 360×900 与暗色模式下的核心谱面。

### V6. 存储与页面交接



* 原始 GP Blob 存入 IndexedDB 后，`gp-lite/player.html` 能否按 `scoreId` 读取；

* 解析缓存写入 / 读取 / 失效 / 重建；

* 冷启动重开；

* 备份 / 恢复是否只带原始文件；

* 同一文件哈希去重；

* 全程不使用 `localStorage` 传递二进制或 Base64。

### V7. 性能与线程

原计划用 1 MB、5 MB、10 MB、20 MB 四档样本测；20 MB 已按拍板取消，不列为专项验证。现有 1.4 MB XML 样本已测：



* 解压、XML 解析、映射到 `Score` 的耗时；

* 首屏可交互时间；

* 内存峰值与 OOM；

* 主线程卡顿是否超过可接受范围；

* 是否需要 Web Worker，以及文件上限建议。

### V8. 错误与安全

验证以下输入不崩溃、不生成半成品卡片：



* `.gp3/.gp4/.gp5`；

* 损坏 / 加密 BCFZ、ZIP；

* XML 实体膨胀、超大 XML；

* 扩展名与实际格式不一致；

* 7/8 弦、非吉他首轨、空轨、无音符；

* 文件过大、解析超时。

## 代码落点

spike 只读、只做临时脚本，不改以下生产文件；后续实现时再按方案文档接入：



* `js/components/sheet-reader.js`：导入识别、书架入口、打开 GP-lite；

* `gp-lite/engine/pages/player.template.html`：`loadSource`、二进制 / 缓存加载、播放器；

* `gp-lite/engine/proto/model.js`：`metadata.capo`、轨道 / 声部字段；

* `gp-lite/engine/proto/layout.js`、`tab-layout.js`、`tab-render-svg.js`：`tracks[0]`、6 弦假设；

* `gp-lite/engine/proto/play-plan.js`：反复与结尾；

* `tests/browser/`、`gp-lite/bench/`：后续回归与探针。

临时脚本与样本放 `dist/gp-import-samples/` 或系统临时目录，不入库。

## 验收标准

spike 完成时至少交付：



* 样本矩阵：文件、格式、容器、解析结果、轨号、小节数、音符数、警告、耗时；

* GPX BCFZ 解压可行性结论；

* GP7/8 `score.gpif` 结构差异结论；

* 内部 `Score` 映射缺口清单；

* 现有渲染 / 播放消费结论；

* IndexedDB 交接与缓存结论；

* 文件上限、Worker、缓存键等参数建议；

* 明确的 Go / No-Go 与首版范围建议。

不要求本阶段产出可合并的正式解析器，也不要求 UI。

## 当前状态

第一轮 spike 已跑通主链路，结论 **Go**；首版范围已拍板，基础适配已落地，详见 `docs/GP_IMPORT.md` 第 16 节。



* 已确认 `.gpx` 是 `BCFZ/BCFS + score.gpif`，`.gp` 是 `ZIP + Content/score.gpif`；5 份 GPX 全部解包成功，13 份下载 `.gp` 全部解压成功。

* JS 版 BCFZ 解码器已执行并与 Python 输出做 SHA-256 比对，5/5 一致；JS 解包 + 文件系统解析 0.46–0.91 ms / 份。

* JS 版最小 ZIP 读取 + `DecompressionStream('deflate-raw')` 已执行，13/13 成功，XML 与 Python SHA-256 一致；1.4 MB XML 解压 5.27 ms。

* 临时 Python 转换器已把 GPX/GP7/GP8 映射为内部 `Score`；正式 JS 解析器 `gpif.js` 已接管同一映射，真实文件 `世外桃源`、`Never konws tomorrow`、`白色公路`、`guitarpro8__faulty` 均通过现有 `model.validate()`、`layoutTab()`、`renderTabSVG()`、`buildPlayPlan()`，无模型 Error、无 `NaN`。

* 真实文件指标：`世外桃源` 69 小节 / 2,082 item / 92 步；`Never konws tomorrow` 25 / 452 / 43；`白色公路` 40 / 473 / 50；`faulty` 98 / 758 / 98。

* 错误路径已验：截断 BCFZ、截断 ZIP、缺 `score.gpif`、加密 ZIP、声明 100 MB、7 弦、4 弦贝斯轨、纯打击乐轨、GP3。

* 基础适配已完成：`metadata.capo` 与 `model.resolveCapo()` 供播放器按谱面初始化；`metadata.play_order` 优先消费；`tuning.js` 动态弦名与 Drop D / Open G / DADGAD 等类型识别；新增 9 条测试，全部引擎测试通过。

* 正式解析器已落地：新增 `gp-lite/engine/proto/gpif.js`，提供容器识别（ZIP / BCFZ）、轻量 XML、首轨 6 弦选择、GPIF→`Score`、`play_order` 生成、容量溢出拒绝；`importGpBytes()` 为统一入口。

* 真实文件 JS 解析结果：`世外桃源` 69 小节 / 2,082 item / 92 步 / 176,640 ticks；`Never` 25 / 452 / 43 / 82,560；`白色公路` 40 / 473 / 50 / 96,000；`faulty` 98 / 758。均通过 `validate`、`layoutTab`、`renderTabSVG`、`buildPlayPlan`，无模型 Error、SVG 无 `NaN/undefined`。

* 35 beat 容量溢出样本已按拍板拒绝并报告；`.gpx` BCFZ 与 `.gp` ZIP 均跑通同一映射。`gpif-import.test.mjs` 现 7 条测试。

* 导入链路已接：书架支持 `.gp` / `.gpx` 选择与文件夹导入；导入时用 `gp-import.js` 预解析，成功后把原始 Blob 写入 `scores` store，并记录 `gpMeta`（格式 / 标题 / 小节数 / 调弦 / `play_order` 长度）；失败按文件名汇总提示。

* 播放器交接已接：书架点击 GP 谱按 `scoreId` 打开 `gp-lite/player.html?format=gp`，播放器从 IndexedDB 取 Blob、调用 `importGpBytes()` 后走现有 `applyTabScore()`；载入失败显示错误文案并禁用播放。

* 只读标识已接：书架卡片显示 `GP / GPX · N 小节 · 只读`，播放器状态行显示 GP 格式与只读；`www` 构建已复制解析器最小模块集，SW 缓存已补导入服务与解析器模块。

* Android 13 真机已验：`.gp` / `.gpx` 从书架导入、原始 Blob 入库、`scoreId` 打开播放器、播放与进度、强杀冷启动重开均正常；GP6 BCFZ 的 `DecompressionStream` 路径可用。

* 真机发现并修复两处：容量溢出样本曾以空谱入库并让播放器在 `tracks` 处崩溃，现 `importGpBytes()` 直接抛 `GpImportError`，导入阶段按文件名提示拒绝；GP7/8 和弦名实际在 `DiagramCollection`，现两套集合都读并优先取 `DiagramCollection`，真机已显示 C / Cm / D / Dm 与指法图。

* 真机抽验：Drop D 的调弦类型、弦名与低音 `D` 正确；98 小节 `Marooned` 正常载入；7 弦轨与容量溢出样本均被拒绝且无半成品卡片。

* 技巧谱面映射已补齐：`gpif.js` 读 `Tie` / `HopoOrigin` / `HopoDestination` / `Slide`，按同弦、同声部顺序配对，生成现有 `kind.tie` / `modifier.hammer` / `modifier.pull` / `modifier.slide`；`model.js` 的 `kind.tie` 增加可选弦号，`tab-render-svg.js` 的 `findTieSource()` 按弦号过滤，解决同 tick 多弦 tie 的 `ambiguous`。

* 技巧发声层已补齐（S5）：`audio-scheduler.js` 从 “每个 note 一次拨弦” 改为按 `tie -> legato -> tie` 发声链生成事件；tie 只延长 `durationSeconds`，h/p 在目标 tick 写入 `bends` 改音高，slide 从源音 tick 连续滑到目标音高，被吸收的目标音不再生成独立拨弦。`tone-voices.js` 支持 `bends`、8 秒长音与延音平台包络；`player.template.html` 的 `makeNote()` 把 capo 同时应用到主音与 bend 目标，并按 `event.sustain` 放宽长音上限。

* 技巧目标定位不再只靠 “同弦下一个音”：`model.js` 的 h/p/slide modifier 支持可选目标元数据，`gpif.js` 写入 `target_tick` / `target_string`；音频层优先使用显式目标，文本谱仍回退到旧逻辑。Info 文案改为 “谱面标记与连音发声已应用”。

* 技巧发声测试：`audio-techniques.test.mjs` 扩到 8 条，覆盖 tie、hammer、pull、slide、step、touch、显式 target、长音与延音平台，全部通过；`gpif-import.test.mjs` 9/9 通过；全量 34 个测试入口通过，`npm run check` 通过（`0.2.2`，46 个 JS 文件，SW 缓存一致）。

* 真实样本发声统计（`buildNoteEvents`）：`白色公路` sustained 95 / tieExtended 70 / bends 25；`世外桃源` sustained 216 / tieExtended 175 / bends 42；`faulty` sustained 138 /tieExtended 102 /bends 55，最大时长 5.00s；`faulty` 的 55 bends 与 `hammer 7 + pull 20 + slide 28` 一致。

* 360×900 浏览器验证：`白色公路` 实际播放到 1.7/171.4 s，`AudioContext` 为 `running`，播放事件 426 条（sustained 114 /legato 28 /bends 30），无 console error；截图见 `baise-audio-360x900.png`。

* Android 13 真机验证：`dev 1729` 覆盖安装到 `ca14b16`，打开已入库的 `12-faulty`（Marooned），Info 显示新文案；点 “从头” 播放到 2.6/326.7 s，定位 m27 第 3 拍后继续播放到 91.8 s，`AudioTrack` 正常创建、无 `E/chromium` / WebAudio 异常；设备已暂停并返回书架。

* dev 包：`dist/dev/GuitarShell-dev-20261203-1729-cc84f2a-dirty.apk`，`5,065,632` 字节，SHA-256 `0B2F45C8E1888147949307BF7039146D38869B08645E0135E9C445893E9A14F4`，`versionName 0.2.2-dev.20261203-1729` / `versionCode 143`。

* 最新 dev 包：`dist/dev/GuitarShell-dev-20261203-1809-ecf8d8f-dirty.apk`，已安装到 `ca14b16`（23049RAD8C / Android 13），`versionName 0.2.2-dev.20261203-1809` / `versionCode 143`；该包字节数与 SHA-256 未记录。

* 版本仍保持 `0.2.2` / `143` dev；未 bump、未发 Release。归档时 `docs/GP_IMPORT.md` 仍有用户未提交的格式化改动，未整篇覆盖。

## 下一步



1. 已完成：原始 Blob 入库、`scoreId` 交接、播放器按 `scoreId` 打开；书架导入入口按扩展名分流 `.gp` / `.gpx`。

2. 已完成：导入报告、只读标识、播放器错误页；错误文案接 `GpImportError.message`。

3. 已完成：Android 13 真机验证 IndexedDB 存 GP Blob、冷启动重开与 `.gpx` 的 `DecompressionStream` 解压路径。

4. 补结尾跨度渲染与真实双声部冲突样本；`1 3` /repeat count > 2 仍按首版近似处理。

5. 已完成：360×900 浏览器回归与 Android 13 真机技巧谱面验证；版本仍保持 `0.2.2` dev，不发 Release。

6. 已完成（S5）：tie 延长、h/p 连奏、slide 连续变调已接入播放发声层；保留现有谱面映射语义，不改 UI 结构。

7. 已完成：用户听感确认“这一版 dev 就这样”；h/p 瞬时跳频、击勾瞬态、20–50ms 滑音作为本阶段收口。

8. 转入新档：直接映射验收矩阵、扫弦 / 歌词 / 重音、结尾跨度、双声部、`Slide Flags` 与循环边界。loop 起点落在 tie 目标音、循环加速后的长音 / bend 时间重算仍未处理。