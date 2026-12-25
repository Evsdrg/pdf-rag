"""PDF 页面文本提取、表格 markdown 化、共享读页逻辑。

除 PDF 外也处理 Markdown(.md):按一级标题切成"伪页",与 PDF 的页概念对齐,
使搜索/读页/书签三处接口对两种格式行为一致。
"""
import json
import ntpath
import os
import re
import stat
from collections.abc import Iterable, Iterator
from functools import lru_cache
from pathlib import Path

from . import config, fs_compat, index_profile


def _clear_exception_frames(error) -> None:
    """Drop references held by an exception traceback before re-raising.

    PyMuPDF keeps the failed document stream in its traceback frames; on
    Windows that leaves the source file locked until the exception is freed.
    """
    seen = set()
    stack = [error]
    while stack:
        current = stack.pop()
        if current is None or id(current) in seen:
            continue
        seen.add(id(current))
        stack.append(current.__context__)
        stack.append(current.__cause__)
        tb = current.__traceback__
        while tb is not None:
            try:
                tb.tb_frame.clear()
            except RuntimeError:
                pass
            tb = tb.tb_next
        current.__traceback__ = None
        current.__context__ = None
        current.__cause__ = None


def open_pdf(path):
    """Open a PDF path without leaking its handle when PyMuPDF rejects it."""
    import pymupdf
    try:
        return pymupdf.open(str(path))
    except Exception as error:
        _clear_exception_frames(error)
        raise


def open_pdf_bytes(data: bytes):
    """Open PDF bytes in memory, so the source file is not locked on Windows."""
    import pymupdf
    try:
        return pymupdf.open(stream=data, filetype="pdf")
    except Exception as error:
        _clear_exception_frames(error)
        raise


def resolve_under(root: str, rel: str) -> str:
    """把客户端传入的相对路径解析到 root 之下,越界抛 FileNotFoundError。

    /api/pdf、/api/page 与 MCP 读页的 file 参数直接来自客户端。os.path.join
    遇到绝对路径会**丢弃前半段**("file=/etc/passwd" 直接读系统文件),带 ../
    则穿出语料库 —— 不设防时这些等价于任意文件读。反斜杠先归一为正斜杠:
    Linux 把 `..\\..\\x` 当普通文件名放行,而它在 Windows 语义下是穿越,
    归一后两种平台都按穿越拦截(fail-closed;本语料没有含反斜杠的文件名)。
    """
    rel = rel.replace("\\", "/")
    if (rel.startswith("/") or ntpath.splitdrive(rel)[0] or "\x00" in rel
            or (os.name == "nt" and fs_compat.is_windows_reserved(rel))):
        raise FileNotFoundError(f"非法的库内相对路径: {rel}")
    root_real = os.path.realpath(root)
    full = os.path.realpath(os.path.join(root_real, rel))
    if not fs_compat.contains_path(root_real, full):
        raise FileNotFoundError(f"路径越界: {rel}")
    return full


EXTERNAL_FILE_PREFIX = "external/"
NAMED_ROOT_PREFIX = EXTERNAL_FILE_PREFIX + "@roots/"
MD_SUFFIXES = (".md", ".markdown")
RESERVED_SOURCE_ERROR = "PDF_ROOT/external 是保留路径,请将外部手册放入 EXTERNAL_ROOT"
_RESERVED_EXTERNAL_ERROR = "EXTERNAL_ROOT/@roots 是保留路径,请移走冲突目录"


@lru_cache(maxsize=1)
def _named_roots(raw: str) -> dict[str, str]:
    """仅缓存部署配置的解析结果。挂载、软链接和目录权限必须按当前现场检查。"""
    def unique(pairs):
        if len({key.casefold() for key, _ in pairs}) != len(pairs):
            raise ValueError("EXTERNAL_ROOTS_JSON 中的存储根名称重复")
        return dict(pairs)

    try:
        named = json.loads(raw, object_pairs_hook=unique)
    except (TypeError, json.JSONDecodeError) as exc:
        raise ValueError("EXTERNAL_ROOTS_JSON 必须是 JSON 对象") from exc
    if not isinstance(named, dict):
        raise ValueError("EXTERNAL_ROOTS_JSON 必须是 JSON 对象")
    for key, path in named.items():
        if key.casefold() == "default" or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}", key):
            raise ValueError("EXTERNAL_ROOTS_JSON 中的存储根名称无效或保留")
        if not isinstance(path, str) or "\x00" in path or not os.path.isabs(path):
            raise ValueError(f"外部存储根 {key} 必须是非空绝对路径")
    return named


