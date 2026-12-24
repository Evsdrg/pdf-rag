"""手册归档规则。只记录逻辑位置和品牌关系，不把部署机的绝对路径写入配置。"""
import json
import ntpath
import os
import re
import tempfile
import unicodedata
from datetime import date
from pathlib import Path
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

from . import fs_compat, config, doc_utils
from .file_guard import data_guard
from .providers.legacy import LEGACY_C_ID_PROVIDER

Identifier = Annotated[str, StringConstraints(pattern=r'^[A-Za-z0-9_-]{1,48}$')]
Label = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
OptionalLabel = Annotated[str, StringConstraints(strip_whitespace=True, max_length=160)]
_LIMIT = 1024 * 1024


def key(value: str) -> str:
    return unicodedata.normalize('NFKC', value).strip().casefold()


def _date(value: str) -> str:
    if value and (not re.fullmatch(r'\d{4}-\d{2}-\d{2}', value) or date.fromisoformat(value).isoformat() != value):
        raise ValueError('日期应为 YYYY-MM-DD')
    return value


class _Rule(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)


class Location(_Rule):
    id: Identifier
    root: str = Field(default='default', pattern=r'^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$')
    path: str = Field(default='', max_length=400)

    @field_validator('path')
    @classmethod
    def relative(cls, value):
        if value:
            for part in value.split('/'):
                if (not part or part.strip(' .') != part or ntpath.isreserved(part)
                        or part in config.SKIP_DIRS or key(part) == '@roots'
                        or re.search(r'[\\:\x00-\x1f\x7f-\x9f<>"|?*\u202a-\u202e\u2066-\u2069]', part)
                        or len(part.encode()) > 180):
                    raise ValueError('存储前缀必须为库内相对目录，以 / 分隔，不可含保留名称或 .、..')
        return value


class Category(_Rule):
    id: Identifier
    primary: Label
    secondary: OptionalLabel = ''
    catalog_provider: Identifier = LEGACY_C_ID_PROVIDER
    catalog_ids: list[Annotated[int, Field(gt=0, lt=2**31)]] = Field(default_factory=list, max_length=500)


class Manufacturer(_Rule):
    name: Label
    aliases: list[Label] = Field(default_factory=list, max_length=64)
    successor: OptionalLabel = ''
    acquired_on: str = ''

    @field_validator('acquired_on')
    @classmethod
    def valid_date(cls, value):
        return _date(value)

    @model_validator(mode='after')
    def check_date(self):
        if self.acquired_on and not self.successor:
            raise ValueError('有收购日期时必须指定后继厂家')
        return self


class Override(_Rule):
    provider: Identifier = LEGACY_C_ID_PROVIDER
    product_id: str = Field(default='', max_length=256)
    model_no: str = Field(default='', max_length=512)
    file: str = Field(default='', max_length=1024)
    manufacturer: OptionalLabel = ''
    release_date: str = ''

    @model_validator(mode='after')
    def check_identity(self):
        if sum(bool(s.strip()) for s in (self.product_id, self.model_no, self.file)) != 1:
            raise ValueError('每条补录应选择一个商品编号、型号或逻辑文件路径')
        if self.product_id and (self.product_id.strip() != self.product_id
                                or any(ord(c) < 32 or ord(c) == 127 for c in self.product_id)
                                or (self.provider == LEGACY_C_ID_PROVIDER
                                    and not re.fullmatch(r'[cC][0-9]{1,31}', self.product_id))):
            raise ValueError('商品编号不是有效的来源专属编号')
        if self.file and ('\\' in self.file or ':' in self.file or '\x00' in self.file
                          or any(p in ('', '.', '..') for p in self.file.split('/'))):
            raise ValueError('请填写文件库中的完整逻辑路径')
        if not self.manufacturer and not self.release_date:
            raise ValueError('请补充原厂或芯片首次发布日期')
        _date(self.release_date)
        return self

    def selector(self):
        if self.file:
            return 'file', self.file
        if self.product_id:
            return product_selector(self.provider, self.product_id)
        return 'model_no', self.model_no.strip().casefold()


def _presets():
    return [Category(id='power', primary='电源管理', secondary='DC-DC电源芯片', catalog_ids=[484]),
            Category(id='mcu', primary='MCU与SoC', secondary='单片机', catalog_ids=[11329]),
            Category(id='sensor', primary='传感器', secondary='温湿度传感器', catalog_ids=[922]),
            Category(id='analog', primary='模拟器件'), Category(id='memory', primary='存储器'),
            Category(id='interface', primary='接口与逻辑')]


def _brands():
    return [Manufacturer(name='TI', aliases=['Texas Instruments', '德州仪器', 'TI(德州仪器)']),
            Manufacturer(name='WCH', aliases=['沁恒', '沁恒微电子', 'WCH(沁恒)'])]


