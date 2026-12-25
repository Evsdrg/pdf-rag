"""Batch changes must be all-or-nothing, including failed writes."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend import config, ingest_lock, main
from tests.fixtures import integration


@integration
class AtomicConfigTest(unittest.TestCase):
    def setUp(self):
        tmp = self.enterContext(tempfile.TemporaryDirectory())
        self.root = Path(tmp)
        self.enterContext(patch.multiple(config, SETTINGS_FILE=self.root / 'data' / 'settings.json',
                                         _loaded=False, _overrides={}))
        self.enterContext(patch.multiple(ingest_lock, LOCK_FILE=self.root / 'ingest.lock'))
        self.enterContext(patch.object(main, 'EXPORT_DIR', self.root))
        self.name = 'fixture.tar.zst'
        (self.root / self.name).touch()
        config.set_many({'rrf_k': 60})
        self.client = self.enterContext(TestClient(main.app))

    def test_invalid_batch_has_no_effect_even_on_subsequent_save(self):
        r = self.client.put('/api/config', json={'values': {'rrf_k': 42, 'embed_dimensions': -1}})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(config.get('rrf_k'), 60)
        config.set_many({'embed_dimensions': 4})
        config.reload()
        self.assertEqual(config.get('rrf_k'), 60)
        with self.assertRaises(KeyError):
            config.override_local({'rrf_k': 30, 'unknown': True})
        self.assertEqual(config.get('rrf_k'), 60)

    def test_unknown_booleans_and_non_finite_numbers_cannot_silently_change_settings(self):
        for key, raw in [('ocr_smart_filter', 'typo'), ('ocr_smart_filter', None),
                         ('query_cache_ttl', 'NaN'), ('rrf_k', True), ('rrf_k', 20.5)]:
            with self.subTest(key=key, value=raw):
                response = self.client.put('/api/config', json={'values': {key: raw}})
                self.assertEqual(response.status_code, 400, response.text[:100])
                self.assertEqual(config.current_overrides(), {'rrf_k': 60})
        for raw, value in [(False, False), ('off', False), ('true', True), ('0', False), (1, True)]:
            self.assertIs(config.validate_overrides({'ocr_smart_filter': raw})['ocr_smart_filter'], value)

    def test_empty_reset_list_is_not_a_request_to_delete_everything(self):
        for names in [[], '', False, None, ['rrf_k', 'oops']]:
            with self.subTest(names=names):
                r = self.client.post('/api/config/reset', json={'names': names})
                self.assertEqual(r.status_code, 400)
                self.assertEqual(config.current_overrides(), {'rrf_k': 60})
        self.assertEqual(self.client.post('/api/config/reset', json={}).status_code, 200)
        self.assertEqual(config.current_overrides(), {})

    def test_config_import_preview_does_not_write_and_detects_changed_revision(self):
        payload = {"tunables": {"rrf_k": {"value": 37},
                                "embed_base_url": {"value": "https://user:test-credential@example.invalid/private?secret=1"}}}
        before = config.SETTINGS_FILE.read_bytes()
        preview = self.client.post("/api/import/config/inspect", json=payload)
        self.assertEqual(preview.status_code, 200, preview.text)
        self.assertEqual(config.SETTINGS_FILE.read_bytes(), before)
        plan = preview.json()
        self.assertEqual({item["name"] for item in plan["changes"]}, {"rrf_k", "embed_base_url"})
        for sensitive in ("test-credential", "/private", "secret=1"):
            self.assertNotIn(sensitive, preview.text)
        # A concurrent configuration change invalidates the reviewed plan.
        config.set_many({"rrf_k": 48})
        response = self.client.post("/api/import/config", json={**payload, "expected_revision": plan["revision"]})
        self.assertEqual(response.status_code, 409, response.text)
        self.assertEqual(config.get("rrf_k"), 48)
        self.assertNotIn("embed_base_url", config.current_overrides())
        revision = self.client.post("/api/import/config/inspect", json=payload).json()["revision"]
        response = self.client.post("/api/import/config", json={**payload, "expected_revision": revision})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(config.get("rrf_k"), 37)

    def test_invalid_import_preview_is_read_only(self):
        before = config.SETTINGS_FILE.read_bytes()
        for data in ({"tunables": {"ocr_backend": {"value": "bogus"}}},
                     {"tunables": {"chunk_overlap_chars": {"value": 1200}, "chunk_max_chars": {"value": 500}}},
                     {"tunables": {"rrf_k": "not-an-object"}}):
            with self.subTest(data=data):
                response = self.client.post("/api/import/config/inspect", json=data)
                self.assertEqual(response.status_code, 400, response.text)
                self.assertEqual(config.SETTINGS_FILE.read_bytes(), before)

    def test_io_failure_does_not_publish_new_values(self):
        with patch.object(config.fs_compat, 'replace', side_effect=OSError('fixture error')):
            with self.assertRaises(OSError):
                config.set_many({'rrf_k': 42})
        self.assertEqual(config.get('rrf_k'), 60)
        self.assertFalse(list(config.SETTINGS_FILE.parent.glob('*.tmp')))

    def test_import_accepts_only_real_json_booleans(self):
        with patch.object(main.bundle, 'import_bundle', return_value={'ok': True}) as apply:
            for key in ('replace_index', 'restore_docs', 'apply_provider'):
                r = self.client.post('/api/import/bundle', json={'name': self.name, key: 'false'})
                self.assertEqual(r.status_code, 422)
            apply.assert_not_called()
            r = self.client.post('/api/import/bundle', json={'name': self.name, 'replace_index': False})
            self.assertEqual(r.status_code, 200, r.text)
            self.assertIs(apply.call_args.kwargs['replace_index'], False)

    def test_import_and_export_respect_active_ingest_in_same_process(self):
        ingest_lock.claim(ingest_lock.LOCK_FILE)
        self.addCleanup(ingest_lock.release, ingest_lock.LOCK_FILE)
        with patch.object(main.bundle, 'import_bundle') as apply, patch.object(main.bundle, 'export_bundle') as export:
            for route in ('import', 'export'):
                r = self.client.post(f'/api/{route}/bundle', json={'name': self.name})
                self.assertEqual(r.status_code, 409, r.text)
            apply.assert_not_called()
            export.assert_not_called()


if __name__ == "__main__":
    unittest.main()
