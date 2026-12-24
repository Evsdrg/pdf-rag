"""按文件合并品牌信息，不改写索引正文、型号或向量。"""
from collections import defaultdict
from functools import lru_cache
from pathlib import Path

from . import archive_rules, doc_utils, library, provider_bindings


def matches(row: dict, manufacturer: str) -> bool:
    needle = archive_rules.key(manufacturer)
    return not needle or any(archive_rules.key(name) == needle for name in row.get('manufacturer_aliases', ()))


def _stamp(path: Path):
    try:
        stat = path.stat()
    except FileNotFoundError:
        return None
    return path, stat.st_dev, stat.st_ino, stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns


@lru_cache(maxsize=8192)
def _hashes(stamp):
    return provider_bindings.document_hashes(stamp[0])[:2]


def _sources(table):
    book = archive_rules.BrandBook(archive_rules.load())
    grouped = defaultdict(list)
    rows = provider_bindings.list_bindings()
    if rows:
        indexed = provider_bindings.indexed_pdfs(table)
        for item in rows:
            if item['file'] in indexed.get(item['md5'], ()):
                grouped[item['file']].append(item)
    return book, grouped


def _verified(path: str, items: list[dict]):
    try:
        stamp = _stamp(Path(doc_utils.resolve_source(path)))
        if stamp:
            hashes = _hashes(stamp)
            return [item for item in items if hashes == (item['md5'], item['sha256'])]
    except (OSError, ValueError):
        pass
    return []


def enrich(table, rows: list[dict]) -> list[dict]:
    if not rows:
        return rows
    try:
        revision = _stamp(archive_rules.path()), _stamp(provider_bindings.bindings_path())
        if not any(revision):
            return rows
        book, grouped = library.cached('manufacturer_sources', table, lambda: _sources(table), revision=revision)
    except (OSError, ValueError):
        raise library.LibraryError('厂家归档规则或商品关联不可读，请检查配置', code='MANUFACTURER_UNAVAILABLE') from None
    result = []
    for row in rows:
        path = row['file']
        items = _verified(path, grouped[path]) if path in grouped else []
        # 一份共享手册可以属于多个商品。不要根据单值型号列推断哪条关联更可信。
        brands = [book.resolve(file=path, product_id=item.get('external_id') or '', provider=item.get('provider') or '',
                               model_no=item.get('model_no') or '',
                               manufacturer=item.get('original_manufacturer') or item.get('manufacturer') or '',
                               release_date=item.get('release_date') or '') for item in items]
        if not brands and book.overrides:
            brands.append(book.resolve(file=path, product_id=row.get('c_id') or '', model_no=row.get('model_no') or ''))
        aliases = sorted({value for brand in brands for value in brand.aliases})
        if aliases:
            originals = {brand.original for brand in brands}
            current = {brand.current for brand in brands}
            row = {**row, 'manufacturer': originals.pop() if len(originals) == 1 else '',
                   'current_manufacturer': current.pop() if len(current) == 1 else '',
                   'manufacturer_aliases': aliases}
        result.append(row)
    return result
