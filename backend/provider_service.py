"""Provider service facade shared by REST, MCP, and the Web application."""
from __future__ import annotations

import logging
from collections import Counter
from dataclasses import asdict, is_dataclass
from decimal import Decimal
from hashlib import sha256
from threading import RLock
from typing import Any
from urllib.parse import urlsplit

from . import config, library, provider_bindings
from .providers import ProviderError, ProviderRegistry, create_default_registry

log = logging.getLogger("pdfrag.providers")
_LOCK = RLock()
_REGISTRY: ProviderRegistry | None = None
_ACTIVE: Counter[ProviderRegistry] = Counter()
_REMOTE_ERRORS = {"PROVIDER_TRANSPORT_ERROR", "PROVIDER_HTTP_ERROR", "PROVIDER_BUSINESS_ERROR",
                  "PROVIDER_RESPONSE_INVALID"}


def _registry() -> ProviderRegistry:
    global _REGISTRY
    with _LOCK:
        if _REGISTRY is None:
            _REGISTRY = create_default_registry(lcsc_enabled=bool(config.LCSC_ENABLED))
        return _REGISTRY


def reset() -> None:
    """Detach the registry now; the last in-flight request closes its clients."""
    global _REGISTRY
    with _LOCK:
        current, _REGISTRY = _REGISTRY, None
        if current is None or _ACTIVE[current]:
            return
    _close(current)


def _close(registry: ProviderRegistry) -> None:
    for name in registry.names():
        try:
            close = getattr(registry.get(name, require_enabled=False), "close", None)
            if callable(close):
                close()
        except Exception:
            log.exception("关闭数据源客户端失败: %s", name)


def _json(value: Any) -> Any:
    if is_dataclass(value):
        return _json(asdict(value))
    if isinstance(value, dict):
        return {str(key): _json(item) for key, item in value.items()}
    if isinstance(value, (tuple, list)):
        return [_json(item) for item in value]
    if isinstance(value, Decimal):
        return str(value)
    return value


def _invoke(provider_name: str, method: str, *args, require_enabled: bool = True, **kwargs):
    with _LOCK:
        registry = _registry()
        _ACTIVE[registry] += 1
    try:
        try:
            provider = registry.get(provider_name, require_enabled=require_enabled)
        except KeyError as exc:
            raise library.LibraryError("数据源未注册", code="PROVIDER_NOT_FOUND",
                                       details={"provider": provider_name}) from exc
        fn = getattr(provider, method, None)
        if not callable(fn):
            raise library.LibraryError("数据源不支持该操作", code="PROVIDER_CAPABILITY_UNAVAILABLE",
                                       details={"provider": provider_name, "capability": method})
        return fn(*args, **kwargs)
    except ProviderError as exc:
        details = {"provider": provider_name}
        candidates = getattr(exc, "candidates", None)
        if candidates is not None:
            details["candidates"] = _json(candidates)
            details["query"] = getattr(exc, "query", "")
        raise library.LibraryError(str(exc), code=exc.code, details=details) from exc
    finally:
        with _LOCK:
            _ACTIVE[registry] -= 1
            if not _ACTIVE[registry]:
                del _ACTIVE[registry]
            close = registry is not _REGISTRY and registry not in _ACTIVE
        if close:
            _close(registry)


def list_providers() -> dict:
    registry = _registry()
    providers = []
    for name in registry.names():
        source = registry.get(name, require_enabled=False)
        providers.append({"name": name, "enabled": source.enabled,
                          "capabilities": list(source.capabilities)})
    return {"providers": providers}


def validate_product_id(provider: str, product_id: str) -> str:
    """Return an exact canonical ID without enabling or querying the upstream."""
    return _invoke(provider, "validate_product_id", product_id, require_enabled=False)


def import_paths(provider: str, product_id: str, model: str, sha256: str) -> tuple[str, str]:
    """Compute the preferred and collision-safe library paths; never fetch or write."""
    return _invoke(provider, "import_paths", product_id, model, sha256, require_enabled=False)


