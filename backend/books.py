"""Independent, local-only books collection (SQLite FTS5).
No imports of legacy config/retrieval/ingest, and no model or network client.
"""
from __future__ import annotations

import argparse
from contextlib import closing, contextmanager
from dataclasses import dataclass, replace
from functools import cached_property
import hashlib
import json
import os
from pathlib import Path
import re
import sqlite3
import stat
import sys
import tempfile
import unicodedata

from . import books_lexicon

SCHEMA_VERSION = 1
DB_FILENAME = "books.sqlite3"
ID_RE = re.compile(r"[a-z][a-z0-9_-]{0,63}\Z")
DIGEST_RE = re.compile(r"[0-9a-f]{64}\Z")
SQLITE_BUSY_MS = 10_000
MAX_QUERY_CHARS = 1024
MAX_QUERY_TOKENS = 128
MAX_QUERY_HITS = 50
MAX_CATEGORY_DEPTH = 64
MAX_SCAN_FILES = 100_000
MAX_LIST_LIMIT = 500
MAX_BLOCKS_PER_FILE = 500_000
MAX_DB_JSON = 2 * 1024 * 1024
MAX_BLOCK_JSON = 64 * 1024
MAX_ROOTS = 100
MAX_COLLECTIONS = 100


class BooksError(Exception):
    """An invalid configuration, stale source, or unavailable collection."""
    pass


def _id(value, label):
    if not isinstance(value, str) or not ID_RE.fullmatch(value):
        raise BooksError(f"invalid {label}; expected [a-z][a-z0-9_-]{{0,63}}")
    return value


def _int(value, lo, hi, label):
    if type(value) is not int or not lo <= value <= hi:
        raise BooksError(f"{label} must be an integer in [{lo}, {hi}]")
    return value


def _object(value, fields, required, label):
    if not isinstance(value, dict) or value.keys() - fields or required - value.keys():
        raise BooksError(f"invalid or unknown fields for {label}")
    return value


def _canonical_json(value):
    try:
        return json.dumps(value, ensure_ascii=False, sort_keys=True, allow_nan=False, separators=(",", ":"))
    except (TypeError, ValueError) as exc:
        raise BooksError("non-JSON document metadata") from exc


def _json_field(value, limit=MAX_DB_JSON):
    out = _canonical_json(value)
    if len(out.encode()) > limit:
        raise BooksError("document metadata or locator exceeds index limit")
    return out


def _hash(value):
    return hashlib.sha256(_canonical_json(value).encode()).hexdigest()


def _valid_segments(value, *, allow_empty=False):
    if not isinstance(value, (list, tuple)) or (not value and not allow_empty) or len(value) > MAX_CATEGORY_DEPTH:
        raise BooksError("expected category path as non-empty segment array")
    for item in value:
        if (not isinstance(item, str) or not item or len(item.encode()) > 512
                or any(ord(c) < 32 or 127 <= ord(c) <= 159 for c in item)):
            raise BooksError("invalid category segment")
    return tuple(value)


def _relative(value):
    """Strict relative POSIX paths, even on Windows. No normalization of traversal."""
    if not isinstance(value, str) or not value or len(value.encode()) > 4096:
        raise BooksError("invalid relative file path")
    parts = value.split("/")
    if any(not x or x in (".", "..") or ":" in x or "\\" in x
           or any(ord(c) < 32 or 127 <= ord(c) <= 159 for c in x) for x in parts):
        raise BooksError("invalid relative file path")
    return parts


def _resolved_absolute(value, label):
    if not isinstance(value, str) or not value or "\x00" in value:
        raise BooksError(f"invalid {label} path")
    p = Path(value)
    if not p.is_absolute():
        raise BooksError(f"{label} path must be absolute")
    if p.is_symlink():
        raise BooksError(f"{label} cannot be a symlink")
    try:
        return p.resolve()
    except (OSError, RuntimeError) as exc:
        raise BooksError(f"{label} path cannot be resolved") from exc


def _overlap(a, b):
    return a.is_relative_to(b) or b.is_relative_to(a)


@dataclass(frozen=True)
class Rule:
    source_prefix: tuple[str, ...]
    category: tuple[str, ...]


@dataclass(frozen=True)
class SourceRoot:
    root_id: str
    path: Path
    source: str
    rules: tuple[Rule, ...]

    @cached_property
    def _categories(self):
        return {rule.source_prefix: rule.category for rule in self.rules}

    def classify(self, rel):
        raw = tuple(_relative(rel)[:-1])
        for depth in range(min(len(raw), MAX_CATEGORY_DEPTH), -1, -1):
            category = self._categories.get(raw[:depth])
            if category is not None:
                return raw, category
        return raw, ()

    def file_path(self, rel):
        parts = _relative(rel)
        try:
            if self.path.resolve(strict=True) != self.path or not self.path.is_dir():
                raise BooksError("source root missing or changed")
            file = self.path
            for part in parts:
                file = file / part
                mode = file.lstat().st_mode
                if stat.S_ISLNK(mode):
                    raise BooksError("symlinks are not allowed in source paths")
            if not stat.S_ISREG(mode) or file.resolve(strict=True) != file or not file.is_relative_to(self.path):
                raise BooksError("source is not an ordinary file under configured root")
            return file
        except (OSError, RuntimeError) as exc:
            raise BooksError("source file missing or inaccessible") from exc


