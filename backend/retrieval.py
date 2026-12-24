"""共享检索核心。

流水线:多路召回(FTS / 型号子串 / 向量 / 可选实体桥)→ RRF 融合 → 内容去重 → 重排 → 片段。

实体桥是默认关闭的实验通道:它只从现有 chunk 文本构造确定性、有限的实体连接，
最终仍回到原始 chunk，不改变主表或向量分区契约。

以下设计点均经实测,勿凭直觉回退:

* **型号子串召回**:FTS 对型号前缀有盲区(W25Q32 找不到 W25Q32JW)。
* **按页计分**:默认累加同页多块；可选每个通道只取同页最高分，避免长表格重复加分。
  两种方式都保留跨通道证据，均非按块独立排名。
* **代表块取"自身得分最高"者**,而非最先入队的页首块 —— 页首块几乎不含答案。
* **片段取查询感知窗口**,而非块首:块中位数约 1400 字符(p90 2821),
  页首数百字符恒为文档页眉 + 章节标题,表格参数值在更深处。
* **型号 token 不参与页内定位**:它每页页眉都出现,对"定位页内哪一段"无区分度,
  反而让含页眉的窗口压过含参数值的窗口。
* **中文按 2-gram 切分**:否则"发送功率电流"必须逐字命中,而文档写作"发送功率",
  中文查询对定位几乎不贡献。
* **内容去重只认非空 md5**:同型号、标题或块相似不足以证明厂商/文档族相同;
  当前索引没有可靠版本继承关系,不同字节的来源保留,不猜测合并版本。
"""
import collections
from concurrent.futures import ThreadPoolExecutor
import contextvars
import json
import logging
import os
import re
import time

import httpx
import pyarrow as pa

from . import config, index_profile, library, model_limits, model_outputs, query_intent, query_lex, search_cache
from .search_cache import SearchInvalidated, SearchSnapshot, search_snapshot
from .doc_utils import product_label as _product_label
from .windows import (active_terms as _active_terms, best_window as _best_window,
                      make_snippet, page_snippet, score_active as _score_active,
                      score_window as _score_window, snippet_reference,
                      window_starts as _window_starts)
from .scope import (accepts as _accepts, apply_filter as _apply_filter,
                    like_literal as _like_literal, normalize_files as _normalize_files,
                    where_clause as _where_clause)

log = logging.getLogger("pdfrag.retrieval")


def _ensure_timing_logger() -> None:
    """确保计时日志真的会写出来。

    uvicorn 以子进程启动,`run_backend.py` 的 basicConfig 只作用于守护父进程;
    `pdfrag.retrieval` 在子进程里没有 handler、有效级别是 WARNING,`log.info`
    会被静默丢弃 —— 实测预检时记录为 0 条。这里只在没有 handler 时补一个到
    stderr(容器内重定向进 backend.log),并把级别降到 INFO,不覆盖已有配置。
    """
    if log.handlers:
        return
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
    log.addHandler(handler)
    log.propagate = False
    if log.level > logging.INFO or log.level == logging.NOTSET:
        log.setLevel(logging.INFO)


_ensure_timing_logger()

# ---------- 算法常量(不对外暴露,改这里需重跑评测) ----------
# 供子串召回投影的列:不要把 768 维向量列一起物化。
# 必须含 md5 —— 去重依赖它识别"同料号族共用一份手册"(缺了会让去重静默失效)。
_PROJ_COLS = ["text", "file", "page", "category", "model_no", "c_id", "version",
              "title", "md5", "uid"]
# 目录/修订史页特征(这类页关键词密度高,天然占优,需降权)
_TOC_REV_RE = re.compile(
    r"(revision history|修订历史|修订记录|table of contents|contents\s*$|目录)", re.I)
# 可重试的 HTTP 状态码:服务商在密集请求下会返回 403/429
_RETRYABLE_STATUS = (403, 408, 429, 500, 502, 503, 504)
_SCORE_DECIMALS = 4
_MS_DECIMALS = 3
_FILE_RERANK_POOL_MULT = 4
_FILE_RERANK_POOL_FLOOR = 24


def _ms(started: float) -> float:
    return round((time.perf_counter() - started) * 1000.0, _MS_DECIMALS)


# ==================== HTTP 层 ====================

_CLIENT: httpx.Client | None = None
_REQUEST_METRICS: contextvars.ContextVar[dict | None] = contextvars.ContextVar(
    "pdfrag_retrieval_metrics", default=None)


def _record_upstream(operation: str, elapsed_ms: float, attempts: int) -> None:
    metrics = _REQUEST_METRICS.get()
    if metrics is None:
        return
    item = metrics["upstream"].setdefault(
        operation, {"calls": 0, "attempts": 0, "retries": 0, "elapsed_ms": 0.0})
    item["calls"] += 1
    item["attempts"] += attempts
    item["retries"] += max(0, attempts - 1)
    item["elapsed_ms"] += elapsed_ms


def _client() -> httpx.Client:
    """共享连接池。每处 httpx.post 都新建客户端会重付 TLS 握手 ——
    实测重排 8 块的固定开销 1972ms → 1236ms(-37%)。"""
    global _CLIENT
    if _CLIENT is None:
        _CLIENT = httpx.Client(
            timeout=httpx.Timeout(config.get("http_timeout"),
                                  connect=config.get("http_connect_timeout")),
            limits=httpx.Limits(max_keepalive_connections=config.get("http_keepalive"),
                                max_connections=config.get("http_max_conn")),
        )
    return _CLIENT


def reset_client():
    """配置变更后重建连接池(超时/连接数改动需要生效)。"""
    global _CLIENT
    if _CLIENT is not None:
        _CLIENT.close()
    _CLIENT = None


# 响应体里出现这些字符串时,失败是**确定性**的:服务商侧该模型没有可用渠道,
# 重试多少次都一样。实测单次失败的重排要烧 9.5s(4 次退避),而每次查询都要走
# 一遍,等于每次查询白等 8s 以上、且结果毫无区别。
_NO_RETRY_MARKERS = ("model_not_found", "no available channel",
                     "model name cannot be empty")


def _deterministic_failure(r) -> bool:
    """是否属"重试无意义"的失败。

    与限流(403/429)区分开 —— 那些是暂时的,指数退避确实能救回来。
    """
    if r.status_code not in _RETRYABLE_STATUS:
        return False
    body = r.text[:300].lower()
    return any(m in body for m in _NO_RETRY_MARKERS)


