"""管理员选址、归档和厂家检索的离线联调。商品来自夹具，实际使用本地索引和应用接口。"""
import asyncio
import hashlib
import json
import secrets
import socket
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from urllib.parse import unquote
import httpx
import pymupdf
from fastapi.testclient import TestClient
from fastmcp import Client
from pydantic import ValidationError
import server
from tests.fixtures import symlink_or_skip
from backend import (
    agent_api,
    agent_documents,
    agent_grep,
    archive_layout,
    archive_rules,
    config,
    doc_utils,
    document_import,
    ingest,
    ingest_lock,
    library,
    main,
    provider_bindings,
    provider_service,
    retrieval,
)
from backend.providers import LCSCProvider, ProductDetail, ProviderRegistry
from backend.providers.lcsc import LCSCAttachment
from tests.fixtures import override_config
from tests.fixtures import integration


BRANDS = [dict(name='A', aliases=['原厂甲', 'Alpha'], successor='B', acquired_on='2018-03-05'),
          dict(name='B', aliases=['现厂乙', 'Beta'])]


class ArchiveRuleTest(unittest.TestCase):
    def test_strategy_classification_and_brand_are_independent(self):
        with patch.object(provider_service, 'catalog_levels', return_value=('电源管理', '中间层', 'DC-DC电源芯片')):
            for secondary in (True, False):
                for brand in (True, False):
                    rules = archive_rules.Rules(second_level=secondary, by_manufacturer=brand)
                    layout = archive_layout.layout('C5219190', 'TPS631000DRLR', catalog_id=484,
                                                   name='C5219190_规格书_原厂链接.pdf',
                                                   manufacturer='TI(德州仪器)', rules=rules)
                    folders = ['external', '电源管理'] + ['DC-DC电源芯片'] * secondary + ['TI'] * brand
                    self.assertEqual(layout.file, '/'.join([*folders, 'C5219190_TPS631000DRLR_规格书.pdf']))
                    self.assertEqual(layout.brand.original, 'TI')
                    self.assertEqual(layout.warnings, ())

    def test_precise_filename_and_ambiguous_classification(self):
        name = archive_layout.pdf_name
        self.assertEqual(name('C10', 'AB', 'C10_AB_RevD_规格书.pdf', 'spec'), 'C10_AB_RevD_规格书.pdf')
        self.assertEqual(name('C10', 'AB', 'AB-RevD.PDF', 'spec'), 'C10_AB-RevD_规格书.pdf')
        self.assertEqual(name('C10', 'AB', 'c10_AB.pdf', 'spec'), 'C10_AB_规格书.pdf')
        self.assertEqual(name('C10', 'AB', 'C100_V3.pdf', 'spec'), 'C10_C100_V3_规格书.pdf')
        self.assertEqual(
            name('C5152690', 'SGM2205-3.3XKC3G/TR', 'C5152690_SGM2205-3.3XKC3G/TR_规格书.pdf', 'spec'),
            'C5152690_SGM2205-3.3XKC3G_TR_规格书.pdf',
        )
        long_name = name('C10', 'AB', '器件' * 300, 'cert', 'a' * 64)
        self.assertTrue(long_name.startswith('C10_') and long_name.endswith('_证书_aaaaaaaaaaaa.pdf'))
        self.assertLessEqual(len(long_name.encode()), 180)
        with patch.object(provider_service, 'catalog_levels', side_effect=library.LibraryError('unavailable')):
            layout = archive_layout.layout('C1', 'ABC', catalog_id=4, catalog_name='X/Y', rules=archive_rules.Rules())
            self.assertEqual(layout.directory, 'external/X_Y')
            self.assertIn('暂不可用', layout.warnings[0])

        with patch.object(provider_service, 'catalog_levels',
                          return_value=('板级电路保护/电源管理', '电源管理', 'AC-DC控制器和稳压器')):
            layout = archive_layout.layout('C507635', 'OB2365AMP', catalog_id=483,
                                           manufacturer='OB', rules=archive_rules.Rules())
            self.assertEqual(layout.directory, 'external/电源管理/AC-DC控制器和稳压器/OB')
            self.assertEqual(layout.warnings, ())

        with patch.object(provider_service, 'catalog_levels', return_value=()):
            layout = archive_layout.layout('C1', 'ABC', catalog_id=470, catalog_name='MCU', rules=archive_rules.Rules())
            self.assertEqual(layout.directory, 'external/MCU')
            self.assertIn('未取得唯一', layout.warnings[0])

    def test_before_after_and_unknown_date(self):
        def resolve(policy, date='', **options):
            rules = archive_rules.Rules(ownership=policy, manufacturers=BRANDS, **options)
            return archive_rules.BrandBook(rules).resolve(manufacturer='Alpha', product_id='C5',
                                                         model_no='XYZ123', release_date=date)
        self.assertEqual(resolve('current').directory, 'B')
        self.assertEqual(resolve('original', '2020-01-01').directory, 'A')
        self.assertEqual(resolve('historical', '2018-03-04').directory, 'A')
        self.assertEqual(resolve('historical', '2018-03-05').directory, 'B')
        self.assertEqual(resolve('historical', '2019-01-01').directory, 'B')
        self.assertTrue(resolve('historical').uncertain)
        explicit = resolve('historical', '2020-01-01', overrides=[dict(product_id='C5', manufacturer='A'),
                                                                  dict(model_no='XYZ123', manufacturer='B')])
        self.assertEqual((explicit.directory, explicit.uncertain), ('A', False))
        self.assertEqual(resolve('historical', overrides=[dict(model_no='xyz123', release_date='2019-02-03')]).directory, 'B')
        self.assertEqual(resolve('historical', overrides=[dict(product_id='c5', manufacturer='B')]).directory, 'B')

    def test_conflicts_rejected_before_saving(self):
        for patch_ in [dict(manufacturers=[*BRANDS, dict(name='Αχ', aliases=['Ａ'])]),
                       dict(manufacturers=[BRANDS[0], dict(name='B', successor='Alpha')]),
                       dict(overrides=[dict(model_no='X', product_id='C1', manufacturer='B')]),
                       dict(overrides=[dict(product_id='C1', release_date='2019-02-29')]),
                       dict(categories=[dict(id='x', primary='X', catalog_ids=[1]),
                                        dict(id='y', primary='Y', catalog_ids=[1])]),
                       dict(default_location='missing'), dict(by_manufacturer='no')]:
            with self.subTest(patch=patch_), self.assertRaises(ValidationError):
                archive_rules.Rules(**patch_)


