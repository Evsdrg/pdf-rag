"""任务型查询：解析商品身份、核对检索证据。只组合已有能力，不生成答案或写入索引。"""
from . import agent_api, agent_documents, library, provider_service, query_lex, retrieval, scope, windows
from .providers.legacy import LEGACY_C_ID_PROVIDER
from .agent_paging import MAX_RESPONSE_BYTES, json_size


def _manual_status(count):
    # 按精确的索引路径计，不能由相同的型号、商品号或版本标签推断同一原件。
    return {"manual_count": count,
            "manual_resolution": "not_found" if not count else "unique" if count == 1 else "ambiguous"}


def _manual_warning():
    return {"code": "MANUAL_AMBIGUOUS",
            "message": "匹配多份手册，请核对厂商和版本，用 files 指定一份精确路径；不同手册的条件和值不能混用"}


def _candidate(model, product_id, provider="local", manufacturer=None, package=None):
    return {"provider": provider, "provider_product_id": product_id, "model": model,
            "manufacturer": manufacturer, "package": package, "files": []}


def _local_matches(local, query, provider, warnings):
    for item in local:
        model, code = item.get("model_no") or "", item.get("c_id") or ""
        # 既有索引中的 c_id 只表示立创编号；没有编号的文档按型号分组。
        yield LEGACY_C_ID_PROVIDER if code else "local", code, model, item["file"]

    # 商品可能复用无 c_id 的普通 PDF。仅为精确编号核验关联原件，不对模糊候选逐个读文件。
    sources = [provider] if provider else [p["name"] for p in provider_service.list_providers()["providers"]]
    for source in sources:
        code = provider_service.exact_product_id(source, query)
        if not code:
            continue
        docs = provider_service.documents(source, code, local_only=True)
        warnings.extend(docs.get("warnings", ()))
        for binding in docs["local_documents"]:
            if binding["indexed"]:
                yield source, code, binding["model_no"], binding["file"]


def _local_manufacturers(table, candidates, documents, warnings):
    # 只补全将展示的候选，但必须在手册数/字节截断前核对关联的全部原厂。
    paths = {path for item in candidates if not item["manufacturer"] for path in item["files"]}
    if not paths or table is None:
        return
    rows = scope.with_manufacturers(table, [documents[path] for path in paths if path in documents],
                                    warnings=warnings)
    # 没有厂家字段表示未知；有别名但原厂为空表示共享文件存在冲突，不能忽略。
    by_file = {row["file"]: row.get("manufacturer") or "" for row in rows
               if row.get("manufacturer") or row.get("manufacturer_aliases")}
    for item in candidates:
        if item["manufacturer"]:
            continue
        names = {by_file[path] for path in item["files"] if path in by_file}
        if len(names) == 1:
            item["manufacturer"] = names.pop() or None


def resolve_part(query: str, provider: str = "", limit: int = 20) -> dict:
    agent_api.check_int(limit, "limit", 1, 30)
    query = query.strip()
    if not query or len(query) > 200:
        raise library.LibraryError("query 需包含 1–200 个字符")
    needle = query.casefold()
    table = library.get_table()
    local = library.files_index(table) if table is not None else []
    candidates = {}
    warnings = []
    # 商城只在明确指定 provider 时访问。C 编号是立创命名空间，不能跟其他来源串号。
    if provider:
        remote = provider_service.search(provider, query, limit=30, resolve=True)
        warnings.extend(remote.get("warnings", ()))
        for row in remote["candidates"]:
            code = row["provider_product_id"]
            model = row.get("manufacturer_part_number") or ""
            candidates[(provider, code.casefold())] = _candidate(
                model, code, provider, row.get("manufacturer"), row.get("package"))
        if not remote.get("warnings") and (remote.get("has_more") or remote.get("capped")
                                            or len(remote["candidates"]) >= 30):
            warnings.append({"code": "PROVIDER_LIMIT", "message": "商城仅返回首批候选，不能据此断定唯一型号"})

    conflicts = set()
    for source, code, model, file in _local_matches(local, query, provider, warnings):
        key = (source, (code or model).casefold())
        if key not in candidates and needle not in model.casefold() and needle not in code.casefold():
            continue
        candidate = candidates.setdefault(key, _candidate(model, code, source))
        if model and candidate["model"] and model.casefold() != candidate["model"].casefold():
            conflicts.add(key)
            continue
        candidate["model"] = candidate["model"] or model
        candidate["files"].append(file)

    def exact(item):
        return needle in (item["provider_product_id"].casefold(), item["model"].casefold())

    # 仅在没有精确匹配时展示近似型号。先判歧义再截断，不能把 limit=1 误作唯一命中。
    matches = [item for item in candidates.values() if exact(item)]
    ordered = matches or list(candidates.values())
    if any(not matches or exact(candidates[key]) for key in conflicts):
        warnings.append({"code": "MODEL_MISMATCH", "message": "编号一致但型号不同，未自动关联手册"})
    if not ordered:
        resolution = "not_found"
    elif len(ordered) > 1 or warnings:
        resolution = "ambiguous"
    else:
        resolution = "exact" if matches else "partial"
    documents = {r["file"]: r for r in local}
    _local_manufacturers(table, ordered[:limit], documents, warnings)
    return _part_response(query, resolution, ordered, warnings, limit, bool(matches), documents)


