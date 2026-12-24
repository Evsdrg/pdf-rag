"""Real ASGI read-only Books API, with synthetic local sources only."""
from contextlib import closing
import json
import os
import socket
import sqlite3
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend import books, books_exact, books_quantity, graph_sidecar, collection_routes, collection_service
from tests.fixtures import integration, requires_books_source


@integration
class CollectionWebTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.p = Path(self.tmp.name)
        self.root = self.p / "source"
        self.root.mkdir()
        self.registry = self.p / "registry.json"
        self.registry.write_text(json.dumps({
            "schema_version": 1, "collections": [
                {"id": cid, "index_dir": str(self.p / f"index-{cid}"),
                 "roots": [{"id": "a", "source": "local", "path": str(self.root)}],
                 "ingest_profile": {"ocr": False}, "query_profile": {"mode": "fts", "rerank": False}}
                for cid in ("alpha", "beta")
            ]}), encoding="utf-8")
        env = patch.dict(os.environ, {collection_service.REGISTRY_ENV: str(self.registry),
                                      collection_service.SIDECARS_ENV: ""})
        env.start()
        self.addCleanup(env.stop)
        app = FastAPI()
        app.include_router(collection_routes.router)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def url(self, suffix=""):
        return "/api/collections" + suffix

    def seed(self):
        alpha = books.load_collection(self.registry, "alpha")
        beta = books.load_collection(self.registry, "beta")
        for name, text in (("a.txt", "Temperature 300 K and voltage: 3.3 V, identifier RX-123 token."),
                           ("b.txt", "Temperature 301 K and pressure: 12 kPa."),
                           ("c.md", "# Chapter one\nTemperature evidence.")):
            (self.root / name).write_text(text, encoding="utf-8")
            books.index_file(alpha, "a", name)
        books.index_file(beta, "a", "a.txt")
        return alpha, beta

    def no_server_paths(self, response):
        self.assertNotIn(str(self.p), response.text)

    def test_disabled_by_default_and_no_registry_override(self):
        with patch.dict(os.environ, {collection_service.REGISTRY_ENV: ""}):
            response = self.client.get(self.url())
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["collections"], [])
            self.assertFalse(response.json()["enabled"])
            self.assertEqual(self.client.get(self.url("/alpha/status")).status_code, 503)
            self.assertEqual(self.client.get(self.url(), params={"registry": str(self.registry)}).status_code, 422)

    @requires_books_source
    def test_catalog_and_uninitialized_do_not_create_index(self):
        result = self.client.get(self.url())
        self.assertEqual(result.status_code, 200, result.text)
        self.no_server_paths(result)
        body = result.json()
        self.assertEqual([c["id"] for c in body["collections"]], ["alpha", "beta"])
        self.assertEqual(body["collections"][0]["roots"], [{"id": "a", "source": "local"}])
        self.assertEqual(body["collections"][0]["capabilities"], ["list", "search", "read"])
        response = self.client.get(self.url("/alpha/status"))
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["state"], "uninitialized")
        self.assertIsNone(response.json()["indexed_documents"])
        self.assertFalse((self.p / "index-alpha").exists())
        self.assertEqual(self.client.get(self.url("/unknown/status")).status_code, 404)
        self.assertEqual(self.client.get(self.url("/alpha/search"), params={"query": "temperature"}).status_code, 503)
        self.assertFalse((self.p / "index-alpha").exists())

    @requires_books_source
    def test_scoped_paging_search_verified_read_and_stale_failure(self):
        alpha, beta = self.seed()
        before = alpha.database.read_bytes(), beta.database.read_bytes()
        status = self.client.get(self.url("/alpha/status"))
        self.assertEqual(status.status_code, 200, status.text)
        self.no_server_paths(status)
        self.assertEqual(status.json()["indexed_documents"], 3)
        self.assertEqual(status.json()["generation"], 3)
        listing = self.client.get(self.url("/alpha/documents"), params={"limit": 1, "root_id": "a"})
        self.assertEqual(listing.status_code, 200, listing.text)
        self.no_server_paths(listing)
        page = listing.json()
        self.assertEqual(len(page["documents"]), 1)
        self.assertTrue(page["next_cursor"])
        next_page = self.client.get(self.url("/alpha/documents"), params={
            "limit": 1, "root_id": "a", "cursor": page["next_cursor"]})
        self.assertEqual(next_page.status_code, 200, next_page.text)
        self.assertNotEqual(page["documents"][0]["doc_id"], next_page.json()["documents"][0]["doc_id"])
        changed_scope = self.client.get(self.url("/alpha/documents"), params={
            "limit": 1, "source": "local", "cursor": page["next_cursor"]})
        self.assertEqual(changed_scope.status_code, 400)
        self.assertEqual(changed_scope.json()["error"]["code"], "COLLECTION_INVALID_CURSOR")
        cross = self.client.get(self.url("/beta/documents"), params={
            "limit": 1, "root_id": "a", "cursor": page["next_cursor"]})
        self.assertIn(cross.status_code, (400, 409))
        for path, params in [
            ("/alpha/search", {"query": "Temperature", "source": "remote"}),
            ("/alpha/search", {"query": "Temperature", "category": "unknown"}),
        ]:
            response = self.client.get(self.url(path), params=params)
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()["results"], [])
        response = self.client.get(self.url("/alpha/search"), params={"query": "Temperature", "source": "local"})
        self.assertEqual(response.status_code, 200, response.text)
        self.no_server_paths(response)
        hits = response.json()["results"]
        self.assertEqual(len(hits), 3)
        hit = hits[0]
        self.assertIn("snippet", hit)
        self.assertNotIn("text", hit)
        args = {"doc_id": hit["doc_id"], "block_id": hit["block_id"], "expected_version": hit["version_id"]}
        verified = self.client.get(self.url("/alpha/read"), params=args)
        self.assertEqual(verified.status_code, 200, verified.text)
        self.assertEqual(verified.json()["source_status"], "locator_verified")
        self.assertEqual(verified.json()["text"], hit["snippet"])
        self.no_server_paths(verified)
        self.assertEqual(self.client.get(self.url("/beta/read"), params=args).status_code, 409)
        self.assertEqual(self.client.get(self.url("/alpha/read"), params={**args, "expected_version": "0"*64}).status_code, 409)
        self.assertEqual(self.client.get(self.url("/alpha/read"), params={"doc_id": hit["doc_id"], "block_id": hit["block_id"]}).status_code, 422)
        # Source verification rejects stale original even with the same indexed IDs.
        (self.root / hit["file"]).write_text("replacement", encoding="utf-8")
        stale = self.client.get(self.url("/alpha/read"), params=args)
        self.assertEqual(stale.status_code, 409, stale.text)
        self.assertEqual(stale.json()["error"]["code"], "COLLECTION_EVIDENCE_STALE")
        self.no_server_paths(stale)
        self.assertEqual((alpha.database.read_bytes(), beta.database.read_bytes()), before)
        # Updating the index invalidates previous cursors even if they are unchanged in the client.
        books.index_file(alpha, "a", hit["file"])
        restarted = self.client.get(self.url("/alpha/documents"), params={
            "limit": 1, "root_id": "a", "cursor": page["next_cursor"]})
        self.assertEqual(restarted.status_code, 409, restarted.text)

    @requires_books_source
    def test_explicit_sidecar_paths_and_no_web_write_or_path_injection(self):
        alpha, _beta = self.seed()
        exact = self.p / "exact.sqlite3"
        books_exact.build(alpha, exact)
        before = alpha.database.read_bytes(), exact.read_bytes()
        endpoint = self.url("/alpha/search")
        self.assertEqual(self.client.get(endpoint, params={"query": "RX-123", "mode": "exact"}).status_code, 400)
        for field in ("registry", "index_dir", "sidecar", "graph_path", "file"):
            self.assertEqual(self.client.get(endpoint, params={"query": "RX-123", field: "/not/a/client/path"}).status_code, 422)
        explicit = json.dumps({"alpha": {"exact": str(exact), "quantity": str(self.p / "absent.sqlite")}})
        with patch.dict(os.environ, {collection_service.SIDECARS_ENV: explicit}):
            catalog = self.client.get(self.url()).json()["collections"]
            self.assertIn("exact", catalog[0]["capabilities"])
            self.assertNotIn("quantity", catalog[0]["capabilities"])
            self.assertNotIn("exact", catalog[1]["capabilities"])
            out = self.client.get(endpoint, params={"query": "RX-123", "mode": "exact"})
            self.assertEqual(out.status_code, 200, out.text)
            self.assertEqual(out.json()["mode"], "exact")
            self.assertGreater(len(out.json()["results"]), 0)
            self.no_server_paths(out)
            self.assertEqual(self.client.get(self.url("/beta/search"),
                                             params={"query": "RX-123", "mode": "exact"}).status_code, 400)
            self.assertEqual(self.client.post(self.url("/alpha/documents"), json={"file": "foo"}).status_code, 405)
            self.assertFalse((self.p / "absent.sqlite").exists())
        self.assertEqual((alpha.database.read_bytes(), exact.read_bytes()), before)

    @requires_books_source
    def test_invalid_registry_or_sidecar_fail_closed_without_native_path(self):
        with patch.dict(os.environ, {collection_service.REGISTRY_ENV: str(self.p / "missing.json")}):
            response = self.client.get(self.url())
            self.assertTrue(response.json()["enabled"])
            self.assertFalse(response.json()["available"])
            self.no_server_paths(response)
            failed = self.client.get(self.url("/alpha/status"))
            self.assertEqual(failed.status_code, 503)
            self.no_server_paths(failed)

    @requires_books_source
    def test_quantity_and_fill_only_graph_use_trusted_paths_and_never_network(self):
        alpha, _beta = self.seed()
        quantity = self.p / "quantity.sqlite3"
        graph = self.p / "graph.sqlite3"
        lexicon = self.p / "graph-lexicon.json"
        lexicon.write_text(json.dumps({"schema_version": 1, "collection": "alpha",
                                       "entities": [{"id": "temp", "terms": ["Temperature"]}]}))
        books_quantity.build(alpha, quantity)
        graph_sidecar.build(alpha, graph, lexicon)
        before = alpha.database.read_bytes(), graph.read_bytes(), quantity.read_bytes()
        with patch.dict(os.environ, {collection_service.SIDECARS_ENV: json.dumps(
                {"alpha": {"quantity": str(quantity), "graph": str(graph)}})}):
            with patch.object(socket.socket, "connect", side_effect=AssertionError("network forbidden")):
                status = self.client.get(self.url("/alpha/status"))
                self.assertIn("quantity", status.json()["capabilities"])
                self.assertIn("graph", status.json()["capabilities"])
                self.assertTrue(status.json()["quantity_options"])
                base = self.client.get(self.url("/alpha/search"), params={
                    "query": "Temperature", "top_k": 2}).json()
                graph_result = self.client.get(self.url("/alpha/search"), params={
                    "query": "Temperature", "top_k": 2, "mode": "graph"})
                self.assertEqual(graph_result.status_code, 200, graph_result.text)
                self.assertEqual([r["block_id"] for r in base["results"]],
                                 [r["block_id"] for r in graph_result.json()["results"]])
                self.no_server_paths(graph_result)
                quantity_result = self.client.get(self.url("/alpha/search"), params={
                    "query": "Temperature", "mode": "quantity", "concept": "voltage",
                    "op": "eq", "value": "3.3", "unit": "V"})
                self.assertEqual(quantity_result.status_code, 200, quantity_result.text)
                self.assertEqual(quantity_result.json()["mode"], "quantity")
                self.assertTrue(quantity_result.json()["matches"], quantity_result.text)
                for candidate in quantity_result.json()["unknown"]:
                    self.assertEqual(candidate["quantity_status"], "unknown")
                self.no_server_paths(quantity_result)
                self.assertEqual(self.client.get(self.url("/alpha/search"),
                    params={"query": "Temperature", "mode": "quantity"}).status_code, 400)
                self.assertEqual(self.client.get(self.url("/alpha/search"),
                    params={"query": "Temperature", "value": "3"}).status_code, 400)
        self.assertEqual((alpha.database.read_bytes(), graph.read_bytes(), quantity.read_bytes()), before)

    @requires_books_source
    def test_malformed_index_metadata_never_echoes_native_paths(self):
        alpha, _ = self.seed()
        with closing(sqlite3.connect(alpha.database)) as db:
            db.execute("UPDATE documents SET file=? WHERE file='a.txt'", (str(self.p / "secret-path"),))
            db.commit()
        result = self.client.get(self.url("/alpha/documents"))
        self.assertEqual(result.status_code, 503, result.text)
        self.no_server_paths(result)
