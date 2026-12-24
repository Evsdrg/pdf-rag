"""REST 只读适配器。约束和实现与 MCP 共用，响应模型供 OpenAPI/SDK 使用。"""
import json
from typing import Annotated, Literal

from fastapi import APIRouter, Query
from fastapi.responses import JSONResponse, Response

from . import agent_api, agent_images, agent_tasks, api_models as models
from .query_intent import RequestMode as Mode

router = APIRouter(prefix="/api/v2", tags=["manuals"], responses=models.ERROR_RESPONSES)
ExactFiles = Annotated[list[str] | None, Query(description="重复传精确路径，最多 50 个；省略不限，files= 表示空范围")]
Manufacturer = Annotated[str, Query(description="精确匹配本地登记的原厂、别名或现厂家，与其他条件取交集")]
Digest = Annotated[str, Query(description="传入搜索或 grep 的 index_md5，原件发生变化时返回 409 SOURCE_CHANGED")]


def _files(paths):
    # 仅单独的 files= 对应 MCP 的 []，混入空路径仍报错。
    return [] if paths == [""] else paths


def _call(function, **kwargs):
    payload, status = agent_api.invoke(function, **kwargs)
    return JSONResponse(payload, status_code=status)


@router.get("/search", response_model=models.SearchResponse)
def search(query: str, category: str = "", top_k: int = 5, file: str = "",
           max_per_doc: int = 0, mode: Mode = "mixed", rerank: bool | None = None,
           structured: bool = False, files: ExactFiles = None,
           detail: Literal["compact", "standard", "debug"] = "standard", manufacturer: Manufacturer = ""):
    """auto 按意图选择召回；省略 rerank 时仅 auto 可自行关闭。纯本地用 fts + rerank=false。"""
    return _call(agent_api.search, query=query, category=category, top_k=top_k,
                 file=file, max_per_doc=max_per_doc, mode=mode, rerank=rerank,
                 structured=structured, files=_files(files), detail=detail, manufacturer=manufacturer)


@router.get("/grep", response_model=models.GrepResponse)
def grep(pattern: str, category: str = "", file: str = "", max_hits: int = 20,
         context: int = 60, flex_separator: bool = True, cursor: str = "",
         files: ExactFiles = None, match_mode: Literal["regex", "literal", "symbol"] = "regex",
         manufacturer: Manufacturer = ""):
    """regex 保留正则语义；literal 原样匹配；symbol 仅将下划线与空白视作等价。"""
    return _call(agent_api.grep, pattern=pattern, category=category, file=file, files=_files(files),
                 match_mode=match_mode, max_hits=max_hits, context=context,
                 flex_separator=flex_separator, cursor=cursor, manufacturer=manufacturer)


@router.get("/page", response_model=models.PageResponse)
def read_page(file: str, page: int, max_chars: int = 0, cursor: str = "", expected_md5: Digest = ""):
    """读取一页，页号从 1 开始。max_chars 为 0 时使用服务配置。"""
    return _call(agent_api.read_page, file=file, page=page, max_chars=max_chars, cursor=cursor,
                 expected_md5=expected_md5)


@router.get("/pages", response_model=models.PagesResponse)
def read_pages(file: str, pages: str, max_chars: int = 0, cursor: str = "", expected_md5: Digest = ""):
    """按 1,3-5 格式读取最多 50 页，共享文本预算。"""
    return _call(agent_api.read_pages, file=file, pages=pages, max_chars=max_chars, cursor=cursor,
                 expected_md5=expected_md5)


@router.get("/section", response_model=models.SectionResponse)
def read_section(file: str, section_id: str, max_chars: int = 0, cursor: str = "", expected_md5: Digest = ""):
    """使用 outline 返回的 section_id 回读章节。"""
    return _call(agent_api.read_section, file=file, section_id=section_id,
                 max_chars=max_chars, cursor=cursor, expected_md5=expected_md5)


@router.get("/outline", response_model=models.OutlineResponse)
def outline(file: str, max_level: int = 2, limit: int = 60, cursor: str = "", expected_md5: Digest = ""):
    return _call(agent_api.get_outline, file=file, max_level=max_level, limit=limit, cursor=cursor, expected_md5=expected_md5)


@router.get("/files", response_model=models.FilesResponse)
def files(category: str = "", file: str = "", model_no: str = "", kind: str = "",
          limit: int = 30, cursor: str = "", manufacturer: Manufacturer = "", keyword: str = "",
          quality: bool = False, suspect_only: bool = False):
    """枚举已索引手册；file/model_no 为子串，keyword 为文件/型号/C号/厂家别名并集。quality/suspect_only 选择主动体检。"""
    return _call(agent_api.list_files, category=category, file=file, model_no=model_no,
                 kind=kind, limit=limit, cursor=cursor, manufacturer=manufacturer, keyword=keyword,
                 quality=quality, suspect_only=suspect_only)


@router.get("/render", response_class=Response, responses=models.RENDER_RESPONSES)
def render(file: str, page: int, clip: str = "", max_size: int = 1600, expected_md5: Digest = ""):
    """渲染 PDF 物理页。clip 为 JSON 字符串 [x0,y0,x1,y1]，每个坐标都在 0–1 之间。"""
    def build():
        return agent_images.render(file, page, agent_images.parse_clip(clip), max_size, expected_md5)
    result, status = agent_api.invoke(build)
    if status != 200:
        return JSONResponse(result, status_code=status)
    metadata, data = result
    return Response(data, media_type=metadata["mime_type"],
                    headers={"X-PDF-RAG-Metadata": json.dumps(metadata, ensure_ascii=True),
                             "Cache-Control": "no-store"})


@router.get("/resolve-part", response_model=models.PartResolution, responses=models.UPSTREAM_ERRORS)
def resolve_part(query: str, provider: str = "", limit: int = 20):
    """按型号或商品编号查本地手册；仅当指定 provider 时附加在线候选。"""
    return _call(agent_tasks.resolve_part, query=query, provider=provider, limit=limit)


@router.get("/evidence", response_model=models.EvidenceResponse)
def find_evidence(query: str, model_no: str = "", category: str = "", files: ExactFiles = None,
                  top_k: int = 3, include_context: bool = False, mode: Mode = "fts",
                  rerank: bool = False, structured: bool = False, manufacturer: Manufacturer = ""):
    """查找已核验原件版本的证据。可选回读相邻页摘录，可能触发 OCR。"""
    return _call(agent_tasks.find_evidence, query=query, model_no=model_no, category=category,
                 files=_files(files), top_k=top_k, include_context=include_context, mode=mode,
                 rerank=rerank, structured=structured, manufacturer=manufacturer)


@router.get("/categories", response_model=models.CategoriesResponse)
def categories():
    return _call(agent_api.list_categories)


@router.get("/status", response_model=models.StatusResponse)
def status():
    return _call(agent_api.status)
