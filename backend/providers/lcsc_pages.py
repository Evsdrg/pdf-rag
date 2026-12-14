"""Bounded pagination across LCSC catalogs or URL-length shards."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import asdict, dataclass
from decimal import Decimal
from itertools import zip_longest
from typing import Any

from .base import ProviderRequestError
from .lcsc_filters import Facets, ListQuery, parse_facets
from .models import ProductSearchResults, ProductSummary

TOTAL_CAP = 500  # A displayed total of 500 is a lower bound, not the last page.
FETCH_LIMIT = 1500
READ_LIMIT = 32
BATCH = 30


@dataclass(frozen=True, slots=True)
class LCSCSearchResults(ProductSearchResults):
    total: int | None
    capped: bool
    has_more: bool
    warnings: tuple[dict, ...] = ()


@dataclass(frozen=True, slots=True)
class ListItem(ProductSummary):
    # Only product/list supplies reliable stock and price tiers, not product/search.
    catalog_id: int | None = None
    catalog_name: str | None = None
    brand_id: int | None = None
    stock_quantity: int | None = None
    first_tier_price: Decimal | None = None
    first_tier_minimum_quantity: int | None = None
    currency: str | None = None


@dataclass(frozen=True, slots=True)
class ListPage:
    items: list[ListItem]
    total: int | None
    facets: Facets | None


def may_have_more(count: int, total: int | None, page: int, limit: int) -> bool:
    if total is not None and total > page * limit:
        return True
    return (total is None or total >= TOTAL_CAP) and count >= limit


def page_flags(page: int, end: int, capped: bool, more: bool, warnings: list[dict], *,
               budget_limited: bool = False) -> tuple[bool, bool]:
    if capped:
        warnings.append({"code": "LCSC_TOTAL_CAPPED", "message": "上游总数显示封顶 500，约可翻页读取 1500 条。"})
    if more and (end >= FETCH_LIMIT or page >= 150 or budget_limited):
        warnings.append({"code": "LCSC_PAGE_LIMIT", "message": "已达到分页上限，请缩小条件。"})
        return True, False
    return capped, more


def list_results(queries: list[ListQuery], fetch: Callable[[ListQuery, bool], ListPage], *,
                 page: int, limit: int, sort: int, facets: bool, warnings: list[dict]) -> dict[str, Any]:
    end = page * limit
    if end - limit >= FETCH_LIMIT:
        raise ProviderRequestError("LCSC only exposes about 1500 records; narrow the conditions")
    merged = len(queries) > 1
    batches = [[] for _ in queries]
    first_facets = None
    total = 0 if not queries else None
    capped = more = budget_limited = False
    reads = 0
    size = BATCH if merged else limit
    ranked = sort in (1, 2, 8, 9)
    active = list(range(len(queries)))
    index = 1 if merged else page
    while active:
        pending = []
        for i in active:
            if reads >= READ_LIMIT:
                raise ProviderRequestError("Merged query exceeds request budget; narrow the conditions")
            reads += 1
            result = fetch({**queries[i], "currPage": index, "pageSize": size}, facets and first_facets is None)
            if not merged:
                total = result.total
            if result.facets is not None:
                first_facets = result.facets
            capped |= result.total is not None and result.total >= TOTAL_CAP
            batches[i].extend(result.items)
            if may_have_more(len(result.items), result.total, index, size):
                if result.items:
                    pending.append(i)
                else:
                    more = True
        if not merged or not pending:
            more |= bool(pending)
            break
        # Interleaving needs a combined prefix. For price/stock any one shard
        # may supply the entire page. Count distinct codes in either case.
        if ranked:
            available = min(len({item.provider_product_id for item in batches[i]}) for i in pending)
        else:
            available = len({item.provider_product_id for batch in batches for item in batch})
        if available >= end:
            more = True
            budget_limited = available < end + limit and reads + len(pending) > READ_LIMIT
            break
        active = pending
        index += 1

    if merged:
        # Different catalogs have no common relevance/sales ranking. Interleave by
        # within-shard rank and de-duplicate before applying the requested offset.
        unique = {}
        for stripe in zip_longest(*batches):
            for item in stripe:
                if item is not None:
                    unique.setdefault(item.provider_product_id, item)
        items = list(unique.values())
        if ranked:
            def rank(item: ListItem) -> tuple:
                value = item.first_tier_price if sort in (1, 2) else item.stock_quantity
                return (True, 0) if value is None else (False, -value if sort in (2, 8) else value)
            items.sort(key=rank)
        if not more and not capped:
            total = len(items)
        more |= len(items) > min(end, FETCH_LIMIT)
        rows = items[end - limit:min(end, FETCH_LIMIT)]
        warnings.append({"code": "LCSC_MERGED_RESULTS", "message":
                         f"合并 {len(queries)} 个分类或分片，按已读候选去重、排序和分页；分面仅来自首个分片。"})
    else:
        rows = batches[0][:min(limit, FETCH_LIMIT - (end - limit))] if batches else []
        more |= bool(batches and len(batches[0]) > len(rows))
    capped, more = page_flags(page, end, capped, more, warnings, budget_limited=budget_limited)
    if queries and page == 1 and not rows and queries[0]["stock"] == "true":
        warnings.append({"code": "LCSC_NO_STOCK", "message": "无匹配现货，可使用 preorder=true 同时查询预订料。"})
    response = {"candidates": [asdict(item) for item in rows], "total": total,
                "capped": capped, "has_more": more}
    if facets:
        response["facets"] = first_facets if first_facets is not None else parse_facets({})
    if warnings:
        response["warnings"] = warnings
    return response
