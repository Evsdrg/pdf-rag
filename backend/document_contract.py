"""Format-independent static extraction and version-bound evidence locators.

This module is an independent entry point. It does not change the PDF/MD Reader,
its page numbering, file identity or old API semantics. No OCR/model/network calls.
Consume an entire iter_document iterator into a staging area before committing.
"""
from __future__ import annotations

from collections.abc import Iterator, Mapping
from contextlib import contextmanager
from dataclasses import dataclass
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import tempfile
import zipfile

from . import ebook_format

PARSER_VERSION = "pdfrag-document-v1"
DEFAULT_MAX_CHARS = 1200
MAX_CHUNK_CHARS = 32768
MAX_SOURCE_BYTES = 256 * 1024 * 1024
MAX_MARKDOWN_BYTES = 16 * 1024 * 1024
MAX_HTML_BYTES = ebook_format.MAX_MEMBER_BYTES
MAX_PDF_PAGE_CHARS = 16 * 1024 * 1024
MAX_PDF_PAGES = 100_000
MAX_UNITS = 1_000_000
MAX_RECORD_METADATA_BYTES = 128 * 1024
TEXT_SEGMENT_CHARS = 64 * 1024

FORMATS = {".pdf": "pdf", ".md": "md", ".markdown": "md", ".txt": "txt",
           ".epub": "epub", ".html": "html", ".htm": "html", ".xhtml": "html"}
SUPPORTED_SUFFIXES = frozenset(FORMATS)
PAGE_BASIS = {"pdf": "physical", "md": "h1_section", "txt": "text_segment",
              "epub": "epub_spine", "html": "html_document"}


class DocumentError(ValueError):
    """Expected document/locator failure; code is suitable for client diagnostics."""

    def __init__(self, message: str, *, code: str = "DOCUMENT_UNREADABLE"):
        super().__init__(message)
        self.code = code


@dataclass(frozen=True, slots=True)
class _Snapshot:
    path: Path
    source_name: str
    format: str
    source_sha256: str
    source_md5: str
    size: int


def _identity(s):
    # Windows os.stat reports st_ctime as creation time (win32_xstat copies
    # birthtime), while os.fstat reports NTFS ChangeTime.  Compare birthtime
    # on both sides there so stat() and fstat() describe the same file.
    if os.name == "nt":
        changed = getattr(s, "st_birthtime_ns", None)
        if changed is not None:
            return (s.st_dev, s.st_ino, s.st_size, s.st_mtime_ns, changed)
    return (s.st_dev, s.st_ino, s.st_size, s.st_mtime_ns, s.st_ctime_ns)


def _check_source(path: Path, expected):
    try:
        current = path.stat(follow_symlinks=False)
    except OSError as error:
        raise DocumentError("读取期间原件消失或不可读", code="SOURCE_CHANGED") from error
    if not stat.S_ISREG(current.st_mode) or _identity(current) != expected:
        raise DocumentError("读取期间原件发生变化，请重新索引", code="SOURCE_CHANGED")