def external_roots() -> dict[str, str]:
    """返回所有外部根的真实绝对路径，不创建目录，不把缺失的挂载替换为默认根。"""
    named = _named_roots(config.EXTERNAL_ROOTS_JSON)
    roots: dict[str, Path] = {}
    internal = Path(config.PDF_ROOT).resolve()
    db = Path(config.DB_PATH).resolve() if named else None
    for key, path in {"default": config.EXTERNAL_ROOT, **named}.items():
        root = Path(path).resolve()
        if any(root.is_relative_to(other) or other.is_relative_to(root) for other in (internal, *roots.values())):
            raise ValueError("PDF_ROOT 与 EXTERNAL_ROOT 及所有命名存储根必须互不嵌套")
        # 新增的命名根还需避开索引，否则连接数据库就可能创建缺失的挂载点。
        if key != "default" and db is not None and (root.is_relative_to(db) or db.is_relative_to(root)):
            raise ValueError("命名存储根与 DB_PATH 必须互不嵌套")
        roots[key] = root
    return {key: str(path) for key, path in roots.items()}


def source_roots() -> tuple[str, str]:
    """校验所有来源，兼容旧调用方的 (普通根, 默认外部根) 二元返回。"""
    return os.path.realpath(config.PDF_ROOT), external_roots()["default"]


def external_prefix(root_id: str) -> str:
    if root_id == "default":
        return EXTERNAL_FILE_PREFIX
    if root_id not in _named_roots(config.EXTERNAL_ROOTS_JSON):
        raise ValueError("未知的外部存储根")
    return f"{NAMED_ROOT_PREFIX}{root_id}/"


def _check_relative(rel: str) -> None:
    if ("\x00" in rel or "\\" in rel or re.search(r"(?:^|/)[a-zA-Z]:", rel)
            or any(part in ("", ".", "..") for part in rel.split("/"))
            or (os.name == "nt" and fs_compat.is_windows_reserved(rel))):
        raise FileNotFoundError("非法的库内相对路径")


def external_parts(rel: str) -> tuple[str, str]:
    """只接受完整的外部逻辑路径，保留命名空间下的错误不能回落到默认根。"""
    rel = rel.replace("\\", "/")
    _check_relative(rel)
    if not rel.startswith(EXTERNAL_FILE_PREFIX):
        raise FileNotFoundError("不是外部文档路径")
    physical = rel[len(EXTERNAL_FILE_PREFIX):]
    marker, _, rest = physical.partition("/")
    if marker.casefold() != "@roots":
        return "default", physical
    root_id, _, physical = rest.partition("/")
    if marker != "@roots" or not physical or root_id not in _named_roots(config.EXTERNAL_ROOTS_JSON):
        raise FileNotFoundError("外部存储根未配置或路径无效")
    return root_id, physical


def require_source_directory(root: str) -> None:
    if not os.path.isdir(root) or not os.access(root, os.R_OK | os.X_OK):
        raise FileNotFoundError("源手册目录不存在或不可读，请检查挂载")


def source_directories(*, internal: bool, external: bool,
                       indexed: Iterable[str] = ()) -> Iterator[tuple[str, str]]:
    """扫描时只打开所选来源。先验证历史引用，避免掉配置后把整根当作删除。"""
    roots = external_roots()
    if internal:
        root = os.path.realpath(config.PDF_ROOT)
        require_source_directory(root)
        if os.path.lexists(os.path.join(root, "external")):
            raise ValueError(RESERVED_SOURCE_ERROR)
        yield root, ""
    if not external:
        return
    used = {external_parts(rel)[0] for rel in indexed if rel.replace("\\", "/").startswith(EXTERNAL_FILE_PREFIX)}
    for key, root in roots.items():
        if key == "default":
            # 普通库首次使用时，旧的 data/external 可能还没创建。
            if (internal or len(roots) > 1) and key not in used and not os.path.lexists(config.EXTERNAL_ROOT):
                continue
        require_source_directory(root)
        yield root, external_prefix(key)


