"""MCP 与统一 REST 查询/读取接口共享的领域入口。"""
import logging
from dataclasses import dataclass
from datetime import datetime

from . import agent_documents, agent_grep, config, index_profile, library, retrieval, scope as query_scope, search_cache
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
    value = max_chars or int(config.get("page_max_chars"))
    return check_int(value, "max_chars", 256, config.PAGE_READ_CAP)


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


def get_outline(file: str, max_level: int = 2, limit: int = 60, cursor: str = "",
                expected_md5: str = "") -> dict:
    check_int(max_level, "max_level", 1, 6)
    check_int(limit, "limit", 1, 100)
    return agent_documents.outline(file, max_level, limit, cursor, expected_md5)


def list_files(category: str = "", file: str = "", model_no: str = "", kind: str = "",
               limit: int = 30, cursor: str = "", manufacturer: str = "", keyword: str = "",
               quality: bool = False, suspect_only: bool = False) -> dict:
    check_int(limit, "limit", 1, 100)
    if kind not in ("", "pdf", "md"):
        raise library.LibraryError("kind 需为 pdf 或 md")
    if len(keyword) > 256:
        raise library.LibraryError("keyword 不得超过256字符")
    keyword = keyword.strip().casefold()
    table = require_table()
    files = library.files_index(table)
    cat = library.normalize_category(category)
    check_category(table, cat)
    files = [{**f, "pages_basis": "indexed_max_page"} for f in files
             if library.category_matches(f["category"], f["file"], cat)
             and (not file or file.replace("\\", "/").casefold() in f["file"].casefold())
             and (not model_no or model_no.casefold() in f["model_no"].casefold())
             and (not kind or f["kind"] == kind)]
    manufacturer = manufacturer.strip()
    warnings = []
    files = query_scope.with_manufacturers(table, files, manufacturer, warnings=warnings)
    if keyword:
        # 关键词为字面子串的并集，类别/型号/厂家等显式条件仍取交集。
        def matches(row):
            fields = [row.get(k) for k in ("file", "model_no", "c_id", "manufacturer", "current_manufacturer")]
            return any(keyword in v.casefold() for v in fields + list(row.get("manufacturer_aliases") or ()) if v)
        files = [row for row in files if matches(row)]
    threshold = None
    suspect_count = None
    if quality or suspect_only:
        # 体检可能在冷缓存扫描文本，必须由用户主动选择，不能每次浏览清单都触发。
        threshold = config.get("min_chars_per_page")
        report = {row["file"]: row for row in library.extract_report(table, threshold)}
        files = [{**row, "chars_per_page": report[row["file"]]["chars_per_page"],
                  "suspect": report[row["file"]]["suspect"]}
                 if row["file"] in report else row for row in files]
        if any("suspect" not in row for row in files):
            warnings.append({"code": "EXTRACT_REPORT_INCOMPLETE", "message": "部分文件体检不可用，异常数未知"})
        else:
            suspect_count = sum(bool(row.get("suspect")) for row in files)
        if suspect_only:
            files = [row for row in files if row.get("suspect") is True]
    scope = ("files", cat, file, model_no, kind)
    if manufacturer:
        scope += (manufacturer,)
    if keyword or quality or suspect_only:
        scope += ("browser_filters", keyword, quality, suspect_only)
    # 绑定和厂家规则可以独立于 chunks 更新；没有附加元数据时沿用清单身份。
    revision = library.table_identity(table)
    if not revision:
        revision = fingerprint((config.DB_PATH, table.version, files))
    elif manufacturer or keyword or quality or suspect_only or any("manufacturer_aliases" in row for row in files):
        revision = fingerprint((revision, files))
    if quality or suspect_only:
        revision = fingerprint((revision, threshold))
    base = response(warnings=warnings) if warnings else response()
    if quality or suspect_only:
        base.update(suspect_count=suspect_count, quality_checked=True)
    return bounded_items(files, "files", base, scope, revision, limit, cursor)


