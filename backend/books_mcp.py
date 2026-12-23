"""Read-only stdio MCP entry point bound to one explicit books collection."""
from __future__ import annotations

import argparse
import json
from typing import Annotated, Literal

from fastmcp import FastMCP
from fastmcp.exceptions import ToolError
from pydantic import Field

from . import books

MAX_RESPONSE_BYTES = 32_000
Category = Annotated[list[str] | None, Field(description="路径各级分类名；前缀匹配。[] 明确未分类，null 不限", max_length=64)]
Id = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]


def _size(value):
    return len(json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode())


def _bounded(value, key, *, pagination=False):
    """Do not split a locator or item. A bounded prefix still contains valid IDs."""
    original = value[key]
    value[key] = []
    value["omitted_for_budget"] = len(original)
    original_after = value.get("next_after")
    if pagination:
        value["next_after"] = None
    for item in original:
        value[key].append(item)
        value["omitted_for_budget"] -= 1
        if pagination:
            value["next_after"] = item["doc_id"]
        if _size(value) > MAX_RESPONSE_BYTES:
            value[key].pop()
            value["omitted_for_budget"] += 1
            if pagination:
                value["next_after"] = value[key][-1]["doc_id"] if value[key] else None
            break
    if pagination and value["omitted_for_budget"] == 0:
        value["next_after"] = original_after
    if original and not value[key]:
        raise ToolError("RESPONSE_TOO_LARGE: 单条响应超出 32KB 预算，请缩小文档/分块规模")
    if _size(value) > MAX_RESPONSE_BYTES:
        raise ToolError("RESPONSE_TOO_LARGE: 响应超出 32KB 预算，请缩小范围")
    return value


def create_server(c, *, exact_path=None, quantity_path=None):
    mcp = FastMCP("pdf-rag-books", instructions=(
        "只读、离线书籍集合；不读其他集合、不导入、不上传、不使用模型。"
        "books_search 返回索引片段，不是已核验原文；调用 books_read，传 doc_id、block_id、"
        "expected_version 回读原件。源变更或验证失败时不要引用旧片段。"
        "分类数组逐级前缀匹配；null 不限，[] 仅未分类。无命中不自动放宽。"
        "books_list 分页请使用 next_after 和同一 generation。"
        "默认 match=all 严格 AND；开放自然问句可明确选 natural（等同 any 的 OR，不自动放宽）。"
    ))

    def readonly(fn):
        return mcp.tool(fn, annotations={"readOnlyHint": True, "openWorldHint": False},
                        output_schema=None)

    @readonly
    def books_list(root_id: str | None = None, source: str | None = None,
                   category: Category = None, source_category: Category = None,
                   file: str | None = None, doc_id: Id | None = None,
                   limit: Annotated[int, Field(ge=1,le=100)] = 30,
                   after: Id | None = None,
                   expected_generation: Annotated[int | None, Field(ge=0)] = None) -> dict:
        """列出选定集合中已索引文献；不枚举原件目录。"""
        try:
            result=books.list_documents(c,root_id=root_id,source=source,category=category,
                    source_category=source_category,file=file,doc_id=doc_id,
                    limit=limit,after=after,expected_generation=expected_generation)
            return _bounded(result,"documents",pagination=True)
        except books.BooksError as exc:
            raise ToolError(f"BOOKS_LIST_FAILED: {exc}") from exc

    @readonly
    def books_search(query: Annotated[str,Field(min_length=1,max_length=1024)],
                     root_id: str | None = None, source: str | None = None,
                     category: Category = None, source_category: Category = None,
                     file: str | None = None, doc_id: Id | None = None,
                     top_k: Annotated[int | None,Field(ge=1,le=50)] = None,
                     match: Literal["all","any","natural"] = "all") -> dict:
        """本地全文检索；可明确限制来源、分类、根目录、文献。match=any 明确使用 OR；natural 是开放问句的显式 OR 检索，与 any 排序相同，不扩大范围。"""
        try:
            result=books.search(c,query,root_id=root_id,source=source,category=category,
                      source_category=source_category,file=file,doc_id=doc_id,
                      top_k=top_k,match=match)
            # Snippet preview is not the entire block; locator remains exact.
            for row in result["results"]:
                text=row.pop("text")
                row["snippet"]=text[:1000]
                row["snippet_truncated"]=len(text)>1000
            return _bounded(result,"results")
        except books.BooksError as exc:
            raise ToolError(f"BOOKS_SEARCH_FAILED: {exc}") from exc

    @readonly
    def books_read(doc_id: Id, block_id: Id, expected_version: Id) -> dict:
        """按检索结果的不透明 ID 核验并回读原件中的一个精确块，不接受任意路径或 locator。"""
        try:
            result=books.read_block(c,doc_id,block_id,expected_version=expected_version)
            if _size(result)>MAX_RESPONSE_BYTES:
                raise ToolError("RESPONSE_TOO_LARGE: 原文块超过响应预算，请使用本机 CLI 或以更小分块重建")
            return result
        except books.BooksError as exc:
            raise ToolError(f"BOOKS_READ_FAILED: {exc}") from exc

    if exact_path is not None or quantity_path is not None:
        from .books_mcp_lexical import register_lexical
        register_lexical(c, readonly, exact_path=exact_path, quantity_path=quantity_path,
                         bounded=_bounded, size=_size, max_bytes=MAX_RESPONSE_BYTES)
    return mcp


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__,allow_abbrev=False)
    parser.add_argument("--registry",required=True)
    parser.add_argument("--collection",required=True)
    parser.add_argument("--exact-sidecar",help="operator-configured absolute exact sidecar; registers optional read-only tool")
    parser.add_argument("--quantity-sidecar",help="operator-configured absolute quantity sidecar; registers optional read-only tool")
    args=parser.parse_args(argv)
    c=books.load_collection(args.registry,args.collection)
    # Opening the index is read-only and verifies binding, no implicit initialization.
    with books.connect(c):
        pass
    create_server(c, exact_path=args.exact_sidecar, quantity_path=args.quantity_sidecar).run(transport="stdio",show_banner=False)


if __name__=="__main__":
    main()
