"""Bounded deployment-only provider budgets. URL allowlists and hard safety caps stay in code."""
from __future__ import annotations

import math
import os
from collections.abc import Mapping

# key, constructor argument, conversion, default, minimum, maximum
LCSC_SETTINGS = (
    ("LCSC_TIMEOUT_SECONDS", "timeout", float, 8.0, 1.0, 120.0),
    ("LCSC_RETRIES", "retries", int, 2, 0, 5),
    ("LCSC_BACKOFF_SECONDS", "backoff_seconds", float, 0.2, 0.0, 5.0),
    ("LCSC_COOLDOWN_SECONDS", "cooldown_seconds", float, 20.0, 1.0, 300.0),
    ("LCSC_MAX_CONCURRENCY", "max_concurrency", int, 3, 1, 8),
    ("LCSC_IDENTITY_CACHE_TTL_SECONDS", "identity_cache_ttl_seconds", float, 300.0, 0.0, 3600.0),
    ("LCSC_DETAIL_CACHE_TTL_SECONDS", "detail_cache_ttl_seconds", float, 1800.0, 0.0, 86400.0),
    ("LCSC_PRICE_STOCK_CACHE_TTL_SECONDS", "price_stock_cache_ttl_seconds", float, 300.0, 0.0, 3600.0),
    ("LCSC_ATTACHMENT_CACHE_TTL_SECONDS", "attachment_cache_ttl_seconds", float, 120.0, 0.0, 1800.0),
    ("LCSC_CACHE_MAX_ENTRIES", "cache_max_entries", int, 512, 1, 4096),
)


def lcsc_options(environment: Mapping[str, str] | None = None) -> dict:
    env = os.environ if environment is None else environment
    result = {}
    for key, argument, convert, default, lo, hi in LCSC_SETTINGS:
        value = env.get(key)
        try:
            value = default if value is None or not value.strip() else convert(value)
        except (ValueError, TypeError, OverflowError):
            raise ValueError(f"{key} must be in [{lo}, {hi}]") from None
        if not math.isfinite(value) or not lo <= value <= hi:
            raise ValueError(f"{key} must be in [{lo}, {hi}]")
        result[argument] = value
    return result


def lcsc_public_budgets() -> list[dict]:
    """Explicit numeric-only disclosure of safe deployment budgets."""
    values = lcsc_options()
    return [{"key": key, "value": values[arg], "default": default, "lo": lo, "hi": hi}
            for key, arg, _convert, default, lo, hi in LCSC_SETTINGS]
