# 浏览器回归脚本

这些脚本通过 Chrome / Edge 的 CDP 接口执行真实交互，不是单元测试。

## 依赖

```bash
pip install websocket-client
```

## 运行

在仓库根目录：

```bash
python tests/browser/gs_015.py
python tests/browser/gs_016.py
python tests/browser/gs_018.py
python tests/browser/gs_019.py
python tests/browser/gs_020.py
python tests/browser/gs_021.py
python tests/browser/gs_022.py
python tests/browser/gs_023.py
python tests/browser/gs_024.py
python tests/browser/gs_025.py
python tests/browser/gs_026.py
python tests/browser/gs_027.py
python tests/browser/gs_028.py
python tests/browser/gs_029.py
python tests/browser/gs_030.py
python tests/browser/gs_031.py
python tests/browser/gs_032.py
python tests/browser/gs_033.py
```

脚本会：

- 自动探测 Edge / Chrome；也可用 `GS_BROWSER` 指定路径。
- 本地静态服务没起时自动启动 `http.server 8123`，结束后清理。
- 使用独立临时浏览器 profile，不碰日常浏览器数据。
- **临时产物根目录**由 `_tmp.py` 统一决定：Windows 上落 `D:\guitarshell-tmp\browser`（独立 profile 与截图都在这里，放在用户配置文件外——登录时 Windows 要枚举配置文件内容，`%TEMP%` 里堆几千文件会直接拖慢欢迎界面）；其它平台（含 CI 的 Linux runner）与 D 盘不可用时回退系统临时目录。需要临时改道用 `GS_TMP_ROOT=<目录>`。脚本里不要再用 `tempfile.gettempdir()` 直接拼路径。

可选环境变量：

- `GS_BROWSER`：浏览器可执行文件路径。
- `GS_BASE_URL`：默认 `http://127.0.0.1:8123/`。
- `GS_CDP_PORT`：`gs_015.py` 默认 `9351`，`gs_016.py` 默认 `9352`，`gs_018.py` 默认 `9353`，`gs_019.py` 默认 `9354`，`gs_020.py` 默认 `9355`，`gs_021.py` 默认 `9356`，`gs_022.py` 默认 `9357`，`gs_023.py` 默认 `9395`，`gs_024.py` 默认 `9367`，`gs_025.py` 默认 `9368`，`gs_026.py` 默认 `9369`，`gs_027.py` 默认 `9371`，`gs_028.py` 默认 `9372`，`gs_029.py` 默认 `9398`，`gs_030.py` 默认 `9410`，`gs_031.py` 默认 `9411`，`gs_032.py` 默认 `9412`，`gs_033.py` 默认 `9413`。
- `GS_WIDTH`：`gs_016.py` / `gs_018.py` / `gs_019.py` / `gs_020.py` / `gs_022.py` / `gs_023.py` / `gs_024.py` / `gs_025.py` / `gs_026.py` / `gs_027.py` / `gs_028.py` / `gs_029.py` / `gs_030.py` / `gs_031.py` / `gs_032.py` / `gs_033.py` 视口宽度；`gs_022.py` / `gs_023.py` / `gs_024.py` / `gs_025.py` / `gs_026.py` / `gs_027.py` / `gs_028.py` / `gs_029.py` / `gs_030.py` / `gs_031.py` / `gs_032.py` / `gs_033.py` 默认 `360`，其余（`gs_016` / `gs_018` / `gs_019` / `gs_020`）默认 `320`；可复跑另一宽度。
- `GS_THEME`：`gs_020.py` / `gs_024.py` / `gs_025.py` / `gs_026.py` / `gs_028.py` / `gs_029.py` / `gs_030.py` / `gs_033.py`，`deep`（默认）或 `light`，用于检查两套主题下的设置卡片 / 书架 / BPM 圆盘 / 调音设置 / 练习记录 / 阅读器 / 全局外壳 / 弹层键盘可达性。

## 回归范围

小修小补按“四抽一”处理：文案、间距、单组件局部样式、无原生壳 / 手势 / 数据变更的小修，不再跑 `360/320 × 深/浅` 全矩阵，固定只抽一组：

```bash
GS_WIDTH=360 GS_HEIGHT=900 GS_THEME=deep python tests/browser/gs_028.py
```

