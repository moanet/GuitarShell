# Guitar Shell 工程维护手册

> **版本号与发布规则**：见 [docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)，所有任务必须遵守。

> `docs/` 与 `项目目录结构.txt` 只保留在本机，不随仓库同步；文中 docs 链接只在本机有效。

> **定位**：整个项目的长期风向标。只记录跨版本仍然成立的基线、路线、活跃待办、开放风险、发布门禁、避坑经验和文档入口。
> **不负责**：逐版本改了什么、怎么验、APK 证据 → [CHANGELOG.md](CHANGELOG.md)；当前阶段任务表与单项任务书 → `CURRENT_TASK.md` / `CURRENT_TASK-<起始稳定版本>-dev-<主题>.md`；手工发版步骤 → [docs/Standard/RELEASE_CHECKLIST.md](docs/Standard/RELEASE_CHECKLIST.md)。
> **原则**：一个事实只有一个主文档；这里只写“现在仍然成立”的内容，历史只留链接。

## 当前基线

| 项 | 当前值 |
| --- | --- |
| 最新正式版 | `0.2.6` / `versionCode 147`（2026-12-06） |
| GitHub Release | [`v0.2.6`](https://github.com/moanet/GuitarShell/releases/tag/v0.2.6)（2026-12-06，ID `471326283`） |
| 最终 APK | `0.2.6` 已发布；本机 `dist/GuitarShell-0.2.6.apk`（5,148,883 字节），并保留 `dist/GuitarShell-0.0.7.0-0.2.5.7z`（51.222 MB）与 `dist/dev-20261128-20261206.7z`（36.63 MB）备份 |
| APK SHA-256 | `8C3FC3337DA877D035E66D528789B391AB719FEECB9DC5E6AE1655BB7B3E3348` |
| 已覆盖构建 | `0.2.6` / `versionCode 147`、`0.2.5` / `146`、`0.2.4` / `145`、`0.2.3` / `144`、`0.2.2` / `143`、`0.2.1` / `142` 及更早已覆盖 |
| Android 包 | `com.guitarshell`，`minSdk 22` / `targetSdk 34` |
| 签名证书 SHA-256 | `CA6D27B23E55E5009B6E27C3918ED08C87CE4ED2AEC7FFF65E3C2F461715AC4E` |
| 验证基线 | Web 360 主基线 + 320 边界回归；真机 `ca14b16`（Android 13+） |
| 当前阶段 | `0.2.7` 已发布（GP-lite 播放页 UI 规范统一 U0–U6 随版收口）；节奏符杠修正已完成待验收；GP 导入 v2 / v3 已冻结；音频 A1–A6 独立版本待排期。 |
| 历史入口 | `0.1.0` / `0.1.1` 见 [docs/archive](docs/archive)；其余版本见 [CHANGELOG.md](CHANGELOG.md) |
| 并入关系 | `0.1.12a` → `v0.1.12b`；`0.1.13` → `v0.1.14c`；`0.1.22` / `0.1.23` → `v0.1.24`；`0.1.25` → `v0.1.26`；`0.1.15` / `0.1.16` / `0.1.17` / `0.1.18` / `0.1.19` / `0.1.20` / `0.1.21d` / `0.1.24` / `0.1.26` / `0.1.27` / `0.1.28` / `0.1.29` / `0.1.30` 独立发布 |

## 维护规则

1. **只写现在仍然成立的事**。带日期、版本号、APK 哈希、验收数据的叙述，一律进 `CHANGELOG` 或归档。
2. **一个事实只有一个主文档**。其他文档只能链接，不能复制整段。
3. **版本相关内容不进本文件**。当前版本只出现在“当前基线”一处。
4. **活跃待办只放未完成项**。完成或放弃时同一次提交移出，不保留 `[x]` 历史。
5. **技术债只放未关闭项**。关闭后删除或链接到对应版本证据；当前没有未关闭技术债，就明确写“无”。
6. **发布清单必须可复用**。默认全空，不记录历史结果；历史通过情况进 `CHANGELOG`。
7. **一次性方案、架构决策、专项调试记录**进 `docs/archive`；重大决策需要时再建 `docs/decisions`，这里只留结论和链接。
8. **长度约束**：不设总行数上限；单节保持可扫读，单条不超过 3 行，长解释外链。
9. **每次发版只改三处**：当前基线、活跃待办、开放风险；其他章节不动。
10. **不用完成度百分比**。改用“已覆盖 / 已知缺口 / 长期非目标”三态。
11. **dev 批次先写任务书**。任何 dev 批次，不论是否立项版本，动代码前先把阶段任务表、目标、边界、代码落点与验收标准写进 [CURRENT_TASK.md](CURRENT_TASK.md)；执行单项时把它改名为 `CURRENT_TASK-<起始稳定版本>-dev-<主题>.md`，提交前核对状态与真实进度。
12. **任务书按起始版本命名**。单项任务书与归档文件都用 `CURRENT_TASK-<起始稳定版本>-dev-<主题>.md`；目标版本不写进文件名，发布信息放文档头。`CURRENT_TASK.md` 只是阶段讨论/空闲入口，不是开发期间的固定文件名。
13. **改动同批写 CHANGELOG**。任何用户可见代码改动，在同批提交前写入 `CHANGELOG.md` 的 `[Unreleased]`；任务书验收和收尾都必须核对，不等到发版前补账。
14. **发布只认本轮指令与本人验收**。用户当轮明确说“发布”且本人真机确认通过，才可改正式版本号、推 `main`、打 tag、建 Release；助手 ADB / 截图 / 自动化不算验收，历史偏好不算授权。
15. **任务书不跨阶段滞留**。`CURRENT_TASK.md` 在当前批次发布后，或 dev 批次明确结束 / 转入下一版时，必须立即归档为 `docs/archive/<起始版本>/CURRENT_TASK-<起始稳定版本>-dev-<主题>.md` 并重建新的 `CURRENT_TASK.md`；不得让已完成批次继续占用当前任务书。
16. **工作区边界**。`dist/` 只允许 APK 与 APK 备份 7z；临时截图、探针脚本、解包目录、预览 HTML / SVG 一律放 `%TEMP%\guitarshell\<任务名>\`，任务结束整目录删除，不丢回收站；测试夹具只放 `gp-lite/engine/tests/fixtures/gp/`。在项目目录内新建文件或目录前，先报绝对路径；提交前 `npm run check` 必须通过 `check-workspace`。
17. **docs 只留 README 截图**。`docs/` 下只跟踪 README 直接引用的 6 张截图；其余专项、规范、归档、调色板、品牌素材与 `项目目录结构.txt` 一律 `.gitignore`，不同步 `main` / `dev`。

### 工作区收尾四步

1. `git status --short` 只应有预期改动。
2. `Get-ChildItem dist -Recurse` 只应有 APK / 7z。
3. 删除 `%TEMP%\guitarshell\<任务名>\` 整个目录。
4. 向用户列出本次新增、移动、删除的文件。


## 1. 长期边界与永久非目标

- **本地优先**：不需要账号，不内置统计上报，不默认上传用户数据。
- **云同步手动**：只使用用户自己的坚果云 WebDAV；不做自动触发、定时同步、退出前提醒或静默合并。
- **检索克制**：书架不做全拼检索与模糊纠错。
- **不做 OMR / AI 识谱**：C6 悬置，需要独立后端，不进入当前主线。
- **读谱不做全页面预览、按目录自动识别、自动滚屏**。
- **音频不做自动节拍点提取与变速拉伸**。
- **不做 Android 12 及以下真机验证**：SAF 回退代码保留，但不作为验收缺口。
- **调音器不做长时稳定性专项**：不安排 10–15 分钟连续监听测试，不再作为待办反复评估。
- **不做长时 Doze 专项测试**：只保留短时后台 / 锁屏续响验收，有真实反馈再复现。
- **`1.0.0` 前不做跨版本数据兼容专项**：不单独检查旧备份跨多版本恢复；按现有备份 / 恢复流程使用。
- **不做窄屏专项适配与可访问性专项**：360 为阅读主基线，320 仅保留既有回归边界，不为更窄屏或字号放大重排界面。
- **个人非商用**：不上架应用商店；品牌物料、图标源文件、海报只作本地参考，不随版本提交。
- **0.2.x 从 dev 继续迭代**：新功能先讨论可行性与边界，再写入 `CURRENT_TASK`；未立项不进入任务队列。

## 2. 长期路线

| 阶段 | 目标 | 状态 |
| --- | --- | --- |
| A 数据闭环 | 备份 / 恢复 / 云同步真正可用，数据不丢 | 完成 |
| B 地基 | 去掉入口噪声、统一音频、控制 PDF 内存 | 完成 |
| C 体验 | 找谱 / 统计 / 书签 / 节拍器 / 调音器 | 完成 |
| D 壳与真机 | 宿主预演、屏幕常亮、系统能力 | 完成 |
| E 正式包 | 正式包名、release 签名、独立安装与数据迁移 | 完成 |
| C6 AI 识谱 | 需要模型 key 与后端代理 | 悬置，不进主线 |

当前处于 **E 之后的小步维护阶段**：不再按大阶段推进，按具体想法做小版本；每批完成即停下验收，不预支下一阶段。

### 2.1 近期版本索引（2026-12-07 更新）

| 版本 | 方向 | 状态 |
| --- | --- | --- |
| `0.1.16` | 节拍器倒计时自动启用、书架 360 封面收窄、设置“待同步”、书架卡片删除 X 收口 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.17` | 去 Emoji，统一 inline SVG 线性图标；书架搜索行同步收口 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.18` | 节拍器 BPM 圆盘改为非线性分布，常用速度向中间集中 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.19` | 调音器主界面收口、预设与自定义调弦 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.20` | 修复调音设置打开时“开始调音”按钮上移闪现 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.21` | 调音器与调音设置视觉打磨：底部动作行、顶部起排、收窄弹层、两行调弦、A4 单行 | 内部构建，未发布；由 `0.1.21a` 接续，见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.21a` | 真机反馈收口：底部安全区与中下部上移、A4 去恢复 440、开关暖金、自绘音高选择器 | 已构建，未发布；由 `0.1.21b` 接续，见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.21b` | 主界面排版二次收口：提示归位标题下、仪表盘成为视觉中心、设置与开始按钮对齐节拍器 | 已构建，未发布；由 `0.1.21c` 接续，见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.21c` | 主界面排版三次收口：标题下移、提示移到开始按钮下方、按钮组上移、仪表盘保持视觉中心 | 已构建，未发布；由 `0.1.21d` 接续，见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.21d` | 主界面排版四次收口：删除静态提示、实时反馈回到仪表盘上方、标题贴近大读数、按钮组紧跟弦位行 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.22` | 全局设置行组件统一、云同步信息层级、关于页“本地优先”；README 构建说明并入 TASK §7 | 已由 `0.1.24` 覆盖，不再单独发布 |
| `0.1.23` | 全局设置折叠摘要：外观 / 数据 / 存储统一折叠行，主题网格预留扩展，关于改为细线承诺行 | 已由 `0.1.24` 覆盖，不再单独发布 |
| `0.1.24` | 云同步内嵌全局设置：折叠摘要行、独立弹窗移除、同步逻辑迁移 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.25` | 书架文件名禁选、长按进入批量管理；保留“管理”入口，普通短按仍进入阅读 | 已由 `0.1.26` 覆盖发布 |
| `0.1.26` | 练习记录页排版：表单折叠、趋势与列表上移 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.27` | 设置底部弹层与防误触、阅读全屏返回、9:16 分享卡、全局文字禁选 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.28` | UI 规范 v1.1 全站推广（U1–U5）与两轮真机反馈收口 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.29` | 记录页筛选与顺序收口、分享卡 D2 与预览去黑边、PDF 导入兜底、Tab 胶囊、调音器指针与 Hz 读数、Android 竖屏锁定 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.1.30` | 分享卡第 5 套「蜗牛爬吉他」与页脚去线稿蜗牛、箭头统一、全局字体收口、趋势 / 日历双视图与日期下钻、色板选中环修复 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.2.0` | GP-lite 转正：书架 `.gtm` / `.cho` 直达练习、全屏播放、BPM / 变调夹 / 循环、内置离线；网页版 Pages 404 修复 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.2.1` | GP-lite 练习交互 A–D（谱面禁选 / 从头播放 / 点击定位 / 编辑页语法帮助）与练习连续性（横屏、补记、常亮、上次位置、循环、加速） | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.2.2` | GP 导入 v2 前期累积：四项新增与两项修复 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.2.3` | GP 导入 M2–M9：技巧谱面 / 发声、扫弦、歌词、重音、记号、反复 / 双声部 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.2.4` | GP 导入 v2 M1–M15 收口：导航、和弦图保真、泛音、震音 / 装饰音、Let Ring / Ghost、揉弦 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.2.5` | GP 导入 v3 M16–M20：装饰音本音、双轨二选一 / 同屏 / 控制面板 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.2.6` | GP 谱面收口：小节号避让、拍格与符杠分组、文本六线谱时值、宽屏谱库、横屏系统栏 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |
| `0.2.7` | GP-lite 播放页 UI 规范统一（U0–U6）：token 对齐、热区与状态、面板弹层化、系统原生界面清零 | 已发布；见 [CHANGELOG.md](CHANGELOG.md) |

## 3. 能力地图与已知缺口

> 完整功能清单与操作说明见 [README.md](README.md)「功能」；这里只记录工程视角的能力边界。

| 模块 | 已稳定 | 已知缺口 / 边界 |
| --- | --- | --- |
| 基础外壳 | 四 Tab、双主题、PWA 离线、全局设置抽屉、版本徽标 | 仅维护，不再做入口重构 |
| 读谱 | PDF / 图片、封面、进度双轨、页级书签、PDF 拆分、TXT / Markdown / ChordPro、禅定锁屏、桌面快捷键 | 不做 OMR、全页面预览、自动目录、自动滚屏 |
| 节拍器 | 高精度调度、拍号、细分、音色、重音、Swing、TAP、变速、倒计时、节奏型、音频跟练 / 测速、震动 | 跟练固定首拍偏移 + 预节拍对齐；不做自动节拍点 / 变速拉伸 |
| 调音器 | 麦克风 YIN、六弦识别、A4 步进、标准音、音分曲线、低音折叠、离页关麦 | 按决定不做长时稳定性专项；权限失败只做应用内提示 |
| 练习记录 | 打卡、累计统计、趋势、TOP5、连续打卡、1080×1440 分享卡、自定义背景、近 5 周日历与日期下钻 | 不做按曲目下钻 |
| 数据与同步 | IndexedDB、完整备份、WebDAV 手动同步、可恢复写入、哈希去重、封面 / 孤儿缓存清理 | 不做自动同步；备份 JSON 本身不额外加密，需用户自行保管 |
| 原生壳 | BackGuard、GalleryPicker、KeepAwake、SaveBackup、ShareCard、ThemeBars | Android 12 以下不验证；长时 Doze 不专项测试 |
| GP 导入 / GP-lite | GP6 `.gpx`、GP7/8 `.gp` 只读 6 弦（最多两条非打击乐轨）；扫弦（含上下扫方向与 `18 ms` 错开）、琶音（上下行、`60 ms` 逐音）、歌词、重音、断音、附点、休止、三连音分组、泛音、击勾滑、延音线、嵌套反复 / 结尾、曲中变拍、D.S. / D.C. / Coda / Fine 导航、GP3–GP5 专用拒绝；和弦图解析与专项断言；正式版隐藏 Info | 真实样本仍缺双附点、Note 级 PalmMute / Staccato、真实 3/4、repeat close 后多小节第 2 结尾、多行歌词 Offset、Slide `8/64/128`；扫弦力度差略生硬但可接受；不做编辑 / 回写、三轨以上、7/8 弦 |

## 4. 活跃待办

GP 导入 v3 的 M16–M20 已随 `0.2.5` 发布，v3 已冻结；`0.2.6` 完成 GP 谱面收口并发布；GP-lite UI 规范统一（U0–U6）随 `0.2.7` 发布，任务书归档到 [docs/archive/0.2.X/CURRENT_TASK-0.2.6-dev-gp-lite-ui.md](docs/archive/0.2.X/CURRENT_TASK-0.2.6-dev-gp-lite-ui.md)。

当前阶段已立项并完成：[CURRENT_TASK-0.2.7-dev-ui-beams](CURRENT_TASK.md)，含 P1 渐变主按钮去边框、P2 谱面告警条移入「更多」底部（Error 另配一次性 toast）、P3 节奏符杠分组修正。三段均已推 `dev`，等你集中真机验收后决定是否发正式版。

下一轮：

- 新改动从 `dev` 开始：先把阶段任务表与目标、边界、代码落点、验收标准写进 `CURRENT_TASK.md`；任务确定后只在文件内把标题写成 `CURRENT_TASK-<起始稳定版本>-dev-<主题>`，文件名保持 `CURRENT_TASK.md`，执行期间不提前改名；完成归档时再把文件重命名为同名 `.md` 并移入 `docs/archive/`，随后重建空的 `CURRENT_TASK.md` 模板。达到一定量或规划节点后再开稳定版，不预占版本号。
- 发版按 [docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md) 同步版本文件，Release 标题只用 `vX.Y.Z`，使用 GitHub API 发布。
- 已完成版本的交付细节只进 [CHANGELOG.md](CHANGELOG.md) 与 `docs/history/gp-lite/DEVLOG.md`（仅本地参考），不在本文件堆叠。

未立项 / backlog：

- 独立音频版本 A1–A6：推弦 / 预推弦 / 释放、普通揉弦、Let Ring、Ghost、震音、人工泛音的听感问题，待排期；见 [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)。
- C6 AI 识谱仍悬置，不进主线。

已完成并推 `dev`（见 [CURRENT_TASK.md](CURRENT_TASK.md) 的 P1–P3）：主按钮上边缘深色细线（改 `border: 0`）、GP-lite 谱面告警条（收进「更多」底部 + Error 一次性 toast）、节奏符杠分组（拍组整段主梁 + 休止硬边界）。

### GP 导入 v2 任务表（已冻结）

> 2026-12-04 冻结；非音频缺口转 v3，音频 A1–A6 转独立音频版本。

> 历史说明：2026-12-04 任务表定稿并启动第一批。本轮统一用 `M1`、`M2` … 连续编号，不再使用带横杠的层级编号；历史归档里的 `M1–M9` 只用于旧档追溯。

| ID | 批次 | 任务 | 优先级 | 验收口径 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M1 | 第一批 | GP 播放页返回按钮 | P0 | `openGpLiteRecord()` 补齐 `app=1`；native 从书架打开 GP 记录，左上角返回可见并回到书架；草稿入口不回归 | 已完成 |
| M2 | 第一批 | 三连音分组修正 | P0 | `drawTuplets()` 按每 `num` 个音一组；17 bars 第 6 小节 6 个三连音八分画两条 `3`，不是一条跨 6 个音 | 已完成 |
| M3 | 第一批 | 嵌套反复解析修正 | P0 | 17 bars 为共享起点内外两层反复；正确 `play_order` 24 步、总 tick `45120`，第一遍落 m14、第二遍落 m15；简单反复 / count > 2 / 一二结尾不回归 | 已完成 |
| M4 | 第一批 | 上扫 / 下扫音频差异 | P1 | 上扫高音弦先出，下扫低音弦先出；同一和弦 A/B 可辨，单测断言起音顺序，真机听感复核 | 已完成 |
| M5 | 第二批 | 琶音识别与音效 | P1 | `Arpeggio` 进入 `beatStrum` / 音频事件；谱面标记与逐音错开发声，明确上 / 下行；补真实样本与单测 | 已完成 |
| M6 | 第二批 | 和弦指法图自动化专项断言 | P0 | 解析 `DiagramCollection`，断言和弦名、弦位、品位、`start_tick` / `end_tick`；补 SVG / 截图 golden；不能只靠人工看图 | 结构断言完成；golden 已在 v3 M17 完成 |
| M7 | 第二批 | 真实样本缺口补齐 | P0 | 双附点、混合 / 跨小节 tuplet、真实 Note 级 PalmMute / Staccato、真实 3/4 歌曲、repeat close 后多小节 trailing ending、多行歌词 Offset、Slide Flags `8/64/128`；每项真实样本 + 测试，或书面豁免；核对报告四类计数 | 已完成 |
| M8 | 第三批 | 推弦 / 预推弦 / 释放 | P1 | `Bended` / `Bend` 的时间点与目标音高进入谱面和发声；报告不再记为降级 | 谱面 / 报告完成；音频转独立音频版本 A1 |
| M9 | 第三批 | 普通揉弦（`Vibrato`） | P1 | 只做普通揉弦的谱面标记与周期音高变化；`VibratoWTremBar` 不做 | 谱面 / 报告完成；音频转独立音频版本 A2 |
| M10 | 第三批 | Let Ring / Ghost | P1 | `LetRing` 延长发声，`Ghost` 弱化并保留幽灵音标记；两者不互相误判 | 谱面 / 报告完成；音频转独立音频版本 A3 / A4 |
| M11 | 第三批 | 震音 / 装饰音 | P1 | `Trill` 与 `GraceNote` / `Grace` 的短音序列、主音衔接和谱面标记 | 谱面 / 报告完成；震音转独立音频版本 A5；装饰音本音已在 v3 M16 完成 |
| M12 | 第三批 | 人工泛音 / 复杂泛音 | P1 | 区分自然泛音与人工泛音，按实际发声口径处理，不再只当简单自然泛音 | 谱面 / 报告完成；音频转独立音频版本 A6 |
| M13 | 第四批 | 和弦指法图保真 | P2 | GP 自定义 Voicing 优先，缺失 / 非 6 弦回退内置库；真实 18 份 `.gp` 的 89 张图中 12 张与内置库不同、12 张原本无库 | 已随 0.2.4 发布 |
| M14 | 第四批 | D.S. / D.C. / Coda / Fine | P1 | 读取 `MasterBar/Directions` 的 `Target` / `Jump`，把跳转语义纳入 `play_order` 与谱面标记；目标缺失时保留线性并 Warning | 已随 0.2.4 发布 |
| M15 | 0.2.4 后修复 | 和弦图 / 三连音重叠与休止附点 | P1 | 指法图与三连音同时出现时拉开 16 dp；休止符读取 `AugmentationDot` 并绘制附点，不改变时值 | 已随 0.2.4 发布 |

### GP 导入 v3 任务表（已随 0.2.5 发布）

| ID | 批次 | 任务 | 优先级 | 验收口径 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M16 | 第一批 | 装饰音本音显示 | P1 | `drawGraces()` 消费 `grace.notes`，逐个显示本音品数；`BeforeBeat` / `OnBeat` 都成立；同一主音前连续多个装饰音按谱面顺序保留；目标音前按数量留距；`一了白了.gp` 第 3 小节 `3-h-5-p-3` 显示 `3`、`5` | 已完成 |
| M17 | 第一批 | 和弦图自动化 golden 补强 | P2 | 为 `DiagramCollection` 自定义 Voicing 补独立 SVG golden，覆盖 C / Cm / D / Dm、`baseFret=5` / 横按 / `data-source="gp"` / `5fr` | 已完成 |
| M18 | 第二批 | 双轨导入与二选一播放 | P1 | 两条 6 弦非打击乐轨；只显示、只播放当前选中 A 或 B，切轨保留位置；B 轨 `capo` 首屏可见，单个扫弦不把整首谱拆成两行；不做上下同屏、七弦、GP3–GP5、曲中变速 | 已完成 |
| M19 | 后续 | 双轨同屏 | P3 | A/B 上下两套谱表、共享播放线、独立静音 / 独奏；在 M18 数据稳定后再做 | 已完成并归档 |
| M20 | 后续 | 双轨控制面板 | P3 | M/S 操作集中到独立面板；谱面轨头只在有状态时显示不可点状态字；每轨音量、每轨音色；播放中音量实时生效；状态写入 `gpMeta` | 用户验收通过，随 0.2.5 发布 |

### GP 导入明确不做 / 悬置

| 项 | 结论 | 说明 |
| --- | --- | --- |
| 长谱性能专项（原 A3） | 不做 | 基本没有长谱，不设 20 MB 专项门禁 |
| 音色 / 音源整体优化 | 独立音频版本 | 已汇总到 [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md)；M8–M12 听感问题按 A1–A6 集中处理，不进 v2 / v3 |
| 摇把颤音 `VibratoWTremBar`（原 B1-2 的一半） | 不做 | 保持现状降级报告；普通揉弦仍保留在 M9 |
| 点弦 / Slap / Pop（原 B2-1） | 不做 | 保持现状降级为普通音符并报告，不进入完整记谱与发声 |
| 完整曲中变速速度图（原 C1） | 不做 | 当前初始 BPM + 小节变拍已够用；变速 / 变拍曲谱不常见，继续按现状报告 |
| Info 折叠 / 摘要（原 C4） | 不做 | Info 只允许在 dev 出现，不折叠、不摘要 |
| GP3–GP5（原 D1） | 悬置 | 不排期 |
| 多轨（原 D2） | 悬置 | 不排期 |
| 7/8 弦、非吉他轨（原 D3） | 不做 | 保持拒绝 |
| GP 编辑 / 回写、标准五线谱、音频 / MIDI 导出、GP 文件生成 | 永久不做 | 既有产品边界 |

用户自测项（不进助手任务队列）：

- 大库 / 长谱压力：400–600 页、70–80 MB PDF 已真机通过（0.1.29）；多乐谱、封面缓存、书架滚动、内存等大库场景仍由用户自测。

常规维护：

- 每次正式发版走 [docs/Standard/RELEASE_CHECKLIST.md](docs/Standard/RELEASE_CHECKLIST.md)。
- 回归按改动面分层：小修小补按“四抽一”固定只抽 `360×900 / deep` 一组；触及 320/360 布局断点、主题 token、原生壳、手势、数据 / 同步或单组失败时升级到两组；发版前跑 3 个冒烟，全量只在共享底座大改 / 冻结 / 巡检时执行。
- 每季度检查一次 JDK / Android SDK / Capacitor / PDF.js 版本与 release 证书备份。
- 功能、目录、截图、README 变化时同步更新对应事实源，避免死链和过期说明。

## 5. 开放风险与已知限制

- **Android 版本覆盖有限**：只对 Android 13+ 真机验收；12 及以下保留 SAF 回退但不验证。
- **相簿选择差异**：Photo Picker 一次最多 20 张；MIUI 相簿、系统分享面板的文案与行为可能因机型不同。
- **WebDAV 通道差异**：坚果云覆盖已有目标 `MOVE` 会返回 409；自定义域名 / Worker 的 CORS 可能不含 `MOVE`。代码保留 PUT 回退，自建代理必须放开 `MOVE` 并重写 `Destination`。
- **备份不是加密容器**：密码保险库只在本机加密；备份 JSON 本身不额外加密，用户需自行保管。
- **WebView 手势差异**：触屏、鼠标、滚轮、指针事件在壳内与浏览器可能不同；手势改动必须在真机复核。
- **长时后台未专项验证**：Doze、系统杀进程、Home / 上滑杀进程属于系统行为，不按 bug 处理。
- **签名材料是单点风险**：release keystore 与证书必须离线备份；证书 SHA-256 变化会导致覆盖安装失败。
- **仓库含已删除截图的 Git 历史**：不重写历史、不强推；当前工作树只保留批准的截图。
- **构建产物不入库**：`www/`、`dist/`、keystore 系列始终保持在 `.gitignore` 中。

## 6. 发布门禁

### 6.1 发布授权硬门禁（最高优先级）

正式版发布包括：改正式版本号、推 `main`、打 tag、创建或发布 GitHub Release、上传正式 APK。上述任一动作前，必须同时满足三条，缺一不可：

1. **用户本轮明确指令**：用户在当轮对话中明确说“发布 / 发正式版 / 可以发”。历史偏好、以往“真机通过后直接发布”的惯例、任务完成、修复完成、构建成功，都不构成发布授权。
2. **用户本人真机验收**：用户本人对具体候选 APK 完成实机验证，并明确确认通过。助手 ADB 安装、截图、日志、自动化测试、开发侧自检，一律不算用户验收。
3. **版本冻结确认**：版本号、`versionCode`、CHANGELOG 切段与候选 APK 产物已在待发布提交上冻结；发布前复述“版本号 / 验证人 / 发布指令”三项，确认一致后再动。

**绝对禁止**：

- 用户没有提到发布时，主动发布、打 tag、推 `main` 或创建 Release。
- 把“任务完成”“真机通过”“用户没反对”推断为发布授权。
- 用助手自测替代用户本人验收。
- 先发布再补确认，或先推 `main` / tag 再等验收。
- 发布后未经用户指令自动发补丁版。
- 未经用户当轮指令，删除已有 tag、Release、远端分支，或覆盖已发布资产。

不满足任一条时，只交付 `dist/dev/` 候选包并等待；正式版本号、`main`、tag、Release 一律不动。

正式发布必须同时满足：

- 当前单项任务书（`CURRENT_TASK-<起始稳定版本>-dev-<主题>.md`）的目标、边界与验收项全部覆盖；未完成项已移出本版。
- `dev` 每阶段已推，`git log origin/dev..dev` 为空；`main` 已 fast-forward 包含 `dev` 全部提交，不能缺开发提交就发版。
- 版本号四处同步：`package.json` / `package-lock.json`、`js/services/app/version.js`、`sw.js`、`android/app/build.gradle`；`versionCode` 递增。
- 新增静态 import 已加入 `sw.js` 的 `ASSETS_TO_CACHE`；`npm run check` 通过。
- Web 360 / 320 回归通过；有 UI 或手势改动时补真机复核。
- Android 正式包构建成功，`aapt` / `apksigner` 校验包名、版本、v1 / v2 签名与证书。
- 最终 APK 的字节数、SHA-256 已记录；用最终产物完成最后一轮真机关键路径确认。
- README 下载入口、版本徽标、界面预览与目录结构按需同步。
- `CHANGELOG.md` 已补齐改动、验收、APK 校验、Release ID / asset ID。
- tag 与 Release 标题严格为 `vX.Y.Z`；GitHub asset digest 与本地一致，不下载校验。
- CI 的 `static-checks` / `build` / `deploy` 成功；Pages 已部署新版本。
- 当前单项任务结束后，任务书归档为 `docs/archive/CURRENT_TASK-<起始稳定版本>-dev-<主题>.md`；本阶段全部结束后再新建 `CURRENT_TASK.md` 空闲模板或下一阶段入口。
- 发布成功后 `dev` fast-forward 到 `main` 并推送；`main` / `dev` 没有互相缺失的提交。

完整逐项清单见 [docs/Standard/RELEASE_CHECKLIST.md](docs/Standard/RELEASE_CHECKLIST.md)。

## 7. 构建与发布速查

### 7.1 本地运行

网页端是零构建项目，使用任意静态服务器托管仓库根目录即可。Windows 下可直接运行：

```bat
start-dev.bat
```

### 7.2 Android 正式包

需要 Node.js、JDK 21 与 Android SDK：

```bash
npm install
npm run apk:release
```

构建脚本会自动查找 JDK 17–21：优先使用 `JAVA_HOME`，找不到时回退到用户目录下的 `.jdks`。遇到 JDK 25 等不兼容版本会直接给出提示，不会继续打包。

产物位于 `android/app/build/outputs/apk/release/app-release.apk`。

发布前必须同步四处版本号：`package.json` / `package-lock.json`、`js/services/app/version.js`、`sw.js` 与 `android/app/build.gradle`，避免线上继续使用旧缓存。完整门禁与冒烟清单见 §6 与 [docs/Standard/RELEASE_CHECKLIST.md](docs/Standard/RELEASE_CHECKLIST.md)。

## 8. 避坑指南

1. **缓存魔咒**：改代码必须升 `sw.js` 的 `APP_VERSION`，否则 cache-first 永远喂旧文件。
2. **路径刺客**：`pdf.js` 用相对路径本地化加载，手机端浏览器极严格。
3. **音频叠加**：lookahead `setInterval` 退出务必 `clearInterval`；主 / 迷你节拍器互斥交给引擎，不靠事件。
4. **切勿推倒重来**：零构建、原生 Web、拖拽部署是最敏捷的武器；切香肠，享受微小迭代。
5. **进度双轨制**：手动 + 弱自动；不要改成“滚动即写库”——那正是旧版永远滞后一个会话的根源。
6. **恢复要原子**：先把 dataURL 全部转 Blob 并校验，全部成功后才清库写入；顺序反过来会中途清空用户数据。
7. **iframe 已死**：PC 端曾用浏览器 PDF 阅读器，它劫持滚动与事件；换回 iframe 会连带摧毁进度、热区与节拍器虚化。
8. **加字段不等于升库版本**：object store 无固定表结构，新字段只需读写时归一化缺省值，不必动 `DB_VERSION`。
9. **DOM 引用别靠闭包**：跨函数修改的 UI 用 `this.shadowRoot.getElementById()` 实时取，避免停止按钮失效。
10. **浮层脱离滚动容器**：热区 / 药丸 / 迷你节拍器挂 `:host` 直属层并 `position:absolute`，左右留 20px+ 安全距离。
11. **`!important` 会打败内联样式**：需要 JS 控制显隐的元素，样式表不要加 `!important`。
12. **切歌前先存位**：返回书架、左右翻页都必须先 `saveReadingProgress()`。
13. **云同步通道必须能换**：端点绝不写死；排查先点「测试连接」。被静态 import 的服务文件必须进 `ASSETS_TO_CACHE`。
14. **版本号有多处**：`sw.js`、`js/services/app/version.js`、`package.json`、`android/app/build.gradle` 同步改；新文件进缓存清单。
15. **同步点 key 带路径**：`gs_cloud_sync:<path>`，换账号 / 路径不会误判。
16. **密码只进 vault**：AES-GCM、密钥不可导出；不写 localStorage、不进备份、不 `console.log`；局域网 http 自动隐藏保存功能。
17. **音频只走 `audio.js`**：组件里禁止 `new AudioContext()` / `close()`；发声用 `click()` / `startMetronome()`，麦克风用 `openAnalyser()`。
18. **节拍互斥在引擎里**：`startMetronome()` 自动停上一路并回调 `onStop('preempted')`；组件只在 `preempted` 时复位按钮，避免递归停。
19. **变速练习的 N 有两层含义**：每 N 小节加一档，抵达目标后也保持 N 小节再停；`rampHoldBars` 从 0 起算，避免刚到位就收工。
20. **低音弦尾音会锁到二次谐音**：E2 基频衰减后只剩 164.8Hz，YIN 会当成 D3；检测结果必须先经 `foldToGuitarFundamental()` 按六弦目标折叠，再进中值滤波。正常 E4（329.6Hz）本身是弦目标，不能被折成 A2。
21. **调音器离页必须真关麦**：组件是常驻 DOM、切页只换 `active` 类，不会触发 `disconnectedCallback`；必须监听 `app-tab-changed` 主动 `stopTuner()`。异步 `getUserMedia` 要用 `stopEpoch` 作废旧请求，否则刚点开启就切页会把麦克风偷偷打开。
22. **标准音试听会串进麦克风**：扬声器播参考音时若不暂停检测，麦克风会把 1.2 秒正弦当成琴声、污染音分曲线；用 `isPlayingRef` 跳过检测，结束后清空历史再恢复。
23. **自定义音效是两处开关**：替换内置「叮」要同时改 `audio.js` 的 `CUSTOM_CHIME_URL` 与 `sw.js` 缓存清单，漏一处就会离线回落到合成音或加载失败。
24. **试听停音不能硬切振荡器**：Web Audio 的 `OscillatorNode.stop()` 会在当前相位立即归零，产生截断爆音；停音必须给输出串独立 `GainNode` 做短淡出，再延迟停振荡器。`tone().stop()` 默认 35ms，足够消爆音又听不出拖尾。

## 9. 用户协作约定（硬约束）

1. **发布授权**：只认用户当轮明确指令与本人真机验收；历史偏好不算授权，详见 §6.1。
2. **版本状态**：未经用户本人实机验证的构建始终保持 dev 版，验证通过后才可改正式版号；功能做完、构建成功都不等于可转正。
3. **阶段推送**：每个阶段性任务完成立即推 `dev`，不攒批量。
4. **正式版节奏**：正式版发布后，新改动先进 `dev` 累积，达到一定量或规划节点再更新正式版；不强制固定发布节奏。
5. **真机操作**：开始前明确告知，结束后明确交还设备；需要接管时单独请求。
6. **测试范围**：小修回归固定只跑 360×900 / deep 一组（四抽一）；触及边界、布局或手势改动再升级。
7. **Release 格式**：标题只用 `vX.Y.Z`；说明只写「新增 / 修复 / 变更」三段，不放验收 / 测试 / APK 校验信息；按上一稳定版对比生成。
8. **Release 通道**：固定用 GitHub API，不用浏览器或图形界面；GitHub 等网页操作用 Edge，不用豆包内置浏览器。
9. **超时处理**：发版 APK 上传或下载超时立即告知，可跳过该步，不重试、不做下载校验。
10. **改动边界**：只做用户当轮明确要求的事；不主动扩展任务，不擅自改版本号、分支或 Release。

## 10. 文档索引与事实源

| 文档 | 唯一负责 | 更新时机 |
| --- | --- | --- |
| [README.md](README.md) | 产品定位、功能、下载安装、WebDAV 使用、目录结构 | 用户可见行为或目录变化 |
| [CHANGELOG.md](CHANGELOG.md) | 逐版本改动、测试、验收、APK / Release 证据 | 每次版本收尾 |
| `CURRENT_TASK.md` / 单项任务书 | 阶段任务表、当前迭代目标、边界、代码落点、验收标准 | 每轮开发开始与收尾 |
| [docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md) | 全局 UI 设计规范：颜色 / 字号 / 间距 / 圆角 token、通用组件、页面外壳、已验收例外与迁移规则 | UI token、组件默认值或页面视觉规则变化 |
| [docs/Standard/SHARE_CARD_SPEC.md](docs/Standard/SHARE_CARD_SPEC.md) | 练习分享卡画布、版式、背景、预览与保存 / 分享契约 | 分享卡视觉或交互变化 |
| [docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md) | 版本号、dev / 稳定快照、tag 与 GitHub Release 的唯一流程规则 | 版本或发布流程变化 |
| [docs/Standard/BRAND.md](docs/Standard/BRAND.md) | 品牌定位、图标与名称使用、对外物料边界 | 品牌资产或对外物料变化 |
| [docs/archive/0.1.X/UI_UNIFICATION_PLAN.md](docs/archive/0.1.X/UI_UNIFICATION_PLAN.md) | UI v1.1 逐页推广顺序、范围与验收入口（已完成归档，不再维护） | 不再维护 |
| [docs/Standard/RELEASE_CHECKLIST.md](docs/Standard/RELEASE_CHECKLIST.md) | 可复用冒烟、真机约定、测试矩阵、发布门禁 | 发布流程或功能面变化 |
| [TASK.md](TASK.md) | 长期基线、路线、活跃待办、开放风险、构建与发布速查、避坑、文档索引 | 每次发版只改基线 / 待办 / 风险 |
| [docs/archive/GP_IMPORT v2.md](docs/archive/GP_IMPORT%20v2.md) | GP 导入专项方案 v2（已冻结并移入 archive；M16/M17 与音频 A1–A6 已转出） | 不再维护 |
| [docs/archive/GP_IMPORT v3.md](docs/archive/GP_IMPORT%20v3.md) | GP 导入专项方案 v3（M16 装饰音本音、M17 和弦图 golden、M18 双轨二选一、M19 双轨同屏、M20 双轨控制面板；已随 `0.2.5` 发布） | 已冻结，不再维护 |
| [docs/GP_REAL_COVERAGE-0.2.3.md](docs/GP_REAL_COVERAGE-0.2.3.md) | GP 真实样本覆盖审计（M7 四类计数与逐项豁免） | 真实样本或覆盖口径变化 |
| [docs/GP_AUDIO_ISSUES.md](docs/GP_AUDIO_ISSUES.md) | GP 音频问题清单与独立音频版本（A1–A6，待排期；不进 v2/v3） | 音频听感、音色或包络口径变化 |
| [docs/archive/0.2.X/GP_IMPORT-2026-12-03.md](docs/archive/0.2.X/GP_IMPORT-2026-12-03.md) | 首版 GP 导入专项方案（`0.2.3` 已发布，已冻结） | 不再维护 |
| [docs/archive](docs/archive) | 已完成的 `CURRENT_TASK` 与一次性专项记录 | 每次迭代归档 |
| [项目目录结构.txt](项目目录结构.txt) | 目录树速览 | 目录结构变化 |
| [proxy/cloudflare-worker.js](proxy/cloudflare-worker.js) | 自建 WebDAV 代理参考 | WebDAV 通道变化 |

