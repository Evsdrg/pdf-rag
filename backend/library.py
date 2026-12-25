"""共享索引句柄、元数据聚合、参数解析与领域错误;读取入口在 agent_documents。"""
import hashlib
import json
import logging
import math
import os
import re
import stat
import weakref
from pathlib import Path

from . import fs_compat, config, doc_utils, index_profile

log = logging.getLogger("pdfrag.library")

# 历史只是入库摘要,不是完整审计日志:限制记录数、单条跳过清单和总体积。
MAX_INGEST_HISTORY_RECORDS = 100
MAX_INGEST_HISTORY_BYTES = 512 * 1024
MAX_INGEST_SKIPPED = 100
MAX_INGEST_PATH_CHARS = 512


class LibraryError(Exception):
    """可预期的调用错误,同时返回稳定错误码与安全文案。"""

    status = 400
    code = "INVALID_ARGUMENT"

    def __init__(self, message: str, *, code: str | None = None, details: dict | None = None):
        super().__init__(message)
        self.code = code or self.code
        self.details = details or {}


class NotFound(LibraryError):
    """目标文件不存在 —— HTTP 侧映射成 404。"""

    status = 404
    code = "FILE_NOT_FOUND"


# 索引根目录的约定。分区待补清单属于活动索引,不与工作区一起过滤。
INGEST_REBUILD_DIR = ".ingest-rebuild"
INGEST_PENDING_PREFIX = ".ingest-pending-"
INDEX_PRIVATE_PREFIX = ".pdfrag-index-"
BUNDLE_TEMP_PREFIX = ".bundle-"


def is_index_workspace(name: str) -> bool:
    return name == INGEST_REBUILD_DIR or name.startswith((INDEX_PRIVATE_PREFIX, BUNDLE_TEMP_PREFIX))


def index_disk_usage(path: str | Path) -> tuple[int, int]:
    """活动索引的字节数、文件数。剪枝而非事后过滤,表内历史版本仍计入碎片。"""
    root = os.fspath(path)
    total = count = 0
    for directory, subdirs, names in os.walk(root):
        if directory == root:
            subdirs[:] = [name for name in subdirs if not is_index_workspace(name)]
            names = [name for name in names if not is_index_workspace(name)]
        for name in names:
            try:
                info = os.lstat(os.path.join(directory, name))
            except OSError:  # 入库期间文件可能已经被替换。
                continue
            if stat.S_ISREG(info.st_mode):
                total += info.st_size
                count += 1
    return total, count


# ---------- 连接与表句柄(两侧共用) ----------

# Windows may deny replacement while another process retains a Lance handle.
# Retain materialized metadata, not long-lived native file handles, on this OS.
_CACHE_INDEX_HANDLES = os.name != "nt"


class LocalTableKey:
    """Identity key for a table without a stable manifest fingerprint.

    Same live object and version compare equal; different objects never do.
    Real Lance tables are weak-referenced so cache keys cannot keep native
    handles alive and block index replacement on Windows.
    """
    __slots__ = ("_id", "_ref", "_strong", "version")

    def __init__(self, table):
        self._id = id(table)
        self.version = getattr(table, "version", None)
        try:
            self._ref = weakref.ref(table)
            self._strong = None
        except TypeError:
            self._ref = None
            self._strong = table

    def _target(self):
        return self._strong if self._ref is None else self._ref()

    def __hash__(self):
        return hash((self._id, self.version))

    def __eq__(self, other):
        if not isinstance(other, LocalTableKey) or self._id != other._id or self.version != other.version:
            return False
        target = self._target()
        return target is not None and target is other._target()


def table_key(table):
    """Stable cache key: manifest identity when available, else object identity."""
    identity = table_identity(table)
    return identity if identity is not None else LocalTableKey(table)


_DB_CACHE = None
_TABLE_CACHE = None
_TABLE_IDENTITY = None
_ARROW_BYTES_CACHE = None


