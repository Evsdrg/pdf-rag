"""Deployment-only authorization for administration, not a site-wide login."""
import hmac

from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse

from . import config


def public_policy() -> dict:
    """Only reveal the effective mode and availability, never credentials."""
    mode = config.ADMIN_AUTH_MODE
    if mode == "trusted_local":
        return {"mode": mode, "available": True}
    if mode == "token":
        return {"mode": mode, "available": bool(config.ADMIN_TOKEN)}
    return {"mode": "unavailable", "available": False}


def check_origin(request: Request) -> None:
    """Reject browser-driven cross-site requests before doing any work.

    Missing browser headers are allowed for direct clients on the trusted
    network. Origin/Fetch Metadata are CSRF checks, not client identity.
    Do not accept arbitrary forwarded headers as a trust signal.
    """
    origins = request.headers.getlist("origin")
    sites = request.headers.getlist("sec-fetch-site")
    if len(origins) > 1 or len(sites) > 1:
        raise HTTPException(403, "forbidden")
    expected = f"{request.url.scheme}://{request.url.netloc}"
    if origins and origins[0].lower() != expected.lower():
        raise HTTPException(403, "forbidden")
    if sites and sites[0] not in ("same-origin", "none"):
        raise HTTPException(403, "forbidden")


def require(token: str, request: Request | None = None) -> None:
    mode = config.ADMIN_AUTH_MODE
    if mode == "trusted_local":
        if request is None:
            raise HTTPException(403, "forbidden")
        check_origin(request)
        return
    if mode != "token" or not config.ADMIN_TOKEN:
        raise HTTPException(403, "forbidden")
    if request is not None:
        supplied = request.headers.getlist("x-admin-token")
        if len(supplied) != 1:
            raise HTTPException(403, "forbidden")
        token = supplied[0]
    if not hmac.compare_digest(token.encode(), config.ADMIN_TOKEN.encode()):
        raise HTTPException(403, "forbidden")


class BrowserGuard:
    """ASGI middleware, bypasses MCP streaming and all non-API requests."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if (scope["type"] == "http" and config.ADMIN_AUTH_MODE == "trusted_local"
                and scope.get("path", "").startswith("/api/")
                and scope.get("method") not in ("GET", "HEAD", "OPTIONS")):
            try:
                check_origin(Request(scope))
            except HTTPException as exc:
                await JSONResponse({"detail": exc.detail}, status_code=exc.status_code)(scope, receive, send)
                return
        await self.app(scope, receive, send)
