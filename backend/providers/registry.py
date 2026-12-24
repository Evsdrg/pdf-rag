"""Explicit, opt-in registry for product data providers."""

from __future__ import annotations

import math
import os
from dataclasses import dataclass
from threading import RLock
from collections.abc import Callable
from typing import Iterable
from urllib.parse import urlsplit

from .base import Provider
from .lcsc import LCSCProvider
from .settings import lcsc_options, lcsc_public_budgets

DEFAULT_LCSC_ENABLED = False


class ProviderRegistry:
    """Thread-safe registry populated only by explicit registration calls."""

    def __init__(self, providers: Iterable[Provider] = ()) -> None:
        self._providers: dict[str, Provider] = {}
        self._lock = RLock()
        for provider in providers:
            self.register(provider)

    def register(self, provider: Provider, *, replace: bool = False) -> None:
        if not isinstance(provider, Provider):
            raise TypeError("provider must be a Provider instance")
        with self._lock:
            if provider.name in self._providers and not replace:
                raise ValueError(f"Provider {provider.name!r} is already registered")
            self._providers[provider.name] = provider

    def get(self, name: str, *, require_enabled: bool = True) -> Provider:
        with self._lock:
            try:
                provider = self._providers[name]
            except KeyError:
                raise KeyError(f"Provider {name!r} is not registered") from None
        if require_enabled and not provider.enabled:
            from .base import ProviderDisabledError

            raise ProviderDisabledError(f"Provider {name!r} is disabled")
        return provider

    def names(self) -> tuple[str, ...]:
        with self._lock:
            return tuple(self._providers)

    def enabled_names(self) -> tuple[str, ...]:
        with self._lock:
            return tuple(name for name, provider in self._providers.items() if provider.enabled)


def create_default_registry(
    *,
    lcsc_enabled: bool = DEFAULT_LCSC_ENABLED,
    **lcsc_options: object,
) -> ProviderRegistry:
    """Create the standard registry, explicitly registering LCSC as opt-in."""
    return ProviderRegistry([LCSCProvider(enabled=lcsc_enabled, **lcsc_options)])


@dataclass(frozen=True)
class ProviderSpec:
    """Explicitly approved built-in adapter and deployment-level configuration."""
    name: str
    enabled_setting: str
    factory: Callable[..., Provider]
    options: Callable[[], dict]
    public_budgets: Callable[[], list[dict]] | None = None
    # Explicit public plugin metadata. One specification per actual website
    # adapter; input sources and book collections are not executable plugins.
    display_name: str | None = None
    website: str | None = None
    description: str | None = None


BUILTIN_PROVIDERS = (
    ProviderSpec("lcsc", "LCSC_ENABLED", LCSCProvider, lcsc_options, lcsc_public_budgets,
                 display_name="立创商城", website="https://www.szlcsc.com/",
                 description="元器件商品检索、价格库存、附件获取与本地手册归档"),
)


def _enabled(spec: ProviderSpec, config) -> bool:
    current = getattr(config, spec.enabled_setting, None)
    if current is not None:
        return bool(current)
    # New provider specs can register a deployment env flag without modifying
    # the shared config module. Legacy config.LCSC_ENABLED remains authoritative.
    value = os.getenv(spec.enabled_setting, "").strip().lower()
    if value in ("1", "yes", "true", "on"):
        return True
    if value in ("", "0", "no", "false", "off"):
        return False
    raise ValueError(f"{spec.enabled_setting} must be a boolean")


def create_configured_registry(config) -> ProviderRegistry:
    # Existing config.LCSC_ENABLED override semantics are retained. New built-ins
    # add specs here, not conditionals in archive/import/search caller layers.
    return ProviderRegistry(spec.factory(enabled=_enabled(spec, config),
                                         **spec.options()) for spec in BUILTIN_PROVIDERS)


def validate_deployment_options(config=None) -> None:
    """Validate at startup without constructing clients or contacting sources."""
    for spec in BUILTIN_PROVIDERS:
        _enabled(spec, config)
        spec.options()


def deployment_budgets(config) -> list[dict]:
    """Opt-in safe public numeric metadata, not arbitrary constructor options."""
    return [{"name": spec.name, "enabled": _enabled(spec, config),
             "enabled_setting": spec.enabled_setting,
             "budgets": spec.public_budgets() if spec.public_budgets else []}
            for spec in BUILTIN_PROVIDERS]


def public_plugin_metadata(name: str) -> dict:
    """Return only deliberately registered public metadata; no arbitrary options.

    A runtime-registered provider without a built-in spec is still a real
    plugin, but no website or deployment setting is inferred from its ID.
    """
    for spec in BUILTIN_PROVIDERS:
        if spec.name == name:
            # Public metadata must be an HTTPS site URL without credentials,
            # a signed query or a fragment; not a source request URL.
            website = None
            if spec.website:
                try:
                    url = urlsplit(spec.website)
                    if url.scheme == "https" and url.hostname and not (
                        url.username is not None or url.password is not None or url.query or url.fragment
                    ):
                        website = spec.website
                except ValueError:
                    pass
            # Project exactly the advertised numeric fields. Do not copy
            # unexpected metadata from a provider's public-budget callback.
            budgets = []
            for row in spec.public_budgets() if spec.public_budgets else []:
                fields = ("value", "default", "lo", "hi")
                if (isinstance(row.get("key"), str)
                        and all(type(row.get(key)) in (float, int) and math.isfinite(row[key]) for key in fields)):
                    budgets.append({"key": row["key"], **{key: row[key] for key in fields}})
            return {"display_name": spec.display_name or name, "website": website,
                    "description": spec.description, "enabled_setting": spec.enabled_setting,
                    "budgets": budgets}
    return {"display_name": name, "website": None, "description": None,
            "enabled_setting": None, "budgets": []}