def resolve_source(rel: str) -> str:
    """按索引中的逻辑路径解析本地手册或外部来源文档。"""
    normalized = rel.replace("\\", "/")
    try:
        roots = external_roots()
        if not normalized.startswith(EXTERNAL_FILE_PREFIX):
            _check_relative(normalized)
            return resolve_under(config.PDF_ROOT, normalized)
        key, physical = external_parts(normalized)
    except ValueError as exc:
        raise FileNotFoundError("外部存储根配置无效") from exc
    if key != "default":
        require_source_directory(roots[key])
        if os.path.lexists(os.path.join(roots["default"], "@roots")):
            raise FileNotFoundError(_RESERVED_EXTERNAL_ERROR)
    return resolve_under(roots[key], physical)


def source_relative(root: str, full: str, *, external: bool = False) -> str:
    """从已知物理根反查逻辑路径，不猜测未注册的外部存储根。"""
    real_root = os.path.realpath(root)
    rel = os.path.relpath(os.path.realpath(full), real_root).replace(os.sep, "/")
    _check_relative(rel)
    if not external:
        if rel.startswith(EXTERNAL_FILE_PREFIX):
            raise ValueError(RESERVED_SOURCE_ERROR)
        return rel
    real = os.path.normcase(real_root)
    for key, path in external_roots().items():
        if os.path.normcase(path) == real:
            if key == "default" and rel.partition("/")[0].casefold() == "@roots":
                raise ValueError(_RESERVED_EXTERNAL_ERROR)
            return external_prefix(key) + rel
    raise ValueError("未知的外部存储根")


def iter_pdfs(root: str, *, exclude: tuple[str, ...] = ()):
    """入库和状态共用同一物理清单；不完整的扫描不能用来判断删除。"""
    def scan_failed(exc):
        raise exc

    excluded = tuple(os.path.realpath(path) for path in exclude)
    for directory, subdirs, names in os.walk(root, onerror=scan_failed):
        if (directory == root and root == os.path.realpath(config.EXTERNAL_ROOT)
                and any(name.casefold() == "@roots" for name in (*subdirs, *names))):
            raise ValueError(_RESERVED_EXTERNAL_ERROR)
        permitted = []
        for name in subdirs:
            if name in config.SKIP_DIRS:
                continue
            child = os.path.join(directory, name)
            if any(fs_compat.contains_path(item, os.path.realpath(child)) for item in excluded):
                continue
            # A Windows junction is not necessarily classified as a symlink by
            # os.walk. Reject the scan rather than silently treating an old
            # indexed subtree as deleted or traversing outside its source root.
            if os.path.isjunction(child):
                raise ValueError("手册目录包含 junction，拒绝扫描；请配置独立存储根")
            permitted.append(name)
        subdirs[:] = permitted
        for name in names:
            if not name.lower().endswith((".pdf", *MD_SUFFIXES)):
                continue
            full = os.path.join(directory, name)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            _check_relative(rel)
            # os.walk 不跟随目录链接，文件链接仍须单独检查是否越过所属根。
            mode = os.lstat(full).st_mode
            if stat.S_ISLNK(mode):
                mode = os.stat(resolve_under(root, rel)).st_mode
            if not stat.S_ISREG(mode):
                raise ValueError("手册原件不是普通文件")
            yield full, rel


# ---------- Markdown ----------


def is_markdown(path: str) -> bool:
    return path.lower().endswith(MD_SUFFIXES)


_MD_IMG_RE = re.compile(r"!\[[^\]]*\]\([^)]*\)")
_MD_COLOR_RE = re.compile(r"\$\\color\{#[0-9A-Fa-f]{3,8}\}\{([^}]*)\}\$")
_MD_LINK_RE = re.compile(r"\[([^\]]+)\]\([^)]*\)")


def split_md_frontmatter(text: str) -> tuple[dict[str, str], str]:
    """分离 Markdown 顶部 YAML frontmatter，仅用标准库解析顶层 key: value 标量。"""
    raw = text.lstrip("\ufeff")
    lines = raw.splitlines(keepends=True)
    if not lines or lines[0].strip() != "---":
        return {}, text
    end_idx = None
    for idx in range(1, len(lines)):
        if lines[idx].strip() in ("---", "..."):
            end_idx = idx
            break
    if end_idx is None:
        return {}, text
    meta: dict[str, str] = {}
    for line in lines[1:end_idx]:
        if line[:1] in (" ", "\t"):
            continue
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or ":" not in stripped:
            continue
        key, val = stripped.split(":", 1)
        key = key.strip().lower()
        val = val.strip()
        if len(val) >= 2 and val[0] == val[-1] and val[0] in ("'", '"'):
            val = val[1:-1].strip()
        if key and val:
            meta[key] = val
    return meta, "".join(lines[end_idx + 1:])


