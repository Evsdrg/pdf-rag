"""单附件访问策略、REST、无状态 MCP 和独立进程的离线契约。"""
import asyncio
import json
import os
import secrets
import socket
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from fastmcp import Client
from fastmcp.client.transports import StdioTransport
import server
from backend import (
    archive_rules,
    bundle,
    config,
    document_import,
    ingest_lock,
    main,
    manual_access,
    manual_service,
    provider_service,
)
from tests.fixtures.mcp import ACCEPT, _parse_sse
from tests.fixtures import integration


OPTIONS = '/api/providers/archive-options'


DOC = dict(provider='lcsc', product_id='C123', document_id='a' * 64)


URL = '/api/providers/lcsc/products/C123/{}/' + DOC['document_id']


PREVIEW = {'file': 'manual.pdf', 'warnings': [], 'reused': False}


IMPORTED = {**DOC, 'ok': True, 'file': 'manual.pdf', 'indexed': False, 'stored': True,
            'ingest_started': True, 'bytes': 1024, 'sha256': 'b' * 64}


def mcp_call(client, name, args=None, headers=(), path='/mcp/'):
    body = {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call',
            'params': {'name': 'pdf_rag_' + name, 'arguments': args or {}}}
    response = client.post(path, json=body, headers=[*ACCEPT.items(), *headers])
    if response.status_code != 200 or 'mcp-session-id' in response.headers:
        raise AssertionError('非预期的 MCP 传输状态')
    result = _parse_sse(response.text)[0]['result']
    payload = json.loads(result['content'][0]['text'])
    if result['isError'] != ('error' in payload) or payload['schema_version'] != 2:
        raise AssertionError('领域错误和工具结果标志不符')
    return payload


