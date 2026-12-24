"""REST endpoints for optional product data providers."""
from typing import Annotated, Literal

from fastapi import APIRouter, Query, Request

from . import agent_api, api_models as models, manual_access, manual_service
from .agent_routes import _call

router = APIRouter(prefix="/api/providers", tags=["product providers"],
                   responses={**models.ERROR_RESPONSES, **models.UPSTREAM_ERRORS})
Sort = Annotated[int, Query(description="0 综合；1/2 价格升/降；6 销量；8/9 库存降/升")]
Page = Annotated[int, Query(ge=1, le=150)]
Options = Annotated[list[str] | None, Query(max_length=30)]


@router.get("", response_model=models.ProvidersResponse)
def providers():
    """列出能力和启用状态，不访问商城。"""
    return _call(agent_api.provider_list)


@router.get("/plugins", response_model=models.PluginsResponse)
def plugins():
    """本地注册的插件及公开元数据，不探测在线可用性。"""
    from . import provider_service

    result = _call(lambda: agent_api.response(**provider_service.list_plugins()))
    result.headers["Cache-Control"] = "no-store"
    return result


@router.get("/archive-options", response_model=models.ArchiveOptions, responses={
    403: {"model": models.ErrorResponse}, 503: {"model": models.ErrorResponse},
})
def archive_options(request: Request, limit: int = 50, cursor: str = ""):
    """手册权限：仅列出逻辑位置和预设分类，不读取管理员配置接口。"""
    def read():
        manual_access.authorize(request)
        manual_access.check_request(request, query_keys={"limit", "cursor"})
        return manual_service.archive_options(limit, cursor)

    result = _call(read)
    result.headers["Cache-Control"] = "no-store"
    return result


@router.get("/{provider}/search", response_model=models.ProductSearchResponse)
def search(provider: str, query: str, limit: int = 30, page: Page = 1, sort: Sort = 0, stock: bool = False):
    """按关键词或型号查候选，stock=true 只查现货。复杂选型使用 filter。"""
    return _call(agent_api.provider_search, provider=provider, query=query, limit=limit, page=page,
                 sort=sort, stock=stock)


@router.get("/{provider}/catalogs", response_model=models.CatalogResponse)
def catalogs(provider: str, match: str = "", leaf: bool = False, limit: int = 30, cursor: str = ""):
    """查商城分类和编号，区别于本地手册分类。"""
    return _call(agent_api.provider_catalogs, provider=provider, match=match, leaf=leaf, limit=limit, cursor=cursor)


@router.get("/{provider}/filter", response_model=models.FilterResponse)
def filter_products(provider: str, catalog_id: Annotated[int | None, Query(gt=0)] = None,
                    query: str = "", limit: int = 10, page: Page = 1, sort: Sort = 0, preorder: bool = False,
                    brands: Annotated[list[int] | None, Query(max_length=30)] = None,
                    packages: Options = None, arrange: str = "", params: Options = None,
                    min_price: str = "", max_price: str = "", facets: bool = False):
    """传分类编号或关键词。默认仅现货。重复传 brands、packages、params；每个封装名保留内部逗号。"""
    return _call(agent_api.provider_filter, provider=provider, catalog_id=catalog_id, query=query,
                 limit=limit, page=page, sort=sort, preorder=preorder, brands=brands, packages=packages,
                 arrange=arrange, params=params, min_price=min_price, max_price=max_price, facets=facets)


@router.get("/{provider}/products/{product_id}", response_model=models.ProductResponse)
def product(provider: str, product_id: str, include_price: bool = True):
    """只查详情及参数时传 include_price=false，不另发实时价格库存请求。"""
    return _call(agent_api.provider_product, provider=provider, product_id=product_id, include_price=include_price)


@router.get("/{provider}/products/{product_id}/documents", response_model=models.DocumentsResponse)
def product_documents(provider: str, product_id: str, local_only: bool = False,
                      kind: Literal["all", "spec", "cert"] = "all"):
    """按商品编号查手册；local_only=true 只查本地关联，即使在线查询已关闭。"""
    return _call(agent_api.provider_documents, provider=provider, product_id=product_id,
                 local_only=local_only, kind=kind)
