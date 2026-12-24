"""MCP 适配：与 REST 共用领域校验和响应，文本只发送一份 JSON。"""
import json
import os
import sys
from pathlib import Path
from typing import Annotated, Literal

from fastmcp import FastMCP
from fastmcp.server.dependencies import get_context, get_http_request
from fastmcp.tools.base import ToolResult
from fastmcp.utilities.types import Image
from pydantic import Field

sys.path.insert(0, str(Path(__file__).resolve().parent))

from backend import agent_api, agent_images, agent_tasks, config, manual_access, manual_delegate, manual_service
from backend.mcp_metrics import MCPMetricsMiddleware

mcp = FastMCP("pdf-rag", instructions="""元器件手册库，不查工作区。工具均以 pdf_rag_ 开头，仅 provider_import 写库：
已知原文或符号用 grep；型号/商品号先 resolve_part，核对 manual_resolution，歧义时确认版本再用 files 限定一份手册。找证据用 find_evidence，探索问题用 search。
片段和分数只供定位。用 file/page 回读 read_page，图表用 render_page；把 snippet_ref.index_md5 或 grep 的 index_md5 传给 expected_md5。SOURCE_CHANGED 时停止引用，重索引后再查。引用注明文件、页码、条件和单位。
只读不等于离线：本地检索用 mode=fts、rerank=false、不回读上下文。mixed/vector/auto 可能请求查询向量，重排和 OCR 也可能联网。auto 看 strategy 的 intent、mode、rerank。商城先查 list_providers，按需联网。仅在明确要求入库时用 provider_documents 的附件 ID 导入；不要索取令牌。
结果为 schema_version=2 JSON；检查 warnings/degraded。仅有 next_cursor 时保持条件用 cursor 续读；refine_query 要缩小范围重查。""")
mcp.add_middleware(MCPMetricsMiddleware())


def _tool(title: str, *, online: bool, write: bool = False):
    # openWorldHint 表示可能访问上游，而不是这次请求一定联网。
    return mcp.tool(title=title, output_schema=None,
                    annotations={"readOnlyHint": not write, "openWorldHint": online})


def _arg(description: str, **constraints):
    # 限制公布给 tools/list；边界仍由领域层校验，避免 Pydantic 把原有
    # INVALID_ARGUMENT、INVALID_SECTION 等 JSON 错误替换成框架文本。
    return Field(description=description, json_schema_extra=constraints)


Query = Annotated[str, _arg("问题或关键词", minLength=1, maxLength=200)]
PartQuery = Annotated[str, _arg("型号或商品编号", minLength=1, maxLength=200)]
Category = Annotated[str, _arg("索引类别或子路径")]
Manufacturer = Annotated[str, _arg("原厂、别名或现厂家精确匹配")]
FileFilter = Annotated[str, _arg("路径字面子串")]
File = Annotated[str, _arg("命中的库内相对路径", minLength=1)]
PathItem = Annotated[str, Field(json_schema_extra={"minLength": 1, "maxLength": 1024})]
Paths = Annotated[list[PathItem], Field(json_schema_extra={"maxItems": 50})]
Files = Annotated[Paths | None, _arg("精确路径；省略不限，[] 零命中")]
Mode = Annotated[Literal["fts", "mixed", "vector", "auto"],
                 _arg("全文/混合/向量/自动；auto 返回 strategy")]
Structured = Annotated[bool, _arg("实验性实体扩展，不代替原文")]
Cursor = Annotated[str, _arg("上次的 next_cursor", maxLength=4096)]
Limit = Annotated[int, _arg("每批条数", minimum=1, maximum=100)]
Budget = Annotated[int, _arg("整次字符预算；0 用服务配置", minimum=0, maximum=12000,
                             anyOf=[{"const": 0}, {"minimum": 256}])]
