"""独立 MCP 的单附件委托。后端仍逐次校验请求，失败时绝不改成本地写库。"""
import json
import re

import httpx

from . import agent_api, config, library, manual_service
from .agent_paging import MAX_RESPONSE_BYTES


class BackendError(library.LibraryError):
    status = 502
    code = 'MANUAL_BACKEND_ERROR'


def _route(action: str, args: dict, headers: dict) -> tuple[str, str, dict]:
    if action == 'options':
        agent_api.check_int(args['limit'], 'limit', 1, 100)
        if len(args['cursor']) > 4096:
            raise library.LibraryError('游标过长', code='INVALID_CURSOR')
        return 'GET', '/api/providers/archive-options', {'cursor': args['cursor'], 'limit': args['limit']}
    # 不允许模型决定协议、主机、端口、查询串或任意路径段。
    provider, product, document = args['provider'], args['product_id'], args['document_id']
    if (not re.fullmatch(r'[a-zA-Z0-9_-]{1,64}', provider)
            or not re.fullmatch(r'[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,199}', product)
            or not re.fullmatch(r'[a-f0-9]{64}', document)):
        raise library.LibraryError('请提供准确的数据源、商品编号和附件 ID')
    manual_service.check_choices(args['location'], args['category'])
    if args['location']:
        headers['X-Archive-Location'] = args['location']
    if args['category']:
        headers['X-Archive-Category'] = args['category']
    method, suffix = {'preview': ('GET', 'archive'), 'import': ('POST', 'import')}[action]
    return method, f'/api/providers/{provider}/products/{product}/{suffix}/{document}', {}


def call(action: str, credentials: dict[str, str], **kwargs) -> dict:
    headers = credentials.copy()
    method, path, params = _route(action, kwargs, headers)
    try:
        base = httpx.URL(config.MCP_MANUAL_BACKEND)
        if (base.scheme not in ('http', 'https') or not base.host or base.userinfo
                or base.path != '/' or base.query or base.fragment):
            raise BackendError('MCP_MANUAL_BACKEND 必须是后端的 HTTP(S) 服务地址')
        with httpx.Client(timeout=90, trust_env=False, follow_redirects=False) as client, \
                client.stream(method, base.copy_with(path=path), params=params, headers=headers) as result:
            if result.is_redirect or result.headers.get('content-type', '').split(';')[0] != 'application/json':
                raise BackendError('手册后端未返回有效结果')
            body = bytearray()
            for block in result.iter_bytes():
                if len(body) + len(block) > MAX_RESPONSE_BYTES:
                    raise BackendError('手册后端响应过大')
                body.extend(block)
            data = json.loads(body)
        # 即使上游错误页把头值做了 JSON 转义，也不把它带回模型上下文。
        if credentials:
            text = json.dumps(data, ensure_ascii=False)
            if any(json.dumps(value)[1:-1] in text for value in credentials.values()):
                raise BackendError('手册后端未返回有效结果')
    except (httpx.HTTPError, httpx.InvalidURL, ValueError, OSError):
        raise BackendError('手册后端请求失败，请核对本地绑定状态后再重试') from None
    if not isinstance(data, dict) or data.get('schema_version') != agent_api.SCHEMA_VERSION:
        raise BackendError('手册后端协议版本不匹配')
    if result.status_code == 200 and 'error' not in data:
        return data
    error = data.get('error')
    if isinstance(error, dict) and isinstance(error.get('code'), str) and isinstance(error.get('message'), str):
        failure = library.LibraryError(error['message'], code=error['code'], details=error.get('details'))
        failure.status = result.status_code if result.is_error else 502
        raise failure
    raise BackendError('手册后端未返回有效结果')
