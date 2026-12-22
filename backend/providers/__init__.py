"""Provider abstractions, generic data models, and the opt-in LCSC provider."""

from .base import (
    DocumentImporter,
    Provider,
    ProviderBusinessError,
    ProviderDisabledError,
    ProviderError,
    ProviderHTTPError,
    ProviderRateLimited,
    ProviderRedirectError,
    ProviderRequestError,
    ProviderResponseError,
    ProviderTransportError,
)
from .cache import ProviderCache, TTLCache
from .lcsc import LCSCProvider, parse_c_number
from .lcsc_client import ALLOWED_HOSTS, LCSCClient
from .models import (
    PriceTier,
    ProductAttachment,
    ProductDetail,
    ProductPriceStock,
    ProductSearchResults,
    ProductSummary,
)
from .registry import DEFAULT_LCSC_ENABLED, ProviderRegistry, create_default_registry

__all__ = [
    "ALLOWED_HOSTS",
    "DEFAULT_LCSC_ENABLED",
    "DocumentImporter",
    "LCSCClient",
    "LCSCProvider",
    "PriceTier",
    "ProductAttachment",
    "ProductDetail",
    "ProductPriceStock",
    "ProductSearchResults",
    "ProductSummary",
    "Provider",
    "ProviderBusinessError",
    "ProviderCache",
    "ProviderDisabledError",
    "ProviderError",
    "ProviderHTTPError",
    "ProviderRateLimited",
    "ProviderRedirectError",
    "ProviderRegistry",
    "ProviderRequestError",
    "ProviderResponseError",
    "ProviderTransportError",
    "TTLCache",
    "create_default_registry",
    "parse_c_number",
]
