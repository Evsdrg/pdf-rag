"""Bounded, local-only summary. It is not the detailed /v2/status health scan."""
from __future__ import annotations

import json
import os
import re
import shutil
import stat
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Response
from pydantic import BaseModel, Field

from . import collection_service, config, doc_utils, index_profile, ingest_lock, library, provider_service

TTL_SECONDS = 60
_IS_WINDOWS = os.name == "nt"
MAX_ENTRIES = 100_000
MAX_ROWS = 200_000
MAX_ROOTS = 128
MAX_DEPTH = 128
MAX_DEVICES = 64
SCAN_SECONDS = 2.0
MAX_STATE_BYTES = 512 * 1024
ScanStatus = Literal["complete", "partial", "unavailable"]
IndexStatus = Literal["ready", "degraded", "missing", "unknown"]


class Warning(BaseModel):
    code: str
    message: str


class Documents(BaseModel):
    status: ScanStatus
    files: int | None = None
    pdf: int | None = None
    markdown: int | None = None


class Indexed(Documents):
    chunks: int | None = None
    health: IndexStatus = "unknown"
    fts_ready: bool | None = None


class StorageMeasure(BaseModel):
    status: ScanStatus
    logical_bytes: int | None = None


class Volume(BaseModel):
    labels: list[str]
    total_bytes: int | None
    free_bytes: int | None


class Storage(BaseModel):
    source: StorageMeasure
    index: StorageMeasure
    volumes: list[Volume]
    volumes_complete: bool


class Task(BaseModel):
    phase: Literal["idle", "preparing", "extracting", "indexing", "done", "partial", "failed", "interrupted", "unknown"]
    active: bool | None = None
    # These are recorded values, not a promise that a just-started job has updated state.
    finished_at: str | None = None
    done: int | None = None
    total: int | None = None
    errors: int | None = None


class Source(BaseModel):
    name: str
    enabled: bool


class Overview(BaseModel):
    schema_version: Literal[1] = 1
    service: Literal["ok"] = "ok"
    sampled_at: str
    refresh_after_seconds: int = TTL_SECONDS
    index_profile: Literal["full", "fts_only", "unknown"]
    source: Documents
    indexed: Indexed
    unindexed_files: int | None
    missing_source_files: int | None
    storage: Storage
    task: Task
    last_ingest: str | None
    providers: list[Source] | None
    # Independent Books indices must not be mixed into datasheet counts.
    collections: list[str] | None = None
    warnings: list[Warning] = Field(default_factory=list)


class BudgetExhausted(Exception):
    pass


class Budget:
    def __init__(self, limit: int = MAX_ENTRIES):
        self.limit = limit
        self.seen = 0
        self.deadline = time.monotonic() + SCAN_SECONDS

    def check(self, *, count: int = 0) -> None:
        self.seen += count
        if self.seen > self.limit or time.monotonic() >= self.deadline:
            raise BudgetExhausted


def _warn(warnings: list[Warning], code: str, message: str) -> None:
    if not any(item.code == code for item in warnings):
        warnings.append(Warning(code=code, message=message))


class Volumes:
    """Group by st_dev, not by root count. Never return paths or device identifiers."""
    def __init__(self):
        self.rows: dict[int, Volume] = {}
        self.complete = True

    def note(self, path, label: str, info: os.stat_result | None = None) -> None:
        try:
            if info is None:
                info = os.stat(path)
            device = info.st_dev
            if device == 0 and _IS_WINDOWS:
                # Windows os.DirEntry.stat() always sets st_dev to 0. Avoid
                # creating a phantom device "0" when the root volume is already
                # noted, and fall back to os.stat() only for an unnoted label.
                if any(label in row.labels for row in self.rows.values()):
                    return
                device = os.stat(path).st_dev
            if device in self.rows:
                labels = self.rows[device].labels
                if label not in labels:
                    labels.append(label)
                return
            if len(self.rows) >= MAX_DEVICES:
                self.complete = False
                return
            try:
                usage = shutil.disk_usage(path)
                total, free = usage.total, usage.free
            except OSError:
                total = free = None
                self.complete = False
            self.rows[device] = Volume(labels=[label], total_bytes=total, free_bytes=free)
        except OSError:
            self.complete = False


