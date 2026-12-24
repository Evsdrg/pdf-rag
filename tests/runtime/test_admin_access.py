"""Administration remains token-gated by default and opt-in for trusted deployment."""
import json
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend import archive_rules, config, main, manual_access

FIXTURE_ADMIN = "fixture-admin"
FIXTURE_MANUAL = "fixture-manual"


class AdminAccessTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.multiple(config, ADMIN_AUTH_MODE="token", ADMIN_TOKEN=FIXTURE_ADMIN,
                                         MANUAL_ACCESS="", MANUAL_TOKEN="", MANUAL_TOKEN_HEADER=""))
        self.rules = archive_rules.Rules()
        self.load = self.enterContext(patch.object(archive_rules, "load", return_value=self.rules))
        self.save = self.enterContext(patch.object(archive_rules, "save"))
        self.directories = self.enterContext(patch.object(main.archive_layout, "directories",
                                                           return_value={"created": 0, "directories": []}))
        self.enterContext(patch.object(main.doc_utils, "external_roots", return_value={"default": "fixture"}))
        self.check = self.enterContext(patch.object(main.document_import, "require_capability"))
        self.spawn = self.enterContext(patch.object(main.ingest_lock, "spawn"))
        self.busy = self.enterContext(patch.object(main.ingest_lock, "busy", return_value=None))
        self.exit = self.enterContext(patch.object(main, "_exit_soon"))
        self.enterContext(patch.object(main, "_supervised", return_value=True))
        self.client = self.enterContext(TestClient(main.app))
        self.requests = [
            ("GET", "/api/admin/archive", None),
            ("PUT", "/api/admin/archive", self.rules.model_dump()),
            ("POST", "/api/admin/archive/directories", {"category_ids": ["fixture"], "preview": True}),
            ("POST", "/api/providers/lcsc/sync", None),
            ("POST", "/api/admin/restart", None),
            ("POST", "/api/admin/shutdown", None),
        ]

    def test_default_token_and_invalid_mode_fail_closed(self):
        for mode, token, headers, status in [
            ("token", "fixture-admin", {}, 403),
            ("token", "fixture-admin", {"X-Admin-Token": "wrong"}, 403),
            ("token", "fixture-admin", {"X-Admin-Token": "fixture-admin"}, 200),
            ("token", "", {"X-Admin-Token": "fixture-admin"}, 403),
            ("invalid", "fixture-admin", {"X-Admin-Token": "fixture-admin"}, 403),
        ]:
            with patch.multiple(config, ADMIN_AUTH_MODE=mode, ADMIN_TOKEN=token):
                for method, path, body in self.requests:
                    with self.subTest(mode=mode, status=status, path=path):
                        self.assertEqual(self.client.request(method, path, json=body, headers=headers).status_code, status)
        self.assertEqual(self.client.get("/api/admin/archive", headers=[
            ("X-Admin-Token", "fixture-admin"), ("X-Admin-Token", "fixture-admin")]).status_code, 403)

    def test_trusted_local_without_token_all_admin_endpoints(self):
        config.ADMIN_AUTH_MODE = "trusted_local"
        config.ADMIN_TOKEN = ""
        for method, path, body in self.requests:
            with self.subTest(path=path):
                self.assertEqual(self.client.request(method, path, json=body,
                    headers={"Origin": "http://testserver", "Sec-Fetch-Site": "same-origin"}).status_code, 200)
        self.save.assert_called_once()
        self.spawn.assert_called_once()
        self.assertEqual([call.args for call in self.exit.call_args_list], [(1,), (0,)])
        self.assertEqual(self.client.get("/api/admin/archive").status_code, 200)

    def test_trusted_blocks_cross_site_and_duplicate_origins_before_actions(self):
        config.ADMIN_AUTH_MODE = "trusted_local"
        for headers in [
            {"Origin": "https://other.example"},
            {"Origin": "null"},
            {"Sec-Fetch-Site": "cross-site"},
            {"Sec-Fetch-Site": "same-site"},
            [("Origin", "http://testserver"), ("Origin", "http://testserver")],
            {"Origin": "https://other.example", "X-Forwarded-Host": "other.example"},
        ]:
            for method, path, body in self.requests:
                with self.subTest(path=path, headers=headers):
                    self.assertEqual(self.client.request(method, path, json=body, headers=headers).status_code, 403)
            # Existing non-admin index/config/package write routes are covered too.
            self.assertEqual(self.client.post("/api/ingest", headers=headers).status_code, 403)
            self.assertEqual(self.client.put("/api/config", json={}, headers=headers).status_code, 403)
        for mock in (self.load, self.save, self.directories, self.spawn, self.exit):
            mock.assert_not_called()

    def test_mode_is_deployment_only_safe_metadata_and_manual_independence(self):
        r = self.client.get("/api/admin/access")
        self.assertEqual(r.json(), {"mode": "token", "available": True})
        self.assertEqual(r.headers["Cache-Control"], "no-store")
        self.assertEqual(manual_access.policy().public()["header"], "X-Admin-Token")
        config.ADMIN_AUTH_MODE = "trusted_local"
        self.assertEqual(self.client.get("/api/admin/access").json(),
                         {"mode": "trusted_local", "available": True})
        self.assertEqual(manual_access.policy().public()["mode"], "trusted")
        config.MANUAL_ACCESS = "token"
        config.MANUAL_TOKEN = FIXTURE_MANUAL
        self.assertEqual(manual_access.policy().public()["header"], "X-Manual-Token")
        self.assertEqual(self.client.put("/api/config", json={"values": {"admin_auth_mode": "token"}}).status_code, 400)
        self.assertEqual(config.ADMIN_AUTH_MODE, "trusted_local")
        deployment = self.client.get("/api/config").json()["deployment"]
        self.assertEqual(deployment["admin_access"], {"mode": "trusted_local", "available": True})
        for marker in ("fixture-admin", "fixture-manual"):
            self.assertNotIn(marker, json.dumps(deployment))
            self.assertNotIn(marker, self.client.get("/api/admin/access").text)
        config.ADMIN_AUTH_MODE = "unexpected"
        self.assertEqual(self.client.get("/api/admin/access").json(),
                         {"mode": "unavailable", "available": False})

    def test_manual_rest_route_trusted_without_legacy_admin_header(self):
        config.ADMIN_AUTH_MODE = "trusted_local"
        url = "/api/providers/lcsc/products/C1/archive/" + "a" * 64
        with patch.object(main.manual_service, "preview",
                          return_value={"schema_version": 2, "file": "fixture.pdf", "reused": False, "warnings": []}) as preview:
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()["file"], "fixture.pdf")
            config.MANUAL_ACCESS = "token"
            config.MANUAL_TOKEN = FIXTURE_MANUAL
            self.assertEqual(self.client.get(url).status_code, 403)
            self.assertEqual(self.client.get(url, headers={"X-Admin-Token": FIXTURE_ADMIN}).status_code, 403)
            preview.assert_called_once()
            self.assertEqual(self.client.get(url, headers={"X-Manual-Token": FIXTURE_MANUAL}).status_code, 200)
            self.assertEqual(preview.call_count, 2)

    def test_lifecycle_refuses_busy_ingestion(self):
        config.ADMIN_AUTH_MODE = "trusted_local"
        self.busy.return_value = True
        for action in ("restart", "shutdown"):
            self.assertEqual(self.client.post("/api/admin/" + action).status_code, 409)
        self.exit.assert_not_called()