def table_identity(table) -> str | None:
    """以不可变的 Lance 版本清单识别一次提交,不读正文或枚举历史版本。

    相同路径、版本号的独立数据库并不是同一代。兼容 Lance v1 和 v2 的文件名;
    若后端不暴露本地清单则不猜身份,调用者应跳过跨句柄/持久缓存。
    """
    uri = getattr(table, "uri", None)
    if not isinstance(uri, str) or not uri:
        return None
    version = int(table.version)
    for name in (f"{2**64 - 1 - version:020d}", str(version)):
        try:
            manifest = fs_compat.local_path(uri) / "_versions" / f"{name}.manifest"
            st = manifest.stat()
        except (OSError, ValueError):
            continue
        key = (uri, version, st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns)
        return hashlib.blake2s(repr(key).encode(), digest_size=16).hexdigest()
    return None


def get_db():
    """LanceDB 连接单例:避免每个请求/工具调用重复 connect。

    注意 lance 的 DBConnection 本身开销不大,但重复创建会让句柄与内部缓存
    反复重建;单例是两侧原本就该有的一致性。

    判定"库非空"必须看表名列表而不是 `if db.list_tables():` —— 后者返回
    `ListTablesResponse` 对象,空库时 `bool()` 依然为真(实测),那样这层
    保护形同虚设,后面 open_table 直接抛异常。
    """
    global _DB_CACHE
    if not os.path.isdir(config.DB_PATH):
        return None
    if _DB_CACHE is None or not _CACHE_INDEX_HANDLES:
        import lancedb
        db = lancedb.connect(config.DB_PATH)
        if "chunks" in db_table_names(db):
            if not _CACHE_INDEX_HANDLES:
                return db
            _DB_CACHE = db
    return _DB_CACHE if _CACHE_INDEX_HANDLES else None


def db_table_names(db) -> list[str]:
    """库内表名列表(LanceDB 0.36 的 list_tables() 返回对象,不是 list)。

    放在 library 而非 vecstore:vecstore 依赖 library(取 scan_columns 等),
    反向导入会成环。
    """
    res = db.list_tables()
    return list(getattr(res, "tables", res))


def get_table():
    """按清单身份检测增量与整库换代;两份独立索引可能具有相同版本号。"""
    global _TABLE_CACHE, _TABLE_IDENTITY
    db = get_db()
    if db is None:
        return None
    try:
        fresh = db.open_table("chunks")
        if not _CACHE_INDEX_HANDLES:
            return fresh
        identity = table_identity(fresh)
        if identity and identity == _TABLE_IDENTITY and _TABLE_CACHE is not None:
            return _TABLE_CACHE
        _TABLE_CACHE, _TABLE_IDENTITY = fresh, identity
        return fresh
    except Exception:
        _TABLE_CACHE = _TABLE_IDENTITY = None
        return None


def reset_table():
    """丢弃缓存的连接与句柄(数据包导入替换索引后必须调用)。

    替换 `index.lance` 目录后,旧句柄指向已删除的 inode;不重置会一直读到旧数据。
    """
    global _DB_CACHE, _TABLE_CACHE, _TABLE_IDENTITY, _ARROW_BYTES_CACHE, _META_CACHE
    _DB_CACHE = _TABLE_CACHE = _TABLE_IDENTITY = None
    _ARROW_BYTES_CACHE = None
    # 目录被替换后新表可以恰好与旧表同版本。旧请求即使稍后完成也只能写旧字典。
    _META_CACHE = {}