def _walk(root: str, budget: Budget, *, source: bool, exclude: tuple[str, ...] = ()):
    """Stream directory entries without building an unbounded os.walk names list.

    Every entry (including non-documents) consumes budget. A filesystem syscall
    itself may block on a failing mount; deadline is checked between operations.
    """
    internal = source and root == os.path.realpath(config.PDF_ROOT)
    default_external = source and root == os.path.realpath(config.EXTERNAL_ROOT)

    def walk(directory: str, depth: int):
        budget.check()
        if depth > MAX_DEPTH:
            raise BudgetExhausted
        with os.scandir(directory) as entries:
            for entry in entries:
                budget.check(count=1)
                if source and depth == 0:
                    if ((internal and entry.name == "external")
                            or (default_external and entry.name.casefold() == "@roots")):
                        raise ValueError("reserved source name")
                elif not source and depth == 0 and library.is_index_workspace(entry.name):
                    continue
                if source and entry.name in config.SKIP_DIRS and entry.is_dir(follow_symlinks=False):
                    continue
                # Junctions may bypass is_symlink()/follow_symlinks=False on Windows.
                if os.path.isjunction(entry.path):
                    if source:
                        raise ValueError("junction")
                    continue
                info = entry.stat(follow_symlinks=False)
                if stat.S_ISDIR(info.st_mode):
                    if any(os.path.realpath(entry.path) == item for item in exclude):
                        continue
                    yield from walk(entry.path, depth + 1)
                    continue
                if source:
                    if not entry.name.lower().endswith((".pdf", *doc_utils.MD_SUFFIXES)):
                        continue
                    relative = os.path.relpath(entry.path, root).replace(os.sep, "/")
                    doc_utils._check_relative(relative)
                    if stat.S_ISLNK(info.st_mode):
                        # Match the ingest namespace, but never stat a link outside its root.
                        resolved = doc_utils.resolve_under(root, relative)
                        info = os.stat(resolved)
                    if not stat.S_ISREG(info.st_mode):
                        raise ValueError("not a regular document")
                    yield entry.path, relative, info
                elif stat.S_ISREG(info.st_mode):
                    yield entry.path, "", info
    yield from walk(root, 0)


def _source_roots(indexed_paths: set[str] | None) -> tuple[list[tuple[str, str, str]], bool]:
    external = doc_utils.external_roots()
    roots = [(os.path.realpath(config.PDF_ROOT), "", "内部文档")]
    known = True
    used = set()
    for path in indexed_paths or ():
        if path.startswith(doc_utils.EXTERNAL_FILE_PREFIX):
            try:
                used.add(doc_utils.external_parts(path)[0])
            except ValueError as exc:
                known = False
            except FileNotFoundError:
                known = False
    for key, root in external.items():
        if key == "default" and key not in used and not os.path.lexists(config.EXTERNAL_ROOT):
            # If indexed metadata is incomplete, cannot prove this root was unused.
            if indexed_paths is None:
                known = False
            continue
        roots.append((root, doc_utils.external_prefix(key), "外部文档/" + key))
    return roots, known


def _source(indexed_paths: set[str] | None, volumes: Volumes, warnings: list[Warning]):
    paths: set[str] = set()
    pdf = md = total = 0
    complete = True
    started = False
    budget = Budget(MAX_ENTRIES)
    try:
        roots, complete = _source_roots(indexed_paths)
    except (OSError, ValueError, RuntimeError):
        roots, complete = [], False
    if len(roots) > MAX_ROOTS:
        complete = False
        roots = roots[:MAX_ROOTS]
        _warn(warnings, "SOURCE_SCAN_LIMIT", "源目录过多，仅展示已采样数量。")
    for root, prefix, label in roots:
        try:
            doc_utils.require_source_directory(root)
            started = True
            volumes.note(root, label)
            index_root = os.path.realpath(config.DB_PATH)
            if Path(index_root).is_relative_to(root) or Path(root).is_relative_to(index_root):
                # Do not double-count or traverse an index as a corpus. Bad
                # layouts require operator correction; no inferred differences.
                raise ValueError("overlapping source and index")
            for path, relative, info in _walk(root, budget, source=True):
                logical = prefix + relative
                if logical in paths:
                    complete = False
                    continue
                paths.add(logical)
                if doc_utils.is_markdown(logical):
                    md += 1
                else:
                    pdf += 1
                total += info.st_size
                volumes.note(path, label, info)
        except BudgetExhausted:
            complete = False
            volumes.complete = False
            _warn(warnings, "SOURCE_SCAN_LIMIT", "源文件扫描达到本次采样预算，计数可能偏小。")
            break
        except (OSError, ValueError, RuntimeError):
            complete = False
            volumes.complete = False
            _warn(warnings, "SOURCE_SCAN_INCOMPLETE", "部分源目录或文件未能读取，请检查挂载和来源配置。")
    if not complete:
        volumes.complete = False
        _warn(warnings, "SOURCE_SCAN_INCOMPLETE", "源目录采样不完整，不能判断待入库与缺源数量。")
    status = "complete" if complete else "partial" if started else "unavailable"
    values = Documents(status=status, files=len(paths), pdf=pdf, markdown=md) if started or complete else Documents(status=status)
    return values, StorageMeasure(status=status, logical_bytes=total if started or complete else None), paths


