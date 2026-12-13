"""LCSC mobile catalog provider backed by the verified read-only API."""

from __future__ import annotations

import re
import time
from collections.abc import Mapping
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any, Callable
from urllib.parse import quote

import httpx

from .base import Provider, ProviderBusinessError, ProviderError, ProviderRequestError, ProviderResponseError
from .cache import ProviderCache
from .lcsc_client import LCSCClient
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
PRICE_STOCK_URL = "https://list.szlcsc.com/phone/p/product/list"
PDF_ATTACHMENTS_URL = "https://so.szlcsc.com/product/showProductPDFAndPCB"
ITEM_PAGE_URL = "https://item.szlcsc.com/"
ATTACHMENT_HOST = "https://atta.szlcsc.com"

_C_NUMBER_RE = re.compile(r"(?<![A-Z0-9])C\d+(?![A-Z0-9])", re.IGNORECASE)
_EXACT_C_NUMBER_RE = re.compile(r"C\d+", re.IGNORECASE)
_PDF_DES_ID_RE = re.compile(rb'pdfDESProductId"\s*:\s*"([A-Fa-f0-9]+)"')


@dataclass(frozen=True, slots=True)
class LCSCCandidate(ProductSummary):
    """Generic search candidate with LCSC identifiers needed for follow-up calls."""

    id: int = 0
    product_sign_id: str = ""
    catalog_id: int = 0
    catalog_name: str = ""

    @property
    def code(self) -> str:
        return self.provider_product_id


@dataclass(frozen=True, slots=True)
class LCSCPriceTier(PriceTier):
    """Price tier retaining LCSC's endNumber; -1 means no upper limit."""

    end_number: int = -1


@dataclass(frozen=True, slots=True)
class LCSCAttachment(ProductAttachment):
    external: bool = False


class LCSCProductAmbiguityError(ProviderRequestError):
    code = "PROVIDER_AMBIGUOUS"

    def __init__(self, query: str, candidates: tuple[LCSCCandidate, ...]):
        self.query = query
        self.candidates = candidates
        labels = ", ".join(f"{item.code} ({item.manufacturer_part_number})" for item in candidates)
        super().__init__(f"LCSC query {query!r} has multiple exact matches: {labels}")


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
    )