_MD_FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,})(.*)$")
_MD_HEADING = re.compile(r"^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$")
_MD_INLINE_CODE = re.compile(r"(?<!`)`([^`\n]+)`(?!`)")


def _md_lines(text: str):
    """清理、分页和目录共用围栏状态。关闭围栏须同符、至少等长且独占一行。"""
    fence = ""
    for line in text.splitlines(keepends=True):
        match = _MD_FENCE.match(line)
        code = bool(fence or match)
        if match:
            marker, tail = match.groups()
            if not fence:
                fence = marker
            elif marker.startswith(fence) and not tail.strip():
                fence = ""
        yield line, code


def clean_md(text: str) -> str:
    """剥离 frontmatter、清理行内标记,但不重写代码块中的正文和围栏。"""
    _, text = split_md_frontmatter(text)
    cleaned = []
    for line, code in _md_lines(text):
        if not code:
            line = _MD_IMG_RE.sub("", line)
            line = _MD_COLOR_RE.sub(r"\1", line)
            line = _MD_LINK_RE.sub(r"\1", line)
            line = re.sub(r"\*\*([^*]+)\*\*", r"\1", line)
            line = _MD_INLINE_CODE.sub(r"\1", line)
            line = re.sub(r"[ \t]+\n", "\n", line)
            if line == "\n" and cleaned and cleaned[-1] == "\n":
                continue
        cleaned.append(line)
    return "".join(cleaned).strip()


def split_md_pages(text: str) -> list[str]:
    """仅围栏外的一级标题开启伪页。"""
    pages, cur = [], []
    for line, code in _md_lines(text):
        if not code and line.startswith("# ") and cur:
            if body := "".join(cur).strip():
                pages.append(body)
            cur = []
        cur.append(line)
    if body := "".join(cur).strip():
        pages.append(body)
    return pages or [text.strip()]


def md_pages_from_text(raw: str) -> list[str]:
    return split_md_pages(clean_md(raw))


def md_pages(path: str) -> list[str]:
    return md_pages_from_text(Path(path).read_text(encoding="utf-8", errors="ignore"))


def md_headings(pages: list[str]) -> list[dict]:
    out = []
    for i, page in enumerate(pages, 1):
        offset = 0
        for line, code in _md_lines(page):
            if not code and (match := _MD_HEADING.match(line)):
                out.append({"level": len(match[1]), "title": match[2].strip(),
                            "page": i, "offset": offset})
            offset += len(line)
    return out


def md_outline(path: str) -> list[dict]:
    """取 Markdown 标题结构(章节 + 页码),对齐 PDF 的 get_toc()。"""
    return [{k: v for k, v in heading.items() if k != "offset"}
            for heading in md_headings(md_pages(path))]


# "…系列" 之前的部分即产品/系列名: "Lierda LTE Standard(L) 系列 …" → "Lierda LTE Standard(L)"
# "FS8025B系列USB的PD…" → "FS8025B"。只用于展示,不写索引。
_SERIES_RE = re.compile(r"^(.*?)\s*系列")


def product_label(name_or_path: str) -> str:
    """从文件名派生产品/系列名,供展示用。

    为什么不在入库时填进 model_no:model_no 参与检索的跨版本文档去重
    (retrieval._same_document 要求型号完全一致才合并)。给同系列的多个不同
    主题文档填同一个系列名,会让它们因正文相似而被误判为同一文档、静默合并
    (实测 41 份 Lierda 文档会产生 296 对误合并)。故此处只在展示层派生。
    """
    stem = Path(name_or_path).stem
    m = _SERIES_RE.match(stem)
    label = m.group(1).strip() if m else ""
    # 兜底:文件以 "品牌_型号_…" 下划线命名且首段像型号时取首段
    if not label:
        head = stem.split("_")[0].strip()
        if head and head.isascii() and any(c.isdigit() for c in head):
            label = head
    return label


def version_key(v: str) -> tuple:
    """版本字符串 → 可比较的 tuple(数字优先,字母转序)。

    放在这里供 ingest(写索引)与 retrieval(多版本去重)共用 ——
    历史上两处各写了一份,容易出现行为漂移。
    """
    if not v:
        return (0,)
    if v[0].isdigit():
        return (1,) + tuple(int(x) for x in re.findall(r"\d+", v))
    return (2, ord(v[0]))