def _indexed(warnings: list[Warning], profile: str):
    paths: set[str] = set()
    chunks = None
    try:
        # library.get_table hides failed table opens; distinguish a truly empty
        # DB from an unopenable chunks table using the lower-level connection.
        db_path = Path(config.DB_PATH)
        if not os.path.lexists(db_path):
            return Indexed(status="complete", files=0, pdf=0, markdown=0, chunks=0, health="missing"), paths
        if not db_path.is_dir():
            raise OSError("not a directory")
        db = library.get_db()
        if db is None:
            return Indexed(status="complete", files=0, pdf=0, markdown=0, chunks=0, health="missing"), paths
        table = library.get_table()
        if table is None:
            raise RuntimeError("table unavailable")
        chunks = table.count_rows()
        fts = None
        try:
            indices = table.list_indices()
            fts = any("FTS" in str(i.index_type).upper() or "INVERT" in str(i.index_type).upper()
                      for i in indices)
        except Exception:
            _warn(warnings, "FTS_STATE_UNKNOWN", "全文索引状态不可读，请查看索引详情。")
        health = "unknown" if profile == "unknown" or fts is None else "ready" if fts else "degraded"
        if fts is False:
            _warn(warnings, "FTS_NOT_READY", "主表未发现全文索引，请查看索引详情。")
        budget = Budget(MAX_ROWS)
        sampled = 0
        complete = chunks <= MAX_ROWS
        if chunks:
            try:
                # Do not load text, embedding or all metadata. Only the file
                # column is materialised in bounded batches.
                for batch in table.search().select(["file"]).limit(min(chunks, MAX_ROWS)).to_batches(batch_size=1024):
                    budget.check(count=batch.num_rows)
                    for path in batch.column(0).to_pylist():
                        if isinstance(path, str) and len(path) <= 4096:
                            paths.add(path.replace("\\", "/"))
                        else:
                            complete = False
                    sampled += batch.num_rows
            except BudgetExhausted:
                complete = False
            complete = complete and sampled == chunks
        if not complete:
            _warn(warnings, "INDEX_METADATA_LIMIT", "索引文件元数据采样不完整，文件数可能偏小。")
        markdown = sum(doc_utils.is_markdown(path) for path in paths)
        return Indexed(status="complete" if complete else "partial", files=len(paths),
                       pdf=len(paths) - markdown, markdown=markdown, chunks=chunks,
                       health=health, fts_ready=fts), paths
    except Exception:
        _warn(warnings, "INDEX_UNAVAILABLE", "索引元数据不可读，请查看索引详情。")
        return Indexed(status="unavailable", chunks=chunks), paths


def _storage(volumes: Volumes, warnings: list[Warning]) -> StorageMeasure:
    root = os.path.realpath(config.DB_PATH)
    total = 0
    started = False
    try:
        if not os.path.lexists(config.DB_PATH):
            return StorageMeasure(status="complete", logical_bytes=0)
        doc_utils.require_source_directory(root)
        volumes.note(root, "活动索引")
        started = True
        for path, _, info in _walk(root, Budget(MAX_ENTRIES), source=False):
            total += info.st_size
            volumes.note(path, "活动索引", info)
        return StorageMeasure(status="complete", logical_bytes=total)
    except BudgetExhausted:
        _warn(warnings, "INDEX_STORAGE_LIMIT", "索引目录达到本次采样预算，大小可能偏小。")
    except (OSError, ValueError, RuntimeError):
        _warn(warnings, "INDEX_STORAGE_UNAVAILABLE", "索引目录采样不完整，请检查存储。")
    volumes.complete = False
    return StorageMeasure(status="partial" if started else "unavailable",
                          logical_bytes=total if started else None)


def _date(value) -> str | None:
    if not isinstance(value, str) or len(value) > 64:
        return None
    try:
        return datetime.fromisoformat(value).isoformat(timespec="seconds")
    except ValueError:
        return None


