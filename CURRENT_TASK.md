# CURRENT_TASK

> 状态：空闲（无进行中的阶段任务）
> 基线：`0.2.8` / `versionCode 149`（已发布）
> 上一档：[docs/archive/0.2.X/CURRENT_TASK-0.2.7-dev-ui-beams.md](docs/archive/0.2.X/CURRENT_TASK-0.2.7-dev-ui-beams.md)
> 依据：[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[TASK.md](TASK.md)

## 当前阶段

无。下一阶段任务在讨论定稿后再写入本文件的阶段任务表。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 状态 |
| -- | --- | --- | -- | -- |

## 待排期（来自 TASK.md 第 4 节）

| ID | 项目 | 说明 |
| -- | --- | -- |
| A1 | 推弦音频专项 | 预制推弦、推弦、释放的实际听感 |
| A2 | 揉弦音频专项 | 普通揉弦的深度与速率 |
| A3 | Let Ring 自然衰减 | 延音与衰减包络 |
| A4 | Ghost 弱化听感 | 闷音的力度与音色 |
| A5 | 震音音频专项 | 震音 / 装饰音的实际发声 |
| A6 | 泛音音色专项 | 人工泛音、自然泛音音色（建议 A6 → A5 → A2/A1 → A3/A4） |
| C6 | AI 识谱 | 悬置，未排期 |

## 边界

- **发布硬门槛（2026-12-11 用户重申，犯错两次后钉死）**：
  1. 「打包正式版」只等于 `npm run apk:release` 出包 + 把 `dist/GuitarShell-<版本>.apk` 交给用户，**到此为止**；推 `main`、打 tag、建 Release、publish 一步都不许做。
  2. 出包后必须由用户本人把该包装到真机上实测，助手 adb 安装、截图、日志、自动化测试都不算验收。
  3. 用户本人实测通过后，还需要**当轮明确说出「发布 / 发正式版 / 可以发」**；验收通过本身不构成发布授权，不得推断、不得先发布再补确认。
  4. 动手前先复述「版本号 / 验证人 / 发布指令」三项，等用户确认一致；缺一项就停在 dev。
  5. 发布后 asset 不可替换、删除或重传；发现包有问题只能发新版本。
- 临时文件、截图、探针脚本放 `%TEMP%\guitarshell\<任务名>\`，任务结束删除。
- `dist/` 只放 APK 与 7z 备份；`gp-lite/player.html`、`gp-lite/editor.html` 由 `npm run build:gp-lite` 生成，不手改。