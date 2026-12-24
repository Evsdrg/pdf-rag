"""单份手册的请求级授权。与管理接口、数据源能力和普通查询分开。"""
import hmac
import re
from dataclasses import dataclass, field

from starlette.requests import Request

from . import config, library

DEV_ORIGINS = ("http://localhost:5173", "http://127.0.0.1:5173")
_DEFAULT = "X-Manual-Token"
_ADMIN = "X-Admin-Token"
_RESERVED = {"x-admin-token", "x-real-ip", "x-request-id", "x-rewrite-url", "x-method-override", "x-requested-with"}
_PREFIXES = ("x-archive-", "x-forwarded-", "x-original-", "x-http-", "x-mcp-")


class Forbidden(library.LibraryError):
    status = 403
    code = "MANUAL_FORBIDDEN"


class Unavailable(library.LibraryError):
    status = 503
    code = "MANUAL_ACCESS_UNAVAILABLE"


@dataclass(frozen=True)
class Policy:
    header: str | None = None
    secret: str = field(default="", repr=False)
    available: bool = True

    def public(self) -> dict:
        return {"mode": "token" if self.header or not self.available else "trusted",
                "header": self.header, "available": self.available}


def _valid_header(name: str) -> bool:
    return (len(name) <= 64 and re.fullmatch(r"X-[a-z0-9]+(?:-[a-z0-9]+)*", name, re.I | re.ASCII) is not None
            and name.lower() not in _RESERVED and not name.lower().startswith(_PREFIXES))


def policy() -> Policy:
    mode = config.MANUAL_ACCESS
    name = config.MANUAL_TOKEN_HEADER
    token = config.MANUAL_TOKEN
    invalid = Policy(available=False)
    if mode not in ("", "trusted", "token"):
        return invalid
    if token or name or mode == "token":
        name = name or _DEFAULT
        if mode == "trusted" or not _valid_header(name) or token == config.ADMIN_TOKEN:
            return invalid
    elif not mode and config.ADMIN_TOKEN and config.ADMIN_AUTH_MODE != "trusted_local":
        # 旧部署保持原来的凭据和头名；配置独立令牌后不再尝试管理员凭据。
        name, token = _ADMIN, config.ADMIN_TOKEN
    else:
        return Policy()
    if not token or not token.isascii() or not token.isprintable() or token.strip() != token or ',' in token:
        return invalid
    return Policy(name, token)


def _check_origin(request: Request) -> None:
    # CORS 只能阻止读取响应，不能阻止跨站表单发起无正文的 POST。
    origins = request.headers.getlist("origin")
    sites = request.headers.getlist("sec-fetch-site")
    if len(origins) > 1 or len(sites) > 1:
        raise Forbidden("请求来源无效")
    if origins:
        if origins[0] in DEV_ORIGINS:
            return
        expected = f"{request.url.scheme}://{request.url.netloc}"
        if origins[0].lower() != expected.lower():
            raise Forbidden("不允许跨站手册操作")
    if sites and sites[0] not in ("same-origin", "none"):
        raise Forbidden("不允许跨站手册操作")


def check_request(request: Request, *, query_keys: set[str] | None = None) -> None:
    """REST 取件不接受额外 URL、正文或冲突的路径选择。"""
    if (set(request.query_params).difference(query_keys or ()) or "transfer-encoding" in request.headers
            or request.headers.getlist("content-length") not in ([], ["0"])):
        raise library.LibraryError("不接受额外查询参数或请求体")
    for name in ("X-Archive-Location", "X-Archive-Category"):
        if len(request.headers.getlist(name)) > 1:
            raise library.LibraryError("归档选项不能重复")


def authorize(request: Request | None, *, stdio: bool = False, legacy_token: str = "") -> dict[str, str]:
    """仅返回已验证的本次凭据用于指定后端委托，不转发整个请求头。"""
    rule = policy()
    if not rule.available:
        raise Unavailable("手册权限配置无效，请检查 MANUAL_ACCESS、MANUAL_TOKEN 和 MANUAL_TOKEN_HEADER")
    if request is not None:
        _check_origin(request)
        names = {_DEFAULT.lower(), _ADMIN.lower()}
        if rule.header:
            names.add(rule.header.lower())
        supplied = [(name, value) for name in names for value in request.headers.getlist(name)]
    elif stdio and config.STDIO_MANUAL_TOKEN:
        supplied = [((rule.header or _DEFAULT).lower(), config.STDIO_MANUAL_TOKEN)]
    else:
        supplied = [(_ADMIN.lower(), legacy_token)] if legacy_token else []
    if not rule.header and not supplied:
        return {}
    if rule.header and len(supplied) == 1:
        name, value = supplied[0]
        if name == rule.header.lower() and value.isascii() and hmac.compare_digest(value, rule.secret):
            return {rule.header: value}
    raise Forbidden("手册操作未获授权，请检查客户端请求头")
