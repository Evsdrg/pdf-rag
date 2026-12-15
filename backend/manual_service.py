"""REST 与 MCP 在授权后共用的单附件操作，不提供通用文件/索引入口。"""
import re
from collections.abc import Callable

from . import agent_api, archive_rules, document_import, ingest_lock, library
from .agent_paging import bounded_items, fingerprint


class IngestBusy(library.LibraryError):
    status = 409
    code = "INGEST_BUSY"


def archive_options(limit: int = 50, cursor: str = "") -> dict:
    agent_api.check_int(limit, "limit", 1, 100)
    try:
        rules = archive_rules.load()
    except (ValueError, OSError):
        raise document_import.ImportFailure(503, "归档规则不可读，请检查归档配置") from None
    # 位置数量上限 100，仅返回 ID；根、相对前缀、厂家关系与人工补录不在此接口暴露。
    base = agent_api.response(default_location=rules.default_location, locations=[item.id for item in rules.locations])
    rows = [item.model_dump(include={"id", "primary", "secondary"}) for item in rules.categories]
    return bounded_items(rows, "categories", base, "archive_options", fingerprint((base, rows)), limit, cursor)


def check_choices(location: str, category: str) -> None:
    for value in (location, category):
        if value and not re.fullmatch(r"[a-zA-Z0-9_-]{1,48}", value):
            raise library.LibraryError("归档位置和分类只能使用已登记的 ID")


def preview(provider: str, product_id: str, document_id: str, *, location: str = "", category: str = "") -> dict:
    check_choices(location, category)
    try:
        info = document_import.preview_document(provider, product_id, document_id, location=location, category=category)
    except library.LibraryError as exc:
        if exc.code.startswith("PROVIDER_"):
            raise document_import.ImportFailure(exc.status, "无法获取商品归档信息") from None
        raise
    except (OSError, ValueError):
        raise document_import.ImportFailure(409, "无法预览归档位置，请检查目录及配置") from None
    return agent_api.response(**info)


def import_one(provider: str, product_id: str, document_id: str, *, location: str = "", category: str = "",
               busy: Callable[[], str] | None = None, spawn: Callable[[list[str]], None] | None = None) -> dict:
    check_choices(location, category)
    # 先快速拒绝；下载后再抢占失败由 import_document 返回 pending_indexing。
    active = busy() if busy is not None else ingest_lock.busy(ingest_lock.LOCK_FILE)
    if active:
        raise IngestBusy("ingest 已在运行，请稍后重试")
    result = document_import.import_document(provider, product_id, document_id, spawn=spawn or ingest_lock.spawn,
                                              location=location, category=category)
    return agent_api.response(**result)
