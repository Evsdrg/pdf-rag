"""MCP 与统一 REST 查询/读取接口共享的领域入口。"""
import logging
from datetime import datetime

from . import agent_documents, agent_grep, config, library, retrieval, scope as query_scope
from .agent_paging import MAX_RESPONSE_BYTES, bounded_items, fingerprint, json_size

log = logging.getLogger("pdfrag.agent_api")
SCHEMA_VERSION = 2


def response(**values) -> dict:
    return {"schema_version": SCHEMA_VERSION, **values}


def error_payload(error: library.LibraryError) -> dict:
    return response(error={"code": error.code, "message": str(error), "details": error.details})


def invoke(function, *args, **kwargs) -> tuple[dict, int]:
    try:
        return function(*args, **kwargs), 200
    except library.LibraryError as error:
        return error_payload(error), error.status
    except Exception:
        log.exception("Agent 请求失败")
        error = library.LibraryError("请求执行失败,请检查服务端日志", code="INTERNAL_ERROR")
        return error_payload(error), 500


def require_table():
    table = library.get_table()
    if table is None:
        raise library.LibraryError("索引不存在,请先通过管理界面构建索引", code="INDEX_NOT_FOUND")
    return table


def check_int(value: int, name: str, low: int, high: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise library.LibraryError(f"{name} 需在 {low}–{high} 之间", details={"parameter": name})
    return value


def _read_budget(max_chars: int) -> int:
    value = max_chars or min(int(config.get("page_max_chars")), 12000)
    return check_int(value, "max_chars", 256, 12000)


def read_page(file: str, page: int, max_chars: int = 0, cursor: str = "",
              expected_md5: str = "") -> dict:
    check_int(page, "page", 1, 1_000_000)
    return agent_documents.read(file, [page], _read_budget(max_chars), cursor, single=True,
                                expected_md5=expected_md5)


def read_pages(file: str, pages: str, max_chars: int = 0, cursor: str = "",
               expected_md5: str = "") -> dict:
    numbers = library.parse_page_spec(pages, max_pages=50)
    return agent_documents.read(file, numbers, _read_budget(max_chars), cursor,
                                expected_md5=expected_md5)


def read_section(file: str, section_id: str, max_chars: int = 0, cursor: str = "",
                 expected_md5: str = "") -> dict:
    if not section_id:
        raise library.LibraryError("section_id 不可为空", code="INVALID_SECTION")
    return agent_documents.read(file, [], _read_budget(max_chars), cursor, section_id=section_id,
                                expected_md5=expected_md5)


def get_outline(file: str, max_level: int = 2, limit: int = 60, cursor: str = "") -> dict:
    check_int(max_level, "max_level", 1, 6)
    check_int(limit, "limit", 1, 100)
    return agent_documents.outline(file, max_level, limit, cursor)


def list_files(category: str = "", file: str = "", model_no: str = "", kind: str = "",
               limit: int = 30, cursor: str = "") -> dict:
    check_int(limit, "limit", 1, 100)
    if kind not in ("", "pdf", "md"):
        raise library.LibraryError("kind 需为 pdf 或 md")
    table = require_table()
    files = library.files_index(table)
    cat = library.normalize_category(category)
    check_category(table, cat)
    files = [{**f, "pages_basis": "indexed_max_page"} for f in files
             if library.category_matches(f["category"], f["file"], cat)
             and (not file or file.replace("\\", "/").casefold() in f["file"].casefold())
             and (not model_no or model_no.casefold() in f["model_no"].casefold())
             and (not kind or f["kind"] == kind)]
    scope = ("files", cat, file, model_no, kind)
    revision = library.table_identity(table) or fingerprint((config.DB_PATH, table.version, files))
    return bounded_items(files, "files", response(), scope, revision, limit, cursor)


def list_categories() -> dict:
    table = require_table()
    values = library.categories(table)
    return response(categories=values, count=len(values),
                    subcategories=library.category_tree(table))


def check_category(table, category: str):
    cat = library.normalize_category(category)
    if not cat:
        return
    valid = library.category_prefixes(table) if "/" in cat else library.categories(table)
    if cat not in valid:
        raise library.LibraryError("该分类未在索引中找到,请先读取类别列表", code="CATEGORY_NOT_FOUND",
                                   details={"category": category})


def grep(pattern: str, category: str = "", file: str = "", max_hits: int = 20,
         context: int = 60, flex_separator: bool = True, cursor: str = "",
         files: list[str] | None = None, match_mode: str = "regex") -> dict:
    check_int(max_hits, "max_hits", 1, 100)
    check_int(context, "context", 0, 500)
    if not pattern or len(pattern) > 300:
        raise library.LibraryError("pattern 需包含1–300个字符")
    if match_mode not in ("literal", "symbol", "regex"):
        raise library.LibraryError("match_mode 需为 literal、symbol 或 regex")
    paths = query_scope.validate_files(files)
    table = require_table()
    cat = library.normalize_category(category)
    check_category(table, cat)
    return agent_grep.grep(table, pattern, cat, file, max_hits, context, flex_separator, cursor,
                           files=paths, match_mode=match_mode)


def _identity(query: str, hits: list[dict]) -> tuple[list, list]:
    from . import query_lex
    tokens = query_lex.model_tokens(query)
    if not tokens:
        return [], []
    identities = []
    for token in tokens:
        matched = [hit["file"] for hit in hits if token.casefold() in
                   {value.casefold() for value in query_lex.model_tokens(hit.get("model_no", ""))}]
        identities.append({"token": token, "status": "matched" if matched else "unconfirmed",
                           "files": list(dict.fromkeys(matched))})
    warnings = []
    if any(item["status"] == "unconfirmed" for item in identities):
        warnings.append({"code": "MODEL_IDENTITY_UNCONFIRMED",
                         "message": "返回文档未确认查询中的型号身份;相近结果不代表该型号存在"})
    return identities, warnings


def search(query: str, category: str = "", top_k: int = 5, file: str = "",
           max_per_doc: int = 0, mode: str = "mixed", rerank: bool = True,
           structured: bool = False, files: list[str] | None = None,
           detail: str = "standard") -> dict:
    if detail not in ("compact", "standard", "debug"):
        raise library.LibraryError("detail 需为 compact、standard 或 debug")
    if not query.strip() or len(query) > 200:
        raise library.LibraryError("query 需包含 1–200 个字符")
    check_int(top_k, "top_k", 1, 20)
    check_int(max_per_doc, "max_per_doc", 0, 20)
    if mode not in ("mixed", "fts", "vector"):
        raise library.LibraryError("mode 需为 mixed、fts 或 vector")
    if not isinstance(structured, bool):
        raise library.LibraryError("structured 需为布尔值", details={"parameter": "structured"})
    files = query_scope.validate_files(files)
    diagnostics = {}
    # 取表与检查分类期间也可能发生索引替换,不能让旧句柄加入新代次的检索。
    snapshot = retrieval.search_snapshot()
    table = require_table()
    cat = library.normalize_category(category)
    check_category(table, cat)
    hits = retrieval.search(table, query, category=cat or None,
                            top_k=top_k, file=file or None, max_per_doc=max_per_doc,
                            mode=mode, rerank=rerank, structured=structured, files=files,
                            diagnostics=diagnostics, snapshot=snapshot)
    hits = [dict(hit) for hit in hits]
    for hit in hits:
        reference = hit.get("snippet_ref")
        if reference:
            reference = dict(reference)
            hit["snippet"] = reference.pop("text", hit["snippet"])
            hit["snippet_ref"] = reference
        if detail == "compact":
            for field in ("category", "product", "score", "rerank_score", "retrieval_trace"):
                hit.pop(field, None)
    omitted = 0
    while len(hits) > 1 and json_size(hits) > MAX_RESPONSE_BYTES - 5000:
        hits.pop()
        omitted += 1
    identities, warnings = _identity(query, hits)
    hint = "缩小 files/category 范围或改用 compact 后重查" if omitted else ""
    payload = response(query=query, count=len(hits), results=hits,
                       truncated=bool(omitted), omitted_results=omitted, continuation_hint=hint,
                       continuation={"type": "refine_query", "reason": "response_budget"} if omitted else None,
                       identity=identities, warnings=diagnostics.get("warnings", []) + warnings,
                       degraded=diagnostics.get("degraded", []), notice=diagnostics.get("notice", ""))
    if detail != "compact":
        payload.update(vector_partitions=diagnostics.get("vector_partitions", []),
                       structured=diagnostics.get("structured", {"enabled": bool(structured), "status": "disabled"}),
                       timings_ms=diagnostics.get("timings_ms", {}), upstream=diagnostics.get("upstream", {}),
                       counts={**diagnostics.get("counts", {}), "returned": len(hits)},
                       cached=diagnostics.get("cached", False))
    if detail == "debug":
        payload["debug"] = {"mode": mode, "rerank": rerank, "structured": structured,
                            "file_count": len(files) if files is not None else None,
                            "vector_stale_hits": diagnostics.get("vector_stale_hits", 0)}
    if json_size(payload) > MAX_RESPONSE_BYTES:
        raise library.LibraryError("返回内容超过上限,请缩小查询范围", code="RESPONSE_TOO_LARGE")
    return payload


def provider_list() -> dict:
    from . import provider_service
    return response(**provider_service.list_providers())


def provider_search(provider: str, query: str, limit: int = 30) -> dict:
    from . import provider_service
    check_int(limit, "limit", 1, 30)
    return response(**provider_service.search(provider, query, limit))


def provider_product(provider: str, product_id: str) -> dict:
    from . import provider_service
    return response(**provider_service.product(provider, product_id))


def provider_documents(provider: str, product_id: str, local_only: bool = False) -> dict:
    from . import provider_service
    return response(**provider_service.documents(provider, product_id, local_only=local_only))


def status() -> dict:
    from . import ocr
    table = library.get_table()
    files = library.files_index(table) if table is not None else []
    records = library.read_ingest_history()
    try:
        last_ingest = records[-1].get("time") if records else None
    except (KeyError, TypeError, AttributeError):
        last_ingest = None
    try:
        inventory = library.source_inventory(files)
        source_status, warnings = "ok", []
    except library.LibraryError as error:
        inventory = {key: None for key in ("source_files", "source_by_kind", "indexed_by_kind",
                                            "unindexed_files", "unindexed_by_kind", "missing_source_files")}
        inventory.update(indexed_files=len(files),
                         indexed_by_kind={kind: sum(f["kind"] == kind for f in files)
                                          for kind in ("pdf", "md")},
                         unindexed_examples=[], missing_source_examples=[])
        source_status = "unavailable"
        warnings = [{"code": error.code, "message": str(error)}]
    try:
        health = library.index_health(table)
    except Exception:
        log.exception("索引健康度采集失败")
        health = {"status": "unknown", "warnings": [
            {"code": "HEALTH_UNAVAILABLE", "message": "索引健康度采集失败"}]}
    return response(indexed=table is not None, files=len(files),
                    chunks=sum(f["chunks"] for f in files),
                    categories=len({f["category"] for f in files}),
                    last_ingest=last_ingest,
                    last_ingest_status="recorded" if last_ingest else "unknown",
                    source_status=source_status, warnings=warnings,
                    **inventory,
                    health=health,
                    ocr=ocr.status(),
                    checked_at=datetime.now().isoformat(timespec="seconds"))