def search(provider: str, query: str, limit: int = 20) -> dict:
    value = _invoke(provider, "search", query, limit=limit)
    return _json(value)


def product(provider: str, product_id: str, *, include_price: bool = True) -> dict:
    detail = _json(_invoke(provider, "get_product_detail", product_id))
    result = {"detail": detail, "price_stock": None}
    if not include_price:
        return result
    try:
        result["price_stock"] = _json(_invoke(provider, "get_price_stock", detail["provider_product_id"]))
    except library.LibraryError as exc:
        if exc.code == "PROVIDER_CAPABILITY_UNAVAILABLE":
            return result
        if exc.code not in _REMOTE_ERRORS and exc.code != "PROVIDER_PRODUCT_NOT_FOUND":
            raise
        result["warnings"] = [{"code": exc.code, "message": "当前价格与库存不可用，商品详情仍可查看"}]
    return result


def exact_product_id(provider: str, product_id: str) -> str | None:
    return _invoke(provider, "exact_product_id", product_id, require_enabled=False)


def attachments(provider: str, product_id: str) -> dict:
    product_id = exact_product_id(provider, product_id) or product_id.strip()
    items = _invoke(provider, "list_attachments", product_id)
    result = []
    seen = set()
    for index, item in enumerate(items):
        row = _json(item)
        url = urlsplit(row["url"])
        # Display names and signed query strings change even when the document does not.
        stable = "\0".join((provider, product_id, str(row.get("kind") or ""),
                            url.netloc.lower(), url.path))
        document_id = sha256(stable.encode("utf-8")).hexdigest()
        if document_id in seen:
            continue
        seen.add(document_id)
        row.update(document_id=document_id, provider_index=index)
        result.append(row)
    return {"provider": provider, "product_id": product_id, "attachments": result}


def documents(provider: str, product_id: str, *, local_only: bool = False) -> dict:
    """Local bindings are keyed by an exact provider ID, never a search term."""
    exact = (validate_product_id(provider, product_id) if local_only
             else exact_product_id(provider, product_id))
    result = {"provider": provider, "product_id": exact or product_id.strip(), "attachments": []}
    if not local_only:
        try:
            result.update(attachments(provider, product_id))
        except library.LibraryError as exc:
            if not exact or exc.code not in _REMOTE_ERRORS:
                raise
            result["warnings"] = [{"code": exc.code, "message": "上游附件暂不可用，仅显示本地关联"}]
    local = []
    result["local_documents"] = local
    try:
        bound = provider_bindings.list_bindings(provider=provider, external_id=exact) if exact else []
    except (OSError, ValueError):
        result.setdefault("warnings", []).append({"code": "BINDINGS_UNAVAILABLE",
                                                  "message": "本地商品关联不可读，请检查 source_bindings.json"})
        return result
    # Most products have never been imported: no reason to open the index for those.
    index = provider_bindings.indexed_pdfs() if bound else {}
    available = set()
    for row in bound:
        path, indexed = provider_bindings.locate(row, index)
        local.append({**row, "file": path or row["file"], "exists": path is not None,
                      "indexed": indexed})
        if path:
            available.add(row["document_id"])
    for row in result["attachments"]:
        row["already_imported"] = row["document_id"] in available
    return result


def attachment_by_id(provider: str, product_id: str, document_id: str):
    listing = attachments(provider, product_id)["attachments"]
    for item in listing:
        if item["document_id"] == document_id:
            return item
    raise library.NotFound("数据源附件已不存在", details={"document_id": document_id})


def download_attachment(provider: str, url: str, max_bytes: int) -> bytes:
    return _invoke(provider, "download_attachment", url, max_bytes=max_bytes)


def product_documents(provider: str, product_id: str) -> list[dict]:
    return provider_bindings.list_bindings(provider=provider, external_id=validate_product_id(provider, product_id))
