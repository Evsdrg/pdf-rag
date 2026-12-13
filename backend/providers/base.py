"""Base types and explicit errors shared by product providers."""

from __future__ import annotations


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

    def _ensure_enabled(self) -> None:
        if not self.enabled:
            raise ProviderDisabledError(f"Provider {self.name!r} is disabled")
