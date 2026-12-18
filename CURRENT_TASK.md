# CURRENT_TASK

- **状态**：空闲。`0.3.13` 为当前已发布稳定版（2026-12-18，versionCode `164`）；宽屏容器适配、P4 谱面宽度根治（真实估宽 / 均衡分行 / 休止动态选带）与三轮真机补丁（长音分宽、全音符圈、末行贴底）已随 `0.3.13` 发布，任务档归档本地 [docs/archive/0.3.X/](docs/archive/0.3.X/)（`docs/` 不入库）。当前无待启动批次；练习计划板块规划 0.4.0 全量、暂缓，横屏双轨适配残留随 0.4.0 立项再评估。新批次动代码前先按规则 11/12 写本档任务书。
- **基线**：`0.3.13` / `versionCode 164`（2026-12-18 已发布，tag `v0.3.13`；Release ID `488004714` / asset `901441730` 与 APK 哈希见 [TASK.md](TASK.md) 基线表与 [CHANGELOG.md](CHANGELOG.md)）；dev 累积默认末位 +1 为 `0.3.14`，进入 `0.4.x` 需单独决定，构建前按 [VERSIONING.md](docs/Standard/VERSIONING.md) 锁定，未获本人真机验收 + 当轮明确「发布」前不碰正式版本号 / `main` / tag / Release。
- **上一档**：[docs/archive/0.3.X/CURRENT_TASK-0.3.12-dev-p4-width.md](docs/archive/0.3.X/CURRENT_TASK-0.3.12-dev-p4-width.md)（宽屏容器适配 + P4 宽度根治 + 三轮真机补丁，已随 0.3.13 发布，本地归档，`docs/` 不入库）；更早的 B 组音轨控制、阶段四播放页大专项、阶段三 base-sheet / 预节拍 / CI 与 T1–T4 档见同目录。
- **依据**：[docs/Standard/UI_DESIGN_SPEC.md](docs/Standard/UI_DESIGN_SPEC.md)、[docs/Standard/TAB_MARKING_SPEC.md](docs/Standard/TAB_MARKING_SPEC.md)、[docs/Standard/TAB_RENDER_SPEC.md](docs/Standard/TAB_RENDER_SPEC.md)、[docs/Standard/VERSIONING.md](docs/Standard/VERSIONING.md)、[TASK.md](TASK.md) 第 4 节。

> 本文件是空闲模板：无进行中阶段时保持本骨架；新批次开工先把 H1 改为 `CURRENT_TASK-<起始稳定版本>-dev-<主题>`，再填头部元信息、本档目标、阶段任务表与口径。`docs/` 下规范与归档仅本机保留、不随 git 同步（见 TASK.md 开头「docs/ 只保留在本机」说明与 `.gitignore` 的 `docs/*`），文中 docs 链接只在本机有效。

## 本档目标

（待填）立项时用两三句话写清这轮要解决的**用户可感知问题**，以及目标版本是否预占；不写实现方案。

## 阶段任务表

| ID | 任务 | 优先级 | 目标 | 验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| — | 待立项（当前空闲；暂缓专项：练习计划板块 0.4.0 全量、横屏双轨适配残留，见 TASK.md §4） | — | — | — | — |

> 规则：一行一个可独立验收的任务；「验收」列只写一两句可观察现象或关键断言，不写「优化一下」「看着顺」；「状态」列只写简短结论 + 提交 hash。完整失败现象、选择器 / 行号、规格核对、CDP 原始输出、对比度数据、截图清单与排查过程放表后「执行记录」，并按下方紧凑模板控制篇幅。

## 执行记录（紧凑）

> 每个任务完成后在任务表后追加一个小节；**只写关键断言 + 异常 + 提交 hash**，完整证据（CDP 原始输出、对比度、截图清单、排查过程、真机验收原话）随档归档 `docs/archive/`（本地不入库），不堆进任务书。无异常写「无」。

```markdown
### T<ID> <任务名>（`<提交 hash>`）
- 关键断言：<通过数 / 关键 computed 值 / 真机或自动化结论，一两句>
- 异常：<误报 / 踩坑 / 处理；无则写「无」>
```

（空闲时保留本骨架；立项后按任务复制小节。）

## 已定口径

（待填）用户当轮拍板的口径按条目编号追加，写明日期；与旧口径冲突时以新条目为准，旧条目保留但不删。

## 技术落点

（待填）逐个文件写清改动位置与职责边界，便于下一轮直接定位。
