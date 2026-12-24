"""测试公共设施:配置覆盖的临时生效与还原。"""
import contextlib
import os
import unittest
from pathlib import Path

from backend import config


@contextlib.contextmanager
def override_config(**values):
    """进程内覆盖可调参数,退出时按 snapshot 还原(不写 settings.json)。"""
    snap = config.snapshot()
    saved = {k: snap[k]["value"] for k in values if k in snap}
    config.override_local(values)
    try:
        yield
    finally:
        if saved:
            config.override_local(saved)


# Books uses descriptor-relative O_NOFOLLOW for *each* path component.  Do not
# substitute a less secure path-based open just to make native Windows tests pass.
BOOKS_SECURE_SOURCE = (os.open in os.supports_dir_fd
                       and all(hasattr(os, flag) for flag in ("O_NOFOLLOW", "O_DIRECTORY", "O_NONBLOCK")))
requires_books_source = unittest.skipUnless(
    BOOKS_SECURE_SOURCE, "Books source opening requires POSIX no-follow directory descriptors")


def symlink_or_skip(testcase, link, target, *, target_is_directory=False):
    """Only skip if Windows explicitly reports that the runner lacks symlink privilege."""
    try:
        link.symlink_to(target, target_is_directory=target_is_directory)
    except OSError as exc:
        if os.name != "nt" or getattr(exc, "winerror", None) != 1314:
            raise
        testcase.skipTest("Windows runner lacks symbolic link privilege (WinError 1314)")


# Shared root independent of test module nesting.
REPO_ROOT = Path(__file__).resolve().parents[2]


def reset_retrieval_cache(_case):
    from backend import retrieval
    retrieval.reset_cache()


def setup_temp_lance(case):
    import tempfile
    import lancedb
    case.dir = tempfile.mkdtemp()
    case.db = lancedb.connect(case.dir)


def cleanup_temp_dir(case):
    import shutil
    shutil.rmtree(case.dir, ignore_errors=True)


def remember_embed_model(case):
    case.cur = str(config.get("embed_model"))


def integration(case):
    """Mark real cross-component/process/DB tests; never changes discovery or skips."""
    case.__pdfrag_integration__ = True
    return case
