"""按商品和附件 ID 取件。下载与导入共用上游核验，只有导入会写入本地库。"""
import hashlib
import ntpath
import os
import re
import tempfile
import threading
from collections.abc import Callable
from contextlib import contextmanager, nullcontext
from dataclasses import dataclass
from pathlib import Path

import pymupdf

from . import archive_layout, archive_rules, config, doc_utils, ingest_lock, library, provider_bindings, provider_service
from .file_guard import data_guard
from .providers.base import safe_external_name
from .providers.legacy import LEGACY_C_ID_PROVIDER

# 下载必须先在内存中完整核验。限制并发大响应，不占用入库锁或在工作线程排队。
_DOWNLOAD_SLOTS = threading.BoundedSemaphore(2)
_UNSAFE = archive_layout.UNSAFE


class ArchiveRulesUnavailable(library.LibraryError):
    status = 503
    code = "ARCHIVE_RULES_UNAVAILABLE"


class ImportFailure(library.LibraryError):
    def __init__(self, status: int, message: str):
        super().__init__(message, code="DOCUMENT_IMPORT_FAILED")
        self.status = status


def require_capability(provider: str, capability: str, *, require_enabled: bool = True) -> None:
    sources = provider_service.list_providers()["providers"]
    entry = next((row for row in sources if row["name"] == provider), None)
    if not entry or (require_enabled and not entry["enabled"]):
        raise ImportFailure(404, "数据源未注册或未启用")
    if capability not in entry["capabilities"]:
        raise ImportFailure(501, f"数据源不支持此操作: {capability}")


def _validate_request(provider: str, product_id: str, document_id: str) -> str:
    if (not isinstance(product_id, str) or not product_id.strip() or len(product_id) > 256
            or any(ord(c) < 32 or ord(c) == 127 for c in product_id)):
        raise ImportFailure(400, "商品编号无效")
    product_id = provider_service.validate_product_id(provider, product_id)
    if (not isinstance(product_id, str) or not product_id.strip() or len(product_id) > 256
            or any(ord(c) < 32 or ord(c) == 127 for c in product_id)):
        raise ImportFailure(422, "数据源返回的商品编号无效")
    if not isinstance(document_id, str) or not re.fullmatch(r"[0-9a-f]{64}", document_id):
        raise ImportFailure(400, "附件标识无效")
    return product_id


def _target(rel: str) -> Path:
    try:
        return archive_layout.target(rel)
    except (ValueError, FileNotFoundError):
        raise ImportFailure(422, '外部手册路径无效或存储位置不可用，请检查目录和挂载') from None


def store_pdf(provider: str, product_id: str, model: str, data: bytes, sha256: str, *,
              catalog_name: str = "", kind: str = "spec", name: str = "",
              layout: archive_layout.Layout | None = None) -> tuple[str, bool]:
    """调用方持有数据锁。先复用相同内容，否则以不覆盖方式发布文件。"""
    legacy = ()
    if provider_service.has_capability(provider, "archive"):
        product_id = provider_service.validate_product_id(provider, product_id)
        layout = layout or archive_layout.layout(product_id, model, catalog_name=catalog_name, kind=kind, name=name, provider=provider)
        collision = archive_layout.pdf_name(product_id, model, name, kind, sha256,
                                            casefold_code=(provider == LEGACY_C_ID_PROVIDER))
        paths = (layout.file, f'{layout.directory}/{collision}')
        legacy = provider_service.legacy_archive_paths(provider, product_id, model, sha256, catalog_name, kind)
    else:
        paths = provider_service.import_paths(provider, product_id, model, sha256)

    # 即使旧文件尚未绑定，或避让名称对应的首选名称已腾空，也不要重复保存。
    available = []
    for rel in dict.fromkeys((*legacy, *paths)):
        target = _target(rel)
        if target.is_file() and provider_bindings.document_hashes(target)[1] == sha256:
            return rel, False
        if rel in paths and not target.exists():
            available.append((rel, target))
    for rel, target in available:
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(prefix=".provider-", suffix=".tmp", dir=target.parent,
                                         delete_on_close=False) as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
            stream.close()
            if provider_bindings.document_hashes(stream.name)[1] != sha256:
                raise ImportFailure(422, "下载文件校验失败")
            try:
                # 同目录硬链接是原子且排他的；即使有锁外写入者也不会覆盖现有目标。
                os.link(stream.name, target)
            except FileExistsError:
                if target.is_file() and provider_bindings.document_hashes(target)[1] == sha256:
                    return rel, False
                continue
            except OSError as exc:
                if os.name != "nt":
                    raise
                raise ImportFailure(503, "外部手册目录无法原子发布文件；请使用支持硬链接的本地 NTFS 存储") from exc
        return rel, True
    raise ImportFailure(409, "目标文件名冲突，拒绝覆盖")


