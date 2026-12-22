"""Base types and explicit errors shared by product providers."""

from __future__ import annotations

import math
import re
from pathlib import Path
from typing import Protocol, runtime_checkable

from .models import ProductAttachment, ProductDetail


def safe_external_name(value: str, fallback: str) -> str:
    """Keep a PDF basename within 180 UTF-8 bytes, including the extension."""
    cleaned = re.sub(r'[\x00-\x1f\\/:*?"<>|]+', "_", Path(value).name).strip(" ._") or fallback
    stem = cleaned[:-4] if cleaned.lower().endswith(".pdf") else cleaned
    stem = stem.encode("utf-8")[:176].decode("utf-8", errors="ignore").rstrip(" ._")
    return f"{stem or 'manual'}.pdf"


@runtime_checkable
class DocumentImporter(Protocol):
    """Optional adapter operations needed to import a provider-listed attachment."""

    def get_product_detail(self, query: str) -> ProductDetail: ...
    def list_attachments(self, query: str) -> tuple[ProductAttachment, ...]: ...
    def download_attachment(self, url: str, max_bytes: int) -> bytes: ...
    def import_paths(self, product_id: str, model: str, sha256: str) -> tuple[str, str]: ...


class ProviderError(RuntimeError):
    code = "PROVIDER_ERROR"


class ProviderDisabledError(ProviderError):
    code = "PROVIDER_DISABLED"


class ProviderRequestError(ProviderError):
    code = "PROVIDER_REQUEST_INVALID"


class ProviderRedirectError(ProviderError):
    code = "PROVIDER_REDIRECT_REJECTED"


class ProviderTransportError(ProviderError):
    code = "PROVIDER_TRANSPORT_ERROR"


class ProviderHTTPError(ProviderError):
    code = "PROVIDER_HTTP_ERROR"

    def __init__(self, status_code: int, url: str):
        self.status_code = status_code
        self.url = url
        super().__init__(f"Provider returned HTTP {status_code} for {url}")


class ProviderRateLimited(ProviderError):
    """The upstream asked callers to back off; retry after ``retry_after`` whole seconds."""

    code = "PROVIDER_RATE_LIMITED"

    def __init__(self, retry_after: float):
        self.retry_after = max(1, math.ceil(retry_after))
        super().__init__(f"Provider asked to retry after {self.retry_after} s")


class ProviderResponseError(ProviderError):
    code = "PROVIDER_RESPONSE_INVALID"


class ProviderBusinessError(ProviderResponseError):
    code = "PROVIDER_BUSINESS_ERROR"


class Provider:
    """Small base class; concrete providers own their enablement policy."""

    def __init__(self, name: str, *, enabled: bool = False) -> None:
        if not name or not isinstance(name, str):
            raise ValueError("provider name must be a non-empty string")
        if not isinstance(enabled, bool):
            raise TypeError("enabled must be a bool")
        self._name = name
        self._enabled = enabled

    @property
    def name(self) -> str:
        return self._name

    @property
    def enabled(self) -> bool:
        return self._enabled

    supports_sync = False

    @property
    def capabilities(self) -> tuple[str, ...]:
        """Describe implemented operations independently of online enablement."""
        methods = (("search", "search"), ("product", "get_product_detail"),
                   ("price_stock", "get_price_stock"), ("attachments", "list_attachments"),
                   ("download", "download_attachment"))
        names = [name for name, method in methods if callable(getattr(self, method, None))]
        if isinstance(self, DocumentImporter):
            names.append("import")
        if self.supports_sync:
            names.append("sync")
        for name, method in (("catalogs", "catalogs"), ("filter", "filter_products")):
            if callable(getattr(self, method, None)):
                names.append(name)
        return tuple(names)

    def exact_product_id(self, query: str) -> str | None:
        """Normalize an opaque ID locally; adapters may return None for search terms."""
        if not isinstance(query, str) or not query.strip():
            raise ProviderRequestError("Product ID must be a non-empty string")
        return query.strip()

    def validate_product_id(self, product_id: str) -> str:
        value = self.exact_product_id(product_id)
        if not value:
            raise ProviderRequestError(f"Expected an exact {self.name} product ID")
        return value

    def _ensure_enabled(self) -> None:
        if not self.enabled:
            raise ProviderDisabledError(f"Provider {self.name!r} is disabled")
