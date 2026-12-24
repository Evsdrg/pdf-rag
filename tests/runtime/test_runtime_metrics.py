"""Runtime metrics use actual MCP calls and local temporary stores."""
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from contextlib import closing, asynccontextmanager
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from fastmcp import Client

from backend import agent_api, library, main, runtime_metrics as m, runtime_routes
import server
from tests.fixtures.mcp import ACCEPT, _parse_sse


class RuntimeStorageTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "metrics.sqlite3"
        self.now = 1_800_000_000

    def store(self, **kw):
        store = m.RuntimeStore(self.path, clock=lambda: self.now, **kw)
        self.addCleanup(store.close)
        return store

    def test_empty_is_not_verified_zero_and_does_not_create_store(self):
        result = m.read_metrics("24h", path=self.path, now=self.now)
        self.assertEqual(result["status"], "empty")
        self.assertEqual(len(result["buckets"]), 24)
        self.assertTrue(all(b["calls"] is None for b in result["buckets"]))
        self.assertFalse(self.path.exists())

    def test_multi_process_style_additive_flush_and_unknown_name_privacy(self):
        a, b = self.store(), self.store()
        for _ in range(3):
            a.record("pdf_rag_search", False, 2)
            b.record("pdf_rag_search", True, 6)
        b.record("sensitive-user-defined-name", True, 8)
        a.close()
        b.close()
        result = m.read_metrics("24h", path=self.path, now=self.now)
        self.assertEqual(result["status"], "observed")
        self.assertEqual(result["total"], {"calls": 7, "errors": 4, "avg_ms": 4.57})
        self.assertEqual(result["buckets"][-1]["calls"], 7)
        self.assertIsNone(result["buckets"][-2]["calls"])
        self.assertEqual([r["tool"] for r in result["tools"]], ["pdf_rag_search", "other"])
        self.assertNotIn(b"sensitive-user-defined-name", self.path.read_bytes())

    def test_retention_uses_utc_hours_and_coarser_buckets(self):
        store = self.store()
        hour = m._round_hour(self.now)
        store._write({
            (hour - 721 * m.HOUR, "pdf_rag_search"): [50, 0, 50],
            (hour - 24 * m.HOUR, "pdf_rag_search"): [2, 0, 10],
            (hour, "pdf_rag_search"): [3, 1, 15],
        })
        self.assertEqual(m.read_metrics("24h", path=self.path, now=self.now)["total"]["calls"], 3)
        for window, length, step in (("7d", 28, 6*m.HOUR), ("30d", 30, 24*m.HOUR)):
            result = m.read_metrics(window, path=self.path, now=self.now)
            self.assertEqual(result["total"]["calls"], 5)
            self.assertEqual(len(result["buckets"]), length)
            self.assertEqual(result["bucket_seconds"], step)
            self.assertTrue(all(b["start"] % step == 0 for b in result["buckets"]))
        with closing(sqlite3.connect(self.path)) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM mcp_hourly").fetchone()[0], 2)

    def test_old_existing_rows_are_pruned_on_later_flush(self):
        store = self.store()
        store.record("pdf_rag_search", False, 1)
        store.close()
        self.now += 31*24*m.HOUR
        live = self.store()
        live.record("pdf_rag_status", False, 2)
        live.close()
        with closing(sqlite3.connect(self.path)) as db:
            self.assertEqual(db.execute("SELECT tool FROM mcp_hourly").fetchall(), [("pdf_rag_status",)])

    def test_failed_storage_is_best_effort_and_corrupt_read_is_unavailable(self):
        self.path.mkdir()
        store = self.store()
        store.record("pdf_rag_status", False, 1)
        store.close()
        self.assertTrue(store.dropped)
        self.assertEqual(m.read_metrics("24h", path=self.path, now=self.now)["status"], "unavailable")

    def test_disabled_hot_path_never_creates_store_or_file(self):
        with patch.dict("os.environ", {"MCP_METRICS_ENABLED": "0"}), patch.object(m, "_STORE", None), patch.object(m, "db_path", return_value=self.path):
            m.record("pdf_rag_search", False, 5)
            self.assertIsNone(m._STORE)
            self.assertFalse(self.path.exists())


