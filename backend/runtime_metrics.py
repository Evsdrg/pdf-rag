"""Best-effort, bounded local MCP call statistics, containing no request data.

Counts at the FastMCP tools/call boundary, not the HTTP transport or retrieval
core. Persist only hourly aggregates; missing buckets mean no observations.
"""
from __future__ import annotations

import atexit
import logging
import math
import os
import sqlite3
import stat
import threading
import time
from contextlib import closing
from pathlib import Path

from . import config

HOUR = 3600
RETENTION_HOURS = 30 * 24
FLUSH_SECONDS = 5
FLUSH_COUNT = 64
MAX_PENDING_KEYS = 128
# Safety ceiling in addition to the retention/finite-key bounds. SQLite reuses
# pages deleted by the retention transaction without a periodic VACUUM.
MAX_PAGES = 4096
# Unknown/unregistered names are collapsed rather than storing caller strings.
TOOL_NAMES = frozenset("pdf_rag_" + name for name in (
    "search", "grep", "read_page", "read_pages", "read_section", "get_outline",
    "render_page", "list_categories", "list_files", "status", "list_providers",
    "provider_search", "provider_part", "provider_documents", "archive_options",
    "provider_preview", "provider_import", "provider_catalogs", "provider_filter",
    "resolve_part", "find_evidence",
))
WINDOWS = {"24h": (HOUR, 24), "7d": (6 * HOUR, 28), "30d": (24 * HOUR, 30)}
_LOG = logging.getLogger(__name__)


def enabled() -> bool:
    return os.getenv("MCP_METRICS_ENABLED", "1").strip().lower() in ("1", "true", "yes", "on")


def db_path() -> Path:
    return Path(config.SETTINGS_FILE).parent / "runtime_metrics.sqlite3"


def _round_hour(when: float) -> int:
    return int(when // HOUR) * HOUR


class RuntimeStore:
    """One lazy writer thread per MCP process; readers use read-only connections."""

    def __init__(self, path: Path, *, clock=time.time, flush_seconds=FLUSH_SECONDS):
        self.path = Path(path)
        self.clock = clock
        self.flush_seconds = flush_seconds
        self._cond = threading.Condition()
        self._pending: dict[tuple[int, str], list[int | float]] = {}
        self._queued = 0
        self._thread: threading.Thread | None = None
        self._stop = False
        self._dropped = False

    @property
    def dropped(self) -> bool:
        with self._cond:
            return self._dropped

    def record(self, tool_name: str, error: bool, elapsed_ms: float) -> None:
        # A caller can supply an unregistered (even sensitive) name. Never retain it.
        name = tool_name if tool_name in TOOL_NAMES else "other"
        if not math.isfinite(elapsed_ms) or elapsed_ms < 0:
            return
        key = (_round_hour(self.clock()), name)
        with self._cond:
            if self._stop:
                return
            if key not in self._pending:
                if len(self._pending) >= MAX_PENDING_KEYS:
                    self._dropped = True
                    return
                self._pending[key] = [0, 0, 0.0]
            row = self._pending[key]
            row[0] += 1
            row[1] += int(error)
            row[2] += elapsed_ms
            self._queued += 1
            if self._thread is None:
                self._thread = threading.Thread(target=self._worker, daemon=True, name="mcp-metrics")
                self._thread.start()
            self._cond.notify()

    def _worker(self) -> None:
        while True:
            with self._cond:
                self._cond.wait_for(lambda: self._pending or self._stop)
                if self._stop and not self._pending:
                    return
                self._cond.wait_for(lambda: self._queued >= FLUSH_COUNT or self._stop,
                                    timeout=self.flush_seconds)
                batch, self._pending = self._pending, {}
                self._queued = 0
            try:
                self._write(batch)
            except Exception:
                # No request data or filesystem paths in warnings. Capture failure
                # must not change real tool results or cause retry storms.
                with self._cond:
                    first_failure = not self._dropped
                    self._dropped = True
                if first_failure:
                    _LOG.warning("MCP metrics batch could not be persisted; some counts may be missing")

    def _write(self, batch: dict) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(self.path, timeout=0.5)) as conn, conn:
            conn.execute(f"PRAGMA max_page_count={MAX_PAGES}")
            conn.execute("BEGIN IMMEDIATE")
            conn.execute("""
                CREATE TABLE IF NOT EXISTS mcp_hourly (
                    hour INTEGER NOT NULL,
                    tool TEXT NOT NULL,
                    calls INTEGER NOT NULL,
                    errors INTEGER NOT NULL,
                    elapsed_ms REAL NOT NULL,
                    PRIMARY KEY(hour, tool)
                ) WITHOUT ROWID
            """)
            cutoff = _round_hour(self.clock()) - (RETENTION_HOURS - 1) * HOUR
            conn.execute("DELETE FROM mcp_hourly WHERE hour < ?", (cutoff,))
            conn.executemany("""
                INSERT INTO mcp_hourly(hour, tool, calls, errors, elapsed_ms)
                VALUES(?, ?, ?, ?, ?)
                ON CONFLICT(hour, tool) DO UPDATE SET
                    calls=mcp_hourly.calls+excluded.calls,
                    errors=mcp_hourly.errors+excluded.errors,
                    elapsed_ms=mcp_hourly.elapsed_ms+excluded.elapsed_ms
            """, [(hour, name, *row) for (hour, name), row in batch.items() if hour >= cutoff])

    def close(self) -> None:
        with self._cond:
            self._stop = True
            self._cond.notify_all()
            thread = self._thread
        if thread is not None:
            thread.join(timeout=2)