def _post_retry(url: str, payload: dict):
    """带指数退避的 POST。

    原先一次失败即降级,结果质量无声下滑而调用方毫无察觉 ——
    实测连续 55 条评测中有 19 条被服务商限流(403),分数因此被严重低估。
    """
    index_profile.require_models("检索模型请求")
    attempts = config.get("retry_attempts")
    base = config.get("retry_base_delay")
    last = ""
    started = time.perf_counter()
    tried = 0
    operation = url.rsplit("/", 1)[-1].split("?", 1)[0]
    try:
        for i in range(attempts):
            try:
                with model_limits.slot():
                    tried += 1
                    r = _client().post(url, headers=config.embedding_headers(), json=payload)
                if r.status_code not in _RETRYABLE_STATUS:
                    if not 200 <= r.status_code < 300:
                        raise RuntimeError(f"{operation} HTTP {r.status_code}")
                    return r
                if _deterministic_failure(r):
                    raise RuntimeError(f"HTTP {r.status_code} 模型无可用渠道")
                last = f"HTTP {r.status_code}"
            except httpx.TransportError as e:
                last = type(e).__name__
            if i < attempts - 1:
                time.sleep(base * (2 ** i))
        raise RuntimeError(f"重试 {attempts} 次仍失败: {last}")
    finally:
        if operation in ("embeddings", "rerank"):
            _record_upstream(operation, (time.perf_counter() - started) * 1000, tried)


# 混合检索时用于把向量通道(含上游 HTTP 等待)与本地 FTS/子串扫描并行化。
_RECALL_POOL = ThreadPoolExecutor(max_workers=4, thread_name_prefix="pdfrag-recall")


def embed_query(text: str, input_type_override: str | None = None,
                dim_override: int | None = None,
                model_override: str | None = None) -> list[float]:
    """取查询向量。命中本地缓存则不再访问上游;并发冷请求共享一次上游调用。

    `model_override` / `input_type_override` / `dim_override` 用于"按分区的契约
    生成查询向量":分区可能不是用当前全局配置建的(用户换过模型/维度/input_type),
    查询向量必须与分区**完全**匹配 —— 三者任缺一个都是跨契约检索。

    **model 也必须覆盖**:不同模型的向量空间不可比。只覆盖 dim/input_type 时,
    若两个模型维度恰好相同(如都截断到 768),维度检查通不出任何异常,就会拿
    A 模型的查询向量去搜 B 模型建的向量,相似度毫无意义却毫无声响。
    缓存键因此包含服务地址及这三个值。
    """
    index_profile.require_models("查询嵌入")
    epoch, base_url = search_snapshot()
    dim = dim_override if dim_override is not None else config.get("embed_dimensions")
    input_type = (input_type_override if input_type_override is not None
                  else config.get("embed_input_type_query"))
    model = model_override if model_override is not None else config.get("embed_model")
    norm_text = " ".join(text.split()) or text
    key = (base_url, model, input_type, dim, norm_text)
    cache = search_cache.embeddings
    cached, future, leader = cache.acquire(key, epoch)
    metrics = _REQUEST_METRICS.get()
    if cached is not None:
        if metrics is not None:
            metrics["embedding_cache_hits"] += 1
        return cached
    if metrics is not None:
        # 计数是请求本地的缓存查询结果;等待同 key 的在途调用仍是一次冷 miss,
        # 但只由 leader 记录实际上游 HTTP 调用。
        metrics["embedding_cache_misses"] += 1
    if not leader:
        return cache.wait(future, epoch)

    payload = {"model": model, "input": [norm_text]}
    if input_type:                 # Cohere 系需要;留空则不发送(OpenAI 兼容模型)
        payload["input_type"] = input_type
    if dim:                        # 显式声明维度,不依赖服务商默认值
        payload["dimensions"] = dim
    try:
        r = _post_retry(f"{base_url}/embeddings", payload)
        vec = model_outputs.embeddings(r.json(), 1, dim)[0]
        cache.publish(key, future, vec, capacity=config.get("embed_cache_size"))
    except BaseException as error:
        cache.fail(key, future, error)
        raise
    return vec


def _call_reranker(query: str, docs: list[str]) -> list[float]:
    """调服务商 reranker 打分(按输入顺序返回分数)。

    **名字必须与 search() 的形参不同**:历史上函数名与形参同为 rerank,
    导致调用被形参遮蔽('bool' object is not callable),重排自始从未生效,
    且异常被吞掉无人察觉。
    """
    r = _post_retry(f"{search_snapshot().base_url}/rerank",
                    {"model": config.get("reranker_model"), "query": query,
                     "documents": docs, "top_n": len(docs)})
    return model_outputs.rerank_scores(r.json(), len(docs))


# ==================== 查询词解析 ====================

def _model_tokens(query: str) -> list[str]:
    return query_lex.model_tokens(query)


def _query_terms(query: str) -> tuple[list[str], set[str]]:
    """型号保持完整且不参与页内定位;中文按原有 2-gram 切分。"""
    return query_lex.query_terms(query)


# ==================== 页面角色 ====================

def _role_penalty(row: dict, query: str = "", relevance: float | None = None,
                  evidence_text: str = "") -> float:
    """只惩罚有内容依据的封面/目录;技术证据与强模型相关性不因首页页号受罚。"""
    text = evidence_text or row["text"]
    keys = query_lex.extract_entities(text)
    technical = query_lex.VALUE_RE.search(text) and any(
        key.startswith(("parameter:", "symbol:")) for key in keys)
    if technical or (relevance is not None and relevance >= 0.9):
        return 1.0
    head = text[:config.get("toc_scan_chars")]
    if _TOC_REV_RE.search(head):
        return config.get("penalty_toc_rev")
    if int(row["page"]) == 0 and re.search(
            r"\b(?:data\s*sheet|user\s+manual|product\s+specification)\b|数据手册|规格书|用户手册", head, re.I):
        return config.get("penalty_cover")
    return 1.0


def _meta_line(row: dict) -> str:
    """送重排器时前置的文档身份行。

    重排器只读正文,而品牌/系列名常只出现在文件名里 —— EC800M 与 ML307R 这类
    同族手册正文高度相似,不给文件名信号时重排器无法区分(实测 5 条 Quectel
    查询全被 ML307R 抢占)。仅影响送入重排器的文本,不改索引、不改片段。
    """
    parts = [os.path.basename(row.get("file", ""))]
    if row.get("model_no"):
        parts.append(f"型号 {row['model_no']}")
    if row.get("category"):
        parts.append(f"类别 {row['category']}")
    return "[文档] " + " | ".join(p for p in parts if p)


# ==================== 投影表与子串召回 ====================

def _proj_table(table) -> pa.Table:
    """宽范围型号召回复用同一张只读投影；精确文件范围另走过滤下推。"""
    return search_cache.table_value("substring", _table_key(table),
                                    lambda: table.to_arrow().select(_PROJ_COLS))


def _substring_recall(table, term: str, limit: int, *, query: str = "", category=None,
                      file=None, files: list[str] | tuple[str, ...] | None = None) -> list[dict]:
    """按完整型号字面前缀匹配 text 或既有 model_no;先过滤,再按参数相关性截断。"""
    import pyarrow.compute as pc

    normalized_files = _normalize_files(files)
    if normalized_files == ():
        return []
    if normalized_files is None:
        df = _proj_table(table)
    else:
        where = _where_clause(category, file, normalized_files)
        df = library.scan_arrow(table, _PROJ_COLS, where=where)
    mask = pc.or_(pc.match_substring(df["text"], term, ignore_case=True),
                  pc.match_substring(df["model_no"], term, ignore_case=True))
    cat = library.normalize_category(category)
    if cat:
        if "/" in cat:
            mask = pc.and_(mask, pc.starts_with(df["file"], cat + "/"))
        else:
            mask = pc.and_(mask, pc.equal(df["category"], cat))
    if file:
        mask = pc.and_(mask, pc.match_substring(df["file"], file.replace("\\", "/")))
    rows = df.filter(mask).to_pylist()
    terms, models = _query_terms(query)
    active = _active_terms(terms, models)
    bonus = config.get("num_unit_bonus")
    return sorted((row for row in rows if _accepts(row, category, file, normalized_files)),
                  key=lambda row: -_score_active(row["text"], active, bonus))[:limit]


