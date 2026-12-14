"""PDF 页面文本提取、表格 markdown 化、共享读页逻辑。

除 PDF 外也处理 Markdown(.md):按一级标题切成"伪页",与 PDF 的页概念对齐,
使搜索/读页/书签三处接口对两种格式行为一致。
"""
import os
import re
from pathlib import Path

from . import config


def resolve_under(root: str, rel: str) -> str:
    """把客户端传入的相对路径解析到 root 之下,越界抛 FileNotFoundError。

    /api/pdf、/api/page 与 MCP 读页的 file 参数直接来自客户端。os.path.join
    遇到绝对路径会**丢弃前半段**("file=/etc/passwd" 直接读系统文件),带 ../
    则穿出语料库 —— 不设防时这些等价于任意文件读。反斜杠先归一为正斜杠:
    Linux 把 `..\\..\\x` 当普通文件名放行,而它在 Windows 语义下是穿越,
    归一后两种平台都按穿越拦截(fail-closed;本语料没有含反斜杠的文件名)。
    """
    rel = rel.replace("\\", "/")
    root_real = os.path.realpath(root)
    full = os.path.realpath(os.path.join(root_real, rel))
    if full != root_real and not full.startswith(root_real + os.sep):
        raise FileNotFoundError(f"路径越界: {rel}")
    return full


EXTERNAL_FILE_PREFIX = "external/"
RESERVED_SOURCE_ERROR = "PDF_ROOT/external 是保留路径,请将外部手册放入 EXTERNAL_ROOT"


def source_roots() -> tuple[str, str]:
    """两个来源必须能独立扫描和写入,外部目录不能落在只读手册树内。"""
    internal = os.path.realpath(config.PDF_ROOT)
    external = os.path.realpath(config.EXTERNAL_ROOT)
    try:
        shared = os.path.commonpath((internal, external))
    except ValueError:  # Windows 不同盘符
        return internal, external
    if os.path.normcase(shared) in (os.path.normcase(internal), os.path.normcase(external)):
        raise ValueError("PDF_ROOT 与 EXTERNAL_ROOT 必须互不嵌套")
    return internal, external


def resolve_source(rel: str) -> str:
    """按索引中的逻辑路径解析本地手册或外部来源文档。"""
    normalized = rel.replace("\\", "/")
    if normalized.startswith(EXTERNAL_FILE_PREFIX):
        return resolve_under(config.EXTERNAL_ROOT, normalized[len(EXTERNAL_FILE_PREFIX):])
    return resolve_under(config.PDF_ROOT, normalized)


def source_relative(root: str, full: str, *, external: bool = False) -> str:
    """生成跨平台稳定的索引路径;外部文件使用保留的 external/ 命名空间。"""
    rel = os.path.relpath(full, root).replace(os.sep, "/")
    return f"{EXTERNAL_FILE_PREFIX}{rel}" if external else rel

# ---------- Markdown ----------


MD_SUFFIXES = (".md", ".markdown")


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
    needs_ocr = len(text) < config.get("ocr_min_chars")
    if needs_ocr and policy is None and config.get("ocr_smart_filter"):
        policy = ocr_policy.DocumentPolicy(doc)
    if needs_ocr and policy is not None:
        needs_ocr = policy.decide(page_number - 1).needs_ocr
    used_ocr = False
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