@contextmanager
def _source_snapshot(path):
    """Hash a bounded private copy, parse only that copy, and verify source identity.

    A streaming input cannot be committed until the complete iterator finishes.
    Opening nonregular files (FIFO/device/final symlink) is rejected.
    """
    source = Path(path)
    fmt = FORMATS.get(source.suffix.lower())
    if not fmt:
        raise DocumentError("不支持的文档格式", code="UNSUPPORTED_FORMAT")
    limit = MAX_MARKDOWN_BYTES if fmt == "md" else MAX_HTML_BYTES if fmt == "html" else MAX_SOURCE_BYTES
    flags = os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NONBLOCK", 0)
    flags |= getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_BINARY", 0)
    try:
        # lstat before open rejects nonregular inputs; fstat and lstat after open
        # establish the identity, so a race replacing the path cannot be accepted.
        initial = source.stat(follow_symlinks=False)
        if not stat.S_ISREG(initial.st_mode):
            raise DocumentError("原件必须是普通文件（不接受符号链接）", code="DOCUMENT_UNREADABLE")
        if initial.st_size > limit:
            raise DocumentError("文档超过大小上限", code="DOCUMENT_TOO_LARGE")
        with tempfile.TemporaryDirectory(prefix="pdfrag-document-") as directory:
            snapshot = Path(directory) / ("source" + source.suffix.lower())
            sha = hashlib.sha256()
            md5 = hashlib.md5(usedforsecurity=False)
            count = 0
            fd = os.open(source, flags)
            with os.fdopen(fd, "rb") as stream, snapshot.open("xb") as out:
                before = os.fstat(stream.fileno())
                ident = _identity(before)
                if not stat.S_ISREG(before.st_mode) or _identity(initial) != ident:
                    raise DocumentError("打开原件时发生变化", code="SOURCE_CHANGED")
                for data in iter(lambda: stream.read(1024 * 1024), b""):
                    count += len(data)
                    if count > limit:
                        raise DocumentError("文档超过大小上限", code="DOCUMENT_TOO_LARGE")
                    sha.update(data)
                    md5.update(data)
                    out.write(data)
                if count != before.st_size or _identity(os.fstat(stream.fileno())) != ident:
                    raise DocumentError("读取期间原件发生变化", code="SOURCE_CHANGED")
            _check_source(source, ident)
            yield _Snapshot(snapshot, source.name, fmt, sha.hexdigest(), md5.hexdigest(), count)
            _check_source(source, ident)
    except DocumentError:
        raise


def parser_version_for_format(fmt: str) -> str:
    """Public parser fingerprint; collection ingestion uses it to invalidate old index rows."""
    if not isinstance(fmt, str) or fmt not in PAGE_BASIS:
        raise DocumentError("不支持的文档格式", code="UNSUPPORTED_FORMAT")
    if fmt == "pdf":
        import pymupdf
        return f"{PARSER_VERSION}/pdf-native/{pymupdf.VersionBind}"
    if fmt in ("epub", "html"):
        return f"{PARSER_VERSION}/{ebook_format.PARSER_VERSION}/{fmt}"
    return f"{PARSER_VERSION}/{fmt}"


def _budget(max_chars):
    if type(max_chars) is not int or not 1 <= max_chars <= MAX_CHUNK_CHARS:
        raise DocumentError(f"max_chars 必须为 1–{MAX_CHUNK_CHARS} 的整数", code="INVALID_DOCUMENT_CONFIG")
    return max_chars


def _display_title(meta, fallback):
    title = meta.get("title")
    if isinstance(title, list):
        title = next((value for value in title if isinstance(value, str) and value.strip()), "")
    return title.strip() if isinstance(title, str) and title.strip() else fallback


def _header(meta, **extra):
    return {"type": "document", "metadata": meta, **extra}


def _raw_block(text, unit, start=0, *, kind="paragraph", headings=(), toc=(), language="",
               fragment="", member="document", **extra):
    return {"type": "block", "text": text, "kind": kind, "heading_path": list(headings),
            "toc_path": list(toc), "language": language, **extra,
            "locator": {"member": member, "spine_index": unit, "fragment": fragment,
                        "normalized_start": start, "normalized_end": start + len(text)}}


def _warning(message, unit=None, **extra):
    result = {"type": "warning", "message": message, **extra}
    if unit is not None:
        result["spine_index"] = unit
    return result