# ==================== 候选收集 ====================

class _Candidates:
    """候选收集器:页级累加计分,并记录该页的代表块与全部命中块。

    * 实验模式下仅对本通道贡献取最大值；同一型号查询拆出的多个词仍属同一通道。
    * 代表块取"自身得分最高"者 —— 页首块几乎不含答案。
    * 全部命中块供片段跨块取窗口,因为表格常被切到与正文不同的块。
    """

    __slots__ = ("scores", "rows", "chunks", "traces", "_best", "_peaks", "_rrf_k", "substring_rank")

    def __init__(self, rrf_k: int, bonus_rank: int, *, peak: bool | None = None):
        self.scores: dict[tuple, float] = {}
        self.rows: dict[tuple, dict] = {}
        self.chunks: dict[tuple, list[dict]] = {}
        self.traces: dict[tuple, dict] = {}
        self._best: dict[tuple, tuple[float, dict]] = {}
        if peak is None:
            peak = config.get("page_peak_per_channel")
        self._peaks = {} if peak else None
        self._rrf_k = rrf_k
        self.substring_rank = bonus_rank

    def add(self, row: dict, rank: int, bonus: bool = False, *, channel: str = "fts"):
        pk = (row["file"], int(row["page"]))
        s = 1.0 / (self._rrf_k + (self.substring_rank if bonus else rank))
        if self._peaks is None:
            self.scores[pk] = self.scores.get(pk, 0.0) + s
        else:
            peaks = self._peaks.setdefault(pk, {})
            peaks[channel] = max(peaks.get(channel, 0.0), s)
            self.scores[pk] = sum(peaks.values())
        self.chunks.setdefault(pk, []).append(row)
        cur = self._best.get(pk)
        if cur is None or s > cur[0]:
            self._best[pk] = (s, row)
            self.rows[pk] = row

    def __bool__(self) -> bool:
        return bool(self.scores)

    def top(self, limit: int) -> list[tuple[tuple, float]]:
        return sorted(self.scores.items(), key=lambda x: -x[1])[:limit]


def _channel_fts(table, query: str, limit: int, category, file, cands, degraded,
                 files: list[str] | tuple[str, ...] | None = None):
    normalized_files = _normalize_files(files)
    if normalized_files == ():
        return
    try:
        found = _apply_filter(table.search(query, query_type="fts"),
                              category, file, normalized_files).limit(limit).to_list()
    except Exception as e:
        degraded.append("fts")
        log.warning("FTS 检索失败: %s", e)
        return
    for rank, row in enumerate(found):
        if _accepts(row, category, file, normalized_files):
            cands.add(row, rank)



class _HitBuffer:
    """供并发召回通道暂存命中,待汇合后按固定顺序回放进 _Candidates。"""

    __slots__ = ("entries",)

    def __init__(self):
        self.entries: list[tuple[dict, int, bool, str]] = []

    def add(self, row: dict, rank: int, bonus: bool = False, *, channel: str = "vector"):
        self.entries.append((row, rank, bonus, channel))


def _channel_substring(table, query: str, limit: int, category, file, cands, degraded,
                       files: list[str] | tuple[str, ...] | None = None):
    normalized_files = _normalize_files(files)
    if normalized_files == ():
        return
    for term in _model_tokens(query):
        try:
            found = _substring_recall(table, term, limit, query=query, category=category,
                                     file=file, files=normalized_files)
        except Exception as e:
            degraded.append("substring")
            log.warning("子串召回失败(%s): %s", term, e)
            continue
        for rank, row in enumerate(found):
            if _accepts(row, category, file, normalized_files):
                # 第 0 名维持原有 bonus_rank 权重,其余按参数相关性排序名次平滑递减,
                # 避免大手册命中 80 块全部同分、靠同页多块累加挤掉真正含参数页。
                cands.add(row, cands.substring_rank + rank, channel="substring")


def _entity_trace(result, uid: str, row: dict, seeds: dict[str, dict]) -> dict:
    """仅描述检索连接,不把共享实体称为事实关系。"""
    path = result.paths.get(uid)
    trace = {"kind": "entity_expansion" if path else "entity_direct", "chunk_id": uid,
             "index_md5": row.get("md5"), "scope": "retrieval_only"}
    if path and path.get("seed_chunk_id") in seeds:
        seed = seeds[path["seed_chunk_id"]]
        trace.update(seed_chunk_id=seed["uid"], seed_file=seed["file"], seed_page=int(seed["page"]) + 1,
                     seed_index_md5=seed.get("md5"),
                     shared_entities=[key[:100] for key in path.get("shared_entities", [])[:4]])
    return trace


def _channel_structured(table, query: str, limit: int, category, file, cands, degraded,
                        diag: dict | None = None,
                        files: list[str] | tuple[str, ...] | None = None):
    """实体桥按 uid 回主表,每页最多补一块,不改重排分数。"""
    from . import entity

    normalized_files = _normalize_files(files)
    if normalized_files == ():
        if diag is not None:
            diag["structured"] = {"enabled": True, "status": "empty"}
        return
    try:
        seeds = _balance_models(cands.top(len(cands.scores)), cands.rows, query)
        entity_kwargs = {"category": category, "file": file, "limit": limit,
                         "seed_rows": [cands.rows[key] for key, _ in seeds[:entity.MAX_SEED_INPUTS]]}
        if normalized_files is not None:
            entity_kwargs["files"] = normalized_files
        result = entity.search(table, query, **entity_kwargs)
        if diag is not None:
            diag["structured"] = entity.diagnostics(result)
        seed_ids = {path["seed_chunk_id"] for path in result.paths.values() if path.get("seed_chunk_id")}
        rows = _hydrate(table, list(dict.fromkeys((*result.ordered_uids, *sorted(seed_ids)))))
        seen: set[tuple[str, int]] = set()
        for rank, uid in enumerate(result.ordered_uids):
            row = rows.get(uid)
            if row is None or not _accepts(row, category, file, normalized_files):
                continue
            page_key = (row["file"], int(row["page"]))
            if page_key in seen:
                continue
            path = result.paths.get(uid)
            if path:
                seed = rows.get(path["seed_chunk_id"])
                if seed is None or not _accepts(seed, category, file, normalized_files):
                    continue
            seen.add(page_key)
            if page_key not in cands.scores:
                cands.add(row, limit + rank, channel="structured")
            elif not any(chunk.get("uid") == uid for chunk in cands.chunks[page_key]):
                # 已有页只补缺失块供证据定位,不重复奖励同一身份或改变代表块。
                cands.chunks[page_key].append(row)
            cands.traces[page_key] = _entity_trace(result, uid, row, rows)
        if diag is not None:
            diag["structured"]["added_pages"] = len(seen)
    except Exception as e:
        degraded.append("structured")
        log.warning("结构化实体检索失败: %s", e)
        if diag is not None:
            diag["structured"] = {**diag.get("structured", {}), "enabled": True, "status": "failed"}