def list_categories() -> dict:
    table = require_table()
    values = library.categories(table)
    tree = library.category_tree(table)
    payload = response(categories=values, count=len(values), subcategories=tree)
    if json_size(payload) > MAX_RESPONSE_BYTES:
        payload.update(subcategories={}, truncated=True, continuation={"type": "refine_query"},
                       warnings=[{"code": "SUBCATEGORIES_OMITTED", "message": "子目录过多，请按一级类别用 list_files 分页查看路径"}])
    return _bounded(payload, "分类过多，请用 list_files 分页查看路径")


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
         files: list[str] | None = None, match_mode: str = "regex", manufacturer: str = "") -> dict:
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
                           files=paths, match_mode=match_mode, manufacturer=manufacturer)


def _identity(query: str, hits: list[dict]) -> tuple[list, list]:
    from . import query_lex
    tokens = query_lex.model_tokens(query)
    if not tokens:
        return [], []
    by_model = {token.casefold(): {} for token in tokens}
    for hit in hits:
        for model in query_lex.model_tokens(hit.get("model_no") or ""):
            if (paths := by_model.get(model.casefold())) is not None:
                paths[hit["file"]] = None
    identities = []
    for token in tokens:
        matched = by_model[token.casefold()]
        identities.append({"token": token, "status": "matched" if matched else "unconfirmed", "files": list(matched)})
    warnings = []
    if any(item["status"] == "unconfirmed" for item in identities):
        warnings.append({"code": "MODEL_IDENTITY_UNCONFIRMED",
                         "message": "返回文档未确认查询中的型号身份;相近结果不代表该型号存在"})
    return identities, warnings


@dataclass(frozen=True, slots=True)
class SearchContext:
    """范围筛选和实际召回必须基于同一代索引，不能各自重新取表。"""
    table: object
    snapshot: search_cache.SearchSnapshot
    identity: str | None
    category: str

    @classmethod
    def open(cls, category: str):
        snapshot = retrieval.search_snapshot()
        table = require_table()
        search_cache.check_epoch(snapshot.epoch)
        identity = library.table_identity(table)
        cat = library.normalize_category(category)
        check_category(table, cat)
        return cls(table, snapshot, identity, cat)

    def check(self) -> None:
        search_cache.check_epoch(self.snapshot.epoch)
        if self.identity is not None and library.table_identity(self.table) != self.identity:
            raise retrieval.SearchInvalidated()


def _check_search(query, top_k, max_per_doc, mode, rerank, structured, detail) -> None:
    if detail not in ("compact", "standard", "debug"):
        raise library.LibraryError("detail 需为 compact、standard 或 debug")
    if not query.strip() or len(query) > 200:
        raise library.LibraryError("query 需包含 1–200 个字符")
    check_int(top_k, "top_k", 1, 20)
    check_int(max_per_doc, "max_per_doc", 0, 20)
    if mode not in ("mixed", "fts", "vector", "auto"):
        raise library.LibraryError("mode 需为 mixed、fts、vector 或 auto")
    if rerank is not None and not isinstance(rerank, bool):
        raise library.LibraryError("rerank 需为布尔值", details={"parameter": "rerank"})
    if not isinstance(structured, bool):
        raise library.LibraryError("structured 需为布尔值", details={"parameter": "structured"})


def _display_hits(rows: list[dict], detail: str) -> list[dict]:
    hits = [dict(hit) for hit in rows]
    for hit in hits:
        reference = hit.get("snippet_ref")
        if reference:
            reference = dict(reference)
            hit["snippet"] = reference.pop("text", hit["snippet"])
            hit["snippet_ref"] = reference
        if detail == "compact":
            for field in ("category", "product", "score", "rerank_score", "retrieval_trace"):
                hit.pop(field, None)
    return hits


