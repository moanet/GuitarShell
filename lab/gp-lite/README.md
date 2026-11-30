# GP-lite

GuitarShell 的 GP-lite 乐谱引擎实验区。**2026-11-30 起，这里是唯一开发位置。**

`docs/Sheet Music Engine/` 已冻结，只作历史归档，不再改代码、不再跑新实验。

## 目录

```text
lab/gp-lite/
├─ engine/
│  ├─ pages/               # 播放器 / 编辑器模板（唯一源）
│  ├─ proto/               # 解析、布局、渲染、和弦、播放调度
│  └─ tests/               # 引擎单元 / 快照测试
├─ bench/                  # V2 / V3 验收探针
├─ samples/                # .cho / 文本六线谱样谱
├─ songs/                  # first-study 等测试曲
├─ player.html             # 生成物，不提交
├─ editor.html             # 生成物，不提交
├─ chordpro.html
├─ chordpro-core.js
└─ gp-lite-plan.md
```

## 构建

```text
npm run build:gp-lite
```

生成：

- `lab/gp-lite/player.html`
- `lab/gp-lite/editor.html`

不要手改生成物；改 `engine/pages/*.template.html` 和 `engine/proto/*` 后重新构建。

## 探针

```text
node "lab/gp-lite/bench/probe-v3-02b.mjs"
node "lab/gp-lite/bench/probe-v3-01a.mjs"
node "lab/gp-lite/bench/probe-v3-01.mjs"
node "lab/gp-lite/bench/probe-v2-04.mjs"
node "lab/gp-lite/bench/probe-v2-03.mjs"
node "lab/gp-lite/bench/probe-v2-02.mjs"
node "lab/gp-lite/bench/probe-v2-01.mjs"
node "lab/gp-lite/bench/probe-v2-01a.mjs"
node "lab/gp-lite/bench/probe-v2-00.mjs"
```

## App dev

`npm run apk:dev` / `npm run www` 在 dev 构建时会先构建 GP-lite，再把 `player.html` 和 `editor.html` 复制到 `www/lab/gp-lite/`。

入口仍是 `./lab/gp-lite/player.html`。