def _hydrate(main_table, uids: list[str]) -> dict[str, dict]:
    """按 uid 从主表取回元数据与文本。

    分区表只有 uid + 过滤列 + 向量,答案文本在主表 —— 实测 300 个 uid 回表 6ms,
    相对嵌入调用可忽略。主表已无的 uid(孤儿)自然查不到,由调用方丢弃。
    """
    if not uids:
        return {}
    # uid 是 sha256 前 20 位十六进制,不含引号;仍按 SQL 字面量转义,防将来改生成规则
    quoted = ",".join("'" + u.replace("'", "''") + "'" for u in uids)
    rows = main_table.search().where(f"uid IN ({quoted})").limit(len(uids) + 10).to_list()
    return {r["uid"]: r for r in rows}


class _LocalTable:
    """没有稳定清单身份时仅复用同一进程内的同一对象,包括不可哈希的替身。"""
    def __init__(self, table):
        self.table = table
        self.version = getattr(table, "version", None)

    def __hash__(self):
        return hash((id(self.table), self.version))

    def __eq__(self, other):
        return (isinstance(other, _LocalTable) and self.table is other.table
                and self.version == other.version)


def _table_key(table):
    return library.table_identity(table) or (
        _LocalTable(table) if library._CACHE_INDEX_HANDLES else object())


_REQUEST_PARTITIONS = contextvars.ContextVar("pdfrag_vector_partitions", default=None)


def _vector_partitions():
    """结果键、向量召回和覆盖率共用同一批句柄;FTS 查询不打开分区。"""
    from . import vecstore
    current = _REQUEST_PARTITIONS.get()
    if current is None:
        db = library.get_db()
        metas = vecstore.select_partitions(db) if db is not None else []
        current = db, [(m, vecstore.open_partition(db, m["slug"])) for m in metas]
        if search_cache.request_snapshot.get() is not None:
            _REQUEST_PARTITIONS.set(current)
    return current


def _partition_coverage_ratio(db, table, slug: str, part=None) -> float | None:
    """每个分区仅保留一条覆盖率;主表或分区清单变化才重新扫描。"""
    from . import vecstore
    if part is None:
        part = vecstore.open_partition(db, slug)
    if part is None:
        return None
    key = (_table_key(table), _table_key(part))
    return search_cache.table_value(f"coverage:{slug}", key,
                                    lambda: vecstore.coverage(db, table, slug, part=part)["ratio"])


def _search_partition(part, meta: dict, query: str, limit: int, category, file,
                      files: list[str] | tuple[str, ...] | None = None):
    """在单个向量分区中执行嵌入、维度校验与近邻检索。"""
    from . import vecstore
    normalized_files = _normalize_files(files)
    if normalized_files == ():
        return [], None
    slug = meta["slug"]
    stage = "embedding"
    try:
        vec = embed_query(query, input_type_override=meta.get("input_type_query"),
                          dim_override=meta.get("dim"),
                          model_override=meta.get("model"))
        stage = "dimension"
        want = part.schema.field("vector").type.list_size
        if len(vec) != want:
            raise ValueError(
                f"查询向量维度 {len(vec)} 与分区 {slug} 的 {want} 不符;"
                f"检查「向量维度」配置(EmbedDimensions)是否与建库时一致")
        stage = "search"
        q = part.search(vec, query_type="vector")
        # 有索引时沿用索引声明的距离；无索引时 LanceDB 默认 L2，需与本项目 IVF 的余弦度量对齐。
        if vecstore.has_vector_index(part):
            q = q.refine_factor(vecstore.REFINE_FACTOR)
        else:
            q = q.distance_type(vecstore.VECTOR_DISTANCE)
        return _apply_filter(q, category, file, normalized_files).limit(limit).to_list(), None
    except SearchInvalidated:
        # 这次检索整体已过期,不能作为单分区嵌入失败降级为旧表上的其他结果。
        raise
    except model_outputs.DimensionMismatch:
        log.warning("查询向量维度与分区 %s 不符", slug)
        return None, "vector:dimension_failed"
    except Exception as e:
        log.warning("向量检索失败(%s): %s", slug, e)
        return None, f"vector:{stage}_failed"


def _check_partition_coverage(db, table, parts: list[tuple], degraded: list[str]) -> None:
    """检查所选分区对主表的静态块覆盖率,低于下限时显式标记降级。"""
    min_ratio = float(config.get("vector_coverage_min"))
    if min_ratio <= 0:
        return
    low = []
    for meta, part in parts:
        if part is None:
            continue
        ratio = _partition_coverage_ratio(db, table, meta["slug"], part)
        if ratio is not None and ratio < min_ratio:
            low.append(f"{meta['slug']}={ratio:.0%}")
    if low:
        degraded.append("vector:low_coverage")
        log.warning("向量分区覆盖率低于下限 %.0f%%: %s;"
                    "对这些模型补跑一次索引可恢复",
                    min_ratio * 100, ", ".join(low))


def _channel_vector(table, query: str, limit: int, category, file, cands, degraded,
                    diag: dict | None = None,
                    files: list[str] | tuple[str, ...] | None = None):
    """向量通道:在分区表上检索,命中 uid 回主表取元数据(每块只用优先级最高分区)。"""
    from . import vecstore
    normalized_files = _normalize_files(files)
    if normalized_files == ():
        return
    db, parts = _vector_partitions()
    if db is None:
        degraded.append("vector:index_unavailable")
        return
    if not parts:
        degraded.append("vector:no_partition")
        log.warning("没有可用的向量分区;检查向量模型优先级/排除配置,或跑一次索引")
        return

    seen_uid: set[str] = set()
    used: list[str] = []
    stale = 0
    for meta, part in parts:
        slug = meta["slug"]
        if part is None:
            degraded.append("vector:partition_unavailable")
            continue
        found, failure = _search_partition(part, meta, query, limit, category, file, normalized_files)
        if failure is not None:
            degraded.append(failure)
            continue
        used.append(slug)
        hits = [r for r in found if _accepts(r, category, file, normalized_files)]
        rows = _hydrate(table, [r["uid"] for r in hits])
        for rank, r in enumerate(hits):
            row = rows.get(r["uid"])
            if row is None:          # 主表已无(孤儿),丢弃
                continue
            if vecstore.chunk_key(r) != vecstore.chunk_key(row):
                stale += 1           # 不能抢占后续分区中同位置的新向量
                continue
            if r["uid"] in seen_uid or not _accepts(row, category, file, normalized_files):
                continue
            seen_uid.add(r["uid"])
            cands.add(row, rank, channel="vector")

    if stale:
        degraded.append("vector:stale_md5")
        if diag is not None:
            diag["vector_stale_hits"] = stale
    if used and diag is not None:
        diag["vector_partitions"] = used
    if used:
        _check_partition_coverage(db, table, parts, degraded)