def _pdf_records(snapshot):
    from . import doc_utils
    with doc_utils.open_pdf(snapshot.path) as doc:
        if not doc.is_pdf:
            raise DocumentError("原件不是 PDF", code="UNSUPPORTED_FORMAT")
        if doc.needs_pass or doc.is_encrypted:
            raise DocumentError("PDF 已加密，不能读取", code="DOCUMENT_ENCRYPTED")
        if doc.page_count > MAX_PDF_PAGES:
            raise DocumentError("PDF 页数超过上限", code="DOCUMENT_TOO_LARGE")
        meta = {key: value for key, value in (doc.metadata or {}).items()
                if isinstance(value, str) and value}
        yield _header(meta, total_units=doc.page_count)
        toc_by_page = {}
        try:
            headings = []
            for entry in doc.get_toc():
                level, title, number = entry[:3]
                if not (isinstance(level, int) and 1 <= level <= 100
                        and isinstance(title, str) and 1 <= number <= doc.page_count):
                    continue
                headings = [h for h in headings if h[0] < level] + [(level, title)]
                path = [h[1] for h in headings]
                toc_by_page.setdefault(number, []).append(path)
                yield {"type": "navigation", "title": title, "path": path,
                       "physical_page": number, "spine_index": number, "level": level}
        except Exception:
            yield _warning("PDF 目录不可读，仍使用原生页文本")
        current_path = []
        for number, page in enumerate(doc, 1):
            if number in toc_by_page:
                # Multiple outlines on one physical page may refer to different
                # intra-page locations. A physical page locates evidence; the first
                # outline is a hint, not a precise within-page anchor.
                current_path = toc_by_page[number][0]
            text = page.get_text("text").strip()
            if len(text) > MAX_PDF_PAGE_CHARS:
                raise DocumentError("PDF 单页提取文字超过上限", code="DOCUMENT_TOO_LARGE")
            if text:
                yield _raw_block(text, number, kind="page", headings=current_path,
                                 toc=current_path)
            else:
                yield _warning("PDF 页无原生文字；本入口不会触发 OCR", number,
                               code="PAGE_TEXT_EMPTY", physical_page=number)


def _md_records(snapshot):
    # Use existing Markdown cleaning & h1_section rule exactly (for valid UTF-8).
    # Its implementation materializes the input; cap this adapter independently.
    from . import doc_utils
    raw = snapshot.path.read_text(encoding="utf-8")
    meta, _ = doc_utils.split_md_frontmatter(raw)
    pages = doc_utils.md_pages_from_text(raw)
    toc = doc_utils.md_headings(pages)
    if not meta.get("title"):
        title = next((h["title"] for h in toc if h["level"] == 1), "")
        if title:
            meta["title"] = title
    yield _header(meta, total_units=len(pages))
    for h in toc:
        yield {"type": "navigation", "title": h["title"], "spine_index": h["page"],
               "normalized_start": h["offset"], "level": h["level"]}
    by_page = {}
    for h in toc:
        by_page.setdefault(h["page"], []).append(h)
    headings = []
    for number, text in enumerate(pages, 1):
        if not text:
            yield _warning("Markdown 节无可提取文字", number, code="PAGE_TEXT_EMPTY")
            continue
        offset = 0
        for h in by_page.get(number, ()):
            start = h["offset"]
            if start > offset:
                yield _raw_block(text[offset:start], number, offset,
                                 headings=[t for _, t in headings],
                                 fragment=f"heading-offset-{offset}")
            end = text.find("\n", start)
            end = len(text) if end < 0 else end + 1
            headings = [(d, t) for d, t in headings if d < h["level"]] + [(h["level"], h["title"])]
            yield _raw_block(text[start:end], number, start, kind="heading",
                             headings=[t for _, t in headings],
                             fragment=f"heading-offset-{start}")
            offset = end
        if offset < len(text):
            yield _raw_block(text[offset:], number, offset, headings=[t for _, t in headings],
                             fragment=f"section-offset-{offset}")


