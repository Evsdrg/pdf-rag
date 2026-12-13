"""Ingest PID reservation shared by API launches and direct CLI runs."""
import os
from pathlib import Path
from typing import Callable

from .file_guard import file_guard


class IngestBusy(Exception):
    def __init__(self, pid: int):
        super().__init__(f"ingest 已在运行 (PID {pid})")


def pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    if os.name != "nt":
        try:
            os.kill(pid, 0)
        except PermissionError:
            return True
        except OSError:
            return False
        return True
    import ctypes
    handle = ctypes.windll.kernel32.OpenProcess(0x1000, False, pid)
    if not handle:
        return ctypes.GetLastError() == 5
    ctypes.windll.kernel32.CloseHandle(handle)
    return True


def _pid(path: Path) -> int:
    try:
        return int(path.read_text(encoding="ascii"))
    except (FileNotFoundError, ValueError):
        return 0


def busy(path: Path) -> str:
    pid = _pid(path)
    return str(pid) if pid_alive(pid) else ""


def claim(path: Path, launch: Callable[[], int] | None = None) -> None:
    """Reserve the child PID before another API or CLI invocation can start.

    The child takes the same short guard on startup, then recognizes its own
    reservation. Direct CLI calls claim the PID for themselves instead.
    """
    with file_guard(path.with_suffix(".lock.guard")):
        pid = _pid(path)
        if launch is None and pid == os.getpid():
            return
        if pid_alive(pid):
            raise IngestBusy(pid)
        with path.open("w", encoding="ascii") as handle:
            owner = os.getpid() if launch is None else launch()
            handle.write(str(owner))


def release(path: Path) -> None:
    with file_guard(path.with_suffix(".lock.guard")):
        if _pid(path) == os.getpid():
            path.unlink(missing_ok=True)