# ==================== 内容副本去重 ====================

def _same_document(rows1: list[dict], rows2: list[dict]) -> bool:
    """同字节内容才可合并;标题/型号/文本相似不能证明来源或版本继承。"""
    md1, md2 = rows1[0].get("md5"), rows2[0].get("md5")
    return bool(md1 and md1 == md2)


_MAX_SOURCE_ALIASES = 4


def _pick_latest(cands, rows_by_key: dict, scores: dict, query: str = "", aliases: dict | None = None):
    """仅折叠同 MD5 副本,优先查询所指身份;保留有界别名,不推断新旧版本。"""
    groups: dict[tuple, list] = {}
    for key, _ in cands:
        row = rows_by_key[key]
        digest = row.get("md5")
        identity = ("md5", digest, row["page"]) if digest else ("file", row["file"], row["page"])
        groups.setdefault(identity, []).append(key)

    models = {token.lower() for token in _model_tokens(query)}
    keep: set = set()
    for group in groups.values():
        best = max(group, key=lambda key: (_model_identity_match(rows_by_key[key], models), scores[key]))
        keep.add(best)
        if aliases is not None and len(group) > 1:
            others = [{"file": rows_by_key[key]["file"], "model_no": rows_by_key[key].get("model_no", ""),
                       "index_md5": rows_by_key[key]["md5"], "scope": "same_bytes"}
                      for key in group if key != best]
            aliases[best] = {"items": others[:_MAX_SOURCE_ALIASES],
                             "omitted": max(0, len(others) - _MAX_SOURCE_ALIASES)}
    return [(k, s) for k, s in cands if k in keep]


# ==================== 重排 ====================

def _rerank_docs(cands, rows_by_key: dict, query: str, evidence_by_key: dict | None = None) -> list[str]:
    """优先使用同页证据窗口，展示扩窗发生在排名确定后，不改变这里的输入。"""
    docs = [rows_by_key[k]["text"] for k, _ in cands]
    if config.get("rerank_on_window"):
        docs = [evidence_by_key[k]["text"] if evidence_by_key is not None else make_snippet(d, query)
                for (k, _), d in zip(cands, docs)]
    if config.get("rerank_meta"):
        docs = [f"{_meta_line(rows_by_key[k])}\n{d}" for (k, _), d in zip(cands, docs)]
    return docs


def _model_identity_match(row: dict, models: set[str]) -> int:
    """完整查询型号与既有 model_no 的匹配,只作副本选择和平局裁决,不确认前缀变体。"""
    if not models:
        return 0
    return 2 if models.intersection(token.casefold() for token in _model_tokens(row.get("model_no", ""))) else 0


def _rerank_and_order(cands, rows_by_key: dict, query: str, evidence_by_key: dict | None = None):
    """重排并排序。返回 (排序后的候选, {key: 重排分})。

    模型相关性分经内容感知的角色惩罚后排序,外加一道**型号平局裁决**:同族手册两页的重排分差(实测
    0.006,如 EC800M vs EG800Z、74LVC1G04GV vs GW)低于重排自身抖动
    (0.004-0.008),先后本质随机;分差小于 rerank_tie_tolerance 时,查询里
    的型号 token 与文件身份匹配者在前。不要改成召回名次与重排名次的融合
    排序 —— 实测任何融合权重都会让概述页抢走参数值类查询的 top1
    (snippet@1 58%→38%)。
    """
    docs = _rerank_docs(cands, rows_by_key, query, evidence_by_key)
    rel = _call_reranker(query, docs)
    scores = {cands[i][0]: float(rel[i]) for i in range(len(cands))}
    # 负 logits 乘小于 1 的系数会反而升名次，惩罚时须朝低分方向移动。
    adjusted = []
    for i, (key, _) in enumerate(cands):
        text = evidence_by_key[key]["text"] if evidence_by_key is not None else ""
        penalty = _role_penalty(rows_by_key[key], query, rel[i], text)
        adjusted.append(rel[i] * penalty if rel[i] >= 0 else rel[i] / penalty)
    order = sorted(range(len(cands)), key=lambda i: -adjusted[i])
    tol = float(config.get("rerank_tie_tolerance"))
    if tol > 0 and len(order) > 1:
        models = {tk.lower() for tk in _model_tokens(query)}
        if models:
            match = {cands[i][0]: _model_identity_match(rows_by_key[cands[i][0]], models)
                     for i in range(len(cands))}
            adj = adjusted
            for j in range(len(order) - 1):
                a, b = order[j], order[j + 1]
                if (abs(adj[a] - adj[b]) <= tol and match[cands[b][0]] > match[cands[a][0]]):
                    order[j], order[j + 1] = b, a
    return [cands[i] for i in order], scores


def _balance_models(picked, rows_by_key: dict, query: str):
    """仅结构化多型号查询使用轮转配额,组内保留当前排序。"""
    from . import entity
    models = [key for key in entity.extract_entities(query, query=True) if key.startswith("model:")]
    if len(models) < 2:
        return picked
    identities = {key: entity.extract_entities("", model_no=row.get("model_no", ""))
                  for key, row in rows_by_key.items()}
    groups = []
    for model in models:
        exact = [item for item in picked if model in identities[item[0]]]
        group = exact or [item for item in picked if len(model.removeprefix("model:")) >= 5
                         and any(key.startswith(model) for key in identities[item[0]] if key.startswith("model:"))]
        if group:
            groups.append(collections.deque(group))
    if len(groups) < 2:
        return picked
    out, seen = [], set()
    while any(groups):
        for group in groups:
            while group:
                item = group.popleft()
                if item[0] not in seen:
                    seen.add(item[0])
                    out.append(item)
                    break
    return out + [item for item in picked if item[0] not in seen]


class _EvidenceCoverage:
    """单次搜索内复用页/块词法,不跨请求保存正文或依赖过期实体索引。"""
    def __init__(self, query: str):
        self.slots = query_lex.evidence_slots(query)
        self.text_entities: dict[str, tuple[str, ...]] = {}
        self.model_entities: dict[str, set[str]] = {}
        self.pages: dict[tuple, tuple[set[str], str, set[str]]] = {}

    def page(self, key, cands: _Candidates):
        if key not in self.pages:
            chunks = cands.chunks.get(key, [cands.rows[key]])
            texts = tuple(dict.fromkeys(chunk["text"] for chunk in chunks))
            entities = set()
            for text in texts:
                if text not in self.text_entities:
                    self.text_entities[text] = query_lex.extract_entities(text)
                entities.update(self.text_entities[text])
            model = cands.rows[key].get("model_no", "")
            if model not in self.model_entities:
                self.model_entities[model] = set(query_lex.extract_entities("", model_no=model))
            self.pages[key] = entities, "\n".join(texts), self.model_entities[model]
        return self.pages[key]


