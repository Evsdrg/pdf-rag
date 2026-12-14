"""检索和结构化证据共用的窗口评分与片段选择。"""
import re

from . import config, query_lex


def active_terms(terms: list[str], models: set[str]) -> tuple[str, ...]:
    """预过滤并小写化参与窗口打分的查询词(排除型号 token)。"""
    return tuple(t.lower() for t in terms if t.lower() not in models)


def score_active(seg: str, active: tuple[str, ...], bonus: float) -> float:
    low = seg.lower()
    sc = sum(1.0 for t in active if t in low)
    if bonus and query_lex.VALUE_RE.search(seg):
        sc += bonus
    return sc


def score_window(seg: str, terms: list[str], models: set[str]) -> float:
    """窗口打分。

    型号 token **不参与**:它每页页眉都出现,对"定位页内哪一段"没有区分度,
    反而让含页眉的窗口压过含参数值的窗口(实测直接漏掉表格末尾的答案)。
    型号的职责是文档级筛选,不是页内定位。

    含「数字+单位」给固定加分。不要改成按数值个数加权 —— 实测会让密集表格
    (修订史、多列表)反超真正的取值处。
    """
    return score_active(seg, active_terms(terms, models), config.get("num_unit_bonus"))


def window_starts(length: int, width: int) -> list[int]:
    """窗口起点序列。

    刻意**不补末尾窗口**(start = length-width):实测会拉低答案命中率 ——
    末尾常是表格转储区,靠加分抢走本该属于正文取值处的窗口。
    """
    step = max(1, width // max(1, config.get("window_stride_div")))
    return list(range(0, max(1, length - width + 1), step))


def best_window(text: str, query: str, width: int, *,
                 active: tuple[str, ...] | None = None,
                 bonus: float | None = None) -> tuple[int, float]:
    """返回 (最佳窗口起点, 得分)。全部窗口无命中时得分为 0。"""
    if active is None:
        terms, models = query_lex.query_terms(query)
        if not terms:
            return 0, 0.0
        active = active_terms(terms, models)
    if bonus is None:
        bonus = config.get("num_unit_bonus")
    best_st, best_sc = 0, 0.0
    for st in window_starts(len(text), width):
        sc = score_active(text[st:st + width], active, bonus)
        if sc > best_sc:
            best_st, best_sc = st, sc
    return best_st, best_sc


def _render_window(text: str, st: int, width: int) -> str:
    seg = text[st:st + width]
    return ("…" if st else "") + seg + ("…" if st + width < len(text) else "")


def make_snippet(text: str, query: str, width: int = 0) -> str:
    """在块内定位与查询最相关的窗口,而不是取块首。"""
    width = width or config.get("snippet_width")
    if len(text) <= width:
        return text
    st, sc = best_window(text, query, width)
    return text[:width] if sc <= 0 else _render_window(text, st, width)


def page_snippet(chunks: list[dict], query: str, width: int = 0) -> str:
    """在一页的**所有命中块**上挑最佳窗口,而不是只看代表块。

    提取时表格 markdown 被追加在页文本之后,会被分块切到与正文不同的块里;
    只对代表块取窗口会恰好漏掉参数值所在的那一块。
    """
    width = width or config.get("snippet_width")
    terms, models = query_lex.query_terms(query)
    active = active_terms(terms, models)
    bonus = config.get("num_unit_bonus")
    best_text, best_sc = "", -1.0
    for row in chunks:
        text = row["text"]
        if len(text) <= width:
            st, sc = 0, score_active(text, active, bonus)
        elif not terms:
            st, sc = 0, 0.0
        else:
            st, sc = best_window(text, query, width, active=active, bonus=bonus)
        if sc > best_sc:
            best_sc, best_text = sc, _render_window(text, st, width)
    if best_sc <= 0 and chunks:
        return chunks[0]["text"][:width]
    return best_text


def locate_snippet(text: str, snippet: str, query: str, width: int) -> tuple[int | None, str]:
    """返回回读页中的定位中心及匹配程度。整段对不齐时，最多认定含查询词的整行相同。"""
    if not text.strip():
        return None, "no_text"
    if snippet.strip() and (position := text.find(snippet)) >= 0:
        return position + len(snippet) // 2, "exact"
    terms, models = query_lex.query_terms(query)
    active = active_terms(terms, models)
    if not active:
        return None, "not_matched"
    # 忽略行首尾空白，但不改写单位、数值、列分隔或行内空白。排除短标签和超出摘录的行。
    candidates = {}
    for raw in snippet.splitlines():
        line = raw.strip()
        if 12 <= len(line) <= width and (score := score_active(line, active, 0)):
            candidates[line] = score
    if not candidates:
        return None, "not_matched"
    positions = {}
    for match in re.finditer(r"[^\r\n]+", text):
        raw = match.group()
        line = raw.strip()
        if line in candidates:
            # 重复的表头、页眉等不能提供唯一定位。
            center = match.start() + len(raw) - len(raw.lstrip()) + len(line) // 2
            positions[line] = None if line in positions else center
    unique = (line for line, pos in positions.items() if pos is not None)
    best = max(unique, key=candidates.get, default=None)
    if best is None:
        return None, "not_matched"
    return positions[best], "anchor_only"


def snippet_reference(chunks: list[dict], query: str, width: int = 0) -> dict:
    """保留现有窗口选择,只给返回展示增加可核对的块引用。"""
    width = width or config.get("snippet_width")
    best_row, best_start, best_score = None, 0, -1.0
    terms, models = query_lex.query_terms(query)
    for row in chunks:
        text = row["text"]
        if len(text) <= width:
            start, score = 0, score_window(text, terms, models)
        else:
            start, score = best_window(text, query, width)
        if score > best_score:
            best_row, best_start, best_score = row, start, score
    if best_row is None:
        return {}
    if best_score <= 0:
        best_row, best_start = chunks[0], 0
    text = best_row["text"]
    end = min(len(text), best_start + width)
    # 仅有限扩展到邻近行边界,不挪动检索窗口、不改送重排的文本。
    before = text.rfind("\n", max(0, best_start - 120), best_start)
    if before >= 0:
        best_start = before + 1
    after = text.find("\n", end, min(len(text), end + 120))
    if after >= 0:
        end = after + 1
    segment = text[best_start:end]
    controls = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
    cleaned = controls.sub("", segment)
    header = ""
    if "|" in segment:
        for match in re.finditer(r"(?m)^\|[^\n]*\n\|\s*:?-", text[:best_start]):
            header_end = text.find("\n", match.end())
            candidate = text[match.start():header_end if header_end >= 0 else match.end()]
            if len(candidate) <= 500:
                header = candidate
    return {"chunk_id": best_row.get("uid"), "start_offset": best_start, "end_offset": end,
            "index_md5": best_row.get("md5"),
            "offset_basis": "indexed_chunk", "truncated_before": best_start > 0,
            "truncated_after": end < len(text), "text": cleaned,
            "table_header": header or None,
            "warnings": ([{"code": "TEXT_CONTROLS_REMOVED", "message": "展示已移除无意义控制字符,未推测修复字符"}]
                         if cleaned != segment else [])}
