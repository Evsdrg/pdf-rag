"""Bounded, opt-in, read-only Web access to operator-registered Books.

This module is an adapter, not an alternative index/query/parser implementation.
All searches and source verification use the Books domain contract; no caller
can submit a registry, index, source, dictionary or sidecar native path.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

from . import books, books_sidecar
from .agent_paging import decode_cursor, encode_cursor, fingerprint
from .library import LibraryError

REGISTRY_ENV = "BOOKS_WEB_REGISTRY"
SIDECARS_ENV = "BOOKS_WEB_SIDECARS_JSON"
MAX_RESPONSE_BYTES = 128_000
MAX_CATALOG_ROOTS = 5
MAX_STATUS_CATEGORIES = 100
MAX_SNIPPET_CHARS = 1000
BASE_CAPABILITIES = ("list", "search", "read")
SIDE_MODES = ("exact", "quantity", "graph")


class CollectionError(Exception):
    def __init__(self, code, message, status=400):
        super().__init__(message)
        self.code = code
        self.status = status


def _fail(code, message, status=400):
    raise CollectionError(code, message, status)


def _supported():
    return (os.open in os.supports_dir_fd and all(
        hasattr(os, flag) for flag in ("O_NOFOLLOW", "O_DIRECTORY", "O_NONBLOCK")))


def _registry():
    value = os.getenv(REGISTRY_ENV, "")
    if not value:
        _fail("COLLECTIONS_DISABLED", "服务端未启用独立书籍库 Web 访问", 503)
    if not _supported():
        _fail("COLLECTIONS_UNSUPPORTED", "当前平台不支持安全原件回读；请使用 Linux / WSL2", 503)
    try:
        path = Path(value)
        if not path.is_absolute() or not path.is_file():
            raise ValueError
        return books.load_collection_registry(path)
    except (books.BooksError, OSError, RuntimeError, ValueError, TypeError, UnicodeError):
        _fail("COLLECTION_REGISTRY_UNAVAILABLE", "服务端登记的独立书籍库配置不可用，请检查部署配置", 503)


def _unique(pairs):
    out = {}
    for key, val in pairs:
        if key in out:
            raise ValueError
        out[key] = val
    return out


def _sidecars(collections):
    """Classify configured files; never create them, disclose paths or trust client paths."""
    value = os.getenv(SIDECARS_ENV, "")
    if not value:
        return {}, []
    try:
        if len(value.encode()) > 65_536:
            raise ValueError
        cfg = json.loads(value, object_pairs_hook=_unique)
        if not isinstance(cfg, dict) or set(cfg) - set(collections):
            raise ValueError
        result = {}
        for cid, entry in cfg.items():
            if not isinstance(entry, dict) or set(entry) - set(SIDE_MODES):
                raise ValueError
            if any(not isinstance(path, str) or len(path) > 4096 for path in entry.values()):
                raise ValueError
            for mode, path in entry.items():
                # Shared lexical-sidecar validator also rejects hard links,
                # nonregular files and overlaps with *all* registered roots.
                try:
                    resolved = books_sidecar._path(collections[cid], path, required=True)
                except books.BooksError:
                    continue
                result.setdefault(cid, {})[mode] = resolved
        warnings = []
        if sum(len(v) for v in result.values()) != sum(len(v) for v in cfg.values()):
            warnings.append("部分已配置侧车文件不可用；不提供对应查询模式")
        return result, warnings
    except (ValueError, TypeError, OSError, UnicodeError):
        return {}, ["侧车配置不可用；仅启用基础全文检索"]


def _profile(c, dictionary):
    return {"mode": "fts", "rerank": False, "ocr": False, "embedding": False,
            "lexicon": "word-dict-v1" if dictionary else "v1",
            "top_k": c.top_k, "max_per_doc": c.max_per_doc,
            "candidate_pool": c.candidate_pool, "max_chars": c.max_chars,
            "max_file_bytes": c.max_file_bytes}


def _summary(c, dictionary, sidecars, *, detail=False):
    roots = sorted(c.roots.values(), key=lambda r: r.root_id)
    preview = roots if detail else roots[:MAX_CATALOG_ROOTS]
    return {"id": c.collection_id, "kind": "books", "root_count": len(roots),
            "roots": [{"id": r.root_id, "source": r.source} for r in preview],
            "roots_truncated": len(preview) < len(roots),
            "capabilities": [*BASE_CAPABILITIES, *(m for m in SIDE_MODES if m in sidecars)],
            "profile": _profile(c, dictionary)}


def catalog():
    """Safe lightweight discovery; no SQLite, document or dictionary reads."""
    enabled = bool(os.getenv(REGISTRY_ENV))
    result = {"schema_version": 1, "enabled": enabled, "available": False,
              "collections": [], "warnings": []}
    if not enabled:
        return result
    try:
        collections, dictionaries = _registry()
        sidecars, warnings = _sidecars(collections)
    except CollectionError as exc:
        result["warnings"] = [str(exc)]
        return result
    result.update(available=True, warnings=warnings,
                  collections=[_summary(c, cid in dictionaries, sidecars.get(cid, {}))
                               for cid, c in sorted(collections.items())])
    # The registry itself is at most 100 collections / 100 roots per collection.
    # Discovery keeps all IDs and only a five-root preview per collection.
    return _check_size(result)


def _select(cid):
    collections, specs = _registry()
    if cid not in collections:
        _fail("COLLECTION_NOT_FOUND", "未登记该知识库", 404)
    sidecars, warnings = _sidecars(collections)
    try:
        c = books.select_collection(collections, specs, cid)
    except (books.BooksError, OSError, RuntimeError, ValueError, TypeError):
        _fail("COLLECTION_UNAVAILABLE", "知识库词典或配置契约不可用，请检查部署配置", 503)
    return c, specs, sidecars.get(cid, {}), warnings


def _size(value):
    return len(json.dumps(value, ensure_ascii=False, separators=(",", ":"),
                          allow_nan=False).encode())


def _check_size(value):
    if _size(value) > MAX_RESPONSE_BYTES:
        _fail("COLLECTION_RESPONSE_TOO_LARGE", "响应超出预算，请缩小范围或分块规模", 413)
    return value


def _snapshot(c):
    """Current stable generation + DB identity. Cursor only carries a hash."""
    try:
        st = c.database.stat()
        with books.connect(c) as conn:
            generation = int(books._metadata(conn, "generation"))
        end = c.database.stat()
        identity = (st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns)
        if identity != (end.st_dev, end.st_ino, end.st_size, end.st_mtime_ns, end.st_ctime_ns):
            _fail("COLLECTION_STALE_CURSOR", "索引正在变化，请重新读取首批记录", 409)
        return generation, fingerprint((c.contract, generation, identity))
    except (books.BooksError, OSError, ValueError, TypeError):
        _fail("COLLECTION_INDEX_UNAVAILABLE", "知识库索引不可用或契约已变化，请在本机检查", 503)


def _uninitialized(c):
    """Only a missing or genuinely empty dedicated directory is uninitialized."""
    try:
        if c.index_dir.is_symlink() or c.index_dir.resolve() != c.index_dir:
            return False
        return (not c.index_dir.exists()
                or (c.index_dir.is_dir() and next(iter(c.index_dir.iterdir()), None) is None))
    except (OSError, RuntimeError):
        return False


def _public_document(c, row):
    """Reject malformed index identity/path metadata instead of echoing it."""
    try:
        root = c.root(row["root_id"])
        books._relative(row["file"])
        if (row["collection"] != c.collection_id or row["source"] != root.source
                or row["format"] not in ("pdf", "md", "txt", "epub", "html")
                or not all(books.DIGEST_RE.fullmatch(row[key]) for key in ("doc_id", "version_id", "source_sha256"))):
            raise ValueError
        books._valid_segments(row["category"], allow_empty=True)
        books._valid_segments(row["source_category"], allow_empty=True)
    except (books.BooksError, KeyError, ValueError, TypeError):
        _fail("COLLECTION_INDEX_METADATA_INVALID", "知识库索引身份或路径元数据无效，请在本机检查", 503)


def status(cid):
    c, specs, sidecars, warnings = _select(cid)
    response = {"schema_version": 1, **_summary(c, cid in specs, sidecars, detail=True),
                "state": "unavailable", "warnings": warnings, "generation": None,
                "indexed_documents": None, "indexed_blocks": None, "indexed_source_bytes": None,
                "index_database_bytes": None, "format_counts": [], "root_counts": [],
                "categories": [], "categories_truncated": False}
    if "quantity" in sidecars:
        from . import books_quantity
        response["quantity_options"] = [{"concept": concept,
                                         "units": sorted(unit for unit, (name, _factor) in books_quantity.UNITS.items()
                                                         if name == concept)}
                                        for concept in sorted(books_quantity.CONCEPTS)]
    try:
        with books.connect(c) as conn:
            generation = int(books._metadata(conn, "generation"))
            count, blocks, size = conn.execute(
                "SELECT COUNT(*),COALESCE(SUM(blocks),0),COALESCE(SUM(size),0) FROM documents").fetchone()
            formats = conn.execute("SELECT format,COUNT(*) AS documents FROM documents GROUP BY format LIMIT 6").fetchall()
            roots = conn.execute("SELECT root_id,COUNT(*) AS documents FROM documents GROUP BY root_id LIMIT ?",
                                 (books.MAX_ROOTS + 1,)).fetchall()
            if (any(row["format"] not in ("pdf", "md", "txt", "epub", "html") for row in formats)
                    or any(row["root_id"] not in c.roots for row in roots)):
                raise ValueError
            categories = conn.execute(
                "SELECT category FROM documents GROUP BY category ORDER BY category LIMIT ?",
                (MAX_STATUS_CATEGORIES + 1,)).fetchall()
            # Category paths can themselves be large. Return a bounded prefix;
            # omit rather than slicing a path segment into a nonexistent category.
            category_options = []
            budget_used = 0
            for row in categories[:MAX_STATUS_CATEGORIES]:
                category = json.loads(row["category"])
                books._valid_segments(category, allow_empty=True)
                budget = _size(category) + 1
                if budget_used + budget > 32_000:
                    break
                category_options.append(category)
                budget_used += budget
            response.update(state="ready", generation=generation, indexed_documents=count,
                            indexed_blocks=blocks, indexed_source_bytes=size,
                            index_database_bytes=c.database.stat().st_size,
                            format_counts=[dict(r) for r in formats], root_counts=[dict(r) for r in roots],
                            categories=category_options, categories_truncated=len(category_options) < len(categories))
    except (books.BooksError, OSError, ValueError, TypeError):
        if _uninitialized(c):
            response["state"] = "uninitialized"
            response["warnings"] = [*warnings, "尚未建立索引，请使用本机 CLI 建库"]
        else:
            response["warnings"] = [*warnings, "知识库索引不可用或契约已变化，请在本机检查"]
    return _check_size(response)


def _bounded_group(payload, key, *, page=False, scope=None, revision=None):
    """Keep whole locators/items. Paging stays usable when byte budget truncates."""
    original = payload.pop(key)
    next_after = payload.pop("next_after", None) if page else None
    payload[key] = []
    payload["omitted_for_budget"] = len(original)
    if page:
        payload["next_cursor"] = None
    for row in original:
        payload[key].append(row)
        payload["omitted_for_budget"] -= 1
        if page:
            payload["next_cursor"] = encode_cursor(scope, revision, row["doc_id"])
        if _size(payload) > MAX_RESPONSE_BYTES:
            payload[key].pop()
            payload["omitted_for_budget"] += 1
            if page:
                payload["next_cursor"] = (encode_cursor(scope, revision, payload[key][-1]["doc_id"])
                                          if payload[key] else None)
            break
    if page and not payload["omitted_for_budget"]:
        payload["next_cursor"] = encode_cursor(scope, revision, next_after) if next_after else None
    if original and not payload[key]:
        _fail("COLLECTION_ITEM_TOO_LARGE", "单条文档元数据超出响应预算，请缩小文档范围", 413)
    return _check_size(payload)


def documents(cid, *, limit, cursor, **scope):
    c, _specs, _sidecars, _warnings = _select(cid)
    generation, revision = _snapshot(c)
    cursor_scope = ["books-list", cid, scope]
    try:
        after = decode_cursor(cursor, cursor_scope, revision, None)
        result = books.list_documents(c, limit=limit, after=after, expected_generation=generation, **scope)
    except LibraryError as exc:
        _fail("COLLECTION_" + exc.code, str(exc), 409 if exc.code == "STALE_CURSOR" else 400)
    except (books.BooksError, OSError, ValueError, TypeError):
        if _snapshot(c) != (generation, revision):
            _fail("COLLECTION_STALE_CURSOR", "索引正在变化，请重新读取首批记录", 409)
        _fail("COLLECTION_LIST_FAILED", "文档列表不可用，请检查筛选或知识库索引")
    if _snapshot(c) != (generation, revision):
        _fail("COLLECTION_STALE_CURSOR", "索引正在变化，请重新读取首批记录", 409)
    for row in result["documents"]:
        _public_document(c, row)
    return _bounded_group({"schema_version": 1, **result}, "documents",
                          page=True, scope=cursor_scope, revision=revision)


def _snippet(row):
    # Exact original text remains available only through the version-pinned read.
    text = row.pop("text")
    row["snippet"] = text[:MAX_SNIPPET_CHARS]
    row["snippet_truncated"] = len(text) > MAX_SNIPPET_CHARS


def _quantity_groups(result):
    groups = {key: result.pop(key) for key in ("matches", "unknown")}
    for key in groups:
        result[key] = []
    result["omitted_for_budget"] = {k: len(v) for k, v in groups.items()}
    for key, rows in groups.items():
        for row in rows:
            _snippet(row)
            result[key].append(row)
            result["omitted_for_budget"][key] -= 1
            if _size(result) > MAX_RESPONSE_BYTES:
                result[key].pop()
                result["omitted_for_budget"][key] += 1
                if key == "matches" and not result[key]:
                    _fail("COLLECTION_ITEM_TOO_LARGE", "数值匹配单条证据超出预算", 413)
                break
    return _check_size(result)


def search(cid, *, query, match, top_k, mode, quantity=None, **scope):
    c, _specs, sidecars, _warnings = _select(cid)
    if mode != "fts" and mode not in sidecars:
        _fail("COLLECTION_MODE_UNAVAILABLE", "此知识库未启用对应查询模式", 400)
    # Do not silently ignore quantity constraints in another mode.
    if (quantity is not None) != (mode == "quantity"):
        _fail("COLLECTION_QUANTITY_REQUIRED", "数值约束仅用于显式数值检索", 400)
    if mode == "exact" and match != "all":
        _fail("COLLECTION_MATCH_UNSUPPORTED", "精确标识符检索不使用 OR 或自然问句模式")
    _snapshot(c)
    try:
        if mode == "fts":
            out = books.search(c, query, top_k=top_k, match=match, **scope)
        elif mode == "exact":
            from . import books_exact
            out = books_exact.search(c, sidecars["exact"], query, top_k=top_k, **scope)
        elif mode == "quantity":
            from . import books_quantity
            out = books_quantity.search(c, sidecars["quantity"], query, quantity,
                                        top_k=top_k, match=match, **scope)
        elif mode == "graph":
            from . import graph_sidecar
            # Graph stays explicitly opt-in and fill-only in Web; never replaces
            # baseline positions or extends an empty lexical result.
            out = graph_sidecar.search(c, sidecars["graph"], query, graph=True,
                                       fill_only=True, top_k=top_k, match=match, **scope)
        else:
            _fail("COLLECTION_MODE_UNAVAILABLE", "不支持此查询模式")
    except (books.BooksError, OSError, ValueError, TypeError):
        # The underlying exceptions may contain native paths or driver details;
        # do not echo them over HTTP. No fallback to another query mode.
        _fail("COLLECTION_SEARCH_FAILED", "查询条件无效、索引/侧车不可用或已变化；请调整查询或检查索引", 400)
    out["schema_version"] = 1
    if mode == "quantity":
        for key in ("matches", "unknown"):
            for row in out[key]:
                _public_document(c, row)
        return _quantity_groups(out)
    for row in out["results"]:
        _public_document(c, row)
        _snippet(row)
    return _bounded_group(out, "results")


def read(cid, *, doc_id, block_id, expected_version):
    c, _specs, _sidecars, _warnings = _select(cid)
    try:
        result = books.read_block(c, doc_id, block_id, expected_version=expected_version)
    except (books.BooksError, OSError, ValueError, TypeError):
        _fail("COLLECTION_EVIDENCE_STALE", "文档/块不再匹配、原件不可读或核验失败；不要引用旧片段", 409)
    _public_document(c, result)
    return _check_size({"schema_version": 1, **result})