_STORE_LOCK = threading.Lock()
_STORE: RuntimeStore | None = None


def record(tool_name: str, error: bool, elapsed_ms: float) -> None:
    """Non-blocking hot path; when disabled it does not create a thread/file."""
    global _STORE
    if not enabled():
        return
    try:
        with _STORE_LOCK:
            if _STORE is None:
                _STORE = RuntimeStore(db_path())
                atexit.register(_STORE.close)
            store = _STORE
        store.record(tool_name, error, elapsed_ms)
    except Exception:
        # A failure in this optional facility must never break a tool call.
        return


def _summary(calls: int, errors: int, elapsed_ms: float) -> dict:
    return {"calls": calls, "errors": errors,
            "avg_ms": round(elapsed_ms / calls, 2) if calls else None}


def read_metrics(window: str, *, path: Path | None = None, now: float | None = None) -> dict:
    """Bounded read-only SQL over the matching UTC buckets. Never creates the DB."""
    step, length = WINDOWS[window]
    now = time.time() if now is None else now
    current = _round_hour(now)
    start = int(now // step) * step - (length - 1) * step
    buckets = [{"start": start + i * step, "calls": None, "errors": None, "avg_ms": None}
               for i in range(length)]
    path = db_path() if path is None else Path(path)
    payload = {
        "schema_version": 1,
        "window": window,
        "bucket_seconds": step,
        "retention_hours": RETENTION_HOURS,
        "sampled_at": int(now),
        "capture_enabled": enabled(),
        "capture_degraded": bool(_STORE and _STORE.dropped),
        "flush_seconds": FLUSH_SECONDS,
        "status": "empty",
        "buckets": buckets,
        "tools": [],
        "total": _summary(0, 0, 0),
    }
    try:
        # Connection is read-only; missing DB is expected before first observation.
        try:
            mode = path.stat().st_mode
        except FileNotFoundError:
            return payload
        if not stat.S_ISREG(mode):
            raise OSError("not a regular file")
        with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True, timeout=0.5)) as conn:
            # Both SELECTs read one transaction snapshot even across concurrent writes.
            conn.execute("BEGIN")
            params = (start, current)
            rows = conn.execute("""
                SELECT (hour / ?) * ? AS bucket, sum(calls), sum(errors), sum(elapsed_ms)
                FROM mcp_hourly WHERE hour BETWEEN ? AND ?
                GROUP BY bucket ORDER BY bucket
            """, (step, step, *params)).fetchall()
            by_tool = conn.execute("""
                SELECT tool, sum(calls), sum(errors), sum(elapsed_ms)
                FROM mcp_hourly WHERE hour BETWEEN ? AND ?
                GROUP BY tool ORDER BY sum(calls) DESC, tool
            """, params).fetchall()
        counts = [0, 0, 0.0]
        for bucket, calls, errors, elapsed in rows:
            buckets[(bucket - start) // step].update(_summary(calls, errors, elapsed))
            counts[0] += calls
            counts[1] += errors
            counts[2] += elapsed
        # Stored names come only from the fixed allowlist. Never expose surprising
        # data from a manually modified metrics DB.
        tools = [{"tool": tool, **_summary(calls, errors, elapsed)}
                 for tool, calls, errors, elapsed in by_tool if tool in TOOL_NAMES or tool == "other"]
        payload.update(status="observed" if rows else "empty", total=_summary(*counts), tools=tools)
    except (OSError, sqlite3.Error, ValueError, OverflowError, TypeError, IndexError):
        payload.update(status="unavailable", total={"calls": None, "errors": None, "avg_ms": None},
                       buckets=[{"start": start + i * step, "calls": None, "errors": None, "avg_ms": None}
                                for i in range(length)])
    return payload
