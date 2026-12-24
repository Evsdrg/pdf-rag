"""MCP/REST 的关键读取、错误和图片链路;使用隔离文档夹具。"""
import asyncio
import json
import socket
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import pymupdf as fitz
from fastapi import FastAPI, Response
from fastapi.testclient import TestClient
from fastmcp import Client
from backend import agent_api, agent_routes, config, doc_utils
from tests.fixtures import override_config
import server
from tests.fixtures import integration


@integration
class ProtocolTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.root_patch = patch.object(config, "PDF_ROOT", str(self.root))
        self.root_patch.start()
        self.addCleanup(self.root_patch.stop)
        self.network = patch.object(socket.socket, "connect", side_effect=AssertionError("network forbidden"))
        self.network.start()
        self.addCleanup(self.network.stop)
        (self.root / "guide.md").write_text("# Introduction\nAlpha\n# Commands\nBeta", encoding="utf-8")
        app = FastAPI()
        app.include_router(agent_routes.router)
        self.client = TestClient(app)
        self.client.__enter__()
        self.addCleanup(self.client.__exit__, None, None, None)

    def test_page_reference_and_safe_errors(self):
        data = self.client.get("/api/v2/page", params={"file": "guide.md", "page": 2}).json()
        self.assertEqual(data["schema_version"], 2)
        self.assertEqual((data["page"], data["page_basis"], data["total_pages"]), (2, "h1_section", 2))
        self.assertIn("Beta", data["text"])
        result = self.client.get("/api/v2/page", params={"file": "guide.md", "page": 99})
        self.assertEqual(result.json()["error"]["code"], "PAGE_OUT_OF_RANGE")
        for file in ("missing.pdf", "../outside.pdf"):
            result, status = agent_api.invoke(agent_api.read_page, file, 1)
            self.assertEqual(status, 404)
            self.assertEqual(result["error"]["code"], "FILE_NOT_FOUND")

    def test_mcp_single_payload_and_error_flag(self):
        async def run():
            async with Client(server.mcp) as client:
                success = await client.call_tool("pdf_rag_read_page", {"file": "guide.md", "page": 1})
                error = await client.call_tool("pdf_rag_read_page", {"file": "missing.pdf", "page": 1}, raise_on_error=False)
                return success, error
        success, error = asyncio.run(run())
        self.assertEqual(len(success.content), 1)
        self.assertIsNone(success.structured_content)
        self.assertEqual(json.loads(success.content[0].text)["file"], "guide.md")
        self.assertTrue(error.is_error)
        self.assertEqual(json.loads(error.content[0].text)["error"]["code"], "FILE_NOT_FOUND")

    def test_structured_search_contract_matches_rest_and_mcp(self):
        calls = []

        def search(*args, **kwargs):
            enabled = kwargs["structured"]
            calls.append(enabled)
            kwargs["diagnostics"].update(
                structured={"enabled": enabled, "status": "empty" if enabled else "disabled"},
                timings_ms={"total": 0.1},
                upstream={"embedding_cache_hits": 0, "embedding_cache_misses": 0},
                degraded=[], warnings=[],
            )
            return []

        async def run():
            async with Client(server.mcp) as client:
                tools = await client.list_tools()
                result = await client.call_tool("pdf_rag_search", {"query": "QMC6309", "structured": True})
                return tools, result

        with patch.object(agent_api, "require_table", return_value=object()), \
             patch.object(agent_api, "check_category"), \
             patch.object(agent_api.retrieval, "search", side_effect=search):
            default = self.client.get("/api/v2/search", params={"query": "QMC6309"}).json()
            enabled = self.client.get("/api/v2/search", params={"query": "QMC6309", "structured": True}).json()
            tools, mcp_result = asyncio.run(run())
        self.assertEqual(calls, [False, True, True])
        self.assertEqual(default["structured"], {"enabled": False, "status": "disabled"})
        self.assertEqual(enabled["structured"], {"enabled": True, "status": "empty"})
        self.assertEqual(enabled["timings_ms"], {"total": 0.1})
        self.assertEqual(enabled["upstream"]["embedding_cache_misses"], 0)
        self.assertEqual(len(tools), 21)
        self.assertEqual(len(mcp_result.content), 1)
        self.assertIsNone(mcp_result.structured_content)
        self.assertEqual(json.loads(mcp_result.content[0].text), enabled)
        self.assertFalse(mcp_result.is_error)

    def test_exact_files_query_parameter_reaches_retrieval_without_changing_file_substring(self):
        captured = {}

        def search(*args, **kwargs):
            captured.update(kwargs)
            kwargs["diagnostics"].update(
                structured={"enabled": False, "status": "disabled"},
                timings_ms={"total": 0.1},
                upstream={"embedding_cache_hits": 0, "embedding_cache_misses": 0},
                degraded=[], warnings=[],
            )
            return []

        with patch.object(agent_api, "require_table", return_value=object()), \
             patch.object(agent_api, "check_category"), \
             patch.object(agent_api.retrieval, "search", side_effect=search):
            response = self.client.get("/api/v2/search", params=[
                ("query", "ABC123"), ("file", "family"),
                ("files", "external/lcsc/C123/manual.pdf"), ("files", "family/C123.pdf"),
            ])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(captured["file"], "family")
        self.assertEqual(captured["files"], ["external/lcsc/C123/manual.pdf", "family/C123.pdf"])

    def test_empty_files_scope_is_distinct_from_omission_in_rest_and_mcp(self):
        async def run():
            async with Client(server.mcp) as client:
                empty = await client.call_tool("pdf_rag_search", {**args, "files": []})
                default = await client.call_tool("pdf_rag_search", args)
                return json.loads(empty.content[0].text), json.loads(default.content[0].text)

        args = {"query": "voltage", "structured": True}
        hit = {"file": "guide.md", "page": 1}
        self.addCleanup(agent_api.retrieval.reset_cache)
        with patch.object(agent_api, "require_table", return_value=SimpleNamespace(version=7)), \
             patch.object(agent_api.retrieval, "_search_uncached", return_value=([hit], True)) as recall, \
             override_config(query_cache_ttl=60, query_cache_size=8):
            default = self.client.get("/api/v2/search", params=args).json()
            empty = self.client.get("/api/v2/search", params={**args, "files": ""})
            mcp_empty, mcp_default = asyncio.run(run())
        self.assertEqual(empty.status_code, 200)
        for payload in (empty.json(), mcp_empty):
            self.assertEqual(payload["results"], [])
            self.assertEqual(payload["counts"], {"candidates": 0, "returned": 0})
            self.assertEqual(payload["structured"], {"enabled": True, "status": "empty"})
            self.assertEqual(payload["degraded"], [])
            self.assertFalse(payload["cached"])
        self.assertEqual(default["results"], [hit])
        self.assertEqual(mcp_default["results"], [hit])
        self.assertTrue(mcp_default["cached"])
        self.assertEqual(recall.call_count, 1)
        self.assertIsNone(recall.call_args.args[-1])

    def test_empty_path_mixed_with_valid_files_is_invalid_on_both_transports(self):
        async def run():
            async with Client(server.mcp) as client:
                return await client.call_tool("pdf_rag_search", args, raise_on_error=False)

        args = {"query": "voltage", "files": ["guide.md", ""]}
        with patch.object(agent_api, "require_table") as table:
            response = self.client.get("/api/v2/search", params=args)
            mcp_result = asyncio.run(run())
        table.assert_not_called()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["error"]["code"], "INVALID_ARGUMENT")
        self.assertTrue(mcp_result.is_error)
        self.assertEqual(json.loads(mcp_result.content[0].text), response.json())

    def test_reset_during_table_lookup_invalidates_search_without_retry(self):
        def old_table():
            agent_api.retrieval.reset_cache()
            return object()  # 旧句柄不再支持访问 version。

        async def run():
            async with Client(server.mcp) as client:
                return await client.call_tool("pdf_rag_search", args, raise_on_error=False)

        args = {"query": "voltage"}
        with patch.object(agent_api, "require_table", side_effect=old_table) as table, \
             patch.object(agent_api.retrieval, "_search_uncached") as recall:
            response = self.client.get("/api/v2/search", params=args)
            mcp_result = asyncio.run(run())
        self.assertEqual(table.call_count, 2)
        recall.assert_not_called()
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["error"]["code"], "SEARCH_INVALIDATED")
        self.assertTrue(mcp_result.is_error)
        self.assertEqual(json.loads(mcp_result.content[0].text), response.json())

    def test_structured_fields_survive_single_payload_and_response_budget(self):
        reference = {"chunk_id": "c", "index_md5": "m", "start_offset": 0, "end_offset": 20,
                     "offset_basis": "indexed_chunk", "snippet_start": 0, "snippet_end": 20}
        fact = {"subject": "ABC123", "parameter": "Supply Current", "symbol": "IDD",
                "values": {"typ": "0.45"}, "unit": "mA", "conditions": "mode low",
                "source": {**reference, "header_start_offset": 0, "header_end_offset": 8,
                           "file": "a.pdf", "page": 1}}
        hit = {"file": "a.pdf", "page": 1, "model_no": "ABC123", "snippet": "Supply Current 0.45 mA",
               "snippet_ref": reference, "evidence_refs": [reference], "structured_facts": [fact],
               "retrieval_trace": {"kind": "entity_direct", "chunk_id": "c", "scope": "retrieval_only"},
               "source_aliases": [{"file": "alias.pdf", "model_no": "ABC124", "index_md5": "m", "scope": "same_bytes"}],
               "source_aliases_omitted": 0}
        with patch.object(agent_api, "require_table", return_value=object()), \
             patch.object(agent_api, "check_category"), \
             patch.object(agent_api.retrieval, "search", return_value=[hit]):
            payload = self.client.get("/api/v2/search", params={"query": "ABC123 current", "structured": True}).json()
        self.assertEqual(payload["results"][0]["structured_facts"], [fact])
        self.assertEqual(payload["results"][0]["evidence_refs"], [reference])
        self.assertEqual(payload["results"][0]["source_aliases"], hit["source_aliases"])
        self.assertEqual(payload["results"][0]["retrieval_trace"]["scope"], "retrieval_only")
        large = [{**hit, "snippet": "证据" * 450, "structured_facts": [fact] * 3} for _ in range(20)]
        with patch.object(agent_api, "require_table", return_value=object()), \
             patch.object(agent_api, "check_category"), \
             patch.object(agent_api.retrieval, "search", return_value=large):
            result = agent_api.search("ABC123", top_k=20, structured=True)
        self.assertTrue(result["truncated"])
        self.assertLessEqual(len(json.dumps(result, ensure_ascii=False).encode()), 32000)
        self.assertTrue(result["results"][0]["structured_facts"])

    def test_search_budget_counts_identity_paths_and_preserves_largest_complete_prefix(self):
        hits = [dict(file=f'{i}/' + '文' * 430 + '.pdf', model_no='ABC123', page=1, snippet='supply')
                for i in range(18)]
        args = dict(query='ABC123 supply', mode='fts', rerank=False, top_k=18)
        with patch.object(agent_api, 'require_table', return_value=object()), \
                patch.object(agent_api.retrieval, 'search', return_value=hits) as recall:
            for detail in ('compact', 'standard', 'debug'):
                with self.subTest(detail=detail):
                    response = self.client.get('/api/v2/search', params={**args, 'detail': detail})
                    self.assertEqual(response.status_code, 200)
                    data = response.json()
                    count = data['count']
                    self.assertGreater(count, 0)
                    self.assertLess(count, len(hits))
                    self.assertEqual(data['results'], hits[:count])
                    self.assertEqual(data['identity'][0]['files'], [row['file'] for row in hits[:count]])
                    self.assertEqual(data['omitted_results'], len(hits) - count)
                    self.assertEqual(data['continuation']['reason'], 'response_budget')
                    if detail != 'compact':
                        self.assertEqual(data['counts']['returned'], count)
                    self.assertLessEqual(agent_api.json_size(data), agent_api.MAX_RESPONSE_BYTES)
                    data['results'].append(hits[count])
                    data['identity'][0]['files'].append(hits[count]['file'])
                    self.assertGreater(agent_api.json_size(data), agent_api.MAX_RESPONSE_BYTES)
            self.assertEqual(recall.call_count, 3)

    def test_second_hit_can_remove_identity_warning_and_make_a_smaller_response(self):
        hits = [dict(file='a.pdf', model_no='', page=1, snippet='x'),
                dict(file='b.pdf', model_no='ABC123', page=1, snippet='x'),
                dict(file='c.pdf', model_no='', page=1, snippet='x' * 1000)]
        options = dict(detail='compact', structured=False, mode='fts', rerank=False, files=None)
        two = agent_api._search_payload('ABC123', hits[:2], 1, {}, **options)
        one = agent_api._search_payload('ABC123', hits[:1], 2, {}, **options)
        self.assertGreater(agent_api.json_size(one), agent_api.json_size(two))
        with patch.object(agent_api, 'MAX_RESPONSE_BYTES', agent_api.json_size(two)), \
                patch.object(agent_api, 'require_table', return_value=object()), \
                patch.object(agent_api.retrieval, 'search', return_value=hits) as recall:
            result = agent_api.search('ABC123', top_k=3, **options)
        self.assertEqual(result['results'], hits[:2])
        self.assertEqual(result['omitted_results'], 1)
        self.assertEqual(result['identity'][0]['files'], ['b.pdf'])
        self.assertEqual(result['warnings'], [])
        recall.assert_called_once()

    def test_search_does_not_drop_hits_just_to_reserve_unused_metadata_bytes(self):
        hits = [dict(file=f'{i}.pdf', model_no='', page=1, snippet='文' * 3100) for i in range(3)]
        with patch.object(agent_api, 'require_table', return_value=object()), \
                patch.object(agent_api.retrieval, 'search', return_value=hits):
            payload = agent_api.search('supply', detail='compact')
            self.assertEqual(payload['count'], 3)
            self.assertFalse(payload['truncated'])
            self.assertIsNone(payload['continuation'])
            hits[0]['snippet'] = '文' * 12_000
            error, status = agent_api.invoke(agent_api.search, 'supply')
            self.assertEqual((status, error['error']['code']), (400, 'RESPONSE_TOO_LARGE'))

    def test_search_validates_options_before_reading_the_index(self):
        with patch.object(agent_api, "require_table", side_effect=AssertionError("must validate first")):
            for kwargs in ({"structured": "yes"}, {"mode": "unknown"}):
                result, status = agent_api.invoke(agent_api.search, "query", **kwargs)
                self.assertEqual(status, 400)
                self.assertEqual(result["error"]["code"], "INVALID_ARGUMENT")
        result = self.client.get("/api/v2/search", params={"query": "QMC6309", "structured": "invalid"})
        self.assertEqual(result.status_code, 422)

    def test_ocr_fallback_and_bad_documents(self):
        with fitz.open() as doc:
            doc.new_page().insert_text((70, 100), "Native text")
            with override_config(ocr_smart_filter=False, ocr_min_chars=200):
                with patch("backend.ocr.ocr_image", return_value=("", "secret request detail")):
                    result = doc_utils.read_page_content(doc, 1)
        self.assertIn("Native text", result["text"])
        self.assertEqual(result["warnings"][0]["code"], "OCR_FAILED")
        self.assertNotIn("secret request detail", json.dumps(result))
        (self.root / "bad.pdf").write_bytes(b"not a PDF")
        with fitz.open() as doc:
            doc.new_page()
            doc.save(self.root / "locked.pdf", encryption=fitz.PDF_ENCRYPT_AES_256,
                     owner_pw="test-owner", user_pw="test-reader")
        for file, code in (("bad.pdf", "DOCUMENT_UNREADABLE"), ("locked.pdf", "DOCUMENT_ENCRYPTED")):
            for path in ("/api/v2/page", "/api/v2/render"):
                result = self.client.get(path, params={"file": file, "page": 1})
                self.assertEqual(result.json()["error"]["code"], code)
                self.assertNotIn(str(self.root), result.text)

    def test_status_distinguishes_source_and_index(self):
        (self.root / "unindexed.PDF").write_bytes(b"source file only")
        (self.root / "notes.txt").write_text("not a manual")
        files = [{"file": "guide.md", "kind": "md", "chunks": 2, "category": "docs"},
                 {"file": "missing.pdf", "kind": "pdf", "chunks": 1, "category": "docs"}]
        with patch("backend.agent_api.library.get_table", return_value=object()), \
             patch("backend.agent_api.library.files_index", return_value=files), \
             patch("backend.agent_api.library.index_health", return_value={"status": "ok"}), \
             patch.object(config, "DB_PATH", str(self.root / "index.lance")):
            data = agent_api.status()
        self.assertEqual((data["source_files"], data["indexed_files"], data["unindexed_files"]), (2, 2, 1))
        self.assertEqual(data["missing_source_files"], 1)
        self.assertEqual(data["source_by_kind"], {"pdf": 1, "md": 1})
        self.assertEqual(data["unindexed_examples"], ["unindexed.PDF"])
        self.assertEqual(data["last_ingest_status"], "unknown")
        self.assertEqual(data["source_status"], "ok")

    def test_long_status_and_category_tree_omit_details_without_losing_warnings(self):
        from backend import api_models
        oversized = '长' * 12000
        health = {'status': 'degraded', 'vector_partitions': [{'table': oversized}],
                  'warnings': [{'code': 'VECTOR_ROW_MISMATCH', 'message': '行数不符'}]}
        with patch('backend.agent_api.library.get_table', return_value=object()), \
                patch('backend.agent_api.library.files_index', return_value=[]), \
                patch('backend.agent_api.library.index_health', return_value=health), \
                patch('backend.agent_api.library.categories', return_value=['MCU']), \
                patch('backend.agent_api.library.category_tree', return_value={'MCU': [oversized]}), \
                patch.object(config, 'DB_PATH', str(self.root / 'index.lance')):
            status = api_models.StatusResponse.model_validate(agent_api.status(), strict=True)
            categories = api_models.CategoriesResponse.model_validate(agent_api.list_categories(), strict=True)
        self.assertTrue(status.truncated)
        self.assertIsNone(status.health.vector_partitions)
        self.assertEqual(status.health.warnings[0].code, 'VECTOR_ROW_MISMATCH')
        self.assertIn('STATUS_TRUNCATED', [warning.code for warning in status.warnings])
        self.assertTrue(categories.truncated)
        self.assertEqual(categories.categories, ['MCU'])
        self.assertEqual(categories.subcategories, {})
        self.assertEqual(categories.warnings[0].code, 'SUBCATEGORIES_OMITTED')

    def test_source_scan_failure_keeps_index_status(self):
        files = [{"file": "guide.md", "kind": "md", "chunks": 2, "category": "docs"}]
        with patch("backend.agent_api.library.get_table", return_value=object()), \
             patch("backend.agent_api.library.files_index", return_value=files), \
             patch("backend.agent_api.library.index_health", return_value={"status": "ok"}), \
             patch("backend.library.os.walk", side_effect=PermissionError("private path")), \
             patch.object(config, "DB_PATH", str(self.root / "index.lance")):
            data = agent_api.status()
        self.assertEqual(data["source_status"], "unavailable")
        self.assertEqual((data["indexed_files"], data["chunks"]), (1, 2))
        self.assertEqual(data["indexed_by_kind"], {"pdf": 0, "md": 1})
        self.assertIsNone(data["source_files"])
        self.assertEqual(data["warnings"][0]["code"], "SOURCE_UNAVAILABLE")
        self.assertNotIn("private path", json.dumps(data))

    def test_page_image_native_transport_and_clip_validation(self):
        with fitz.open() as doc:
            page = doc.new_page(width=600, height=800)
            page.draw_rect(fitz.Rect(100, 100, 300, 400), color=(0, 0, 0))
            doc.save(self.root / "chart.pdf")
        result = self.client.get("/api/v2/render", params={"file": "chart.pdf", "page": 1,
                                                          "clip": "[0,0,0.5,0.5]", "max_size": 800})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.headers["content-type"], "image/jpeg")
        self.assertLessEqual(len(result.content), 2_000_000)
        async def run():
            async with Client(server.mcp) as client:
                return await client.call_tool("pdf_rag_render_page", {"file": "chart.pdf", "page": 1})
        result = asyncio.run(run())
        self.assertEqual([item.type for item in result.content], ["text", "image"])
        self.assertNotIn("base64", result.content[0].text)
        self.assertIsNone(result.structured_content)
        result = self.client.get("/api/v2/render", params={"file": "guide.md", "page": 1})
        self.assertEqual(result.json()["error"]["code"], "UNSUPPORTED_FORMAT")
    def test_binary_render_bypasses_gzip_but_json_still_compresses(self):
        from backend.main import SelectiveGZip
        app = FastAPI()

        @app.get("/api/v2/render")
        def image():
            return Response(b"\xff\xd8" + b"x" * 2000, media_type="image/jpeg")

        @app.get("/api/v2/status")
        def status():
            return {"text": "x" * 2000}

        with TestClient(SelectiveGZip(app)) as client:
            self.assertNotEqual(client.get("/api/v2/render").headers.get("content-encoding"), "gzip")
            self.assertEqual(client.get("/api/v2/status").headers.get("content-encoding"), "gzip")


if __name__ == "__main__":
    unittest.main()
