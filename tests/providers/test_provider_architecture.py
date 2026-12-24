"""Offline coverage for source namespaces, bounded deployment options, and adapter ownership."""
import hashlib
import os
import socket
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Event
from unittest.mock import Mock, patch

import httpx
import pymupdf
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend import (api_models, archive_layout, archive_rules, config, document_import, library,
                     provider_bindings, provider_routes, provider_service)
from backend.providers import LCSCClient, LCSCProvider, ProductAttachment, ProductDetail, Provider, ProviderRegistry
from backend.providers.base import ProviderRequestError
from backend.providers.settings import lcsc_options
from backend.providers import registry as registry_module
from backend.providers.registry import ProviderSpec, create_configured_registry, validate_deployment_options


class OtherArchiveProvider(Provider):
    supports_archive = True

    def __init__(self, pdf):
        super().__init__('oem', enabled=True)
        self.pdf = pdf
        self.calls = []

    def get_product_detail(self, product_id):
        return ProductDetail('oem', product_id, 'MODEL-X', manufacturer='OEM')

    def list_attachments(self, product_id):
        return (ProductAttachment('https://example.invalid/manual.pdf', 'guide.pdf', 'spec'),)

    def validate_attachment_url(self, url, *, external=False):
        if external or url != 'https://example.invalid/manual.pdf':
            raise ProviderRequestError('test provider URL disallowed')

    def download_attachment(self, url, max_bytes):
        self.validate_attachment_url(url)
        return self.pdf

    def archive_metadata(self, detail):
        return {**super().archive_metadata(detail), 'catalog_id': 484, 'catalog_name': 'OEM catalogue'}

    def catalog_levels(self, catalog_id):
        self.calls.append(catalog_id)
        return ('OEM classification', 'Second tier')

    def catalog_paths(self, catalog_ids):
        return {ident: self.catalog_levels(ident) for ident in catalog_ids}