def source_inventory(indexed: list[dict]) -> dict:
    """只扫描文件名,对比源目录与索引;不读取手册正文,不访问上游。"""
    indexed_paths = {item["file"].replace("\\", "/"): item["kind"] for item in indexed}
    source = {}
    try:
        for root, prefix in doc_utils.source_directories(internal=True, external=True, indexed=indexed_paths):
            for _, rel in doc_utils.iter_pdfs(root):
                source[prefix + rel] = "md" if doc_utils.is_markdown(rel) else "pdf"
    except ValueError as exc:
        raise LibraryError(str(exc), code="SOURCE_UNAVAILABLE") from exc
    except OSError:
        raise LibraryError("源手册目录不可读或未配置，请检查存储根和挂载", code="SOURCE_UNAVAILABLE") from None
    unindexed = sorted(set(source) - set(indexed_paths))
    missing = sorted(set(indexed_paths) - set(source))

    def counts(paths, mapping):
        return {kind: sum(mapping[path] == kind for path in paths) for kind in ("pdf", "md")}

    return {
        "source_files": len(source),
        "indexed_files": len(indexed_paths),
        "source_by_kind": counts(source, source),
        "indexed_by_kind": counts(indexed_paths, indexed_paths),
        "unindexed_files": len(unindexed),
        "unindexed_by_kind": counts(unindexed, source),
        "missing_source_files": len(missing),
        "unindexed_examples": unindexed[:5],
        "missing_source_examples": missing[:5],
    }


# ---------- 变体正则(grep) ----------

# PDF 提取时下标经常丢失,同一符号在库里有两种形态("VDD_APC" 与 "VDD APC",
# 实测空格形态占 71%);不宽容匹配会漏掉另一部分实例。
SEP_CLASS = r"[_\s]+"


def flex_pattern(pattern: str) -> str:
    """把模式里的下划线/连续空白统一放宽成 [_\\s]+。"""
    out: list[str] = []
    i = 0
    while i < len(pattern):
        ch = pattern[i]
        if ch == "\\" and i + 1 < len(pattern):
            out.append(pattern[i:i + 2])
            i += 2
            continue
        if ch == "[":
            end = i + 1
            while end < len(pattern):
                if pattern[end] == "\\":
                    end += 2
                elif pattern[end] == "]":
                    end += 1
                    break
                else:
                    end += 1
            out.append(pattern[i:end])
            i = end
            continue
        if ch == "{":
            end = pattern.find("}", i + 1)
            if end >= 0:
                out.append(pattern[i:end + 1])
                i = end + 1
                continue
        if ch != "_" and not ch.isspace():
            out.append(ch)
            i += 1
            continue
        while i < len(pattern) and (pattern[i] == "_" or pattern[i].isspace()):
            i += 1
        out.append(SEP_CLASS)
    return "".join(out)


def compile_search_regex(pattern: str, flex: bool):
    """返回 (校验用正则, 检索用正则)。宽容版本编译失败时退回原模式。"""
    try:
        rx = re.compile(pattern)
    except re.error as e:
        raise LibraryError(f"正则无效: {e}") from e
    if not flex:
        return rx, rx
    flexed = flex_pattern(pattern)
    if SEP_CLASS not in flexed:
        return rx, rx
    try:
        return rx, re.compile(flexed)
    except re.error:
        return rx, rx


# ---------- 共享扫描 ----------

def scan_arrow(table, columns: list[str], where: str | None = None):
    """投影下推读取指定列(可选 SQL 过滤下推),返回 arrow 表。

    避免 `to_arrow()` 先把整表(含 768 维 vector 列)物化再 select ——
    实测本机 8.5k 行:to_arrow().select() 54ms / 峰值 RSS +273MB;下推 16ms,
    只读所需列(省掉 26MB 向量)。空查询默认返回全表,但显式传
    limit=count_rows() 兜底,不依赖该默认行为(跨版本可能被改成默认截断)。
    """
    q = table.search()
    if where:
        q = q.where(where)
    return q.select(list(columns)).limit(table.count_rows()).to_arrow()


def scan_columns(table, columns: list[str]) -> list[dict]:
    """scan_arrow 的 list[dict] 形式。MCP 与 HTTP 两侧共用。"""
    return scan_arrow(table, columns).to_pylist()


# ---------- 元数据派生结果缓存 ----------
# /api/files 与 /api/extract/report 各扫一遍全表(后者还要物化 text 列),
# 而这两份数据只在 ingest 时变化 —— 用 table.version 做失效信号。
# 放在 library 是为了让 HTTP(main.py)与同进程的 MCP(server.py)共享一份。
_META_CACHE: dict[str, tuple[object, object, object]] = {}