- 只有触及 320/360 布局断点、主题 token、原生壳、手势、数据 / 同步，或单组失败时，才升级到两组或全矩阵。
- 正式发版前仍按 [TASK.md](../../TASK.md) 的发布门禁跑 3 个冒烟或全矩阵。

## CI 分层（2026-12-26 起）

`.github/workflows/ci.yml` 分两层，口径统一 `GS_WIDTH=360 GS_HEIGHT=900 GS_THEME=deep`：

- **PR 快速层** `browser-smoke`：只跑 `gs_028 / gs_030 / gs_032` 三支，约 1 分钟给结论；`workflow_dispatch` 手动触发时也跑。
- **全量层** `browser-full`：`strategy.matrix` 覆盖 `gs_015 / 016 / 018 / 019 / 020 / 021 / 022 / 023 / 024 / 025 / 026 / 027 / 028 / 029 / 030 / 031 / 032 / 033` 共 18 支，`fail-fast: false`，每支独立 job、独立日志与 exit code，单支失败不影响其它；触发为 push 到 `main` / `dev` 与手动。
- artifact 按脚本上传：`browser-<script>-logs`（含完整 log 与 `/tmp/gs_*.png` 截图）；冒烟层仍为 `browser-smoke-logs`。

收敛结论（2026-12-26 本地审计）：17 支全部可绿，没有需要标 `legacy` 的历史快照，故全量层直接覆盖全集。审计中修掉的三处旧期望：

- `gs_015`：`cloud.failure` 由字符串改为对象（s7 分档改造）→ 改取 `title:reason`；toast / 恢复提示改用 `startswith` 匹配，不再钉死旧文案（「上传失败，可点重试」「已从云端恢复 0 份乐谱、0 条练习」已分别带上原因与计划数）。
- `gs_019`：书架卡片名已去扩展名 → `native-1` / `native-2` 前缀匹配。
- `gs_024`：排序菜单由 3 项变 4 项（新增「最近阅读」）→ 断言改为 `>= 3`。

`legacy` 规则（留给以后）：脚本只守旧版快照、且已无现行 UI 可守时，在文件头加 `# legacy: <失效版本> 起失效，由 <接管脚本> 覆盖` 并从 `browser-full` 的 matrix 里移除，**文件保留不删**。


## 当前覆盖

`gs_015.py`：

- 批量标签弹窗打开不自动聚焦、点快捷标签不回焦输入框。
- 云同步超时配置为上传 60s / 下载 30s / 元信息 12s。
- 挂起请求可取消，取消后胶囊消失、按钮恢复。
- 网络失败显示失败胶囊与“重试”，重试成功后恢复。
- 云同步底部按钮仍为“返回”。
- 同步进行中派发 `gs-cloud-exit-request`，弹出“云同步仍在进行”确认；点“继续同步”后弹窗关闭且任务仍在运行。

`gs_016.py`：

- 用 `fixtures/split-source.pdf` 建一张 3 页卡，从当前第 2 页打开拆分。
- 校验页段输入：0、超出总页仍禁用“建卡”；起始页大于结束页会自动纠正。
- 打开拆分后显示起止页 `P2` 缩略图，canvas 渲染成功、加载态隐藏、卡片在视口内。
- 点缩略图打开页码选择器，校验标题、当前阅读页按钮、页码数量、选中值与网格无溢出。
- 选择起始页 3 得到 `3–3`，选择结束页 1 得到 `1–1`；反向输入 `3 → 2` 自动变 `2–2`。
- 拆 2–3 页生成独立 PDF，新卡 2 页，原卡仍 3 页且标签继承。
- 新卡可重新打开、加书签、保存第 2 页进度。
- 图片卡不显示拆分按钮；损坏 PDF 拆分报错且不写记录。
- 320 / 360 宽拆分弹窗不横向溢出，按钮可点。

`gs_018.py`：