def _search_payload(query, hits, omitted, diagnostics, *, detail, structured, mode, rerank, files):
    identities, warnings = _identity(query, hits)
    hint = "缩小 files/category 范围或改用 compact 后重查" if omitted else ""
    payload = response(query=query, count=len(hits), results=hits,
                       truncated=bool(omitted), omitted_results=omitted, continuation_hint=hint,
                       continuation={"type": "refine_query", "reason": "response_budget"} if omitted else None,
                       identity=identities, warnings=diagnostics.get("warnings", []) + warnings,
                       degraded=diagnostics.get("degraded", []), notice=diagnostics.get("notice", ""))
    if "strategy" in diagnostics:
        payload["strategy"] = diagnostics["strategy"].copy()
    if detail != "compact":
        payload.update(vector_partitions=diagnostics.get("vector_partitions", []),
                       structured=diagnostics.get("structured", {"enabled": bool(structured), "status": "disabled"}),
                       timings_ms=diagnostics.get("timings_ms", {}), upstream=diagnostics.get("upstream", {}),
                       counts={**diagnostics.get("counts", {}), "returned": len(hits)},
                       cached=diagnostics.get("cached", False))
    if detail == "debug":
        strategy = diagnostics.get("strategy", {})
        payload["debug"] = {"mode": strategy.get("mode", mode),
                            "rerank": strategy.get("rerank", True if rerank is None else rerank),
                            "structured": structured, "file_count": len(files) if files is not None else None,
                            "vector_stale_hits": diagnostics.get("vector_stale_hits", 0)}
        if strategy:
            payload["debug"].update(requested_mode=mode, tuning=diagnostics.get("tuning", {}))
    return payload


def _bounded_search(query, hits, diagnostics, **options) -> dict:
    result = _search_payload(query, hits, 0, diagnostics, **options)
    if json_size(result) <= MAX_RESPONSE_BYTES:
        return result
    # 新命中可能消除型号告警，完整响应大小并不单调。最多 20 条，从最长的非空前缀开始试。
    for omitted in range(1, len(hits)):
        candidate = _search_payload(query, hits[:-omitted], omitted, diagnostics, **options)
        if json_size(candidate) <= MAX_RESPONSE_BYTES:
            return candidate
    raise library.LibraryError("返回内容超过上限,请缩小查询范围", code="RESPONSE_TOO_LARGE")


def search(query: str, category: str = "", top_k: int = 5, file: str = "",
           max_per_doc: int = 0, mode: str = "mixed", rerank: bool | None = None,
           structured: bool = False, files: list[str] | None = None,
           detail: str = "standard", manufacturer: str = "", *, _context: SearchContext | None = None) -> dict:
    _check_search(query, top_k, max_per_doc, mode, rerank, structured, detail)
    files = query_scope.validate_files(files)
    context = _context or SearchContext.open(category)
    manufacturer = manufacturer.strip()
    if manufacturer:
        rows = query_scope.indexed_rows(context.table, context.category, file, files, manufacturer)
        files = query_scope.IndexedPaths(rows)
        context.check()
    diagnostics = {}
    hits = retrieval.search(context.table, query, category=context.category or None,
                            top_k=top_k, file=file or None, max_per_doc=max_per_doc,
                            mode=mode, rerank=rerank, structured=structured, files=files,
                            diagnostics=diagnostics, snapshot=context.snapshot)
    return _bounded_search(query, _display_hits(hits, detail), diagnostics, detail=detail,
                           structured=structured, mode=mode, rerank=rerank, files=files)


def provider_list() -> dict:
    from . import manual_access, provider_service
    return response(**provider_service.list_providers(), manual_access=manual_access.policy().public())


def _bounded(payload: dict, hint: str) -> dict:
    if json_size(payload) > MAX_RESPONSE_BYTES:
        raise library.LibraryError(hint, code="RESPONSE_TOO_LARGE")
    return payload


def _product_page(limit: int, page: int, sort: int) -> None:
    check_int(limit, "limit", 1, 30)
    check_int(page, "page", 1, 150)
    if type(sort) is not int or sort not in (0, 1, 2, 6, 8, 9):
        raise library.LibraryError("sort 需为 0、1、2、6、8 或 9", details={"parameter": "sort"})


def provider_search(provider: str, query: str, limit: int = 30, page: int = 1,
                    sort: int = 0, stock: bool = False) -> dict:
    from . import provider_service
    _product_page(limit, page, sort)
    if not query.strip() or len(query) > 200:
        raise library.LibraryError("query 需包含 1–200 个字符")
    data = provider_service.search(provider, query, limit, page=page, sort=sort, stock=stock)
    data.update(page=page, limit=limit)
    return _bounded(response(**data), "候选过多，请减小 limit 或按 C 号查询")