def cached(key: str, table, produce, *, revision=None):
    """同一份清单可跨句柄复用;附属表的修订放入 revision 而不扩张键空间。"""
    cache = _META_CACHE
    identity = table_identity(table)
    signature = (identity, table.version, revision)
    hit = cache.get(key)
    if hit is not None and (identity or hit[0] is table) and hit[1] == signature:
        return hit[2]
    val = produce()
    if _CACHE_INDEX_HANDLES or identity:
        cache[key] = (table if _CACHE_INDEX_HANDLES else None, signature, val)
    return val


def files_index(table) -> list[dict]:
    """全部文件的聚合元数据(file/category/model_no/product/kind/pages/chunks)。

    含 version(MCP 侧历史契约里有它,HTTP 侧不用但多带一个字段无妨)。
    """
    def build():
        records = scan_columns(
            table, ["file", "category", "model_no", "c_id", "version", "page"])
        seen: dict[str, dict] = {}
        for r in records:
            k = r["file"]
            # if-not-in 而非 setdefault:后者每行都无条件构造默认 dict,
            # 等于对每块(而非每文件)跑一次 product_label 正则(实测 20ms → 1ms)
            if k not in seen:
                seen[k] = {
                    "file": k, "category": r["category"], "model_no": r["model_no"],
                    "c_id": r["c_id"], "version": r["version"], "pages": 0, "chunks": 0,
                    "product": doc_utils.product_label(k),
                    "kind": "md" if doc_utils.is_markdown(k) else "pdf",
                }
            f = seen[k]
            f["chunks"] += 1
            f["pages"] = max(f["pages"], int(r["page"]) + 1)
        return sorted(seen.values(), key=lambda x: x["file"])
    return cached("files", table, build)


def normalize_category(category: str | None) -> str:
    """规范化分类或子目录前缀（统一正斜杠并去掉首尾斜杠）。"""
    return (category or "").replace("\\", "/").strip("/")


def category_matches(row_category: str, row_file: str, filter_category: str | None) -> bool:
    """判断单行记录是否命中分类条件：一级目录按 category 精确匹配，多级路径按 file 前缀匹配。"""
    cat = normalize_category(filter_category)
    if not cat:
        return True
    if "/" in cat:
        return (row_file or "").startswith(cat + "/")
    return row_category == cat


def categories(table) -> list[str]:
    """全部类别目录(去重排序)。"""
    return cached("categories", table, lambda: sorted(
        {r["category"] for r in scan_columns(table, ["category"]) if r["category"]}))


def category_tree(table) -> dict[str, list[str]]:
    """按一级目录汇总所有出现过的多级子目录前缀（缓存按表版本自动失效）。"""
    def build():
        tree: dict[str, set[str]] = {cat: set() for cat in categories(table)}
        for item in files_index(table):
            top = item["category"]
            if not top:
                continue
            bucket = tree.setdefault(top, set())
            logical = item["file"].replace("\\", "/").strip("/")
            parts = logical.split("/")[:-1]
            if logical.startswith(doc_utils.EXTERNAL_FILE_PREFIX):
                # 仅看索引，离线根也能展示。跳过存储位置和分类前的用户目录，
                # 但下推时仍需从 external/ 开始的完整路径，不能跨位置混选。
                offset = 3 if logical.startswith(doc_utils.NAMED_ROOT_PREFIX) else 1
                if top not in parts[offset:]:
                    continue
                start = parts.index(top, offset) + 1
            elif parts[:1] == [top]:
                start = 2
            else:
                continue
            for depth in range(start, len(parts) + 1):
                bucket.add("/".join(parts[:depth]))
        return {top: sorted(subs) for top, subs in sorted(tree.items())}
    return cached("category_tree", table, build)


def category_prefixes(table) -> set[str]:
    """全部有效分类与子目录前缀集合。"""
    tree = category_tree(table)
    out = set(categories(table))
    for subs in tree.values():
        out.update(subs)
    return out


