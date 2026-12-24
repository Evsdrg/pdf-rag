"""Shared, bounded lifecycle for opt-in Books lexical sidecars.

These files are generated locally in an operator-controlled directory, outside
source/index roots. They do not replace the source database or proof of origin.
"""
from contextlib import contextmanager
import json
import os
from pathlib import Path
import sqlite3
import stat
import tempfile

from . import fs_compat, books


class SidecarError(books.BooksError):
    """Unsupported, stale, unsafe or unavailable lexical sidecar."""


BLOCK_FIELDS = ("d.doc_id,d.root_id,d.file,d.source,d.source_category,d.category,d.title,d.format,"
                "d.source_sha256,d.version_id,d.parser_version,d.blocks,d.size,d.mtime_ns,"
                "b.block_id,b.text,b.record_json AS block_json")
MAX_BLOCKS = 500_000
META_TABLE = "sidecar_metadata"


def _file_identity(path):
    try:
        st = path.lstat()
        if not stat.S_ISREG(st.st_mode) or st.st_nlink != 1:
            raise SidecarError("sidecar/source database must be an ordinary unaliased file")
        return [st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns]
    except OSError as exc:
        raise SidecarError("sidecar/source database unavailable") from exc


def _path(c, path, *, required=False):
    if path is None:
        raise SidecarError("explicit sidecar path required")
    p = Path(path)
    try:
        if (not p.is_absolute() or not p.name or p.parent.resolve(strict=True) != p.parent
                or not p.parent.is_dir() or p.resolve() != p or p.is_symlink()
                or p.is_relative_to(c.index_dir) or any(p.is_relative_to(r.path) for r in c.roots.values())
                or any(p.is_relative_to(root) for root in c.protected_paths)):
            raise SidecarError("sidecar must be an absolute dedicated file outside Books index/source roots")
        if p.exists() or required:
            _file_identity(p)
        return p
    except (ValueError, OSError, RuntimeError) as exc:
        raise SidecarError("unsafe or unavailable sidecar path") from exc


def _source(c, conn):
    if conn.execute("PRAGMA journal_mode").fetchone()[0].lower() != "delete":
        raise SidecarError("Books sidecars require rollback journal_mode=delete")
    if c.database.resolve() != c.database or c.database.is_symlink():
        raise SidecarError("Books database path changed")
    return {"collection": c.collection_id, "database": str(c.database),
            "contract": books._metadata(conn, "contract"),
            "generation": int(books._metadata(conn, "generation")),
            "file_identity": _file_identity(c.database)}


@contextmanager
def _ro(path):
    conn = None
    try:
        conn = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True, isolation_level=None,
                               timeout=books.SQLITE_BUSY_MS / 1000)
        conn.row_factory = sqlite3.Row
        conn.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, books.MAX_DB_JSON)
        conn.execute("PRAGMA query_only=ON")
        if conn.execute("PRAGMA journal_mode").fetchone()[0].lower() != "delete":
            raise SidecarError("sidecar requires rollback journal_mode=delete")
        conn.execute("PRAGMA trusted_schema=OFF")
        conn.execute("BEGIN")
        yield conn
    except sqlite3.DatabaseError as exc:
        raise SidecarError("invalid or unavailable sidecar database") from exc
    finally:
        if conn is not None:
            conn.close()


def _meta(conn, kind, version):
    try:
        rows = conn.execute(f"SELECT key,value FROM {META_TABLE} LIMIT 5").fetchall()
        data = {r[0]: json.loads(r[1]) for r in rows}
        if (len(rows) != 3 or set(data) != {"kind", "schema_version", "source"}
                or data["kind"] != kind or type(data["schema_version"]) is not int
                or data["schema_version"] != version or not isinstance(data["source"], dict)
                or set(data["source"]) != {"collection","database","contract","generation","file_identity"}):
            raise SidecarError("wrong kind/version or invalid sidecar metadata")
        source = data["source"]
        if (not all(isinstance(source[k],str) for k in ("collection","database","contract"))
                or type(source["generation"]) is not int or source["generation"]<0
                or not isinstance(source["file_identity"],list) or len(source["file_identity"])!=5
                or any(type(v) is not int for v in source["file_identity"])):
            raise SidecarError("invalid sidecar source identity")
        return source
    except (sqlite3.DatabaseError, ValueError, TypeError, KeyError) as exc:
        raise SidecarError("invalid sidecar metadata") from exc


def _validate_target(c, p, kind, version):
    if not p.exists():
        return None
    before = _file_identity(p)
    with _ro(p) as side:
        meta = _meta(side, kind, version)
        if (meta["collection"] != c.collection_id or meta["database"] != str(c.database)
                or meta["contract"] != c.contract):
            raise SidecarError("existing sidecar belongs to a different collection/index contract")
    if _file_identity(p) != before:
        raise SidecarError("sidecar replaced during validation")
    return before