def _number(value) -> int | None:
    return value if type(value) is int and value >= 0 else None


STATE_PATH = Path(__file__).resolve().parent.parent / "run_state.json"


def active_ingest() -> bool | None:
    try:
        return bool(ingest_lock.busy(ingest_lock.LOCK_FILE))
    except (OSError, ValueError, OverflowError):
        return None


def _task() -> Task:
    try:
        with STATE_PATH.open("rb") as handle:
            raw = handle.read(MAX_STATE_BYTES + 1)
        state = json.loads(raw) if len(raw) <= MAX_STATE_BYTES else {}
        if not isinstance(state, dict):
            state = {}
    except (OSError, ValueError):
        state = {}
    active = active_ingest()
    phase = state.get("phase")
    if active is True and phase not in ("extracting", "indexing"):
        phase = "preparing"
    elif active is False and phase in ("extracting", "indexing"):
        phase = "interrupted"
    elif phase not in ("extracting", "indexing", "done", "partial", "failed"):
        phase = "idle" if active is False else "unknown"
    # Never display old counts as progress of a just-started job.
    if phase == "preparing":
        state = {}
    return Task(phase=phase, active=active, finished_at=_date(state.get("finished_at")),
                done=_number(state.get("done")), total=_number(state.get("total_files")),
                errors=_number(state.get("error_count")))


def sample() -> Overview:
    warnings: list[Warning] = []
    profile = index_profile.profile()
    if profile == "unknown":
        _warn(warnings, "INDEX_PROFILE_UNKNOWN", "无法确认索引模式，请查看索引详情。")
    volumes = Volumes()
    indexed, indexed_paths = _indexed(warnings, profile)
    source, source_bytes, source_paths = _source(indexed_paths if indexed.status == "complete" else None,
                                                 volumes, warnings)
    index_bytes = _storage(volumes, warnings)
    comparable = source.status == indexed.status == "complete"
    try:
        # Registry metadata only; no product calls, credentials or capabilities.
        rows = provider_service.list_providers()["providers"]
        providers = [Source(name=item["name"], enabled=item["enabled"])
                     for item in rows[:MAX_ROOTS]
                     if re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}", item["name"])]
        if len(providers) != len(rows):
            _warn(warnings, "PROVIDERS_INCOMPLETE", "部分来源名称不可展示或超出列表限制。")
    except Exception:
        providers = None
        _warn(warnings, "PROVIDERS_UNKNOWN", "数据源注册信息不可读。")
    try:
        catalog = collection_service.catalog()
        collections = [row["id"] for row in catalog["collections"]] if catalog["available"] else (
            None if catalog["enabled"] else [])
        if collections is None:
            _warn(warnings, "COLLECTIONS_UNKNOWN", "已配置独立书籍库，但登记信息暂不可读。")
    except (collection_service.CollectionError, OSError, ValueError, KeyError, TypeError):
        collections = None
        _warn(warnings, "COLLECTIONS_UNKNOWN", "独立书籍库登记信息不可读。")
    history = library.read_ingest_history()
    task = _task()
    last = _date(history[-1].get("time")) if history else None
    return Overview(sampled_at=datetime.now(timezone.utc).isoformat(timespec="seconds"), index_profile=profile,
                    source=source, indexed=indexed,
                    unindexed_files=len(source_paths - indexed_paths) if comparable else None,
                    missing_source_files=len(indexed_paths - source_paths) if comparable else None,
                    storage=Storage(source=source_bytes, index=index_bytes,
                                    volumes=list(volumes.rows.values()), volumes_complete=volumes.complete),
                    task=task, last_ingest=last or task.finished_at, providers=providers, collections=collections,
                    warnings=warnings)


# One computation per expiry in this process; concurrent HTTP callers share it.
# This avoids a per-poll disk walk and holds no Lance native handles in the cache.
_LOCK = threading.Lock()
_cached: tuple[float, Overview] | None = None


def snapshot() -> Overview:
    global _cached
    with _LOCK:
        now = time.monotonic()
        if _cached is None or now - _cached[0] >= TTL_SECONDS:
            result = sample()
            _cached = (time.monotonic(), result)
        return _cached[1]


router = APIRouter(tags=["overview"])


@router.get("/api/overview", response_model=Overview)
def overview(response: Response) -> Overview:
    # The backend owns freshness/coalescing; avoid an extra proxy cache layer.
    response.headers["Cache-Control"] = "no-store"
    return snapshot()
