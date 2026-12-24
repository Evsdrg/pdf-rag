"""独立 MCP 的单附件委托。后端仍逐次校验请求，失败时绝不改成本地写库。"""
import json
import re

import httpx

from . import agent_api, api_models, config, library, manual_service, provider_service
from .agent_paging import MAX_RESPONSE_BYTES


class BackendError(library.LibraryError):
    status = 502
    code = 'MANUAL_BACKEND_ERROR'


_RESPONSES = {'options': api_models.ArchiveOptions, 'preview': api_models.ArchivePreview,
              'import': api_models.DocumentImport}
_PRODUCT = re.compile(r'[a-zA-Z0-9_-][a-zA-Z0-9_.~-]{0,199}')


def _attachment_args(args: dict) -> dict:
    # 先核对原始路径段，再用本地适配器规范化。请求和响应使用同一商品号。
    provider, product, document = args['provider'], args['product_id'], args['document_id']
    if (not re.fullmatch(r'[a-zA-Z0-9_-]{1,64}', provider) or not _PRODUCT.fullmatch(product)
            or not re.fullmatch(r'[a-f0-9]{64}', document)):
        raise library.LibraryError('请提供准确的数据源、商品编号和附件 ID')
    manual_service.check_choices(args['location'], args['category'])
    canonical = provider_service.validate_product_id(provider, product)
    if not _PRODUCT.fullmatch(canonical):
        raise library.LibraryError('数据源返回的商品编号无效')
    return {**args, 'product_id': canonical}


def _route(action: str, args: dict, headers: dict) -> tuple[str, str, dict]:
    if action == 'options':
        agent_api.check_int(args['limit'], 'limit', 1, 100)
        if len(args['cursor']) > 4096:
            raise library.LibraryError('游标过长', code='INVALID_CURSOR')
        return 'GET', '/api/providers/archive-options', {'cursor': args['cursor'], 'limit': args['limit']}
    provider, product, document = args['provider'], args['product_id'], args['document_id']
    if args['location']:
        headers['X-Archive-Location'] = args['location']
    if args['category']:
        headers['X-Archive-Category'] = args['category']
    method, suffix = {'preview': ('GET', 'archive'), 'import': ('POST', 'import')}[action]
    return method, f'/api/providers/{provider}/products/{product}/{suffix}/{document}', {}


def _read_response(result: httpx.Response) -> dict:
    if result.is_redirect or result.headers.get('content-type', '').split(';')[0].strip().lower() != 'application/json':
        raise BackendError('手册后端未返回有效结果')
    body = bytearray()
    for block in result.iter_bytes():
        if len(body) + len(block) > MAX_RESPONSE_BYTES:
            raise BackendError('手册后端响应过大')
        body.extend(block)
    return json.loads(body)


def _echoes(value, secret: str) -> bool:
    # 成功响应的字段名经过模型校验，不能把固定的 indexed 等键名误判为令牌。
    if isinstance(value, str):
        return secret in value
    if isinstance(value, list):
        return any(_echoes(item, secret) for item in value)
    if isinstance(value, dict):
        return any(_echoes(item, secret) for item in value.values())
    return False


def _checked(action, args, status, data, credentials):
    # 先严格验证，再返回原字典，保留可选字段的缺省语义。错误详情不转发任意嵌套内容。
    if status == 200:
        result = _RESPONSES[action].model_validate(data, strict=True, extra='forbid')
        if action == 'import' and ((result.provider, result.document_id) !=
                (args['provider'], args['document_id']) or not (
                    result.product_id == args['product_id'] if result.requested_product_id is None
                    else result.requested_product_id == args['product_id'])):
            raise BackendError('导入结果与所选附件不一致，请核对本地绑定')
        if action == 'options' and result.count > args['limit']:
            raise BackendError('归档选项超过请求条数')
        if any(_echoes(data, value) for value in credentials.values()):
            raise BackendError('手册后端未返回有效结果')
        return data
    if 400 <= status < 600:
        error = api_models.ErrorResponse.model_validate(data, strict=True).error
        if not any(value in error.message or value in error.code for value in credentials.values()):
            failure = library.LibraryError(error.message, code=error.code)
            failure.status = status
            raise failure
    raise BackendError('手册后端未返回有效结果')


def call(action: str, credentials: dict[str, str], **kwargs) -> dict:
    headers = credentials.copy()
    if action not in _RESPONSES:
        raise library.LibraryError('不支持的手册操作')
    if action != 'options':
        kwargs = _attachment_args(kwargs)
    method, path, params = _route(action, kwargs, headers)
    try:
        base = httpx.URL(config.MCP_MANUAL_BACKEND)
        if (base.scheme not in ('http', 'https') or not base.host or base.userinfo
                or base.path != '/' or base.query or base.fragment):
            raise BackendError('MCP_MANUAL_BACKEND 必须是后端的 HTTP(S) 服务地址')
        with httpx.Client(timeout=90, trust_env=False, follow_redirects=False) as client, \
                client.stream(method, base.copy_with(path=path), params=params, headers=headers) as result:
            data = _read_response(result)
        return _checked(action, kwargs, result.status_code, data, credentials)
    except (httpx.HTTPError, httpx.InvalidURL, ValueError, OSError, RecursionError):
        raise BackendError('手册后端请求或响应无效，请核对本地绑定状态后再重试') from None
