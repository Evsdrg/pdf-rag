"""Thread-safe bounded in-memory TTL caches for provider data."""

from __future__ import annotations

from collections import OrderedDict
from dataclasses import dataclass
from threading import RLock
from time import monotonic
from typing import Callable, Generic, TypeVar

from .models import ProductDetail, ProductPriceStock

K = TypeVar("K")
V = TypeVar("V")
_MISSING = object()


@dataclass(frozen=True, slots=True)
class _Entry(Generic[V]):
    expires_at: float
    value: V


class TTLCache(Generic[K, V]):
    """A small LRU cache whose TTL clock can be injected for deterministic tests."""

    def __init__(
        self,
        ttl_seconds: float,
        *,
        max_entries: int = 512,
        clock: Callable[[], float] = monotonic,
    ) -> None:
        if ttl_seconds < 0:
            raise ValueError("ttl_seconds must be >= 0")
        if max_entries < 1:
            raise ValueError("max_entries must be >= 1")
        self.ttl_seconds = float(ttl_seconds)
        self.max_entries = int(max_entries)
        self._clock = clock
        self._entries: OrderedDict[K, _Entry[V]] = OrderedDict()
        self._lock = RLock()

    def get(self, key: K) -> V | None:
        now = self._clock()
        with self._lock:
            entry = self._entries.get(key)
            if entry is None:
                return None
            if entry.expires_at <= now:
                del self._entries[key]
                return None
            self._entries.move_to_end(key)
            return entry.value

    def set(self, key: K, value: V) -> None:
        if self.ttl_seconds == 0:
            return
        now = self._clock()
        with self._lock:
            self._purge_expired(now)
            self._entries[key] = _Entry(now + self.ttl_seconds, value)
            self._entries.move_to_end(key)
            while len(self._entries) > self.max_entries:
                self._entries.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._entries.clear()

    def __len__(self) -> int:
        now = self._clock()
        with self._lock:
            self._purge_expired(now)
            return len(self._entries)

    def _purge_expired(self, now: float) -> None:
        expired = [key for key, entry in self._entries.items() if entry.expires_at <= now]
        for key in expired:
            del self._entries[key]


class ProviderCache:
    """Separate cache namespaces and lifetimes for details and price/inventory."""

    def __init__(
        self,
        *,
        detail_ttl_seconds: float = 1800.0,
        price_stock_ttl_seconds: float = 300.0,
        max_entries: int = 512,
        clock: Callable[[], float] = monotonic,
    ) -> None:
        self.details: TTLCache[str, ProductDetail] = TTLCache(
            detail_ttl_seconds, max_entries=max_entries, clock=clock
        )
        self.price_stock: TTLCache[str, ProductPriceStock] = TTLCache(
            price_stock_ttl_seconds, max_entries=max_entries, clock=clock
        )

    def clear(self) -> None:
        self.details.clear()
        self.price_stock.clear()
