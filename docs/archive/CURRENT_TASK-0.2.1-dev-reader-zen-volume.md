# CURRENT_TASK-0.2.1-dev-reader-zen-volume

> 状态：已归档（2026-12-02）
> 基线：`0.2.1` · `dev` 代码提交 `2f28f59`
> 目标版本：未定，不预占版本号
> 归档路径：`docs/archive/CURRENT_TASK-0.2.1-dev-reader-zen-volume.md`
> 长期路线与未立项 backlog 看 `TASK.md`。

## 阶段任务表

| 顺序 | 任务 | 状态 | 依赖 | 优先级 |
| --- | --- | --- | --- | --- |
| 1 | 禅定顶栏固定与返回策略 | 真机通过 | — | P0 |
| 2 | 音量滑杆焦点环 | 真机通过 | — | P0 |

## 本轮目标

- 禅定进入后顶栏不消失、谱面与内容不发生上移；禅定仍锁住页面操作，Android 系统返回 / 边缘滑动不能退出。
- 音量滑杆点按时不出现系统蓝色焦点框；键盘操作保留可见的暖色焦点反馈。

## 已确认口径

- 禅定的主要目的是防止练琴时误触，不是隐藏所有界面元素。
- 顶栏固定显示返回、标题、更多；标题只做展示，不响应点击。
- 页面返回直接回书架；Android 系统返回与边缘滑动返回在禅定中无效。
- 缩放、迷你节拍器、翻页热区、进度提示继续在禅定中失效。
- 禅定中「更多」按钮保留可见但禁用，只让「返回」可点；退出保持一步，不采用「所有按钮失效、解锁后再返回」。
- 解锁仍通过长按页面底部的「长按 1 秒解锁」完成。
- 音量滑杆的蓝色框来自系统 / WebView，不是主题色；点按与拖动不显示，键盘 focus 用暖色细环。
- GP-lite UI 全量统一、GP 格式导入不在本批；已记录到 `TASK.md` 的未立项 backlog。

## 边界

### 禅定顶栏

- 只改阅读器禅定态的布局与交互，不改普通阅读、全屏、缩放、书签、PDF 拆分、文本高亮。
- 不新增原生全屏 / 沉浸式 API；仍使用 App 内全屏。
- 不让禅定态改变内容容器 padding、单页居中或滚动位置。
- 不恢复旧的 `reader-fullscreen` 返回层，不制造两段式返回。

### 音量滑杆

- 只处理 `.note-volume-range` 的 focus / focus-visible 与触摸高亮外观；不改音量映射、持久化、音符总线或节拍器电平。
- 不移除其他控件的焦点环；不把 PC 键盘可访问性一起删掉。

## 代码落点

- `js/components/sheet-reader.js`：`.zen-active .toolbar`、`.zen-active .content-container`、`.zen-lock`、`setZenLock()`、顶栏按钮状态与返回处理。
- `gp-lite/engine/pages/player.template.html`：`.note-volume-range` 的 `:focus` / `:focus-visible` 与 `-webkit-tap-highlight-color`。
- `gp-lite/player.html`：由模板重新生成，随模板一起提交。
- `tests/browser/gs_022.py`：禅定顶栏可见、内容不位移、页面返回回书架、系统返回无效、更多按钮禁用 / 解锁路径。
- `gp-lite/bench/probe-v4-03.mjs`：音量滑杆点按 / 键盘 focus 对照探针。

## 验收标准

### 禅定顶栏

- 进入禅定前后，顶栏高度、谱面顶部位置、单页居中位置一致，无 44px 或 12px 级别跳动。
- 顶栏在禅定中可见：返回、标题、更多；标题不响应点击。
- 点页面返回直接回书架；Android 系统返回 / 边缘滑动不退出阅读器。
- 缩放、迷你节拍器、翻页热区、进度提示在禅定中不可操作。
- 长按 1 秒解锁后，顶栏和阅读控件恢复，页面位置不跳。
- 360×900 / deep 单组回归通过；如触及单页居中边界，再补 320×900。

### 音量滑杆

