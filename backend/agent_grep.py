"""Agent 精确检索:按页聚合索引匹配,不把分块计数冒充印刷页计数。"""
import hashlib
import re
import sys
import threading
import time
from array import array
from collections import OrderedDict
from contextlib import closing
from itertools import groupby
from operator import itemgetter

import pyarrow as pa
import pyarrow.compute as pc

from . import library, scope
from .agent_paging import bounded_items, fingerprint

_CACHE = OrderedDict()
_CACHE_LOCK = threading.Lock()
_CACHE_TTL = 90
_CACHE_ENTRIES = 8
_CACHE_BYTES = 64 * 1024 * 1024
_PAGE_SEEN_BYTES = 2 * 1024 * 1024


def clear_cache():
    with _CACHE_LOCK:
        _CACHE.clear()


def _compile(pattern, match_mode, flex_separator):
    if match_mode == "regex":
        return library.compile_search_regex(pattern, flex_separator)[1], flex_separator
    if match_mode == "literal":
        return re.compile(re.escape(pattern)), False
    if match_mode == "symbol":
        # 先切分再转义:re.escape 会转义空白,不能直接送入正则的 flex_pattern。
        parts = re.split(library.SEP_CLASS, pattern)
        return re.compile(library.SEP_CLASS.join(map(re.escape, parts))), True
    raise library.LibraryError("match_mode 需为 regex、literal 或 symbol",
                               details={"parameter": "match_mode"})


def _filter_arrow(data, category, file, files):
    """复核下推条件,即使底层忽略 where 也不放宽文件范围。"""
    if not data.num_rows:
        return data
    mask = None
    if category:
        if "/" in category:
            mask = pc.starts_with(data["file"], category + "/")
        else:
            mask = pc.equal(data["category"], category)
    if file:
        sub = pc.match_substring(data["file"], file.replace("\\", "/"))
        mask = sub if mask is None else pc.and_(mask, sub)
    if files is not None:
        exact = pc.is_in(data["file"], value_set=pa.array(files, type=data["file"].type))
        mask = exact if mask is None else pc.and_(mask, exact)
    return data.filter(mask) if mask is not None else data


def _scan(table, category, file, files):
    columns = ["uid", "file", "page", "text", "category", "model_no", "md5"]
    schema = getattr(table, "schema", None)
    if isinstance(schema, pa.Schema) and "md5" not in schema.names:
        columns.remove("md5")
    where = scope.where_clause(category, file, files)
    if where:
        try:
            data = library.scan_arrow(table, columns, where=where)
        except TypeError:
            data = library.scan_arrow(table, columns)
    else:
        data = library.scan_arrow(table, columns)
    return _filter_arrow(data, category, file, files)


def _matching_rows(data, regex):
    """Arrow 稳定排序保留页内原始块顺序。一次只把一块正文转成 Python 字符串。"""
    if not data.num_rows:
        return
    files, pages, texts = data["file"], data["page"], data["text"]
    order = pc.sort_indices(data, sort_keys=[("file", "ascending"), ("page", "ascending")])
    for row in order:
        i = row.as_py()
        text = texts[i].as_py()
        if text and regex.search(text):
            yield (files[i].as_py(), int(pages[i].as_py()) + 1), i, text


def _windows(text, regex, context):
    """流式合并重叠窗口,不为高频词的每次命中保留一个对象。"""
    count = 0
    for match in regex.finditer(text):
        left = max(0, match.start() - context)
        if count and left > end:
            yield start, end, first, count
            count = 0
        if not count:
            start, first = left, match.group(0)
        end = min(len(text), match.end() + context)
        count += 1
    if count:
        yield start, end, first, count


class _WindowKeys:
    """第五个窗口之后也要精确去重。极大单页改用关闭即删除的 SQLite 临时库。"""

    def __init__(self):
        self.keys = set()
        self.size = 0
        self.db = None

    def add(self, key):
        if self.db is not None:
            return self.db.execute("INSERT OR IGNORE INTO seen VALUES (?)", (key,)).rowcount == 1
        if key in self.keys:
            return False
        self.keys.add(key)
        self.size += sys.getsizeof(key)
        if self.size + sys.getsizeof(self.keys) > _PAGE_SEEN_BYTES:
            import sqlite3
            self.db = sqlite3.connect("")
            self.db.execute("CREATE TABLE seen (k TEXT PRIMARY KEY) WITHOUT ROWID")
            self.db.executemany("INSERT INTO seen VALUES (?)", ((k,) for k in self.keys))
            self.keys.clear()
        return True

    def close(self):
        if self.db is not None:
            self.db.close()


