# CURRENT_TASK — 0.1.30 dev：M9 ChordPro 只读弹唱谱

> 状态：已归档（2026-11-30，用户浏览器复核通过）。M8 已由用户验收并归档；本轮在独立实验页解析最小 ChordPro 子集，做只读和弦 + 歌词预览，不改播放器、不改 M8 编辑器、不接 App。
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)；发布清单：[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)。
> 上游实验计划：`docs/Sheet Music Engine/lab/gp-lite-plan.md`（本地实验区，gitignored）。
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.30-dev-m8-text-tab-import.md](docs/archive/CURRENT_TASK-0.1.30-dev-m8-text-tab-import.md)。

## 1. 一句话

新增 `lab/gp-lite/chordpro.html`：粘贴或打开 ChordPro 文本，解析最小子集，在右侧渲染只读的“和弦在上、歌词在下”弹唱谱，先解决“现成和弦谱能带进来、能看”。

## 2. 边界

| 项 | 结论 |
| --- | --- |
| 目标 | ChordPro 文本 → 只读弹唱谱预览；不做 `.gtm` 转换、不做播放 |
| 入口 | `lab/gp-lite/chordpro.html` 独立实验页；M8 编辑器和播放页本轮不改 |
| 输入 | `{title:}` / `{t:}`、`{tempo:}`、`{key:}`、`{capo:}`、`{comment:}`、`{start_of_*}`；行内 `[C]` 和弦；纯和弦行；普通歌词行 |
| 输出 | 只读预览：标题 / 速度 / 调性 / 变调夹、段落标签、和弦行 + 歌词行、纯和弦行；不保存文件 |
| 解析 | 最小 ChordPro 子集；未知指令忽略；不展开 `{define}`、不解析 tab 块、不做移调 |
| 分支 | 继续在 `dev` 累积；`main` 不动；不升版本号，不发 Release |
| 不做 | 自动伴奏、播放 / 节拍器、Guitar Pro / MusicXML / PDF / 图片识别、曲库、App 入口、编辑和弦、WYSIWYG |

## 3. 输入规则

### 3.1 元信息

- `{title: ...}` 或 `{t: ...}` → 标题；缺省用“未命名弹唱谱”；
- `{tempo: ...}` → 速度，40–220，缺省 84；
- `{key: ...}` → 调性，可选；
- `{capo: ...}` → 变调夹，可选；
- `{comment: ...}` 或 `{c: ...}` → 注释行；
- `{start_of_verse}` / `{soc}` / `{start_of_chorus}` / `{start_of_bridge}` → 段落标签；也接受 `{section: ...}`；
- 其他 `{...}` 指令忽略，不进入正文。

### 3.2 正文

- 含 `[C]` / `[Am7]` 的行：按 `[` `]` 拆分，和弦显示在对应歌词片段上方；
- 不含方括号、但整行只由和弦名 / 分隔符组成的行：按纯和弦行显示；
- 其他非空行：按普通歌词行显示；
- 空行保留为段落间距；
- 本轮不处理 `{start_of_tab}` 内的六线块，遇到时按普通文本显示或忽略，不报错。

### 3.3 明确的提示

- 没有任何可显示正文：提示“没有可显示的 ChordPro 正文”；
- 方括号未闭合：提示第几行“`[` 缺少闭合 `]`”，不渲染该行；
- 没有找到和弦：仍显示歌词，但提示“没有识别到和弦，检查 [C] 写法”。

## 4. 交互

- 顶部：标题、状态、打开 `.cho` / `.chordpro` / `.txt`、示例选择、清空；
- 左侧文本域可直接粘贴，220 ms debounce 自动预览；右侧只读；
- “示例”内置 3 份：4 小节短句、8 小节带副歌、8 小节高密度和弦；
- 预览显示标题、BPM、调性、Capo、段落、和弦 / 歌词；
- 390 宽单列，900 宽双栏；窄屏不横向溢出；
- 不写入 localStorage，不覆盖任何文件。

## 5. 验收

### 5.1 功能

- [x] 3 份示例都能解析并显示，0 个解析错误；
- [x] 行内和弦显示在对应歌词片段上方；
- [x] 纯和弦行、段落标签、注释、空行正确显示；
- [x] `{title:}` / `{tempo:}` / `{key:}` / `{capo:}` 进入头部；
- [x] 方括号未闭合有明确提示；
- [x] 没有和弦时仍显示歌词并提示。

### 5.2 回归

- [x] 390 / 900 宽不横向溢出；
- [x] 打开文件、示例切换、清空可用；
- [x] 浏览器控制台无未捕获错误；
- [x] `npm run check` 通过。

### 5.3 不做

- [x] 不修改 `player.html`、`editor.html`、正式 App；
- [x] 不新增 `.gtm` 语法；
- [x] 不接曲库 / 不保存 / 不播放。

## 6. 交付物

- `lab/gp-lite/chordpro.html`：独立只读弹唱谱实验页（自包含，file:// 可开）；
- `lab/gp-lite/samples/chordpro-*.cho`：3 份测试样谱；
- `lab/gp-lite/samples/README.md`：样谱索引、手动回归与多段六线谱说明；
- 浏览器探针与 390 / 900 截图（本地实验区，已复制到 `docs/Sheet Music Engine/lab/shots/`）；
- `CHANGELOG.md` 的 Dev 实验段补一条 M9 说明。

## 7. 自动化证据

- 解析校验：`validate-chordpro.mjs` 通过，3 份样谱 0 issue；行内和弦、纯和弦行、段落、注释、元信息、缺闭合与无和弦提示符合预期。
- 浏览器探针：`probe-m9.mjs` 通过；390 / 900 各验证默认样谱、主副歌、高密度、段落标签、纯和弦行与横向溢出；另验证缺闭合、无和弦提示、控制台无未捕获错误。
- 截图：`m9-chordpro-390.png`、`m9-chordpro-900.png` 及主副歌 / 高密度共 6 张。
- `npm run check`：`v0.1.30，42 个 JS 文件，SW 缓存与版本一致。`
- 用户复核：2026-11-30 浏览器确认三份样谱与交互无误，同意验收。

## 8. 下一步

- 用户已复核通过，M9 归档；
- 下一轮再评估是否接回 M8 编辑器 / 播放页；
- 本轮不升版本号，不碰正式入口。
