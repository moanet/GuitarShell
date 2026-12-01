# GuitarShell 配色对照与使用说明

> 两套官方主题：**复古木质 · 深夜琴房**（深色，默认）与 **暖纸日光 · 日间模式**（浅色）。
> 本说明是色板图与代码 token 之间的对照依据；色值以 `css/layout.css` 为准，对外物料规则以 [`../BRAND.md`](../BRAND.md) §3 为准。

## 1. 文件清单

| 文件 | 说明 |
| --- | --- |
| `guitarshell-palette.html` | 深色模式色板可编辑源（1200×1040） |
| `guitarshell-palette.png` | 深色模式色板截图 |
| `guitarshell-palette-light.html` | 日间模式色板可编辑源（1200×1040） |
| `guitarshell-palette-light.png` | 日间模式色板截图 |
| `palette-guide.md` | 本对照与使用说明 |

深色预览：

![深色模式色板](guitarshell-palette.png)

日间预览：

![日间模式色板](guitarshell-palette-light.png)

## 2. 主 Token 对照

色板上的 9 个角色与 `css/layout.css` 变量一一对应：

| 角色 | 色板名 | CSS 变量 | 深色（深夜琴房） | 日间（暖纸日光） | 用途 |
| --- | --- | --- | --- | --- | --- |
| 主背景 | Background / Deep Dark | `--bg0` | `#121110` | `#F3EDE3` | 页面最底层底色 |
| 卡片 / 面板 | Surface | `--bg1` | `#1E1B18` | `#FCF8F1` | 书架卡片、弹窗、面板底色 |
| 主品牌色 | Primary | `--primary` | `#B87B4C` | `#8F552C` | 吉他木质棕，主按钮、选中态、品牌强调 |
| 辅品牌色 | Secondary | `--secondary` | `#F3E8D6` | `#F3E8D6` | 奶白；深色版做高亮文字，日间版做浅色填充 |
| 强调 / 高亮 | Accent | `--accent` | `#D99E6A` | `#C7863F` | 进度条、焦点边框、次强调 |
| 常规文字 | Text | `--txt` | `#EAE3D9` | `#2A2520` | 正文文字 |
| 次要文字 | Muted | `--muted` | `#8A8075` | `#7C7165` | 辅助信息、时间戳 |
| 成功 / 调准 | Success | `--success` | `#6B8E23` | `#506E1B` | 音准完美、成功状态 |
| 危险 / 删除 | Danger | `--danger` | `#B54A42` | `#A63E36` | 删除、危险操作 |

## 3. 派生与文字变量

以下变量在代码中存在，色板图未单列，组件需要时直接引用：

| 变量 | 深色 | 日间 | 用途 |
| --- | --- | --- | --- |
| `--heading` | `#F3E8D6` | `#2A2520` | 标题文字 |
| `--txt-soft` | `#C9BFB1` | `#5E5348` | 次级正文 |
| `--muted-soft` | `#6A5B4D` | `#968878` | 更弱的辅助文字 |
| `--line` | `#2C2622` | `#E5DAC8` | 常规分隔线 |
| `--on-primary` | `#1E1B18` | `#F3E8D6` | 压在主色上的文字色 |
| `--on-accent` | `#1E1B18` | `#2A2520` | 压在强调色上的文字色 |
| `--on-success` | `#1E1B18` | `#F3E8D6` | 压在成功色上的文字色 |
| `--on-danger` | `#F3E8D6` | `#F3E8D6` | 压在危险色上的文字色 |
| `--success-text` | `#9FB86A` | `#506E1B` | 成功状态文字 |
| `--danger-text` | `#D98D86` | `#8E332C` | 危险状态文字 |

## 4. 使用方式

### 4.1 Web / CSS

主题挂载在 `css/layout.css`：

- 深色（默认）：`:root, html[data-theme="deep"]`，`color-scheme: dark`
- 日间：`html[data-theme="light"]`，`color-scheme: light`

组件一律引用语义变量，不要在样式里写死 HEX：

```css
.card {
  background: var(--bg1);
  color: var(--txt);
}
.card .meta {
  color: var(--muted);
}
.button-primary {
  background: var(--primary);
  color: var(--on-primary);
}
```

切换主题时只更改根节点属性，色板自动跟随：

```html
<html data-theme="light">
```

### 4.2 Android 资源映射

若在原生 Android 侧落地，按 `values`（日间默认）与 `values-night`（深色）分组，命名沿用同一语义：

`res/values/colors.xml`（日间）：

```xml
<color name="bg0">#F3EDE3</color>
<color name="bg1">#FCF8F1</color>
<color name="primary">#8F552C</color>
<color name="secondary">#F3E8D6</color>
<color name="accent">#C7863F</color>
<color name="txt">#2A2520</color>
<color name="muted">#7C7165</color>
<color name="success">#506E1B</color>
<color name="danger">#A63E36</color>
```

`res/values-night/colors.xml`（深色）：

```xml
<color name="bg0">#121110</color>
<color name="bg1">#1E1B18</color>
<color name="primary">#B87B4C</color>
<color name="secondary">#F3E8D6</color>
<color name="accent">#D99E6A</color>
<color name="txt">#EAE3D9</color>
<color name="muted">#8A8075</color>
<color name="success">#6B8E23</color>
<color name="danger">#B54A42</color>
```

## 5. 对比度核对

关键文字与底色组合的 WCAG 对比度：

| 组合 | 深色 | 日间 | 结论 |
| --- | --- | --- | --- |
| 正文 on 主背景 | 14.81 | 13.03 | AAA |
| 正文 on 面板 | 13.46 | 14.33 | AAA |
| 标题 on 主背景 | 15.56 | — | AAA |
| 次要文字 on 面板 | 4.43 | 4.50 | AA 下限附近，仅用于辅助信息 |
| 强调色 on 面板 | 7.39 | 4.99 | AA 以上 |
| 成功色上文字 | 4.50 | 4.83 | AA |
| 危险色上文字 | 4.31 | 5.15 | 日间达标；深色接近下限 |

注意事项：

- 压在 `--primary`、`--success`、`--danger` 上的文字，必须取对应的 `--on-*` 变量，不要直接把奶白 `--secondary` 压到主色上（深色 primary 上奶白对比仅 2.90，不达标）。
- 次要文字与状态文字处于 AA 下限附近，不用于必须读完的核心信息。

## 6. 使用规则

1. **主题不跨用**：日间物料与组件不得取深色 token，反之亦然。
2. **语义色不做装饰**：`--success`、`--danger` 只表达成功 / 危险，不作为版本徽章、图标底等装饰色；装饰用 `--primary`、`--accent`。
3. **奶白双向复用**：`--secondary` 在深色版是高亮文字色，在日间版是浅色填充色，按主题取用。
4. **不新增散落色值**：新组件优先复用现有语义变量；确需新颜色时，先在 `layout.css` 登记变量，再同步本说明与 `BRAND.md` §3.1。
5. **品牌名形态**：给人阅读的排版用 `Guitar Shell`（带空格）；仓库名、包名、文件名等标识符用 `GuitarShell`（无空格）。

## 7. 与 BRAND.md 的对应备注

- 色板上的 Surface 对应代码 `--bg1`；`BRAND.md` §3.1 中列出的 `#241F1B` 是深色 `--surface-raised`（抬层面板），与 `--bg1` 不是同一层级，不要混用。
- 调整任一 token 后，同步更新三处：`css/layout.css`、`../BRAND.md` §3.1、本说明对照表。
