"""限界的表格提取。读页/入库只用原生几何，不会自动请求区域 OCR。

单次显式识别：recognize_table_region(page, (x0, y0, x1, y1))，坐标为 PDF 点。
离线复验：parse_otsl(text)。拒绝的表/行不降级为按空格猜测列位。
"""
import math
import os
import re
import tempfile
from bisect import bisect_right

from . import config, table_facts

_MAX_ROWS = 256
_MAX_COLS = 32
_MAX_CHARS = 100_000
_ROLE = re.compile(r"\b(?:min(?:imum)?|typ(?:ical)?|max(?:imum)?|value|nominal|rating|default)\b", re.I)
_FOOTNOTE = re.compile(r"\s*\([0-9]{1,2}\)$")
_NUMBER = re.compile(r"[+−–±-]?[0-9]+(?:\.[0-9]+)?")
# 无参数角色的表仍可作为普通文本（寄存器映射、位真值表等），不生成量值标签。
_GENERIC = re.compile(r"\b(?:address|register|description|field|bit|code|rate|mode|setting|function|pin)\b|地址|寄存器|描述|速率|功能", re.I)


def _safe_cell(value):
    return (len(value) <= table_facts.MAX_CELL_CHARS and not re.search(r"[|<>\x00-\x08\x0b-\x1f\ufffd]", value))


def _plan(header):
    """表头无空缺、无重复、每个量值角色独占一列；绝不拆分合写的 MIN TYP MAX。"""
    if not 2 <= len(header) <= _MAX_COLS or len({s.casefold() for s in header}) != len(header):
        return None
    if any(not _safe_cell(s) or not any(c.isalpha() for c in s) for s in header):
        return None
    if not any(_ROLE.search(s) for s in header):
        return {} if any(_GENERIC.search(s) for s in header) else None
    try:
        plan = table_facts._classify_header(header)
    except table_facts._AbortTable:
        return None
    for i, label in enumerate(header):
        if _ROLE.search(label) and (i not in plan["roles"] or len(_ROLE.findall(label)) != 1):
            return None
    return plan


def _valid_row(row, plan):
    if not any(row) or not all(map(_safe_cell, row)):
        return False
    if not plan:
        return True
    for key in ("name", "symbol", "unit"):
        if plan[key] is not None and not row[plan[key]]:
            return False
    if plan["unit"] is not None:
        unit = row[plan["unit"]]
        if unit not in table_facts.UNIT_WHITELIST or any(
                unit != u for i, u in plan["header_units"].items() if i in plan["roles"]):
            return False
    values = {role: row[i] for i, role in plan["roles"].items() if row[i] not in ("", "-", "—", "–")}
    if not values or not all(_NUMBER.fullmatch(v) for v in values.values()):
        return False
    # ± 是双侧界限，不与普通有符号数作大小比较。保留原始显示形式。
    comparable = {k: v.replace("−", "-").replace("–", "-") for k, v in values.items() if not v.startswith("±")}
    return table_facts.ordered_limits(comparable)


def parse_otsl(text: str) -> list[list[str]]:
    """只接受带终止符的完整矩形 OTSL；拒绝跨行/列合并、混合标记和空实格。"""
    if not isinstance(text, str) or len(text) > _MAX_CHARS:
        return []
    lines = text.strip().split("<nl>")
    if lines[-1] or not 2 <= len(lines) - 1 <= _MAX_ROWS:
        return []
    rows = []
    for line in lines[:-1]:
        row = []
        # 所有字符必须由 fcel/ecel 的语法消耗，不能忽略未知标签后继续对齐。
        parts = re.split(r"<(fcel|ecel)>", line.strip())
        if parts[0] or not 2 <= len(parts) // 2 <= _MAX_COLS:
            return []
        for tag, raw in zip(parts[1::2], parts[2::2]):
            value = " ".join(raw.split())
            if (tag == "fcel") != bool(value) or not _safe_cell(value):
                return []
            row.append(value)
        if rows and len(row) != len(rows[0]):
            return []
        rows.append(row)
    plan = _plan(rows[0])
    if plan is None or any(not _valid_row(row, plan) for row in rows[1:]):
        return []
    return rows


def _row_cells(row, bottom, left, right):
    # PyMuPDF 的 row.bbox 下沿可能跨数行。以相邻行的上沿为界，要求实际
    # 单元格完整铺满本行；上下合并的参数、条件和单位均不能借给别的行。
    cells = [cell for cell in row.cells if cell is not None]
    top = row.bbox[1]
    edge = left
    for x0, y0, x1, y1 in cells:
        if (abs(x0 - edge) > .5 or abs(top - y0) > .5 or abs(bottom - y1) > .5
                or x1 <= x0 or bottom <= top):
            return []
        edge = x1
    return cells if abs(edge - right) <= .5 else []


def _columns(words, boxes):
    """按原生表头格的物理边界归列。跨界或落在边线上的词不能硬拆。"""
    columns = [[] for _ in boxes]
    edges = [box[2] for box in boxes]
    for word in words:
        x0, _, x1, _, _ = word[:5]
        col = bisect_right(edges, (x0 + x1) / 2)
        if col == len(boxes) or x1 <= x0:
            return []
        overlap = min(x1, boxes[col][2]) - max(x0, boxes[col][0])
        if overlap < .7 * (x1 - x0):
            return []
        columns[col].append(word)
    return columns


