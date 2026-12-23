"""Read-only Books MCP extensions, available only with operator sidecar paths."""
from typing import Annotated, Literal

from fastmcp.exceptions import ToolError
from pydantic import Field
from . import books

Category = Annotated[list[str] | None, Field(description="分类路径逐级前缀匹配", max_length=64)]
Id = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
Query = Annotated[str,Field(min_length=1,max_length=1024)]
TopK = Annotated[int | None,Field(ge=1,le=50)]
LiteralValue = Annotated[str,Field(min_length=1,max_length=64)]


def _snippet(row):
    text = row.pop("text")
    row["snippet"] = text[:1000]
    row["snippet_truncated"] = len(text)>1000


def _bounded_groups(value, *, size, max_bytes):
    """Preserve group separation while bounding the entire MCP response."""
    groups = {key:value[key] for key in ("matches","unknown")}
    for key in groups:
        value[key] = []
    value["omitted_for_budget"] = {key:len(rows) for key,rows in groups.items()}
    for key,rows in groups.items():
        for row in rows:
            _snippet(row)
            value[key].append(row)
            value["omitted_for_budget"][key] -= 1
            if size(value)>max_bytes:
                value[key].pop()
                value["omitted_for_budget"][key] += 1
                # Prefer matched evidence; never substitute unknown for a
                # matched result which could not fit in the response.
                if key == "matches" and not value[key]:
                    raise ToolError("RESPONSE_TOO_LARGE: 数值证据超出响应预算，请缩小范围")
                break
    if size(value)>max_bytes:
        raise ToolError("RESPONSE_TOO_LARGE: 数值检索响应超出预算，请缩小范围")
    return value


def register_lexical(c, readonly, *, exact_path=None, quantity_path=None,
                     bounded, size, max_bytes):
    """Paths are captured from trusted process configuration, never tool args."""
    if exact_path is not None:
        from . import books_exact

        @readonly
        def books_search_exact(query: Query, root_id: str | None = None,
                               source: str | None = None, category: Category = None,
                               source_category: Category = None, file: str | None = None,
                               doc_id: Id | None = None, top_k: TopK = None) -> dict:
            """严格查找一个完整技术标识符；无命中不模糊回退。结果须用 books_read 核验。"""
            try:
                result = books_exact.search(c,exact_path,query,root_id=root_id,source=source,
                            category=category,source_category=source_category,file=file,doc_id=doc_id,top_k=top_k)
                for row in result["results"]:
                    _snippet(row)
                return bounded(result,"results")
            except books.BooksError as exc:
                raise ToolError(f"BOOKS_EXACT_FAILED: {exc}") from exc

    if quantity_path is not None:
        from . import books_quantity

        @readonly
        def books_search_quantity(query: Query, concept: Annotated[str,Field(min_length=1,max_length=40)],
                                  op: Literal["eq","lt","le","gt","ge","between"], value: LiteralValue,
                                  unit: Annotated[str,Field(min_length=1,max_length=24)],
                                  upper: LiteralValue | None = None, root_id: str | None = None,
                                  source: str | None = None, category: Category = None,
                                  source_category: Category = None, file: str | None = None,
                                  doc_id: Id | None = None, top_k: TopK = None,
                                  match: Literal["all","any","natural"] = "all") -> dict:
            """显式数值约束辅助检索。matches 为候选原文字面匹配，unknown 不是满足约束；均须回读。"""
            request = {"concept":concept,"op":op,"value":value,"unit":unit}
            if upper is not None:
                request["upper"] = upper
            try:
                result = books_quantity.search(c,quantity_path,query,request,top_k=top_k,match=match,
                                root_id=root_id,source=source,category=category,
                                source_category=source_category,file=file,doc_id=doc_id)
                return _bounded_groups(result,size=size,max_bytes=max_bytes)
            except (books.BooksError,ValueError) as exc:
                raise ToolError(f"BOOKS_QUANTITY_FAILED: {exc}") from exc