def _part_response(query, resolution, ordered, warnings, limit, exact, documents):
    # 手册歧义独立于商品身份，必须按全部候选计算，不能由 limit、字节预算或 files[0] 决定。
    count = len({path for item in ordered for path in item["files"]})
    if count > 1:
        warnings.append(_manual_warning())
    result = agent_api.response(query=query, resolution=resolution, candidates=[], total=len(ordered),
                                warnings=warnings, truncated=False, continuation={"type": "refine_query"},
                                **_manual_status(count))
    # 优先保留候选身份，再用剩余预算填充文件，避免一份很长的文件列表挤掉其他同型号候选。
    used = json_size(result)
    paths = []
    for item in ordered[:limit]:
        files = list(dict.fromkeys(item["files"]))
        item.update(exact=exact, files=[], file_versions=[], files_omitted=len(files), **_manual_status(len(files)))
        size = json_size(item) + 2
        if used + size > MAX_RESPONSE_BYTES:
            if not paths:
                raise library.LibraryError("候选信息过大，请按商品编号查询", code="RESPONSE_TOO_LARGE")
            break
        used += size
        result["candidates"].append(item)
        paths.append(files)
    for item, files in zip(result["candidates"], paths):
        for path in files[:50]:
            version = documents.get(path, {}).get("version") or ""
            size = json_size(path) + json_size(version) + 4
            if used + size > MAX_RESPONSE_BYTES:
                break
            used += size
            item["files"].append(path)
            item["file_versions"].append(version)
            item["files_omitted"] -= 1
    result["truncated"] = len(paths) < len(ordered) or any(item["files_omitted"] for item in result["candidates"])
    if not result["truncated"]:
        result["continuation"] = None
    return result


def _evidence_scope(table, model_no, category, paths, manufacturer):
    if paths == [] or (not manufacturer and not model_no and paths is not None and len(paths) == 1):
        return paths, {}
    rows = scope.indexed_rows(table, category, "", paths, manufacturer, model_no)
    if model_no or manufacturer:
        paths = scope.IndexedPaths(rows)
    groups = {}
    for row in rows:
        key = (row.get("model_no") or "").casefold()
        if key:
            groups.setdefault(key, {})[row["file"]] = row
    return paths, {key: group for key, group in groups.items() if len(group) > 1}


def _manual_choices(query, conflicts, models, search=None):
    """只列范围内有歧义的手册。候选截断不是证据截断；不把候选交给排序器代选。"""
    groups = [rows for key, rows in conflicts.items() if key in models]
    if not groups:
        return None
    count = sum(map(len, groups))
    search = search or {}
    result = agent_api.response(query=query, evidence=[], count=0, warnings=[_manual_warning(), *search.get("warnings", [])],
                                identity=search.get("identity", []), degraded=search.get("degraded", []),
                                omitted_results=0, truncated=False,
                                continuation={"type": "refine_query", "reason": "manual_ambiguous"},
                                manuals=[], **_manual_status(count))
    if "strategy" in search:
        result["strategy"] = search["strategy"]
    used = json_size(result)
    if used > MAX_RESPONSE_BYTES:
        raise library.LibraryError("手册候选信息过大，请缩小范围", code="RESPONSE_TOO_LARGE")
    for rows in groups:
        for row in rows.values():
            choice = {k: row.get(k) or "" for k in ("file", "model_no", "version", "c_id")}
            used += json_size(choice) + 2
            if used > MAX_RESPONSE_BYTES or len(result["manuals"]) >= 50:
                result["truncated"] = True
                return result
            result["manuals"].append(choice)
    return result


_EXCERPT_CHARS = 500


