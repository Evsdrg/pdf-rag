"""Provider service facade shared by REST, MCP, and the Web application."""
from __future__ import annotations

import logging
from collections import Counter
from dataclasses import asdict, is_dataclass
from decimal import Decimal
from hashlib import sha256
from inspect import signature
from threading import RLock
from typing import Any
from urllib.parse import urlsplit

from . import config, library, provider_bindings
from .providers.registry import (create_configured_registry, deployment_budgets,
                                 public_plugin_metadata, validate_deployment_options)
from .providers import ProviderError, ProviderRateLimited, ProviderRegistry

validate_deployment_options(config)

log = logging.getLogger("pdfrag.providers")
_LOCK = RLock()
_REGISTRY: ProviderRegistry | None = None
_ACTIVE: Counter[ProviderRegistry] = Counter()
_REMOTE_ERRORS = {"PROVIDER_TRANSPORT_ERROR", "PROVIDER_HTTP_ERROR", "PROVIDER_BUSINESS_ERROR",
                  "PROVIDER_RESPONSE_INVALID", "PROVIDER_RATE_LIMITED"}


class ProviderUnavailable(library.LibraryError):
    """上游要求暂缓；调用方应等待后原样重试，而不是修改参数。"""
    status = 503


def _registry() -> ProviderRegistry:
    global _REGISTRY
    with _LOCK:
        if _REGISTRY is None:
            _REGISTRY = create_configured_registry(config)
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
        if method == "search" and "page" in kwargs:
            # 可选分页协议不能从其他能力（如 filter）的存在推断。
            try:
                signature(fn).bind(*args, **kwargs)
            except TypeError:
                raise library.LibraryError("该来源不支持分页或排序选项",
                                           code="PROVIDER_CAPABILITY_UNAVAILABLE") from None
        return fn(*args, **kwargs)
    except ProviderRateLimited as exc:
        raise ProviderUnavailable(f"数据源触发限流，请约 {exc.retry_after} 秒后重试", code=exc.code,
                                  details={"provider": provider_name,
                                           "retry_after": exc.retry_after}) from exc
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


def list_plugins() -> dict:
    """Describe the actual provider registry; no library, network, or model work."""
    return {"plugins": [{**source, **public_plugin_metadata(source["name"])}
                        for source in list_providers()["providers"]]}


def deployment_summary() -> list[dict]:
    return deployment_budgets(config)


def has_capability(provider: str, capability: str) -> bool:
    with _LOCK:
        registry = _registry()
        try:
            return capability in registry.get(provider, require_enabled=False).capabilities
        except KeyError:
            return False


def validate_attachment_url(provider: str, url: str, *, external: bool = False) -> None:
    _invoke(provider, "validate_attachment_url", url, external=external, require_enabled=False)


def archive_metadata(provider: str, detail: dict) -> dict:
    return _invoke(provider, "archive_metadata", detail, require_enabled=False)


def archive_class_levels(provider: str, levels: tuple[str, ...]) -> tuple[str, str]:
    return _invoke(provider, "archive_class_levels", levels, require_enabled=False)


def legacy_archive_paths(provider: str, product_id: str, model: str, sha256: str,
                         catalog_name: str, kind: str) -> tuple[str, ...]:
    return _invoke(provider, "legacy_archive_paths", product_id, model, sha256,
                   catalog_name, kind, require_enabled=False)


def validate_product_id(provider: str, product_id: str) -> str:
    """Return an exact canonical ID without enabling or querying the upstream."""
    return _invoke(provider, "validate_product_id", product_id, require_enabled=False)


def import_paths(provider: str, product_id: str, model: str, sha256: str) -> tuple[str, str]:
    """Local adapter paths; for LCSC these are legacy candidates for content reuse only."""
    return _invoke(provider, "import_paths", product_id, model, sha256, require_enabled=False)


def search(provider: str, query: str, limit: int = 20, *, page: int = 1, sort: int = 0,
           stock: bool = False, resolve: bool = False) -> dict:
    if resolve:
        try:
            # 解析型号时保留无货候选，不能仅凭当前有货的 SKU 断言唯一。
            return _json(_invoke(provider, "resolve", query, limit=limit, preorder=True))
        except library.LibraryError as exc:
            if exc.code != "PROVIDER_CAPABILITY_UNAVAILABLE":
                raise
    # 旧适配器仍可只实现最小的 search(query, limit=...) 接口。
    options = {}
    if (page, sort, stock) != (1, 0, False):
        options = {"page": page, "sort": sort, "stock": stock}
    return _json(_invoke(provider, "search", query, limit=limit, **options))


def catalogs(provider: str, match: str, leaf: bool) -> list[dict]:
    return _json(_invoke(provider, "catalogs", match=match, leaf=leaf))["catalogs"]


def catalog_paths(provider: str, catalog_ids: set[int]) -> dict[int, tuple[str, ...]]:
    return _invoke(provider, 'catalog_paths', catalog_ids)


def catalog_levels(provider: str, catalog_id: int) -> tuple[str, ...]:
    return _invoke(provider, 'catalog_levels', catalog_id)


def filter_products(provider: str, **filters) -> dict:
    return _json(_invoke(provider, "filter_products", **filters))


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
        # A manufacturer's download endpoint may select the document by query alone.
        if row.get("external") and url.query:
            stable += "\0" + url.query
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
    try:
        pending = provider_bindings.pending_files() if index else set()
    except (OSError, ValueError):
        pending = None
        result.setdefault("warnings", []).append({"code": "PENDING_UNAVAILABLE",
                                                  "message": "入库待补清单不可读，无法确认入库完成"})
    available = set()
    for row in bound:
        path, indexed = provider_bindings.locate(row, index)
        local.append({**row, "file": path or row["file"], "exists": path is not None,
                      "indexed": indexed and pending is not None and path not in pending})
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


def download_attachment(provider: str, url: str, max_bytes: int, *, external: bool = False) -> bytes:
    validate_attachment_url(provider, url, external=external)
    method = "download_external_attachment" if external else "download_attachment"
    return _invoke(provider, method, url, max_bytes=max_bytes)


def product_documents(provider: str, product_id: str) -> list[dict]:
    return provider_bindings.list_bindings(provider=provider, external_id=validate_product_id(provider, product_id))