Digest = Annotated[str, _arg("同一原件的 index_md5", pattern="^(?:[0-9a-fA-F]{32})?$")]
Coord = Annotated[float, Field(json_schema_extra={"minimum": 0, "maximum": 1})]
Rect = Annotated[list[Coord], Field(json_schema_extra={"minItems": 4, "maxItems": 4})]
Provider = Annotated[str, _arg("list_providers 返回的名称", minLength=1)]
ProductID = Annotated[str, _arg("确切商品编号，非型号", minLength=1)]
DocumentID = Annotated[str, _arg("provider_documents 的附件 ID", pattern="^[0-9a-f]{64}$")]
Location = Annotated[str, _arg("位置 ID；留空用默认", pattern="^[A-Za-z0-9_-]{0,48}$")]
ArchiveCategory = Annotated[str, _arg("预设分类 ID；留空自动", pattern="^[A-Za-z0-9_-]{0,48}$")]
PartLimit = Annotated[int, _arg("候选数上限", minimum=1, maximum=30)]
ProviderPage = Annotated[int, _arg("商城页码", minimum=1, maximum=150)]
Sort = Annotated[int, _arg("0 综合，1/2 价格升/降，6 销量，8/9 库存降/升", enum=[0, 1, 2, 6, 8, 9])]
PositiveID = Annotated[int, Field(json_schema_extra={"minimum": 1})]
CatalogID = Annotated[int, Field(json_schema_extra={"minimum": 1, "maximum": 2**31 - 1})]
BrandIDs = Annotated[list[PositiveID], Field(json_schema_extra={"maxItems": 30})]
FilterValue = Annotated[str, Field(json_schema_extra={"minLength": 1, "maxLength": 200})]
FilterValues = Annotated[list[FilterValue], Field(json_schema_extra={"maxItems": 30})]
Price = Annotated[str, Field(json_schema_extra={"maxLength": 32, "pattern": r"^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)?$"})]


def _json(payload: dict) -> str:
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":"))


def _call(function, **kwargs) -> ToolResult:
    payload, status = agent_api.invoke(function, **kwargs)
    return ToolResult(content=_json(payload), is_error=status >= 400)


@_tool("手册检索", online=True)
def pdf_rag_search(query: Query, category: Category = "",
                   top_k: Annotated[int, _arg("返回条数", minimum=1, maximum=20)] = 5,
                   file: FileFilter = "",
                   max_per_doc: Annotated[int, _arg("单文件上限；0 用服务配置", minimum=0, maximum=20)] = 0,
                   structured: Structured = False, files: Files = None, mode: Mode = "mixed",
                   rerank: Annotated[bool | None, _arg("省略时 auto 动态决定，其他模式开启；显式值优先")] = None,
                   detail: Annotated[Literal["compact", "standard", "debug"],
                                     _arg("精简片段/标准含评分和计时/调试含检索诊断")] = "standard",
                   manufacturer: Manufacturer = "") -> ToolResult:
    """探索候选页，默认混合检索和重排，可能联网。截断后缩小范围，命中后用 read_page。"""
    return _call(agent_api.search, query=query, category=category, top_k=top_k,
                 file=file, max_per_doc=max_per_doc, structured=structured, files=files,
                 mode=mode, rerank=rerank, detail=detail, manufacturer=manufacturer)


@_tool("手册精确查找", online=False)
def pdf_rag_grep(pattern: Annotated[str, _arg("原文、符号或正则", minLength=1, maxLength=300)],
                 category: Category = "", file: FileFilter = "",
                 max_hits: Annotated[int, _arg("命中页数上限", minimum=1, maximum=100)] = 20,
                 context: Annotated[int, _arg("匹配前后字符数", minimum=0, maximum=500)] = 60,
                 flex_separator: Annotated[bool, _arg("仅 regex：下划线与空白等价")] = True,
                 cursor: Cursor = "", files: Files = None,
                 match_mode: Annotated[Literal["regex", "literal", "symbol"],
                                       _arg("正则/字面串/符号（下划线与空白等价）")] = "regex",
                 manufacturer: Manufacturer = "") -> ToolResult:
    """本地索引按页查找。AT+MODE 用 literal，VDD_IO 用 symbol；用 read_page 核对。"""
    return _call(agent_api.grep, pattern=pattern, category=category, file=file,
                 max_hits=max_hits, context=context, flex_separator=flex_separator, cursor=cursor,
                 files=files, match_mode=match_mode, manufacturer=manufacturer)