def _context(reader, page, snippet, query):
    # 索引里的偏移针对分块，不能当作原件页内坐标。先比对完整回读文本，再截取展示窗口。
    hit = reader.page(page)
    center, match = windows.locate_snippet(hit["text"], snippet, query, _EXCERPT_CHARS)
    result = []
    for number in range(max(1, page - 1), min(reader.total, page + 1) + 1):
        data = hit if number == page else reader.page(number)
        text = data["text"]
        start, basis = 0, "start"
        if number == page and center is not None:
            start = max(0, min(center - _EXCERPT_CHARS // 2, len(text) - _EXCERPT_CHARS))
            basis = "snippet" if match == "exact" else "anchor"
        elif number < page:
            start, basis = max(0, len(text) - _EXCERPT_CHARS), "end"
        excerpt = text[start:start + _EXCERPT_CHARS]
        result.append({"page": number, "text": excerpt, "truncated": len(excerpt) < len(text),
                       "basis": basis, "ocr": data["ocr"], "warnings": data["warnings"]})
    return result, match


def find_evidence(query: str, model_no: str = "", category: str = "", files: list[str] | None = None,
                  top_k: int = 3, include_context: bool = False, mode: str = "fts",
                  rerank: bool = False, structured: bool = False, manufacturer: str = "") -> dict:
    agent_api.check_int(top_k, "top_k", 1, 5)
    if not query.strip() or len(query) > 200:
        raise library.LibraryError("query 需包含 1–200 个字符")
    model_no = model_no.strip()
    files = scope.validate_files(files)
    context = agent_api.SearchContext.open(category)
    paths, conflicts = _evidence_scope(context.table, model_no, context.category, files, manufacturer.strip())
    context.check()
    if conflicts:
        # 厂家可能对应大量不同型号，不能把所有内部路径当作用户显式指定的手册。
        models = conflicts if model_no or files is not None else {t.casefold() for t in query_lex.model_tokens(query)}
        choices = _manual_choices(query, conflicts, models)
        if choices:
            return choices
    search = agent_api.search(query, top_k=top_k, mode=mode, rerank=rerank, structured=structured,
                              files=paths, detail="compact", _context=context)
    context.check()
    if conflicts:
        # 纯参数查询也不能因 top_k=1 或排序去重就把命中的型号当作只有一份手册。
        models = {(hit.get("model_no") or "").casefold() for hit in search["results"]}
        choices = _manual_choices(query, conflicts, models, search)
        if choices:
            return choices
    warnings = list(search["warnings"])
    evidence = []
    omitted = search["omitted_results"]
    for hit in search["results"]:
        name, page = hit["file"], hit["page"]
        reference = hit.get("snippet_ref") or {}
        digest = reference.get("index_md5")
        if ((paths is not None and name not in paths)
                or (model_no and (hit.get("model_no") or "").casefold() != model_no.casefold())):
            raise retrieval.SearchInvalidated()
        if not digest:
            warnings.append({"file": name, "code": "SOURCE_UNVERIFIED", "message": "索引没有原件摘要，未引用"})
            continue
        item = {"file": name, "page": page, "model_no": hit["model_no"], "text": hit["snippet"],
                "version": hit.get("version") or "", "c_id": hit.get("c_id") or "",
                "snippet_ref": reference, "source_verified": True, "model_match": True if model_no else None}
        for field in ("evidence_refs", "structured_facts"):
            if field in hit:
                item[field] = hit[field]
        try:
            with agent_documents.Reader(name, digest) as reader:
                if not 1 <= page <= reader.total:
                    raise agent_documents.page_error(page, reader.total)
                item["page_basis"] = reader.basis
                item["snippet_match"] = "not_checked"
                if include_context:
                    item["context"], item["snippet_match"] = _context(reader, page, hit["snippet"], query)
        except library.LibraryError as exc:
            warnings.append({"file": name, "page": page, "code": exc.code, "message": str(exc)})
            continue
        if item["snippet_match"] in ("no_text", "not_matched"):
            empty = item["snippet_match"] == "no_text"
            reason = "命中页无可读文字" if empty else "索引片段未能与命中页文本对齐"
            action = "请核对 PDF 页图" if reader.kind == "pdf" else "请核对 Markdown 原文"
            warnings.append({"file": name, "page": page, "code": "PAGE_TEXT_EMPTY" if empty else "SNIPPET_NOT_MATCHED",
                             "message": f"{reason}，{action}"})
        evidence.append(item)
    payload = agent_api.response(query=query, evidence=evidence, count=len(evidence), warnings=warnings,
                                 identity=search["identity"], degraded=search["degraded"])
    if "strategy" in search:
        payload["strategy"] = search["strategy"]
    if model_no:
        payload.update(_manual_status(len(paths)))
    while evidence and json_size(payload) > MAX_RESPONSE_BYTES - 256:
        evidence.pop()
        omitted += 1
    payload.update(count=len(evidence), omitted_results=omitted, truncated=bool(omitted),
                   continuation={"type": "refine_query"} if omitted else None)
    if json_size(payload) > MAX_RESPONSE_BYTES:
        raise library.LibraryError("证据信息过大，请缩小范围", code="RESPONSE_TOO_LARGE")
    return payload