@integration
class ManualAccessTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.multiple(config, ADMIN_TOKEN='', MANUAL_ACCESS='', MANUAL_TOKEN='',
                                         MANUAL_TOKEN_HEADER='', STDIO_MANUAL_TOKEN='', MCP_MANUAL_BACKEND='',
                                         SETTINGS_FILE=root / 'data' / 'settings.json', DB_PATH=str(root / 'db'),
                                         EXTERNAL_ROOT=str(root / 'external'), PDF_ROOT=str(root / 'ordinary'),
                                         EXTERNAL_ROOTS_JSON='{}', _loaded=False, _overrides={}))
        self.enterContext(patch.object(socket.socket, 'connect', side_effect=AssertionError('offline')))
        self.client = self.enterContext(TestClient(main.app))
        self.token = secrets.token_hex(20)
        self.key = 'X-Lab-Key'
        self.headers = {self.key: self.token}
        self.enterContext(patch.object(main, '_spawn_daemon', side_effect=AssertionError('no restart')))
        self.enterContext(patch.object(main, '_exit_soon', side_effect=AssertionError('no shutdown')))
        self.spawn = self.enterContext(patch.object(ingest_lock, 'spawn', side_effect=AssertionError('no ingest')))

    def access(self):
        response = self.client.get('/api/providers')
        self.assertEqual(response.status_code, 200)
        self.assertNotIn(self.token, response.text)
        return response.json()['manual_access']

    def test_policy_defaults_and_legacy_upgrade(self):
        trusted = {'mode': 'trusted', 'header': None, 'available': True}
        self.assertEqual(self.access(), trusted)
        self.assertEqual(self.client.get(OPTIONS).status_code, 200)
        self.assertEqual(self.client.get(OPTIONS, headers={'X-Manual-Token': 'wrong'}).status_code, 403)
        config.ADMIN_TOKEN = self.token
        admin = {'X-Admin-Token': self.token}
        self.assertEqual(self.access(), {'mode': 'token', 'header': 'X-Admin-Token', 'available': True})
        self.assertEqual(self.client.get(OPTIONS).status_code, 403)
        self.assertEqual(self.client.get(OPTIONS, headers=admin).status_code, 200)
        self.assertEqual(self.client.get(OPTIONS, headers={'X-Manual-Token': self.token}).status_code, 403)
        config.MANUAL_ACCESS = 'trusted'
        self.assertEqual(self.access(), trusted)
        self.assertEqual(self.client.get(OPTIONS).status_code, 200)
        self.assertEqual(self.client.get('/api/admin/archive').status_code, 403)
        self.assertEqual(self.client.get('/api/admin/archive', headers=admin).status_code, 200)
        config.MANUAL_ACCESS = ''
        config.MANUAL_TOKEN = secrets.token_hex(20)
        self.assertEqual(self.access(), {'mode': 'token', 'header': 'X-Manual-Token', 'available': True})
        self.assertEqual(self.client.get(OPTIONS, headers=admin).status_code, 403)
        self.assertEqual(self.client.get(OPTIONS, headers={'x-manual-token': config.MANUAL_TOKEN}).status_code, 200)

    def test_invalid_configuration_fails_closed_without_changing_queries(self):
        bad_headers = ['Authorization', 'Cookie', 'X-Admin-Token', 'X-Archive-Location', 'X-Forwarded-For',
                       'X-MCP-Request', 'X-Original-URI', 'X-HTTP-Method-Override', 'X-Real-IP', 'X--A',
                       'X-Request-ID', 'X-A\n', 'X-Invalid Key', 'X-K', 'X-' + 'a' * 63]
        config.ADMIN_TOKEN = secrets.token_hex(16)
        for mode, value, header in [('token', '', ''), ('trusted', self.token, ''), ('typo', '', ''),
                                    ('token', config.ADMIN_TOKEN, ''), ('', '   ', ''),
                                    ('', 'bad,token', ''), ('', '', self.key),
                                    *(('', self.token, h) for h in bad_headers)]:
            with self.subTest(mode=mode, header=header), patch.multiple(
                    config, MANUAL_ACCESS=mode, MANUAL_TOKEN=value, MANUAL_TOKEN_HEADER=header):
                self.assertEqual(self.access(), {'mode': 'token', 'header': None, 'available': False})
                result = self.client.get(OPTIONS, headers={'X-Admin-Token': config.ADMIN_TOKEN})
                self.assertEqual(result.status_code, 503)
                self.assertEqual(result.json()['error']['code'], 'MANUAL_ACCESS_UNAVAILABLE')
                self.assertNotIn(self.token, result.text)
        self.assertTrue(self.client.get('/api/providers/lcsc/products/C123/documents?local_only=true').is_success)

    def test_separate_management_and_no_credential_in_snapshot_or_export(self):
        config.MANUAL_TOKEN = self.token
        config.MANUAL_TOKEN_HEADER = self.key
        for admin in ('', secrets.token_hex(16)):
            config.ADMIN_TOKEN = admin
            for method, path in [('GET', '/api/admin/archive'), ('PUT', '/api/admin/archive'),
                                 ('POST', '/api/admin/archive/directories'), ('POST', '/api/providers/lcsc/sync'),
                                 ('POST', '/api/admin/restart'), ('POST', '/api/admin/shutdown')]:
                with self.subTest(method=method, path=path):
                    headers = {**self.headers, 'X-Admin-Token': self.token}
                    r = self.client.request(method, path, headers=headers, json={} if 'archive' in path else None)
                    self.assertEqual(r.status_code, 403)
        for key in ('manual_access', 'manual_token', 'manual_token_header'):
            self.assertEqual(self.client.put('/api/config', json={'values': {key: 'trusted'}}).status_code, 400)
        for data in (self.client.get('/api/config').text, str(bundle.config_payload()), repr(manual_access.policy()),
                     self.client.get('/openapi.json').text, self.client.get(OPTIONS, headers=self.headers).text):
            self.assertNotIn(self.token, data)
        self.assertEqual(self.client.get(OPTIONS).status_code, 403)
        self.spawn.assert_not_called()

    def test_bad_headers_do_not_touch_upstream_lock_or_storage(self):
        config.MANUAL_ACCESS, config.MANUAL_TOKEN, config.MANUAL_TOKEN_HEADER = 'token', self.token, self.key
        self.assertEqual(self.access(), {'mode': 'token', 'header': self.key, 'available': True})
        self.assertTrue(self.client.get(OPTIONS, headers={self.key.lower(): self.token}).is_success)
        for owner, fn in [(document_import, 'preview_document'), (document_import, 'download_document'),
                          (document_import, 'import_document'), (ingest_lock, 'busy'), (archive_rules, 'load'),
                          (provider_service, 'attachment_by_id')]:
            self.enterContext(patch.object(owner, fn, side_effect=AssertionError('authorization must run first')))
        good = (self.key, self.token)
        for headers in [[], [(self.key, '')], [(self.key, ' ')], [(self.key, 'wrong')], [good, good],
                        [good, (self.key.lower(), 'other')], [('X-Manual-Token', self.token)],
                        [good, ('X-Admin-Token', self.token)], [(self.key, self.token + ',' + self.token)]]:
            for method, path in [('GET', OPTIONS), ('GET', URL.format('archive')),
                                 ('POST', URL.format('download')), ('POST', URL.format('import'))]:
                response = self.client.request(method, path, headers=headers)
                self.assertEqual(response.status_code, 403)
                self.assertEqual(response.json()['error']['code'], 'MANUAL_FORBIDDEN')
                self.assertNotIn(self.token, response.text)
        self.assertFalse(config.SETTINGS_FILE.parent.exists())
        self.assertFalse(Path(config.EXTERNAL_ROOT).exists())
        self.spawn.assert_not_called()

    def test_origin_and_attachment_contract_even_without_token(self):
        with patch.object(document_import, 'import_document', return_value=IMPORTED) as save, \
                patch.object(ingest_lock, 'busy', return_value=''):
            for origin in ('http://testserver', *manual_access.DEV_ORIGINS):
                r = self.client.post(URL.format('import'), headers={'Origin': origin})
                self.assertEqual(r.status_code, 200)
            for header in ({'Origin': 'null'}, {'Origin': 'https://outside.example'},
                           {'Sec-Fetch-Site': 'cross-site'}, {'Sec-Fetch-Site': 'same-site'},
                           {'Origin': 'http://testserver', 'Sec-Fetch-Site': 'cross-site'}):
                self.assertEqual(self.client.post(URL.format('import'), headers=header).status_code, 403)
            for args in ({'params': {'url': 'not-accepted'}}, {'content': b'{}'},
                         {'headers': [('X-Archive-Category', 'a'), ('x-archive-category', 'b')]},
                         {'headers': {'X-Archive-Location': '../bad'}}):
                self.assertEqual(self.client.post(URL.format('import'), **args).status_code, 400)
                self.assertEqual(self.client.request('GET', URL.format('archive'), **args).status_code, 400)
            self.assertEqual(save.call_count, 3)
        self.assertEqual(self.client.get(OPTIONS + '?url=bad').status_code, 400)

    def test_choices_are_paginated_sanitized_and_revision_bound(self):
        rules = archive_rules.Rules(default_location='lab', locations=[{'id': 'default'}, {'id': 'lab', 'path': 'hidden'}],
                                    categories=[dict(id=f'c{i}', primary='电' * 160, secondary='源' * 160,
                                                     catalog_ids=[i + 1]) for i in range(101)],
                                    overrides=[dict(product_id='C1', manufacturer='hidden')])
        archive_rules.save(rules)
        rows, cursor = [], ''
        while True:
            response = self.client.get(OPTIONS, params={'limit': 100, 'cursor': cursor})
            self.assertEqual(response.status_code, 200)
            self.assertLessEqual(len(response.content), 32_000)
            self.assertEqual(response.headers['cache-control'], 'no-store')
            for text in ('hidden', 'catalog_ids', 'root', 'overrides', 'manufacturers'):
                self.assertNotIn(text, response.text)
            data = response.json()
            self.assertEqual((data['locations'], data['default_location']), (['default', 'lab'], 'lab'))
            rows += [item['id'] for item in data['categories']]
            if not data['next_cursor']:
                break
            self.assertTrue(data['count'] > 0 and data['truncated'])
            cursor = data['next_cursor']
        self.assertEqual(rows, [f'c{i}' for i in range(101)])
        rules.default_location = 'default'
        archive_rules.save(rules)
        error = self.client.get(OPTIONS, params={'cursor': cursor}).json()['error']
        self.assertEqual(error['code'], 'STALE_CURSOR')
        self.assertEqual(self.client.get(OPTIONS + '?limit=101').status_code, 400)

    def test_mcp_extra_arguments_cannot_turn_import_into_arbitrary_download(self):
        async def check():
            async with Client(server.mcp) as client:
                for field in ('url', 'file', 'token', 'headers'):
                    result = await client.call_tool('pdf_rag_provider_import', {**DOC, field: 'unexpected'},
                                                    raise_on_error=False)
                    self.assertTrue(result.is_error)

        with patch.object(manual_service, 'import_one') as save:
            asyncio.run(check())
            save.assert_not_called()

    def test_stateless_http_isolates_credentials_and_never_inherits_stdio(self):
        config.MANUAL_TOKEN = config.STDIO_MANUAL_TOKEN = self.token
        config.MANUAL_TOKEN_HEADER = self.key
        good = list(self.headers.items())
        bad = [(self.key, 'invalid')]
        for client, path in [(self.client, '/mcp/'),
                             (self.enterContext(TestClient(server.mcp.http_app(path='/', stateless_http=True))), '/')]:
            def call(headers):
                return mcp_call(client, 'archive_options', {'limit': 1}, headers, path)
            headers = [good, [], bad, good * 2, good, good + [('Origin', 'https://foreign.example')]] * 2
            with ThreadPoolExecutor(4) as pool:
                responses = list(pool.map(call, headers))
            for sent, payload in zip(headers, responses):
                self.assertNotIn(self.token, str(payload))
                if sent == good:
                    self.assertEqual(payload['count'], 1)
                else:
                    self.assertEqual(payload['error']['code'], 'MANUAL_FORBIDDEN')
            self.assertEqual(mcp_call(client, 'list_providers', path=path)['manual_access'], self.access())
            with patch.object(manual_service, 'import_one') as save:
                self.assertEqual(mcp_call(client, 'provider_import', DOC, bad, path)['error']['code'], 'MANUAL_FORBIDDEN')
                save.assert_not_called()

    def test_delegation_only_forwards_selected_headers_and_uses_single_rest_writer(self):
        config.MANUAL_TOKEN_HEADER, config.MANUAL_TOKEN = self.key, self.token
        config.MCP_MANUAL_BACKEND = 'http://backend.example:8100'
        sent = []

        def forward(_transport, request):
            sent.append(request.url.path)
            self.assertEqual(request.url.host, 'backend.example')
            self.assertEqual(request.headers[self.key], self.token)
            self.assertFalse({'cookie', 'authorization', 'x-extra'} & set(request.headers))
            self.assertFalse(request.content)
            response = self.client.request(request.method, request.url.raw_path.decode(), headers=request.headers)
            if request.method == 'POST':
                self.assertNotIn('pending_indexing', response.json())
                self.assertNotIn('warnings', response.json())
            # TestClient 持有 ASGI 的异步流，模拟同步 HTTPTransport 时重建已缓冲的响应。
            return httpx.Response(response.status_code, content=response.content,
                                  headers={'content-type': response.headers['content-type']})

        headers = [*self.headers.items(), ('X-Extra', 'ignore'), ('Authorization', 'ignore'), ('Cookie', 'ignore')]
        args = {**DOC, 'category': 'mcu', 'location': 'lab'}
        with patch.object(httpx.HTTPTransport, 'handle_request', forward), \
                patch.object(ingest_lock, 'busy', return_value=''), \
                patch.object(document_import, 'preview_document', return_value=PREVIEW) as preview, \
                patch.object(document_import, 'import_document', return_value=IMPORTED) as save:
            self.assertEqual(mcp_call(self.client, 'archive_options', {'limit': 1}, headers)['count'], 1)
            self.assertEqual(mcp_call(self.client, 'provider_preview', args, headers), {'schema_version': 2, **PREVIEW})
            self.assertTrue(mcp_call(self.client, 'provider_import', args, headers)['ok'])
            for fn in (preview, save):
                self.assertEqual(fn.call_count, 1)
                self.assertEqual(fn.call_args.kwargs['location'], 'lab')
                self.assertEqual(fn.call_args.kwargs['category'], 'mcu')
            self.assertIs(save.call_args.kwargs['spawn'], ingest_lock.spawn)
            for key, value in [('provider', '..'), ('product_id', '../sync'), ('location', 'bad/path'),
                               ('document_id', 'https://example.invalid')]:
                error = mcp_call(self.client, 'provider_import', {**args, key: value}, headers)['error']
                self.assertEqual(error['code'], 'INVALID_ARGUMENT')
            self.assertEqual(sent, [OPTIONS, URL.format('archive'), URL.format('import')])

    def test_preview_download_and_import_share_safe_upstream_errors(self):
        from backend.providers import (LCSCProvider, ProviderHTTPError, ProviderRateLimited, ProviderRegistry,
                                       ProviderTransportError)

        source = self.enterContext(LCSCProvider(enabled=True, transport=httpx.MockTransport(self.fail)))
        self.enterContext(patch.object(provider_service, '_REGISTRY', ProviderRegistry([source])))
        self.enterContext(patch.object(ingest_lock, 'busy', return_value=''))
        self.enterContext(patch.object(document_import, '_previous', return_value=None))
        url = 'https://example.invalid/doc?sign=private'
        for error, expected, code in [
                (ProviderTransportError('timeout'), 503, 'DOCUMENT_IMPORT_FAILED'),
                (ProviderHTTPError(429, url), 503, 'DOCUMENT_IMPORT_FAILED'),
                (ProviderRateLimited(19.2), 503, 'PROVIDER_RATE_LIMITED'),
                (ProviderHTTPError(404, url), 404, 'DOCUMENT_IMPORT_FAILED'),
                (ProviderHTTPError(500, url), 502, 'DOCUMENT_IMPORT_FAILED')]:
            with self.subTest(status=expected, code=code), patch.object(source, 'list_attachments', side_effect=error):
                for method, action in [('GET', 'archive'), ('POST', 'download'), ('POST', 'import')]:
                    result = self.client.request(method, URL.format(action))
                    self.assertEqual(result.status_code, expected)
                    self.assertEqual(result.json()['detail'], result.json()['error']['message'])
                    self.assertNotIn('sign=private', result.text)
                    self.assertEqual(result.json()['error']['code'], code)
                if code == 'PROVIDER_RATE_LIMITED':
                    self.assertEqual(result.json()['error']['details'], {'provider': 'lcsc', 'retry_after': 20})
                self.assertEqual(mcp_call(self.client, 'provider_preview', DOC)['error'], result.json()['error'])
        self.spawn.assert_not_called()

    def test_bad_archive_rules_are_not_reported_as_failed_download(self):
        with patch.object(archive_rules, 'load', side_effect=ValueError('private config')), \
                patch.object(document_import, '_previous', return_value=None), \
                patch.object(provider_service, 'attachment_by_id') as lookup, \
                patch.object(ingest_lock, 'busy', return_value=''):
            for method, url in [('GET', OPTIONS), ('GET', URL.format('archive')), ('POST', URL.format('import'))]:
                r = self.client.request(method, url)
                self.assertEqual(r.status_code, 503)
                self.assertEqual(r.json()['error']['code'], 'ARCHIVE_RULES_UNAVAILABLE')
                self.assertNotIn('private config', r.text)
            lookup.assert_not_called()

    def test_delegate_must_verify_success_shape_identity_and_state(self):
        config.MCP_MANUAL_BACKEND = 'https://backend.example'
        payload = {'schema_version': 2, **IMPORTED}
        for override in [{'provider': 'other'}, {'product_id': 'C12'}, {'document_id': 'b' * 64},
                         {'schema_version': 2.0}, {'bytes': 0}, {'pages': 0},
                         {'sha256': 'bad'}, {'file': '/invalid.pdf'}, {'file': '../outside.pdf'},
                         {'indexed': 'false'}, {'pending_indexing': True}, {'ok': False}]:
            with self.subTest(override=override), patch.object(httpx.HTTPTransport, 'handle_request',
                    return_value=httpx.Response(200, json={**payload, **override})) as send:
                result = mcp_call(self.client, 'provider_import', DOC)
                self.assertEqual(result['error']['code'], 'MANUAL_BACKEND_ERROR')
                self.assertEqual(send.call_count, 1)
        for name, args in [('archive_options', {}), ('provider_preview', DOC), ('provider_import', DOC)]:
            with self.subTest(name=name), patch.object(httpx.HTTPTransport, 'handle_request',
                    return_value=httpx.Response(200, json={'schema_version': 2})):
                self.assertEqual(mcp_call(self.client, name, args)['error']['code'], 'MANUAL_BACKEND_ERROR')
        config.MANUAL_TOKEN = 'indexed'
        with patch.object(httpx.HTTPTransport, 'handle_request', return_value=httpx.Response(200, json=payload)) as send:
            args = {**DOC, 'product_id': 'c123'}
            self.assertEqual(mcp_call(self.client, 'provider_import', args, [('X-Manual-Token', 'indexed')]), payload)
            self.assertEqual(send.call_args.args[-1].url.path, URL.format('import'))
        self.spawn.assert_not_called()

    def test_delegate_rejects_credential_echo_in_otherwise_valid_responses(self):
        config.MCP_MANUAL_BACKEND = 'https://backend.example'
        config.MANUAL_TOKEN = self.token
        good = {'schema_version': 2, **IMPORTED}
        for payload in [{**good, 'warnings': [f'echo {self.token}']}, {**good, self.token: ''},
                        {**good, 'echo': self.token}, {**good, 'ok': 1}]:
            encoded = json.dumps(payload).replace(self.token, f'\\u{ord(self.token[0]):04x}' + self.token[1:])
            result = httpx.Response(200, headers={'Content-Type': 'application/json'}, content=encoded)
            with patch.object(httpx.HTTPTransport, 'handle_request', return_value=result):
                reply = mcp_call(self.client, 'provider_import', DOC, [('X-Manual-Token', self.token)])
                self.assertNotIn(self.token, str(reply))
                self.assertEqual(reply['error']['code'], 'MANUAL_BACKEND_ERROR')

    def test_delegation_does_not_redirect_retry_or_fall_back(self):
        config.MCP_MANUAL_BACKEND = 'https://backend.example'
        config.MANUAL_TOKEN = self.token
        with patch.object(manual_service, 'import_one') as local:
            for result in (httpx.Response(307, headers={'location': 'https://example.invalid'}),
                           httpx.Response(200, text=self.token), httpx.ReadTimeout(self.token),
                           httpx.Response(200, json={'schema_version': 2, 'values': 'a' * 32_000}),
                           httpx.Response(200, json={'schema_version': 2, 'echo': self.token}),
                           httpx.Response(200, headers={'Content-Type': 'application/json'},
                                          content=json.dumps({'schema_version': 2, 'echo': self.token}).replace(
                                              self.token, f'\\u{ord(self.token[0]):04x}' + self.token[1:]))):
                with patch.object(httpx.HTTPTransport, 'handle_request', side_effect=[result]) as send:
                    reply = mcp_call(self.client, 'provider_import', DOC, [('X-Manual-Token', self.token)])
                    self.assertNotIn(self.token, str(reply))
                    self.assertEqual(reply['error']['code'], 'MANUAL_BACKEND_ERROR')
                    self.assertEqual(send.call_count, 1)
            local.assert_not_called()