@dataclass(frozen=True)
class Collection:
    collection_id: str
    index_dir: Path
    roots: dict[str, SourceRoot]
    max_chars: int
    max_file_bytes: int
    top_k: int
    max_per_doc: int
    candidate_pool: int
    lexicon: books_lexicon.WordLexicon | None = None
    # Operator path protections, not part of token/collection index contract.
    protected_paths: tuple[Path, ...] = ()

    @property
    def database(self):
        return self.index_dir / DB_FILENAME

    @property
    def contract(self):
        # Query-only limits intentionally not included: tuning them does not require rebuilding.
        return _hash([SCHEMA_VERSION, self.collection_id, self.max_chars, self.max_file_bytes,
                      [(r.root_id, str(r.path), r.source,
                        sorted((q.source_prefix, q.category) for q in r.rules))
                       for r in sorted(self.roots.values(), key=lambda r: r.root_id)],
                      "sqlite-fts5-cjk-v1" if self.lexicon is None else self.lexicon.contract_tag])

    def root(self, name):
        if name not in self.roots:
            raise BooksError("unknown source root")
        return self.roots[name]


def load_collection_registry(config_path):
    """Validate all trusted operator collection contracts without opening indexes or dictionaries.

    Returns internal objects and dictionary specifications, not a public payload.
    Callers must never serialize the operator-controlled native paths.
    """
    try:
        p = Path(config_path)
        if p.stat().st_size > MAX_DB_JSON:
            raise BooksError("collection registry is too large")
        def unique(pairs):
            out = {}
            for key, val in pairs:
                if key in out:
                    raise BooksError("duplicate JSON field")
                out[key] = val
            return out
        data = json.loads(p.read_text(encoding="utf-8"), object_pairs_hook=unique)
    except (OSError, UnicodeError, ValueError) as exc:
        raise BooksError("cannot read collection registry") from exc
    _object(data, {"schema_version", "collections"}, {"schema_version", "collections"}, "registry")
    if type(data["schema_version"]) is not int or data["schema_version"] != SCHEMA_VERSION:
        raise BooksError("unsupported registry schema")
    rows = data["collections"]
    if not isinstance(rows, list) or not 1 <= len(rows) <= MAX_COLLECTIONS:
        raise BooksError("invalid collection list")
    collections = {}
    lexicon_specs = {}
    for row in rows:
        _object(row, {"id", "index_dir", "roots", "ingest_profile", "query_profile"},
                {"id", "index_dir", "roots", "ingest_profile", "query_profile"}, "collection")
        cid = _id(row["id"], "collection id")
        if cid in collections:
            raise BooksError("duplicate collection id")
        index_dir = _resolved_absolute(row["index_dir"], "collection index")
        if not isinstance(row["roots"], list) or not 1 <= len(row["roots"]) <= MAX_ROOTS:
            raise BooksError("invalid roots list")
        roots = {}
        for spec in row["roots"]:
            _object(spec, {"id", "path", "source", "category_map"},
                    {"id", "path", "source"}, "source root")
            rid = _id(spec["id"], "root id")
            if rid in roots:
                raise BooksError("duplicate root id")
            rootpath = _resolved_absolute(spec["path"], "source root")
            if any(_overlap(rootpath, previous.path) for previous in roots.values()):
                raise BooksError("source roots within a collection must not overlap")
            source = _id(spec["source"], "source id")
            rules, seen = [], set()
            rule_rows = spec.get("category_map", [])
            if not isinstance(rule_rows, list) or len(rule_rows) > 10_000:
                raise BooksError("invalid category map")
            for item in rule_rows:
                _object(item, {"source_prefix", "category"}, {"source_prefix", "category"}, "category mapping")
                prefix = _valid_segments(item["source_prefix"], allow_empty=True)
                category = _valid_segments(item["category"])
                if prefix in seen or any("/" in s or s in (".", "..") for s in prefix):
                    raise BooksError("duplicate or invalid category prefix")
                seen.add(prefix)
                rules.append(Rule(prefix, category))
            roots[rid] = SourceRoot(rid, rootpath, source, tuple(rules))
        ingest = _object(row["ingest_profile"], {"max_chars", "max_file_bytes", "ocr", "lexicon"},
                         set(), "ingest profile")
        if ingest.get("ocr", False) is not False:
            raise BooksError("books supports native extraction only, no OCR")
        spec = ingest.get("lexicon", {"kind": "v1"})
        _object(spec, {"kind", "dictionary_path", "sha256"}, {"kind"}, "lexicon profile")
        if spec["kind"] == "v1":
            _object(spec, {"kind"}, {"kind"}, "v1 lexicon")
        elif spec["kind"] == books_lexicon.KIND:
            _object(spec, {"kind", "dictionary_path", "sha256"},
                    {"kind", "dictionary_path", "sha256"}, "word dictionary lexicon")
            raw_path = spec["dictionary_path"]
            digest = spec["sha256"]
            if (not isinstance(raw_path, str) or not raw_path or len(raw_path) > 4096
                    or any(ord(ch) < 32 or 127 <= ord(ch) <= 159 for ch in raw_path)
                    or Path(raw_path).anchor != "/" or ".." in Path(raw_path).parts
                    or not isinstance(digest, str) or not DIGEST_RE.fullmatch(digest)):
                raise BooksError("word dictionary requires an absolute path and lowercase SHA256")
            lexicon_specs[cid] = (Path(raw_path), digest)
        else:
            raise BooksError("unknown lexicon profile; no fallback")
        max_chars = _int(ingest.get("max_chars", 1200), 100, 8192, "max_chars")
        max_file_bytes = _int(ingest.get("max_file_bytes", 128 * 1024 * 1024), 1024,
                              256 * 1024 * 1024, "max_file_bytes")
        query = _object(row["query_profile"], {"mode", "rerank", "embedding_model", "reranker_model",
                                             "top_k", "max_per_doc", "candidate_pool"},
                        {"mode", "rerank"}, "query profile")
        if (query["mode"] != "fts" or query["rerank"] is not False
                or query.get("embedding_model") is not None or query.get("reranker_model") is not None):
            raise BooksError("books supports only FTS with no embedding or reranking")
        top = _int(query.get("top_k", 10), 1, MAX_QUERY_HITS, "top_k")
        per_doc = _int(query.get("max_per_doc", 3), 1, MAX_QUERY_HITS, "max_per_doc")
        pool = _int(query.get("candidate_pool", 200), top, 1000, "candidate_pool")
        collections[cid] = Collection(cid, index_dir, roots, max_chars, max_file_bytes, top, per_doc, pool)
    for c in collections.values():
        for d in collections.values():
            if c.collection_id != d.collection_id and _overlap(c.index_dir, d.index_dir):
                raise BooksError("collection index directories must not overlap")
            if any(_overlap(c.index_dir, root.path) for root in d.roots.values()):
                raise BooksError("collection index and source roots must not overlap")
    for path, _digest in lexicon_specs.values():
        for c in collections.values():
            if (_overlap(path, c.index_dir)
                    or any(_overlap(path, root.path) for root in c.roots.values())):
                raise BooksError("dictionary must be outside all collection indexes and source roots")
    protected = tuple(sorted({p for c in collections.values() for p in
                              (c.index_dir, *(r.path for r in c.roots.values()))}, key=str))
    return {cid: replace(c, protected_paths=protected) for cid, c in collections.items()}, lexicon_specs


