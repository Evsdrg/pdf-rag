"""Best-effort process CPU capacity for local extraction (not a power limit)."""
from __future__ import annotations

import os
from pathlib import Path, PurePosixPath
import re
import sys

MIN_WORKERS = 1
MAX_WORKERS = 32


def _read(path):
    try:
        return Path(path).read_text(encoding="utf-8")
    except (OSError, UnicodeError):
        return ""


def _unescape(value):
    # mountinfo escapes whitespace and backslashes with octal sequences.
    return re.sub(r"\\([0-7]{3})", lambda m: chr(int(m.group(1), 8)), value)


def _membership(cgroups, controller):
    for line in cgroups.splitlines():
        parts = line.split(":", 2)
        if len(parts) != 3:
            continue
        _, controllers, path = parts
        if (controller == "v2" and controllers == "" or
                controller == "cpu" and "cpu" in controllers.split(",")):
            candidate = PurePosixPath(path)
            if candidate.is_absolute() and ".." not in candidate.parts:
                return candidate
    return None


def _quota_limits():
    """Yield finite ancestor quotas as whole CPU counts, including v1 and v2.

    In a cgroup namespace membership can be relative to the mounted cgroup
    root. Ignore unreadable/malformed entries; host/affinity remain fallbacks.
    """
    groups = _read("/proc/self/cgroup")
    mounts = _read("/proc/self/mountinfo")
    for line in mounts.splitlines():
        fields = line.split(" - ", 1)
        if len(fields) != 2:
            continue
        before, after = (part.split() for part in fields)
        if len(before) < 5 or len(after) < 3:
            continue
        if after[0] == "cgroup2":
            controller = "v2"
        elif after[0] == "cgroup" and "cpu" in after[2].split(","):
            controller = "cpu"
        else:
            continue
        group = _membership(groups, controller)
        if group is None:
            continue
        root = PurePosixPath(_unescape(before[3]))
        mount = PurePosixPath(_unescape(before[4]))
        if not root.is_absolute() or not mount.is_absolute() or ".." in (*root.parts, *mount.parts):
            continue
        if group.is_relative_to(root):
            relative = group.relative_to(root)
        else:
            # /proc/self/cgroup often exposes "/" inside a container while
            # mountinfo exposes the host-side delegated subtree.
            relative = group.relative_to("/")
        current = mount.joinpath(*relative.parts)
        # Only walk the mounted (visible) ancestors; do not inspect host paths.
        while current.is_relative_to(mount):
            try:
                if controller == "v2":
                    quota, period = _read(current / "cpu.max").split()
                else:
                    quota = _read(current / "cpu.cfs_quota_us").strip()
                    period = _read(current / "cpu.cfs_period_us").strip()
                if quota != "max":
                    q, p = int(quota), int(period)
                    if q > 0 and p > 0:
                        yield max(MIN_WORKERS, q // p)
            except (ValueError, TypeError):
                pass
            if current == mount:
                break
            current = current.parent


def _positive_count(fn):
    try:
        n = fn()
    except (OSError, NotImplementedError, ValueError):
        return None
    return n if type(n) is int and n > 0 else None


def default_extract_workers():
    """Default to usable logical CPUs, floor finite quotas, clamp to 1..32."""
    counts = []
    process_count = getattr(os, "process_cpu_count", None)
    if process_count is not None:
        n = _positive_count(process_count)
        if n is not None:
            counts.append(n)
    affinity = getattr(os, "sched_getaffinity", None)
    if affinity is not None:
        n = _positive_count(lambda: len(affinity(0)))
        if n is not None:
            counts.append(n)
    if not counts:
        n = _positive_count(os.cpu_count)
        if n is not None:
            counts.append(n)
    if sys.platform.startswith("linux"):
        counts.extend(_quota_limits())
    return max(MIN_WORKERS, min(MAX_WORKERS, min(counts, default=MIN_WORKERS)))
