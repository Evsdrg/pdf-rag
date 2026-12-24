"""Local-only metrics API; does not query the index, upstreams or whole logs."""
from __future__ import annotations

import json
import math
import re
import stat
import statistics
import threading
import time
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Response

from . import config, runtime_metrics

router = APIRouter(prefix="/api/runtime", tags=["runtime"])
TAIL_BYTES = 1024 * 1024
MAX_LINE_BYTES = 32 * 1024
SAMPLE_TTL = 30
_RECORD_PREFIX = re.compile(rb"^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d[,\.]\d+ INFO retrieval_timing ")
_SAMPLE_LOCK = threading.Lock()
_SAMPLE: tuple[float, Path, dict] | None = None


def _duration(value) -> float | None:
    if type(value) in (int, float) and 0 <= value <= 1e12 and math.isfinite(value):
        return float(value)
    return None


def _count(value) -> int:
    return value if type(value) is int and 0 <= value <= 1_000_000_000 else 0


def _retrieval_sample(path: Path) -> dict:
    """Historical telemetry is a bounded observed sample, never MCP request counts.

    Current log time stamps lack UTC offsets; do not convert old records to
    invented time series or import them into the new MCP-only store.
    """
    summary = {
        "status": "empty", "max_sample_bytes": TAIL_BYTES, "sample_bytes": 0,
        "tail_truncated": False, "observations": 0, "cache_hits": 0,
        "degraded": 0, "uncached_p50_ms": None, "uncached_p95_ms": None,
        "uncached_latency_samples": 0,
        "upstream": {op: {"calls": 0, "attempts": 0, "retries": 0}
                     for op in ("embeddings", "rerank")},
    }
    try:
        if not stat.S_ISREG(path.lstat().st_mode):
            summary["status"] = "unavailable"
            return summary
        with path.open("rb") as handle:
            handle.seek(0, 2)
            size = handle.tell()
            offset = max(0, size - TAIL_BYTES)
            handle.seek(offset)
            data = handle.read(TAIL_BYTES)
    except FileNotFoundError:
        return summary
    except OSError:
        summary["status"] = "unavailable"
        return summary
    summary["sample_bytes"] = len(data)
    summary["tail_truncated"] = offset > 0
    # Drop possibly incomplete first and last lines, never parse a partial record.
    if offset:
        data = data.partition(b"\n")[2]
    if data and not data.endswith(b"\n"):
        data = data.rpartition(b"\n")[0]
    uncached = []
    for line in data.splitlines():
        if len(line) > MAX_LINE_BYTES:
            continue
        prefix = _RECORD_PREFIX.match(line)
        if not prefix:
            continue
        try:
            record = json.loads(line[prefix.end():])
        except (ValueError, RecursionError):
            continue
        if not isinstance(record, dict) or type(record.get("cached")) is not bool:
            continue
        elapsed = _duration(record.get("total_ms"))
        if elapsed is None:
            continue
        summary["observations"] += 1
        summary["degraded"] += bool(record.get("degraded"))
        if record["cached"]:
            summary["cache_hits"] += 1
        else:
            uncached.append(elapsed)
        upstream = record.get("upstream")
        if not isinstance(upstream, dict):
            continue
        for op, totals in summary["upstream"].items():
            item = upstream.get(op)
            if isinstance(item, dict):
                for key in totals:
                    totals[key] += _count(item.get(key))
    if summary["observations"]:
        summary["status"] = "observed"
    if uncached:
        uncached.sort()
        summary["uncached_latency_samples"] = len(uncached)
        summary["uncached_p50_ms"] = round(statistics.median(uncached), 2)
        summary["uncached_p95_ms"] = round(uncached[math.ceil(0.95 * len(uncached)) - 1], 2)
    return summary


def retrieval_sample() -> dict:
    global _SAMPLE
    path = Path(config.ROOT) / "logs" / "backend.log"
    with _SAMPLE_LOCK:
        now = time.monotonic()
        if _SAMPLE and _SAMPLE[1] == path and now - _SAMPLE[0] < SAMPLE_TTL:
            return _SAMPLE[2]
        result = _retrieval_sample(path)
        _SAMPLE = (now, path, result)
        return result


@router.get("/metrics")
def metrics(response: Response, window: Literal["24h", "7d", "30d"] = "24h") -> dict:
    response.headers["Cache-Control"] = "no-store"
    return {**runtime_metrics.read_metrics(window), "retrieval_sample": retrieval_sample()}
