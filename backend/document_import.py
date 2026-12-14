"""管理员指定的商品附件导入。适配器负责商品身份和命名，服务负责核验、存储与索引交接。"""
import hashlib
import os
import re
import tempfile
from collections.abc import Callable
from pathlib import Path

import pymupdf

from . import config, doc_utils, ingest_lock, library, provider_bindings, provider_service
from .file_guard import data_guard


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


def _target(rel: str) -> Path:
    # 适配器只能建议外部目录里的逻辑路径，绝不以 PDF_ROOT 为回退目标。
    if (not isinstance(rel, str) or not rel.startswith(doc_utils.EXTERNAL_FILE_PREFIX)
            or not rel.lower().endswith(".pdf") or len(rel) > 1024
            or any(c in rel for c in ("\\", ":", "\x00"))
            or any(part in ("", ".", "..") for part in rel.split("/"))):
        raise ImportFailure(422, "数据源提供的外部手册路径无效")
    try:
        return Path(doc_utils.resolve_source(rel))
    except FileNotFoundError:
        raise ImportFailure(422, "外部手册路径越界") from None


def store_pdf(provider: str, product_id: str, model: str, data: bytes, sha256: str) -> tuple[str, bool]:
    """调用方持有数据锁。优先复用相同内容，否则尝试适配器给出的避让文件名。"""
    for rel in provider_service.import_paths(provider, product_id, model, sha256):
        target = _target(rel)
        if target.exists():
            if target.is_file() and provider_bindings.document_hashes(target)[1] == sha256:
                return rel, False
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(prefix=".provider-", suffix=".tmp", dir=target.parent,
                                         delete_on_close=False) as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
            stream.close()
            if provider_bindings.document_hashes(stream.name)[1] != sha256:
                raise ImportFailure(422, "下载文件校验失败")
            os.replace(stream.name, target)
        return rel, True
    raise ImportFailure(409, "目标文件名冲突，拒绝覆盖")


def _page_count(data: bytes) -> int:
    if not isinstance(data, bytes) or len(data) > config.EXTERNAL_MAX_BYTES:
        raise ImportFailure(413, "手册超过允许的大小上限")
    if not data.startswith(b"%PDF-"):
        raise ImportFailure(422, "上游响应不是有效 PDF")
    try:
        with pymupdf.open(stream=data, filetype="pdf") as pdf:
            if pdf.needs_pass or not len(pdf):
                raise ValueError("PDF encrypted or empty")
            return len(pdf)
    except Exception:
        raise ImportFailure(422, "PDF 文件无法解析") from None


def _previous(provider, product_id, document_id):
    try:
        rows = provider_bindings.list_bindings(provider=provider, external_id=product_id)
    except (OSError, ValueError) as exc:
        raise ImportFailure(503, "本地商品关联不可读，请检查 source_bindings.json") from exc
    for row in rows:
        if row["document_id"] != document_id:
            continue
        path, indexed = provider_bindings.locate(row, provider_bindings.indexed_pdfs())
        if path:
            return {"file": path, "indexed": indexed, "stored": False, "sha256": row["sha256"],
                    "bytes": os.path.getsize(doc_utils.resolve_source(path))}
    return None


def _download(provider, product_id, document_id):
    attachment = provider_service.attachment_by_id(provider, product_id, document_id)
    if attachment.get("external"):
        raise ImportFailure(422, "此附件只提供原厂外链，请打开厂商页面后手动获取")
    detail = provider_service.product(provider, product_id, include_price=False)["detail"]
    if detail.get("provider_product_id") != product_id:
        raise ImportFailure(400, "商品编号与详情不一致")
    data = provider_service.download_attachment(provider, attachment["url"], config.EXTERNAL_MAX_BYTES)
    page_count = _page_count(data)
    md5 = hashlib.md5(data).hexdigest()
    sha256 = hashlib.sha256(data).hexdigest()
    model = str(detail.get("manufacturer_part_number") or "")
    category = (detail.get("attributes") or {}).get("catalog_name") or provider.upper()

    # 下载和解析不占锁。落盘前重新查重，避免并行请求保存两份相同内容。
    with data_guard():
        path, indexed = provider_bindings.locate({"md5": md5, "sha256": sha256}, provider_bindings.indexed_pdfs())
        stored = False
        if not path:
            path = next((row["file"] for row in provider_bindings.list_bindings(provider=provider)
                         if row["sha256"] == sha256 and provider_bindings.matches(row["file"], row)), None)
        if not path:
            path, stored = store_pdf(provider, product_id, model, data, sha256)
        provider_bindings.bind_document(
            provider=provider, external_id=product_id, document_id=document_id,
            file=path, md5=md5, sha256=sha256, name=attachment.get("name") or Path(path).name,
            kind=attachment.get("kind") or "spec", model_no=model, category=str(category), size=len(data))
    return {"file": path, "indexed": indexed, "stored": stored, "sha256": sha256,
            "bytes": len(data), "pages": page_count}


def import_document(provider: str, product_id: str, document_id: str, *,
                    spawn: Callable[[list[str]], None]) -> dict:
    # 来源停用后仍能为已验证的本地附件重试索引。在线调用另由注册表检查启用状态。
    require_capability(provider, "import", require_enabled=False)
    product_id = provider_service.validate_product_id(provider, product_id)
    if not re.fullmatch(r"[0-9a-f]{64}", document_id):
        raise ImportFailure(400, "附件标识无效")
    try:
        doc_utils.source_roots()
    except ValueError as exc:
        raise ImportFailure(409, str(exc)) from exc
    try:
        info = _previous(provider, product_id, document_id) or _download(provider, product_id, document_id)
    except (OSError, ValueError) as exc:
        raise ImportFailure(500, "保存手册或商品关联失败") from exc

    result = {"ok": True, "provider": provider, "product_id": product_id,
              "document_id": document_id, "ingest_started": False, **info}
    if not info["indexed"]:
        try:
            spawn(["--only", info["file"]])
        except (ingest_lock.IngestBusy, OSError):
            result["pending_indexing"] = True
        else:
            result["ingest_started"] = True
    return result