@_tool("手册读页", online=True)
def pdf_rag_read_page(file: File, page: Annotated[int, _arg("从 1 开始", minimum=1, maximum=1_000_000)],
                      max_chars: Budget = 0, cursor: Cursor = "", expected_md5: Digest = "") -> ToolResult:
    """回读 PDF 物理页或 Markdown 一级标题页，可能联网 OCR。跨页表格用 read_pages。"""
    return _call(agent_api.read_page, file=file, page=page, max_chars=max_chars,
                 cursor=cursor, expected_md5=expected_md5)


@_tool("手册多页", online=True)
def pdf_rag_read_pages(file: File, pages: Annotated[str, _arg("如 1,3-5，最多 50 页", minLength=1)],
                       max_chars: Budget = 0, cursor: Cursor = "", expected_md5: Digest = "") -> ToolResult:
    """连续或跳页核对上下文，可能联网 OCR。逐页检查 error，图表用 render_page。"""
    return _call(agent_api.read_pages, file=file, pages=pages, max_chars=max_chars,
                 cursor=cursor, expected_md5=expected_md5)


@_tool("手册章节", online=True)
def pdf_rag_read_section(file: File, section_id: Annotated[str, _arg("取自 get_outline", minLength=1)],
                         max_chars: Budget = 0, cursor: Cursor = "", expected_md5: Digest = "") -> ToolResult:
    """按目录回读章节，可能联网 OCR。PDF 共享页可能含相邻节，标识失效重取目录。"""
    return _call(agent_api.read_section, file=file, section_id=section_id,
                 max_chars=max_chars, cursor=cursor, expected_md5=expected_md5)


@_tool("手册目录", online=False)
def pdf_rag_get_outline(file: File, max_level: Annotated[int, _arg("目录深度", minimum=1, maximum=6)] = 2,
                        limit: Limit = 60, cursor: Cursor = "") -> ToolResult:
    """取 PDF 书签或 Markdown 标题，将 section_id 传给 read_section；无目录用 grep。"""
    return _call(agent_api.get_outline, file=file, max_level=max_level, limit=limit, cursor=cursor)


@_tool("手册页图", online=False)
def pdf_rag_render_page(file: File, page: Annotated[int, _arg("PDF 物理页", minimum=1)],
                        clip: Annotated[Rect | None, _arg("归一化 [x0,y0,x1,y1]，左上至右下")] = None,
                        max_size: Annotated[int, _arg("最长边像素", minimum=256, maximum=2400)] = 1600,
                        expected_md5: Digest = "") -> ToolResult:
    """本地查看 PDF 曲线、封装或原理图。返回元数据和原生 JPEG，不调用 OCR。"""
    result, status = agent_api.invoke(agent_images.render, file=file, page=page, clip=clip,
                                      max_size=max_size, expected_md5=expected_md5)
    if status >= 400:
        return ToolResult(content=_json(result), is_error=True)
    metadata, data = result
    return ToolResult(content=[_json(metadata), Image(data=data, format="jpeg")])


@_tool("手册分类", online=False)
def pdf_rag_list_categories() -> ToolResult:
    """列出已索引类别和子类，用 category 缩小检索范围。"""
    return _call(agent_api.list_categories)


@_tool("手册文件", online=False)
def pdf_rag_list_files(category: Category = "", file: FileFilter = "",
                       model_no: Annotated[str, _arg("型号子串")] = "",
                       kind: Annotated[str, _arg("文档格式；空为不限", enum=["", "pdf", "md"])] = "",
                       limit: Limit = 30, cursor: Cursor = "", manufacturer: Manufacturer = "") -> ToolResult:
    """列出已索引路径供 files 筛选。pages 是索引最大页号，不是原件总页数。"""
    return _call(agent_api.list_files, category=category, file=file, model_no=model_no,
                 kind=kind, limit=limit, cursor=cursor, manufacturer=manufacturer)