- 造一张 3 页 PDF 并打开阅读页，采样 5 个工具栏按钮：同排、同高 46、320 宽均宽 54 / 360 宽均宽 62，文案为「返回 / 打卡 / 存进度 / 书签 / 拆分」。
- 合成双指 `touchstart` / `touchmove` / `touchend`：距离 120→220，缩放值约 1.83，`scrollLeft/scrollTop` 随双指中点调整。
- 记录练习弹窗无改动时点遮罩直接关闭；有改动时先弹「放弃本次记录？」；点「继续编辑」保留弹窗与输入。
- 确认框没有详情时 `#dlgDetails` 计算样式为 `none`，不残留空白横框。
- 书签面板打开后派发 `gs-back-request`，只关面板，层级深度从 2 回到 1。
- 拆分弹窗 + 页码选择器两级返回：第一次只关 picker，第二次关拆分弹窗。
- 阅读页切到节拍器时原生层级归 0、阅读状态保留；切回乐谱恢复为 1。
- 阅读页返回书架、管理模式返回退出多选，两者层级深度均回到 0。
- 导入面板打开时点节拍器 Tab 不切页；真实触摸落在搜索框坐标时只关面板，搜索框不聚焦、不进入下层控件。
- 320 / 360 宽均通过；脚本最后重开阅读页并截图，便于人工复核工具栏。

`gs_019.py`：

- Web 模式无原生插件时，导入面板点「从相册选择」触发隐藏 input 回退，不报错。
- 伪造 21 个图片 File 走 Web input：只导入前 20 张，toast 追加「一次最多 20 张，已取前 20 张」。
- mock 原生 `GalleryPicker` 返回 `PICK_CANCELLED`：静默关闭面板、不新增卡片、不显示失败。
- mock 原生返回两个缓存路径，经 `convertFileSrc` + `fetch` 转成 File，复用 `handleFiles` 新增两张卡。
- 直接验证服务层：返回 `File`、MIME / 大小正确、无 base64 字段、失败计数递增、`limit` 夹在 20。
- 320 / 360 宽均通过；截图用于人工复核书架导入结果。

`gs_020.py`：

- 打开节拍器设置，校验 5 张卡片顺序：基础节奏 / 重音与反馈 / 高级练习 / 节奏型 / 音频跟练与测速。
- 拍号快捷格 8 个，不含 `8/8`，`4/4` 高亮；自定义输入 `8/8` 仍可应用。
- 11 个细分按钮都有短标签 + 小字说明，`四分` / `十·休3` 的 `title` 为完整说明。
- 定时快捷档 6 个排成一行，默认 15 高亮；先勾选倒计时后点 `10`，输入框同步；手输 `7` 后无快捷片高亮。
- 闪光条 / 震动反馈归属“重音与反馈”，定时档归属“高级练习”，音频标题为“音频跟练与测速”。
- 滚到底部后关闭再打开设置，内容回到顶部。
- 设置弹层头部无 X；关闭改用底部“完成”。
- 320 / 360、深色 / 浅色均通过；无横向溢出，并输出顶部 / 定时卡 / 底部截图。

`gs_021.py`：

- 直接调用 `js/services/storage/webdav.js`，mock `fetch` 记录请求序列。
- 正常上传必须是 `PUT .uploading → PROPFIND 校验 → DELETE 正式文件 → MOVE 正式文件`，`Destination` 指向正式路径、`Overwrite: F`。
- PROPFIND 返回的大小与 PUT 字节数不一致时，只删除临时文件，不碰正式文件。
- MOVE 返回 409 或被 CORS 预检拦截（fetch TypeError）时，回退为 `PUT 正式文件 → PROPFIND 校验 → DELETE .uploading`，上传成功。
- MOVE 失败且回退 PUT 失败时，保留临时文件，错误提示包含“临时文件已保留”。
- 正式文件 GET 404 时，下载回退读取 `.uploading`；正式文件是半截 JSON 时，也改用完整的 `.uploading`；两者都不存在时报“云端没有找到备份文件”。
- 首个自定义端点 503 时自动换到本地端点，后续请求全部锁在该端点，避免跨端点替换。

`gs_022.py`：