@contextmanager
def build_sidecar(c, path, *, kind, schema_version):
    """Yield (source, output, source_identity); commit and publish on success.

    Caller inserts only feature tables, not sidecar_metadata, and must never
    commit the output transaction manually. Rebuild an old file only if it
    belongs to this exact kind and collection contract. A failed build leaves
    the previous file untouched. A trusted, dedicated parent directory is
    required; concurrent changes are detected conservatively.
    """
    p = _path(c, path)
    previous = _validate_target(c, p, kind, schema_version)
    fd, tmpname = tempfile.mkstemp(prefix=".books-lexical-", suffix=".sqlite3", dir=p.parent)
    os.close(fd)
    tmp = Path(tmpname)
    out = None
    try:
        before = _file_identity(c.database)
        with books.connect(c) as original:
            identity = _source(c, original)
            if identity["file_identity"] != before:
                raise SidecarError("Books database replaced before read snapshot")
            out = sqlite3.connect(tmp, isolation_level=None, timeout=books.SQLITE_BUSY_MS / 1000)
            out.row_factory = sqlite3.Row
            out.execute("PRAGMA foreign_keys=ON")
            out.execute("PRAGMA journal_mode=DELETE")
            out.execute("BEGIN IMMEDIATE")
            out.execute(f"CREATE TABLE {META_TABLE}(key TEXT PRIMARY KEY, value TEXT NOT NULL)")
            out.executemany(f"INSERT INTO {META_TABLE} VALUES(?,?)",
                            ((k,json.dumps(v,ensure_ascii=False,sort_keys=True,allow_nan=False))
                             for k,v in {"kind":kind,"schema_version":schema_version,"source":identity}.items()))
            yield original, out, identity
            if not out.in_transaction:
                raise SidecarError("sidecar builder ended its transaction prematurely")
            out.commit()
            if out.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                raise SidecarError("sidecar integrity check failed")
            out.close()
            out = None
            if _source(c, original) != identity:
                raise SidecarError("Books database changed during sidecar build")
            _path(c,p)
            if _validate_target(c,p,kind,schema_version) != previous:
                raise SidecarError("sidecar target changed during build")
            with tmp.open("rb") as f:
                os.fsync(f.fileno())
            if previous is None:
                # Fail if another process has created the path since validation.
                os.link(tmp,p)
                tmp.unlink()
            else:
                fs_compat.replace(tmp,p)
    except (sqlite3.DatabaseError, OSError) as exc:
        raise SidecarError(f"sidecar build failed: {exc}") from exc
    finally:
        if out is not None:
            out.close()
        tmp.unlink(missing_ok=True)


@contextmanager
def read_sidecar(c, path, *, kind, schema_version):
    """Pin source and sidecar read snapshots; reject stale or replaced files."""
    p = _path(c,path,required=True)
    before_source = _file_identity(c.database)
    before_side = _file_identity(p)
    with books.connect(c) as original:
        identity = _source(c,original)
        if identity["file_identity"] != before_source:
            raise SidecarError("Books database replaced before read snapshot")
        with _ro(p) as side:
            if _meta(side,kind,schema_version) != identity or _file_identity(p) != before_side:
                raise SidecarError("sidecar stale, mismatched or replaced; rebuild explicitly")
            yield original, side, identity
            if _source(c,original) != identity or _file_identity(p) != before_side:
                raise SidecarError("sidecar/source changed during search")


def iter_current_blocks(c, original, *, max_blocks):
    """Stream indexed blocks, rejecting stale originals to avoid partial coverage."""
    books._int(max_blocks,1,MAX_BLOCKS,"max_blocks")
    count = original.execute("SELECT count(*) FROM blocks").fetchone()[0]
    if count > max_blocks:
        raise SidecarError("source index exceeds sidecar block budget")
    rows = original.execute(f"""SELECT {BLOCK_FIELDS}
      FROM blocks b JOIN documents d ON d.doc_id=b.doc_id AND d.version_id=b.version_id
      ORDER BY b.doc_id,b.rowid""")
    doc = None
    emitted = 0
    for row in rows:
        key = row["doc_id"], row["version_id"]
        if key != doc:
            doc = key
            if books._source_status(c,row) != "stat_match_unverified":
                raise SidecarError("stale source document; restore/reindex before rebuilding sidecar")
        emitted += 1
        yield row
    if emitted != count:
        raise SidecarError("Books block/version join incomplete; rebuild source index")


def hydrate(c, original, block_id, *, scope=None, expected_version=None):
    """Apply the existing Books scope and source check before emitting evidence."""
    if not isinstance(block_id,str) or not books.DIGEST_RE.fullmatch(block_id):
        raise SidecarError("invalid sidecar block id")
    clauses,args = books._scope(c,**(scope or {}))
    q = f"""SELECT {BLOCK_FIELDS} FROM blocks b JOIN documents d
             ON d.doc_id=b.doc_id AND d.version_id=b.version_id WHERE b.block_id=?"""
    if expected_version is not None:
        if not isinstance(expected_version,str) or not books.DIGEST_RE.fullmatch(expected_version):
            raise SidecarError("invalid sidecar version id")
        clauses.append("b.version_id=?")
        args.append(expected_version)
    if clauses:
        q += " AND " + " AND ".join(clauses)
    row = original.execute(q,(block_id,*args)).fetchone()
    if row is None:
        return None
    doc = books._display_doc(c,row)
    if doc["source_status"] != "stat_match_unverified":
        return None
    record = json.loads(row["block_json"])
    return {**doc,"block_id":row["block_id"],"locator":record["locator"],
            "heading_path":record.get("heading_path",[]),"text":row["text"]}
