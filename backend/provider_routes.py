"""REST endpoints for optional product data providers."""
from fastapi import APIRouter

from . import agent_api, api_models as models
from .agent_routes import _call

router = APIRouter(prefix="/api/providers", tags=["product providers"], responses=models.ERROR_RESPONSES)


@router.get("", response_model=models.ProvidersResponse)
def providers():
    """列出能力和启用状态，不访问商城。"""
    return _call(agent_api.provider_list)


@router.get("/{provider}/search", response_model=models.ProductSearchResponse)
def search(provider: str, query: str, limit: int = 30):
    return _call(agent_api.provider_search, provider=provider, query=query, limit=limit)


@router.get("/{provider}/products/{product_id}", response_model=models.ProductResponse)
def product(provider: str, product_id: str):
    return _call(agent_api.provider_product, provider=provider, product_id=product_id)


@router.get("/{provider}/products/{product_id}/documents", response_model=models.DocumentsResponse)
def product_documents(provider: str, product_id: str, local_only: bool = False):
    """按商品编号查手册；local_only=true 只查本地关联，即使在线查询已关闭。"""
    return _call(agent_api.provider_documents, provider=provider, product_id=product_id, local_only=local_only)
