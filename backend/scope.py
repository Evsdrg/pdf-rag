"""查询范围的共同约定:SQL 下推和 Python 复核必须使用同一组逻辑路径。"""
from . import library

FileScope = list[str] | tuple[str, ...] | None


class IndexedPaths(list[str]):
    """从索引行投影出的内部范围，而非客户端提交的 files 参数。"""

    def __init__(self, rows: list[dict]):
        super().__init__(row["file"] for row in rows)


def validate_files(files: list[str] | None) -> list[str] | None:
    if files is None or isinstance(files, IndexedPaths):
        return files
    if not isinstance(files, list) or len(files) > 50 or any(
            not isinstance(path, str) or not path.strip() or len(path) > 1024 for path in files):
        raise library.LibraryError("files 需为至多50个有效相对路径", details={"parameter": "files"})
    return list(dict.fromkeys(path.replace("\\", "/") for path in files))


def normalize_files(files: FileScope) -> tuple[str, ...] | None:
    """顺序无关的缓存键。None 表示不限,空元组表示无匹配。"""
    return None if files is None else tuple(sorted({path.replace("\\", "/") for path in files}))


def with_manufacturers(table, rows: list[dict], manufacturer: str = "", *, warnings: list | None = None) -> list[dict]:
    """厂家元数据损坏时仍可浏览普通清单，显式筛选请求不能静默放宽。"""
    from . import manufacturer_index

    if not rows:
        return []
    try:
        rows = manufacturer_index.enrich(table, rows)
    except library.LibraryError as exc:
        if manufacturer or warnings is None or exc.code != 'MANUFACTURER_UNAVAILABLE':
            raise
        warnings.append({'code': exc.code, 'message': str(exc)})
        return rows
    if not manufacturer:
        return rows
    return [row for row in rows if manufacturer_index.matches(row, manufacturer)]


def indexed_rows(table, category: str, file: str, files: FileScope, manufacturer: str,
                 model_no: str = "") -> list[dict]:
    """召回前求精确文件交集。50 条上限只适用于调用方显式传入的 files。"""
    paths = normalize_files(files)
    if paths == ():
        return []
    model = model_no.casefold()
    rows = library.files_index(table)
    if model or category or file or paths is not None:
        rows = [row for row in rows if (not model or (row.get("model_no") or "").casefold() == model)
                and accepts(row, category, file, paths)]
    return with_manufacturers(table, rows, manufacturer) if manufacturer else rows


def sql_quote(value: str) -> str:
    return value.replace("'", "''")


def like_literal(file: str) -> str:
    """DataFusion LIKE 的 % 和 _ 是通配符,但这里要求字面子串。"""
    return file.replace("\\", "/").replace("%", "\\%").replace("_", "\\_")


def filter_conditions(category: str | None, file: str | None, files: FileScope = None) -> list[str]:
    conds = []
    cat = library.normalize_category(category)
    if cat:
        if "/" in cat:
            conds.append(f"file LIKE '{sql_quote(like_literal(cat))}/%'")
        else:
            conds.append(f"category = '{sql_quote(cat)}'")
    if file:
        conds.append(f"file LIKE '%{sql_quote(like_literal(file))}%'")
    paths = normalize_files(files)
    if paths is not None:
        quoted = ", ".join(f"'{sql_quote(path)}'" for path in paths)
        conds.append(f"file IN ({quoted})" if paths else "false")
    return conds


def where_clause(category: str | None, file: str | None, files: FileScope = None) -> str | None:
    return " AND ".join(filter_conditions(category, file, files)) or None


def apply_filter(query, category: str | None, file: str | None, files: FileScope = None):
    where = where_clause(category, file, files)
    return query.where(where) if where else query


def accepts(row: dict, category: str | None, file: str | None, files: FileScope = None) -> bool:
    path = row.get("file", "").replace("\\", "/")
    if not library.category_matches(row.get("category", ""), path, category):
        return False
    if file and file.replace("\\", "/") not in path:
        return False
    paths = files if isinstance(files, tuple) else normalize_files(files)
    return paths is None or path in paths
