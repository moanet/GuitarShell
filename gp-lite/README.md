# GP-lite

GuitarShell 的正式乐谱练习模块。`0.2.0` 起从 `lab/gp-lite/` 迁入，`lab/` 只保留后续实验。

## 目录

```text
gp-lite/
├─ engine/
│  ├─ pages/               # 播放器 / 编辑器模板（唯一源）
│  ├─ proto/               # 解析、布局、渲染、和弦、播放调度
│  └─ tests/               # 引擎单元 / 快照测试
├─ bench/                  # V2 / V3 验收探针
├─ samples/                # .cho / 文本六线谱样谱
├─ songs/                  # first-study 等测试曲
├─ player.html             # 生成物；GitHub Pages 需要，随构建提交
├─ editor.html             # 生成物；GitHub Pages 需要，随构建提交
├─ chordpro.html           # M9 独立预览页，仅本地打开，不参与构建
└─ chordpro-core.js        # ChordPro 解析，构建时嵌入页面
```

历史流水与冻结规划在 `docs/history/gp-lite/`（仅本地参考，不入库）。

## 构建

```text
npm run build:gp-lite
```

生成：

- `gp-lite/player.html`
- `gp-lite/editor.html`

`npm run www` / `npm run apk:dev` / `npm run apk:release` 都会先重建 GP-lite，再把 `player.html` / `editor.html` 复制到 `www/gp-lite/`。不要手改生成物；改 `engine/pages/*.template.html` 和 `engine/proto/*` 后重新构建。生成后的两页必须提交，GitHub Pages 直接发布仓库根目录，缺页会导致 `/gp-lite/player.html` 404。

## 探针

```text
node "gp-lite/bench/probe-v4-02.mjs"
node "gp-lite/bench/probe-v4-01.mjs"
node "gp-lite/bench/probe-v3-06.mjs"
node "gp-lite/bench/probe-v3-05.mjs"
node "gp-lite/bench/probe-v3-04.mjs"
node "gp-lite/bench/probe-v3-03.mjs"
node "gp-lite/bench/probe-v3-02c.mjs"
node "gp-lite/bench/probe-v3-02b.mjs"
node "gp-lite/bench/probe-v3-01a.mjs"
node "gp-lite/bench/probe-v3-01.mjs"
node "gp-lite/bench/probe-v2-04.mjs"
node "gp-lite/bench/probe-v2-03.mjs"
node "gp-lite/bench/probe-v2-02.mjs"
node "gp-lite/bench/probe-v2-01a.mjs"
node "gp-lite/bench/probe-v2-01.mjs"
node "gp-lite/bench/probe-v2-00.mjs"
```

截图输出到 `gp-lite/bench/`，已被 `.gitignore` 忽略。

## App 入口

- 书架中的 `.gtm` / `.cho` 卡片直接进入 `gp-lite/player.html?draft=1`；
- 书架卡片直接进入练习页，不再显示「源码 / 原谱」二级按钮；
- 手机 App 只读，保存只限桌面 / Web 编辑页；
- Android 返回键优先返回 WebView 上一页。
