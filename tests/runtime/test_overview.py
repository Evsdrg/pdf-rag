"""Bounded local overview with isolated sources, no external network."""
import json
import os
import tempfile
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

import lancedb
from fastapi import FastAPI
from fastapi.testclient import TestClient
from lancedb.index import FTS

from backend import config, index_profile, ingest_lock, library, overview, provider_service
from tests.fixtures import integration, offline_network


@integration
class OverviewTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.source = self.root / 'private-source'
        self.source.mkdir()
        self.db = self.root / 'private-db'
        self.external = self.root / 'private-external'
        self.enterContext(patch.multiple(config, PDF_ROOT=str(self.source), DB_PATH=str(self.db),
                                         EXTERNAL_ROOT=str(self.external), EXTERNAL_ROOTS_JSON='{}',
                                         SETTINGS_FILE=self.root / 'settings.json'))
        self.enterContext(patch.dict(os.environ, {'INDEX_PROFILE': '', 'BOOKS_WEB_REGISTRY': ''}))
        self.enterContext(patch.object(overview, '_cached', None))
        self.enterContext(patch.object(overview, 'STATE_PATH', self.root / 'run_state.json'))
        self.enterContext(patch.object(ingest_lock, 'LOCK_FILE', self.root / 'ingest.lock'))
        self.enterContext(offline_network('network forbidden'))
        self.enterContext(patch.object(library, '_arrow_bytes', side_effect=AssertionError('vector scan forbidden')))
        # Provider metadata is local-only; test the actual registry separately.
        self.enterContext(patch.object(provider_service, 'list_providers', return_value={
            'providers': [{'name': 'fixture', 'enabled': False, 'ignored': '/private/token'}]}))
        (self.root / 'ingest_history.json').write_text('[]', encoding='utf-8')
        library.reset_table()
        self.addCleanup(library.reset_table)
        app = FastAPI()
        app.include_router(overview.router)
        self.client = self.enterContext(TestClient(app))

    def get(self):
        r = self.client.get('/api/overview')
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual(r.headers['cache-control'], 'no-store')
        result = r.json()
        self.assertEqual(result['schema_version'], 1)
        self.assertNotIn(str(self.root), r.text)
        self.assertNotIn('private-source', r.text)
        self.assertNotIn('private-db', r.text)
        self.assertNotIn('/private/token', r.text)
        return result

    def seed(self):
        (self.source / 'existing.pdf').write_bytes(b'PDF fixture')
        (self.source / 'new.md').write_text('new', encoding='utf-8')
        (self.source / 'ignored.bin').write_bytes(b'ignored')
        rows = [
            {'file': 'existing.pdf', 'text': 'alpha'},
            {'file': 'existing.pdf', 'text': 'beta'},
            {'file': 'stale.md', 'text': 'gamma'},
        ]
        table = lancedb.connect(str(self.db)).create_table('chunks', data=rows)
        table.create_index('text', config=FTS())

    def test_empty_index_and_source_are_not_unknown(self):
        data = self.get()
        self.assertEqual(data['source'], {'status': 'complete', 'files': 0, 'pdf': 0, 'markdown': 0})
        self.assertEqual(data['indexed']['files'], 0)
        self.assertEqual(data['indexed']['health'], 'missing')
        self.assertEqual(data['unindexed_files'], 0)
        self.assertEqual(data['missing_source_files'], 0)
        self.assertEqual(data['storage']['index']['logical_bytes'], 0)
        self.assertEqual(data['providers'], [{'name': 'fixture', 'enabled': False}])
        self.assertFalse(self.db.exists(), 'overview must not initialize a missing index')

    def test_collection_catalog_names_only_and_separate_counts(self):
        with patch.object(overview.collection_service, "catalog", return_value={
            "enabled": True, "available": True,
            "collections": [{"id": "fixture-books", "index_dir": "/private/index", "root_count": 1}],
        }):
            data = self.get()
        self.assertEqual(data["collections"], ["fixture-books"])
        self.assertEqual(data["source"]["files"], 0)
        self.assertNotIn("/private/index", json.dumps(data))

    def test_real_index_source_counts_storage_and_volume_deduplication(self):
        self.seed()
        self.external.mkdir()
        (self.external / 'new.pdf').write_bytes(b'a')
        named = self.root / 'named'
        named.mkdir()
        (named / 'notes.markdown').write_bytes(b'xyz')
        with patch.object(config, 'EXTERNAL_ROOTS_JSON', json.dumps({'named': str(named)})):
            data = self.get()
        self.assertEqual(data['source'], {'status': 'complete', 'files': 4, 'pdf': 2, 'markdown': 2})
        self.assertEqual(data['indexed']['status'], 'complete')
        self.assertEqual(data['indexed']['chunks'], 3)
        self.assertEqual(data['indexed']['files'], 2)
        self.assertEqual(data['indexed']['fts_ready'], True)
        self.assertEqual(data['indexed']['health'], 'ready')
        self.assertEqual(data['unindexed_files'], 3)
        self.assertEqual(data['missing_source_files'], 1)
        self.assertEqual(data['storage']['source']['logical_bytes'], 18)  # 11+3+1+3
        self.assertGreater(data['storage']['index']['logical_bytes'], 0)
        self.assertEqual(len(data['storage']['volumes']), 1)
        self.assertEqual(set(data['storage']['volumes'][0]['labels']),
                         {'内部文档', '外部文档/default', '外部文档/named', '活动索引'})

    def test_missing_root_does_not_infer_missing_source_or_unindexed(self):
        self.seed()
        with patch.object(config, 'EXTERNAL_ROOTS_JSON', json.dumps({'offline': str(self.root / 'absent')})):
            data = self.get()
        self.assertEqual(data['source']['status'], 'partial')
        self.assertEqual(data['source']['files'], 2)
        self.assertIsNone(data['unindexed_files'])
        self.assertIsNone(data['missing_source_files'])
        self.assertFalse(data['storage']['volumes_complete'])

    def test_all_source_roots_unavailable_are_unknown_not_zero(self):
        self.source.rmdir()
        data = self.get()
        self.assertEqual(data['source']['status'], 'unavailable')
        self.assertIsNone(data['source']['files'])
        self.assertIsNone(data['storage']['source']['logical_bytes'])
        self.assertIsNone(data['missing_source_files'])

    def test_scan_budget_counts_non_documents_and_labels_partial(self):
        for i in range(3):
            (self.source / f'ignored{i}.bin').write_bytes(b'x')
        with patch.object(overview, 'MAX_ENTRIES', 1):
            data = self.get()
        self.assertEqual(data['source']['status'], 'partial')
        self.assertIn('SOURCE_SCAN_LIMIT', {item['code'] for item in data['warnings']})
        self.assertIsNone(data['unindexed_files'])

    def test_index_metadata_budget_does_not_claim_total_files(self):
        self.seed()
        with patch.object(overview, 'MAX_ROWS', 2):
            data = self.get()
        self.assertEqual(data['indexed']['status'], 'partial')
        self.assertEqual(data['indexed']['chunks'], 3)
        self.assertIsNone(data['missing_source_files'])

    def test_profiles_no_model_and_unknown_marker(self):
        self.seed()
        with patch.dict(os.environ, {'INDEX_PROFILE': 'fts_only'}):
            self.assertEqual(self.get()['index_profile'], 'fts_only')
        overview._cached = None
        (self.db / index_profile.MARKER).write_text('broken', encoding='utf-8')
        data = self.get()
        self.assertEqual(data['index_profile'], 'unknown')
        self.assertEqual(data['indexed']['health'], 'unknown')

    def test_symlink_escape_not_counted(self):
        private = self.root / 'outside.pdf'
        private.write_bytes(b'outside')
        try:
            (self.source / 'escape.pdf').symlink_to(private)
        except (OSError, NotImplementedError):
            self.skipTest('symlinks unavailable')
        data = self.get()
        self.assertEqual(data['source']['status'], 'partial')
        self.assertEqual(data['storage']['source']['logical_bytes'], 0)
        self.assertIsNone(data['unindexed_files'])

    def test_task_whitelist_and_stale_running_phase(self):
        overview.STATE_PATH.write_text(json.dumps({'phase': 'extracting', 'done': 2,
            'total_files': 4, 'finished_at': '/some/private/location', 'current': '/some/private/doc',
            'errors': ['secret!']}), encoding='utf-8')
        data = self.get()
        self.assertEqual(data['task']['phase'], 'interrupted')
        self.assertFalse(data['task']['active'])
        self.assertIsNone(data['task']['finished_at'])
        self.assertNotIn('secret!', json.dumps(data))

    def test_actual_app_exposes_overview_contract_and_current_task_state(self):
        from backend import main
        with patch.object(main, "STATE_FILE", overview.STATE_PATH), TestClient(main.app) as client:
            result = client.get("/api/overview")
            self.assertEqual(result.status_code, 200, result.text)
            self.assertEqual(result.json()["schema_version"], 1)
            self.assertEqual(client.get("/api/state").json()["task_active"], False)
            self.assertEqual(client.get("/api/state").json()["current_index_profile"], "full")

    def test_ttl_and_single_flight(self):
        real = overview.sample()
        def slow():
            time.sleep(0.03)
            return real
        with patch.object(overview, 'sample', side_effect=slow) as sampler:
            with ThreadPoolExecutor(max_workers=6) as pool:
                values = list(pool.map(lambda _: overview.snapshot(), range(12)))
            self.assertTrue(all(value is real for value in values))
            self.assertEqual(sampler.call_count, 1)
            overview._cached = (time.monotonic() - overview.TTL_SECONDS - 1, real)
            overview.snapshot()
            self.assertEqual(sampler.call_count, 2)

    def test_windows_direntry_zero_st_dev_does_not_split_volume(self):
        # On Windows, os.DirEntry.stat(follow_symlinks=False) sets st_dev to 0
        # while os.stat(root) returns the real NTFS volume serial number.
        real_os_stat = os.stat
        real_stat = real_os_stat(self.source)
        zero_dev_stat = os.stat_result((real_stat.st_mode, 0, 0, 0, 0, 0, 10, 0, 0, 0))
        existing = self.source / 'existing.pdf'
        other = self.source / 'other.pdf'
        targets = {self.source, existing, other}
        stated = []

        def tracked_stat(path, *args, **kwargs):
            if path in targets:
                stated.append(path)
                return real_stat
            return real_os_stat(path, *args, **kwargs)

        volumes = overview.Volumes()
        with patch.object(overview, '_IS_WINDOWS', True), \
                patch.object(overview.os, 'stat', side_effect=tracked_stat):
            volumes.note(self.source, '内部文档')
            volumes.note(existing, '内部文档', zero_dev_stat)
            volumes.note(other, '外部文档/default', zero_dev_stat)
        self.assertEqual(len(volumes.rows), 1)
        row = next(iter(volumes.rows.values()))
        self.assertEqual(set(row.labels), {'内部文档', '外部文档/default'})
        self.assertEqual(stated, [self.source, other])