- 清库并显式切回乐谱页，导入 `.txt` / `.md` / `.cho`，书架分别显示 `TXT` / `MD` / `CHO`，无横向溢出。
- 书架多条目：卡片高度至少 140px；克隆到 20+ 张后 `shelfView.scrollHeight > clientHeight`，设置 `scrollTop` 能滚动，确认 CSS Grid 不会把卡片压扁。
- 打开 ChordPro 文本谱：标题、段落、和弦 token、纯和弦行渲染正确；文本模式隐藏书签与拆分，末行不溢出。
- 滚动到 58% 后当前行高亮切换；保存进度、返回、重开后点进度条恢复到约 58%。
- 导入 PDF 后等待封面生成：卡片有封面、图片解码完成、宽 320，meta 为 `PDF · 3 页`。
- 超长文件名（253 字符）+ 无 `.pdf` 后缀 + `application/octet-stream` 的 PDF，靠 `%PDF-` 文件头识别并导入为 `PDF · 3 页`。
- 禅定锁屏：遮罩背景透明且 `pointer-events:none`，工具栏 `display:none`、不再占位，缩放 / mini 节拍器 / 相邻谱翻页热区隐藏；`viewer` 为 `overflow:hidden` / `touch-action:none`；初始解锁条不显示，轻点阅读区后浮出。
- 禅定下派发 `wheel` 事件，`scrollTop` 前后不变；解锁条短按 1 秒仍锁，长按 1.7 秒解锁；返回键被层级栈吞掉。
- 桌面键盘：PageDown 滚动、`+` 缩放、`F` 全屏、Esc 先退全屏、Space 切节拍器、`L` 短按锁屏；锁定时 `PageDown` / `+` / `Space` / `Esc` 被拦截，长按 `L` 1.2 秒仍锁、1.7 秒解锁。
- IndexedDB 为 v4，stores 为 `assets/logs/scores`；返回书架 320 / 360 均无溢出。

`gs_023.py`：

- 清库后用 1×1 PNG 造两张图片谱：A 带 `coverAssetId`、B 只留一条孤儿封面；核对「曲谱文件」「封面缓存」等于 Blob 大小之和。
- 打开设置读三格文案；「清理封面缓存」弹确认后，cover 资产归零、指针置空、乐谱仍 2 张、封面文案变 `0 B`。
- 重新载入书架触发封面重建，再插入一条 `scoreId=999999` 孤儿；「清理未引用缓存」只删孤儿，被引用封面保留。
- 写入两条今日练习（25 + 10 分钟、96 / 120 BPM），记录页点「分享卡片」：卡片 1080×1920（9:16）、默认无曲名、今日分钟 35；60 条格言全部参与抽取、同日稳定，且都能在 26px / 860 宽下单行放下；页脚题记常驻且句尾不带 `。`/`.`，曲名开关只改变曲名区域、不改页脚；全程 `fetch` 计数为 0。
- 6 套背景：默认 `walnut`；色板 6 个、直径 28px；逐套点击后 `dataset.background` 正确且画面 hash 互异；切到 `felt` 写入 `localStorage gs_share_bg`，关闭再打开仍为 `felt`；6 套主文字 / 弱化文字 / 强调色对比度均在阈值以上。
- 分享卡字号 D2：顶部 logo 64、品牌 40、日期 38；正文标签 50、统计值 72、主练名 74、题记 40；统计块 x=650，题记最大宽 860。
- 预览框无深色描边与深色打底，画布 `object-fit: fill` 且与预览框等宽高；浅色背景边缘不得露黑边或暗缝。
- 底栏：没有取消按钮；网页保存按钮「保存图片」、原生「保存到相册」，主次按钮 `flex 2:1`；网页分享按钮按 `navigator.canShare({ files })` 显隐；点保存触发下载，成功后预览不关闭、toast「图片已下载」、按钮恢复可点。
- 原生 UI：mock `Capacitor.Plugins.ShareCard` 后重开预览，确认保存/分享按钮可见；保存中「正在保存…」、分享中「正在打开…」，两按钮与曲名开关互斥；保存成功 toast「已保存到相册」、失败 toast「保存失败：…」且预览保持打开可重试；分享成功 toast「已打开系统分享」，预览均不自动关闭。
- 原生服务分支：确认 `saveShareCard` 走 `saveToGallery` 且收到 PNG dataUrl，`shareShareCard` 走 `share`。
- 360 / 320 均 156/156 通过。

`gs_024.py`：

