"""Configuration metadata reflects actual runtime behavior; no real settings writes."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from backend import config


class ConfigMetadataTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.path = root / "settings.json"
        self.enterContext(patch.multiple(config, SETTINGS_FILE=self.path, _loaded=False, _overrides={}))
        self.enterContext(patch.dict(os.environ, {
            "EXTRACT_WORKERS": "auto", "PAGE_MAX_CHARS": "8000",
            "CHUNK_MAX_CHARS": "3000", "CHUNK_OVERLAP_CHARS": "150",
            "OCR_BACKEND": "local",
        }))
        self.default = self.enterContext(patch.object(config.SPECS["extract_workers"], "_default", return_value=4))

    def test_metadata_is_additive_and_tracks_automatic_effective_origin(self):
        snapshot = config.snapshot()
        self.assertEqual(len(snapshot), 59)
        workers = snapshot["extract_workers"]
        self.assertEqual((workers["source"], workers["automatic"], workers["automatic_workers"],
                          workers["value"], workers["effect"]), ("environment", True, 4, 4, "next_ingest"))
        config.set_many({"extract_workers": 7})
        workers = config.snapshot()["extract_workers"]
        self.assertEqual((workers["source"], workers["automatic"], workers["value"]), ("override", False, 7))
        os.environ["EXTRACT_WORKERS"] = "2"
        config.reset(["extract_workers"])
        workers = config.snapshot()["extract_workers"]
        self.assertEqual((workers["source"], workers["automatic"], workers["automatic_on_reset"],
                          workers["value"]), ("environment", False, False, 2))
        os.environ.pop("EXTRACT_WORKERS")
        self.default.return_value = 8
        workers = config.snapshot()["extract_workers"]
        self.assertEqual((workers["source"], workers["automatic"], workers["value"]), ("default", True, 8))
        self.assertTrue(snapshot["block_sim_threshold"]["deprecated"])
        self.assertTrue(snapshot["rerank_rank_weight"]["deprecated"])
        self.assertEqual(snapshot["embed_base_url"]["risk"], "external_address")
        self.assertEqual(snapshot["embed_model"]["risk"], "model_contract")
        self.assertEqual(snapshot["ocr_prompt"]["requires"], {"ocr_backend": "remote"})
        self.assertEqual({item["value"] for item in snapshot["ocr_backend"]["choices"]}, {"local", "remote"})

    def test_legacy_page_budget_uses_real_cap(self):
        self.path.write_text(json.dumps({"page_max_chars": 200000}))
        config.reload()
        self.assertEqual(config.get("page_max_chars"), 12000)
        spec = config.snapshot()["page_max_chars"]
        self.assertEqual((spec["hi"], spec["value"], spec["effect"]), (12000, 12000, "immediate"))
        config.set_many({"page_max_chars": 15000})
        self.assertEqual(config.current_overrides()["page_max_chars"], 12000)

    def test_ocr_enum_and_cross_field_validation_are_atomic(self):
        config.set_many({"chunk_max_chars": 400, "chunk_overlap_chars": 200, "ocr_backend": "remote"})
        before = self.path.read_bytes()
        for changes in ({"ocr_backend": "bogus"}, {"chunk_max_chars": 200}, {"chunk_overlap_chars": 400}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                config.set_many(changes)
            self.assertEqual(self.path.read_bytes(), before)
        config.set_many({"chunk_max_chars": 200, "chunk_overlap_chars": 40})
        self.assertEqual(config.get("chunk_overlap_chars"), 40)

    def test_deployment_summary_never_returns_secret_or_native_paths(self):
        from backend import main
        embedding_fixture, admin_fixture = ("test-private-embedding-key", "test-private-admin-token")
        with patch.object(main.doc_utils, "external_roots", return_value={"lab": "/private/manuals"}), \
             patch.object(main.index_profile, "profile", return_value="fts_only"), \
             patch.multiple(config, EMBED_API_KEY=embedding_fixture,
                            OCR_API_KEY="", ADMIN_TOKEN=admin_fixture, MANUAL_TOKEN=""):
            status = main.get_config()["deployment"]
        self.assertEqual(status["external_roots"], ["lab"])
        self.assertEqual(status["index_profile"], "fts_only")
        self.assertEqual(status["credentials"], {"embed": True, "ocr": False, "admin": True, "manual": False})
        lcsc = next(p for p in status["providers"] if p["name"] == "lcsc")
        self.assertEqual(len(lcsc["budgets"]), 10)
        self.assertTrue(all(type(item["value"]) in (int, float) for item in lcsc["budgets"]))
        payload = json.dumps(status)
        for secret in (embedding_fixture, admin_fixture, "/private/manuals"):
            self.assertNotIn(secret, payload)