def _txt_records(snapshot):
    with snapshot.path.open("rb") as stream:
        bom = stream.read(4)
    # UTF-8 and BOM-marked UTF-16/32 only. No silent replacement or guessing.
    if bom.startswith((b"\xff\xfe\x00\x00", b"\x00\x00\xfe\xff")):
        encoding = "utf-32"
    elif bom.startswith((b"\xff\xfe", b"\xfe\xff")):
        encoding = "utf-16"
    else:
        encoding = "utf-8-sig"
    yield _header({"encoding": encoding})
    number = 0
    found = False
    with snapshot.path.open(encoding=encoding, newline=None) as stream:
        pending = ""
        while True:
            line = stream.readline(TEXT_SEGMENT_CHARS)
            if not line:
                break
            if "\x00" in line:
                raise DocumentError("TXT 含 NUL，可能不是文本文件", code="DOCUMENT_UNREADABLE")
            if pending and len(pending) + len(line) > TEXT_SEGMENT_CHARS:
                number += 1
                if number > MAX_UNITS:
                    raise DocumentError("TXT 单元数量超过上限", code="DOCUMENT_TOO_LARGE")
                found = found or bool(pending.strip())
                if pending.strip():
                    yield _raw_block(pending, number)
                pending = ""
            pending += line
            # Blank lines define natural boundaries; very long lines are capped.
            if not line.strip() or len(pending) >= TEXT_SEGMENT_CHARS:
                number += 1
                if number > MAX_UNITS:
                    raise DocumentError("TXT 单元数量超过上限", code="DOCUMENT_TOO_LARGE")
                found = found or bool(pending.strip())
                if pending.strip():
                    yield _raw_block(pending, number)
                pending = ""
        if pending:
            number += 1
            if number > MAX_UNITS:
                raise DocumentError("TXT 单元数量超过上限", code="DOCUMENT_TOO_LARGE")
            found = found or bool(pending.strip())
            if pending.strip():
                yield _raw_block(pending, number)
    if not found:
        yield _warning("TXT 无可提取文字", code="DOCUMENT_TEXT_EMPTY")


def _html_records(snapshot):
    root = ebook_format.tree(snapshot.path.read_bytes())
    title = next(ebook_format.nodes(root, "title"), None)
    yield _header({"title": ebook_format.norm(ebook_format.render(title)) if title else ""}, total_units=1)
    found = False
    for block in ebook_format.block_records(root, "document", 1, True, [], snapshot.source_sha256, ""):
        found = True
        yield block
    if not found:
        yield _warning("HTML 无可提取文字", 1, code="DOCUMENT_TEXT_EMPTY")


def _epub_records(snapshot):
    yield from ebook_format.parse_epub(snapshot.path, snapshot.source_sha256, snapshot.source_md5)


# Match a standalone short heading line only, not an arbitrary occurrence of 第…回.
# Inferred labels never masquerade as a real NCX/navigation entry.
_CHAPTER = re.compile(
    r"(?m)^[ \t\u3000]*第[ \t\u3000]*[零〇一二三四五六七八九十百千兩两\d]{1,16}"
    r"[ \t\u3000]*[回章卷節节](?:[ \t\u3000：:]+[^\r\n]{0,100})?[ \t\u3000]*(?=\n|$)"
)


def _chapter_ranges(text, enable):
    """Yield contiguous ranges plus any inferred heading, preserving exact offsets."""
    offset = 0
    if enable:
        for m in _CHAPTER.finditer(text):
            if m.start() > offset:
                yield offset, m.start(), None
            yield m.start(), m.end(), m.group().strip()
            offset = m.end()
    if offset < len(text):
        yield offset, len(text), None


def _chunk_ranges(text, start, end, max_chars):
    """Bounded, non-overlapping slices. Prefer a paragraph/sentence boundary."""
    while start < end:
        stop = min(end, start + max_chars)
        if stop < end and max_chars >= 8:
            floor = start + max_chars // 2
            # Exclude stop itself so a matched multi-character marker stays in budget.
            for marker in ("\n\n", "\n", "。", "！", "？", "；", ". ", "! ", "? ", " "):
                idx = text.rfind(marker, floor, stop)
                if idx >= floor:
                    stop = idx + len(marker)
                    break
        yield start, stop
        start = stop


