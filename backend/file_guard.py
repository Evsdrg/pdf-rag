"""Short cross-process critical sections for local data and ingest handoff."""
import errno
import os
from contextlib import contextmanager
from pathlib import Path


def data_guard():
    """配置、数据包和外部手册共享落盘锁，不在锁内访问上游。"""
    from . import config
    return file_guard(Path(config.SETTINGS_FILE).parent / "provider_import.lock")


@contextmanager
def file_guard(path: Path, *, blocking: bool = True):
    """Lock a stable sibling, never the inode that is about to be replaced.

    Each caller opens its own descriptor; closing it also releases the lock on
    exceptions or process exit. The guard itself must not be unlinked.
    Nonblocking callers must check the yielded flag before entering their section.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a+b") as handle:
        try:
            if os.name == "nt":
                import msvcrt
                handle.seek(0)
                mode = msvcrt.LK_LOCK if blocking else msvcrt.LK_NBLCK
                msvcrt.locking(handle.fileno(), mode, 1)
            else:
                import fcntl
                mode = fcntl.LOCK_EX if blocking else fcntl.LOCK_EX | fcntl.LOCK_NB
                fcntl.flock(handle, mode)
        except OSError as exc:
            if blocking or exc.errno not in (errno.EACCES, errno.EAGAIN, errno.EWOULDBLOCK):
                raise
            yield False
            return
        yield True
