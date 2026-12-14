"""查询范围的共同约定:SQL 下推和 Python 复核必须使用同一组逻辑路径。"""
from . import library

FileScope = list[str] | tuple[str, ...] | None


def validate_files(files: list[str] | None) -> list[str] | None:
    if files is None:
        return None
    if not isinstance(files, list) or len(files) > 50 or any(
            not isinstance(path, str) or not path.strip() or len(path) > 1024 for path in files):
        raise library.LibraryError("files 需为至多50个有效相对路径", details={"parameter": "files"})
    return list(dict.fromkeys(path.replace("\\", "/") for path in files))


def normalize_files(files: FileScope) -> tuple[str, ...] | None:
    """顺序无关的缓存键。None 表示不限,空元组表示无匹配。"""
    return None if files is None else tuple(sorted({path.replace("\\", "/") for path in files}))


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
