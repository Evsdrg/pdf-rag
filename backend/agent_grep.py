"""Agent 精确检索:按页聚合索引匹配,不把分块计数冒充印刷页计数。"""
import pyarrow.compute as pc

from . import library, retrieval
from .agent_paging import bounded_items, fingerprint


def _normalize(text):
    return " ".join(text.replace("|", " ").split())


def _where_clause(category: str, file: str) -> str | None:
    conds = []
    cat = library.normalize_category(category)
    if cat:
        if "/" in cat:
            conds.append(f"file LIKE '{retrieval._sql_quote(retrieval._like_literal(cat))}/%'")
        else:
            conds.append(f"category = '{retrieval._sql_quote(cat)}'")
    if file:
        conds.append(f"file LIKE '%{retrieval._sql_quote(retrieval._like_literal(file))}%'")
    return " AND ".join(conds) if conds else None


def _filter_arrow(data, category: str, file: str):
    """PyArrow 侧字面兜底过滤,避免 DataFusion LIKE 差异或全量转 Python 字典。"""
    mask = None
    cat = library.normalize_category(category)
    if cat:
        if "/" in cat:
            mask = pc.starts_with(data["file"], cat + "/")
        else:
            mask = pc.equal(data["category"], cat)
    if file:
        file_mask = pc.match_substring(data["file"], file.replace("\\", "/"))
        mask = file_mask if mask is None else pc.and_(mask, file_mask)
    return data.filter(mask) if mask is not None else data


def grep(table, pattern: str, category: str, file: str, max_hits: int, context: int,
         flex_separator: bool, cursor: str):
    _, regex = library.compile_search_regex(pattern, flex_separator)
    cols = ["uid", "file", "page", "text", "category", "model_no"]
    where = _where_clause(category, file)
    if where:
        try:
            data = library.scan_arrow(table, cols, where=where)
        except TypeError:
            data = library.scan_arrow(table, cols)
    else:
        data = library.scan_arrow(table, cols)
    data = _filter_arrow(data, category, file)
    texts = data["text"].to_pylist() if data.num_rows else []
    uid_col = data["uid"]
    file_col = data["file"]
    page_col = data["page"]
    model_col = data["model_no"]
    groups = {}
    for idx, text in enumerate(texts):
        if not text or not regex.search(text):
            continue
        file_val = file_col[idx].as_py()
        page_val = int(page_col[idx].as_py()) + 1
        uid_val = uid_col[idx].as_py()
        model_val = model_col[idx].as_py()
        key = (file_val, page_val)
        group = groups.setdefault(key, {"file": key[0], "page": key[1],
                                  "model_no": model_val, "contexts": [],
                                  "omitted_contexts": 0, "seen": set(),
                                  "indexed_matches": 0})
        windows = []
        for match in regex.finditer(text):
            group["indexed_matches"] += 1
            start, end = max(0, match.start() - context), min(len(text), match.end() + context)
            if windows and start <= windows[-1]["end_offset"]:
                windows[-1]["end_offset"] = max(end, windows[-1]["end_offset"])
            else:
                windows.append({"start_offset": start, "end_offset": end,
                                "match": match.group(0)})
        for window in windows:
            content = text[window["start_offset"]:window["end_offset"]]
            normalized = _normalize(content)
            if normalized in group["seen"]:
                continue
            group["seen"].add(normalized)
            if len(group["contexts"]) < 5:
                group["contexts"].append({**window, "context": content,
                                          "chunk_id": uid_val})
            else:
                group["omitted_contexts"] += 1
    items = []
    for key in sorted(groups):
        item = groups[key]
        item.pop("seen")
        item["contexts_truncated"] = item["omitted_contexts"] > 0
        items.append(item)
    revision = fingerprint((table.version, [(key, value["indexed_matches"]) for key, value in sorted(groups.items())]))
    scope = ("grep", pattern, category, file, context, flex_separator)
    return bounded_items(items, "results", {"schema_version": 2, "pattern": pattern,
                         "flex_separator": flex_separator, "count_basis": "matched_pages",
                         "matches_basis": "indexed_text_including_duplicates"},
                         scope, revision, max_hits, cursor)
