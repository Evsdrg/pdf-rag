"""检索请求的代次、共享计算与有界缓存；不依赖召回、重排或传输层。"""
import contextvars
import threading
import time
from collections import OrderedDict
from collections.abc import Callable
from concurrent.futures import Future
from copy import deepcopy
from typing import NamedTuple

from . import config, library

# 嵌入与结果在同一把锁下换代，避免新检索加入旧队列。等待、复制、扫描和上游调用均在锁外。
_lock = threading.Lock()
_epoch = 0


class SearchInvalidated(library.LibraryError):
    status = 409
    code = "SEARCH_INVALIDATED"

    def __init__(self):
        super().__init__("检索期间索引或配置已更新,请重新检索")


class SearchSnapshot(NamedTuple):
    epoch: int
    base_url: str


request_snapshot: contextvars.ContextVar[SearchSnapshot | None] = contextvars.ContextVar(
    "pdfrag_retrieval_snapshot", default=None)


def search_snapshot() -> SearchSnapshot:
    """取表前固定代次，并行召回与重排复用同一个服务地址。"""
    current = request_snapshot.get()
    if current is not None:
        return current
    with _lock:
        return SearchSnapshot(_epoch, str(config.get("embed_base_url")).rstrip("/"))


def _check_locked(epoch: int) -> None:
    if epoch != _epoch:
        raise SearchInvalidated() from None


def check_epoch(epoch: int) -> None:
    with _lock:
        _check_locked(epoch)


class SharedLRU:
    """同键冷请求只算一次，容量为零时也能共享在途计算。None 保留给未命中。"""

    def __init__(self, clone: Callable):
        self.entries = OrderedDict()
        self.inflight: dict[tuple, Future] = {}
        self._clone = clone

    def acquire(self, key: tuple, epoch: int, *, ttl: float | None = None):
        """返回 (命中副本, 在途通知, 是否负责计算)。旧请求不得加入新队列。"""
        with _lock:
            _check_locked(epoch)
            entry = self.entries.get(key)
            if entry is not None and ttl is not None and time.monotonic() - entry[0] >= ttl:
                del self.entries[key]
                entry = None
            if entry is None:
                future = self.inflight.get(key)
                if future is not None:
                    return None, future, False
                future = self.inflight[key] = Future()
                return None, future, True
            self.entries.move_to_end(key)
        return self._clone(entry[1]), None, False

    def wait(self, future: Future, epoch: int):
        try:
            return self._clone(future.result())
        finally:
            # 已发布的 Future 已不在队列中；唤醒后仍应拦截迟到的旧结果或旧异常。
            check_epoch(epoch)

    def publish(self, key: tuple, future: Future, value, *, capacity: int) -> None:
        # 只做一次保存副本，供 LRU 和同键等待者共享；每个读取者另拿自己的副本。
        saved = self._clone(value)
        with _lock:
            if self.inflight.get(key) is not future:
                return  # reset 已接管旧 Future，不能重填新一代缓存。
            if capacity > 0:
                self.entries[key] = (time.monotonic(), saved)
                self.entries.move_to_end(key)
                while len(self.entries) > capacity:
                    self.entries.popitem(last=False)
            del self.inflight[key]
            future.set_result(saved)

    def fail(self, key: tuple, future: Future, error: BaseException) -> None:
        with _lock:
            if self.inflight.get(key) is future:
                del self.inflight[key]
                future.set_exception(error)

    def clear_entries(self) -> None:
        """性能测量时只清已完成的结果，不打断在途请求。"""
        with _lock:
            self.entries.clear()


# 向量只有一层数字；结果和诊断包含可变的证据、表格、追踪等多层结构。
embeddings = SharedLRU(list.copy)
results = SharedLRU(deepcopy)
_table_values: dict[str, tuple[object, object]] = {}


def table_value(slot: str, identity, build: Callable):
    """只缓存只读投影与覆盖率。每个槽只保留一个版本，不按每次提交增长。"""
    epoch = search_snapshot().epoch
    with _lock:
        hit = _table_values.get(slot)
        if epoch == _epoch and hit and hit[0] == identity:
            return hit[1]
    value = build()
    with _lock:
        if epoch == _epoch:
            _table_values[slot] = (identity, value)
    return value


def clear_tables() -> None:
    with _lock:
        _table_values.clear()


def reset() -> None:
    global _epoch
    with _lock:
        _epoch += 1
        pending = [*results.inflight.values(), *embeddings.inflight.values()]
        for cache in (results, embeddings):
            cache.inflight.clear()
            cache.entries.clear()
        _table_values.clear()
    for future in pending:
        future.cancel()  # 只唤醒等待者，不中断已经发出的上游请求。
