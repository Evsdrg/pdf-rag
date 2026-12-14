"""LCSC catalog and facet vocabulary, and translation to mobile list queries."""

from __future__ import annotations

import operator
import re
from decimal import Decimal
from urllib.parse import urlencode

from .base import ProviderRequestError, ProviderResponseError

CATALOG_URL = "https://so.szlcsc.com/phone/p/catalog/brand/list"
LIST_PATH = "/phone/p/product/list"
LIST_URL = "https://list.szlcsc.com" + LIST_PATH
MAX_SHARDS = 32
URI_BUDGET = 3900
ListQuery = dict[str, str | int]
Facets = dict[str, list]

_ALIASES = {
    alias: name.casefold()
    for name, aliases in {
        "LCD显示屏": ("tft", "液晶", "lcd", "彩屏"), "显示屏": ("屏", "屏幕"),
        "OLED显示屏": ("oled",), "卫星定位模块": ("gps", "北斗", "gnss", "定位"),
        "音频功率放大器": ("功放", "音频功放"), "咪头/麦克风": ("麦克风", "咪头", "话筒"),
        "MEMS麦克风": ("mems麦克风", "硅麦"), "扬声器/喇叭": ("喇叭", "扬声器", "speaker"),
        "WiFi模块": ("wifi", "wi-fi"), "蓝牙模块": ("蓝牙", "ble", "bluetooth"),
        "单片机(MCU/MPU/SOC)": ("单片机", "微控制器", "mcu"), "无线收发芯片": ("无线收发", "lora"),
        "模数转换芯片ADC": ("adc",), "数模转换芯片DAC": ("dac",), "NOR FLASH": ("flash", "nor", "nor flash"),
        "气体传感器": ("空气质量", "空气", "气体"), "PM2.5传感器": ("颗粒物", "pm2.5", "粉尘"),
        "环境光传感器": ("光强", "照度", "光照", "光线"), "电池管理": ("充电芯片", "充电管理", "mppt", "太阳能充电"),
        "DC-DC电源芯片": ("降压", "升压", "dcdc", "dc-dc"), "2G/3G/4G/5G模块": ("cat1", "cat.1", "lte", "蜂窝"),
        "实时时钟(RTC)": ("rtc", "时间戳"),
    }.items() for alias in aliases
}


def text(value: str, key: str, *, allow_empty: bool = True) -> str:
    if not isinstance(value, str) or len(value) > 200 or (not allow_empty and not value.strip()):
        raise ProviderRequestError(f"Invalid {key} (expected a string of at most 200 characters)")
    if re.search(r"[\x00-\x1f\x7f]", value) or (key not in ("match", "query") and "$" in value):
        raise ProviderRequestError(f"Invalid separator in {key}")
    return value.strip()


def catalog_match(match: str) -> str:
    word = text(match, "match").casefold()
    return _ALIASES.get(word, word)


def _rows(data: dict, key: str) -> list[dict]:
    rows = data.get(key)
    if rows is None and key != "catalogList":
        return []
    if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
        raise ProviderResponseError(f"LCSC {key} must be a list of objects")
    return rows


def _label(row: dict, key: str = "label") -> str:
    value = row.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ProviderResponseError(f"LCSC invalid {key} in catalog or facets")
    return value.strip()


def flatten_catalogs(result: dict, *, include_levels: bool = False) -> list[dict]:
    output = []

    def walk(rows: list[dict], parents: tuple[str, ...]) -> None:
        if len(parents) > 32:
            raise ProviderResponseError("LCSC catalog tree too deep")
        for row in rows:
            catalog_id, count = row.get("catalogId"), row.get("count")
            if type(catalog_id) is not int or catalog_id <= 0:
                raise ProviderResponseError("LCSC invalid catalogId")
            if count is not None and (type(count) is not int or count < 0):
                raise ProviderResponseError("LCSC invalid catalog count")
            name = _label(row, "catalogName")
            path = (*parents, name)
            children = _rows(row, "sonList")
            output.append({"catalog_id": catalog_id, "name": name, "path": " > ".join(path),
                           "leaf": not children, "count": count})
            if include_levels:
                output[-1]['levels'] = path
            if children:
                walk(children, path)

    walk(_rows(result, "catalogList"), ())
    return output


_PARAM_CODE = re.compile(r"param_[a-zA-Z0-9_]+")


def parse_facets(result: dict) -> Facets:
    # The mobile API uses string IDs for brands, but only labels for packaging.
    brands, params = [], []
    for row in _rows(result, "groupBrand"):
        ident = row.get("value")
        if not re.fullmatch(r"[0-9]{1,19}", str(ident)) or int(ident) <= 0:
            raise ProviderResponseError("LCSC invalid brand facet ID")
        brands.append({"id": int(ident), "name": _label(row)})
    for row in _rows(result, "paramList"):
        code = _label(row, "parameterCode")
        values = row.get("parameterValueList")
        if not _PARAM_CODE.fullmatch(code) or not isinstance(values, list) or not all(
            isinstance(value, str) for value in values
        ):
            raise ProviderResponseError("LCSC invalid parameter facet")
        params.append({"code": code, "name": _label(row, "parameterName"),
                       "values": [value.strip() for value in values if value.strip()]})
    return {"brands": brands, "params": params,
            "standards": [_label(row) for row in _rows(result, "groupStandard")],
            "arranges": [_label(row) for row in _rows(result, "groupArrange")]}


