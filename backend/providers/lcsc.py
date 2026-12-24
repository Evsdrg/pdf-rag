"""LCSC mobile catalog provider backed by the verified read-only API."""

from __future__ import annotations

import re
import time
from collections import Counter
from collections.abc import Mapping
from dataclasses import dataclass, fields
from decimal import Decimal, InvalidOperation
from typing import Any, Callable
from urllib.parse import quote

import httpx

from .base import (
    Provider,
    ProviderBusinessError,
    ProviderHTTPError,
    ProviderRateLimited,
    ProviderRequestError,
    ProviderResponseError,
    ProviderTransportError,
    safe_external_name,
)
from .cache import ProviderCache, TTLCache
from .lcsc_client import LCSCClient
from .lcsc_filters import (
    CATALOG_URL,
    LIST_URL,
    MAX_SHARDS,
    FacetMismatch,
    Facets,
    ListQuery,
    catalog_match,
    flatten_catalogs,
    parse_facets,
    plan_queries,
    text,
    validate_filter,
)
from .lcsc_pages import (BATCH, FETCH_LIMIT, TOTAL_CAP, LCSCSearchResults, ListItem, ListPage,
                         list_results, may_have_more, page_flags)
from .models import (
    PriceTier,
    ProductAttachment,
    ProductDetail,
    ProductPriceStock,
    ProductSearchResults,
    ProductSummary,
)

SEARCH_URL = "https://so.szlcsc.com/phone/p/product/search"
DETAIL_URL = "https://item.szlcsc.com/phone/p/"
PRICE_STOCK_URL = LIST_URL
_MAX_CATALOGS = 6
_MAX_RESOLVE_PAGES = 3
PDF_ATTACHMENTS_URL = "https://so.szlcsc.com/product/showProductPDFAndPCB"
ITEM_PAGE_URL = "https://item.szlcsc.com/"
ATTACHMENT_HOST = "https://atta.szlcsc.com"

_C_NUMBER_RE = re.compile(r"(?<![A-Z0-9])C\d+(?![A-Z0-9])", re.IGNORECASE)
_EXACT_C_NUMBER_RE = re.compile(r"C[0-9]{1,31}", re.IGNORECASE)
_PDF_DES_ID_RE = re.compile(rb'pdfDESProductId"\s*:\s*"([A-Fa-f0-9]+)"')


@dataclass(frozen=True, slots=True)
class LCSCCandidate(ProductSummary):
    """Generic search candidate with LCSC identifiers needed for follow-up calls."""

    id: int = 0
    product_sign_id: str = ""
    catalog_id: int = 0
    catalog_name: str = ""
    brand_id: int = 0

    @property
    def code(self) -> str:
        return self.provider_product_id


@dataclass(frozen=True, slots=True)
class LCSCPriceTier(PriceTier):
    """Price tier retaining LCSC's endNumber; -1 means no upper limit."""

    end_number: int = -1


@dataclass(frozen=True, slots=True)
class LCSCPriceStock(ProductPriceStock):
    js_warehouse_stock: int | None = None
    gd_warehouse_stock: int | None = None
    stock_unit: str = ""
    purchase_type: str | None = None
    min_order_qty: int | None = None


@dataclass(frozen=True, slots=True)
class LCSCAttachment(ProductAttachment):
    external: bool = False


class LCSCProductAmbiguityError(ProviderRequestError):
    code = "PROVIDER_AMBIGUOUS"

    def __init__(self, query: str, candidates: tuple[LCSCCandidate, ...], *, incomplete: bool = False):
        self.query = query
        self.candidates = candidates
        labels = ", ".join(f"{item.code} ({item.manufacturer_part_number})" for item in candidates)
        reason = "cannot establish uniqueness; specify a C-number" if incomplete else "has multiple exact matches"
        super().__init__(f"LCSC query {query!r} {reason}: {labels}")


class LCSCProductNotFoundError(ProviderRequestError):
    code = "PROVIDER_PRODUCT_NOT_FOUND"