class Rules(_Rule):
    classification: Literal['lcsc', 'provider', 'preset'] = 'lcsc'
    second_level: bool = True
    by_manufacturer: bool = True
    ownership: Literal['original', 'historical', 'current'] = 'original'
    default_location: Identifier = 'default'
    locations: list[Location] = Field(default_factory=lambda: [Location(id='default')], max_length=100)
    categories: list[Category] = Field(default_factory=_presets, max_length=2000)
    manufacturers: list[Manufacturer] = Field(default_factory=_brands, max_length=2000)
    overrides: list[Override] = Field(default_factory=list, max_length=5000)

    @model_validator(mode='after')
    def unique(self):
        for rows in (self.locations, self.categories):
            if len({r.id for r in rows}) != len(rows):
                raise ValueError('同类归档规则的 ID 不能重复')
        if self.default_location not in {r.id for r in self.locations}:
            raise ValueError('默认存储位置不存在')
        if Location(id='default') not in self.locations:
            raise ValueError('必须保留默认存储位置 default')
        ids = [(row.catalog_provider, i) for row in self.categories for i in row.catalog_ids]
        if len(ids) != len(set(ids)):
            raise ValueError('同一来源分类编号只能归入一个预设分类')
        if len({r.selector() for r in self.overrides}) != len(self.overrides):
            raise ValueError('不可重复设置同一补录条件')
        BrandBook(self)
        return self

    def location(self, ident: str = '') -> Location:
        selected = ident or self.default_location
        for item in self.locations:
            if item.id == selected:
                return item
        raise ValueError('存储位置不存在，请重新选择')

    def category(self, ident: str) -> Category:
        for item in self.categories:
            if item.id == ident:
                return item
        raise ValueError('分类不存在，请重新选择')


def product_selector(provider: str, product_id: str) -> tuple[str, str, str]:
    # Legacy LCSC accepted lower-case C; other adapters' opaque IDs are exact.
    return ("product_id", provider, product_id.upper() if provider == LEGACY_C_ID_PROVIDER else product_id)


class BrandBook:
    """同义名称双向匹配；收购只沿原厂→现厂关联，不反向扩展无关产品。"""
    def __init__(self, rules: Rules):
        self.policy = rules.ownership
        self.by_name = {}
        self.overrides = {o.selector(): o for o in rules.overrides}
        for brand in rules.manufacturers:
            for value in (brand.name, *brand.aliases):
                if self.by_name.setdefault(key(value), brand) is not brand:
                    raise ValueError(f'厂家名称或别名重复：{value}')
        self._chains = {}
        for brand in rules.manufacturers:
            self.chain(brand.name)

    def chain(self, name: str) -> list[Manufacturer]:
        if key(name) in self._chains:
            return self._chains[key(name)]
        chain = []
        seen = set()
        while name:
            brand = self.by_name.get(key(name))
            if brand is None:
                chain.append(Manufacturer(name=name[:160]))
                break
            if brand.name in seen:
                raise ValueError('厂家收购关系不能形成循环')
            seen.add(brand.name)
            chain.append(brand)
            if len(chain) > 32:
                raise ValueError('厂家收购关系不能超过 32 级')
            name = brand.successor
        if chain and key(chain[0].name) in self.by_name:
            for alias in (chain[0].name, *chain[0].aliases):
                self._chains[key(alias)] = chain
        return chain

    def resolve(self, *, manufacturer='', product_id='', provider=LEGACY_C_ID_PROVIDER, model_no='', file='', release_date=''):
        # 单商品比整型号更具体。文件级补录适用于旧资料，优先于型号兜底。
        specs = [self.overrides.get(k) for k in (product_selector(provider, product_id), ('file', file),
                                                 ('model_no', model_no.strip().casefold()))]
        specified = next((s.manufacturer for s in specs if s and s.manufacturer), '')
        released = next((s.release_date for s in specs if s and s.release_date), release_date)
        chain = self.chain(specified or manufacturer.strip())
        if not chain:
            return BrandInfo(released=released)
        original, current = chain[0].name, chain[-1].name
        directory = original
        unknown = False
        if self.policy == 'current':
            directory = current
        elif self.policy == 'historical' and not specified:
            for source, target in zip(chain, chain[1:]):
                if not released or not source.acquired_on:
                    unknown = True
                    break
                if released < source.acquired_on:
                    break
                directory = target.name
        names = dict.fromkeys(value for m in chain for value in (m.name, *m.aliases))
        return BrandInfo(original=original, current=current, directory=directory, aliases=tuple(names),
                         released=released, uncertain=unknown)


class BrandInfo(_Rule):
    original: str = ''
    current: str = ''
    directory: str = ''
    aliases: tuple[str, ...] = ()
    released: str = ''
    uncertain: bool = False


def path() -> Path:
    return Path(config.SETTINGS_FILE).with_name('archive_rules.json')


def load() -> Rules:
    try:
        with path().open('rb') as f:
            data = f.read(_LIMIT + 1)
    except FileNotFoundError:
        return Rules()
    if len(data) > _LIMIT:
        raise ValueError('归档规则超过大小上限')
    return Rules.model_validate_json(data)


def save(rules: Rules) -> None:
    roots = doc_utils.external_roots()
    if any(location.root not in roots for location in rules.locations):
        raise ValueError('存储根尚未在服务端登记')
    payload = rules.model_dump()
    for row in payload["categories"]:
        if row["catalog_provider"] == LEGACY_C_ID_PROVIDER:
            row.pop("catalog_provider")
    for row in payload["overrides"]:
        if row["provider"] == LEGACY_C_ID_PROVIDER:
            row.pop("provider")
    data = json.dumps(payload, indent=2, ensure_ascii=False).encode()
    if len(data) > _LIMIT:
        raise ValueError('归档规则超过大小上限')
    with data_guard():
        target = path()
        with tempfile.NamedTemporaryFile(dir=target.parent, prefix='.archive-', delete_on_close=False) as tmp:
            tmp.write(data)
            tmp.flush()
            os.fsync(tmp.fileno())
            tmp.close()
            fs_compat.replace(tmp.name, target)
