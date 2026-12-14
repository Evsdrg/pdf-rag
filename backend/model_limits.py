"""用共享 data 卷的独立槽位限制模型 HTTP 在途数。进程退出时由 OS 释放。"""
import time
from contextlib import contextmanager

from . import config
from .file_guard import file_guard


class ModelQueueFull(TimeoutError):
    pass


@contextmanager
def slot():
    """仅包住一次 HTTP 请求；重试退避、解析、数据库写入均不占槽位。"""
    limit = config.MODEL_MAX_CONCURRENCY
    if limit == 0:
        yield
        return
    root = config.SETTINGS_FILE.parent / '.model-slots'
    deadline = time.monotonic() + config.MODEL_QUEUE_TIMEOUT
    delay = .01
    while True:
        for number in range(limit):
            with file_guard(root / f'{number}.lock', blocking=False) as acquired:
                if acquired:
                    yield
                    return
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise ModelQueueFull('等待共享模型请求名额超时，请稍后重试')
        time.sleep(min(delay, remaining))
        delay = min(delay * 2, .2)
