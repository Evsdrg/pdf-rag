"""Thread-safe bounded in-memory TTL caches for provider data."""

from __future__ import annotations

from collections import OrderedDict
from concurrent.futures import Future
from dataclasses import dataclass
from threading import Condition, RLock
from time import monotonic
from typing import Callable, Generic, TypeVar

from .models import ProductDetail, ProductPriceStock, ProductSummary

K = TypeVar("K")
V = TypeVar("V")
Candidate = TypeVar("Candidate", bound=ProductSummary)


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
        self._lock = Condition(RLock())
        self._loading: dict[K, Future[V]] = {}

    def get_or_load(self, key: K, load: Callable[[], V], *,
                    cache_if: Callable[[V], bool] | None = None) -> V:
        """Share a miss (including its error); never hold the cache lock during I/O."""
        with self._lock:
            while True:
                value = self.get(key)
                if value is not None:
                    return value
                pending = self._loading.get(key)
                if pending is not None or len(self._loading) < self.max_entries:
                    break
                self._lock.wait()
            if pending is None:
                self._loading[key] = flight = Future[V]()
        if pending is not None:
            return pending.result()
        try:
            value = load()
            if cache_if is None or cache_if(value):
                with self._lock:
                    # clear() detaches prior loads, which must not repopulate the cache.
                    if self._loading.get(key) is flight:
                        self.set(key, value)
            flight.set_result(value)
            return value
        except BaseException as exc:
            flight.set_exception(exc)
            raise
        finally:
            with self._lock:
                if self._loading.get(key) is flight:
                    del self._loading[key]
                    self._lock.notify_all()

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
            self._loading.clear()
            self._lock.notify_all()

    def __len__(self) -> int:
        now = self._clock()
        with self._lock:
            self._purge_expired(now)
            return len(self._entries)

    def _purge_expired(self, now: float) -> None:
        expired = [key for key, entry in self._entries.items() if entry.expires_at <= now]
        for key in expired:
            del self._entries[key]


class ProviderCache(Generic[Candidate]):
    """Independent lifetimes for resolved identities, details and price/inventory."""

    def __init__(
        self,
        *,
        identity_ttl_seconds: float = 300.0,
        detail_ttl_seconds: float = 1800.0,
        price_stock_ttl_seconds: float = 300.0,
        max_entries: int = 512,
        clock: Callable[[], float] = monotonic,
    ) -> None:
        self.identities: TTLCache[str, Candidate] = TTLCache(
            identity_ttl_seconds, max_entries=max_entries, clock=clock
        )
        self.details: TTLCache[str, ProductDetail] = TTLCache(
            detail_ttl_seconds, max_entries=max_entries, clock=clock
        )
        self.price_stock: TTLCache[str, ProductPriceStock] = TTLCache(
            price_stock_ttl_seconds, max_entries=max_entries, clock=clock
        )

    def clear(self) -> None:
        self.identities.clear()
        self.details.clear()
        self.price_stock.clear()