def _cover_evidence(picked, cands: _Candidates, query: str, coverage: _EvidenceCoverage | None = None):
    """有界型号×参数/条件线索覆盖;只改 opt-in 名额,不修改重排分或推断条件满足。"""
    coverage = coverage if coverage is not None else _EvidenceCoverage(query)
    slots = coverage.slots
    if len(slots) < 2:
        return picked
    query_models = {slot.model for slot in slots if slot.model}
    page_keys, page_texts, identities = {}, {}, {}
    available = set()
    for key, _ in picked:
        page_keys[key], page_texts[key], identities[key] = coverage.page(key, cands)
        available.update(identities[key])

    def matches(key, model):
        if not model:
            return True
        actual = identities[key]
        if model in available:
            return model in actual
        return (len(model.removeprefix("model:")) >= 5
                and any(value.startswith(model) for value in actual if value.startswith("model:")))

    groups = []
    for slot in slots:
        eligible = [(item, query_lex.slot_score(slot, page_keys[item[0]], page_texts[item[0]]))
                    for item in picked if matches(item[0], slot.model)]
        eligible = [(item, score) for item, score in eligible if score > 0]
        eligible.sort(key=lambda pair: -pair[1])
        if eligible:
            strongest = eligible[0][1]
            groups.append(collections.deque(item for item, score in eligible if score == strongest))
    if len(groups) < 2:
        return _balance_models(picked, cands.rows, query) if len(query_models) > 1 else picked
    selected, seen = [], set()
    # 每槽只保一份当前排序中最靠前的证据,剩余名额恢复原相关性排序。
    for group in groups:
        if any(item[0] in seen for item in group):
            continue
        if group:
            item = group.popleft()
            selected.append(item)
            seen.add(item[0])
    remainder = [item for item in picked if item[0] not in seen]
    if len(query_models) > 1:
        remainder = _balance_models(remainder, cands.rows, query)
    return selected + remainder


# ==================== 结果缓存 ====================

# 影响检索结果的可调项。这些值进入缓存键:否则在设置页调参后,最长 query_cache_ttl
# 秒内仍返回旧参数算出的结果(实测:改 snippet_width 后片段长度不变、改 rrf_k 后
# 分数不变),用户会以为设置没生效。改动配置时另需 reset_cache(),双保险。
_CACHE_PARAM_KEYS = (
    "page_peak_per_channel", "display_top_width",
    "rrf_k", "substring_bonus_rank", "cand_mult", "cand_mult_category", "cand_floor",
    "rerank_pool_mult", "rerank_pool_floor", "rerank_rank_weight", "rerank_tie_tolerance",
    "snippet_width", "window_stride_div",
    "num_unit_bonus", "toc_scan_chars", "penalty_cover", "penalty_toc_rev",
    "block_sim_threshold", "rerank_on_window", "rerank_meta",
    "reranker_model", "embed_base_url", "embed_model", "embed_input_type_query", "embed_dimensions",
    # 向量分区选择同样改变结果:换优先级/排除后必须重算,否则会返回旧分区的排序
    "vector_models_priority", "vector_models_exclude", "vector_coverage_min",
)

# `structured` is a request-scoped opt-in rather than a persisted setting, so
# it is included explicitly in the cache key below instead of this config list.


def _params_fingerprint() -> tuple:
    return tuple(search_snapshot().base_url if k == "embed_base_url" else config.get(k)
                 for k in _CACHE_PARAM_KEYS)


def reset_cache() -> None:
    """配置或整库切换后统一失效，并通知正在等候旧查询的请求。"""
    search_cache.reset()
    from . import entity, vecstore
    vecstore.reset_index_cache()
    entity.reset_cache()


def _cache_key(table, query, category, top_k, mode, rerank, file, max_per_doc,
               structured=False, files=None):
    partitions = ()
    if mode in ("mixed", "vector"):
        _, parts = _vector_partitions()
        partitions = tuple((meta["slug"], meta.get("model"), meta.get("dim"),
                            meta.get("input_type_query"), _table_key(part)) for meta, part in parts)
    return (_table_key(table), partitions, query, category or "", top_k, mode, bool(rerank),
            file or "", _normalize_files(files), max_per_doc or 0, bool(structured),
            _params_fingerprint())


def _diagnostics_snapshot(diag: dict) -> dict:
    # 仅共享本次检索实际产出的诊断，不共享请求自身的计时与上游调用数。
    return {key: value for key, value in diag.items()
            if key not in ("cached", "timings_ms", "upstream")}


def _finish_diagnostics(diag: dict, candidates: int, returned: int, lexical: bool):
    messages = {
        "fts": "全文检索失败,请检查本地全文索引",
        "substring": "型号子串检索失败,请检查本地文本索引",
        "vector:index_unavailable": "向量库不可用,请检查本地索引",
        "vector:no_partition": "没有选中的向量分区,请检查模型分区配置",
        "vector:partition_unavailable": "选中的向量分区无法打开",
        "vector:embedding_failed": "本次查询嵌入失败,请检查模型配置及真实调用日志",
        "vector:dimension_failed": "查询向量维度与分区契约不匹配",
        "vector:search_failed": "向量检索失败,请检查本地分区",
        "vector:stale_md5": "已跳过与主表 MD5 不匹配的向量,请重新索引对应分区",
        "vector:low_coverage": "向量分区覆盖率低于配置下限",
        "structured": "结构化实体检索失败,已使用其他检索通道",
        "rerank": "本次重排失败,已使用融合排序",
    }
    degraded = list(dict.fromkeys(diag.get("degraded", [])))
    diag["degraded"] = degraded
    diag["counts"] = {"candidates": candidates, "returned": returned}
    diag["warnings"] = [{"code": code.upper().replace(":", "_"),
                         "message": messages.get(code, "检索通道降级")}
                        for code in degraded]
    if lexical:
        diag["warnings"].append({"code": "FTS_ONLY_PROFILE",
                                 "message": "FTS-only: 仅全文召回，不使用型号子串、向量、模型重排或 OCR"})
    diag["notice"] = "; ".join(item["message"] for item in diag["warnings"])


