"""Local filesystem compatibility. Never replace a failed rename with copy/delete."""
from __future__ import annotations

import ntpath
import os
import time
from pathlib import Path
from urllib.parse import unquote, urlsplit

# Antivirus, indexers and in-flight readers can briefly deny atomic renames on
# Windows. Retry only sharing/access violations, not disk/full or path errors.
_RENAME_WINERRORS = frozenset({5, 32, 33})


def replace(src, dst, *, attempts: int = 8, delay: float = 0.05) -> None:
    """Same-filesystem atomic replace; a permanent failure remains a failure.

    No copy/delete fallback: callers depend on this operation as a commit point.
    """
    if os.name != "nt":
        os.replace(src, dst)
        return
    for attempt in range(attempts):
        try:
            os.replace(src, dst)
            return
        except OSError as exc:
            if getattr(exc, "winerror", None) not in _RENAME_WINERRORS or attempt + 1 >= attempts:
                raise
            time.sleep(min(delay * 2 ** attempt, 0.4))


def is_windows_reserved(relative: str) -> bool:
    """Detect Win32 device/ADS/invalid component names independently of host."""
    return any(ntpath.isreserved(part) for part in relative.replace("\\", "/").split("/")
               if part not in ("", ".", ".."))


def contains_path(root: str, full: str, *, pathmod=None) -> bool:
    """Canonical containment, including drive/share roots and differing drives.

    Callers resolve symlinks/reparse points first. Windows path comparison can be
    case-insensitive even for per-directory case-sensitive NTFS; for a case-only
    disagreement on actual Windows, verify the ancestor is the same file.
    """
    p = pathmod or os.path
    if p is ntpath:
        # UNC share itself is a drive; ntpath.commonpath otherwise treats a
        # share root without a final backslash as drive-relative.
        def share_root(path):
            drive, tail = p.splitdrive(path)
            return drive + p.sep if drive.startswith(p.sep * 2) and not tail else path
        root, full = share_root(root), share_root(full)
    try:
        candidate = p.commonpath((root, full))
    except ValueError:
        return False
    if p.normcase(candidate) != p.normcase(root):
        return False
    if p is ntpath and os.name == "nt":
        # commonpath uses the casing of the first argument; take the prefix of
        # the actual resolved child instead to avoid aliasing case-sensitive
        # siblings. A missing root may be created by an importer later; accept
        # only exact-cased containment for that case.
        ancestor = full
        while p.normcase(ancestor) != p.normcase(root):
            parent = p.dirname(ancestor)
            if parent == ancestor:
                return False
            ancestor = parent
        if ancestor != root:
            try:
                return os.path.samefile(root, ancestor)
            except OSError:
                return False
    return True


def local_path(uri) -> Path:
    """LanceDB may expose a native path or a local file URI."""
    value = os.fspath(uri)
    if not value.lower().startswith("file:"):
        return Path(value)
    parsed = urlsplit(value)
    if parsed.query or parsed.fragment:
        raise ValueError("本地索引 URI 不得带查询参数或片段")
    path = unquote(parsed.path)
    if os.name == "nt":
        if parsed.netloc and parsed.netloc.lower() != "localhost":
            path = "//" + parsed.netloc + path
        elif len(path) >= 3 and path[0] == "/" and path[2] == ":":
            path = path[1:]
    elif parsed.netloc and parsed.netloc.lower() != "localhost":
        raise ValueError("本地索引 URI 不支持远程主机")
    return Path(path)