def _digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _iter_snapshot(snapshot, max_chars, version):
    fmt = snapshot.format
    basis = PAGE_BASIS[fmt]
    factory = {"pdf": _pdf_records, "md": _md_records, "txt": _txt_records,
               "html": _html_records, "epub": _epub_records}[fmt]
    current_unit = 0
    block_number = 0
    chapter_hint = None
    last_toc = []
    last_heading = []
    for record in factory(snapshot):
        kind = record["type"]
        # Metadata is repeated on chunking and must not amplify a pathological
        # heading/link/anchor list. Reject explicit oversize instead of losing anchors.
        overhead = {key: value for key, value in record.items() if key != "text"}
        if len(json.dumps(overhead, ensure_ascii=False, separators=(",", ":")).encode()) > MAX_RECORD_METADATA_BYTES:
            raise DocumentError("文档结构元数据超过上限", code="DOCUMENT_TOO_LARGE")
        if kind == "document":
            meta = record.get("metadata", {})
            header = {**record, "format": fmt, "title": _display_title(meta, Path(snapshot.source_name).stem),
                      "metadata": meta, "source_sha256": snapshot.source_sha256,
                      "source_md5": snapshot.source_md5, "source_bytes": snapshot.size,
                      "parser_version": version, "page_basis": basis, "max_chars": max_chars}
            if "spine_count" in header:
                header["total_units"] = header["spine_count"]
            yield header
        elif kind != "block":
            yield {**record, "format": fmt, "page_basis": basis}
        else:
            text = record["text"]
            loc = record["locator"]
            unit = loc["spine_index"]
            if not 1 <= unit <= MAX_UNITS or unit < current_unit:
                raise DocumentError("文档定位单元超限或顺序异常", code="DOCUMENT_TOO_LARGE")
            if unit != current_unit:
                current_unit, block_number = unit, 0
            offset = loc["normalized_start"]
            headings = record.get("heading_path", [])
            toc = record.get("toc_path", [])
            if record.get("kind") == "heading" or (toc and toc != last_toc) or (headings and headings != last_heading):
                chapter_hint = None
            last_toc, last_heading = toc, headings
            infer = fmt in ("txt", "epub", "html") and record.get("kind") != "heading" and not record.get("note")
            for begin, finish, hint in _chapter_ranges(text, infer):
                if hint:
                    chapter_hint = hint
                for a, b in _chunk_ranges(text, begin, finish, max_chars):
                    chunk = text[a:b]
                    if not chunk.strip():
                        continue
                    block_number += 1
                    result_loc = {
                        "source_sha256": snapshot.source_sha256, "source_md5": snapshot.source_md5,
                        "parser_version": version, "format": fmt, "page_basis": basis,
                        "member": loc["member"], "spine_index": unit, "block_index": block_number,
                        "fragment": loc.get("fragment", ""), "normalized_start": offset + a,
                        "normalized_end": offset + b, "text_sha256": _digest(chunk),
                        "max_chars": max_chars,
                    }
                    if loc.get("anchors"):
                        result_loc["anchors"] = loc["anchors"]
                    if fmt == "pdf":
                        result_loc["physical_page"] = unit
                    path = list(headings)
                    if chapter_hint and chapter_hint not in path:
                        path.append(chapter_hint)
                    item = {key: value for key, value in record.items()
                            if key not in {"text", "locator", "kind", "heading_path"}}
                    item.update(type="block", text=chunk, kind="heading" if hint else record.get("kind", "paragraph"),
                                heading_path=path, toc_path=toc, locator=result_loc,
                                format=fmt, page_basis=basis)
                    if record.get("links"):
                        # Hyperlinks refer to the parent semantic block; they may
                        # not occur in the clipped chunk itself.
                        item["links_scope"] = "parent_semantic_block"
                    if chapter_hint:
                        item["chapter_hint"] = chapter_hint
                        item["chapter_hint_source"] = "inferred_line"
                    yield item


def _translate(error):
    if isinstance(error, DocumentError):
        return error
    if isinstance(error, ebook_format.ParseError):
        message = str(error)
        if any(word in message.lower() for word in ("protected", "drm", "encrypted", "encryption")):
            return DocumentError(message, code="DOCUMENT_ENCRYPTED")
        return DocumentError(message, code="DOCUMENT_UNREADABLE")
    if isinstance(error, UnicodeError):
        return DocumentError("文档编码无法读取，不使用静默替换", code="DOCUMENT_ENCODING_INVALID")
    if isinstance(error, zipfile.BadZipFile):
        return DocumentError("EPUB 压缩包损坏", code="DOCUMENT_UNREADABLE")
    return DocumentError("文档解析失败", code="DOCUMENT_UNREADABLE")