@_tool("手册状态", online=False)
def pdf_rag_status() -> ToolResult:
    """比较源文件和索引覆盖，查看最近 OCR 状态，不探测上游。"""
    return _call(agent_api.status)


@_tool("元器件数据源", online=False)
def pdf_rag_list_providers() -> ToolResult:
    """列出来源、启用状态、能力和手册权限 manual_access，不探测上游。"""
    return _call(agent_api.provider_list)


@_tool("元器件搜索", online=True)
def pdf_rag_provider_search(provider: Provider, query: PartQuery, limit: PartLimit = 30,
                            page: ProviderPage = 1, sort: Sort = 0,
                            stock: Annotated[bool, _arg("仅看有库存商品")] = False) -> ToolResult:
    """联网搜索商品候选，确认商品编号后用 provider_part 查详情。"""
    return _call(agent_api.provider_search, provider=provider, query=query, limit=limit,
                 page=page, sort=sort, stock=stock)


@_tool("元器件详情", online=True)
def pdf_rag_provider_part(provider: Provider, product_id: ProductID,
                          include_price: Annotated[bool, _arg("附查阶梯价和库存")] = True) -> ToolResult:
    """联网读取指定商品参数；查附件和本地绑定用 provider_documents。"""
    return _call(agent_api.provider_product, provider=provider, product_id=product_id, include_price=include_price)


@_tool("元器件手册", online=True)
def pdf_rag_provider_documents(provider: Provider, product_id: ProductID,
                               local_only: Annotated[bool, _arg("仅查本地绑定，不联网")] = False,
                               kind: Annotated[Literal["all", "spec", "cert"], _arg("全部/规格书/证书")] = "all") -> ToolResult:
    """默认联网列出商城附件和本地绑定，不访问原厂、不下载。external=true 仅标明链接来源；用已索引路径查证据。"""
    return _call(agent_api.provider_documents, provider=provider, product_id=product_id,
                 local_only=local_only, kind=kind)


def _manual(action: str, **kwargs) -> dict:
    # 不能把 HTTP 请求上下文丢失当成 stdio，也不能让一个请求的凭据留给下一个。
    transport = get_context().transport
    try:
        request = get_http_request()
    except RuntimeError:
        if transport not in (None, "stdio"):
            raise manual_access.Forbidden("没有可验证的手册请求") from None
        request = None
    credentials = manual_access.authorize(request, stdio=transport == "stdio")
    if config.MCP_MANUAL_BACKEND:
        return manual_delegate.call(action, credentials, **kwargs)
    function = {"options": manual_service.archive_options, "preview": manual_service.preview,
                "import": manual_service.import_one}[action]
    return function(**kwargs)


@_tool("归档选项", online=False)
def pdf_rag_archive_options(limit: Limit = 50, cursor: Cursor = "") -> ToolResult:
    """列出可选位置和预设分类 ID。默认归档无需先调用。"""
    return _call(_manual, action="options", limit=limit, cursor=cursor)


@_tool("预览归档", online=True)
def pdf_rag_provider_preview(provider: Provider, product_id: ProductID, document_id: DocumentID,
                             location: Location = "", category: ArchiveCategory = "") -> ToolResult:
    """预览选中附件的库内路径和复用情况，可能查商城，不取 PDF、不写库。"""
    return _call(_manual, action="preview", provider=provider, product_id=product_id, document_id=document_id,
                 location=location, category=category)


@_tool("导入手册", online=True, write=True)
def pdf_rag_provider_import(provider: Provider, product_id: ProductID, document_id: DocumentID,
                            location: Location = "", category: ArchiveCategory = "") -> ToolResult:
    """下载或复用指定 PDF，写库并按需启动索引。ingest_started 不等于 indexed；用 provider_documents 本地复查。"""
    return _call(_manual, action="import", provider=provider, product_id=product_id, document_id=document_id,
                 location=location, category=category)


