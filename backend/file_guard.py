"""Short cross-process critical sections for local data and ingest handoff."""
import errno
import os
import time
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
                # LK_LOCK alone retries for only about ten seconds, unlike a
                # blocking flock. Use nonblocking attempts so Windows and
                # POSIX serialize long bundle/config operations consistently.
                while True:
                    try:
                        msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
                        break
                    except OSError as exc:
                        if not blocking or exc.errno not in (errno.EACCES, errno.EAGAIN, errno.EWOULDBLOCK):
                            raise
                        time.sleep(0.05)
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