def _aligned(values, headers, boxes, plan):
    # 表体常将 MIN/TYP/MAX 三列合为一个大格；只投影与对应表头左/中/右
    # 排版锚点相合的单个词。空格保持为空，两个数重叠或不在同一基线则放弃。
    baseline = None
    for i in plan.get("roles", ()):
        if not values[i]:
            continue
        if len(values[i]) != 1:
            return False
        x0, y0, x1, y1 = values[i][0][:4]
        h0, _, h1, _ = headers[i][0][:4]
        delta = min(abs(x0 - h0), abs(x1 - h1), abs(x0 + x1 - h0 - h1) / 2)
        if delta > min(5, (boxes[i][2] - boxes[i][0]) * .2):
            return False
        y = (y0 + y1) / 2
        if baseline is not None and abs(y - baseline) > .45 * (y1 - y0):
            return False
        baseline = y
    return True


def native_rows(table, words) -> list[list[str]]:
    """用词坐标独立重建表头/数值列，不信任 extract() 已压扁或切错的列。"""
    rows = table.rows
    if table.header.external or not 2 <= len(rows) <= _MAX_ROWS or len(words) > 20_000:
        return []
    left, top, right, bottom = table.bbox
    ys = [r.bbox[1] for r in rows] + [bottom]
    if abs(top - ys[0]) > .5 or any(a >= b for a, b in zip(ys, ys[1:])):
        return []
    boxes = _row_cells(rows[0], ys[1], left, right)
    if not 2 <= len(boxes) <= _MAX_COLS:
        return []
    grouped = [[] for _ in rows]
    for word in words:
        x0, y0, x1, y1 = word[:4]
        index = bisect_right(ys, (y0 + y1) / 2) - 1
        if 0 <= index < len(rows) and left <= (x0 + x1) / 2 < right:
            grouped[index].append(word)
    headers = _columns(grouped[0], boxes)
    header = [_FOOTNOTE.sub("", " ".join(w[4] for w in col)) for col in headers]
    plan = _plan(header)
    if plan is None:
        return []
    result = [header]
    for i, row in enumerate(rows[1:], 1):
        if not _row_cells(row, ys[i + 1], left, right):
            continue
        values = _columns(grouped[i], boxes)
        if not values or not _aligned(values, headers, boxes, plan):
            continue
        cells = [" ".join(w[4] for w in col) for col in values]
        if _valid_row(cells, plan):
            result.append(cells)
    return result if len(result) > 1 else []


def recognize_table_region(page, clip, *, client=None) -> tuple[str, str]:
    """单区域、单请求、无重试。独立诊断入口，禁止在入库生产者中绕过队列。"""
    import pymupdf as fitz
    from . import doc_utils, ocr

    if not ocr.table_ocr_enabled():
        return "", "TABLE_REGION_DISABLED"
    try:
        if len(clip) != 4 or not all(math.isfinite(x) for x in clip):
            return "", "TABLE_REGION_INVALID"
        rect = fitz.Rect(clip)
        dpi = config.get("ocr_dpi")
        if (not page.rect.contains(rect) or min(rect.width, rect.height) < 16
                or rect.get_area() > page.rect.get_area() * .6
                or max(rect.width, rect.height) * dpi / 72 > 4096
                or rect.get_area() * (dpi / 72) ** 2 > 3_000_000):
            return "", "TABLE_REGION_INVALID"
    except (ValueError, TypeError, OverflowError):
        return "", "TABLE_REGION_INVALID"
    try:
        with tempfile.TemporaryDirectory(prefix="pdfrag_region_") as directory:
            path = os.path.join(directory, "table.png")
            page.get_pixmap(clip=rect, dpi=dpi).save(path)
            text, error = ocr.ocr_image(path, table=True, client=client)
    except Exception:
        return "", "OCR_FAILED"
    if error:
        return "", ocr.warning(error)["code"]
    markdown = doc_utils.table_to_md(parse_otsl(text))
    return (markdown, "") if markdown else ("", "TABLE_UNCERTAIN")


def main(argv=None) -> int:
    """显式单区域诊断。原件版本在渲染前和结果返回前均须匹配。"""
    import argparse
    import json
    from . import agent_documents, library

    parser = argparse.ArgumentParser(description="将一个指定的 PDF 裁剪区发往已配置的远程 OCR，不写入索引",
                                     allow_abbrev=False)
    parser.add_argument("--file", required=True, help="库内精确 PDF 路径")
    parser.add_argument("--page", required=True, type=int, help="物理页号（从 1 开始）")
    parser.add_argument("--expected-md5", required=True, help="检索结果 snippet_ref.index_md5")
    parser.add_argument("--clip", nargs=4, type=float, required=True, metavar=("X0", "Y0", "X1", "Y1"),
                        help="裁剪坐标（PDF 点，不是归一化坐标）")
    args = parser.parse_args(argv)
    if not args.expected_md5 or not args.file.lower().endswith('.pdf'):
        parser.error('必须指定 PDF 文件和索引摘要')
    if not all(map(math.isfinite, args.clip)):
        parser.error('--clip 坐标必须是有限数值')
    try:
        with agent_documents.Reader(args.file, args.expected_md5) as reader:
            if not 1 <= args.page <= reader.total:
                raise agent_documents.page_error(args.page, reader.total)
            reader._check_revision()
            markdown, error = recognize_table_region(reader.doc[args.page - 1], args.clip)
            result = {**reader.base(), 'page': args.page, 'clip_points': args.clip,
                      'markdown': markdown, 'error': error or None}
    except library.LibraryError as exc:
        result = {'error': exc.code}
    print(json.dumps(result, ensure_ascii=False, allow_nan=False))
    return int(bool(result['error']))


if __name__ == '__main__':
    raise SystemExit(main())