class ProviderArchitectureTest(unittest.TestCase):
    def test_runtime_options_are_bounded_and_reach_client_and_cache(self):
        env = {'LCSC_TIMEOUT_SECONDS': '9.5', 'LCSC_RETRIES': '1', 'LCSC_MAX_CONCURRENCY': '2',
               'LCSC_COOLDOWN_SECONDS': '30', 'LCSC_ATTACHMENT_CACHE_TTL_SECONDS': '50',
               'LCSC_CACHE_MAX_ENTRIES': '32'}
        with LCSCProvider(**lcsc_options(env)) as source:
            self.assertEqual(source._client.timeout, 9.5)
            self.assertEqual(source._client.retries, 1)
            self.assertEqual(source._client._cooldown_seconds, 30)
            self.assertEqual(source._attachments.ttl_seconds, 50)
            self.assertEqual(source._attachments.max_entries, 32)
        with patch.dict(os.environ, env), patch.object(config, 'LCSC_ENABLED', False):
            registry = create_configured_registry(config)
            source = registry.get('lcsc', require_enabled=False)
            try:
                self.assertFalse(source.enabled)
                self.assertEqual(source._client.timeout, 9.5)
                self.assertEqual(source._attachments.ttl_seconds, 50)
            finally:
                source.close()
        with patch.dict(os.environ, {'LCSC_TIMEOUT_SECONDS': 'NaN'}):
            with self.assertRaisesRegex(ValueError, 'LCSC_TIMEOUT_SECONDS'):
                validate_deployment_options()
        for key, value in [('LCSC_TIMEOUT_SECONDS', 'NaN'), ('LCSC_RETRIES', '1.2'),
                           ('LCSC_MAX_CONCURRENCY', '100'), ('LCSC_COOLDOWN_SECONDS', '-1'),
                           ('LCSC_ATTACHMENT_CACHE_TTL_SECONDS', 'inf')]:
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, key):
                lcsc_options({key: value})

    def test_registry_spec_uses_own_enable_env_without_shared_config_field(self):
        spec = ProviderSpec("fixture", "TEST_PLUGIN_ENABLED",
                            lambda *, enabled: Provider("fixture", enabled=enabled), lambda: {})
        with patch.object(registry_module, 'BUILTIN_PROVIDERS', (spec,)), patch.dict(os.environ, {"TEST_PLUGIN_ENABLED": "1"}):
            self.assertEqual(create_configured_registry(config).enabled_names(), ("fixture",))
            validate_deployment_options(config)
        with patch.object(registry_module, 'BUILTIN_PROVIDERS', (spec,)), patch.dict(os.environ, {"TEST_PLUGIN_ENABLED": "bad"}):
            with self.assertRaisesRegex(ValueError, "TEST_PLUGIN_ENABLED"):
                validate_deployment_options(config)

    def test_plugin_catalog_reports_real_registry_and_explicit_public_metadata_offline(self):
        app = FastAPI()
        app.include_router(provider_routes.router)
        with patch.object(config, 'LCSC_ENABLED', False), patch.object(config, 'ADMIN_TOKEN', 'fixture-secret'), \
             patch.dict(os.environ, {'LCSC_TIMEOUT_SECONDS': '9.5'}), \
             patch.object(provider_service, '_REGISTRY', None), \
             patch.object(socket.socket, 'connect', side_effect=AssertionError('网络禁止')), \
             patch.object(library, 'get_table', side_effect=AssertionError('禁止扫描本地库')):
            with TestClient(app) as client:
                response = client.get('/api/providers/plugins')
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.headers['cache-control'], 'no-store')
                payload = response.json()
                self.assertEqual(api_models.PluginsResponse.model_validate(payload, strict=True).model_dump(), payload)
                self.assertEqual([row['name'] for row in payload['plugins']], ['lcsc'])
                plugin = payload['plugins'][0]
                self.assertEqual(plugin['display_name'], '立创商城')
                self.assertEqual(plugin['website'], 'https://www.szlcsc.com/')
                self.assertFalse(plugin['enabled'])
                self.assertIn('archive', plugin['capabilities'])
                self.assertEqual(plugin['enabled_setting'], 'LCSC_ENABLED')
                budget = next(row for row in plugin['budgets'] if row['key'] == 'LCSC_TIMEOUT_SECONDS')
                self.assertEqual(budget['value'], 9.5)
                self.assertEqual(set(plugin), {'name', 'enabled', 'capabilities', 'display_name',
                                               'website', 'description', 'enabled_setting', 'budgets'})
                self.assertNotIn('fixture-secret', response.text)
            if provider_service._REGISTRY:
                provider_service.reset()

    def test_plugin_catalog_unknown_and_second_website_adapters_do_not_inherit_lcsc_metadata(self):
        class ExampleProvider(Provider):
            def search(self, query, limit=20):
                raise AssertionError('catalog must not query provider')

        spec = ProviderSpec('example', 'EXAMPLE_ENABLED',
                            lambda *, enabled: ExampleProvider('example', enabled=enabled), lambda: {},
                            display_name='Example', website='https://example.invalid/')
        registry = ProviderRegistry([ExampleProvider('example', enabled=True), Provider('custom')])
        with patch.object(registry_module, 'BUILTIN_PROVIDERS', (*registry_module.BUILTIN_PROVIDERS, spec)), \
             patch.object(provider_service, '_REGISTRY', registry):
            plugins = {row['name']: row for row in provider_service.list_plugins()['plugins']}
        # LCSC specification is present but LCSC is not instantiated in this registry.
        self.assertEqual(set(plugins), {'example', 'custom'})
        self.assertEqual(plugins['example']['website'], 'https://example.invalid/')
        self.assertEqual(plugins['example']['capabilities'], ['search'])
        self.assertTrue(plugins['example']['enabled'])
        self.assertIsNone(plugins['custom']['website'])
        self.assertIsNone(plugins['custom']['enabled_setting'])
        self.assertEqual(plugins['custom']['capabilities'], [])
        self.assertEqual(plugins['custom']['budgets'], [])

    def test_plugin_catalog_projects_public_budget_fields_and_rejects_signed_site_url(self):
        spec = ProviderSpec('example', 'EXAMPLE_ENABLED', lambda *, enabled: Provider('example', enabled=enabled),
                            lambda: {}, lambda: [
                                {'key': 'RETRIES', 'value': 1, 'default': 2, 'lo': 0, 'hi': 5,
                                 'secret': 'private-value'},
                                {'key': 'BAD', 'value': 'private-value', 'default': 2, 'lo': 0, 'hi': 5},
                            ], website='https://example.invalid/?token=private-value')
        with patch.object(registry_module, 'BUILTIN_PROVIDERS', (spec,)):
            metadata = registry_module.public_plugin_metadata('example')
        self.assertIsNone(metadata['website'])
        self.assertEqual(metadata['budgets'], [{'key': 'RETRIES', 'value': 1, 'default': 2, 'lo': 0, 'hi': 5}])
        self.assertNotIn('private-value', str(metadata))

    def test_streaming_download_holds_concurrency_slot_until_body_closed(self):
        first_body = Event()
        release_first = Event()
        second_sent = Event()
        second_started = Event()

        class SlowBody(httpx.SyncByteStream):
            def __iter__(self):
                first_body.set()
                if not release_first.wait(3):
                    raise AssertionError('timed out waiting to release fixture stream')
                yield b'hello'

        def handler(request):
            if request.url.path == '/a':
                return httpx.Response(200, stream=SlowBody())
            second_sent.set()
            return httpx.Response(200, content=b'world')

        with LCSCClient(transport=httpx.MockTransport(handler), max_concurrency=1) as client:
            def second():
                second_started.set()
                return client.get_bytes('https://atta.szlcsc.com/b', 32)

            with ThreadPoolExecutor(max_workers=2) as pool:
                one = pool.submit(client.get_bytes, 'https://atta.szlcsc.com/a', 32)
                try:
                    self.assertTrue(first_body.wait(1))
                    two = pool.submit(second)
                    self.assertTrue(second_started.wait(1))
                    self.assertFalse(second_sent.wait(0.1), 'download slot released before body')
                finally:
                    release_first.set()
                self.assertEqual(one.result(timeout=3), b'hello')
                self.assertEqual(two.result(timeout=3), b'world')

    def test_archive_capability_is_not_an_implicit_url_allowlist(self):
        source = Provider('untrusted_fixture', enabled=True)
        source.download_attachment = Mock()
        self.assertNotIn('download', source.capabilities)
        with patch.object(provider_service, '_REGISTRY', ProviderRegistry([source])):
            with self.assertRaises(library.LibraryError) as cm:
                provider_service.download_attachment(source.name, 'http://127.0.0.1/file.pdf', 10)
            self.assertEqual(cm.exception.code, 'PROVIDER_REQUEST_INVALID')
            source.download_attachment.assert_not_called()

    def test_namespace_preserves_legacy_presets_and_exact_other_ids(self):
        rules = archive_rules.Rules(classification='preset', categories=[
            archive_rules.Category(id='legacy', primary='old', catalog_ids=[484]),
            archive_rules.Category(id='oem', primary='new', catalog_provider='oem', catalog_ids=[484]),
        ], overrides=[
            archive_rules.Override(product_id='C1', manufacturer='legacy'),
            archive_rules.Override(provider='oem', product_id='C1', manufacturer='upper'),
            archive_rules.Override(provider='oem', product_id='c1', manufacturer='lower'),
        ])
        book = archive_rules.BrandBook(rules)
        self.assertEqual(book.resolve(product_id='c1').original, 'legacy')
        self.assertEqual(book.resolve(product_id='C1', provider='oem').original, 'upper')
        self.assertEqual(book.resolve(product_id='c1', provider='oem').original, 'lower')
        legacy = archive_layout.layout('C1', 'MODEL', catalog_id=484, rules=rules)
        other = archive_layout.layout('C1', 'MODEL', catalog_id=484, rules=rules, provider='oem')
        self.assertEqual((legacy.primary, other.primary), ('old', 'new'))

    def test_second_provider_preview_import_and_prebuild_never_call_lcsc(self):
        with pymupdf.open() as doc:
            doc.new_page().insert_text((45, 60), 'second provider')
            source = OtherArchiveProvider(doc.tobytes())
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        ext = root / 'external'
        ext.mkdir()
        manuals = root / 'pdf'
        manuals.mkdir()
        self.enterContext(patch.multiple(config, PDF_ROOT=str(manuals), EXTERNAL_ROOT=str(ext),
                                         EXTERNAL_ROOTS_JSON='{}', SETTINGS_FILE=root / 'settings.json',
                                         DB_PATH=str(root / 'index')))
        self.enterContext(patch.object(provider_service, '_REGISTRY', ProviderRegistry([source])))
        self.enterContext(patch.object(library, 'get_table', return_value=None))
        self.enterContext(patch.object(provider_bindings, 'indexed_pdfs', return_value={}))
        self.assertIn('archive', source.capabilities)
        self.assertIn('import', source.capabilities)  # no unused import_paths hook
        document = provider_service.attachments('oem', 'C1')['attachments'][0]['document_id']
        preview = document_import.preview_document('oem', 'C1', document)
        self.assertEqual(preview['file'], 'external/OEM classification/Second tier/OEM/C1_guide_规格书.pdf')
        self.assertFalse((ext / 'OEM classification').exists())
        directories = archive_layout.directories('default', [], True, catalog_ids=[484], provider='oem')
        self.assertEqual(directories['directories'], ['external/OEM classification/Second tier'])
        spawn = Mock()
        imported = document_import.import_document('oem', ' C1 ', document, spawn=spawn)
        self.assertEqual((imported['product_id'], imported['requested_product_id']), ('C1', ' C1 '))
        self.assertEqual(imported['file'], preview['file'])
        self.assertTrue(imported['stored'])
        self.assertEqual((ext / imported['file'].removeprefix('external/')).read_bytes(), source.pdf)
        rows = provider_bindings.list_bindings(provider='oem')
        identity = provider_bindings.external_identity(imported['file'], rows,
                                                      hashlib.md5(source.pdf).hexdigest(),
                                                      hashlib.sha256(source.pdf).hexdigest())
        self.assertEqual(identity['c_id'], '', 'do not contaminate legacy LCSC c_id namespace')
        self.assertEqual(len(rows), 1)
        self.assertGreaterEqual(len(source.calls), 3)