@integration
class StdioAccessTest(unittest.TestCase):
    def test_real_launcher_keeps_child_output_off_protocol_stream(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        code = ('import sys,pathlib; sys.path.insert(0,sys.argv[1]); from backend import ingest_lock; '
                'ingest_lock.spawn(["--help"], path=pathlib.Path("ingest.lock"))')
        # argparse 帮助走真实子进程 stdout，但在获取实际入库锁、写库或访问模型之前退出。
        env = {k: os.environ[k] for k in ('PATH', 'HOME', 'SYSTEMROOT', 'TEMP', 'TMP') if k in os.environ}
        env.update(PYTHON_DOTENV_DISABLED='1', FASTMCP_ENV_FILE=os.devnull, PYTHONUTF8='1',
                   DB_PATH=str(root / 'db'), PDF_ROOT=str(root / 'pdf'), EXTERNAL_ROOT=str(root / 'ext'))
        result = subprocess.run([sys.executable, '-I', '-c', code, str(config.ROOT)], cwd=root, env=env,
                                capture_output=True, timeout=40, check=True)
        self.assertIn(b'--only', result.stderr)
        self.assertEqual(result.stdout, b'')
        self.assertTrue((root / 'ingest.lock').read_text().isdecimal())
        self.assertFalse((root / 'db').exists())

    def test_real_stdio_accepts_only_separate_client_environment(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        token = secrets.token_hex(20)
        # 用独立配置目录启动真实 FastMCP stdio，绝不读取工作树的运行数据。
        code = ('import sys,pathlib; sys.path.insert(0,sys.argv[1]); from backend import config; '
                'config.SETTINGS_FILE = pathlib.Path.cwd()/"settings.json"; '
                'import server; server.mcp.run(transport="stdio",show_banner=False)')

        async def check():
            for expected, supplied, ok in [('', '', True), (token, '', False), (token, 'wrong', False), (token, token, True)]:
                env = dict(MANUAL_TOKEN=expected, PDF_RAG_MANUAL_TOKEN=supplied, FASTMCP_ENV_FILE=os.devnull,
                           PYTHON_DOTENV_DISABLED='1', LCSC_ENABLED='0', PDF_ROOT=str(root / 'pdf'),
                           DB_PATH=str(root / 'db'), EXTERNAL_ROOT=str(root / 'ext'))
                transport = StdioTransport(sys.executable, ['-I', '-c', code, str(config.ROOT)], cwd=str(root),
                                           env=env, keep_alive=False, log_file=root / 'stdio.log')
                async with Client(transport) as client:
                    result = await client.call_tool('pdf_rag_archive_options', {'limit': 1}, raise_on_error=False)
                    payload = json.loads(result.content[0].text)
                    self.assertNotIn(token, str(payload))
                    self.assertEqual(result.is_error, not ok)
                    if ok:
                        self.assertEqual(payload['count'], 1)
                    else:
                        self.assertEqual(payload['error']['code'], 'MANUAL_FORBIDDEN')

        asyncio.run(check())
        self.assertNotIn(token, (root / 'stdio.log').read_text())


if __name__ == "__main__":
    unittest.main()
