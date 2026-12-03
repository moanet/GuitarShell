# CURRENT_TASK — 0.1.30 dev：M8 文本六线谱导入

> 状态：已归档（2026-11-30，用户验收）。浏览器 390 / 900 检查通过；三个测试样谱已保存。M7 已由用户确认并归档。本轮在桌面编辑页增加最小导入入口，不改播放器、解析器语法或 App。
> 起点：`0.1.30` / `versionCode 140`；开发分支：`dev`；稳定分支：`main` 保持不变。
> 版本规则：[docs/VERSIONING.md](docs/VERSIONING.md)；发布清单：[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)。
> 上游实验计划：`docs/Sheet Music Engine/lab/gp-lite-plan.md`（本地实验区，gitignored）。
> 上一轮任务书：[docs/archive/CURRENT_TASK-0.1.30-dev-m7-acceptance.md](docs/archive/CURRENT_TASK-0.1.30-dev-m7-acceptance.md)。

## 1. 一句话

在 `editor.html` 增加“导入文本”按钮：把常见六线谱文本（六行 `e|` / `B|` …，可带一行和弦和 `L:` 歌词）补成合法 `.gtm` 并直接进预览，让真实谱源不用手写整份骨架。

## 2. 边界

| 项 | 结论 |
| --- | --- |
| 目标 | 文本六线谱 → `.gtm` 源码的最小预填；导入后用户在编辑器里继续改 |
| 入口 | `docs/Sheet Music Engine/lab/editor.html` 顶部工具栏新增“导入文本” |
| 输入 | 完整 `.gtm` 原样通过；或六行六线谱 + 可选和弦行 + 可选 `L:` 歌词行 |
| 输出 | 编辑器源码与预览；不自动保存、不直接写入曲库、不改播放页 |
| 解析 | 不新增语法，只补 `# title` / `# tempo` / `# time` / `# syntax` / `# mode` 头和 `@` 和弦前缀 |
| 分支 | 继续在 `dev` 累积；`main` 不动；不升版本号，不发 Release |
| 不做 | ChordPro 转换、Guitar Pro / MusicXML / PDF / 图片识别、粘贴板监听、批量导入、曲库入口 |
| 后续 | ChordPro / 弹唱谱视图另开任务；本轮不顺手扩 |

## 3. 输入规则

### 3.1 完整 `.gtm`

- 源码里已有 `# title=` 且有六线行时，原样放入编辑器，不再加头；
- 如果缺少 `# syntax=tab` 或 `# mode=tab`，只补这两行，不改内容。

### 3.2 文本六线谱

- 必须找到六行以 `e|`、`B|`、`G|`、`D|`、`A|`、`E|` 开头的行；顺序不要求，导入时统一为 `e B G D A E`；
- 六线行前最近一行若不是 `L:`，则视为和弦行：去掉行首 `@`，统一补 `@ ` 前缀；
- 允许一行 `L:` 歌词，放在六线行前；没有则不生成歌词；
- 标题默认“导入练习”，速度默认 84，拍号固定 4/4；标题和速度由弹窗输入；
- 生成结构固定为：

```text
# title=...
# tempo=...
# time=4/4
# syntax=tab
# mode=tab

@ ...
L: ...
e|...
B|...
G|...
D|...
A|...
E|...
```

### 3.3 明确的拒绝

- 找不到六线行：提示“没有找到 e| / B| … 六线谱行”；
- 六线行不足 6 行：提示缺哪几根弦；
- 检测到 `[C]` 形式的 ChordPro 但没有六线行：提示“本轮先支持文本六线谱，ChordPro 下一步再做”，不猜着生成空谱；
- 生成后解析没有小节：留在弹窗里提示，不覆盖当前源码。

## 4. 交互

- 顶部工具栏“打开 .gtm”旁新增“导入文本”；
- 点击打开原生 `<dialog>`：标题、速度、文本域、错误提示、取消 / 导入；
- 文本域自动聚焦，支持直接粘贴；
- 导入成功：关闭弹窗、源码替换、文件名用标题生成、预览立即刷新、状态栏提示；
- 导入失败：弹窗不关闭，错误提示留在弹窗内；
- 取消不修改当前源码。

## 5. 验收

### 5.1 功能

- [x] 打开编辑器，默认样本仍正常预览；
- [x] 完整 `.gtm` 文本导入后内容不被改写；
- [x] 六线谱文本导入后生成 8 小节，预览 0 Error；
- [x] 带和弦行时和弦落在正确小节；
- [x] 带 `L:` 歌词时歌词可见；
- [x] 六线不足、没有六线、ChordPro 输入都有明确提示；
- [x] 取消导入不改变原源码。

### 5.2 回归

- [x] “打开 .gtm”“保存 .gtm”“试听”“恢复样本”仍可用；
- [x] 390 和 900 宽弹窗不溢出；
- [x] 浏览器控制台无未捕获错误；
- [x] `npm run check` 通过。

### 5.3 不做

- [x] 不修改 `player.html`；
- [x] 不修改解析器 / 布局 / 调度器；
- [x] 不新增 `.gtm` 语法；
- [x] 不把导入入口接进正式 App。

## 6. 交付物

- `docs/Sheet Music Engine/lab/editor.html`：导入按钮、弹窗、转换函数（本地实验页，gitignored）；
- 浏览器探针：文本导入、完整 `.gtm` 通过、错误提示、取消、恢复样本回归；
- 截图：`m8-import-dialog-390.png`、`m8-import-preview-390.png`、`m8-import-dialog-900.png`、`m8-import-preview-900.png`（`docs/Sheet Music Engine/lab/shots/`，gitignored）；
- 测试样谱：`lab/gp-lite/samples/test-4bars.gtm`、`test-8bars-lyrics.gtm`、`test-8bars-arpeggio.gtm`，入口与预期见 `lab/gp-lite/samples/README.md`；三份均解析 0 issue；
- `CHANGELOG.md` 的 Dev 实验段补一条导入入口说明。

## 7. 下一步

- 用户已复核并确认导入入口可用；
- 三个测试样谱已保存，后续回归直接复用；
- 下一轮再评估 ChordPro / 弹唱谱视图，不自动扩大本轮边界；
- 本轮不升版本号，不碰正式入口。