def _parse_list_product_code(obj: Any) -> str:
    if not isinstance(obj, dict):
        raise ProviderResponseError("LCSC product/list productList entry must be an object")
    code = _required_text(obj, "code", "product/list").upper()
    if not _EXACT_C_NUMBER_RE.fullmatch(code):
        raise ProviderResponseError("LCSC product/list code must be a C-number")
    return code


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
        cache: ProviderCache | None = None,
        detail_cache_ttl_seconds: float = 1800.0,
        price_stock_cache_ttl_seconds: float = 300.0,
        cache_max_entries: int = 512,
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
                sleep=sleep,
            )
        if cache is not None and clock is not None:
            raise ValueError("clock is only accepted when constructing the cache")
        cache_options: dict[str, Any] = {
            "detail_ttl_seconds": detail_cache_ttl_seconds,
            "price_stock_ttl_seconds": price_stock_cache_ttl_seconds,
            "max_entries": cache_max_entries,
        }
        if clock is not None:
            cache_options["clock"] = clock
        self.cache = cache if cache is not None else ProviderCache(**cache_options)

    def search(
        self,
        query: str,
        *,
        limit: int = 20,
        page: int = 1,
        sort: int = 0,
        stock: bool = False,
    ) -> ProductSearchResults:
        products = self._search_products(query, limit=limit, page=page, sort=sort, stock=stock)
        return ProductSearchResults(
            query=query.strip(),
            candidates=products,
        )

    def _search_products(
        self,
        query: str,
        *,
        limit: int,
        page: int,
        sort: int,
        stock: bool,
    ) -> tuple[LCSCCandidate, ...]:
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
        raw_products = result.get("productList")
        if not isinstance(raw_products, list):
            raise ProviderResponseError("LCSC search result.productList must be a list")
        return tuple(_parse_search_candidate(item) for item in raw_products)

    def get_product_detail(self, query: str) -> ProductDetail:
        self._ensure_enabled()
        cached_code = _standalone_c_number(query)
        if cached_code:
            cached = self.cache.details.get(cached_code)
            if cached is not None:
                return cached
        candidate = self._resolve_search_product(query)
        cached = self.cache.details.get(candidate.code)
        if cached is not None:
            return cached
        detail_url = DETAIL_URL + quote(candidate.product_sign_id, safe="")
        payload = self._client.get_json(detail_url)
        result = _business_result(payload, "product detail")
        detail = _parse_detail(result, candidate)
        self.cache.details.set(candidate.code, detail)
        return detail

    def get_price_stock(self, query: str) -> ProductPriceStock:
        self._ensure_enabled()
        cached_code = _standalone_c_number(query)
        if cached_code:
            cached = self.cache.price_stock.get(cached_code)
            if cached is not None:
                return cached
        candidate = self._resolve_search_product(query)
        cached = self.cache.price_stock.get(candidate.code)
        if cached is not None:
            return cached
        payload = self._client.get_json(
            PRICE_STOCK_URL,
            params={
                "catalog": candidate.catalog_id,
                "currPage": 1,
                "keyword": candidate.code,
                "pageSize": 10,
                "sort": 0,
                "stock": "false",
            },
        )
        result = _business_result(payload, "product/list")
        raw_products = result.get("productList")
        if not isinstance(raw_products, list):
            raise ProviderResponseError("LCSC product/list result.productList must be a list")
        matches = [
            item for item in raw_products
            if _parse_list_product_code(item) == candidate.code
        ]
        if not matches:
            raise LCSCProductNotFoundError(f"LCSC product/list has no exact code {candidate.code}")
        if len(matches) > 1:
            raise ProviderResponseError(f"LCSC product/list returned duplicate exact code {candidate.code}")
        product = matches[0]
        stock_quantity = _integer_field(
            product, "totalStockNumber", "product/list", required=True, minimum=0
        )
        tiers = _price_tiers(product.get("priceList"), "product/list")
        price_stock = ProductPriceStock(
            provider="lcsc",
            provider_product_id=candidate.code,
            currency="CNY",
            stock_quantity=stock_quantity,
            price_tiers=tiers,
        )
        self.cache.price_stock.set(candidate.code, price_stock)
        return price_stock

    def list_attachments(self, query: str) -> tuple[LCSCAttachment, ...]:
        self._ensure_enabled()
        candidate = self._resolve_search_product(query)
        detail_payload = self._client.get_json(
            DETAIL_URL + quote(candidate.product_sign_id, safe="")
        )
        detail_result = _business_result(detail_payload, "product detail")
        if _required_text(detail_result, "code", "product detail").upper() != candidate.code:
            raise ProviderResponseError("LCSC product detail returned a different code")
        pdf_path = _string_field(detail_result, "pdfUrl", "product detail")
        direct_spec = (LCSCAttachment(
            url=_atta_url(pdf_path), name=f"{candidate.code}_{candidate.manufacturer_part_number}_规格书.pdf",
            kind="spec") if pdf_path else None)

        item_url = f"{ITEM_PAGE_URL}{candidate.id}.html"
        try:
            html = self._client.get_bytes(item_url, max_bytes=4 * 1024 * 1024)
            match = _PDF_DES_ID_RE.search(html)
            if match is None:
                raise ProviderResponseError("Could not extract pdfDESProductId from LCSC item page")
            annex_number = match.group(1).decode("ascii")
            payload = self._client.get_json(
                PDF_ATTACHMENTS_URL,
                params={"productCode": candidate.code, "annexNumber": annex_number},
            )
            result = _business_result(payload, "PDF attachments")
            annexes = _parse_attachments(result, candidate.code)
        except ProviderError:
            if direct_spec is not None:
                return (direct_spec,)
            raise
        if direct_spec is None:
            return annexes
        # Keep certification/material attachments while preferring the authoritative
        # detail.pdfUrl for the specification sheet, matching the existing Go CLI.
        return (direct_spec, *(item for item in annexes if item.kind != "spec"))

    def download_attachment(self, url: str, max_bytes: int) -> bytes:
        """Download one approved-host attachment with a strict streaming size cap."""
        self._ensure_enabled()
        return self._client.get_bytes(url, max_bytes=max_bytes)

    @staticmethod
    def parse_c_number(value: str | None) -> str | None:
        return parse_c_number(value)

    def _resolve_search_product(self, query: str) -> LCSCCandidate:
        if not isinstance(query, str) or not query.strip():
            raise ProviderRequestError("Product lookup must be a non-empty C-number or MPN")
        normalized = query.strip()
        products = self._search_products(normalized, limit=10, page=1, sort=0, stock=False)
        c_number = _standalone_c_number(normalized)
        if c_number is not None:
            exact = tuple(item for item in products if item.code.casefold() == c_number.casefold())
        else:
            folded = normalized.casefold()
            exact = tuple(
                item for item in products
                if item.manufacturer_part_number is not None
                and item.manufacturer_part_number.strip().casefold() == folded
            )
        if not exact:
            raise LCSCProductNotFoundError(f"No exact LCSC product match for {normalized!r}")
        if len(exact) > 1:
            raise LCSCProductAmbiguityError(normalized, exact)
        return exact[0]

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


def _parse_detail(result: dict[str, Any], candidate: LCSCCandidate) -> ProductDetail:
    operation = "product detail"
    code = _required_text(result, "code", operation).upper()
    if code != candidate.code:
        raise ProviderResponseError("LCSC product detail returned a different code")
    model = _string_field(result, "model", operation, required=True, allow_empty=False)
    name = _string_field(result, "name", operation, required=True)
    brand = _string_field(result, "brandName", operation, required=True)
    standard = _string_field(result, "standard", operation, required=True)
    catalog_id = _integer_field(result, "catalogId", operation, default=candidate.catalog_id, minimum=0)
    catalog_name = _string_field(result, "catalogName", operation, default=candidate.catalog_name)
    image = _string_field(result, "image", operation)
    pdf_path = _string_field(result, "pdfUrl", operation)
    datasheet_url = _atta_url(pdf_path) if pdf_path else None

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
