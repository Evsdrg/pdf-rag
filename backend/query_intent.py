"""请求内选路。只看词法与调用者已经给出的范围，不读取文件、调用模型或推断商品身份。"""
import re
from dataclasses import dataclass
from typing import Literal

from . import query_lex

Mode = Literal["fts", "mixed", "vector"]
RequestMode = Literal["fts", "mixed", "vector", "auto"]
Intent = Literal["lookup", "parameter", "comparison", "semantic"]

# 整个查询是一个标识符才走短路。句子里含有型号不代表问题本身是查型号。
# 只短路独立的大写引脚名，不让英文句子里的 mode、switch 等普通词改变选路。
_POWER_PINS = frozenset({"FB", "VFB", "MODE", "PS/SYNC", "PG", "PGOOD", "SEL", "GND", "PGND", "AGND"})
_IDENTIFIER = re.compile(r"(?:[A-Za-z][\w]*(?:_[A-Za-z0-9]+)+|AT\+[A-Za-z0-9_]+|0x[\da-f]+)", re.ASCII | re.I)
_COMPARISON = re.compile(r"比较|对比|区别|差异|分别|\b(?:vs\.?|compare|versus|difference)\b", re.I)


@dataclass(frozen=True, slots=True)
class Strategy:
    mode: Mode
    rerank: bool
    intent: Intent | None = None
    pool_cap: int | None = None
    peak: bool | None = None

    def summary(self) -> dict:
        return {"intent": self.intent, "mode": self.mode, "rerank": self.rerank}


def resolve(query: str, mode: RequestMode, rerank: bool | None, *, scoped: bool) -> Strategy:
    if mode != "auto":
        # 兼容旧调用：仅指定 fts 并不会关闭重排。
        return Strategy(mode, True if rerank is None else rerank)

    text = query.strip()
    keys = query_lex.extract_entities(text, query=True)
    models = [key[6:] for key in keys if key.startswith("model:")]
    symbol = "symbol:" + re.sub(r"[ _\t]+", "", text).casefold()
    slots = query_lex.evidence_slots(text)
    if text in _POWER_PINS or text.casefold() in models or symbol in keys or _IDENTIFIER.fullmatch(text):
        intent, channel = "lookup", "fts"
    elif len(models) > 1 or _COMPARISON.search(text) or len({c for s in slots for c in s.conditions}) > 1:
        intent, channel = "comparison", "mixed"
    elif (slots or any(k.startswith("value:") for k in keys)) and (models or scoped):
        # 没有重排时，跨手册的参数题仅靠型号子串很难把目标页提到前面。
        intent, channel = "parameter", "mixed" if rerank is False and not scoped else "fts"
    else:
        intent, channel = "semantic", "mixed"

    # 无重排时同页多块会挤掉更近的页。保留用户的型号权重和展示窗，
    # 公开题回放中额外提高型号权重会损失首条命中，混合路径扩窗也没有净收益。
    rank = intent != "lookup" if rerank is None else rerank
    return Strategy(channel, rank, intent, pool_cap=16 if channel == "fts" else None,
                    peak=None if rank else True)
