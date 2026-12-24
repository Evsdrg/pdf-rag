"""Ingest PID reservation shared by API launches and direct CLI runs."""
import os
import subprocess
import sys
import threading
from functools import lru_cache
from pathlib import Path
from typing import Callable

from .file_guard import file_guard

_ROOT = Path(__file__).resolve().parents[1]
LOCK_FILE = _ROOT / 'ingest.lock'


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
    return _windows_pid_alive(pid)


@lru_cache(maxsize=1)
def _windows_process_api():
    import ctypes
    from ctypes import wintypes
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.OpenProcess.argtypes = (wintypes.DWORD, wintypes.BOOL, wintypes.DWORD)
    kernel.OpenProcess.restype = wintypes.HANDLE
    kernel.WaitForSingleObject.argtypes = (wintypes.HANDLE, wintypes.DWORD)
    kernel.WaitForSingleObject.restype = wintypes.DWORD
    kernel.CloseHandle.argtypes = (wintypes.HANDLE,)
    kernel.CloseHandle.restype = wintypes.BOOL
    return kernel


def _windows_pid_alive(pid: int) -> bool:
    """Open an actual waitable process handle (64-bit safe); not merely a PID."""
    import ctypes
    if pid <= 0 or pid > 0xffffffff:
        return False
    kernel = _windows_process_api()
    handle = kernel.OpenProcess(0x00100000, False, pid)  # SYNCHRONIZE
    if not handle:
        # Invalid PID means no owner; access denial or an unexpected error
        # cannot prove the process is dead. Never permit a second writer.
        return ctypes.get_last_error() != 87  # ERROR_INVALID_PARAMETER
    try:
        # A terminated process may remain openable while another process holds
        # its handle. Only WAIT_OBJECT_0 proves termination; fail closed on
        # WAIT_FAILED or unknown states.
        return kernel.WaitForSingleObject(handle, 0) != 0
    finally:
        kernel.CloseHandle(handle)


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


def spawn(extra_args: list[str], *, module: str = "backend.ingest", path: Path | None = None) -> None:
    """API 和 MCP 共用 PID 预留。子进程不读写 stdio MCP 的协议流。"""
    def launch() -> int:
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) if os.name == "nt" else 0
        env = os.environ.copy()
        env.pop('PDF_RAG_MANUAL_TOKEN', None)
        process = subprocess.Popen([sys.executable, "-m", module, *extra_args], cwd=str(_ROOT), env=env,
                                   creationflags=flags, stdin=subprocess.DEVNULL, stdout=sys.stderr or subprocess.DEVNULL)
        # 及时回收异常退出的子进程，否则僵尸 PID 会让下次 busy 检查误判。
        threading.Thread(target=process.wait, daemon=True).start()
        return process.pid

    claim(path or LOCK_FILE, launch)


def release(path: Path) -> None:
    with file_guard(path.with_suffix(".lock.guard")):
        if _pid(path) == os.getpid():
            path.unlink(missing_ok=True)