- 点按 / 拖动滑杆不出现蓝色框。
- 桌面键盘 Tab 到滑杆时，有暖色 `2px` 焦点环，能看出当前焦点。
- 0 / 50 / 75 / 100 音量映射、持久化、节拍器不受影响，原有探针继续通过。
- 360×900 / deep 单组回归通过。

## 实际结果

### 浏览器

- 2026-12-02：`gs_022` 360×900 与 360×800 通过。禅定中顶栏 `display:flex` / 44px，内容顶、页顶与滚动位置位移均为 0；返回可点、更多禁用（opacity 0.38）、更多菜单无法打开；系统 `gs-back-request` 不退出，页面返回直接回书架。
- 2026-12-02：GP-lite 音量探针 360×900 / deep 通过。点按滑杆 `:focus-visible=false`、`outline-style:none`、`tapHighlight=rgba(0,0,0,0)`；键盘 Tab 聚焦为 `2px solid rgb(58,42,28)` 暖色环；音量映射、持久化与 ChordPro 隐藏逻辑未回归。
- `npm run check` 通过（45 个 JS 文件，SW 缓存与版本一致）。

### 真机

- dev 包 `dist/dev/GuitarShell-dev-20261202-1652-b947351.apk`，`5,015,696` 字节，SHA-256 `50BD2F1BB1D7405F70DEF89015EFE60630CEC62DC513F9CFAF6F6D8F44B58D3B`；`0.2.1-dev.20261202-1652` / `versionCode 142`。
- 首轮：禅定通过；音量滑杆点按仍有不到 1 秒的蓝色框。判断为 Android WebView tap highlight，补 `-webkit-tap-highlight-color: transparent` 及 `:focus:not(:focus-visible)` / `:active:not(:focus-visible)` 的 `outline:none !important`。
- 修复包 `dist/dev/GuitarShell-dev-20261202-1701-2f28f59.apk`，`5,015,741` 字节，SHA-256 `EFE317D19CB70AC3D5714472D277B2B5B7FF9A08DB21D5F80AF3853F2D2757D5`；`0.2.1-dev.20261202-1701` / `versionCode 142`。
- 2026-12-02：用户真机复测通过。禅定顶栏、页面返回、系统边缘返回、更多禁用均符合；GP-lite 音量滑杆点按 / 拖动的蓝色框已消失。

## 后续未立项

- **GP-lite UI 统一（P1/P2）**：等 GP 导入、轨道、音色、播放控制完成后再做；范围包括 token、字号、圆角、间距、控件尺寸、顶栏 / 更多面板 / transport / 编辑器视觉。详见 `TASK.md` backlog。
- **`0.2.3` GP 格式导入专项**：单独立项，先定支持格式、播放能力、导入入口、错误处理、测试样本与降级边界。详见 `TASK.md` backlog。

### `0.2.3` GP 导入待定范围

- 格式：`.gp3` / `.gp4` / `.gp5` / `.gpx` / `.gp` 具体支持到哪几代，是否只读。
- 播放：轨道选择、调弦、速度、拍号、反复、音色、节拍器与循环如何映射；不支持的能力如何降级。
- 入口：书架导入、GP-lite 直接打开、分享打开、编辑器是否接入。
- 失败：损坏文件、超大文件、加密 / 压缩包、未知版本的提示与回退。
- 样本：至少准备多少份真实 GP 文件、覆盖哪些版本与轨道组合。
- 验收：导入成功率、播放正确性、书架 / 备份 / 删除 / 云同步不回归；是否作为独立阶段发版。

## 归档结论

- 两项 P0 均已完成真机验收，未 bump 版本、未 tag、未发新 Release；改动留在 `dev`。
- 最终 dev 包：`dist/dev/GuitarShell-dev-20261202-1701-2f28f59.apk`。
- 代码提交：`b947351`（禅定 + 基础焦点环）、`2f28f59`（Android tap highlight）；文档记录：`0a23bba`、`c8559b0`。
- 本文件已归档；下一轮从 `TASK.md` 的活跃待办 / 未立项 backlog 取任务，讨论确定后再重建 `CURRENT_TASK.md`。