- 书架清库后导入一份 TXT；导入按钮为 36×36 纯图标、`aria-label=导入乐谱`，文件夹按钮在 640 以下隐藏。
- 搜索占位为 `搜谱名 / 标签 / 拼音`；360 / 320 搜索行均无横向溢出，搜索框与排序下拉不压盖；搜索过滤和清空仍生效。
- U2 书架规格：页面边距 12，搜索框 / 排序 / 管理按钮均为 44 高；标签 chip 为 32 高扁条胶囊（13px、两端全弧，透明 ::before 把触控热区外扩至约 44，与管理钮中心对齐）；卡片 14 圆角 / 12 内边距，封面 8 圆角，标题 14、辅助 11，网格间距 12。
- 支持 `GS_WIDTH=320` 与 `GS_THEME=light`；四组组合均通过。
- 书架卡片编辑、封面格式占位、顶部设置的图标均为 SVG；设置、节拍器、调音器、练习记录的分区 / 按钮图标齐全。
- 节拍器与调音器设置均无右上角 X，底部都有“完成”；遍历主文档与所有 shadow root 的可见文本，确认不含 `Extended_Pictographic`。
- 运行期无异常；截图保存到 `%TEMP%\gs_024_<width>_<theme>_*.png`。

`gs_025.py`：

- 点击节拍器后按 30 / 60 / 90 / 120 / 150 / 180 / 250 的锚点角度派发指针事件，读数与目标误差 ≤ 1 BPM。
- 120 在圆盘顶部中心；90–150 弧长是 30–60 的 3.35 倍，60–180 覆盖 270° 的 74.8%。
- 沿 135° → 405° 每 5° 采样，BPM 单调递增，首尾为 30 / 250，无空洞或回跳。
- 中心输入、`− / +` 步进仍按 1 BPM 工作；环外标签有实际像素，320 / 360 无横向溢出。
- 支持 `GS_THEME=light` 重载后检查浅色画布；截图保存到 `%TEMP%\gs_025_<width>_dial_*.png`。

`gs_026.py`：

- 调音器默认状态条常驻「标准调弦」；A4 为 440 时状态条不显示，442 时显示「A4 442」并可恢复。
- 六根弦音名与弦位序号 `6–1` 齐全，主按钮文案为「开始调音」，旧的单独「标准音」按钮不存在。
- U1 主界面规格：Hz 读数 20/600 + 单位 11，弦位按钮 44 高 / 14 圆角，序号与音分微标签 10，设置按钮 14/700，A4 状态 14，320 下主按钮仍不小于 140。
- 五个预设与自定义入口在「调音设置」二级面板；切换 Drop D 后音名与 localStorage 同步，A4 偏离只在状态条提示。
- 调音设置头部无 X，底部“完成”高 46；关闭用 `settingsDone`，音高选择器仍保留 X。
- 点第 1 弦会选中 `slot 5` 并进入试听，不依赖「调准提示音」开关；自定义六根重复 E2 仍按 slot 建目标、可持久化。
- 返回键先退自定义调弦编辑、再关「调音设置」，不退出应用；遮罩外点使用统一 pointer 判定。
- 支持 `GS_WIDTH=320` 与 `GS_THEME=light`；截图保存到 `%TEMP%\gs_026_<width>_<theme>_*.png`。

`gs_027.py`：

- 全局设置抽屉五张卡顺序固定为「外观 / 数据与备份 / 云同步 / 存储与缓存 / 关于」；标题图标盒 24×24、标题 13px、图标与标题间距 8、单行不换行，折叠行高 40（关于 36），折叠行均为整行按钮并带 `aria-controls`。
- 外观卡折叠行显示当前主题短名（跟随 / 浅色 / 深色）＋缩小双色胶囊；展开为纵向自定义下拉，四项「跟随系统 / 浅色模式 / 深色模式 / 其他外观（置灰不可点）」，每项前双色胶囊、选中项右侧勾；切到浅色 / 深色 / 跟随系统后摘要、胶囊、说明、选中态与 `gs_theme` 持久化同步，浅色下动作按钮边框可见，置灰项点击无效。
- 折叠卡单开互斥：展开数据卡时外观自动收起、展开存储时数据自动收起；数据摘要为「N 份乐谱 · N 条练习」且不省略，动作行高 40 等分，清空为 30 高文本按钮，Android 备份路径提示 `Download/GuitarShell`。
- 关于卡不折叠：隐私承诺固定三项「无账号 / 本地优先 / 默认不上传」单行排列、两条 1px 细线分隔，保留 GitHub 入口，不再展示开发者构建信息。
- 抽屉无横向溢出，折叠后内容不超过一屏、关于卡完整可见，运行期无异常；默认 360 宽，可 `GS_WIDTH=320` 复跑。

