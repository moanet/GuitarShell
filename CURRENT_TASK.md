# CURRENT_TASK-0.2.8-dev-score-layout

- **状态**：W1–W11 全部完成并推送 dev（`3e1fc05` → `06fc886` → `198ec4a`）；用户明确**不归档**，继续追加细节
- **基线**：`0.2.8` / `versionCode 149`（2026-12-11 已发布）
- **上一档**：[docs/archive/0.2.X/CURRENT_TASK-0.2.7-dev-ui-beams.md](docs/archive/0.2.X/CURRENT_TASK-0.2.7-dev-ui-beams.md)
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节

## 本档目标

两件用户真机报出的问题：扫弦谱一小节被拆成多行（`世外桃源.gp` A 轨 17–57）、从 GP 谱返回主界面时左上角 logo 闪一下（大谱更明显）。配套补一份 16 分样谱与回归口径。目标版本未定，不预占版本号。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| W1 | 扫弦谱行宽重构 | P0 | 废掉「52px/列 估预算 + `anySplit` 全局降级成一小节一行」这套机制，改为按内容算列宽 + 行级装箱 | 一小节不跨行；≤8 列小节每行 ≥2 个；16 列密集小节 1 个/行；列宽 ≥13px、呼吸缝 ≥1.5px；`世外桃源.gp` A 轨 17–57 逐行核对 | **已完成**（引擎测试 188 项全绿；`世外桃源` m17–20 每小节 1 行、无拆段。样张 `w1-H.png`） |
| W2 | 补 16 分样谱 | P1 | 新建 `test-beams-mixed.gtm`，覆盖 16 分连梁、混合密度密排、双附点 | 进引擎测试用例，作为 W1、W3–W5 的共同回归样本 | **已完成**（`gp-lite/songs/test-beams-mixed.gtm` + `gp-lite/engine/tests/sheet-w2-beams-mixed.test.mjs`） |
| W3 | 扫弦箭头几何 | P0 | 起止改由实际发声音符决定（不铺满六线）、贴自己音符 2dp、杆宽 1.2 / 头 7×8 全行统一、重音不加粗、单弦最小跨度兜底 | `世外桃源.gp` A 轨 17–57 与 GTP 对照无明显差异；无退化成小三角的残记号 | **已完成**（起止按实际发声音符、上下各半弦距、贴自己列 2dp、杆 1.2 / 头 7×8 统一、重音不加粗、单弦 1.5 弦距兜底） |
| W4 | 连音线抑制右侧音符 | P1 | 弧保留、被连音符不打印数字、列位仍按 tick 占位；滑音不动 | 17–57 无「数字被弧切开」的残线；小节内节奏不塌 | **已完成**（右侧音符不打印数字，列位仍按 tick 占位，滑音不变） |
| W5 | 技术行（标记上行） | P1 | 按 `TAB_MARKING_SPEC.md` §2 建技术行：`PM`/`sl.`/`h`/`p`/`vib.`/`T`/`AH` 等一律上行，去掉徽章白底 | m20 的闷音不再压线；16 分小节标记不压数字；技术行高度计入系统高度 | **已完成**（新建 `tab-tech-row.js`：PM / sl. / h / p / vib. / AH-NH-PH / 推弦幅度全部上行，谱内只留形状；系统高度按 9dp×行数预留） |
| W6 | 返回时 logo 闪 | P1 | 主界面品牌图标从 192 PNG 改为内联 SVG，深浅两版走 CSS 变量；设置页同名图标不动 | 大谱（`难忘的一天 尾奏solo 新修指法 练习.gp`）返回 3 次不闪，小谱对照不回归 | **已完成**（`index.html` 品牌图标换为内联 SVG，路径直接取自 `docs/icon/icon-gShell-flat-light.svg` 的矢量路径，深浅两套颜色走 `--brand-tile` / `--brand-mark` / `--brand-cream`，切主题只换变量、不换图不重绘；设置页同名图标仍用 PNG） |
| W7 | 回归口径补充 | P2 | 深色主题下 6 个渐变按钮逐一复核；调音器之外 4 个组件真机各打开一次 | 两项写进回归清单并在本轮跑一遍 | **已完成**（`RELEASE_CHECKLIST.md` §4.7 / §5 两项已写；真机已核 3 个渐变按钮 + 节拍器设置面板 / 练习记录 2 个组件。分享卡按钮「无响应」经用户确认为「无今日记录不可分享」，属正常；裁剪确认（自定义分享卡背景）用户确认正常；PDF 拆分报 `pdf-lib.esm.min.js` 动态引入失败已修，用户真机复验通过） |
| W8 | 连音弧被目标品数字压断 | P0 | 勾弦 / 滑音弧的右端要完整可见，不被目标音的数字白底盖住 | `世外桃源.gp` m66 / m68 的 16 分勾弦 2-0，弧尾完整顶到数字边缘 | **已完成**（`06fc886`。弧与滑音线改为 `deferred`、在品数字之后绘制；`x2` 由 `next.x-(halfNext+2.4)` 放宽到 `- (halfNext+0.6)`，`arch` 下限提到 3） |
| W9 | 稀疏长音小节被压成窄条 | P0 | 列数 ≤2 且含长时值的小节独占一行；整小节全音符不画符干（不再看着像四分音符） | `世外桃源.gp` A 轨 m40、m49 各自独占一行、无符干；m39 / m41 仍 16 列一行 | **已完成**（`06fc886`。`tab-layout.js` 新增 `isSparseLongMeasure()`，命中时 `naturalWidthOf()` 直接返回整行宽；`tab-render-svg.js` 新增 `isWholeNoteAttack()`，单列且时值满小节时不画符干） |
| W10 | 装饰音击弦弧挂到前一个音 | P0 | 装饰音 0→2 击弦的短弧只连「装饰音到主音」，`h` 落在两者之间，不得拉长到前一个 0 | `世外桃源.gp` m30 第 4 拍：不出现跨列长弧；`h` 落在装饰音与主音之间 | **已完成**（`06fc886`。`graceCarriesLegato` 命中时改画短弧 `drawGraceSlur(..., { minSpan: 2.5 })`；`tab-tech-row.js` 新增 `graceLeadTicks()` / `itemAt` / `legatoPlacement()`，`h` 实测落 tick 1050 / 1410） |
| W11 | 扫弦箭头被推到左邻列 | P0 | 箭头贴本列数字（方案 1），不再按列中点算法飘到左侧第一个音符上 | 真机 393dp 下 16 列小节箭头均匀交替、逐列贴数字 | **已完成**（`198ec4a`。`drawStrumArrows` 的 `mid` 由列中点改为 `clearOwn + 2.4`；三份黄金快照按新几何重写） |