def _streamed_arrow_bytes(table) -> int:
    """逐批累计真实 Arrow 数据量,避免为状态检查物化整张表。"""
    rows = table.count_rows()
    if not rows:
        return 0
    return sum(batch.nbytes for batch in table.search().limit(rows).to_batches(batch_size=1024))


def _arrow_bytes(table) -> int | None:
    """主表与全部分区表的 Arrow 字节数(含向量列),作为碎片比的分母。

    分批读取把峰值内存限制在单批附近,并按主表身份及各表版本缓存。任何一个
    分区不可读都返回 None:部分体积不是完整基准,不能拿来计算碎片比。
    """
    global _ARROW_BYTES_CACHE
    try:
        import lancedb

        db = lancedb.connect(str(config.DB_PATH))
        parts = [(name, db.open_table(name)) for name in db_table_names(db)
                 if name.startswith("vec_") and name != "vec_meta"]
        versions = (int(table.version), tuple(
            (name, int(part.version), str(getattr(part, "uri", "") or "")) for name, part in parts))
    except Exception:
        return None
    cache_owner = table
    if not _CACHE_INDEX_HANDLES:
        # Versions can be reused across independently replaced directories.
        identities = (table_identity(table), *(table_identity(part) for _, part in parts))
        cache_owner = identities if all(identities) else None
    cached = _ARROW_BYTES_CACHE
    if cached is not None and cached[1] == versions and (
            cached[0] is table if _CACHE_INDEX_HANDLES else cache_owner is not None and cached[0] == cache_owner):
        return cached[2]
    try:
        total = _streamed_arrow_bytes(table)
        for _, part in parts:
            total += _streamed_arrow_bytes(part)
    except Exception:
        return None
    if cache_owner is not None:
        _ARROW_BYTES_CACHE = (cache_owner, versions, total)
    return total


def ingest_history_file() -> Path:
    """持久化的索引历史路径。

    历史是运行数据,必须放在 data/ 挂载里。早期写到代码根目录(容器内 /app),
    每次重建容器都会被清空,资料库的“索引历史”因此一直为空。
    """
    return Path(config.SETTINGS_FILE).parent / "ingest_history.json"


def _normalise_history_record(value: dict) -> dict:
    """只保留入库摘要字段,并限制自由文本与跳过清单的规模。"""
    record: dict = {}
    if isinstance(value.get("time"), str):
        record["time"] = value["time"][:64]
    if value.get("status") in ("done", "partial", "failed"):
        record["status"] = value["status"]
    for key in ("added", "removed", "chunks", "elapsed", "total_files", "error_count"):
        item = value.get(key)
        if item is None or isinstance(item, int) and not isinstance(item, bool) \
                or isinstance(item, float) and math.isfinite(item):
            record[key] = item
    skipped = value.get("skipped")
    paths = [item[:MAX_INGEST_PATH_CHARS] for item in skipped if isinstance(item, str)] \
        if isinstance(skipped, list) else []
    record["skipped"] = paths[:MAX_INGEST_SKIPPED]
    omitted = max(0, len(paths) - MAX_INGEST_SKIPPED)
    previous_omitted = value.get("skipped_omitted")
    if isinstance(previous_omitted, int) and not isinstance(previous_omitted, bool) and previous_omitted > 0:
        omitted += previous_omitted
    if omitted > 0:
        record["skipped_omitted"] = omitted
    return record


def _serialize_history(records: list[dict]) -> bytes:
    """生成有界 JSON:优先丢最旧摘要,绝不截断 JSON 文本本身。"""
    bounded = [_normalise_history_record(item) for item in records if isinstance(item, dict)]
    bounded = bounded[-MAX_INGEST_HISTORY_RECORDS:]
    while bounded:
        payload = (json.dumps(bounded, ensure_ascii=False, indent=1) + "\n").encode("utf-8")
        if len(payload) <= MAX_INGEST_HISTORY_BYTES:
            return payload
        if len(bounded) > 1:
            bounded = bounded[1:]
            continue
        # 单条也可能因大量跳过文件而超限;保留入库统计,省略路径明细。
        record = bounded[0]
        if record["skipped"]:
            record["skipped_omitted"] = record.get("skipped_omitted", 0) + len(record["skipped"])
            record["skipped"] = []
            continue
        raise ValueError("单条索引历史摘要超过体积上限")
    return b"[]\n"


