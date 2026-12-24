"""将来源商品元数据和用户归档规则映射到有限层级的逻辑路径。"""
import ntpath
import os
import re
from dataclasses import dataclass
from pathlib import Path

from . import archive_rules, config, doc_utils, library, provider_service
from .file_guard import data_guard
from .providers.legacy import LEGACY_C_ID_PROVIDER

UNSAFE = re.compile(r'[\x00-\x1f\x7f-\x9f\u2028-\u202e\u2066-\u2069\\/:*?"<>|]+')


def component(value: str) -> str:
    name = UNSAFE.sub('_', (value or '').strip()).replace('..', '_').strip(' ._')
    name = name.encode('utf-8', errors='ignore')[:96].decode('utf-8', errors='ignore').rstrip(' ._')
    if ntpath.isreserved(name) or name in config.SKIP_DIRS or name.casefold() == '@roots':
        return '_' + name
    return name


def pdf_name(code: str, model: str, name: str, kind: str, digest: str = '', *,
             casefold_code: bool = True) -> str:
    """保留有意义的附件标题及版本；冲突后缀不能挤掉 C 号或文档类型。"""
    code = component(code) or 'document'
    title = name.strip()
    stem = re.sub(r'\.pdf$', '', title, flags=re.I)
    stem = UNSAFE.sub('_', stem).strip(' ._')
    stem = re.sub(rf'(?<![A-Za-z0-9]){re.escape(code)}(?![A-Za-z0-9])', '', stem, flags=re.I if casefold_code else 0).strip(' ._-')
    label = {'spec': '规格书', 'cert': '证书'}.get(kind, '附件')
    if kind != 'spec':
        stem = stem.replace('规格书', label)
    if re.fullmatch(r'(?:规格书|原厂链接|datasheet|manual|download|document|file|附件|证书|pdf|[ _.-])*', stem, re.I):
        stem = UNSAFE.sub('_', model).strip(' ._')
    prefix = code + '_'
    collision = f'_{digest[:12]}' if digest else ''
    if not stem:
        return prefix + label + collision + '.pdf'
    if label not in stem or len((prefix + stem + collision + '.pdf').encode()) > 180:
        collision = '_' + label + collision
    suffix = collision + '.pdf'
    budget = 180 - len((prefix + suffix).encode())
    return prefix + stem.encode()[:budget].decode(errors='ignore').rstrip(' ._') + suffix


def target(rel: str) -> Path:
    if (not isinstance(rel, str) or not rel.startswith(doc_utils.EXTERNAL_FILE_PREFIX)
            or not rel.lower().endswith('.pdf') or len(rel) > 1024 or any(c in rel for c in ('\\', ':', '\x00'))
            or any(part in ('', '.', '..') for part in rel.split('/'))):
        raise ValueError('外部手册路径无效')
    root_id, relative = doc_utils.external_parts(rel)
    root = Path(doc_utils.external_roots()[root_id]).resolve()
    if root_id != 'default' and (not root.is_dir() or not os.access(root, os.R_OK | os.X_OK)):
        raise ValueError('所选存储根不可用，请检查挂载')
    full = Path(doc_utils.resolve_source(rel))
    if full != root / relative:
        raise ValueError('外部手册路径不能经过符号链接')
    return full


def _classes(primary: str, secondary: str, second_level: bool) -> tuple[str, ...]:
    first = component(primary) or '未分类'
    second = component(secondary) if second_level else ''
    return (first, second) if second and first.casefold() != second.casefold() else (first,)


def _classify(rules, selected, catalog_id, catalog_name, warnings, provider):
    if selected:
        category = rules.category(selected)
    elif rules.classification == 'preset':
        category = next((c for c in rules.categories if c.catalog_provider == provider and catalog_id in c.catalog_ids), None)
    else:
        category = None
    if category:
        return _classes(category.primary, category.secondary, rules.second_level)
    if catalog_id:
        try:
            levels = provider_service.catalog_levels(provider, catalog_id)
        except library.LibraryError:
            warnings.append('来源分类树暂不可用，已回退到商品分类')
        else:
            if levels:
                primary, secondary = provider_service.archive_class_levels(provider, levels)
                return _classes(primary, secondary, rules.second_level)
            warnings.append('未取得唯一的来源分类路径，已回退到商品分类')
    if not component(catalog_name):
        warnings.append('商品缺少分类信息，已放入未分类')
    return _classes(catalog_name, '', False)


def _directory(location, folders):
    prefix = doc_utils.external_prefix(location.root)
    return prefix + '/'.join(filter(None, (location.path, *folders)))


@dataclass(frozen=True, slots=True)
class Layout:
    directory: str
    primary: str
    filename: str
    brand: archive_rules.BrandInfo
    warnings: tuple[str, ...]

    @property
    def file(self):
        return self.directory + '/' + self.filename


def layout(code: str, model: str, *, catalog_id=0, catalog_name='', manufacturer='', name='', kind='spec',
           location='', category='', rules=None, provider=LEGACY_C_ID_PROVIDER) -> Layout:
    rules = rules or archive_rules.load()
    destination = rules.location(location)
    warnings = []
    folders = _classify(rules, category, catalog_id, catalog_name, warnings, provider)
    brand = archive_rules.BrandBook(rules).resolve(manufacturer=manufacturer, product_id=code, provider=provider, model_no=model)
    if rules.by_manufacturer:
        vendor = component(brand.directory)
        if vendor:
            folders += (vendor,)
        if brand.uncertain:
            warnings.append('缺少芯片首发日期或收购日期，暂按原标注厂家存放，请核对归属')
    return Layout(_directory(destination, folders), folders[0], pdf_name(code, model, name, kind, casefold_code=(provider == LEGACY_C_ID_PROVIDER)),
                  brand, tuple(warnings))


def directories(location: str, category_ids: list[str], preview: bool, *, catalog_ids: list[int] | None = None,
                provider: str = LEGACY_C_ID_PROVIDER) -> dict:
    rules = archive_rules.load()
    destination = rules.location(location)
    selected = [rules.category(ident) for ident in dict.fromkeys(category_ids)]
    classes = [(item.primary, item.secondary) for item in selected]
    if catalog_ids:
        # 显式选择了商城分类时不能用商品名或其他目录兜底。一次读取树，预检整批后才建目录。
        levels = provider_service.catalog_paths(provider, set(catalog_ids))
        for ident in dict.fromkeys(catalog_ids):
            if not levels.get(ident):
                raise ValueError(f'来源分类 {ident} 未找到或对应多个路径，请重新选择')
            classes.append(provider_service.archive_class_levels(provider, levels[ident]))
    directories = {}
    for primary, secondary in classes:
        folders = _classes(primary, secondary, rules.second_level)
        rel = _directory(destination, folders)
        directories[rel] = target(rel + '/manual.pdf').parent
    created = 0
    if not preview:
        with data_guard():
            for folder in directories.values():
                if not folder.is_dir():
                    folder.mkdir(parents=True, exist_ok=True)
                    created += 1
    return {'directories': list(directories), 'created': created}