def parse_c_number(value: str | None) -> str | None:
    """Extract one unambiguous C-number from input text."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise ProviderRequestError("C-number input must be a string")
    matches = tuple(dict.fromkeys(match.upper() for match in _C_NUMBER_RE.findall(value)))
    if len(matches) > 1:
        raise ProviderRequestError("Input contains more than one LCSC C-number")
    return matches[0] if matches else None


def _business_result(payload: dict[str, Any], operation: str) -> dict[str, Any]:
    code = payload.get("code")
    if type(code) is not int or code != 200:
        raise ProviderBusinessError(f"LCSC {operation} returned a non-success business code")
    result = payload.get("result")
    if not isinstance(result, dict):
        raise ProviderResponseError(f"LCSC {operation} result must be an object")
    return result


def _required_text(obj: Mapping[str, Any], key: str, operation: str) -> str:
    value = obj.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ProviderResponseError(f"LCSC {operation} field {key!r} must be a non-empty string")
    return value.strip()


def _string_field(
    obj: Mapping[str, Any], key: str, operation: str, *, required: bool = False,
    default: str = "", allow_empty: bool = True,
) -> str:
    if key not in obj:
        if required:
            raise ProviderResponseError(f"LCSC {operation} field {key!r} is missing")
        return default
    value = obj[key]
    if value is None and not required:
        return default
    if not isinstance(value, str):
        raise ProviderResponseError(f"LCSC {operation} field {key!r} must be a string")
    value = value.strip()
    if not allow_empty and not value:
        raise ProviderResponseError(f"LCSC {operation} field {key!r} must be non-empty")
    return value


def _integer_field(
    obj: Mapping[str, Any], key: str, operation: str, *, required: bool = False,
    default: int = 0, minimum: int | None = None,
) -> int:
    if key not in obj or obj[key] is None:
        if required:
            raise ProviderResponseError(f"LCSC {operation} field {key!r} is missing")
        return default
    value = obj[key]
    if type(value) is not int:
        raise ProviderResponseError(f"LCSC {operation} field {key!r} must be an integer")
    if minimum is not None and value < minimum:
        raise ProviderResponseError(f"LCSC {operation} field {key!r} is below its valid range")
    return value


def _number_field(obj: Mapping[str, Any], key: str, operation: str) -> Decimal:
    value = obj.get(key)
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ProviderResponseError(f"LCSC {operation} field {key!r} must be a number")
    try:
        result = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ProviderResponseError(f"LCSC {operation} field {key!r} must be a number") from None
    if not result.is_finite() or result < 0:
        raise ProviderResponseError(f"LCSC {operation} field {key!r} must be non-negative")
    return result


def _price_tiers(value: Any, operation: str) -> tuple[LCSCPriceTier, ...]:
    if not isinstance(value, list):
        raise ProviderResponseError(f"LCSC {operation} priceList must be a list")
    tiers: list[LCSCPriceTier] = []
    for entry in value:
        if not isinstance(entry, dict):
            raise ProviderResponseError(f"LCSC {operation} priceList entry must be an object")
        start = _integer_field(entry, "startNumber", operation, required=True, minimum=0)
        end = _integer_field(entry, "endNumber", operation, required=True, minimum=-1)
        price = _number_field(entry, "price", operation)
        tiers.append(LCSCPriceTier(minimum_quantity=start, unit_price=price, end_number=end))
    return tuple(tiers)


def _parse_search_candidate(obj: Any) -> LCSCCandidate:
    operation = "search"
    if not isinstance(obj, dict):
        raise ProviderResponseError("LCSC search productList entry must be an object")
    item_id = _integer_field(obj, "id", operation, required=True, minimum=1)
    sign_id = _required_text(obj, "productSignId", operation)
    code = _required_text(obj, "code", operation).upper()
    if not _EXACT_C_NUMBER_RE.fullmatch(code):
        raise ProviderResponseError("LCSC search code must be a C-number")
    model = _string_field(obj, "model", operation, required=True, allow_empty=False)
    name = _string_field(obj, "name", operation, required=True)
    brand = _string_field(obj, "brandName", operation, required=True)
    standard = _string_field(obj, "standard", operation, required=True)
    catalog_id = _integer_field(obj, "catalogId", operation, required=True, minimum=0)
    catalog_name = _string_field(obj, "catalogName", operation, required=True)
    product_url = LCSCClient.validate_url(
        f"{ITEM_PAGE_URL}{item_id}.html", expected_host="item.szlcsc.com"
    )
    return LCSCCandidate(
        provider="lcsc",
        provider_product_id=code,
        manufacturer_part_number=model,
        manufacturer=brand,
        description=name,
        package=standard,
        product_url=product_url,
        id=item_id,
        product_sign_id=sign_id,
        catalog_id=catalog_id,
        catalog_name=catalog_name,
        brand_id=_integer_field(obj, "brandId", operation, minimum=0),
    )


def _product_rows(result: dict, operation: str) -> list[dict]:
    if operation == "search" and "productList" in result and result["productList"] is None:
        return []
    rows = result.get("productList")
    if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
        raise ProviderResponseError(f"LCSC {operation} result.productList must be a list of objects")
    return rows


def _optional_count(obj: dict, key: str, operation: str) -> int | None:
    if obj.get(key) is None:
        return None
    return _integer_field(obj, key, operation, minimum=0)


def _check_identity(obj: dict, candidate: LCSCCandidate, operation: str) -> None:
    # Never treat a C-number suffix as a product ID (C8734, for example, has id 9243).
    for key, expected in (("id", candidate.id), ("catalogId", candidate.catalog_id),
                          ("brandId", candidate.brand_id)):
        if expected and obj.get(key) is not None and _integer_field(obj, key, operation) != expected:
            raise ProviderResponseError(f"LCSC {operation} returned a different {key}")
    for key, expected in (("model", candidate.manufacturer_part_number), ("productSignId", candidate.product_sign_id)):
        if expected and obj.get(key) is not None:
            value = _required_text(obj, key, operation)
            if not (value == expected or key == "model" and value.casefold() == expected.casefold()):
                raise ProviderResponseError(f"LCSC {operation} returned a different {key}")


def _parse_list_product_code(obj: Any) -> str:
    if not isinstance(obj, dict):
        raise ProviderResponseError("LCSC product/list productList entry must be an object")
    code = _required_text(obj, "code", "product/list").upper()
    if not _EXACT_C_NUMBER_RE.fullmatch(code):
        raise ProviderResponseError("LCSC product/list code must be a C-number")
    return code


def _parse_list_item(row: dict, catalog_id: int) -> ListItem:
    operation = "product/list"
    code = _parse_list_product_code(row)
    if _integer_field(row, "catalogId", operation, default=catalog_id) != catalog_id:
        raise ProviderResponseError("LCSC product/list returned a different catalogId")
    ident = _integer_field(row, "id", operation, minimum=1)
    prices = _price_tiers(row["priceList"], operation) if row.get("priceList") is not None else ()
    first = min(prices, key=lambda tier: tier.minimum_quantity, default=None)
    return ListItem(
        provider="lcsc", provider_product_id=code,
        manufacturer_part_number=_required_text(row, "model", operation),
        manufacturer=_string_field(row, "brandName", operation) or None,
        description=_string_field(row, "name", operation) or None,
        package=_string_field(row, "standard", operation) or None,
        product_url=f"{ITEM_PAGE_URL}{ident}.html" if ident else None,
        catalog_id=catalog_id, catalog_name=_string_field(row, "catalogName", operation) or None,
        brand_id=_optional_count(row, "brandId", operation),
        stock_quantity=_optional_count(row, "totalStockNumber", operation),
        first_tier_price=first.unit_price if first else None,
        first_tier_minimum_quantity=first.minimum_quantity if first else None,
        currency="CNY" if first else None,
    )


def _price_stock(row: dict, candidate: LCSCCandidate) -> LCSCPriceStock:
    operation = "product/list"
    _check_identity(row, candidate, operation)
    stock = _integer_field(row, "totalStockNumber", operation, required=True, minimum=0)
    tiers = _price_tiers(row.get("priceList"), operation)
    status = _string_field(row, "productStockStatus", operation)
    purchase = "in_stock" if stock else ("preorder" if status == "no" else None)
    # minWholeNumber is the full pack size, not the MOQ. For preorder products
    # the actual sourcing MOQ is not known from the public mobile list.
    split = _optional_count(row, "splitRatio", operation)
    return LCSCPriceStock(
        provider="lcsc", provider_product_id=candidate.code, currency="CNY",
        stock_quantity=stock, price_tiers=tiers,
        js_warehouse_stock=_optional_count(row, "jsWarehouseStockNumber", operation),
        gd_warehouse_stock=_optional_count(row, "gdWarehouseStockNumber", operation),
        stock_unit=_string_field(row, "stockUnit", operation), purchase_type=purchase,
        min_order_qty=split if stock and split else None,
    )


def _atta_url(path: str, url_sign: str = "") -> str:
    path = path.strip()
    if not path:
        raise ProviderResponseError("LCSC attachment path is empty")
    if path.startswith("//") or "://" in path:
        raise ProviderResponseError("LCSC attachment path must be relative to atta.szlcsc.com")
    target = ATTACHMENT_HOST + (path if path.startswith("/") else f"/{path}") + url_sign
    try:
        return LCSCClient.validate_url(target, expected_host="atta.szlcsc.com")
    except ProviderRequestError as exc:
        raise ProviderResponseError("LCSC attachment URL has an unapproved host") from exc


def _external_url(value: str) -> str:
    try:
        parsed = httpx.URL(value)
    except (TypeError, httpx.InvalidURL) as exc:
        raise ProviderResponseError("LCSC pdfLink is not a valid external URL") from exc
    if parsed.scheme not in {"http", "https"} or not parsed.host or parsed.username or parsed.password:
        raise ProviderResponseError("LCSC pdfLink is not a valid external URL")
    return str(parsed)


class LCSCProvider(Provider):
    """Read-only LCSC search, detail, price/stock, and attachment provider."""

    def __init__(
        self,
        *,
        enabled: bool = False,
        client: LCSCClient | httpx.Client | None = None,
        transport: httpx.BaseTransport | None = None,
        timeout: float = 8.0,
        retries: int = 2,
        backoff_seconds: float = 0.2,
        sleep: Callable[[float], None] = time.sleep,
        cache: ProviderCache[LCSCCandidate] | None = None,
        identity_cache_ttl_seconds: float = 300.0,
        detail_cache_ttl_seconds: float = 1800.0,
        price_stock_cache_ttl_seconds: float = 300.0,
        cache_max_entries: int = 512,
        attachment_cache_ttl_seconds: float = 120.0,
        cooldown_seconds: float = 20.0,
        max_concurrency: int = 3,
        clock: Callable[[], float] | None = None,
    ) -> None:
        super().__init__("lcsc", enabled=enabled)
        if isinstance(client, LCSCClient):
            if transport is not None:
                raise ValueError("transport cannot be passed with an LCSCClient")
            self._client = client
        else:
            self._client = LCSCClient(
                http_client=client,
                transport=transport,
                timeout=timeout,
                retries=retries,
                backoff_seconds=backoff_seconds,
                cooldown_seconds=cooldown_seconds,
                max_concurrency=max_concurrency,
                sleep=sleep,
            )
        if cache is not None and clock is not None:
            raise ValueError("clock is only accepted when constructing the cache")
        cache_options: dict[str, Any] = {
            "identity_ttl_seconds": identity_cache_ttl_seconds,
            "detail_ttl_seconds": detail_cache_ttl_seconds,
            "price_stock_ttl_seconds": price_stock_cache_ttl_seconds,
            "max_entries": cache_max_entries,
        }
        if clock is not None:
            cache_options["clock"] = clock
        self.cache = cache if cache is not None else ProviderCache(**cache_options)
        # Static metadata can be shared without caching a product page or its inventory.
        self._catalogs = TTLCache[str, list[dict]](
            self.cache.details.ttl_seconds, max_entries=1, clock=clock or time.monotonic
        )
        self._facets = TTLCache[int, Facets](
            self.cache.details.ttl_seconds, max_entries=min(self.cache.details.max_entries, 32),
            clock=clock or time.monotonic,
        )
        self._attachments = TTLCache[str, tuple[LCSCAttachment, ...]](
            attachment_cache_ttl_seconds, max_entries=cache_max_entries, clock=clock or time.monotonic,
        )

    supports_sync = True
    supports_archive = True

    def validate_attachment_url(self, url: str, *, external: bool = False) -> None:
        if external:
            # A syntactic check before preview; manufacturer.download does the
            # actual public-DNS/IP/TLS/redirect verification on every hop.
            _external_url(url)
        else:
            LCSCClient.validate_url(url, expected_host="atta.szlcsc.com")

    def archive_metadata(self, detail: dict) -> dict:
        metadata = super().archive_metadata(detail)
        attributes = detail.get("attributes") or {}
        metadata.update(catalog_name=str(attributes.get("catalog_name") or "").strip(),
                        catalog_id=attributes.get("catalog_id") or 0)
        return metadata

    def archive_class_levels(self, levels: tuple[str, ...]) -> tuple[str, str]:
        # LCSC merges unrelated top-level bins; descend to its semantic L2.
        if len(levels) >= 3 and "/" in levels[0]:
            return levels[1], levels[-1]
        return super().archive_class_levels(levels)

    def legacy_archive_paths(self, product_id, model, sha256, catalog_name, kind):
        from ..archive_layout import component
        paths = []
        category = component(catalog_name)
        for rel in self.import_paths(product_id, model, sha256):
            for directory in dict.fromkeys(("", category)):
                candidate = rel.replace("external/", f"external/{directory}/", 1) if directory else rel
                paths.append(candidate)
                if kind != "spec":
                    suffix = "_证书.pdf" if kind == "cert" else "_附件.pdf"
                    parent, _, name = candidate.rpartition("/")
                    stem = name[:-4].removesuffix("_规格书").encode()[:180 - len(suffix.encode())]
                    paths.append(parent + "/" + stem.decode(errors="ignore").rstrip(" ._") + suffix)
        return tuple(paths)

    def exact_product_id(self, query: str) -> str | None:
        value = super().exact_product_id(query)
        return _standalone_c_number(value) if value else None

    def import_paths(self, product_id: str, model: str, sha256: str) -> tuple[str, str]:
        """Historical paths for finding existing copies only. archive_layout owns new destinations."""
        code = self.validate_product_id(product_id)
        if not isinstance(model, str) or not isinstance(sha256, str) or not re.fullmatch(r"[0-9a-f]{64}", sha256):
            raise ProviderRequestError("Invalid import model or SHA-256")
        model_safe = re.sub(r"[^A-Za-z0-9.+-]+", "_", model).strip("._") or code
        filename = safe_external_name(f"{code}_LCSC_{model_safe}_规格书.pdf", f"{code}_规格书.pdf")
        collision = safe_external_name(f"{sha256[:12]}_{filename}", f"{code}_manual.pdf")
        directory = f"external/LCSC/{code}"
        return f"{directory}/{filename}", f"{directory}/{collision}"

    def _catalog_rows(self) -> list[dict]:
        self._ensure_enabled()

        def load() -> list[dict]:
            return flatten_catalogs(_business_result(self._client.get_json(CATALOG_URL), "catalogs"),
                                    include_levels=True)
        return self._catalogs.get_or_load("all", load)

    def catalog_paths(self, catalog_ids: set[int]) -> dict[int, tuple[str, ...]]:
        paths = {}
        for row in self._catalog_rows():
            ident = row['catalog_id']
            if ident in catalog_ids and paths.setdefault(ident, row['levels']) != row['levels']:
                paths[ident] = ()  # 同一编号出现多个路径，不按返回顺序选其一。
        return paths

    def catalog_levels(self, catalog_id: int) -> tuple[str, ...]:
        return self.catalog_paths({catalog_id}).get(catalog_id, ())

    def catalogs(self, match: str = "", leaf: bool = False) -> dict[str, list[dict]]:
        self._ensure_enabled()
        word = catalog_match(match)
        if type(leaf) is not bool:
            raise ProviderRequestError("leaf must be a boolean")
        return {"catalogs": [{k: v for k, v in row.items() if k != 'levels'} for row in self._catalog_rows()
                             if word in row["path"].casefold()
                             and (not leaf or (row["leaf"] and (row["count"] or 0) > 0))]}

    def _catalog_facets(self, catalog_id: int) -> Facets:
        def load() -> Facets:
            result = self._list_result({"catalog": catalog_id, "keyword": "", "currPage": 1,
                                        "pageSize": 1, "sort": 0, "stock": "false"})
            return parse_facets(result)

        return self._facets.get_or_load(catalog_id, load)

    def _list_result(self, query: ListQuery) -> dict:
        return _business_result(self._client.get_json(PRICE_STOCK_URL, params=query), "product/list")

    def _list_page(self, query: ListQuery, facets: bool) -> ListPage:
        result = self._list_result(query)
        rows = _product_rows(result, "product/list")
        items = [_parse_list_item(row, int(query["catalog"])) for row in rows]
        return ListPage(items, _optional_count(result, "total", "product/list"),
                        parse_facets(result) if facets else None)

    def filter_products(
        self, *, catalog_id: int | None = None, query: str = "", limit: int = 10,
        page: int = 1, sort: int = 0, preorder: bool = False, brands: list[int] | None = None,
        packages: list[str] | None = None, arrange: str = "", params: list[str] | None = None,
        min_price: str = "", max_price: str = "", facets: bool = False,
    ) -> dict[str, Any]:
        """Discover catalog IDs if necessary, then apply every condition on product/list."""
        self._ensure_enabled()
        base = validate_filter(catalog_id, query, limit, page, sort, preorder, brands,
                               packages, arrange, params, min_price, max_price, facets)
        warnings = []
        if catalog_id is None:
            rows, total = self._search_rows(query, limit=BATCH, page=1, sort=sort, stock=False)
            ids = list(dict.fromkeys(_integer_field(row, "catalogId", "search", required=True, minimum=1)
                                     for row in rows))
            if len(ids) > _MAX_CATALOGS or may_have_more(len(rows), total, 1, BATCH):
                warnings.append({"code": "LCSC_CATALOGS_INCOMPLETE", "message":
                                 f"仅从关键词搜索首页推断前 {_MAX_CATALOGS} 个分类，请指定 catalog_id 以覆盖目标分类。"})
            ids = ids[:_MAX_CATALOGS]
        else:
            ids = [catalog_id]
        queries = []
        mismatches = []
        options = {ident: self._catalog_facets(ident) for ident in ids} if params else {}
        inferred_facets = tuple(options.values()) if len(ids) > 1 else ()
        for ident in ids:
            try:
                queries.extend(plan_queries(base, ident, brands or [], packages or [], params or [],
                                            options.get(ident, {}), inferred_facets=inferred_facets))
            except FacetMismatch as exc:
                # Keywords may span unrelated catalogs with different parameter codes.
                mismatches.append(exc)
            if len(queries) > MAX_SHARDS:
                raise ProviderRequestError("Too many filter shards; narrow the conditions")
        if mismatches:
            if not queries:
                raise mismatches[0]
            warnings.append({"code": "LCSC_CATALOGS_SKIPPED", "message":
                             f"已跳过 {len(mismatches)} 个没有对应参数或取值的推断分类。"})
        return list_results(queries, self._list_page, page=page, limit=limit, sort=sort,
                            facets=facets, warnings=warnings)

    def search(
        self,
        query: str,
        *,
        limit: int = 20,
        page: int = 1,
        sort: int = 0,
        stock: bool = False,
        preorder: bool | None = None,
        brands: list[int] | None = None,
        packages: list[str] | None = None,
        arrange: str = "",
        params: list[str] | None = None,
        min_price: str = "",
        max_price: str = "",
    ) -> ProductSearchResults:
        self._ensure_enabled()
        if type(stock) is not bool or (preorder is not None and type(preorder) is not bool) or (stock and preorder):
            raise ProviderRequestError("Invalid or conflicting stock and preorder options")
        if brands or packages or arrange or params or min_price or max_price:
            result = self.filter_products(query=query, limit=limit, page=page, sort=sort,
                                          preorder=bool(preorder), brands=brands, packages=packages,
                                          arrange=arrange, params=params, min_price=min_price, max_price=max_price)
            return LCSCSearchResults(query.strip(), tuple(ListItem(**row) for row in result["candidates"]),
                                     result["total"], result["capped"], result["has_more"],
                                     tuple(result.get("warnings", ())))
        if preorder is not None:
            stock = not preorder
        if type(page) is not int or type(limit) is not int or page > 150 or (page - 1) * limit >= FETCH_LIMIT:
            raise ProviderRequestError("Invalid or out-of-range search page; narrow the conditions")
        rows, total = self._search_rows(query, limit=limit, page=page, sort=sort, stock=stock)
        keep = min(limit, FETCH_LIMIT - (page - 1) * limit)
        products = tuple(_parse_search_candidate(row) for row in rows[:keep])
        more = len(rows) > keep or may_have_more(len(rows), total, page, limit)
        warnings = []
        capped, has_more = page_flags(page, page * limit, total is not None and total >= TOTAL_CAP, more, warnings)
        # An unfiltered, complete page can supply the identity of a subsequently
        # selected code. Never map an MPN to one of its (possibly many) matches.
        if page == 1 and not sort and not stock and not more and not capped:
            counts = Counter(item.code for item in products)
            for item in products:
                if counts[item.code] == 1:
                    self.cache.identities.set(item.code, item)
        return LCSCSearchResults(query.strip(), products, total, capped, has_more, tuple(warnings))

    def _search_rows(
        self,
        query: str,
        *,
        limit: int,
        page: int,
        sort: int,
        stock: bool,
    ) -> tuple[list[dict], int | None]:
        self._ensure_enabled()
        if not isinstance(query, str) or not query.strip():
            raise ProviderRequestError("Search query must be a non-empty string")
        if isinstance(limit, bool) or not isinstance(limit, int) or not 1 <= limit <= 100:
            raise ProviderRequestError("Search limit must be an integer between 1 and 100")
        if isinstance(page, bool) or not isinstance(page, int) or page < 1:
            raise ProviderRequestError("Search page must be a positive integer")
        if isinstance(sort, bool) or not isinstance(sort, int):
            raise ProviderRequestError("Search sort must be an integer")
        if not isinstance(stock, bool):
            raise ProviderRequestError("Search stock must be a bool")
        payload = self._client.get_json(
            SEARCH_URL,
            params={
                "keyword": query.strip(),
                "currPage": page,
                "pageSize": limit,
                "sort": sort,
                "stock": str(stock).lower(),
            },
        )
        result = _business_result(payload, "search")
        rows = _product_rows(result, "search")
        return rows, _optional_count(result, "total", "search")

    def _resolution_pool(self, query: str, *, stock: bool) -> tuple[list[LCSCCandidate], bool]:
        """Read a bounded search window; a single visible MPN is not proof of uniqueness."""
        code = _standalone_c_number(query)
        size = 10 if code else BATCH
        pool = []
        for page in range(1, _MAX_RESOLVE_PAGES + 1):
            rows, total = self._search_rows(query, limit=size, page=page, sort=0, stock=stock)
            pool.extend(_parse_search_candidate(row) for row in rows)
            if total is None:
                if len(rows) < size:
                    return pool, False
            elif len(pool) >= total and (total < TOTAL_CAP or len(rows) < size):
                return pool, False
            if not rows:
                break
        return pool, True

    @staticmethod
    def _exact_candidates(query: str, pool: list[LCSCCandidate]) -> tuple[LCSCCandidate, ...]:
        code = _standalone_c_number(query)
        if code:
            return tuple(item for item in pool if item.code == code)
        return tuple(item for item in pool if (item.manufacturer_part_number or "").casefold() == query.casefold())

    def _order_by_stock(self, items: list[LCSCCandidate], keyword: str, preorder: bool) -> bool:
        # Search returns placeholder zeroes even for in-stock items. Only use
        # inventory from an exact code in product/list, leaving unknowns last.
        stocks = {}
        catalogs = []
        by_code = {item.code: item for item in items}
        for item in items:
            cached = self.cache.price_stock.get(item.code)
            if cached is not None and cached.stock_quantity is not None:
                stocks[item.code] = cached.stock_quantity
            elif item.catalog_id and item.catalog_id not in catalogs:
                catalogs.append(item.catalog_id)
        for catalog in catalogs[:4]:
            try:
                result = self._list_result({"catalog": catalog, "keyword": keyword, "currPage": 1,
                                            "pageSize": BATCH, "sort": 8, "stock": str(not preorder).lower()})
                rows = _product_rows(result, "product/list")
                for row in rows:
                    code = _parse_list_product_code(row)
                    if code not in by_code or by_code[code].catalog_id != catalog:
                        continue
                    _check_identity(row, by_code[code], "product/list")
                    qty = _optional_count(row, "totalStockNumber", "product/list")
                    if qty is not None:
                        stocks[code] = qty
            except (ProviderHTTPError, ProviderRateLimited, ProviderResponseError,
                    ProviderTransportError):
                continue  # Optional ranking data must not suppress resolution candidates.
        items.sort(key=lambda item: stocks.get(item.code, -1), reverse=True)
        return len(stocks) == len(by_code)

    def resolve(self, query: str, *, limit: int = 30, preorder: bool = False,
                include_all: bool = False) -> dict[str, Any]:
        self._ensure_enabled()
        keyword = text(query, "query", allow_empty=False)
        if type(limit) is not int or not 1 <= limit <= BATCH or type(preorder) is not bool or type(include_all) is not bool:
            raise ProviderRequestError("Expected limit 1–30 and boolean preorder/include_all")
        code = _standalone_c_number(keyword)
        pool, incomplete = self._resolution_pool(code or keyword, stock=not (preorder or code))
        exact = self._exact_candidates(keyword, pool)
        chosen = list(exact) if code or (exact and not include_all) else pool
        warnings = []
        if len({item.code for item in chosen}) < len(chosen):
            warnings.append({"code": "LCSC_DUPLICATE_CODE", "message": "上游返回重复 C 号，无法据此确认唯一商品。"})
        if incomplete or len(chosen) > limit:
            warnings.append({"code": "LCSC_RESOLVE_INCOMPLETE", "message": "候选未完整列出，请用 C 号确认型号。"})
        if not code and len(chosen) > 1 and not self._order_by_stock(chosen, keyword, preorder):
            warnings.append({"code": "LCSC_STOCK_INCOMPLETE", "message": "部分候选库存未知，已置于已知库存之后。"})
        output = [{field.name: getattr(item, field.name) for field in fields(ProductSummary)}
                  for item in chosen[:limit]]
        response = {"query": code or keyword, "exact_match": bool(exact), "candidates": output,
                    "capped": incomplete or len(chosen) > limit, "has_more": incomplete or len(chosen) > limit}
        if warnings:
            response["warnings"] = warnings
        return response

    def get_product_detail(self, query: str) -> ProductDetail:
        self._ensure_enabled()
        cached_code = _standalone_c_number(query)
        if cached_code:
            cached = self.cache.details.get(cached_code)
            if cached is not None:
                return cached
        return self._detail(self._resolve_search_product(query))

    def _detail(self, candidate: LCSCCandidate) -> ProductDetail:
        def load() -> ProductDetail:
            url = DETAIL_URL + quote(candidate.product_sign_id, safe="")
            payload = self._client.get_json(url)
            return _parse_detail(_business_result(payload, "product detail"), candidate)

        # A direct PDF can itself carry a short-lived signature. Such responses
        # may be shared by concurrent readers, but not reused for a later import.
        return self.cache.details.get_or_load(
            candidate.code, load, cache_if=lambda item: "?" not in (item.datasheet_url or "")
        )

    def get_price_stock(self, query: str) -> ProductPriceStock:
        self._ensure_enabled()
        cached_code = _standalone_c_number(query)
        if cached_code:
            cached = self.cache.price_stock.get(cached_code)
            if cached is not None:
                return cached
        candidate = self._resolve_search_product(query)
        return self.cache.price_stock.get_or_load(candidate.code, lambda: self._load_price_stock(candidate))

    def _load_price_stock(self, candidate: LCSCCandidate) -> ProductPriceStock:
        if not candidate.catalog_id:
            raise ProviderResponseError("LCSC price lookup requires a known catalogId")
        result = self._list_result({"catalog": candidate.catalog_id, "currPage": 1,
                                    "keyword": candidate.code, "pageSize": 10, "sort": 0, "stock": "false"})
        raw_products = _product_rows(result, "product/list")
        matches = [
            item for item in raw_products
            if _parse_list_product_code(item) == candidate.code
        ]
        if not matches:
            raise LCSCProductNotFoundError(f"LCSC product/list has no exact code {candidate.code}")
        if len(matches) > 1:
            raise ProviderResponseError(f"LCSC product/list returned duplicate exact code {candidate.code}")
        return _price_stock(matches[0], candidate)

    def list_attachments(self, query: str) -> tuple[LCSCAttachment, ...]:
        self._ensure_enabled()
        candidate = self._resolve_search_product(query)
        # Only complete lists and stable "no annex data" answers may be reused;
        # a transient failure would otherwise hide certificates for the whole TTL.
        stable = True

        def load() -> tuple[LCSCAttachment, ...]:
            nonlocal stable
            try:
                datasheet_url = self._detail(candidate).datasheet_url
            except _IncompleteDetail as exc:
                # Listing only requires a matching code and valid PDF path, not e.g. prices.
                datasheet_url = exc.datasheet_url
            safe_model = candidate.manufacturer_part_number.replace("/", "_").replace("\\", "_")
            direct_spec = (LCSCAttachment(
                url=datasheet_url, name=f"{candidate.code}_{safe_model}_规格书.pdf",
                kind="spec") if datasheet_url else None)

            item_url = f"{ITEM_PAGE_URL}{candidate.id}.html"
            annex_missing = False
            try:
                html = self._client.get_bytes(item_url, max_bytes=4 * 1024 * 1024)
                match = _PDF_DES_ID_RE.search(html)
                if match is None:
                    annex_missing = True
                    raise ProviderResponseError("Could not extract pdfDESProductId from LCSC item page")
                annex_number = match.group(1).decode("ascii")
                payload = self._client.get_json(
                    PDF_ATTACHMENTS_URL,
                    params={"productCode": candidate.code, "annexNumber": annex_number},
                )
                result = _business_result(payload, "PDF attachments")
                annexes = _parse_attachments(result, candidate.code)
            # Rate limits propagate: a spec-only list would make listed certificates look deleted.
            except (ProviderHTTPError, ProviderTransportError, ProviderResponseError) as exc:
                if direct_spec is not None:
                    stable = annex_missing or (isinstance(exc, ProviderHTTPError)
                                               and exc.status_code in (404, 410))
                    return (direct_spec,)
                raise
            if direct_spec is None:
                return annexes
            # Keep certification/material attachments while preferring the authoritative
            # detail.pdfUrl for the specification sheet, matching the existing Go CLI.
            return (direct_spec, *(item for item in annexes if item.kind != "spec"))

        return self._attachments.get_or_load(
            candidate.code, load,
            cache_if=lambda items: stable and all("?" not in item.url for item in items),
        )

    def download_attachment(self, url: str, max_bytes: int) -> bytes:
        """Download one approved-host attachment with a strict streaming size cap."""
        self._ensure_enabled()
        return self._client.get_bytes(url, max_bytes=max_bytes)

    def download_external_attachment(self, url: str, max_bytes: int) -> bytes:
        from . import manufacturer
        self._ensure_enabled()
        return manufacturer.download(url, max_bytes)

    @staticmethod
    def parse_c_number(value: str | None) -> str | None:
        return parse_c_number(value)

    def _resolve_search_product(self, query: str) -> LCSCCandidate:
        if not isinstance(query, str) or not query.strip():
            raise ProviderRequestError("Product lookup must be a non-empty C-number or MPN")
        code = _standalone_c_number(query)
        if code is not None:
            return self.cache.identities.get_or_load(code, lambda: self._lookup_product(code, by_code=True))
        return self._lookup_product(query.strip(), by_code=False)

    def _lookup_product(self, normalized: str, *, by_code: bool) -> LCSCCandidate:
        products, incomplete = self._resolution_pool(normalized, stock=False)
        exact = self._exact_candidates(normalized, products)
        if len(exact) > 1 or incomplete:
            raise LCSCProductAmbiguityError(normalized, exact, incomplete=incomplete and len(exact) <= 1)
        if not exact:
            raise LCSCProductNotFoundError(f"No exact LCSC product match for {normalized!r}")
        match = exact[0]
        if not by_code and sum(item.code == match.code for item in products) == 1:
            self.cache.identities.set(match.code, match)
        return match

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> LCSCProvider:
        return self

    def __exit__(self, exc_type: object, exc: object, traceback: object) -> None:
        self.close()


def _standalone_c_number(query: str) -> str | None:
    if not isinstance(query, str) or not _EXACT_C_NUMBER_RE.fullmatch(query.strip()):
        return None
    return query.strip().upper()


class _IncompleteDetail(ProviderResponseError):
    """The attachment fields were valid but this is not a cacheable product."""

    def __init__(self, message: str, datasheet_url: str | None):
        super().__init__(message)
        self.datasheet_url = datasheet_url


def _parse_detail(result: dict[str, Any], candidate: LCSCCandidate) -> ProductDetail:
    operation = "product detail"
    if _required_text(result, "code", operation).upper() != candidate.code:
        raise ProviderResponseError("LCSC product detail returned a different code")
    _check_identity(result, candidate, operation)
    pdf_path = _string_field(result, "pdfUrl", operation)
    datasheet_url = _atta_url(pdf_path) if pdf_path else None
    try:
        return _product_fields(result, candidate, datasheet_url)
    except ProviderResponseError as exc:
        raise _IncompleteDetail(str(exc), datasheet_url) from exc


def _product_fields(result: dict[str, Any], candidate: LCSCCandidate, datasheet_url: str | None) -> ProductDetail:
    operation = "product detail"
    code = candidate.code
    model = _string_field(result, "model", operation, required=True, allow_empty=False)
    name = _string_field(result, "name", operation, required=True)
    brand = _string_field(result, "brandName", operation, required=True)
    standard = _string_field(result, "standard", operation, required=True)
    catalog_id = _integer_field(result, "catalogId", operation, default=candidate.catalog_id, minimum=0)
    catalog_name = _string_field(result, "catalogName", operation, default=candidate.catalog_name)
    image = _string_field(result, "image", operation)

    raw_params = result.get("param", {})
    if raw_params is None:
        raw_params = {}
    if not isinstance(raw_params, dict):
        raise ProviderResponseError("LCSC product detail param must be an object")
    raw_stock = (_integer_field(result, "totalStockNumber", operation, minimum=0)
                 if result.get("totalStockNumber") is not None else None)
    stock_unit = _string_field(result, "stockUnit", operation)
    raw_prices = result.get("priceList", [])
    if raw_prices is None:
        raw_prices = []
    price_tiers = _price_tiers(raw_prices, operation)
    attributes: dict[str, Any] = {
        "catalog_id": catalog_id,
        "catalog_name": catalog_name,
        "image": image,
        "param": dict(raw_params),
        "total_stock_number": raw_stock,
        "stock_unit": stock_unit,
        "price_list": price_tiers,
    }
    # The mobile endpoint returns -1 when there is no purchase cap (e.g. C8734).
    attributes["maxBuyNumber"] = _integer_field(result, "maxBuyNumber", operation, minimum=-1)
    for key in ("minBuyNumber", "packageNumber", "splitRatio", "minWholeNumber"):
        attributes[key] = _integer_field(result, key, operation, minimum=0)
    attributes["packageUnit"] = _string_field(result, "packageUnit", operation)
    return ProductDetail(
        provider="lcsc",
        provider_product_id=code,
        manufacturer_part_number=model,
        manufacturer=brand,
        description=name,
        package=standard,
        product_url=candidate.product_url,
        datasheet_url=datasheet_url,
        attributes=attributes,
    )


def _parse_attachments(result: dict[str, Any], code: str) -> tuple[LCSCAttachment, ...]:
    raw_file_list = result.get("fileList", [])
    if raw_file_list is None:
        raw_file_list = []
    raw_types = result.get("fileTypeVOList", [])
    if raw_types is None:
        raw_types = []
    if not isinstance(raw_file_list, list):
        raise ProviderResponseError("LCSC PDF result.fileList must be a list")
    if not isinstance(raw_types, list):
        raise ProviderResponseError("LCSC PDF result.fileTypeVOList must be a list")

    attachments: list[LCSCAttachment] = []
    have_spec = False
    for item in raw_file_list:
        if not isinstance(item, dict):
            raise ProviderResponseError("LCSC PDF fileList entry must be an object")
        annex_url = _string_field(item, "annexUrl", "PDF attachments")
        if not annex_url:
            continue
        url_sign = _string_field(item, "urlSign", "PDF attachments")
        name = _string_field(item, "annexRealName", "PDF attachments")
        attachments.append(
            LCSCAttachment(url=_atta_url(annex_url, url_sign), name=name or None, kind="spec")
        )
        have_spec = True

    for file_type in raw_types:
        if not isinstance(file_type, dict):
            raise ProviderResponseError("LCSC PDF fileTypeVOList entry must be an object")
        kind_name = _string_field(file_type, "fileType", "PDF attachments")
        kind = "spec" if kind_name == "pdf_property" else "cert"
        details = file_type.get("detailVOList", [])
        if details is None:
            details = []
        if not isinstance(details, list):
            raise ProviderResponseError("LCSC PDF detailVOList must be a list")
        for item in details:
            if not isinstance(item, dict):
                raise ProviderResponseError("LCSC PDF detailVOList entry must be an object")
            file_url = _string_field(item, "fileUrl", "PDF attachments")
            if not file_url:
                continue
            if kind == "spec" and have_spec:
                continue
            url_sign = _string_field(item, "urlSign", "PDF attachments")
            name = _string_field(item, "fileName", "PDF attachments")
            attachments.append(
                LCSCAttachment(url=_atta_url(file_url, url_sign), name=name or None, kind=kind)
            )
            if kind == "spec":
                have_spec = True

    if not have_spec:
        pdf_link = _string_field(result, "pdfLink", "PDF attachments")
        if pdf_link:
            attachments.append(
                LCSCAttachment(
                    url=_external_url(pdf_link),
                    name=f"{code}_规格书_原厂链接.pdf",
                    kind="spec",
                    external=True,
                )
            )
    return tuple(attachments)
