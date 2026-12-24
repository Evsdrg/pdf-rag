"""Explicit, opt-in registry for product data providers."""

from __future__ import annotations

from dataclasses import dataclass
from threading import RLock
from collections.abc import Callable
from typing import Iterable

from .base import Provider
from .lcsc import LCSCProvider
from .settings import lcsc_options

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


BUILTIN_PROVIDERS = (ProviderSpec("lcsc", "LCSC_ENABLED", LCSCProvider, lcsc_options),)


def create_configured_registry(config) -> ProviderRegistry:
    # Existing config.LCSC_ENABLED override semantics are retained. New built-ins
    # add specs here, not conditionals in archive/import/search caller layers.
    return ProviderRegistry(spec.factory(enabled=bool(getattr(config, spec.enabled_setting, False)),
                                         **spec.options()) for spec in BUILTIN_PROVIDERS)


def validate_deployment_options() -> None:
    """Validate at startup without constructing clients or contacting sources."""
    for spec in BUILTIN_PROVIDERS:
        spec.options()