def load_collection(config_path, collection_id):
    """Load one trusted operator collection and its exact dictionary contract."""
    collections, lexicon_specs = load_collection_registry(config_path)
    return select_collection(collections, lexicon_specs, collection_id)


def select_collection(collections, lexicon_specs, collection_id):
    """Load the selected dictionary after validating the full registry once."""
    if collection_id not in collections:
        raise BooksError("unknown collection; no fallback")
    selected = collections[collection_id]
    if collection_id in lexicon_specs:
        path, digest = lexicon_specs[collection_id]
        try:
            lexicon = books_lexicon.load_word_lexicon(path, digest, _cjk)
        except books_lexicon.LexiconError as exc:
            raise BooksError(f"word dictionary unavailable: {exc}") from exc
        selected = replace(selected, lexicon=lexicon)
    return selected


def _verify_db_path(c, *, write):
    # Use an explicitly new/dedicated directory; do not write beside legacy LanceDB tables.
    try:
        if c.index_dir.exists():
            if c.index_dir.is_symlink() or c.index_dir.resolve() != c.index_dir or not c.index_dir.is_dir():
                raise BooksError("invalid collection index directory")
        elif not write:
            raise BooksError("collection index is not initialized")
        else:
            if c.index_dir.resolve() != c.index_dir:
                raise BooksError("collection index directory changed")
            c.index_dir.mkdir(parents=True, exist_ok=True)
        if c.database.is_symlink() or (c.database.exists() and not c.database.is_file()):
            raise BooksError("invalid collection database file")
        if not c.database.exists():
            if not write:
                raise BooksError("collection index is not initialized")
            if any(c.index_dir.iterdir()):
                raise BooksError("refusing to initialize a nonempty index directory")
    except OSError as exc:
        raise BooksError("collection index directory unavailable") from exc


SCHEMA = (
    "CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
    """CREATE TABLE documents (
        doc_id TEXT PRIMARY KEY, root_id TEXT NOT NULL, file TEXT NOT NULL,
        source TEXT NOT NULL, source_category TEXT NOT NULL, category TEXT NOT NULL,
        title TEXT NOT NULL, format TEXT NOT NULL, source_sha256 TEXT NOT NULL,
        source_md5 TEXT NOT NULL, version_id TEXT NOT NULL, parser_version TEXT NOT NULL,
        record_json TEXT NOT NULL, size INTEGER NOT NULL, mtime_ns INTEGER NOT NULL,
        blocks INTEGER NOT NULL, UNIQUE(root_id,file))""",
    "CREATE INDEX docs_source_idx ON documents(source)",
    "CREATE INDEX docs_root_idx ON documents(root_id,file)",
    """CREATE TABLE blocks (doc_id TEXT NOT NULL REFERENCES documents(doc_id) ON DELETE CASCADE,
        version_id TEXT NOT NULL, block_id TEXT NOT NULL UNIQUE, text TEXT NOT NULL,
        heading TEXT NOT NULL, record_json TEXT NOT NULL)""",
    "CREATE INDEX blocks_document_idx ON blocks(doc_id)",
    "CREATE VIRTUAL TABLE blocks_fts USING fts5(body_tokens, heading_tokens, title_tokens, tokenize='unicode61 remove_diacritics 2')",
)


def _metadata(conn, key):
    row = conn.execute("SELECT value FROM metadata WHERE key=?", (key,)).fetchone()
    if row is None:
        raise BooksError("invalid collection metadata")
    return row[0]