def _page_count(data: bytes) -> int:
    if isinstance(data, bytes) and len(data) > config.EXTERNAL_MAX_BYTES:
        raise ImportFailure(413, "手册超过允许的大小上限")
    if not isinstance(data, bytes) or not data.startswith(b"%PDF-"):
        raise ImportFailure(422, "上游响应不是有效 PDF")
    try:
        with pymupdf.open(stream=data, filetype="pdf") as pdf:
            if not pdf.is_pdf or pdf.needs_pass or not len(pdf):
                raise ValueError("PDF encrypted or empty")
            return len(pdf)
    except Exception:
        raise ImportFailure(422, "PDF 文件无法解析") from None


@dataclass(frozen=True, slots=True)
class _Attachment:
    url: str
    external: bool
    name: str
    kind: str
    model: str
    catalog_name: str
    catalog_id: int
    manufacturer: str

    def layout(self, provider, code, rules, location, category):
        return archive_layout.layout(code, self.model, name=self.name, kind=self.kind,
                                     catalog_name=self.catalog_name, catalog_id=self.catalog_id,
                                     manufacturer=self.manufacturer, location=location, category=category,
                                     rules=rules, provider=provider)


@dataclass(frozen=True, slots=True)
class _VerifiedPDF:
    data: bytes
    pages: int
    source: _Attachment


def _describe(provider: str, product_id: str, document_id: str) -> _Attachment:
    # 每次由商品附件列表重新解析 ID（签名可能已轮换），不接受客户端 URL。
    attachment = provider_service.attachment_by_id(provider, product_id, document_id)
    external = attachment.get("external") is True
    url = attachment.get("url")
    if not isinstance(url, str) or not url:
        raise ImportFailure(422, "附件地址无效")
    size = attachment.get("size_bytes")
    if isinstance(size, int) and size > config.EXTERNAL_MAX_BYTES:
        raise ImportFailure(413, "手册超过允许的大小上限")
    try:
        provider_service.validate_attachment_url(provider, url, external=external)
    except library.LibraryError as exc:
        if exc.code in ("PROVIDER_REQUEST_INVALID", "PROVIDER_RESPONSE_INVALID"):
            raise ImportFailure(422, "不允许的附件地址") from None
        raise
    detail = provider_service.product(provider, product_id, include_price=False)["detail"]
    if detail.get("provider_product_id") != product_id:
        raise ImportFailure(400, "商品编号与详情不一致")
    metadata = provider_service.archive_metadata(provider, detail)
    return _Attachment(url, external, attachment.get("name") or "", attachment.get("kind") or "spec",
                       metadata["model"], metadata["catalog_name"], metadata["catalog_id"],
                       metadata["manufacturer"])


def _fetch_pdf(provider: str, product_id: str, document_id: str) -> _VerifiedPDF:
    source = _describe(provider, product_id, document_id)
    external, url = source.external, source.url
    try:
        data = provider_service.download_attachment(provider, url, config.EXTERNAL_MAX_BYTES, external=external)
        pages = _page_count(data)
    except ImportFailure as exc:
        if external and exc.status == 422:
            raise ImportFailure(422, "原厂未返回有效 PDF，请打开原厂链接查看") from None
        raise
    except library.LibraryError as exc:
        if external and exc.code in ("PROVIDER_REQUEST_INVALID", "PROVIDER_REDIRECT_REJECTED"):
            raise ImportFailure(422, "原厂链接或跳转地址不可用，请打开原厂链接核对") from None
        if external and getattr(exc.__cause__, "status_code", None) in (401, 403):
            raise ImportFailure(422, "原厂未提供公开下载，请打开原厂链接查看") from None
        raise
    return _VerifiedPDF(data, pages, source)