def read_ingest_history() -> list[dict]:
    """读取有界且完整的 JSON;新路径不存在时兼容旧的容器内文件。"""
    candidates = [ingest_history_file(),
                  Path(config.DB_PATH).parent / "ingest_history.json",
                  Path(__file__).resolve().parent.parent / "ingest_history.json"]
    seen = set()
    for path in candidates:
        key = str(path)
        if key in seen:
            continue
        seen.add(key)
        try:
            # 先 stat,避免异常大文件被整体读入内存;不读取被截断的 JSON 猜测内容。
            if path.stat().st_size > MAX_INGEST_HISTORY_BYTES:
                log.warning("索引历史超过 %d 字节,忽略: %s", MAX_INGEST_HISTORY_BYTES, path)
                continue
            with path.open("rb") as handle:
                raw = handle.read(MAX_INGEST_HISTORY_BYTES + 1)
            if len(raw) > MAX_INGEST_HISTORY_BYTES:
                continue
            value = json.loads(raw)
            if isinstance(value, list):
                records = [_normalise_history_record(item) for item in value if isinstance(item, dict)]
                return records[-MAX_INGEST_HISTORY_RECORDS:]
        except (OSError, ValueError, TypeError):
            continue
    return []


def write_ingest_history(records: list[dict]) -> None:
    """原子写入有界历史,并把文件内容同步到磁盘后再替换正式文件。"""
    payload = _serialize_history(records)
    path = ingest_history_file()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    try:
        with tmp.open("wb") as handle:
            handle.write(payload)
            handle.flush()
            os.fsync(handle.fileno())
        fs_compat.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)


def append_ingest_history(record: dict) -> None:
    """追加一条真实入库记录,读取旧路径后写到新的持久路径。"""
    write_ingest_history([*read_ingest_history(), record])