@integration
class IngestSchedulingTest(unittest.TestCase):
    def test_rest_and_mcp_share_one_reservation_across_both_start_orders(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        shared_lock = root / 'ingest.lock'
        rest_lock = root / 'rest-ingest.lock'
        self.enterContext(patch.multiple(config, PDF_ROOT=str(root / 'pdf'), DB_PATH=str(root / 'index'),
                                         EXTERNAL_ROOT=str(root / 'external'), SETTINGS_FILE=root / 'data/settings.json',
                                         ADMIN_TOKEN='', MANUAL_ACCESS='trusted', MANUAL_TOKEN='', MANUAL_TOKEN_HEADER='',
                                         MCP_MANUAL_BACKEND='', _loaded=False, _overrides={}))
        self.enterContext(patch.object(ingest_lock, 'LOCK_FILE', shared_lock))
        # 若 REST 再次使用独立锁路径，会写到此处而非共享锁。
        self.enterContext(patch.object(main, 'LOCK_FILE', rest_lock, create=True))
        self.enterContext(patch.object(library, 'get_table', return_value=None))
        self.enterContext(patch.object(provider_service, '_REGISTRY', ProviderRegistry([
            LCSCProvider(enabled=False)])))
        self.enterContext(patch.object(socket.socket, 'connect', side_effect=AssertionError('offline')))
        simulated_pid = 987654321
        process = SimpleNamespace(pid=simulated_pid, wait=lambda: 0)
        launch = self.enterContext(patch.object(ingest_lock.subprocess, 'Popen', return_value=process))
        self.enterContext(patch.object(ingest_lock, 'pid_alive', side_effect=lambda pid: pid == simulated_pid))
        client = self.enterContext(TestClient(main.app))

        with pymupdf.open() as document:
            document.new_page().insert_text((45, 60), 'shared scheduling fixture')
            body = document.tobytes()
        digest = hashlib.sha256(body).hexdigest()
        relative, _ = document_import.store_pdf('lcsc', 'C1', 'LOCK-FIXTURE', body, digest, catalog_name='MCU')
        document_id = 'a' * 64
        provider_bindings.bind_document(provider='lcsc', external_id='C1', document_id=document_id,
                                        file=relative, md5=hashlib.md5(body).hexdigest(), sha256=digest,
                                        name='fixture.pdf')
        path = f'/api/providers/lcsc/products/C1/import/{document_id}'

        async def mcp_import(*, expect_error):
            async with Client(server.mcp) as mcp:
                result = await mcp.call_tool('pdf_rag_provider_import', {
                    'provider': 'lcsc', 'product_id': 'C1', 'document_id': document_id,
                }, raise_on_error=False)
                self.assertEqual(result.is_error, expect_error, result.content)
                return json.loads(result.content[0].text)

        for first in ('rest', 'mcp'):
            with self.subTest(first=first):
                shared_lock.unlink(missing_ok=True)
                rest_lock.unlink(missing_ok=True)
                launch.reset_mock()
                if first == 'rest':
                    started = client.post(path)
                    self.assertEqual(started.status_code, 200, started.text)
                    self.assertTrue(started.json()['ingest_started'])
                    error = asyncio.run(mcp_import(expect_error=True))
                    self.assertEqual(error['error']['code'], 'INGEST_BUSY')
                else:
                    started = asyncio.run(mcp_import(expect_error=False))
                    self.assertTrue(started['ingest_started'])
                    blocked = client.post(path)
                    self.assertEqual(blocked.status_code, 409, blocked.text)
                    self.assertEqual(blocked.json()['error']['code'], 'INGEST_BUSY')
                launch.assert_called_once()
                self.assertEqual(shared_lock.read_text(encoding='ascii'), str(simulated_pid))
                self.assertFalse(rest_lock.exists(), 'REST must not reserve a separate lock')


@integration
class ArchiveIntegrationTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.root = root
        self.lab = root / 'mounted'
        self.lab.mkdir()
        (root / 'ordinary').mkdir()
        (root / 'external').mkdir()
        self.enterContext(patch.multiple(config, PDF_ROOT=str(root / 'ordinary'), EXTERNAL_ROOT=str(root / 'external'),
                                         EXTERNAL_ROOTS_JSON=json.dumps({'lab': str(self.lab)}),
                                         DB_PATH=str(root / 'index'), SETTINGS_FILE=root / 'data/settings.json',
                                         ADMIN_TOKEN=secrets.token_hex(16), _loaded=False, _overrides={}))
        self.enterContext(patch.object(socket.socket, 'connect', side_effect=AssertionError('offline')))
        self.enterContext(patch.object(ingest_lock, 'busy', return_value=''))
        self.enterContext(patch.object(ingest, 'STATE_FILE', str(root / 'state.json')))
        self.enterContext(patch.object(ingest, 'ProcessPoolExecutor', side_effect=lambda n, **_: ThreadPoolExecutor(n)))
        self.enterContext(patch.object(ingest.ocr_queue, 'OCRPool'))
        self.enterContext(patch.object(ingest, '_new_client'))
        self.embed = self.enterContext(patch.object(ingest, 'embed_batch', side_effect=lambda client, texts: [
            [float(len(text)), 2., 3., 4.] for text in texts]))
        self.enterContext(override_config(embed_model='fixture', embed_dimensions=4, embed_workers=1,
                                          extract_workers=1, ocr_min_chars=0, min_chars_per_page=0))
        for reset in (library.reset_table, retrieval.reset_cache, agent_documents.clear_cache, agent_grep.clear_cache):
            reset()
            self.addCleanup(reset)
        self.spawn = self.enterContext(patch.object(ingest_lock, 'spawn', side_effect=lambda args: ingest._run_only(args[1:])))
        source = self.enterContext(LCSCProvider(enabled=True, retries=0, transport=httpx.MockTransport(self.fail)))
        self.products = {'C5219190': ('TPS631000DRLR', 'TI(德州仪器)'), 'C1': ('AA101', '原厂甲'),
                         'C2': ('BB102', 'Beta'), 'C3': ('CC103', 'A')}
        source.get_product_detail = lambda code: ProductDetail('lcsc', code, *self.products[code],
                                                                attributes={'catalog_id': 484, 'catalog_name': '转换器'})
        source.list_attachments = lambda code: (LCSCAttachment(f'https://vendor.example/{code}',
                                                               f'{code}_规格书_原厂链接.pdf', 'spec', external=True),)
        self.catalog = self.enterContext(patch.object(source, 'catalog_levels', return_value=('电源管理', 'DC-DC电源芯片')))
        self.bodies = {}
        for code, (model, _) in self.products.items():
            with pymupdf.open() as doc:
                doc.new_page().insert_text((45, 60), f'{model} VDD supply voltage test value')
                self.bodies[code] = doc.tobytes()
        self.download = self.enterContext(patch.object(source, 'download_external_attachment',
            side_effect=lambda url, max_bytes: self.bodies[url.rsplit('/', 1)[-1]]))
        self.enterContext(patch.object(provider_service, '_REGISTRY', ProviderRegistry([source])))
        self.client = self.enterContext(TestClient(main.app))
        self.auth = {'X-Admin-Token': config.ADMIN_TOKEN}
        self.settings = '/api/admin/archive'

    def route(self, code, action):
        base = f'/api/providers/lcsc/products/{code}'
        attachment, = self.client.get(base + '/documents').json()['attachments']
        return base + '/' + action + '/' + attachment['document_id']

    def save(self, **changes):
        rules = self.client.get(self.settings, headers=self.auth).json()['rules']
        result = self.client.put(self.settings, headers=self.auth, json={**rules, **changes})
        self.assertEqual(result.status_code, 200, result.text)
        return result.json()['rules']

    def store(self, code, **headers):
        result = self.client.post(self.route(code, 'import'), headers={**self.auth, **headers})
        self.assertEqual(result.status_code, 200, result.text)
        return result.json()['file']

    def test_explicit_choices_preview_and_no_implicit_writes(self):
        self.assertEqual(self.client.get(self.settings).status_code, 403)
        self.assertEqual(self.client.put(self.settings, json={}).status_code, 403)
        info = self.client.get(self.settings, headers=self.auth).json()
        self.assertEqual(info['roots'], ['default', 'lab'])
        self.assertNotIn(str(self.root), str(info))
        locations = [*info['rules']['locations'], dict(id='work', root='lab', path='硬件/手册')]
        self.save(locations=locations)
        url = self.route('C5219190', 'archive')
        self.assertEqual(self.client.get(url).status_code, 403)
        self.assertEqual(self.client.get(url, headers=self.auth).json()['file'],
                         'external/电源管理/DC-DC电源芯片/TI/C5219190_TPS631000DRLR_规格书.pdf')
        selection = {'X-Archive-Location': 'work', 'X-Archive-Category': 'mcu'}
        preview = self.client.get(url, headers={**self.auth, **selection}).json()
        self.assertEqual(preview['file'], 'external/@roots/lab/硬件/手册/MCU与SoC/单片机/TI/C5219190_TPS631000DRLR_规格书.pdf')
        self.assertFalse(preview['reused'])
        self.assertFalse(list(self.lab.iterdir()))
        self.assertFalse(list((self.root / 'external').iterdir()))
        self.download.assert_not_called()
        self.spawn.assert_not_called()
        download = self.client.post(self.route('C5219190', 'download'), headers=self.auth)
        self.assertIn('C5219190_TPS631000DRLR_规格书.pdf', unquote(download.headers['content-disposition']))
        self.assertFalse(list(self.lab.iterdir()))
        file = self.store('C5219190', **selection)
        self.assertEqual(file, preview['file'])
        self.assertEqual(Path(doc_utils.resolve_source(file)).read_bytes(), self.bodies['C5219190'])
        self.assertEqual(agent_api.list_files(category='MCU与SoC', manufacturer='德州仪器')['files'][0]['file'], file)
        self.assertEqual(self.client.get(url, headers=self.auth).json()['file'], file)
        self.assertTrue(self.client.get(url, headers=self.auth).json()['reused'])
        self.assertEqual(self.store('C5219190'), file)
        self.assertEqual(self.download.call_count, 2)
        self.spawn.assert_called_once_with(['--only', file])
        self.catalog.assert_called_once_with(484)
        item, = provider_bindings.list_bindings()
        self.assertEqual((item['manufacturer'], item['catalog_name'], item['catalog_id']), ('TI(德州仪器)', '转换器', 484))

    def test_precreate_only_selected_directories_and_reject_unknown_targets(self):
        url = self.settings + '/directories'
        args = {'category_ids': ['power', 'power', 'sensor']}
        self.assertEqual(self.client.post(url, json=args).status_code, 403)
        self.assertEqual(self.client.post(url, json={'category_ids': []}, headers=self.auth).status_code, 422)
        expected = ['external/电源管理/DC-DC电源芯片', 'external/传感器/温湿度传感器']
        result = self.client.post(url, json=args, headers=self.auth).json()
        self.assertEqual(result, {'directories': expected, 'created': 0})
        self.assertFalse(list((self.root / 'external').iterdir()))
        for created in (2, 0):
            result = self.client.post(url, json={**args, 'preview': False}, headers=self.auth).json()
            self.assertEqual(result, {'directories': expected, 'created': created})
        self.assertFalse(list((self.root / expected[0]).iterdir()))
        base = self.route('C1', 'import')
        for field in ('X-Archive-Location', 'X-Archive-Category'):
            self.assertEqual(self.client.post(base, headers={**self.auth, field: '../bad'}).status_code, 400)
        self.download.assert_not_called()
        self.catalog.assert_not_called()
        self.assertFalse(provider_bindings.list_bindings())

    def test_prepare_explicit_catalogs_deduplicates_and_validates_the_entire_selection(self):
        url = self.settings + '/directories'
        data = dict(category_ids=['power'], catalog_ids=[484, 922], preview=False)
        paths = {484: ('电源管理', 'BuckBoost', 'DC-DC电源芯片'), 922: ('传感器', '温湿度')}
        with patch.object(provider_service, 'catalog_paths', return_value=paths) as catalogs:
            invalid = self.client.post(url, json={**data, 'catalog_ids': [484, 999]}, headers=self.auth)
            self.assertEqual(invalid.status_code, 422)
            self.assertFalse(list((self.root / 'external').iterdir()))
            preview = self.client.post(url, json={**data, 'preview': True}, headers=self.auth).json()
            self.assertEqual(preview, dict(directories=['external/电源管理/DC-DC电源芯片', 'external/传感器/温湿度'], created=0))
            self.assertFalse(list((self.root / 'external').iterdir()))
            result = self.client.post(url, json=data, headers=self.auth).json()
            self.assertEqual(result, {**preview, 'created': 2})
            catalogs.assert_called_with('lcsc', {484, 922})
        self.download.assert_not_called()

    def test_invalid_configuration_never_overwrites_existing_rules(self):
        original = self.save(by_manufacturer=False)
        for root, value in [('default', '../unsafe'), ('default', '/to'), ('default', 'C:/to'),
                            ('lab', 'x/../../y'), ('default', '@roots/lab'), ('unregistered', 'x')]:
            locations = [dict(id='default'), dict(id='new', root=root, path=value)]
            response = self.client.put(self.settings, json={'locations': locations}, headers=self.auth)
            self.assertEqual(response.status_code, 422, response.text)
        self.assertEqual(archive_rules.load().model_dump(), original)
        symlink_or_skip(self, self.lab / 'link', self.root / 'ordinary', target_is_directory=True)
        self.save(locations=[dict(id='default'), dict(id='unsafe', root='lab', path='link')])
        bad = self.client.post(self.route('C1', 'import'), headers={**self.auth, 'X-Archive-Location': 'unsafe'})
        self.assertEqual(bad.status_code, 422)
        self.download.assert_not_called()

    def test_trusted_mcp_import_retry_after_lock_race_then_verify_evidence(self):
        self.enterContext(patch.multiple(config, ADMIN_TOKEN='', MANUAL_ACCESS='', MANUAL_TOKEN='',
                                         MANUAL_TOKEN_HEADER='', MCP_MANUAL_BACKEND=''))
        self.enterContext(patch.object(ingest_lock, 'LOCK_FILE', self.root / 'ingest.lock'))
        product = dict(provider='lcsc', product_id='C5219190')

        async def verify():
            async with Client(server.mcp) as client:
                async def call(name, error=False, **kwargs):
                    result = await client.call_tool('pdf_rag_' + name, kwargs, raise_on_error=False)
                    self.assertEqual(result.is_error, error, result.content)
                    return json.loads(result.content[0].text)

                doc, = (await call('provider_documents', **product))['attachments']
                args = {**product, 'document_id': doc['document_id']}
                preview = await call('provider_preview', **args)
                self.assertFalse(preview['reused'])
                self.assertEqual(list((self.root / 'external').iterdir()), [])
                self.assertFalse(provider_bindings.list_bindings())
                with patch.object(ingest_lock, 'busy', return_value='123'):
                    error = await call('provider_import', error=True, **args)
                    self.assertEqual(error['error']['code'], 'INGEST_BUSY')
                self.download.assert_not_called()
                self.spawn.assert_not_called()
                with patch.object(ingest_lock, 'spawn', side_effect=ingest_lock.IngestBusy(123)):
                    pending = await call('provider_import', **args)
                self.assertTrue(pending['stored'] and pending['pending_indexing'])
                self.assertFalse(pending['ingest_started'] or pending['indexed'])
                self.assertEqual(pending['file'], preview['file'])
                with LCSCProvider(enabled=False) as disabled, patch.object(
                        provider_service, '_REGISTRY', ProviderRegistry([disabled])):
                    self.assertTrue((await call('provider_preview', **args))['reused'])
                    started = await call('provider_import', **args)
                    self.assertFalse(started['stored'] or started['indexed'])
                    self.assertTrue(started['ingest_started'])
                    again = await call('provider_import', **args)
                    self.assertTrue(again['indexed'])
                    self.assertFalse(again['stored'] or again['ingest_started'])
                    local, = (await call('provider_documents', **product, local_only=True))['local_documents']
                    self.assertTrue(local['exists'] and local['indexed'])
                    self.assertEqual(local['file'], preview['file'])
                self.spawn.assert_called_once_with(['--only', preview['file']])
                self.download.assert_called_once()
                evidence = await call('find_evidence', query='supply', files=[local['file']])
                hit = evidence['evidence'][0]
                self.assertEqual(hit['file'], preview['file'])
                page = await call('read_page', file=hit['file'], page=1,
                                  expected_md5=hashlib.md5(self.bodies['C5219190']).hexdigest())
                self.assertIn('TPS631000DRLR VDD supply', page['text'])

        asyncio.run(verify())

    def test_token_manual_requests_use_saved_choices_and_keep_admin_separate(self):
        self.save(locations=[dict(id='default'), dict(id='lab', root='lab', path='硬件')])
        self.enterContext(patch.multiple(config, MANUAL_TOKEN=secrets.token_hex(16), MANUAL_TOKEN_HEADER='X-Lab-Key'))
        headers = {'X-Lab-Key': config.MANUAL_TOKEN}
        selection = {**headers, 'X-Archive-Location': 'lab', 'X-Archive-Category': 'mcu'}
        doc = self.route('C1', 'archive')
        self.assertEqual(self.client.get(doc, headers=self.auth).status_code, 403)
        self.assertEqual(self.client.get(self.settings, headers=headers).status_code, 403)
        planned = self.client.get(doc, headers=selection).json()['file']
        self.assertTrue(planned.startswith('external/@roots/lab/硬件/MCU与SoC/'))
        self.download.assert_not_called()
        r = self.client.post(doc.replace('/archive/', '/download/'), headers=headers)
        self.assertEqual(r.content, self.bodies['C1'])
        self.assertFalse(list(self.lab.iterdir()))
        self.spawn.assert_not_called()
        result = self.client.post(doc.replace('/archive/', '/import/'), headers=selection).json()
        self.assertEqual(result['file'], planned)
        self.spawn.assert_called_once_with(['--only', planned])
        self.assertNotIn(config.MANUAL_TOKEN, str(self.download.call_args_list))
        self.assertNotIn(config.MANUAL_TOKEN, str(provider_bindings.list_bindings()))

    def test_real_bindings_aliases_rest_mcp_and_metadata_refresh(self):
        self.save(classification='preset', ownership='current', manufacturers=BRANDS)
        first = self.store('C1')
        other = self.store('C2')
        self.assertEqual(first, 'external/电源管理/DC-DC电源芯片/B/C1_AA101_规格书.pdf')
        self.assertIn('/B/', other)
        self.catalog.assert_not_called()
        self.embed.reset_mock()
        for query, paths in [('A', {first}), ('原厂甲', {first}), ('ALPHA', {first}),
                             ('B', {first, other}), ('现厂乙', {first, other}), ('missing', set())]:
            response = self.client.get('/api/v2/files', params={'manufacturer': query}).json()
            self.assertEqual({r['file'] for r in response['files']}, paths)
        self.assertEqual(self.client.get('/api/v2/resolve-part?query=AA101').json()['candidates'][0]['manufacturer'], 'A')

        async def verify_mcp():
            async with Client(server.mcp) as client:
                async def call(name, **kwargs):
                    result = await client.call_tool('pdf_rag_' + name, kwargs)
                    return json.loads(result.content[0].text)
                files = await call('list_files', manufacturer='原厂甲')
                self.assertEqual([f['file'] for f in files['files']], [first])
                self.assertEqual(files['files'][0]['current_manufacturer'], 'B')
                for name, kwargs, field in [('search', dict(query='supply', mode='fts', rerank=False), 'results'),
                                            ('grep', dict(pattern='VDD'), 'results'),
                                            ('find_evidence', dict(query='supply'), 'evidence')]:
                    info = await call(name, manufacturer='Alpha', **kwargs)
                    self.assertEqual({r['file'] for r in info[field]}, {first}, info)
                page = await call('read_page', file=first, page=1, expected_md5=hashlib.md5(self.bodies['C1']).hexdigest())
                self.assertIn('supply', page['text'])
        asyncio.run(verify_mcp())
        self.save(manufacturers=[{**BRANDS[0], 'aliases': ['原厂甲', 'OldCo']}, BRANDS[1]], by_manufacturer=False)
        self.assertFalse(agent_api.list_files(manufacturer='Alpha')['files'])
        self.assertEqual(agent_api.list_files(manufacturer='OldCo')['files'][0]['file'], first)
        self.assertEqual(self.store('C1'), first)
        self.embed.assert_not_called()
        self.assertNotIn('/B/', self.store('C3'))
        self.assertEqual(agent_api.list_files(manufacturer='OldCo')['total'], 2)

    def test_broken_brand_metadata_keeps_unfiltered_files_but_never_broadens_scope(self):
        file = self.store('C1')
        self.embed.reset_mock()
        archive_rules.path().write_text('{', encoding='utf-8')
        listing = self.client.get('/api/v2/files').json()
        self.assertEqual(listing['files'][0]['file'], file)
        self.assertEqual(listing['warnings'][0]['code'], 'MANUFACTURER_UNAVAILABLE')
        result = self.client.get('/api/v2/resolve-part?query=AA101').json()
        self.assertEqual(result['candidates'][0]['files'], [file])
        self.assertIsNone(result['candidates'][0]['manufacturer'])
        for route in ('files', 'search?query=VDD', 'grep?pattern=VDD', 'evidence?query=VDD'):
            response = self.client.get('/api/v2/' + route + ('&' if '?' in route else '?') + 'manufacturer=A')
            self.assertEqual(response.json()['error']['code'], 'MANUFACTURER_UNAVAILABLE')
        self.assertEqual(self.client.post(self.route('C2', 'import'), headers=self.auth).status_code, 503)
        self.embed.assert_not_called()

    def test_legacy_binding_without_metadata_can_be_corrected_locally(self):
        file = self.store('C1')
        old, = provider_bindings.list_bindings()
        for field in ('manufacturer', 'catalog_name', 'catalog_id', 'archive_category', 'release_date', 'original_manufacturer'):
            old.pop(field, None)
        (config.SETTINGS_FILE.parent / 'source_bindings.json').write_text(
            json.dumps({'version': 1, 'bindings': [old]}), encoding='utf-8')
        self.embed.reset_mock()
        self.download.reset_mock()
        self.assertEqual(agent_api.list_files(manufacturer='Alpha')['total'], 0)
        self.save(manufacturers=BRANDS, overrides=[dict(product_id='C1', manufacturer='A')])
        self.assertEqual(agent_api.list_files(manufacturer='现厂乙')['files'][0]['file'], file)
        self.assertEqual(self.store('C1'), file)
        self.embed.assert_not_called()
        self.download.assert_not_called()

    def test_manual_overrides_legacy_and_shared_document(self):
        self.save(manufacturers=BRANDS, ownership='current', overrides=[dict(product_id='C2', manufacturer='A')])
        file = self.store('C2')
        self.assertEqual(agent_api.list_files(manufacturer='A')['files'][0]['file'], file)
        self.save(overrides=[])
        self.assertEqual(agent_api.list_files(manufacturer='A')['total'], 0)
        self.bodies['C1'] = self.bodies['C2']
        self.assertEqual(self.store('C1'), file)
        shared, = agent_api.list_files(manufacturer='A')['files']
        self.assertEqual((shared['manufacturer'], shared['current_manufacturer']), ('', 'B'))
        self.assertEqual(agent_api.list_files(manufacturer='B')['total'], 1)
        Path(doc_utils.resolve_source(file)).write_bytes(self.bodies['C3'])
        self.assertEqual(agent_api.list_files(manufacturer='A')['total'], 0)
        self.assertEqual(agent_api.list_files(manufacturer='B')['total'], 0)
        regular = self.root / 'ordinary/old-manual.pdf'
        regular.write_bytes(self.bodies['C5219190'])
        ingest._run_only(['old-manual.pdf'])
        self.embed.reset_mock()
        self.save(overrides=[dict(file='old-manual.pdf', manufacturer='A')])
        self.assertEqual(agent_api.list_files(manufacturer='B')['files'][0]['file'], 'old-manual.pdf')
        self.embed.assert_not_called()


if __name__ == "__main__":
    unittest.main()
