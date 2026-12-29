// bench 探针的临时产物落点（2026-12-29）：与 `tests/browser/_tmp.py` 同一口径。
//
// 背景：Windows 登录时要枚举用户 profile 内容，`%TEMP%` 里堆 Edge 独立 profile
// （单次回归 5k–7k 文件）会直接拖慢欢迎界面。所以本机的探针产物统一落 profile 外的
// `D:\guitarshell-tmp\bench`；此前各 probe 各自调用系统临时目录，跑一次就往 C 盘丢一份 profile。
//
// 其它平台（含 CI 的 Linux runner）以及 D 盘不存在时回退系统临时目录，行为与改动前一致。
// 覆盖口：环境变量 `GS_TMP_ROOT`（直接作为落点根目录）。
import { existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function tmpRoot() {
  const env = process.env.GS_TMP_ROOT;
  let root;
  if (env) {
    root = env;
  } else if (process.platform === 'win32' && existsSync('D:\\')) {
    root = join('D:\\guitarshell-tmp', 'bench');
  } else {
    root = tmpdir();
  }
  try {
    mkdirSync(root, { recursive: true });
  } catch {
    // 目标盘不可写（只读盘 / 权限不足）时退回系统临时目录
    root = tmpdir();
  }
  return root;
}
