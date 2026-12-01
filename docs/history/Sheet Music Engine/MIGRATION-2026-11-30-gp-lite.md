# GP-lite 源码迁移说明（2026-11-30）

## 目标

把当前 V2 还在使用的 GP-lite 源码、构建脚本、测试探针、样谱和计划，从 `docs/Sheet Music Engine/lab/` 复制到 `lab/gp-lite/`。

迁移后：

- `lab/gp-lite/` 是 GP-lite 的唯一开发位置；
- `docs/Sheet Music Engine/` 保留原文件，作为历史冻结，不再改代码、不再跑新实验；
- App dev 包的入口仍然是 `lab/gp-lite/player.html`，但改为由新位置的源码构建；
- `player.html` / `editor.html` 是生成物，留在 `lab/gp-lite/` 供本地打开和 APK dev 打包，但不作为源码提交。

## 迁移范围

### 复制到 `lab/gp-lite/`

| 原位置 | 新位置 |
| --- | --- |
| `docs/Sheet Music Engine/lab/engine/pages/player.template.html` | `lab/gp-lite/engine/pages/player.template.html` |
| `docs/Sheet Music Engine/lab/engine/pages/editor.template.html` | `lab/gp-lite/engine/pages/editor.template.html` |
| `docs/Sheet Music Engine/lab/engine/proto/*.js` | `lab/gp-lite/engine/proto/*.js` |
| `docs/Sheet Music Engine/lab/engine/proto/build-player.mjs` | `lab/gp-lite/engine/proto/build-player.mjs` |
| `docs/Sheet Music Engine/lab/engine/proto/build-editor.mjs` | `lab/gp-lite/engine/proto/build-editor.mjs` |
| `docs/Sheet Music Engine/lab/engine/proto/snapshots/*.svg` | `lab/gp-lite/engine/proto/snapshots/*.svg` |
| `docs/Sheet Music Engine/lab/engine/tests/*.mjs` | `lab/gp-lite/engine/tests/*.mjs` |
| `docs/Sheet Music Engine/lab/songs/*.gtm` | `lab/gp-lite/songs/*.gtm` |
| `docs/Sheet Music Engine/lab/bench/probe-v2-*.mjs` | `lab/gp-lite/bench/probe-v2-*.mjs` |
| `docs/Sheet Music Engine/lab/gp-lite-plan.md` | `lab/gp-lite/gp-lite-plan.md` |

已有的 `lab/gp-lite/chordpro-core.js`、`lab/gp-lite/samples/`、`lab/gp-lite/chordpro.html` 保持原位。

### 不复制

- `docs/Sheet Music Engine/lab/backup/`
- 历史截图、日志、旧探针
- 旧的 `chord-sheet.html`、`chord-browser.html`、`playground.template.html`、`rhythm-preview.html`、`tab-preview.html`
- 已冻结的旧 `worklog` / `task_lab`

这些继续留在 `docs/Sheet Music Engine/` 归档。

## 目录结构

```text
lab/gp-lite/
├─ engine/
│  ├─ pages/
│  │  ├─ player.template.html
│  │  └─ editor.template.html
│  ├─ proto/
│  │  ├─ *.js
│  │  ├─ build-player.mjs
│  │  ├─ build-editor.mjs
│  │  └─ snapshots/
│  └─ tests/
│     └─ *.test.mjs
├─ bench/
│  └─ probe-v2-*.mjs
├─ samples/
├─ songs/
├─ player.html          # 生成物，不提交
├─ editor.html          # 生成物，不提交
├─ chordpro.html
├─ chordpro-core.js
├─ gp-lite-plan.md
└─ README.md
```

## 构建链

### 构建脚本

`build-player.mjs` / `build-editor.mjs` 的路径改为：

- 模板：`engine/pages/*.template.html`
- 样本：`songs/first-study.gtm`
- ChordPro 核心：`chordpro-core.js`
- 输出：`lab/gp-lite/player.html`、`lab/gp-lite/editor.html`

### npm 脚本

新增：

```text
npm run build:gp-lite
```

一次重建 `player.html` 和 `editor.html`。

### APK dev 构建

`scripts/build-www.mjs` 在 dev 构建时：

1. 先调用 GP-lite 构建；
2. 再把 `lab/gp-lite/player.html` 和 `lab/gp-lite/editor.html` 复制到 `www/lab/gp-lite/`。

`js/components/settings.js` 的入口仍然是 `./lab/gp-lite/player.html`，不改。

## 探针

V2 探针复制到 `lab/gp-lite/bench/`，路径从：

```text
docs/Sheet Music Engine/lab/...
```

改为：

```text
lab/gp-lite/...
```

验收至少覆盖：

- `probe-v2-04.mjs`：3/4、6/8、非法拍号、纯和弦行、和弦高亮、`.gtm` 回退；
- `probe-v2-03.mjs`：ChordPro 播放、预备拍、滚动、暂停 / 继续；
- `probe-v2-02.mjs`：ChordPro 只读编辑器；
- `probe-v2-00.mjs`：三份 M8 样谱导入；
- `probe-v2-01.mjs` / `probe-v2-01a.mjs`：多段导入、播放线模式。

## Git 规则

提交：

- `lab/gp-lite/engine/**`
- `lab/gp-lite/bench/probe-v2-*.mjs`
- `lab/gp-lite/songs/**`
- `lab/gp-lite/gp-lite-plan.md`
- `lab/gp-lite/README.md`
- 迁移说明与构建链改动

不提交：

- `lab/gp-lite/player.html`
- `lab/gp-lite/editor.html`
- `lab/gp-lite/bench/*.png` / `*.log`
- `docs/Sheet Music Engine/` 下的历史文件

`.gitignore` 增加生成物规则；已跟踪的旧 `lab/gp-lite/player.html` 从索引移除，但保留本地文件。

## 执行顺序

1. 写本说明；
2. 复制源码到 `lab/gp-lite/`；
3. 改构建脚本、npm 脚本、`build-www.mjs`；
4. 重建 `player.html` / `editor.html`；
5. 跑 V2 探针；
6. 更新 `CURRENT_TASK.md` / `TASK.md` 的路径说明；
7. 提交并推 `origin/dev`。

## 回滚

迁移期间旧目录不动，所以回滚只需要：

- 把 `build-www.mjs` / `settings.js` 指回旧产物；
- 不删除 `lab/gp-lite` 新文件；
- 旧 `docs/Sheet Music Engine` 仍可独立打开。

## 验收标准

- `npm run build:gp-lite` 能生成 `lab/gp-lite/player.html` / `editor.html`；
- `probe-v2-04.mjs` 在新路径通过，0 控制台错误；
- `probe-v2-03/02/01/01a/00` 在新路径通过；
- `npm run check` 通过；
- dev APK 的 lab 入口加载的是新构建，且能看到 ChordPro / V2-04；
- `docs/Sheet Music Engine/` 不再产生新的代码改动。