class ActualMCPMetricsTest(unittest.IsolatedAsyncioTestCase):
    async def test_list_does_not_count_and_success_domain_and_render_errors_are_counted(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "metrics.sqlite3"
            store = m.RuntimeStore(path)
            try:
                async with Client(server.mcp) as client:
                    with patch.object(m, "record", side_effect=store.record):
                        await client.list_tools()
                        with patch.object(agent_api, "provider_list", return_value=agent_api.response(providers=[])):
                            result = await client.call_tool("pdf_rag_list_providers", {}, raise_on_error=False)
                        self.assertFalse(result.is_error)
                        # A normal ToolResult(is_error=True), not a Python exception:
                        with patch.object(agent_api, "provider_search", side_effect=library.LibraryError("bad", code="PROVIDER_DISABLED")):
                            result = await client.call_tool("pdf_rag_provider_search", {"provider":"lcsc", "query":"not-retained"}, raise_on_error=False)
                        self.assertTrue(result.is_error)
                        with patch("backend.agent_images.render", side_effect=library.LibraryError("bad", code="NOT_FOUND")):
                            result = await client.call_tool("pdf_rag_render_page", {"file":"not-retained.pdf", "page":1}, raise_on_error=False)
                        self.assertTrue(result.is_error)
            finally:
                store.close()
            with patch.object(m, "db_path", return_value=path), patch.object(runtime_routes, "retrieval_sample", return_value={}):
                with TestClient(main.app) as client:
                    response = client.get("/api/runtime/metrics?window=24h")
                    self.assertEqual(response.status_code, 200)
                    self.assertEqual(response.headers["Cache-Control"], "no-store")
                    self.assertEqual(client.get("/api/runtime/metrics?window=bogus").status_code, 422)
            payload = response.json()
            self.assertEqual(payload["total"]["calls"], 3)
            self.assertEqual(payload["total"]["errors"], 2)
            self.assertIsNotNone(payload["total"]["avg_ms"])
            self.assertNotIn("not-retained", json.dumps(payload))
            self.assertNotIn(b"not-retained", path.read_bytes())


class ActualHTTPMCPMetricsTest(unittest.TestCase):
    def test_stateless_http_counts_a_tool_call_once_not_list_or_rest(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "metrics.sqlite3"
            store = m.RuntimeStore(path)
            subapp = server.mcp.http_app(path="/", stateless_http=True)
            @asynccontextmanager
            async def lifespan(app):
                async with subapp.lifespan(app):
                    yield
            app = FastAPI(lifespan=lifespan)
            app.mount("/mcp", subapp)
            app.include_router(runtime_routes.router)
            try:
                with patch.object(m, "record", side_effect=store.record), TestClient(app) as client:
                    request = {"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}
                    self.assertEqual(client.post("/mcp/", json=request, headers=ACCEPT).status_code, 200)
                    request = {"jsonrpc":"2.0","id":2,"method":"tools/call","params":{
                        "name":"pdf_rag_read_page","arguments":{"file":"secret.pdf","page":0}}}
                    response = client.post("/mcp/", json=request, headers=ACCEPT)
                    self.assertEqual(response.status_code, 200)
                    self.assertTrue(_parse_sse(response.text)[0]["result"]["isError"])
            finally:
                store.close()
            result = m.read_metrics("24h", path=path)
            self.assertEqual(result["total"]["calls"], 1)
            self.assertEqual(result["total"]["errors"], 1)


class RetrievalSampleTest(unittest.TestCase):
    def test_only_bounded_count_fields_are_used_and_cache_latency_separate(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "backend.log"
            prefix = b"2026-12-23 10:01:00,000 INFO retrieval_timing "
            with path.open("wb") as handle:
                handle.write(b" " * runtime_routes.TAIL_BYTES + b"\n")
                for cached, latency in ((False, 100), (False, 300), (True, 0.3)):
                    row = {"cached": cached, "total_ms": latency, "degraded": ["masked-identifier"],
                           "query": "SECRET QUERY", "upstream": {"embeddings":{"calls":1,"attempts":2,"retries":1}}}
                    handle.write(prefix + json.dumps(row).encode() + b"\n")
                handle.write(prefix + b"broken\n")
                handle.write(prefix + b'{"cached":false,"total_ms":42}')  # torn tail
            result = runtime_routes._retrieval_sample(path)
            self.assertEqual(result["status"], "observed")
            self.assertTrue(result["tail_truncated"])
            self.assertEqual(result["sample_bytes"], runtime_routes.TAIL_BYTES)
            self.assertEqual(result["observations"], 3)
            self.assertEqual(result["cache_hits"], 1)
            self.assertEqual(result["uncached_p50_ms"], 200)
            self.assertEqual(result["uncached_p95_ms"], 300)
            self.assertEqual(result["upstream"]["embeddings"], {"calls":3,"attempts":6,"retries":3})
            self.assertNotIn("SECRET", json.dumps(result))
            self.assertNotIn("masked-identifier", json.dumps(result))


if __name__ == "__main__":
    unittest.main()
