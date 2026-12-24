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
class ArchiveDocumentImporter(Protocol):
    """Operations shared by any adapter that can import a listed attachment."""

    def get_product_detail(self, query: str) -> ProductDetail: ...
    def list_attachments(self, query: str) -> tuple[ProductAttachment, ...]: ...
    def download_attachment(self, url: str, max_bytes: int) -> bytes: ...


@runtime_checkable
class DocumentImporter(ArchiveDocumentImporter, Protocol):
    """Older fixed-layout adapters must additionally supply safe local paths."""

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
    supports_archive = False

    @property
    def capabilities(self) -> tuple[str, ...]:
        """Describe implemented operations independently of online enablement."""
        methods = (("search", "search"), ("product", "get_product_detail"),
                   ("price_stock", "get_price_stock"), ("attachments", "list_attachments"),
                   ("download", "download_attachment"))
        # A default deny URL policy is not download/import capability. The
        # adapter must deliberately supply its validation hook.
        validate = getattr(self, "validate_attachment_url", None)
        validated = callable(validate) and getattr(validate, "__func__", None) is not Provider.validate_attachment_url
        names = [name for name, method in methods if callable(getattr(self, method, None))
                 and (name != "download" or validated)]
        archive = validated and self.supports_archive and isinstance(self, ArchiveDocumentImporter)
        if archive or (validated and isinstance(self, DocumentImporter)):
            names.append("import")
        if self.supports_sync:
            names.append("sync")
        for name, method in (("catalogs", "catalogs"), ("filter", "filter_products")):
            if callable(getattr(self, method, None)):
                names.append(name)
        if archive:
            names.append("archive")
        return tuple(names)

    def validate_attachment_url(self, url: str, *, external: bool = False) -> None:
        """Adapters must explicitly own validation and redirect/DNS safety."""
        raise ProviderRequestError("Provider has no attachment URL validation policy")

    def archive_metadata(self, detail: dict) -> dict:
        """Translate provider-specific metadata into the generic archive contract."""
        return {"model": str(detail.get("manufacturer_part_number") or ""),
                "manufacturer": str(detail.get("manufacturer") or "").strip(),
                "catalog_id": 0, "catalog_name": ""}

    def archive_class_levels(self, levels: tuple[str, ...]) -> tuple[str, str]:
        return (levels[0], levels[-1] if len(levels) > 1 else "") if levels else ("", "")

    def legacy_archive_paths(self, product_id: str, model: str, sha256: str,
                             catalog_name: str, kind: str) -> tuple[str, ...]:
        """Only historical paths authorized by this adapter; never write there."""
        return ()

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