`gs_028.py`：

- 清库写入 6 条练习并改写 `createdAt`（3 条今天、2 条 10 天前、1 条 40 天前），切到记录页；趋势置顶，记录练习与列表是两个独立块且相邻，首屏至少 3 条完整记录，无横向溢出。
- U3 记录页规格：输入框 44、主按钮 46，表单标题 14、摘要 11、统计标签 11 / 数值 14、日志标题 14、详情 11，删除 / 分享 / 分段按钮均 44 高；筛选触发条 30 高，热区补到 44。
- 时间筛选改为应用内浮层：不使用原生 `select`；浮层 132 宽、14 圆角、应用表面色、`0 10px 30px` 阴影，三行选项各 44 高；点外部、Escape 关闭；全部 / 近7天 / 近30天计数为 `范围内 / 全部`，写 `gs_log_filter`，重新挂载组件后仍保留；累计统计与趋势不随筛选变化。
- 单条记录只保留删除，卡片正文不可点、不进入内联编辑、不写库；删除后筛选状态与计数保持。
- 折叠摘要显示今日次数与分钟；展开 / 收起不清空草稿；趋势独立展开，近 7 天 / 近 12 月切换与摘要更新。
- 默认单组 `360×900 / deep`；需要边界复核时再跑 `GS_WIDTH=320` 或 `GS_THEME=light`。截图保存到 `%TEMP%\gs_028_<width>_<theme>_*.png`，包含 `collapsed` / `filter` / `expanded` / `trend`。

`gs_029.py`：

- 清库导入一份 TXT 进入阅读态；顶栏 `#readerToolbar` 为返回 / 谱名 / 更多三段，高 44、左右内边距 8，图标钮视觉 40、用 `::after` 补到 44 热区，纯图标无文字标签。
- 原五段动作收进默认隐藏的 `#readerMore` 下拉菜单：菜单行高 42、圆角 9、图标 18、标签 13；按谱型显隐——TXT 仅「打卡 / 存进度」两项，非文本加书签，PDF 再加拆分，GP-lite 谱加播放；校验展开（`aria-expanded`）、贴合右对齐、再点收起闭环。
- 浮动操作组为 3 个（放大 / 缩小 / 禅定锁，进入阅读器即全屏、无独立全屏钮）；翻页、缩放、迷你节拍器、进度条、Toast 与无异常断言保留。
- 支持 `GS_WIDTH=320` 与 `GS_THEME=light`；截图保存到 `%TEMP%\gs_029_<width>_<theme>_*.png`。

`gs_030.py`：

- U5 全局外壳规格：品牌图标为内联 SVG `.brand-mark`（26×26），头部为单行 `.brand`（实测高约 45＝上下 padding 9＋设置钮 27），头部内不再放 Tab；版本胶囊 23.6 高 / 11px，设置钮视觉 27、`::after` 补约 45 热区。
- 底栏 `.app-tabbar` 四个 Tab（乐谱 / 节拍器 / 调音器 / 记录）：字号 11.5、内容高约 38、普通字重 600 / 选中 800，文案取 `.tab-label`；320 下单行不溢出，Tab 热区 44。
- 版本胶囊、设置钮、Tab、抽屉关闭钮均校验 44 热区；抽屉宽 `80vw` 且 `max-width:360`（360 视口实测 288、320 为 256）、左上圆角 0、标题 20、内容边距 12，折叠行 / 动作行与云同步输入均补 44 热区。
- 全局 Toast 14 圆角；运行期无异常；支持 `GS_WIDTH=320` 与 `GS_THEME=light`，截图保存到 `%TEMP%\gs_030_<width>_<theme>_*.png`。

`gs_031.py`：