def _initialize(conn, c):
    conn.execute("BEGIN IMMEDIATE")
    try:
        tables = conn.execute("SELECT name FROM sqlite_master WHERE type IN ('table','view')").fetchall()
        if not tables:
            for sql in SCHEMA:
                conn.execute(sql)
            conn.executemany("INSERT INTO metadata(key,value) VALUES (?,?)",
                             [("schema", str(SCHEMA_VERSION)), ("collection", c.collection_id),
                              ("contract", c.contract), ("generation", "0")])
        _validate_db(conn, c)
        conn.commit()
    except BaseException:
        conn.rollback()
        raise


def _validate_db(conn, c):
    try:
        if (_metadata(conn, "schema") != str(SCHEMA_VERSION)
                or _metadata(conn, "collection") != c.collection_id
                or _metadata(conn, "contract") != c.contract):
            raise BooksError("collection index contract differs; choose a new index directory/rebuild")
        int(_metadata(conn, "generation"))
    except (sqlite3.DatabaseError, ValueError) as exc:
        raise BooksError("invalid collection database") from exc


@contextmanager
def connect(c, *, write=False):
    _verify_db_path(c, write=write)
    conn = None
    try:
        if write:
            conn = sqlite3.connect(c.database, isolation_level=None, timeout=SQLITE_BUSY_MS / 1000)
        else:
            conn = sqlite3.connect(c.database.as_uri() + "?mode=ro", uri=True, isolation_level=None,
                                   timeout=SQLITE_BUSY_MS / 1000)
            conn.execute("PRAGMA query_only=ON")
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys=ON")
        # Parameter binding is not supported by PRAGMA; connect(timeout=...) handles busy.
        if write:
            _initialize(conn, c)
        else:
            conn.execute("BEGIN")  # pin one read snapshot for scope, hits and generation.
            _validate_db(conn, c)
        yield conn
    except sqlite3.DatabaseError as exc:
        raise BooksError(f"collection database error: {exc}") from exc
    finally:
        if conn is not None:
            conn.close()


# Deterministic lexical tokenizer: CJK adjacent character bigrams and unigrams,
# other words Unicode alphanumerics with casefold/NFKC; no network segmentation.
_CJK_RANGES = ((0x3400,0x4DBF),(0x4E00,0x9FFF),(0xF900,0xFAFF),(0x20000,0x323AF),
               (0x3040,0x30FF),(0xAC00,0xD7AF))


def _cjk(ch):
    # Same code-point ranges as the v1 lexical contract above. Avoid a
    # generator and repeated ord() calls for every character in mixed text.
    # The exhaustive parity test keeps this hot path in sync with the ranges.
    cp = ord(ch)
    return (0x3040 <= cp <= 0x30FF or 0x3400 <= cp <= 0x4DBF
            or 0x4E00 <= cp <= 0x9FFF or 0xAC00 <= cp <= 0xD7AF
            or 0xF900 <= cp <= 0xFAFF or 0x20000 <= cp <= 0x323AF)


def tokens(text, *, query=False):
    text = unicodedata.normalize("NFKC", text).casefold()
    i = 0
    while i < len(text):
        ch = text[i]
        if _cjk(ch):
            start = i
            while i < len(text) and _cjk(text[i]):
                i += 1
            chars = text[start:i]
            if not query or len(chars) == 1:
                for char in chars:
                    yield f"zhu{ord(char):x}"
            for a, b in zip(chars, chars[1:]):
                yield f"zhb{ord(a):x}x{ord(b):x}"
        elif ch.isalnum():
            start = i
            while i < len(text) and text[i].isalnum() and not _cjk(text[i]):
                i += 1
            # Bound tokenizer token lengths; lose only pathological giant words.
            if i - start <= 128:
                yield "w" + text[start:i]
        else:
            i += 1


def _profile_tokens(text, lexicon=None, *, query=False):
    if lexicon is None:
        yield from tokens(text, query=query)
    else:
        yield from lexicon.tokens(text, _cjk)


def _match_query(query, mode, *, lexicon=None):
    if not isinstance(query, str) or not query.strip() or len(query) > MAX_QUERY_CHARS:
        raise BooksError(f"query must have 1..{MAX_QUERY_CHARS} characters")
    terms = list(dict.fromkeys(_profile_tokens(query, lexicon, query=True)))
    if not terms or len(terms) > MAX_QUERY_TOKENS:
        raise BooksError("query contains no searchable tokens or too many; refine query")
    if mode not in ("all", "any", "natural"):
        raise BooksError("match must be all, any or natural")
    # Explicit natural mode uses the same bounded OR BM25 path as any;
    # it is not automatic query classification and never widens source scope.
    # Tokens are not FTS syntax; quote each, no user operators.
    return (" AND " if mode == "all" else " OR ").join('"' + t.replace('"', '""') + '"' for t in terms)