def title_key(title: str) -> str:
    """文档标题指纹:去掉版本号/页码等差异,用于识别同文档多版本"""
    t = re.sub(r"[Vv]\d+(\.\d+)*", "", title)
    t = re.sub(r"Rev\.?\s*[A-Za-z]+", "", t)
    t = re.sub(r"\s*\d+\s*$", "", t)
    t = re.sub(r"\s+", "", t)
    return t[:60]


def title_sim(a: str, b: str) -> float:
    """标题相似度(字符 bigram Jaccard),用于识别首页格式不同的同文档多版本"""
    def grams(s: str) -> set:
        s = re.sub(r"\s+", "", s).lower()
        return {s[i:i + 2] for i in range(len(s) - 1)}
    x, y = grams(a), grams(b)
    if not x or not y:
        return 0.0
    return len(x & y) / len(x | y)


def block_sim(a: str, b: str) -> float:
    """块文本相似度(截断 1500 字符的 bigram Jaccard),用于判断两个文件是否同一文档"""
    def grams(s: str) -> set:
        s = re.sub(r"\s+", "", s).lower()[:1500]
        return {s[i:i + 2] for i in range(len(s) - 1)}
    x, y = grams(a), grams(b)
    if not x or not y:
        return 0.0
    return len(x & y) / len(x | y)


def clean_cell(c) -> str:
    if c is None:
        return ""
    return " ".join(str(c).split())


def table_to_md(rows) -> str:
    """find_tables 的单元格矩阵 → markdown 表格文本。垃圾表(内容率过低)返回空串。

    合并单元格会在矩阵里展开成幽灵空列(某几行有值、其余行全空),不处理就会产生
    大量 "| a |  |  | b |" 的错列文本 —— 实测这类模式占索引块的 18.5%,既污染
    正文也浪费嵌入。这里按列的有效填充率丢弃稀疏列。
    """
    if not rows:
        return ""
    rows = [[clean_cell(c) for c in row] for row in rows]
    rows = [r for r in rows if any(c for c in r)]
    if not rows:
        return ""
    ncols = max(len(r) for r in rows)
    norm = [r + [""] * (ncols - len(r)) for r in rows]
    # 有效内容率过低 → 视为误检的垃圾表(基于原始矩阵,避免压缩后虚高)
    raw_total = len(norm) * ncols
    raw_filled = sum(1 for r in norm for c in r if c)
    ratio = raw_filled / raw_total
    min_ratio = config.get("table_min_ratio")
    if ratio < min_ratio or (len(norm) <= 4 and ratio < min_ratio * 3):
        return ""
    nrows = len(norm)
    # 只丢弃"全空列"(合并单元格展开产生的冗余列)。
    # 曾尝试进一步丢弃"稀疏列"(填充率<20%),实测错列数几乎不降(17→16、56→56),
    # 却把变体对比表的真实数据砍掉(IP2111A 那份 11033→7098 字符),故不做。
    keep_cols = [ci for ci in range(ncols) if any(norm[ri][ci] for ri in range(nrows))]
    if not keep_cols:
        return ""
    norm = [[r[ci] for ci in keep_cols] for r in norm]
    # 丢掉压缩后与前一列完全重复的列(合并单元格被拆成多列的另一种表现;
    # 仅当该列在所有非空处都与前一列相同时才算重复,不会误伤真实重复数据)
    dedup = [0]
    for ci in range(1, len(norm[0])):
        if any(norm[ri][ci] and norm[ri][ci] != norm[ri][dedup[-1]] for ri in range(nrows)):
            dedup.append(ci)
    norm = [[r[ci] for ci in dedup] for r in norm]
    if not norm[0] or not any(norm[0]):
        return ""

    def fmt(r):
        return "| " + " | ".join(r) + " |"

    out = [fmt(norm[0]), "|" + "---|" * len(norm[0])]
    out += [fmt(r) for r in norm[1:]]
    return "\n".join(out)