# Dimension and factor to the base unit. Preserve SI prefix case (mΩ != MΩ).
_UNITS = {
    "B": ("memory", 1), "Byte": ("memory", 1), "KB": ("memory", 1024),
    "MB": ("memory", 1024**2), "GB": ("memory", 1024**3),
    "%RH": ("%", 1), "°C": ("℃", 1), "Bit": ("bit", 1),
}
for _unit in ("Hz", "W", "A", "V", "Ω", "F", "H", "s", "m"):
    for _prefix, _power in (("p", -12), ("n", -9), ("u", -6), ("m", -3), ("k", 3), ("M", 6), ("G", 9)):
        _UNITS[_prefix + _unit] = (_unit, Decimal(10) ** _power)

_NUMBER = re.compile(r"(±|[+-]?)\s*([0-9]+(?:\.[0-9]*)?|\.[0-9]+)\s*([a-zA-ZΩ%℃°μµ]*)")
_COMPARE = {">=": operator.ge, "<=": operator.le, ">": operator.gt, "<": operator.lt}


def _quantity(value: str) -> tuple[Decimal, str] | None:
    match = _NUMBER.fullmatch(value.strip())
    if not match:  # Exclude placeholders and intervals such as -40℃~+85℃.
        return None
    sign, number, unit = match.groups()
    unit = unit.replace("μ", "u").replace("µ", "u").replace("Ohm", "Ω")
    dimension, scale = _UNITS.get(unit, (unit, 1))
    return Decimal(number) * scale * (-1 if sign == "-" else 1), dimension


class FacetMismatch(ProviderRequestError):
    """A valid expression cannot be satisfied in this particular catalog."""


def _expand(values: list[str], op: str, threshold: str) -> list[str]:
    target = _quantity(threshold)
    if target is None:
        raise ProviderRequestError(f"Invalid numeric threshold {threshold!r}")
    numbers = [(v, q) for v in values if (q := _quantity(v)) is not None]
    dimensions = {dim for _, (_, dim) in numbers if dim}
    if target[1] and target[1] not in dimensions:
        raise FacetMismatch(f"Threshold unit does not match parameter: {threshold!r}")
    if not target[1] and len(dimensions) > 1:
        raise FacetMismatch("Mixed dimensions; supply an explicit threshold unit")
    return [v for v, (number, dim) in numbers
            if (not target[1] or dim == target[1]) and _COMPARE[op](number, target[0])]


def _parameter(facets: Facets, name: str, raw: bool) -> dict | None:
    matches = [p for p in facets["params"] if name == p["code"] or (not raw and name == p["name"])]
    if not matches and not raw:
        matches = [p for p in facets["params"] if name in p["name"]]
    return matches[0] if len(matches) == 1 else None


def _resolve_params(expressions: list[str], facets: Facets, groups: dict[str, list[str]],
                    inferred_facets: tuple[Facets, ...]) -> None:
    required = set()
    for expression in expressions:
        raw = "@param_" in expression
        if raw:
            value, _, name = expression.rpartition("@")
            value, op = value.strip(), "="
            if not value or not _PARAM_CODE.fullmatch(name):
                raise ProviderRequestError("Expected value@param_code")
        else:
            parts = re.fullmatch(r"([^<>=]+)(>=|<=|>|<|=)(.+)", expression)
            if not parts or not all(part.strip() for part in parts.groups()):
                raise ProviderRequestError("Expected name=value, name>=threshold or value@param_code")
            name, op, value = (part.strip() for part in parts.groups())
        if name.casefold() in {"封装", "封装规格", "standard", "package"}:
            if op != "=":
                raise ProviderRequestError("Package only accepts equality")
            groups["standard"].append(value)  # A comma belongs to the footprint.
            continue
        if name.casefold() in {"品牌", "品牌名", "brand", "厂家", "厂商"}:
            if op != "=":
                raise ProviderRequestError("Brand only accepts equality")
            required.add("brand")
            for brand in (part.strip() for part in value.split(",")):
                matches = {b["id"] for b in facets["brands"] if b["name"] == brand}
                if not matches and any(len({b["id"] for b in other["brands"] if b["name"] == brand}) == 1
                                       for other in inferred_facets):
                    continue
                if len(matches) != 1:
                    raise FacetMismatch(f"Unknown or ambiguous brand {brand!r}; use a brand ID")
                groups["brand"].append(str(matches.pop()))
            continue
        facet = _parameter(facets, name, raw)
        if facet is None:
            raise FacetMismatch(f"Unknown or ambiguous parameter {name!r}; check facets")
        options, code = facet["values"], facet["code"]
        if op == "=":
            required.add(code)
            values = [value] if raw or value in options else [v.strip() for v in value.split(",")]
            if len(values) > 30 or not all(values):
                raise FacetMismatch(f"Invalid value for {name!r}; check facets")
            missing = set(values).difference(options)
            if missing:
                # Only ignore an OR alternative if another inferred catalog recognizes it.
                for other in inferred_facets:
                    if match := _parameter(other, name, raw):
                        missing.difference_update(match["values"])
                if missing:
                    raise FacetMismatch(f"Invalid value for {name!r}; check facets")
                values = [v for v in values if v in options]
        else:
            values = _expand(options, op, value)
            if not values:
                raise FacetMismatch(f"No parameter values match {expression!r}")
        groups.setdefault(code, []).extend(f"{v}@{code}" for v in values)
    # Repeated equalities for one code also form an OR group. Never omit a whole group.
    if any(not groups.get(key) for key in required):
        raise FacetMismatch("No matching alternative in this catalog")