def provider_catalogs(provider: str, match: str = "", leaf: bool = False,
                      limit: int = 30, cursor: str = "") -> dict:
    from . import provider_service
    check_int(limit, "limit", 1, 100)
    if len(match) > 200:
        raise library.LibraryError("match 最多 200 个字符")
    rows = provider_service.catalogs(provider, match.strip(), leaf)
    scope = ("catalogs", provider, match.strip(), leaf)
    return bounded_items(rows, "catalogs", response(), scope, fingerprint(rows), limit, cursor)


def provider_filter(provider: str, catalog_id: int | None = None, query: str = "", limit: int = 10,
                    page: int = 1, sort: int = 0, preorder: bool = False, brands: list[int] | None = None,
                    packages: list[str] | None = None, arrange: str = "", params: list[str] | None = None,
                    min_price: str = "", max_price: str = "", facets: bool = False) -> dict:
    from . import provider_service
    _product_page(limit, page, sort)
    if catalog_id is not None:
        check_int(catalog_id, "catalog_id", 1, 2**31 - 1)
    if (catalog_id is None and not query.strip()) or len(query) > 200:
        raise library.LibraryError("请指定 catalog_id 或 1–200 个字符的关键词 query")
    if any(len(values or []) > 30 for values in (brands, packages, params)):
        raise library.LibraryError("brands、packages 和 params 各最多 30 项")
    data = provider_service.filter_products(
        provider, catalog_id=catalog_id, query=query.strip(), limit=limit, page=page, sort=sort,
        preorder=preorder, brands=brands, packages=packages, arrange=arrange, params=params,
        min_price=min_price, max_price=max_price, facets=facets)
    data.update(page=page, limit=limit)
    if data.get("facets") and json_size(data) > MAX_RESPONSE_BYTES - 128:
        # 先保留可用的参数名和编码，超长枚举只返回前缀，不把样例伪装成全量可选项。
        groups = data["facets"]
        data["facets"] = {key: values[:20] for key, values in groups.items()}
        data["facets"]["params"] = [{**p, "values": p["values"][:10]} for p in data["facets"]["params"]]
        data["facets_truncated"] = True
        data.setdefault("warnings", []).append({"code": "FACETS_TRUNCATED",
            "message": "分面仅显示部分选项，未展示不表示无此参数；缩小分类或关键词后重查"})
    return _bounded(response(**data), "候选或分面过大，请减小 limit、关闭 facets 或缩小分类")


def provider_product(provider: str, product_id: str, include_price: bool = True) -> dict:
    from . import provider_service
    data = provider_service.product(provider, product_id, include_price=include_price)
    return _bounded(response(**data), "商品详情过大，请用 include_price=false 仅查询参数")


def provider_documents(provider: str, product_id: str, local_only: bool = False, kind: str = "all") -> dict:
    from . import provider_service
    if kind not in ("spec", "cert", "all"):
        raise library.LibraryError("kind 需为 spec、cert 或 all")
    data = provider_service.documents(provider, product_id, local_only=local_only)
    if kind != "all":
        for key in ("attachments", "local_documents"):
            data[key] = [item for item in data[key] if item["kind"] == kind]
    return _bounded(response(**data), "附件清单过大，请按 kind 或 local_only 缩小范围")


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
            {"code": "HEALTH_UNAVAILABLE", "message": "索引健康度采集失败"}],
            "index_profile": None}
    payload = response(indexed=table is not None, files=len(files),
                       chunks=sum(f["chunks"] for f in files),
                       categories=len({f["category"] for f in files}),
                       last_ingest=last_ingest,
                       last_ingest_status="recorded" if last_ingest else "unknown",
                       source_status=source_status, warnings=warnings,
                       index_profile=index_profile.profile(),
                       **inventory, health=health, ocr=ocr.status(),
                       checked_at=datetime.now().isoformat(timespec="seconds"))
    if json_size(payload) > MAX_RESPONSE_BYTES:
        # 保留计数、告警和总体状态；不要把部分分区清单误报为全部索引。
        payload.update(unindexed_examples=[], missing_source_examples=[], truncated=True)
        health["vector_partitions"] = None
        warnings.append({"code": "STATUS_TRUNCATED", "message": "已省略分区列表和路径示例，请查看索引统计"})
    return _bounded(payload, "诊断信息过大，请通过管理端查看索引统计和入库记录")