def page_text_with_tables(page, text: str | None = None, warnings: list | None = None,
                          *, numbered: bool = True) -> str:
    """读页、串行入库、队列入库共用原生表提取；开关不增加任何 OCR 请求。"""
    text = page.get_text("text").strip() if text is None else text.strip()
    try:
        # PyMuPDF 2.2 的布局推理在部分手册上会直接终止进程，Python 异常处理无法兜底。
        # 仅此调用采用原生线框检测；不改变进程全局布局设置，也不跳过后续坐标核验。
        tables = page.find_tables(use_layout=False).tables
        verify = config.get("table_regions")
        if verify and tables:
            from .table_regions import native_rows
            words = page.get_text("words")
        for i, table in enumerate(tables, 1):
            rows = native_rows(table, words) if verify else table.extract()
            md = table_to_md(rows)
            if md:
                label = f"表格{i}" if numbered else "表格"
                text += f"\n\n[{label}]\n{md}"
            if verify and (not md or len(rows) < len(table.rows)) and warnings is not None:
                warnings.append({"code": "TABLE_UNCERTAIN",
                                 "message": f"表格{i}部分或全部行无法确认列位，未转换为表格"})
    except Exception:
        if warnings is not None:
            warnings.append({"code": "TABLE_EXTRACTION_FAILED", "message": "表格提取失败,保留原生文本"})
    return text


def lexical_page_issue(page, text: str, needs_ocr: bool) -> dict | None:
    """原生文本稀少时区分纯文字/空白与疑似扫图、矢量内容、坏文字层。
    仅 FTS-only 调用，不读取 OCR 服务、不渲染页面。
    """
    if text.strip() and not needs_ocr:
        return None
    try:
        graphical = (bool(page.get_image_info()) or bool(page.get_drawings())
                     or page.first_annot is not None or page.first_widget is not None)
    except Exception:
        graphical = True  # 检查失败不能作为页面完整的证据。
    text = text.strip()
    if not graphical and not text:
        return {"code": "FTS_ONLY_EMPTY_PAGE", "message": "未见原生文字/图形，保留物理页号"}
    visible = [c for c in text if not c.isspace()]
    if (not graphical and visible and "\ufffd" not in text
            and sum(c.isalnum() for c in visible) >= len(visible) / 2):
        return {"code": "FTS_ONLY_SPARSE_NATIVE", "message": "页文字稀少但有原生文字且未见图形，按原文索引"}
    return {"code": "FTS_ONLY_OCR_REQUIRED", "message": "原生文字不足或页面存在图形，未调用 OCR，请核对原件"}


def read_page_content(doc, page_number: int, policy=None) -> dict:
    """提取未截断的页文本,同时保留 OCR 来源与可恢复的提取告警。"""
    import tempfile
    from . import ocr_policy

    page = doc[page_number - 1]
    warnings = []
    if policy is None:
        try:
            text = page.get_text("text").strip()
        except Exception:
            policy = ocr_policy.DocumentPolicy(doc)
            text = policy.texts[page_number - 1].strip()
    else:
        text = policy.texts[page_number - 1].strip()
    lexical = index_profile.is_fts_only()
    threshold = max(200, config.get("ocr_min_chars")) if lexical else config.get("ocr_min_chars")
    needs_ocr = len(text) < threshold
    if needs_ocr and (policy is None or lexical and policy.threshold < threshold) and config.get("ocr_smart_filter"):
        policy = ocr_policy.DocumentPolicy(doc, threshold=threshold) if lexical else ocr_policy.DocumentPolicy(doc)
    if needs_ocr and policy is not None:
        needs_ocr = policy.decide(page_number - 1).needs_ocr
    used_ocr = False
    if lexical:
        issue = lexical_page_issue(page, text, needs_ocr)
        if issue:
            warnings.append(issue)
        needs_ocr = False
    if needs_ocr:
        try:
            from . import ocr as ocr_mod
            with tempfile.TemporaryDirectory(prefix="pdfrag_page_") as workdir:
                img = os.path.join(workdir, "page.png")
                page.get_pixmap(dpi=config.get("ocr_dpi")).save(img)
                recognized, error = ocr_mod.ocr_image(img)
            if error:
                warnings.append(ocr_mod.warning(error))
            elif recognized and len(recognized.strip()) > len(text):
                text, used_ocr = recognized, True
            elif not recognized.strip():
                warnings.append(ocr_mod.warning("OCR_EMPTY"))
        except Exception:
            warnings.append({"code": "OCR_FAILED", "message": "OCR 调用失败,保留可用的原生文本"})
    if not used_ocr:
        text = page_text_with_tables(page, text=text, warnings=warnings)
    if not text.strip():
        warnings.append({"code": "PAGE_TEXT_EMPTY", "message": "未提取到可读文字，请查看 PDF 页图核对原件"})
    return {"text": text, "ocr": used_ocr, "warnings": warnings}