@contextmanager
def _attachment_errors():
    """预览与实际取件共享错误语义，不透传含商城签名的 HTTP 地址。"""
    try:
        yield
    except ImportFailure:
        raise
    except library.LibraryError as exc:
        status = getattr(exc.__cause__, "status_code", None)
        if exc.code == 'PROVIDER_DISABLED':
            raise ImportFailure(404, '数据源未注册或未启用') from None
        if exc.code == "PROVIDER_RATE_LIMITED":
            # 文案与 retry_after 由 provider_service 统一生成，不含上游地址。
            raise
        if (isinstance(exc, library.NotFound) or exc.code == "PROVIDER_PRODUCT_NOT_FOUND"
                or status in (401, 403, 404, 410)):
            raise ImportFailure(404, "商品或附件已失效，请刷新商品附件列表") from None
        if exc.code == "PROVIDER_CAPABILITY_UNAVAILABLE":
            raise ImportFailure(501, "数据源不支持此附件操作") from None
        if exc.code == "PROVIDER_RESPONSE_INVALID" and "max_bytes" in str(exc):
            raise ImportFailure(413, "手册超过允许的大小上限") from None
        if exc.code == "PROVIDER_TRANSPORT_ERROR" or status in (429, 503, 504):
            raise ImportFailure(503, "数据源繁忙或暂不可用，请稍后重试") from None
        if exc.code in ("PROVIDER_HTTP_ERROR", "PROVIDER_RESPONSE_INVALID", "PROVIDER_BUSINESS_ERROR",
                        "PROVIDER_REDIRECT_REJECTED"):
            raise ImportFailure(502, "数据源未返回可用的附件，请刷新后重试") from None
        raise


def _verified_pdf(provider: str, product_id: str, document_id: str) -> _VerifiedPDF:
    if not _DOWNLOAD_SLOTS.acquire(blocking=False):
        raise ImportFailure(503, "附件下载繁忙，请稍后重试")
    try:
        with _attachment_errors():
            return _fetch_pdf(provider, product_id, document_id)
    finally:
        _DOWNLOAD_SLOTS.release()


def download_document(provider: str, product_id: str, document_id: str) -> tuple[bytes, str]:
    """只向调用方返回原始文件及安全的建议文件名，不查询本地库或创建文件。"""
    require_capability(provider, "download")
    product_id = _validate_request(provider, product_id, document_id)
    pdf = _verified_pdf(provider, product_id, document_id)
    source = pdf.source
    if provider_service.has_capability(provider, 'archive') and source.external:
        return pdf.data, archive_layout.pdf_name(product_id, source.model, source.name, source.kind,
                                                  casefold_code=(provider == LEGACY_C_ID_PROVIDER))
    name = _UNSAFE.sub("_", source.name.replace("\\", "/").rsplit("/", 1)[-1])
    if source.kind != "spec":
        name = name.replace("规格书", "证书" if source.kind == "cert" else "附件")
    label = {"spec": "规格书", "cert": "证书"}.get(source.kind, "附件")
    filename = safe_external_name(name or _UNSAFE.sub("_", f"{product_id}_{label}"), "manual.pdf")
    return pdf.data, "manual.pdf" if ntpath.isreserved(filename) else filename


def _previous(provider, product_id, document_id, *, preview=False):
    try:
        rows = provider_bindings.list_bindings(provider=provider, external_id=product_id)
    except (OSError, ValueError) as exc:
        raise ImportFailure(503, "本地商品关联不可读，请检查 source_bindings.json") from exc
    for row in rows:
        if row["document_id"] != document_id:
            continue
        # 预览不创建锁文件；正式导入仍在同一临界区核验路径、内容和改名绑定。
        with nullcontext() if preview else data_guard():
            index = provider_bindings.indexed_pdfs()
            path, indexed = provider_bindings.locate(row, index)
            if path:
                if not preview and path != row['file']:
                    provider_bindings.refresh_moved_bindings(row, path, index)
                return {"file": path, "indexed": indexed, "stored": False, "sha256": row["sha256"],
                        "md5": row["md5"], "bytes": os.path.getsize(doc_utils.resolve_source(path))}
    return None


def load_archive_rules() -> archive_rules.Rules:
    try:
        return archive_rules.load()
    except (OSError, ValueError):
        raise ArchiveRulesUnavailable('归档规则不可读，请检查 archive_rules.json') from None


def _options(provider, location, category):
    if not provider_service.has_capability(provider, 'archive'):
        if location or category:
            raise ImportFailure(400, '该数据源未提供归档选项')
        return None
    rules = load_archive_rules()
    try:
        selected = rules.location(location)
        if category:
            rules.category(category)
        prefix = doc_utils.external_prefix(selected.root)
        _target(prefix + (selected.path + '/' if selected.path else '') + 'manual.pdf')
    except ValueError as exc:
        raise ImportFailure(400, str(exc)) from None
    return rules