def index_health(table) -> dict:
    """索引健康度:回答"索引是否可用、有哪些已知问题"。

    只读本地文件与表数据,不访问上游。规模变大后,单看
    "有多少文件"已经不够——还需要知道索引是否过期、磁盘是否被历史版本
    撑大、上次索引进程是否留下了未处理的文件。

    各字段的口径都写在返回值里,避免把代理量当成精确值:
    * `fragmentation_ratio` 是目录体积 / 分批累计的 Arrow 数据量,>4 说明历史版本在堆积;
    * `pending_ingest` 只表示"上次记录里有未完成项",不代表当前正在运行。
    """
    from pathlib import Path

    db_path = Path(config.DB_PATH)
    index_mode = index_profile.profile(db_path)
    health: dict = {"status": "unknown", "warnings": [], "index_profile": index_mode}

    if index_mode == "unknown":
        health["warnings"].append(index_profile.profile_warning())
    if table is None:
        health["status"] = "missing"
        health["warnings"].append({"code": "INDEX_MISSING", "message": "索引表不存在"})
        return health

    rows = table.count_rows()
    health.update(rows=rows, table_version=int(table.version))

    # 1) FTS 与向量索引是否就位:缺了会让检索静默降级或退化成暴力扫描。
    try:
        indices = list(table.list_indices())
        health["fts_index"] = [i.name for i in indices if str(i.index_type).upper().find("FTS") >= 0
                               or str(i.index_type).upper().find("INVERT") >= 0]
        if not health["fts_index"]:
            health["warnings"].append(
                {"code": "FTS_INDEX_MISSING", "message": "主表没有全文索引,关键词检索会失败或退化"})
    except Exception as error:
        health["fts_index"] = None
        health["warnings"].append({"code": "FTS_INDEX_UNAVAILABLE",
                                   "message": f"全文索引状态不可读: {type(error).__name__}"})

    if index_mode == "unknown":
        health["vector_partitions"] = None
    elif index_mode == "fts_only":
        # FTS-only 按契约没有向量分区，缺向量不是降级。
        health["vector_partitions"] = []
    else:
        try:
            import lancedb
            from . import vecstore

            db = lancedb.connect(str(db_path))
            names = [n for n in db_table_names(db) if n.startswith("vec_") and n != vecstore.META_TABLE]
            # 有物理分区不代表查询会选中它；只读契约表，不探测上游或扫描向量。
            selected = {vecstore.partition_table_name(m["slug"]) for m in vecstore.select_partitions(db)}
            parts = []
            for name in names:
                part = db.open_table(name)
                indices = list(part.list_indices())
                size = part.count_rows()
                parts.append({"table": name, "rows": size, "selected": name in selected,
                              "indices": [i.name for i in indices],
                              "index_state": vecstore.index_state(size, any(map(vecstore.is_vector_index, indices)))})
            health["vector_partitions"] = parts
            if not parts:
                health["warnings"].append(
                    {"code": "VECTOR_MISSING", "message": "没有向量分区,语义检索不可用"})
            elif not selected.intersection(names):
                health["warnings"].append({
                    "code": "VECTOR_NO_PARTITION",
                    "message": "存在向量分区，但当前配置未选中任何可用分区。请核对模型名、维度、输入类型、优先级和排除项。"})
            elif selected.difference(names):
                health["warnings"].append({"code": "VECTOR_PARTITION_UNAVAILABLE",
                                           "message": "部分已选向量分区的物理表缺失，请核对分区元数据。"})
            for part in parts:
                if part["index_state"] == "missing":
                    health["warnings"].append(
                        {"code": "VECTOR_INDEX_MISSING",
                         "message": f"{part['table']} 未建向量索引,检索会退化为暴力扫描"})
                if part["rows"] != rows:
                    health["warnings"].append(
                        {"code": "VECTOR_ROW_MISMATCH",
                         "message": f"{part['table']} 有 {part['rows']} 行,主表 {rows} 行"})
        except Exception as error:
            health["vector_partitions"] = None
            health["warnings"].append({"code": "VECTOR_UNAVAILABLE",
                                       "message": f"向量分区不可读: {type(error).__name__}"})

    # 2) 磁盘体积与碎片:长期增量会让历史版本堆积(实测曾达 9 倍开销)。
    try:
        total, count = index_disk_usage(db_path)
        health.update(disk_bytes=total, disk_files=count)
        # 基准必须是**真实数据量**:主表文本 + 向量列,不是按块数瞎估。
        # 早先按 400 字节/块估算,把 768 维向量漏掉,导致 2.2 倍的正常索引
        # 被误报成 28 倍碎片。拿不到数据量时不报这个指标,而不是给个错数。
        data_bytes = _arrow_bytes(table)
        if data_bytes is not None:
            health["data_bytes"] = data_bytes
            ratio = total / data_bytes if data_bytes else None
            if ratio is not None:
                health["fragmentation_ratio"] = round(ratio, 2)
            # 小索引的固定开销(manifest、schema、footer)会让比值天然偏高,
            # 例如 20 行的测试表也有 5 倍。低于 1MB 数据量时不判碎片,避免误报。
            if data_bytes >= 1_000_000 and ratio is not None and ratio > 4:
                health["warnings"].append(
                    {"code": "INDEX_FRAGMENTED",
                     "message": f"索引目录约 {total/1048576:.0f}MB,为数据量的 {ratio:.1f} 倍;"
                                "可运行 tools/compact_index.py 合并历史版本"})
        else:
            health["data_bytes"] = None
            health["warnings"].append({"code": "DATA_SIZE_UNAVAILABLE",
                                       "message": "完整数据体积不可读,未计算索引碎片比"})
    except Exception:
        health["disk_bytes"] = None

    # 3) 上次索引的结果:未索引/失效引用/跳过的文件/错误。
    try:
        records = read_ingest_history()
        if not records:
            health["last_ingest"] = None
            last = {}
            skipped = []
        else:
            last = records[-1]
            skipped = last.get("skipped") or []
            omitted = last.get("skipped_omitted", 0)
            if isinstance(omitted, bool) or not isinstance(omitted, int) or omitted < 0:
                omitted = 0
            total_skipped = len(skipped) + omitted
            health["last_ingest"] = {
                "time": last.get("time"), "added": last.get("added"),
                "removed": last.get("removed"), "chunks": last.get("chunks"),
                "elapsed": last.get("elapsed"), "skipped": total_skipped,
                "skipped_omitted": omitted, "skipped_examples": skipped[:5],
                "status": last.get("status"), "total_files": last.get("total_files"),
                "error_count": last.get("error_count"),
            }
            if last.get("status") in ("failed", "partial"):
                health["warnings"].append({"code": "INGEST_INCOMPLETE",
                                           "message": "上次入库未全部成功，请查看任务错误并重试"})
        if health["last_ingest"] and health["last_ingest"]["skipped"]:
            total = health["last_ingest"]["skipped"]
            health["warnings"].append(
                {"code": "FILES_SKIPPED",
                 "message": f"上次索引有 {total} 个文件未产生文本,未进入索引"})
    except Exception:
        health["last_ingest"] = None

    # 4) 实体桥快照:这里只报告文件是否存在;版本匹配由实际加载时校验。
    try:
        snapshot = Path(config.SETTINGS_FILE).parent / "entity_index.pkl"
        if snapshot.exists():
            stat = snapshot.stat()
            health["entity_snapshot"] = {"bytes": stat.st_size,
                                         "mtime": int(stat.st_mtime)}
    except Exception:
        pass

    health["status"] = "degraded" if health["warnings"] else "ok"
    return health

