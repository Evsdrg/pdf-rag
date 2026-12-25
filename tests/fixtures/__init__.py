"""测试公共设施:配置覆盖的临时生效与还原。"""
import contextlib
import os
import socket
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

from backend import config


LOOPBACK_HOSTS = frozenset({"127.0.0.1", "::1", "localhost"})
_SOCKETPAIR_STATE = threading.local()


def is_loopback(address) -> bool:
    """Whether a socket address targets the local loopback interface."""
    return (isinstance(address, tuple) and bool(address)
            and str(address[0]).strip("[]").lower() in LOOPBACK_HOSTS)


@contextlib.contextmanager
def offline_network(message="network forbidden"):
    """Fail TCP/UDP connections (including loopback) except inside socketpair().

    Windows asyncio's ProactorEventLoop implements its self-pipe with
    socket.socketpair(), which falls back to a loopback TCP connection there.
    Allowing loopback strictly during socket.socketpair() keeps TestClient and
    asyncio.run working on Windows while still rejecting accidental calls to
    local services such as http://127.0.0.1:9 or http://127.0.0.1:11434.
    """
    denied = []
    real_connect = socket.socket.connect
    real_connect_ex = socket.socket.connect_ex
    real_socketpair = socket.socketpair
    real_fallback_socketpair = getattr(socket, "_fallback_socketpair", None)

    def wrap_socketpair(original):
        def guarded_socketpair(*args, **kwargs):
            depth = getattr(_SOCKETPAIR_STATE, "depth", 0)
            _SOCKETPAIR_STATE.depth = depth + 1
            try:
                return original(*args, **kwargs)
            finally:
                _SOCKETPAIR_STATE.depth = depth
        return guarded_socketpair

    def allowed(sock, address) -> bool:
        if sock.family not in (socket.AF_INET, socket.AF_INET6):
            return True
        return getattr(_SOCKETPAIR_STATE, "depth", 0) > 0 and is_loopback(address)

    def guarded_connect(sock, address, *args, **kwargs):
        if allowed(sock, address):
            return real_connect(sock, address, *args, **kwargs)
        denied.append(address)
        raise AssertionError(message)

    def guarded_connect_ex(sock, address, *args, **kwargs):
        if allowed(sock, address):
            return real_connect_ex(sock, address, *args, **kwargs)
        denied.append(address)
        raise AssertionError(message)

    def guarded_create_connection(address, *args, **kwargs):
        denied.append(address)
        raise AssertionError(message)

    with contextlib.ExitStack() as stack:
        stack.enter_context(patch.object(socket, "socketpair", wrap_socketpair(real_socketpair)))
        if real_fallback_socketpair is not None:
            stack.enter_context(
                patch.object(socket, "_fallback_socketpair", wrap_socketpair(real_fallback_socketpair))
            )
        stack.enter_context(patch.object(socket.socket, "connect", guarded_connect))
        stack.enter_context(patch.object(socket.socket, "connect_ex", guarded_connect_ex))
        stack.enter_context(patch.object(socket, "create_connection", guarded_create_connection))
        yield denied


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
