"""测试临时产物根目录（2026-12-29）。

背景：Windows 登录时要枚举用户配置文件内容，`%TEMP%` 里堆测试产物会直接拖慢欢迎界面。
本机实测：Temp 13.9 万文件时登录 178 秒，清到 2.6k 文件后 26 秒；又攒回 2.1 万文件后回升到 39 秒。
所以本机的 `tests/browser` 产物（Edge 独立 profile、截图）统一落 profile 外的
`D:\\guitarshell-tmp\\browser`。

其它平台（含 GitHub Actions 的 Linux runner）以及 D 盘不存在时，回退系统临时目录，
行为与改动前完全一致——不要在这里硬编码 Windows 路径而不做回退，历史上写死
`C:\\Users\\Mao\\...` 曾让 `gs_016` 在 CI 上必红。

用法：在各探针脚本 `import tempfile` 之后加

    import _tmp
    _tmp.redirect()

一次性把 `tempfile` 的默认目录指到 `browser_root()`，`mkdtemp()` / `gettempdir()` /
`NamedTemporaryFile()` 的调用写法一概不用改。

覆盖口：环境变量 `GS_TMP_ROOT`（指到根目录，产物会落在其下的 `browser` 子目录之外的
给定值本身，便于临时改道）。
"""
import os
import tempfile

_ENV = "GS_TMP_ROOT"
_WIN_ROOT = "D:\\guitarshell-tmp"


def browser_root():
    """返回本次运行应使用的临时产物目录（保证已存在）。"""
    env = os.environ.get(_ENV)
    if env:
        root = env
    elif os.name == "nt" and os.path.isdir("D:\\"):
        root = os.path.join(_WIN_ROOT, "browser")
    else:
        root = tempfile.gettempdir()

    try:
        os.makedirs(root, exist_ok=True)
    except OSError:
        # 目标盘不可写（只读盘 / 权限不足）时退回系统临时目录
        root = tempfile.gettempdir()
    return root


def redirect():
    """把 tempfile 的默认目录指到 browser_root()，返回最终目录。"""
    root = browser_root()
    if root != tempfile.gettempdir():
        tempfile.tempdir = root
    return root