@contextmanager
def _open_source(root, relative):
    """Open only through the selected root. On POSIX, traverse with directory
    descriptors and O_NOFOLLOW at each step so a racing symlink cannot escape.
    Fail closed on platforms without the required no-follow primitives.
    """
    parts = _relative(relative)
    root.file_path(relative)
    if os.open not in os.supports_dir_fd or not hasattr(os, "O_NOFOLLOW") or not hasattr(os, "O_DIRECTORY"):
        raise BooksError("secure source opening requires POSIX no-follow directory descriptors")
    fd = os.open("/", os.O_RDONLY | os.O_DIRECTORY)
    try:
        for component in (*root.path.parts[1:], *parts[:-1]):
            child = os.open(component, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = child
        # O_NONBLOCK avoids waiting forever on a raced FIFO before fstat.
        file_fd = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
        try:
            if not stat.S_ISREG(os.fstat(file_fd).st_mode):
                raise BooksError("source is not an ordinary file")
            with os.fdopen(file_fd, "rb", closefd=False) as source:
                yield source
        finally:
            os.close(file_fd)
    finally:
        os.close(fd)


def _source_hash(root, relative, max_file_bytes, *, copy_to=None):
    """Hash a safely-opened file; optional bounded temporary parser snapshot."""
    h = hashlib.sha256()
    total = 0
    with _open_source(root, relative) as f:
        before = os.fstat(f.fileno())
        if before.st_size > max_file_bytes:
            raise BooksError("source exceeds size limit")
        with (copy_to.open("xb") if copy_to is not None else _NullWriter()) as destination:
            while chunk := f.read(1024 * 1024):
                total += len(chunk)
                if total > max_file_bytes:
                    raise BooksError("source exceeds size limit")
                h.update(chunk)
                destination.write(chunk)
        after = os.fstat(f.fileno())
    if (before.st_dev, before.st_ino, before.st_size, before.st_mtime_ns, before.st_ctime_ns) != (
            after.st_dev, after.st_ino, after.st_size, after.st_mtime_ns, after.st_ctime_ns) or total != after.st_size:
        raise BooksError("source changed during hashing")
    return h.hexdigest(), after.st_size, after.st_mtime_ns


class _NullWriter:
    def __enter__(self):
        return self

    def __exit__(self, *_exc):
        pass

    def write(self, _chunk):
        pass


@contextmanager
def _snapshot_source(c, root, relative, digest):
    # The parser needs a filename/seekable file. Snapshot securely opened bytes
    # into a private temporary directory, preserving the original basename.
    # No original path is handed to a parser after the secure open.
    with tempfile.TemporaryDirectory(prefix="pdfrag-books-") as directory:
        snapshot = Path(directory) / _relative(relative)[-1]
        actual, _, _ = _source_hash(root, relative, c.max_file_bytes, copy_to=snapshot)
        if actual != digest:
            raise BooksError("source changed; reindex before reading")
        yield snapshot

def _document_id(c, root_id, rel):
    return _hash([c.collection_id, root_id, rel])


def _record_heading(record):
    path = record.get("heading_path", [])
    if not isinstance(path, (list, tuple)) or not all(isinstance(x, str) for x in path):
        raise BooksError("bad heading_path in document block")
    return " / ".join(path)


def _validate_document_record(record, digest, c, expected_parser, expected_format):
    if (record.get("type") != "document" or record.get("source_sha256") != digest
            or not isinstance(record.get("title"), str) or not isinstance(record.get("format"), str)
            or not re.fullmatch(r"[0-9a-f]{32}", record.get("source_md5", ""))
            or record.get("parser_version") != expected_parser or record.get("format") != expected_format
            or record.get("max_chars") != c.max_chars):
        raise BooksError("invalid or changed source document record")


def _validate_block(block, digest, record, c):
    if not isinstance(block.get("text"), str) or not block["text"].strip():
        raise BooksError("invalid empty/non-text block")
    loc = block.get("locator")
    if (not isinstance(loc, dict) or loc.get("source_sha256") != digest
            or loc.get("source_md5") != record["source_md5"]
            or loc.get("parser_version") != record["parser_version"]
            or loc.get("max_chars") != c.max_chars
            or not DIGEST_RE.fullmatch(loc.get("text_sha256", ""))):
        raise BooksError("invalid block locator contract")
    if hashlib.sha256(block["text"].encode()).hexdigest() != loc["text_sha256"]:
        raise BooksError("block text digest mismatch")
    if len(block["text"]) > c.max_chars:
        raise BooksError("block exceeds configured character limit")
    return loc


def index_file(c, root_id, relative, *, force=False):
    from .document_contract import iter_document, DocumentError, FORMATS, parser_version_for_format
    root = c.root(root_id)
    file = root.file_path(relative)
    raw_category, category = root.classify(relative)
    doc_id = _document_id(c, root_id, relative)
    try:
        fmt = FORMATS.get(file.suffix.lower())
        if fmt is None:
            raise BooksError("unsupported document format")
        parser_version = parser_version_for_format(fmt)
        digest, size, mtime_ns = _source_hash(root, relative, c.max_file_bytes)
        with connect(c, write=True) as conn:
            conn.execute("BEGIN IMMEDIATE")
            previous = conn.execute("SELECT * FROM documents WHERE doc_id=?", (doc_id,)).fetchone()
            if (previous and previous["source_sha256"] == digest and previous["parser_version"] == parser_version
                    and previous["format"] == fmt and not force):
                # File timestamps can change without changing bytes; refresh stat metadata
                # in this transaction, no text/locator replacement needed.
                if (previous["size"], previous["mtime_ns"]) != (size, mtime_ns):
                    conn.execute("UPDATE documents SET size=?, mtime_ns=? WHERE doc_id=?",
                                 (size, mtime_ns, doc_id))
                conn.commit()
                return {"status": "unchanged", "doc_id": doc_id, "blocks": previous["blocks"],
                        "generation": int(_metadata(conn, "generation"))}
            with _snapshot_source(c, root, relative, digest) as snapshot:
                with closing(iter_document(snapshot, max_chars=c.max_chars)) as records:
                    try:
                        header = next(records)
                    except StopIteration:
                        raise BooksError("document is empty") from None
                    _validate_document_record(header, digest, c, parser_version, fmt)
                    version = _hash([doc_id, digest, fmt, parser_version, c.max_chars])
                    if previous:
                        conn.execute("DELETE FROM blocks_fts WHERE rowid IN (SELECT rowid FROM blocks WHERE doc_id=?)", (doc_id,))
                        conn.execute("DELETE FROM documents WHERE doc_id=?", (doc_id,))
                    conn.execute("""INSERT INTO documents VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                                 (doc_id, root_id, relative, root.source, _json_field(raw_category), _json_field(category),
                                  header["title"] or file.name, header["format"], digest, header["source_md5"],
                                  version, header["parser_version"], _json_field(header), size, mtime_ns, 0))
                    title_tokens = " ".join(_profile_tokens(header["title"], c.lexicon))
                    count, warnings = 0, 0
                    for item in records:
                        if item.get("type") == "warning":
                            warnings += 1
                            continue
                        if item.get("type") == "navigation":
                            continue
                        if item.get("type") != "block":
                            raise BooksError("unrecognized document record")
                        locator = _validate_block(item, digest, header, c)
                        count += 1
                        if count > MAX_BLOCKS_PER_FILE:
                            raise BooksError("document exceeds block budget")
                        text = item["text"]
                        heading = _record_heading(item)
                        block_id = _hash([doc_id, version, locator])
                        cur = conn.execute("INSERT INTO blocks(doc_id,version_id,block_id,text,heading,record_json) VALUES (?,?,?,?,?,?)",
                                           (doc_id, version, block_id, text, heading, _json_field({k:v for k,v in item.items() if k != "text"}, MAX_BLOCK_JSON)))
                        conn.execute("INSERT INTO blocks_fts(rowid,body_tokens,heading_tokens,title_tokens) VALUES (?,?,?,?)",
                                     (cur.lastrowid, " ".join(_profile_tokens(text, c.lexicon)), " ".join(_profile_tokens(heading, c.lexicon)), title_tokens))
            if count == 0:
                raise BooksError("document yielded no indexable text (no OCR fallback)")
            # Re-resolve and hash original before publishing. Any failure rolls back whole document.
            file = root.file_path(relative)
            final_digest, final_size, final_mtime = _source_hash(root, relative, c.max_file_bytes)
            if final_digest != digest:
                raise BooksError("source changed during indexing")
            conn.execute("UPDATE documents SET blocks=?, size=?, mtime_ns=? WHERE doc_id=?",
                         (count, final_size, final_mtime, doc_id))
            generation = int(_metadata(conn, "generation")) + 1
            conn.execute("UPDATE metadata SET value=? WHERE key='generation'", (str(generation),))
            conn.commit()
            return {"status": "indexed", "doc_id": doc_id, "version_id": version, "blocks": count,
                    "warnings": warnings, "generation": generation}
    except (OSError, DocumentError) as exc:
        raise BooksError(f"document indexing failed: {exc}") from exc


def index_root(c, root_id, *, limit=1000, force=False, after=None):
    from .document_contract import SUPPORTED_SUFFIXES
    _int(limit, 1, MAX_SCAN_FILES, "scan limit")
    root = c.root(root_id)
    if not root.path.is_dir() or root.path.resolve() != root.path:
        raise BooksError("source root missing or changed")
    results = []
    scanned = 0
    cursor = _relative(after) if after is not None else None
    # DFS visits files before subdirectories. Keep later siblings on the
    # walk stack, but never descend into already completed subtrees.
    for walk_root, dirs, files in os.walk(root.path, followlinks=False):
        folder = Path(walk_root)
        if cursor:
            parts = folder.relative_to(root.path).parts
            depth = len(parts)
            if list(parts) != cursor[:depth]:
                break  # unreadable cursor ancestor skipped by os.walk
            target = cursor[depth]
            if depth < len(cursor) - 1:
                dirs[:] = sorted(d for d in dirs if d >= target and not (folder/d).is_symlink())
                if target not in dirs:
                    break
                continue
            if (target not in files or Path(target).suffix.lower() not in SUPPORTED_SUFFIXES
                    or (folder/target).is_symlink()):
                break
            files = [name for name in files if name > target]
            cursor = None
        dirs[:] = sorted(d for d in dirs if not (folder/d).is_symlink())
        for name in sorted(files):
            path = folder/name
            if path.suffix.lower() not in SUPPORTED_SUFFIXES or path.is_symlink():
                continue
            rel = path.relative_to(root.path).as_posix()
            if scanned >= limit:
                return {"results": results, "scanned": scanned, "truncated": True, "next_after": results[-1]["file"]}
            scanned += 1
            try:
                out = index_file(c, root_id, rel, force=force)
                results.append({"file": rel, **out})
            except BooksError as exc:
                results.append({"file": rel, "status": "failed", "error": str(exc)})
    if cursor:
        raise BooksError("scan cursor no longer exists; choose a fresh explicit scan")
    return {"results": results, "scanned": scanned, "truncated": False, "next_after": None}


def _scope(c, *, root_id=None, source=None, category=None, source_category=None,
           doc_id=None, file=None):
    clauses, args = [], []
    if root_id is not None:
        c.root(root_id)
        clauses.append("d.root_id=?")
        args.append(root_id)
    if source is not None:
        _id(source, "source id")
        clauses.append("d.source=?")
        args.append(source)
    if file is not None:
        if root_id is None:
            raise BooksError("file scope requires root_id")
        _relative(file)
        clauses.append("d.file=?")
        args.append(file)
    if doc_id is not None:
        if not isinstance(doc_id, str) or not DIGEST_RE.fullmatch(doc_id):
            raise BooksError("invalid document id")
        clauses.append("d.doc_id=?")
        args.append(doc_id)
    # JSON path equality is a segment prefix, not file LIKE; no accidental
    # match literature2 for literature. Prefix [] is explicitly unclassified.
    for col, vals in (("category", category), ("source_category", source_category)):
        if vals is None:
            continue
        vals = _valid_segments(vals, allow_empty=True)
        if not vals:
            clauses.append(f"json_array_length(d.{col})=0")
        else:
            for i, value in enumerate(vals):
                clauses.append(f"json_extract(d.{col}, '$[{i}]')=?")
                args.append(value)
    return clauses, args


def _source_status(c, row):
    from .document_contract import DocumentError, parser_version_for_format
    try:
        if parser_version_for_format(row["format"]) != row["parser_version"]:
            return "parser_changed"
    except (DocumentError, ImportError):
        return "parser_unavailable"
    try:
        p = c.root(row["root_id"]).file_path(row["file"])
        st = p.stat()
    except (BooksError, OSError):
        return "missing_or_unsafe"
    return "stat_match_unverified" if (st.st_size, st.st_mtime_ns) == (row["size"], row["mtime_ns"]) else "modified"


def _display_doc(c, row):
    return {"collection": c.collection_id, "doc_id": row["doc_id"], "root_id": row["root_id"],
            "file": row["file"], "source": row["source"], "source_category": json.loads(row["source_category"]),
            "category": json.loads(row["category"]), "title": row["title"], "format": row["format"],
            "version_id": row["version_id"], "source_sha256": row["source_sha256"], "blocks": row["blocks"],
            "source_status": _source_status(c, row)}


def list_documents(c, *, limit=100, after=None, expected_generation=None, **scope):
    _int(limit, 1, MAX_LIST_LIMIT, "limit")
    clauses, args = _scope(c, **scope)
    if after is not None:
        if expected_generation is None:
            raise BooksError("list cursor requires the previous generation")
        if not isinstance(after, str) or not DIGEST_RE.fullmatch(after):
            raise BooksError("invalid list cursor")
        clauses.append("d.doc_id>?")
        args.append(after)
    where = " WHERE " + " AND ".join(clauses) if clauses else ""
    with connect(c) as conn:
        generation = int(_metadata(conn, "generation"))
        if expected_generation is not None and generation != _int(expected_generation, 0, 2**63-1, "expected_generation"):
            raise BooksError("collection generation changed; restart list pagination")
        rows = conn.execute("SELECT d.* FROM documents d" + where + " ORDER BY d.doc_id LIMIT ?", (*args, limit+1)).fetchall()
        return {"collection": c.collection_id, "generation": generation,
                "documents": [_display_doc(c, r) for r in rows[:limit]],
                "next_after": rows[limit-1]["doc_id"] if len(rows)>limit else None}


def search(c, query, *, top_k=None, max_per_doc=None, match="all", **scope):
    top_k = c.top_k if top_k is None else _int(top_k, 1, MAX_QUERY_HITS, "top_k")
    max_per_doc = c.max_per_doc if max_per_doc is None else _int(max_per_doc, 1, MAX_QUERY_HITS, "max_per_doc")
    if top_k > c.candidate_pool:
        raise BooksError("top_k exceeds collection candidate budget")
    q = _match_query(query, match, lexicon=c.lexicon)
    # Collection, source, category and file restrictions apply inside the candidate SQL before LIMIT.
    filters, args = _scope(c, **scope)
    sql = """SELECT d.doc_id,d.root_id,d.file,d.source,d.source_category,d.category,d.title,d.format,
             d.source_sha256,d.version_id,d.parser_version,d.blocks,d.size,d.mtime_ns,
             b.block_id, b.text, b.record_json AS block_json,
             bm25(blocks_fts,1.0,1.4,1.7) AS fts_score
             FROM blocks_fts JOIN blocks b ON b.rowid=blocks_fts.rowid
             JOIN documents d ON d.doc_id=b.doc_id AND d.version_id=b.version_id
             WHERE blocks_fts MATCH ?"""
    if filters:
        sql += " AND " + " AND ".join(filters)
    sql += " ORDER BY fts_score, b.block_id LIMIT ?"
    with connect(c) as conn:
        generation = int(_metadata(conn, "generation"))
        rows = conn.execute(sql, (q, *args, c.candidate_pool))
        out, skipped, counts, statuses = [], [], {}, {}
        for row in rows:
            doc_id = row["doc_id"]
            if counts.get(doc_id, 0) >= max_per_doc:
                continue
            if doc_id in statuses:
                continue  # already rejected this source during this search
            doc = _display_doc(c, row)
            if doc["source_status"] != "stat_match_unverified":
                statuses[doc_id] = doc["source_status"]
                skipped.append({"doc_id":doc_id,"status":statuses[doc_id]})
                continue
            record = json.loads(row["block_json"])
            out.append({**doc, "block_id": row["block_id"], "locator": record["locator"],
                        "heading_path": record.get("heading_path", []), "text": row["text"],
                        "rank": len(out)+1, "bm25": row["fts_score"]})
            counts[doc_id] = counts.get(doc_id, 0) + 1
            if len(out) >= top_k:
                break
        return {"collection": c.collection_id, "generation": generation, "mode": "fts",
                "match": match, "candidate_limit": c.candidate_pool, "results": out,
                "skipped_sources": skipped, "note": "Indexed text; verify original with read before citing."}


def read_block(c, doc_id, block_id, *, expected_version=None):
    from .document_contract import read_locator, DocumentError
    if not all(isinstance(x,str) and DIGEST_RE.fullmatch(x) for x in (doc_id,block_id)):
        raise BooksError("invalid document or block id")
    if expected_version is not None and (not isinstance(expected_version, str) or not DIGEST_RE.fullmatch(expected_version)):
        raise BooksError("invalid expected version")
    with connect(c) as conn:
        row = conn.execute("""SELECT d.*,b.block_id,b.record_json AS block_json FROM documents d
            JOIN blocks b ON d.doc_id=b.doc_id AND d.version_id=b.version_id
            WHERE d.doc_id=? AND b.block_id=?""",(doc_id,block_id)).fetchone()
        if row is None:
            raise BooksError("document/block absent or no longer current")
        if expected_version is not None and row["version_id"] != expected_version:
            raise BooksError("document version changed")
        root = c.root(row["root_id"])
        block = json.loads(row["block_json"])
        try:
            # read_locator verifies digest, parser contract and precise anchor/text.
            with _snapshot_source(c, root, row["file"], row["source_sha256"]) as snapshot:
                text = read_locator(snapshot, block["locator"])
            current_digest, _, _ = _source_hash(root, row["file"], c.max_file_bytes)
            if current_digest != row["source_sha256"]:
                raise BooksError("source changed during verification")
            if not isinstance(text, str) or hashlib.sha256(text.encode()).hexdigest() != block["locator"]["text_sha256"]:
                raise BooksError("verified locator text mismatch")
        except (OSError, DocumentError) as exc:
            raise BooksError(f"source verification failed: {exc}") from exc
        return {**_display_doc(c,row), "source_status": "locator_verified", "block_id": block_id,
                "locator": block["locator"], "text": text}


def _scope_args(parser):
    parser.add_argument("--root", dest="root_id")
    parser.add_argument("--source")
    parser.add_argument("--file")
    parser.add_argument("--doc-id")
    parser.add_argument("--category", action="append", help="canonical category prefix segments, repeat in order")
    parser.add_argument("--source-category", action="append", help="source directory segments, repeat in order")


def _selected_scope(args):
    return {k:getattr(args,k) for k in ("root_id","source","file","doc_id","category","source_category")}


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--registry", required=True)
    parser.add_argument("--collection", required=True)
    subs=parser.add_subparsers(dest="command", required=True)
    idx=subs.add_parser("index", help="index one file, or explicitly scan one root")
    idx.add_argument("--root", required=True, dest="root_id")
    sel=idx.add_mutually_exclusive_group(required=True)
    sel.add_argument("--file")
    sel.add_argument("--scan", action="store_true")
    idx.add_argument("--limit", type=int, default=1000)
    idx.add_argument("--after", help="resume a root scan after the exact last relative path")
    idx.add_argument("--force", action="store_true")
    se=subs.add_parser("search")
    se.add_argument("query"); se.add_argument("--top-k", type=int); se.add_argument("--max-per-doc",type=int)
    se.add_argument("--match", choices=("all","any","natural"),default="all",
                    help="all (default AND), any (OR), natural (explicit open-question OR; no scope widening)")
    _scope_args(se)
    li=subs.add_parser("list")
    li.add_argument("--limit",type=int,default=100)
    li.add_argument("--after")
    li.add_argument("--expected-generation",type=int)
    _scope_args(li)
    rd=subs.add_parser("read")
    rd.add_argument("--doc-id",required=True); rd.add_argument("--block-id",required=True)
    rd.add_argument("--expected-version")
    args=parser.parse_args(argv)
    try:
        c=load_collection(args.registry,args.collection)
        if args.command=="index":
            if not args.scan and args.after is not None:
                raise BooksError("--after requires --scan")
            result=(index_root(c,args.root_id,limit=args.limit,force=args.force,after=args.after) if args.scan else
                    index_file(c,args.root_id,args.file,force=args.force))
        elif args.command=="search":
            result=search(c,args.query,top_k=args.top_k,max_per_doc=args.max_per_doc,match=args.match,**_selected_scope(args))
        elif args.command=="list":
            result=list_documents(c,limit=args.limit,after=args.after,expected_generation=args.expected_generation,**_selected_scope(args))
        else:
            result=read_block(c,args.doc_id,args.block_id,expected_version=args.expected_version)
        print(json.dumps(result,ensure_ascii=False,indent=2))
        if args.command=="index" and args.scan and any(x["status"]=="failed" for x in result["results"]):
            return 1
        return 0
    except (BooksError, OSError) as exc:
        print(json.dumps({"error":str(exc)},ensure_ascii=False),file=sys.stderr)
        return 2


if __name__=="__main__":
    raise SystemExit(main())