def preview_document(provider, product_id, document_id, *, location='', category=''):
    require_capability(provider, 'import', require_enabled=False)
    product_id = _validate_request(provider, product_id, document_id)
    if not provider_service.has_capability(provider, 'archive'):
        raise ImportFailure(501, '该数据源未提供归档预览')
    previous = _previous(provider, product_id, document_id, preview=True)
    if previous:
        return {'file': previous['file'], 'warnings': ['已关联此手册，将复用原件'], 'reused': True}
    rules = _options(provider, location, category)
    with _attachment_errors():
        source = _describe(provider, product_id, document_id)
    layout = source.layout(provider, product_id, rules, location, category)
    warnings = list(layout.warnings)
    if _target(layout.file).exists():
        warnings.append('已有同名文件，下载后按内容复用或追加摘要')
    return {'file': layout.file, 'warnings': warnings, 'reused': False}


def _download(provider, product_id, document_id, location, category):
    rules = _options(provider, location, category)
    pdf = _verified_pdf(provider, product_id, document_id)
    md5 = hashlib.md5(pdf.data).hexdigest()
    sha256 = hashlib.sha256(pdf.data).hexdigest()
    source = pdf.source
    layout = source.layout(provider, product_id, rules, location, category) if rules else None

    # 下载和解析不占锁。落盘前重新查重，避免并行请求保存两份相同内容。
    with data_guard():
        path, indexed = provider_bindings.locate({"md5": md5, "sha256": sha256}, provider_bindings.indexed_pdfs())
        stored = False
        if not path:
            path = next((row["file"] for row in provider_bindings.list_bindings(provider=provider)
                         if row["md5"] == md5 and row["sha256"] == sha256 and provider_bindings.matches(row["file"], row)), None)
        if not path:
            path, stored = store_pdf(provider, product_id, source.model, pdf.data, sha256, name=source.name,
                                     catalog_name=source.catalog_name, kind=source.kind, layout=layout)
        primary = layout.primary if layout else source.catalog_name
        archived = primary if layout and path.rpartition('/')[0] == layout.directory else ''
        provider_bindings.bind_document(
            provider=provider, external_id=product_id, document_id=document_id,
            file=path, md5=md5, sha256=sha256, name=source.name or Path(path).name,
            kind=source.kind, model_no=source.model, category=primary or provider.upper(), size=len(pdf.data),
            manufacturer=source.manufacturer, catalog_id=source.catalog_id, catalog_name=source.catalog_name,
            archive_category=archived)
    return {"file": path, "indexed": indexed, "stored": stored, "sha256": sha256,
            "warnings": list(layout.warnings) if layout else [],
            "md5": md5, "bytes": len(pdf.data), "pages": pdf.pages}


def import_document(provider: str, product_id: str, document_id: str, *,
                    spawn: Callable[[list[str]], None], location='', category='') -> dict:
    # 来源停用后仍能为已验证的本地附件重试索引。在线调用另由注册表检查启用状态。
    require_capability(provider, "import", require_enabled=False)
    requested_product_id = product_id
    product_id = _validate_request(provider, product_id, document_id)
    try:
        doc_utils.source_roots()
    except ValueError as exc:
        raise ImportFailure(409, str(exc)) from exc
    try:
        info = _previous(provider, product_id, document_id) or _download(
            provider, product_id, document_id, location, category)
        md5 = info.pop("md5")
        if info["indexed"] and info["file"] in provider_bindings.pending_files():
            info["indexed"] = False
        needs_index = not info["indexed"] or provider_bindings.indexed_identity_changed(
            info["file"], md5, info["sha256"])
    except (OSError, ValueError) as exc:
        raise ImportFailure(500, "保存手册或商品关联失败") from exc

    result = {"ok": True, "provider": provider, "product_id": product_id,
              "document_id": document_id, "ingest_started": False, **info}
    if requested_product_id != product_id:
        result["requested_product_id"] = requested_product_id
    if needs_index:
        try:
            spawn(["--only", info["file"]])
        except (ingest_lock.IngestBusy, OSError):
            result["pending_indexing"] = True
        else:
            result["ingest_started"] = True
    return result
