"""HTTP transport for LCSC's public JSON endpoints."""

from __future__ import annotations

import math
import threading
import time
from collections.abc import Callable, Mapping
from contextlib import nullcontext
from typing import Any
from urllib.parse import urljoin

import httpx

from .base import (
    ProviderHTTPError,
    ProviderRateLimited,
    ProviderRedirectError,
    ProviderRequestError,
    ProviderResponseError,
    ProviderTransportError,
)

ALLOWED_HOSTS = frozenset(
    {
        "so.szlcsc.com",
        "item.szlcsc.com",
        "list.szlcsc.com",
        "icsearch.szlcsc.com",
        "atta.szlcsc.com",
    }
)
_RETRYABLE_STATUS = frozenset({429, 500, 502, 503, 504})
_REDIRECT_STATUSES = frozenset({301, 302, 303, 307, 308})


class LCSCClient:
    """HTTP client that restricts requests and redirects to approved HTTPS hosts."""

    def __init__(
        self,
        *,
        http_client: httpx.Client | None = None,
        transport: httpx.BaseTransport | None = None,
        timeout: float = 8.0,
        retries: int = 2,
        backoff_seconds: float = 0.2,
        max_redirects: int = 3,
        sleep: Callable[[float], None] = time.sleep,
        clock: Callable[[], float] = time.monotonic,
        cooldown_seconds: float = 20.0,
        max_concurrency: int = 3,
    ) -> None:
        if http_client is not None and transport is not None:
            raise ValueError("pass either http_client or transport, not both")
        if not math.isfinite(timeout) or timeout <= 0 or timeout > 120:
            raise ValueError("timeout must be > 0 and <= 120 seconds")
        if not isinstance(retries, int) or not 0 <= retries <= 5:
            raise ValueError("retries must be an integer between 0 and 5")
        if not math.isfinite(backoff_seconds) or backoff_seconds < 0 or backoff_seconds > 5:
            raise ValueError("backoff_seconds must be between 0 and 5")
        if not isinstance(max_redirects, int) or not 0 <= max_redirects <= 5:
            raise ValueError("max_redirects must be an integer between 0 and 5")

        if not math.isfinite(cooldown_seconds) or not 0 <= cooldown_seconds <= 300:
            raise ValueError("cooldown_seconds must be in [0, 300]")
        if type(max_concurrency) is not int or not 1 <= max_concurrency <= 8:
            raise ValueError("max_concurrency must be an integer in [1, 8]")
        self.timeout = float(timeout)
        self.retries = retries
        self.backoff_seconds = float(backoff_seconds)
        self.max_redirects = max_redirects
        self._sleep = sleep
        self._clock = clock
        self._cooldown_seconds = float(cooldown_seconds)
        self._cooldown_lock = threading.Lock()
        self._cooldown_until = 0.0
        self._slots = threading.BoundedSemaphore(max_concurrency)
        self._owns_http_client = http_client is None
        self._http_client = http_client or httpx.Client(
            timeout=self.timeout,
            follow_redirects=False,
            trust_env=False,
            transport=transport,
            headers={"User-Agent": "pdf-rag-lcsc-provider/1.0"},
        )

    @staticmethod
    def validate_url(url: str, *, expected_host: str | None = None) -> str:
        """Validate an HTTPS URL against the fixed LCSC host allowlist."""
        try:
            parsed = httpx.URL(url)
        except (TypeError, httpx.InvalidURL) as exc:
            raise ProviderRequestError("Invalid provider URL") from exc
        if (
            parsed.scheme != "https"
            or parsed.host not in ALLOWED_HOSTS
            or parsed.port not in (None, 443)
            or parsed.username
            or parsed.password
        ):
            raise ProviderRequestError("Provider URLs must use an approved HTTPS host")
        if expected_host is not None and parsed.host != expected_host:
            raise ProviderRequestError(f"Provider URL must use {expected_host}")
        return str(parsed)

    def get_json(
        self,
        url: str,
        *,
        params: Mapping[str, str | int] | None = None,
    ) -> dict[str, Any]:
        validated_url = self.validate_url(url)
        response = self._get_with_retries(validated_url, params=params)
        self._check_status(response)
        try:
            payload = response.json()
        except (ValueError, UnicodeDecodeError) as exc:
            raise ProviderResponseError("Provider response is not valid JSON") from exc
        if not isinstance(payload, dict):
            raise ProviderResponseError("Provider JSON response must be an object")
        return payload

    def get_bytes(self, url: str, max_bytes: int) -> bytes:
        """Stream a bounded response body from an approved HTTPS host."""
        if isinstance(max_bytes, bool) or not isinstance(max_bytes, int) or max_bytes < 0:
            raise ProviderRequestError("max_bytes must be a non-negative integer")
        validated_url = self.validate_url(url)
        chunk_size = max(1, min(64 * 1024, max_bytes + 1))
        for attempt in range(self.retries + 1):
            response: httpx.Response | None = None
            retry = False
            self._slots.acquire()
            try:
                response = self._get_following_redirects(
                    validated_url, params=None, stream=True, slot_held=True
                )
                if response.status_code == 200:
                    body = bytearray()
                    for chunk in response.iter_bytes(chunk_size=chunk_size):
                        remaining = max_bytes + 1 - len(body)
                        body.extend(chunk[:remaining])
                        if len(body) > max_bytes:
                            raise ProviderResponseError("Provider response exceeds max_bytes")
                    return bytes(body)
                if response.status_code in _RETRYABLE_STATUS and attempt < self.retries:
                    retry = True
                else:
                    self._check_status(response)
            except httpx.TransportError as exc:
                if attempt >= self.retries:
                    raise ProviderTransportError("Provider download failed after retries") from exc
                retry = True
            finally:
                try:
                    if response is not None:
                        response.close()
                finally:
                    self._slots.release()
            if retry:
                self._backoff(attempt)
        raise ProviderTransportError("Provider download exhausted retries")

    def _check_status(self, response: httpx.Response) -> None:
        if response.status_code == 200:
            return
        if response.status_code == 429:
            # Retries are already spent; only a delta-seconds Retry-After is trusted.
            value = response.headers.get("retry-after", "").strip()
            seconds = int(value) if value.isascii() and value.isdigit() else self._cooldown_seconds
            raise ProviderRateLimited(seconds)
        raise ProviderHTTPError(response.status_code, str(response.url))

    def _get_with_retries(
        self,
        url: str,
        *,
        params: Mapping[str, str | int] | None,
        stream: bool = False,
    ) -> httpx.Response:
        last_transport_error: httpx.TransportError | None = None
        for attempt in range(self.retries + 1):
            try:
                response = self._get_following_redirects(
                    url, params=params, stream=stream
                )
            except httpx.TransportError as exc:
                last_transport_error = exc
                if attempt >= self.retries:
                    raise ProviderTransportError("Provider request failed after retries") from exc
                self._backoff(attempt)
                continue

            if response.status_code == 200:
                return response
            if response.status_code not in _RETRYABLE_STATUS or attempt >= self.retries:
                return response
            response.close()
            self._backoff(attempt)

        if last_transport_error is not None:
            raise ProviderTransportError("Provider request failed after retries") from last_transport_error
        raise ProviderTransportError("Provider request exhausted retries")

    def _get_following_redirects(
        self,
        url: str,
        *,
        params: Mapping[str, str | int] | None,
        stream: bool = False,
        slot_held: bool = False,
    ) -> httpx.Response:
        current_url = self.validate_url(url)
        initial_host = httpx.URL(current_url).host
        current_params = params
        for redirect_count in range(self.max_redirects + 1):
            request = self._http_client.build_request(
                "GET", current_url, params=current_params, timeout=self.timeout
            )
            with nullcontext() if slot_held else self._slots:
                # A request queued behind another request's WAF response must
                # observe its cooldown before sending anything upstream.
                with self._cooldown_lock:
                    remaining = self._cooldown_until - self._clock()
                if remaining > 0:
                    raise ProviderRateLimited(remaining)
                response = self._http_client.send(
                    request, stream=stream, follow_redirects=False
                )
                if response.status_code == 203:
                    response.close()
                    if self._cooldown_seconds > 0:
                        with self._cooldown_lock:
                            self._cooldown_until = max(
                                self._cooldown_until, self._clock() + self._cooldown_seconds
                            )
                    # LCSC answers a WAF challenge with 203 instead of 429.
                    raise ProviderRateLimited(self._cooldown_seconds)
            current_params = None
            if response.status_code not in _REDIRECT_STATUSES:
                return response
            location = response.headers.get("location")
            response.close()
            if not location:
                raise ProviderRedirectError("Provider redirect omitted Location")
            destination = urljoin(str(response.url), location)
            try:
                current_url = self.validate_url(destination, expected_host=initial_host)
            except ProviderRequestError as exc:
                raise ProviderRedirectError("Provider redirect target is not allowed") from exc
            if redirect_count >= self.max_redirects:
                raise ProviderRedirectError("Provider redirect limit exceeded")
        raise ProviderRedirectError("Provider redirect limit exceeded")

    def _backoff(self, attempt: int) -> None:
        delay = min(self.backoff_seconds * (2**attempt), 2.0)
        if delay > 0:
            self._sleep(delay)

    def close(self) -> None:
        if self._owns_http_client:
            self._http_client.close()

    def __enter__(self) -> LCSCClient:
        return self

    def __exit__(self, exc_type: object, exc: object, traceback: object) -> None:
        self.close()