def _check_id(value: int, key: str) -> None:
    if type(value) is not int or not 0 < value < 2**63:
        raise ProviderRequestError(f"{key} must be a positive integer ID")


def validate_filter(catalog_id: int | None, query: str, limit: int, page: int, sort: int,
                    preorder: bool, brands: list[int] | None, packages: list[str] | None,
                    arrange: str, params: list[str] | None, min_price: str, max_price: str,
                    facets: bool) -> ListQuery:
    keyword = text(query, "query")
    if catalog_id is not None:
        _check_id(catalog_id, "catalog_id")
    elif not keyword:
        raise ProviderRequestError("Provide catalog_id or query")
    if type(limit) is not int or not 1 <= limit <= 30 or type(page) is not int or not 1 <= page <= 150:
        raise ProviderRequestError("Expected limit 1–30 and page 1–150")
    if type(sort) is not int or sort not in (0, 1, 2, 6, 8, 9):
        raise ProviderRequestError("Invalid sort; use 0, 1, 2, 6, 8 or 9")
    if type(preorder) is not bool or type(facets) is not bool:
        raise ProviderRequestError("preorder and facets must be booleans")
    for name, values in (("brands", brands), ("packages", packages), ("params", params)):
        if values is not None and (not isinstance(values, list) or len(values) > 30):
            raise ProviderRequestError(f"{name} must be a list of at most 30 entries")
    for brand in brands or []:
        _check_id(brand, "brand")
    for item in (packages or []) + (params or []):
        text(item, "package/parameter", allow_empty=False)
    base = {"keyword": keyword, "currPage": page, "pageSize": limit, "sort": sort,
            "stock": str(not preorder).lower()}
    if (arrange := text(arrange, "arrange")):
        base["arrange"] = arrange
    for name, price in (("queryBeginPrice", min_price), ("queryEndPrice", max_price)):
        if not isinstance(price, str) or len(price) > 32 or (price and not re.fullmatch(
            r"(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)", price
        )):
            raise ProviderRequestError("Prices must be non-negative decimal strings")
        if price:
            base[name] = price
    if min_price and max_price and Decimal(min_price) > Decimal(max_price):
        raise ProviderRequestError("min_price exceeds max_price")
    return base


def plan_queries(base: ListQuery, catalog_id: int, brands: list[int], packages: list[str],
                 params: list[str], facets: Facets, *, inferred_facets: tuple[Facets, ...] = ()) -> list[ListQuery]:
    groups = {"brand": [str(b) for b in brands], "standard": [p.strip() for p in packages]}
    _resolve_params([p.strip() for p in params], facets, groups, inferred_facets)
    groups = {key: list(dict.fromkeys(values)) for key, values in groups.items() if values}
    if any(len(groups.get(key, [])) > 30 for key in ("brand", "standard")):
        raise ProviderRequestError("Too many brands or packages")
    planned = []

    def split(parts: dict[str, list[str]]) -> None:
        if len(planned) >= MAX_SHARDS:
            raise ProviderRequestError("Too many filter shards; narrow the conditions")
        request = {**base, "catalog": catalog_id}
        params = []
        for key, values in parts.items():
            if key in ("standard", "brand"):
                request[key] = "$".join(values)
            else:
                params.extend(values)
        if params:
            request["param"] = "$".join(params)
        # The extra bytes allow for page number/size changes during merged reads.
        if len(LIST_PATH) + 1 + len(urlencode(request)) + 8 <= URI_BUDGET:
            planned.append(request)
            return
        # Split exactly one OR group; all AND constraints survive on both sides.
        choices = [key for key in parts if len(parts[key]) > 1]
        if not choices:
            raise ProviderRequestError("Encoded LCSC query too long; shorten the conditions")
        key = max(choices, key=lambda k: len(urlencode({k: "$".join(parts[k])})))
        values = parts[key]
        half = len(values) // 2
        split({**parts, key: values[:half]})
        split({**parts, key: values[half:]})

    split(groups)
    return planned
