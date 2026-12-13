"""Persistent links between external products and local source documents."""
import hashlib
import json
import os
import re
import tempfile
import threading
from pathlib import Path

from . import config, doc_utils, library
from .file_guard import file_guard

_FORMAT_VERSION = 1
_MAX_BYTES = 8 * 1024 * 1024
_LOCK = threading.RLock()
_HEX32 = re.compile(r"^[0-9a-f]{32}$")
_HEX64 = re.compile(r"^[0-9a-f]{64}$")


def _path() -> Path:
    # Keep provider state beside settings so tests and data-volume backups isolate it.
    return Path(config.SETTINGS_FILE).parent / "source_bindings.json"


def _empty() -> dict:
    return {"version": _FORMAT_VERSION, "bindings": []}


def _read() -> dict:
    path = _path()
    if not path.is_file():
        return _empty()
    if path.stat().st_size > _MAX_BYTES:
        raise ValueError("source_bindings.json 超过大小上限")
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict) or value.get("version") != _FORMAT_VERSION:
        raise ValueError("source_bindings.json 版本不受支持")
    bindings = value.get("bindings")
    if not isinstance(bindings, list):
        raise ValueError("source_bindings.json 格式无效")
    try:
        value["bindings"] = [_binding(**row) for row in bindings]
    except (TypeError, ValueError) as exc:
        raise ValueError("source_bindings.json 关联记录无效") from exc
    return value


def _write(value: dict) -> None:
    path = _path()
    path.parent.mkdir(parents=True, exist_ok=True)
    data = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(data) > _MAX_BYTES:
        raise ValueError("商品关联数据超过大小上限")
    fd, name = tempfile.mkstemp(prefix="source_bindings_", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(name, path)
    finally:
        try:
            os.unlink(name)
        except FileNotFoundError:
            pass


def list_bindings(*, provider: str = "", external_id: str = "") -> list[dict]:
    with _LOCK:
        rows = _read()["bindings"]
    return [dict(row) for row in rows
            if (not provider or row.get("provider") == provider)
            and (not external_id or row.get("external_id") == external_id)]


def _binding(*, provider: str, external_id: str, document_id: str, file: str,
             md5: str, sha256: str, name: str = "", kind: str = "spec",
             model_no: str = "", category: str = "", size: int = 0) -> dict:
    if not all(isinstance(s, str) and s for s in (provider, external_id, document_id, file)):
        raise ValueError("商品关联标识和路径必须是非空字符串")
    if not all(isinstance(s, str) for s in (name, kind, model_no, category)):
        raise ValueError("商品关联元数据必须是字符串")
    normalized = file.replace("\\", "/")
    if (not normalized.lower().endswith(".pdf") or len(normalized) > 1024
            or ":" in normalized or "\x00" in normalized
            or any(part in ("", ".", "..") for part in normalized.split("/"))):
        raise ValueError("商品文档必须是库内 PDF 相对路径")
    if not _HEX32.fullmatch(md5) or not _HEX64.fullmatch(sha256):
        raise ValueError("文档 MD5 或 SHA-256 格式无效")
    if not isinstance(size, int) or isinstance(size, bool) or size < 0:
        raise ValueError("size 必须是非负整数")
    return {"provider": provider, "external_id": external_id,
            "document_id": document_id, "file": normalized, "md5": md5,
            "sha256": sha256, "name": name, "kind": kind,
            "model_no": model_no, "category": category, "size": size}


def _key(row: dict) -> tuple[str, str, str, str]:
    return row["provider"], row["external_id"], row["document_id"], row["sha256"]


def _upsert(items: list[dict]) -> None:
    # replace 只保证读者看见完整 JSON;跨进程读改写还需要锁住独立、不被替换的文件。
    with _LOCK, file_guard(_path().with_suffix(".lock")):
        value = _read()
        edges = {_key(row): row for row in value["bindings"]}
        edges.update((_key(row), row) for row in items)
        value["bindings"] = list(edges.values())
        _write(value)


def bind_document(**fields) -> dict:
    """Create or refresh one product-to-document edge, keyed by content hash."""
    row = _binding(**fields)
    if not row["file"].startswith(doc_utils.EXTERNAL_FILE_PREFIX) and not matches(row["file"], row):
        raise ValueError("绑定已有手册时文件内容必须与索引及下载内容一致")
    _upsert([row])
    return row


def export_payload() -> dict:
    with _LOCK:
        return _read()


def merge_payload(value: dict) -> int:
    if not isinstance(value, dict) or value.get("version") != _FORMAT_VERSION:
        raise ValueError("数据包中的商品关联版本不受支持")
    items = value.get("bindings")
    if not isinstance(items, list):
        raise ValueError("数据包中的商品关联格式无效")
    return merge_bindings(items)


def merge_bindings(items: list[dict]) -> int:
    """Merge validated bundle bindings without replacing local provider state."""
    rows = []
    verified = {}
    for item in items:
        try:
            row = _binding(**item)
        except (TypeError, ValueError):
            continue
        key = row["file"], row["md5"], row["sha256"]
        if key not in verified:
            verified[key] = matches(row["file"], row)
        if verified[key]:
            rows.append(row)
    if rows:
        _upsert(rows)
    return len(rows)


def indexed_pdfs() -> dict[str, tuple[str, ...]]:
    """Cache a projection by content, without adding hash fields to the public file list."""
    table = library.get_table()
    if table is None:
        return {}

    def build():
        by_hash: dict[str, set[str]] = {}
        for row in library.scan_columns(table, ["file", "md5"]):
            if row["md5"] and row["file"].lower().endswith(".pdf"):
                by_hash.setdefault(row["md5"], set()).add(row["file"])
        return {key: tuple(sorted(paths)) for key, paths in by_hash.items()}

    return library.cached("provider_pdfs", table, build)


def matches(file: str, row: dict) -> bool:
    """An index MD5 is only a candidate. Verify both hashes against current source bytes."""
    try:
        full = doc_utils.resolve_source(file)
        return (os.path.isfile(full) and full.lower().endswith(".pdf")
                and document_hashes(full)[:2] == (row["md5"], row["sha256"]))
    except (OSError, ValueError):
        return False


def locate(row: dict, index: dict[str, tuple[str, ...]]) -> tuple[str | None, bool]:
    """Prefer the original indexed path, then a verified rename, then an unindexed file."""
    paths = index.get(row["md5"], ())
    original = row.get("file")
    if original in paths and matches(original, row):
        return original, True
    for path in paths:
        if path != original and matches(path, row):
            return path, True
    if original and original not in paths and matches(original, row):
        return original, False
    return None, False


def document_hashes(path: str | os.PathLike) -> tuple[str, str, int]:
    md5, sha256 = hashlib.md5(), hashlib.sha256()
    size = 0
    with open(path, "rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            size += len(block)
            md5.update(block)
            sha256.update(block)
    return md5.hexdigest(), sha256.hexdigest(), size