@_tool("商城分类", online=True)
def pdf_rag_provider_catalogs(provider: Provider, match: Annotated[str, _arg("分类关键词", maxLength=200)] = "",
                              leaf: Annotated[bool, _arg("只列末级分类")] = False,
                              limit: Limit = 30, cursor: Cursor = "") -> ToolResult:
    """联网查商城分类，将 catalog_id 传给 provider_filter；本地手册分类用 list_categories。"""
    return _call(agent_api.provider_catalogs, provider=provider, match=match, leaf=leaf, limit=limit, cursor=cursor)


@_tool("商城筛选", online=True)
def pdf_rag_provider_filter(provider: Provider,
                            catalog_id: Annotated[CatalogID | None, _arg("商城分类 ID")] = None,
                            query: Annotated[str, _arg("商品关键词", maxLength=200)] = "",
                            limit: PartLimit = 10, page: ProviderPage = 1, sort: Sort = 0,
                            preorder: Annotated[bool, _arg("包含预订；默认仅现货")] = False,
                            brands: Annotated[BrandIDs | None, _arg("品牌 ID 列表")] = None,
                            packages: Annotated[FilterValues | None, _arg("封装列表，保留名称内逗号")] = None,
                            arrange: Annotated[str, _arg("包装方式", maxLength=200)] = "",
                            params: Annotated[FilterValues | None, _arg("筛选表达式，如 名称=值、名称>=阈值")] = None,
                            min_price: Annotated[Price, _arg("最低单价字符串")] = "",
                            max_price: Annotated[Price, _arg("最高单价字符串")] = "",
                            facets: Annotated[bool, _arg("返回可用筛选项")] = False) -> ToolResult:
    """联网筛选商品，catalog_id 和 query 至少给一项。先用 facets=true 查筛选值。"""
    return _call(agent_api.provider_filter, provider=provider, catalog_id=catalog_id, query=query,
                 limit=limit, page=page, sort=sort, preorder=preorder, brands=brands, packages=packages,
                 arrange=arrange, params=params, min_price=min_price, max_price=max_price, facets=facets)


@_tool("元器件识别", online=True)
def pdf_rag_resolve_part(query: PartQuery, provider: Annotated[str, _arg("留空仅本地；指定才联网")] = "",
                         limit: PartLimit = 20) -> ToolResult:
    """按型号或商品号找手册。exact 不代表手册唯一；看 manual_resolution，确认后用 find_evidence。"""
    return _call(agent_tasks.resolve_part, query=query, provider=provider, limit=limit)


@_tool("手册证据", online=True)
def pdf_rag_find_evidence(query: Query, model_no: Annotated[str, _arg("确切型号，与文件和类别取交集")] = "",
                          category: Category = "", files: Files = None,
                          top_k: Annotated[int, _arg("证据条数", minimum=1, maximum=5)] = 3,
                          include_context: Annotated[bool, _arg("回读命中及相邻页，可能联网 OCR；看 snippet_match")] = False,
                          mode: Mode = "fts", rerank: Annotated[bool, _arg("含 auto 在内默认不重排，仍可能用向量")] = False,
                          structured: Structured = False, manufacturer: Manufacturer = "") -> ToolResult:
    """默认本地全文查证据，仅核验版本和页号。MANUAL_AMBIGUOUS 时核对 manuals，指定一份 files 重查。"""
    return _call(agent_tasks.find_evidence, query=query, model_no=model_no, category=category,
                 files=files, top_k=top_k, include_context=include_context, mode=mode,
                 rerank=rerank, structured=structured, manufacturer=manufacturer)


if __name__ == "__main__":
    transport = os.getenv("MCP_TRANSPORT", "stdio")
    kwargs = {}
    if transport != "stdio":
        # 与 backend/main.py 的内嵌模式保持一致:工具不使用会话能力(无 Context、
        # 无 sampling/elicit/进度/订阅,游标自带签名),有状态只会让重启后客户端
        # 带着旧 Mcp-Session-Id 收到 "Session not found"。两种部署形态不能行为不一致。
        kwargs = dict(host=os.getenv("MCP_HOST", "0.0.0.0"),
                      port=int(os.getenv("MCP_PORT", "8101")),
                      path=os.getenv("MCP_PATH", "/mcp"),
                      stateless_http=True)
    mcp.run(transport=transport, **kwargs)