def _recall_channels(table, query: str, limit: int, category, file, mode: str,
                     structured: bool, cands: _Candidates, degraded: list[str],
                     diag: dict, timings: dict[str, float], *, lexical: bool, files=None) -> None:
    """执行多路召回;mixed 模式下把向量通道与本地 FTS/子串并发执行并按固定顺序回放。"""
    vec_future = None
    vec_buf: _HitBuffer | None = None
    vec_degraded: list[str] = []
    vec_diag: dict = {}
    if mode == "mixed":
        vec_buf = _HitBuffer()
        ctx = contextvars.copy_context()

        def _run_vector():
            started = time.perf_counter()
            if files is None:
                _channel_vector(table, query, limit, category, file, vec_buf, vec_degraded, vec_diag)
            else:
                _channel_vector(table, query, limit, category, file, vec_buf, vec_degraded,
                                vec_diag, files=files)
            return _ms(started)

        vec_future = _RECALL_POOL.submit(ctx.run, _run_vector)
    try:
        if mode in ("mixed", "fts"):
            t0 = time.perf_counter()
            if files is None:
                _channel_fts(table, query, limit, category, file, cands, degraded)
            else:
                _channel_fts(table, query, limit, category, file, cands, degraded, files=files)
            timings["fts"] = _ms(t0)
            if not lexical:
                t0 = time.perf_counter()
                if files is None:
                    _channel_substring(table, query, limit, category, file, cands, degraded)
                else:
                    _channel_substring(table, query, limit, category, file, cands, degraded,
                                       files=files)
                timings["substring"] = _ms(t0)
    finally:
        if vec_future is not None:
            timings["vector"] = vec_future.result()
            degraded.extend(vec_degraded)
            diag.update(vec_diag)
            if vec_buf is not None:
                for row, rank, bonus, channel in vec_buf.entries:
                    cands.add(row, rank, bonus=bonus, channel=channel)
    if mode == "vector":
        t0 = time.perf_counter()
        if files is None:
            _channel_vector(table, query, limit, category, file, cands, degraded, diag)
        else:
            _channel_vector(table, query, limit, category, file, cands, degraded, diag,
                            files=files)
        timings["vector"] = _ms(t0)
    if structured:
        t0 = time.perf_counter()
        if files is None:
            _channel_structured(table, query, limit, category, file, cands, degraded, diag)
        else:
            _channel_structured(table, query, limit, category, file, cands, degraded, diag,
                                files=files)
        timings["structured"] = _ms(t0)


def _search_uncached(table, query: str, category: str | None, top_k: int,
                    strategy: query_intent.Strategy, file: str | None, max_per_doc: int,
                    diag: dict, structured: bool, lexical: bool, files: tuple[str, ...] | None):
    """执行一次完整召回与排序;返回是否符合原有结果缓存条件。"""
    mode, rerank = strategy.mode, strategy.rerank
    degraded = diag["degraded"]
    timings = diag["timings_ms"]
    bonus = config.get("substring_bonus_rank")
    peak = strategy.peak if strategy.peak is not None else config.get("page_peak_per_channel")
    cands = _Candidates(config.get("rrf_k"), bonus, peak=peak)
    limit = max(top_k * (config.get("cand_mult_category") if category
                         else config.get("cand_mult")), config.get("cand_floor"))
    pool = max(top_k * config.get("rerank_pool_mult"), config.get("rerank_pool_floor"))
    if file or files is not None:
        pool = min(pool, max(top_k * _FILE_RERANK_POOL_MULT, _FILE_RERANK_POOL_FLOOR))
    if strategy.pool_cap is not None:
        pool = min(pool, max(top_k, strategy.pool_cap))
    width = config.get("display_top_width")
    if strategy.intent:
        diag["tuning"] = {"page_peak_per_channel": peak, "substring_bonus_rank": bonus,
                          "rerank_pool": pool if rerank else 0, "display_top_width": width,
                          "candidate_limit": limit}
    _recall_channels(table, query, limit, category, file, mode, structured,
                     cands, degraded, diag, timings, lexical=lexical, files=files)
    if not cands:
        _finish_diagnostics(diag, 0, 0, lexical)
        return [], False

    t0 = time.perf_counter()
    ranked = cands.top(len(cands.scores))
    coverage = _EvidenceCoverage(query) if structured else None
    if structured:
        ranked = _cover_evidence(ranked, cands, query, coverage)
    source_aliases: dict = {}
    picked = _pick_latest(ranked, cands.rows, cands.scores, query, source_aliases)
    if rerank:
        picked = picked[:pool]

    from . import evidence
    evidence_by_key = evidence.Bundles(cands.chunks, query)
    timings["candidate_finalize"] = _ms(t0)
    rerank_scores: dict[tuple, float] = {}
    if rerank and picked:
        t0 = time.perf_counter()
        try:
            picked, rerank_scores = _rerank_and_order(picked, cands.rows, query, evidence_by_key)
        except Exception as e:
            degraded.append("rerank")
            log.warning("rerank 失败: %s", e)
        finally:
            timings["rerank"] = _ms(t0)

    if structured:
        picked = _cover_evidence(picked, cands, query, coverage)
    t0 = time.perf_counter()
    expanded = (evidence.Bundles(cands.chunks, query, width=width, base=evidence_by_key)
                if width > evidence_by_key.width else None)
    out = _build_results(picked, cands, rerank_scores, query, top_k, max_per_doc,
                         evidence_by_key, source_aliases, structured=structured, expanded=expanded)
    timings["result_render"] = _ms(t0)
    _finish_diagnostics(diag, len(picked), len(out), lexical)
    return out, True


def _search(table, query: str, category: str | None = None, top_k: int = 5,
            mode: query_intent.RequestMode = "mixed", rerank: bool | None = None, file: str | None = None,
            max_per_doc: int = 0, diagnostics: dict | None = None,
            structured: bool = False,
            files: list[str] | tuple[str, ...] | None = None) -> list[dict]:
    """混合检索;同 key 的冷请求共享一次完整检索,请求诊断仍各自生成。"""
    diag = diagnostics if diagnostics is not None else {}
    diag["degraded"] = []
    timings: dict[str, float] = {}
    diag["timings_ms"] = timings
    diag["cached"] = False
    max_per_doc = max_per_doc or config.get("max_per_doc")
    normalized_files = _normalize_files(files)
    lexical = index_profile.is_fts_only()
    if lexical:
        if mode == "vector" or rerank is True or structured:
            raise library.LibraryError(
                "FTS-only 不支持向量、模型重排或器件实体桥；请使用 mode=fts、rerank=false、structured=false",
                code="MODEL_DISABLED")
        inferred = query_intent.resolve(query, "auto", False, scoped=bool(file or normalized_files))
        strategy = query_intent.Strategy("fts", False, inferred.intent, peak=True)
    else:
        strategy = query_intent.resolve(query, mode, rerank, scoped=bool(file or normalized_files))
    if strategy.intent:
        diag["strategy"] = strategy.summary()
    if normalized_files == ():
        if structured:
            diag["structured"] = {"enabled": True, "status": "empty"}
        _finish_diagnostics(diag, 0, 0, lexical)
        return []

    epoch = search_snapshot().epoch
    # 已替换的句柄可能连 version 都读不了;构造键之后还须在入队锁内再次校验。
    search_cache.check_epoch(epoch)
    t0 = time.perf_counter()
    ckey = _cache_key(table, query, category, top_k, strategy.mode, strategy.rerank, file, max_per_doc,
                      structured, normalized_files) + (strategy, lexical)
    cache = search_cache.results
    ttl = config.get("query_cache_ttl")
    cached, future, leader = cache.acquire(ckey, epoch, ttl=ttl)
    timings["result_cache_lookup"] = _ms(t0)
    if not leader:
        if cached is None:
            t0 = time.perf_counter()
            try:
                out, cdiag = cache.wait(future, epoch)
            finally:
                timings["result_cache_wait"] = _ms(t0)
        else:
            out, cdiag = cached
            diag["cached"] = True
        diag.update(cdiag)
        return out

    try:
        out, cacheable = _search_uncached(
            table, query, category, top_k, strategy, file, max_per_doc, diag,
            structured, lexical, normalized_files)
        capacity = config.get("query_cache_size") if ttl > 0 and cacheable and not diag["degraded"] else 0
        cache.publish(ckey, future, (out, _diagnostics_snapshot(diag)), capacity=capacity)
        return out
    except BaseException as error:
        cache.fail(ckey, future, error)
        raise