## 已定口径（用户 2026-12-11 拍板）

1. 扫弦箭头先出一版：`stroke 1.4` / 长 `11` / 宽 `9`，上下一组共用同一 x；同时出 `1.2 / 1.4 / 1.6` 三档样张，看图再定档。
2. 行尾剩余空白**平均摊到小节间隙**（行两端对齐），先按这个试，视觉上跳再改为按比例分配。
3. 16 分密集小节**1 小节/行**，先按这个排，手机上看着太散再改成 1–2 小节/行。
4. 布局断言**可以改，不能删**；`sheet-layout-spacing.test.mjs` 的 3px 呼吸缝判据必须保留等价断言。
5. 列宽不要求跨小节一致：单元格按时间比例、字形宽固定、`13px` 最小宽兜底；同一小节内不同拍的间距本来就不同。

### 追加口径（2026-12-11 下午，看完 A–G 七版样张后逐条拍板）

6. **扫弦箭头不铺满六线**：起止位置由该次扫弦实际发声音符决定，上下各留 0.5 弦距；单弦时最小跨度 1.5 弦距兜底，避免退化成小三角。
7. **箭头贴自己音符 2dp**：轴线 = 列中心 −（数字半宽 + 2 + 头半宽），基线约 9dp；效果是本列距 2dp、与左邻列 ≥6dp。此前的 13dp 写死偏移是「看起来挂在前一个音上」的成因。
8. **箭头规格全行统一**：杆宽 1.2、头 7×8、重音不加粗。0.2.8 的「重音杆 +1.6 / 头 +2」是同一行出现两种粗细的原因，取消。
9. **连音线**：弧保留，被连到的**右侧音符不打印数字**；该音符列位仍按 tick 占位，不压缩间距；滑音（`sl.` + 曲线）保持原样。
10. **技术行**：所有文字 / 缩写类技法标记上移到六线谱顶线上方，谱内只留必须指向弦位的形状。`PM` 表示手掌闷音，`P` 专用于勾弦；揉弦用 `vib.` 文字。位置、堆叠、冲突与优先级规则见 [docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)。

## 技术落点

