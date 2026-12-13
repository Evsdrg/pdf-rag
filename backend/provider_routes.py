"""REST endpoints for optional product data providers."""
from fastapi import APIRouter

from . import agent_api

router = APIRouter(prefix="/api/providers", tags=["product providers"])


def _call(function, *args, **kwargs):
    from fastapi.responses import JSONResponse
    payload, status = agent_api.invoke(function, *args, **kwargs)
    return JSONResponse(payload, status_code=status)


@router.get("")
def providers():
    return _call(agent_api.provider_list)


@router.get("/{provider}/search")
def search(provider: str, query: str, limit: int = 30):
    return _call(agent_api.provider_search, provider=provider, query=query, limit=limit)


@router.get("/{provider}/products/{product_id}")
def product(provider: str, product_id: str):
    return _call(agent_api.provider_product, provider=provider, product_id=product_id)


@router.get("/{provider}/products/{product_id}/documents")
def product_documents(provider: str, product_id: str):
    return _call(agent_api.provider_documents, provider=provider, product_id=product_id)