def _timing_record(diag: dict, mode: str, rerank: bool | None, structured: bool) -> dict:
    """供汇总工具消费的计时记录。

    只保留阶段耗时、缓存与调用计数、模式开关;不含 query 文本、文件名、正文或服务地址。
    键名保持稳定,`tools/timing_report.py` 依赖它们。
    """
    timings = diag.get("timings_ms") or {}
    upstream = diag.get("upstream") or {}
    return {
        "total_ms": timings.get("total"),
        "stages_ms": {key: value for key, value in timings.items() if key != "total"},
        "cached": bool(diag.get("cached")),
        "degraded": list(diag.get("degraded") or []),
        "mode": diag.get("strategy", {}).get("mode", mode),
        "rerank": diag.get("strategy", {}).get("rerank", True if rerank is None else rerank),
        **({"intent": diag["strategy"]["intent"], "requested_mode": mode} if "strategy" in diag else {}),
        "structured": bool(structured),
        "embedding_cache_hits": upstream.get("embedding_cache_hits", 0),
        "embedding_cache_misses": upstream.get("embedding_cache_misses", 0),
        "upstream": {name: {"calls": item.get("calls"), "attempts": item.get("attempts"),
                            "retries": item.get("retries"), "elapsed_ms": item.get("elapsed_ms")}
                     for name, item in upstream.items()
                     if name in ("embeddings", "rerank")},
    }


def search(table, query: str, category: str | None = None, top_k: int = 5,
           mode: query_intent.RequestMode = "mixed", rerank: bool | None = None, file: str | None = None,
           max_per_doc: int = 0, diagnostics: dict | None = None,
           structured: bool = False,
           files: list[str] | None = None, *, snapshot: SearchSnapshot | None = None) -> list[dict]:
    """混合检索;files 为精确路径集合,None 不限,空集合不召回。"""
    diag = diagnostics if diagnostics is not None else {}
    metrics = {"upstream": {}, "embedding_cache_hits": 0, "embedding_cache_misses": 0}
    started = time.perf_counter()
    snapshot_token = search_cache.request_snapshot.set(snapshot or search_snapshot())
    parts_token = _REQUEST_PARTITIONS.set(None)
    token = _REQUEST_METRICS.set(metrics)
    try:
        return _search(table, query, category, top_k, mode, rerank, file,
                       max_per_doc, diag, structured, files)
    finally:
        _REQUEST_METRICS.reset(token)
        _REQUEST_PARTITIONS.reset(parts_token)
        search_cache.request_snapshot.reset(snapshot_token)
        diag.setdefault("timings_ms", {})["total"] = round(
            (time.perf_counter() - started) * 1000, 3)
        for item in metrics["upstream"].values():
            item["elapsed_ms"] = round(item["elapsed_ms"], 3)
        diag["upstream"] = {
            **metrics["upstream"],
            "embedding_cache_hits": metrics["embedding_cache_hits"],
            "embedding_cache_misses": metrics["embedding_cache_misses"],
        }
        # 被动留存:检索真实发生时逐条记录,供事后汇总 p50/p95。
        # 缓存命中的记录单独标记,汇总时可排除,避免把 0.3ms 当成热检索成本。
        log.info("retrieval_timing %s", json.dumps(
            _timing_record(diag, mode, rerank, structured),
            ensure_ascii=False, separators=(",", ":")))


def _structured_facts(chunks: list[dict], query: str) -> list[dict]:
    from . import entity, table_facts
    signals = {key for key in entity.extract_entities(query, query=True) if not key.startswith("model:")}
    facts, seen = [], set()
    query_with_aliases = query + " " + " ".join(key.split(":", 1)[1].replace("_", " ") for key in signals)
    for chunk in chunks:
        if chunk.get("uid") in seen:
            continue
        seen.add(chunk.get("uid"))
        candidates = table_facts.extract(chunk, query=query_with_aliases if signals else "", max_facts=4)
        for fact in candidates:
            fact["source"].update(file=chunk["file"], page=int(chunk["page"]) + 1)
            if fact not in facts:
                facts.append(fact)
            if len(facts) >= 3:
                return facts
    return facts


def _build_results(picked, cands: _Candidates, rerank_scores: dict, query: str,
                   top_k: int, max_per_doc: int, evidence_by_key: dict | None = None,
                   source_aliases: dict | None = None, *,
                   structured: bool | None = None, expanded: dict | None = None) -> list[dict]:
    """按页去重、限制同文件条数,并组装返回结构。"""
    include_structured = (evidence_by_key is not None) if structured is None else bool(structured)
    per_doc: dict[str, int] = {}
    out: list[dict] = []
    for k, _ in picked:
        if max_per_doc and per_doc.get(k[0], 0) >= max_per_doc:
            continue
        per_doc[k[0]] = per_doc.get(k[0], 0) + 1
        row = cands.rows[k]
        item = {
            "file": row["file"],
            "page": int(row["page"]) + 1,
            "category": row["category"],
            "model_no": row["model_no"],
            "product": _product_label(row["file"]),
            "kind": "md" if str(row["file"]).lower().endswith((".md", ".markdown")) else "pdf",
            "c_id": row["c_id"],
            "version": row.get("version", ""),
            "score": round(cands.scores[k], _SCORE_DECIMALS),
            "snippet": "" if evidence_by_key is not None else page_snippet(cands.chunks.get(k, [row]), query),
            "snippet_ref": {} if evidence_by_key is not None else snippet_reference(cands.chunks.get(k, [row]), query),
        }
        if evidence_by_key is not None:
            # 按实际返回位置计算；被 max_per_doc 跳过的页不应消耗扩窗名额。
            bundle = expanded[k] if expanded is not None and len(out) < 2 else evidence_by_key[k]
            item["snippet"] = bundle["text"]
            if include_structured:
                item["evidence_refs"] = bundle["references"]
                item["structured_facts"] = _structured_facts(cands.chunks[k], query)
            if bundle["references"]:
                item["snippet_ref"] = dict(bundle["references"][0])
            else:
                item["snippet_ref"] = snippet_reference(cands.chunks.get(k, [row]), query)
        if source_aliases and k in source_aliases:
            item["source_aliases"] = source_aliases[k]["items"]
            item["source_aliases_omitted"] = source_aliases[k]["omitted"]
        if k in cands.traces:
            item["retrieval_trace"] = dict(cands.traces[k])
        if k in rerank_scores:
            item["rerank_score"] = round(rerank_scores[k], _SCORE_DECIMALS)
        out.append(item)
        if len(out) >= top_k:
            break
    return out