class _Pages:
    """供 bounded_items 随机访问。只建行号和页边界,不为全部命中页生成上下文。"""

    def __init__(self, data, regex, context, version, identity):
        self.regex, self.context = regex, context
        rows = array("Q")
        self.offsets = array("Q", [0])
        # 无清单身份时仍按版本、命中页和每页次数识别旧游标,但决不复用扫描结果。
        digest = hashlib.sha256()
        for key, group in groupby(_matching_rows(data, regex), key=itemgetter(0)):
            matches = 0
            for _, i, text in group:
                rows.append(i)
                if not identity:
                    matches += sum(1 for _ in regex.finditer(text))
            self.offsets.append(len(rows))
            if not identity:
                digest.update(fingerprint((key, matches)).encode())
        self.revision = fingerprint((version, identity, digest.hexdigest()))
        # 稀疏命中时只保留命中块;稠密时不再复制整份 Arrow 正文。
        if len(rows) * 2 < data.num_rows:
            data = data.take(pa.array(rows, type=pa.uint64()))
            rows = range(len(rows))
        self.data, self.rows = data, rows

    def size(self):
        return self.data.get_total_buffer_size() + sys.getsizeof(self.rows) + sys.getsizeof(self.offsets)

    def __len__(self):
        return len(self.offsets) - 1

    def __getitem__(self, index):
        data = self.data
        start, end = self.offsets[index], self.offsets[index + 1]
        first = self.rows[start]
        md5 = data["md5"] if "md5" in data.column_names else None
        index_md5 = md5[first].as_py() if md5 is not None else None
        contexts = []
        texts, uids = data["text"], data["uid"]
        matches = omitted = 0
        with closing(_WindowKeys()) as seen:
            for pos in range(start, end):
                i = self.rows[pos]
                if index_md5 and md5[i].as_py() != index_md5:
                    index_md5 = None  # 不为混合修订版背书
                text = texts[i].as_py()
                for left, right, match, count in _windows(text, self.regex, self.context):
                    matches += count
                    content = text[left:right]
                    if not seen.add(" ".join(content.replace("|", " ").split())):
                        continue
                    if len(contexts) < 5:
                        contexts.append({"start_offset": left, "end_offset": right, "match": match,
                                         "context": content, "chunk_id": uids[i].as_py()})
                    else:
                        omitted += 1
        return {"file": data["file"][first].as_py(), "page": int(data["page"][first].as_py()) + 1,
                "model_no": data["model_no"][first].as_py(), "index_md5": index_md5,
                "contexts": contexts, "omitted_contexts": omitted, "indexed_matches": matches,
                "contexts_truncated": omitted > 0}


def _cached(key, build):
    if key is None:
        return build()
    with _CACHE_LOCK:
        now = time.monotonic()
        for old in [k for k, (at, _, _) in _CACHE.items() if now - at >= _CACHE_TTL]:
            del _CACHE[old]
        if key in _CACHE:
            _CACHE.move_to_end(key)
            return _CACHE[key][2]
    pages = build()
    size = pages.size()
    if size <= _CACHE_BYTES and _CACHE_ENTRIES > 0:
        with _CACHE_LOCK:
            _CACHE.pop(key, None)
            while _CACHE and (len(_CACHE) >= _CACHE_ENTRIES or
                              sum(entry[1] for entry in _CACHE.values()) + size > _CACHE_BYTES):
                _CACHE.popitem(last=False)
            _CACHE[key] = (time.monotonic(), size, pages)
    return pages


def grep(table, pattern: str, category: str, file: str, max_hits: int, context: int,
         flex_separator: bool, cursor: str, *, files=None, match_mode="regex", manufacturer: str = ""):
    regex, flex_separator = _compile(pattern, match_mode, flex_separator)
    category = library.normalize_category(category)
    paths = scope.normalize_files(files)
    query = ("grep", pattern, category, file, context, flex_separator, paths, match_mode)
    manufacturer = manufacturer.strip()
    version, identity = table.version, library.table_identity(table)
    if manufacturer:
        # 原始条件决定游标归属；厂家规则或绑定变化属于数据修订，不能复用旧扫描。
        query += (manufacturer,)
        rows = scope.indexed_rows(table, category, file, paths, manufacturer)
        paths = tuple(row["file"] for row in rows)
        version = (version, fingerprint(rows))
    if paths == ():
        pages, revision = [], fingerprint((version, identity))
    else:
        key = (identity, version, fingerprint(query)) if identity else None
        pages = _cached(key, lambda: _Pages(_scan(table, category, file, paths), regex,
                                            context, version, identity))
        revision = pages.revision
    return bounded_items(pages, "results", {"schema_version": 2, "pattern": pattern,
                         "match_mode": match_mode, "flex_separator": flex_separator,
                         "count_basis": "matched_pages",
                         "matches_basis": "indexed_text_including_duplicates"},
                         query, revision, max_hits, cursor)