- 内置 5 份样谱（GTM / CHO / TXT / PDF / PNG）首次启动播种：顺序、标签、格式、页数、`fileHash` 与封面正确；重复启动不重复插入（`gs-builtin-samples-seeded=done`）。
- 书架 5 张卡片 meta 与「示例」标签、封面加载；PNG 单页全屏、PDF 多页全屏且顶栏高 44、宿主高度等于视口。
- GTM 卡片 meta 为 `GT`、`isGpLiteScore` 识别为真，旧 `.card-source-btn` 已移除（点卡片直接整页跳 `gp-lite/player.html`；该整页跳转的端到端冒烟由 `gs_032.py` 覆盖）。
- 数据层状态机：已播种后删除不补、清播种标记后重现 5 份、播种中断只补缺的 1 份、老用户库非空不塞样谱、备份 5 份与恢复后 5 份名称一致且不重复。
- 默认 360 宽；31 项 check 收集式断言，运行期无异常。

`gs_032.py`：

- 跨页冒烟（补 D6 缺口）：清空首次播种后注入仓库内 `first-study.gtm` / `chordpro-8bars.cho` 两份 fixture，书架卡片主点击走 `openGpLiteDraft`，断言整页跳 `gp-lite/player.html?draft=1`、`scoreId` 与卡片 id 一致、浏览器直跑不带 `app=1` / `v=`。
- 播放页读草稿：localStorage 三键 `gs-gp-lite-source/name/format` 与注入文本 / 文件名 / 格式一致；GTM 进入 `tab` 模式且解析出多小节、CHO 进入 `chordpro` 模式，标题非空。
- 同 target 轮询 `location.href` 与 `window.__m1.state()` 等新文档就绪（导航瞬间执行上下文销毁，用容错探针），`Page.addScriptToEvaluateOnNewDocument` 跨页收集未捕获异常；返回书架后 IndexedDB 持久化、CHO 二次跳转同样通过。
- 默认 360×900；26 项 check 收集式断言，运行期无未捕获脚本异常。

`gs_033.py`（R10）：

- 记录页导出入口：列表头右侧 30×30 纯图标钮（`aria-label=导出练习记录、计划与内容库`），与筛选触发条同高居中、位于其左侧不重叠、不越界。
- 通用弹层键盘可达性：`.box` 为 `role=dialog` / `aria-modal` / `aria-labelledby=dlgTitle`；打开后初始焦点落在「确定」；Tab 从末尾回到首个、Shift+Tab 从首个回到末尾（弹层内闭环）；焦点被踢到 body 后下一次 Tab 拉回弹层。
- Escape 关闭弹层并 resolve `false`，关闭后焦点回到触发按钮（跨 shadowRoot 用穿透取真实焦点）。
- 默认 360×900 / deep，`GS_WIDTH=320 GS_THEME=light` 均已复跑（19/19）；截图保存到 `%TEMP%\gs_033_<width>_<theme>_*.png`。

CI（`.github/workflows/ci.yml`）含两个 job：`static-checks` 在 Node 22 跑 `npm run check`、`npm test`（全部 Node 单测）与 Python `compileall`；`browser-smoke` 在 Ubuntu 无头 Chrome 上以固定 `GS_WIDTH=360 GS_HEIGHT=900 GS_THEME=deep` 串行运行 `gs_028` / `gs_030` / `gs_032`（脚本各自自启 8123 静态服务），失败时可在 artifact `browser-smoke-logs` 查看三条 stdout 日志与 `gs_028` / `gs_030` 截图。其余 Python 单场景脚本（`gs_001`–`gs_027`、`gs_029`、`gs_031` 等）与下文 Node 综合套件仍在本机 / 发版前执行。

## Node 综合 UI 回归（可选）

`scripts/regress-ui-cdp.mjs`（`npm run regress:ui`）是 Node CDP 综合套件，覆盖 360×900 深 / 浅 × 四 Tab + 排序下拉 / 全局设置抽屉 / 调音器设置三弹层，以及 320×720 深 / 浅边界；与上述 Python 单场景脚本互补。它不自启服务，需先在仓库根起 `python -m http.server 8123` 与 `--remote-debugging-port=9422` 的 Edge headless（启动命令、环境变量与跨 shadow 同名 id 等坑见脚本头注释）。
