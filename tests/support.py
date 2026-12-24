"""测试公共设施:配置覆盖的临时生效与还原。"""
import contextlib
import os
import unittest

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
