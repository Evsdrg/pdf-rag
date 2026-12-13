"""Short cross-process critical sections for local data and ingest handoff."""
import os
from contextlib import contextmanager
from pathlib import Path


@contextmanager
def file_guard(path: Path):
    """Lock a stable sibling, never the inode that is about to be replaced.

    Each caller opens its own descriptor; closing it also releases the lock on
    exceptions or process exit. The guard itself must not be unlinked.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a+b") as handle:
        if os.name == "nt":
            import msvcrt
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_LOCK, 1)
        else:
            import fcntl
            fcntl.flock(handle, fcntl.LOCK_EX)
        yield