- `gp-lite/engine/proto/tab-layout.js`：**W1 已落地**——`segCount`/`anySplit`/52px 预算已删除，改为 `measurePadLeft=34` / `measurePadRight=6` / `measureGap=10` / `columnPitch` + `naturalWidthOf()` + `packedLinePlans()`（行级装箱）+ `plansFromPerLine()`；弱起小节按整小节密度给宽（`referenceColumns`）。原 `hasStrumInScore` 铺满宽度逻辑已随拆段一并退场。
- `gp-lite/engine/proto/tab-render-svg.js`：`drawStrumArrows`（约 537–598 行，箭头几何与偏移）、`drawPalmMutes`（约 982 行，带白底徽章、贴在 `staffTop - 6`，需改成技术行纯文字）、`drawVibrato`（约 1254 行，波浪线改文字 `vib.` 上行）、`drawTieTargetNotes` 与 `drawTies`（抑制右侧音符、保留列位）、`drawNotes` 里 `sl.` / `h` / `p` / `AH` 的文字位置统一改走技术行。
- 新增：技术行布局（按系统聚合「列 → 标记列表」，参与 `systemHeight` 计算），落点在 `tab-layout.js` 出系统高度处与 `tab-render-svg.js` 的绘制序之间。
- `index.html:40` 的 `.brand-icon`、`js/services/app/theme.js:70-76` 的 `syncThemeImages`、`js/main.js:123` 的 `pageshow(persisted)`。
- 测试：`sheet-layout-spacing.test.mjs`（改断言不删）、`sheet-s2-beat-grid.test.mjs`、`sheet-s3-beams.test.mjs`；引擎全量用 `node --test gp-lite/engine/tests/*.test.mjs`。
- **2026-12-11 补记（打包链路）**：`build-player.mjs` / `build-editor.mjs` 的 `ORDER` 必须包含每个被 `MODULES[...]` 引用的模块。W5 新增的 `tab-tech-row.js` 漏登记，生成出的单文件在顶层解构时拿到 `undefined`，整页脚本中断、谱面停在「正在载入…」（引擎单测发现不了）。已补 `bundle-selftest.test.mjs` 静态断言：引用的模块必须都有定义，且两份单文件都要含技术行模块。
- **2026-12-11 补记（样张宽度）**：谱面样张一律按真机宽度 `393dp` 渲染，不要用 `340`。`340` 时 16 列可用宽不足，`buildColumnAnchors()` 会触发松弛、把首列压到只剩 10dp 间距，箭头看起来「全挤在第一个音上」——这是画布伪影，不是代码问题，曾据此误判一轮。
- **2026-12-11 补记（跨音标记居中 + PDF 路径）**：`tab-tech-row.js` 的 `noteTicksByString()` / `spanPlacement()` 让 `h` / `p` / `sl.` 取「起音与同弦下一个音」的 tick 中点、`sl.in` 取「前一个音与当前音」的中点，同弦无邻音时退回起音 tick；`techMarksForMeasure` 改返回 `{ tick, marks }`。`drawPalmMutes` 的箭头避让从「查本 tick 的箭头」改为「遍历该行所有箭头值」。`js/services/score/pdf-split.js` 的动态 `import` 服务层拆分后少退一级（`js/services/lib/` 不存在），已改 `../../lib/pdf-lib.esm.min.js`。

## 边界

- **发布硬门槛（2026-12-11 用户重申，犯错两次后钉死）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测，助手 adb 安装、截图、日志、自动化测试都不算验收。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权，不得推断、不得先发布再补确认。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。

## 待排期（来自 TASK.md 第 4 节）

| ID | 项目 | 说明 |
| --- | --- | --- |
| A0 | 音色库重建 | 木吉他、电吉他、钢琴、电钢四个音色，全部合成 / 物理建模、不做采样包；默认音色定为木吉他。**优先于 A1–A6**，作为听感验收基线 |
| A1 | 推弦音频专项 | 预制推弦、推弦、释放的实际听感 |
| A2 | 揉弦音频专项 | 普通揉弦的深度与速率 |
| A3 | Let Ring 自然衰减 | 延音与衰减包络 |
| A4 | Ghost 弱化听感 | 闷音的力度与音色 |
| A5 | 震音音频专项 | 震音 / 装饰音的实际发声 |
| A6 | 泛音音色专项 | 人工泛音、自然泛音音色（建议 A6 → A5 → A2/A1 → A3/A4） |
| C6 | AI 识谱 | 悬置，未排期 |


## 回归与发布口径

- 小修回归固定先跑 360×900 / deep 一组（四抽一）；本批涉及浅色按钮与谱面几何，补 360 / 390 浅色、横屏、768 / 1280 宽网页。
- 每完成一段立即推 `dev`，不攒批量；提交前 `npm run check` 与 GP 引擎全量测试必须通过。
- 只在你明确要求时出 dev 包；未经你本人真机验收与当轮明确「发布」，不推 `main`、不打 tag、不建 Release。
- 全部完成后归档为 `docs/archive/0.2.X/CURRENT_TASK-0.2.7-dev-ui-beams.md`，再重建空的 `CURRENT_TASK.md`。