def extract_report(table, threshold: float) -> list[dict]:
    """逐文档提取质量(每页字符数、suspect 标记),按每页字符数升序。

    缓存键含 threshold:改了"每页字数告警线"后 suspect 必须跟着变。
    """
    def build():
        rows = scan_columns(table, ["file", "category", "model_no", "page", "text"])
        agg: dict[str, dict] = {}
        for r in rows:
            k = r["file"]
            if k in agg:
                item = agg[k]
            else:
                item = agg[k] = {
                    "file": k, "category": r["category"], "model_no": r["model_no"],
                    "chunks": 0, "chars": 0, "pages": 0,
                }
            item["chunks"] += 1
            item["chars"] += len(r["text"])
            item["pages"] = max(item["pages"], int(r["page"]) + 1)
        out = []
        for item in agg.values():
            per_page = item["chars"] / max(1, item["pages"])
            item["chars_per_page"] = round(per_page, 1)
            item["suspect"] = per_page < threshold
            out.append(item)
        out.sort(key=lambda x: x["chars_per_page"])
        return out
    return cached(f"report:{threshold}", table, build)


# ---------- 读页 ----------

def parse_page_spec(spec: str, max_pages: int = 1000) -> list[int]:
    """解析有界页码列表,在展开范围前校验容量。"""
    spec = (spec or "").strip()
    nums: list[int] = []
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        try:
            if "-" in part:
                a, _, b = part.partition("-")
                start, stop = int(a), int(b)
                count = stop - start + 1
                if count < 1:
                    raise ValueError
            else:
                start = stop = int(part)
                count = 1
        except ValueError:
            raise LibraryError(f"页码格式无效: {part}") from None
        if len(nums) + count > max_pages:
            raise LibraryError(f"单次最多请求 {max_pages} 页", code="TOO_MANY_PAGES")
        nums.extend(range(start, stop + 1))
    if not nums:
        raise LibraryError('未解析出页码,示例:pages="62,63" 或 "62-65"')
    return nums