def iter_document(path, *, max_chars: int = DEFAULT_MAX_CHARS) -> Iterator[dict]:
    """Generate document header, navigation/warnings and bounded evidence blocks.

    Locator offsets are Unicode codepoint offsets into the normalized source
    unit, not byte offsets or PDF coordinates. Units/blocks are 1-based. Format
    adapters may hold one bounded resource in memory (MD a bounded entire file).
    """
    max_chars = _budget(max_chars)
    try:
        with _source_snapshot(path) as snap:
            yield from _iter_snapshot(snap, max_chars, parser_version_for_format(snap.format))
    except DocumentError:
        raise
    except Exception as error:
        raise _translate(error) from error


def _validate_locator(locator):
    if not isinstance(locator, Mapping):
        raise DocumentError("定位信息必须为对象", code="INVALID_LOCATOR")
    for key, pattern in (("source_sha256", r"[0-9a-f]{64}"),
                         ("source_md5", r"[0-9a-f]{32}"), ("text_sha256", r"[0-9a-f]{64}")):
        if not isinstance(locator.get(key), str) or not re.fullmatch(pattern, locator[key]):
            raise DocumentError("定位摘要缺失或无效", code="INVALID_LOCATOR")
    for name in ("parser_version", "format", "page_basis", "member", "fragment"):
        if not isinstance(locator.get(name), str):
            raise DocumentError("定位字段缺失或无效", code="INVALID_LOCATOR")
    for name in ("spine_index", "block_index"):
        if type(locator.get(name)) is not int or locator[name] < 1:
            raise DocumentError("定位序号无效", code="INVALID_LOCATOR")
    a, b = locator.get("normalized_start"), locator.get("normalized_end")
    if type(a) is not int or type(b) is not int or not 0 <= a < b:
        raise DocumentError("定位文本范围无效", code="INVALID_LOCATOR")
    try:
        max_chars = _budget(locator.get("max_chars"))
    except DocumentError as error:
        raise DocumentError("定位分块参数无效", code="INVALID_LOCATOR") from error
    if b - a > max_chars:
        raise DocumentError("定位范围超过分块预算", code="INVALID_LOCATOR")
    return max_chars


def read_locator(path, locator: Mapping) -> str:
    """Read exactly a previously indexed chunk; never return unchecked new text."""
    max_chars = _validate_locator(locator)
    try:
        with _source_snapshot(path) as snap:
            # Verify both digests, independent of a stale index or caller-supplied path.
            if (snap.source_sha256, snap.source_md5) != (locator["source_sha256"], locator["source_md5"]):
                raise DocumentError("原件版本与定位不一致，请重新索引", code="SOURCE_CHANGED")
            version = parser_version_for_format(snap.format)
            if (locator["parser_version"] != version or locator["format"] != snap.format
                    or locator["page_basis"] != PAGE_BASIS[snap.format]):
                raise DocumentError("解析器或文档定位版本不一致，请重新索引", code="LOCATOR_VERSION_MISMATCH")
            # Re-run the exact adapter/chunker. No member/fragment from the caller
            # is ever used as a filesystem path or a network URL.
            records = _iter_snapshot(snap, max_chars, version)
            try:
                for record in records:
                    if record["type"] != "block":
                        continue
                    actual = record["locator"]
                    if (actual["spine_index"], actual["block_index"]) == (locator["spine_index"], locator["block_index"]):
                        if actual != dict(locator):
                            raise DocumentError("定位字段或文本摘要不匹配", code="INVALID_LOCATOR")
                        return record["text"]
            finally:
                records.close()
            raise DocumentError("定位不存在，请重新检索", code="INVALID_LOCATOR")
    except DocumentError:
        raise
    except Exception as error:
        raise _translate(error) from error
