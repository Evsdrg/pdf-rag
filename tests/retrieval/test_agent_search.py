"""Grouped retrieval tests; original test cases and fixtures retained."""
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch
import pyarrow as pa
from backend import agent_api, agent_grep, agent_paging, config, ingest, library, retrieval, vecstore
from tests.fixtures import override_config, reset_retrieval_cache


# agent_search
# 空召回不等于通道故障;精确查找只合并确定性重复。

def row(text, uid="uid", page=0):
    return {"uid": uid, "file": "cat/QMC6309.pdf", "page": page, "text": text,
            "category": "cat", "model_no": "QMC6309", "c_id": "", "version": ""}


class DiagnosticsTest(unittest.TestCase):
    tearDown = reset_retrieval_cache

    def test_empty_degraded_result_still_has_notice(self):
        def fail(*args):
            args[-1].append("fts")
        diagnostics = {}
        with patch.object(retrieval, "_channel_fts", side_effect=fail), patch.object(retrieval, "_channel_substring"):
            result = retrieval.search(SimpleNamespace(version=1), "voltage", mode="fts", diagnostics=diagnostics)
        self.assertEqual(result, [])
        self.assertIn("全文", diagnostics["notice"])
        self.assertEqual(diagnostics["warnings"][0]["code"], "FTS")

    def test_successful_zero_vector_hits_is_not_degraded(self):
        part = MagicMock()
        part.schema.field.return_value.type.list_size = 3
        part.search.return_value.distance_type.return_value.limit.return_value.to_list.return_value = []
        degraded, diagnostics = [], {}
        with patch.object(library, "get_db", return_value=object()), \
             patch.object(vecstore, "select_partitions", return_value=[{"slug": "sample", "dim": 3}]), \
             patch.object(vecstore, "open_partition", return_value=part), \
             patch.object(vecstore, "has_vector_index", return_value=False), \
             patch.object(retrieval, "embed_query", return_value=[1, 2, 3]), \
             override_config(vector_coverage_min=0):
            retrieval._channel_vector(object(), "query", 20, None, None,
                                      retrieval._Candidates(60, 5), degraded, diagnostics)
        self.assertEqual(degraded, [])
        self.assertEqual(diagnostics["vector_partitions"], ["sample"])

    def test_structured_search_parameter_is_forwarded_and_reported(self):
        table = object()
        def fake_search(*args, **kwargs):
            kwargs["diagnostics"]["structured"] = {"enabled": True, "status": "used"}
            return []
        with patch.object(library, "get_table", return_value=table), \
             patch.object(library, "categories", return_value=[]), \
             patch.object(retrieval, "search", side_effect=fake_search) as search:
            result = agent_api.search("QMC6309", structured=True)
        self.assertTrue(search.call_args.kwargs["structured"])
        self.assertEqual(result["structured"]["status"], "used")

    def test_category_error_happens_before_model_call(self):
        with patch.object(library, "get_table", return_value=object()), \
             patch.object(library, "categories", return_value=["cat"]), \
             patch.object(retrieval, "search", side_effect=AssertionError("should not query")):
            result, _ = agent_api.invoke(agent_api.search, "query", category="missing")
        self.assertEqual(result["error"]["code"], "CATEGORY_NOT_FOUND")

    def test_identity_warning_not_a_probability_or_filter(self):
        identities, warnings = agent_api._identity("ZXQ999999 供电", [row("voltage")])
        self.assertEqual(identities[0]["status"], "unconfirmed")
        self.assertEqual(warnings[0]["code"], "MODEL_IDENTITY_UNCONFIRMED")
        self.assertEqual(agent_api._identity("I2C V1.2 100MHz", [row("text")]), ([], []))
        for query in ("SPI2 时序", "GPIO12 配置", "UART3 初始化", "ADC1 采样"):
            self.assertEqual(agent_api._identity(query, [row("text")]), ([], []))

    def test_cached_diagnostics_preserve_partitions(self):
        def add(table, query, limit, category, file, candidates, degraded, diagnostics):
            candidates.add(row("supply voltage"), 0)
            diagnostics["vector_partitions"] = ["part"]
        with patch.object(retrieval, "_channel_vector", side_effect=add), \
             override_config(query_cache_ttl=600, query_cache_size=10):
            first, second = {}, {}
            table = SimpleNamespace(version=1)
            retrieval.search(table, "voltage", mode="vector", rerank=False, diagnostics=first)
            retrieval.search(table, "voltage", mode="vector", rerank=False, diagnostics=second)
        self.assertTrue(second["cached"])
        self.assertEqual(first["vector_partitions"], second["vector_partitions"])
        self.assertEqual(second["warnings"], [])

    def test_timings_are_request_local_and_have_no_query_content(self):
        def add(table, query, limit, category, file, candidates, degraded):
            candidates.add(row("supply voltage"), 0)
        with patch.object(retrieval, "_channel_fts", side_effect=add), \
             patch.object(retrieval, "_channel_substring"), \
             override_config(query_cache_ttl=600, query_cache_size=10):
            first, second = {}, {}
            table = SimpleNamespace(version=1)
            retrieval.search(table, "voltage", mode="fts", rerank=False, diagnostics=first)
            retrieval.search(table, "voltage", mode="fts", rerank=False, diagnostics=second)
        self.assertFalse(first["cached"])
        self.assertTrue(second["cached"])
        self.assertIn("total", first["timings_ms"])
        self.assertIn("result_cache_lookup", second["timings_ms"])
        self.assertNotIn("fts", second["timings_ms"])
        self.assertEqual(second["upstream"], {
            "embedding_cache_hits": 0, "embedding_cache_misses": 0})
        self.assertNotIn("voltage", repr(first["timings_ms"]))
        self.assertNotIn("voltage", repr(first["upstream"]))

    def test_local_embedding_service_without_key_has_no_empty_authorization_header(self):
        for key in ('', '  ', 'test'):
            with self.subTest(key=key), patch.object(config, 'EMBED_API_KEY', key), \
                    patch.object(retrieval, '_client') as client, ingest._new_client() as writer:
                client.return_value.post.return_value.status_code = 200
                retrieval._post_retry('http://localhost/v1/embeddings', {})
                headers = client.return_value.post.call_args.kwargs['headers']
                expected = 'Bearer test' if key.strip() else None
                self.assertEqual(headers.get('Authorization'), expected)
                self.assertEqual(writer.headers.get('Authorization'), expected)

    def test_upstream_metrics_count_actual_calls_and_retries(self):
        class FakeResponse:
            def __init__(self, status_code=200):
                self.status_code = status_code
                self.text = "temporary rate limit" if status_code == 429 else ""

            def raise_for_status(self):
                return None

            def json(self):
                return {"data": [{"embedding": [0.25] * 768}]}

        class FakeClient:
            def __init__(self):
                self.calls = 0

            def post(self, *args, **kwargs):
                self.calls += 1
                return FakeResponse(429 if self.calls == 1 else 200)

        fake_client = FakeClient()

        def add(table, query, limit, category, file, candidates, degraded, diagnostics):
            retrieval.embed_query(query)
            candidates.add(row("supply voltage"), 0)

        with patch.object(retrieval, "_client", return_value=fake_client), \
             patch("backend.retrieval.time.sleep") as sleep, \
             patch.object(retrieval, "_channel_vector", side_effect=add), \
             override_config(embed_cache_size=0, query_cache_ttl=0, retry_attempts=2,
                             retry_base_delay=0.25):
            diagnostics = {}
            retrieval.search(SimpleNamespace(version=1), "voltage", mode="vector",
                             rerank=False, diagnostics=diagnostics)
        self.assertEqual(fake_client.calls, 2)
        self.assertEqual(sleep.call_args_list[0].args, (0.25,))
        self.assertEqual(diagnostics["upstream"]["embeddings"]["calls"], 1)
        self.assertEqual(diagnostics["upstream"]["embeddings"]["attempts"], 2)
        self.assertEqual(diagnostics["upstream"]["embeddings"]["retries"], 1)
        self.assertGreaterEqual(diagnostics["upstream"]["embeddings"]["elapsed_ms"], 0)
        self.assertLessEqual(diagnostics["upstream"]["embeddings"]["elapsed_ms"],
                             diagnostics["timings_ms"]["vector"])
        self.assertEqual(diagnostics["upstream"]["embedding_cache_hits"], 0)
        self.assertEqual(diagnostics["upstream"]["embedding_cache_misses"], 1)


class GrepTest(unittest.TestCase):
    def run_grep(self, rows, **kwargs):
        table = SimpleNamespace(version=1)
        with patch.object(library, "scan_arrow", return_value=pa.Table.from_pylist(rows)):
            return agent_grep.grep(table, "VDD", "", "", kwargs.get("max_hits", 20),
                                   kwargs.get("context", 60), True, kwargs.get("cursor", ""))

    def test_exact_table_duplicate_is_collapsed_but_conditions_remain(self):
        rows = [row("VDD 2.5 V", "a"), row("| VDD | 2.5 V |", "b"),
                row("VDD 3.3 V at 25 C", "c")]
        result = self.run_grep(rows)
        self.assertEqual(result["count"], 1)
        self.assertEqual(len(result["results"][0]["contexts"]), 2)
        self.assertEqual(result["results"][0]["indexed_matches"], 3)
        self.assertNotIn("matches_in_page", result["results"][0])

    def test_unmatched_rows_do_not_create_empty_page_hits(self):
        result = self.run_grep([row("unrelated text", "a"), row("VDD 3.3 V", "b", 1)])
        self.assertEqual(result["count"], 1)
        self.assertEqual(result["results"][0]["page"], 2)

    def test_case_and_symbol_differences_are_not_duplicates(self):
        result = self.run_grep([row("VDD 1 mA", "a"), row("VDD 1 MA", "b")])
        self.assertEqual(len(result["results"][0]["contexts"]), 2)

    def test_unicode_regex_and_explicit_separator_class(self):
        table = SimpleNamespace(version=1)
        for pattern, text in ((r"\w+", "电压"), (r"VDD[ _]APC", "VDD APC"), (r"VDD[_ ]APC", "VDD_APC")):
            with patch.object(library, "scan_arrow", return_value=pa.Table.from_pylist([row(text)])):
                result = agent_grep.grep(table, pattern, "", "", 20, 60, True, "")
            self.assertEqual(result["count"], 1)

    def test_multiple_matches_and_page_cursor(self):
        rows = [row("VDD one VDD two", "a"), row("VDD three", "b", 1)]
        first = self.run_grep(rows, max_hits=1, context=3)
        self.assertTrue(first["next_cursor"])
        second = self.run_grep(rows, max_hits=1, context=3, cursor=first["next_cursor"])
        self.assertEqual(second["results"][0]["page"], 2)

    def test_overlapping_windows_merge_but_distant_matches_remain(self):
        rows = [row("VDDIO low VIL; VDDIO high VIH" + "x" * 200 + "VDDIO supply")]
        result = self.run_grep(rows, context=20)
        contexts = result["results"][0]["contexts"]
        self.assertEqual(len(contexts), 2)
        self.assertIn("low VIL", contexts[0]["context"])
        self.assertIn("high VIH", contexts[0]["context"])
        self.assertEqual(contexts[1]["match"], "VDD")
        self.assertFalse(result["results"][0]["contexts_truncated"])

    def test_context_cap_reports_only_omitted_windows(self):
        rows = [row(" ".join(f"VDD parameter{i}" for i in range(8)))]
        result = self.run_grep(rows, context=2)
        item = result["results"][0]
        self.assertEqual(len(item["contexts"]), 5)
        self.assertEqual(item["omitted_contexts"], 3)
        self.assertTrue(item["contexts_truncated"])

    def test_duplicate_after_cap_is_not_counted_as_another_omission(self):
        texts = ["VDD alpha", "VDD beta", "VDD gamma", "VDD delta", "VDD epsilon", "VDD zeta"]
        rows = [row(text, f"chunk{i}") for i, text in enumerate(texts)]
        rows.append(row(texts[0], "duplicate-of-first"))
        result = self.run_grep(rows, context=2)
        item = result["results"][0]
        self.assertEqual(len(item["contexts"]), 5)
        self.assertEqual(item["omitted_contexts"], 1)
        self.assertNotIn("seen", item)


class GrepScopeAndCacheTest(unittest.TestCase):
    def setUp(self):
        agent_grep.clear_cache()
        self.addCleanup(agent_grep.clear_cache)
        self.table = SimpleNamespace(version=1)
        self.identity = self.enterContext(patch.object(library, "table_identity", return_value="db1"))
        self.scan = self.enterContext(patch.object(library, "scan_arrow"))
        self.scan.return_value = pa.Table.from_pylist([
            dict(row(f"VDD {i}", str(i), i), md5="a" * 32) for i in (2, 0, 3, 1)])

    def grep(self, pattern="VDD", *, category="", file="", max_hits=1, context=60,
             flex_separator=True, cursor="", **kwargs):
        return agent_grep.grep(self.table, pattern, category, file, max_hits, context,
                               flex_separator, cursor, **kwargs)

    def assert_error(self, code, **kwargs):
        with self.assertRaises(library.LibraryError) as caught:
            self.grep(**kwargs)
        self.assertEqual(caught.exception.code, code)

    def test_modes_escape_symbols_and_only_regex_respects_flex_switch(self):
        pattern = r"VDD_A+(1)[x].\d"
        texts = [pattern, pattern.replace("_", " \t__"), pattern.lower(), "VDD_A1xZ9"]
        self.scan.return_value = pa.Table.from_pylist([row(text, page=i) for i, text in enumerate(texts)])
        literal = self.grep(pattern, match_mode="literal")
        self.assertEqual((literal["match_mode"], literal["flex_separator"], literal["total"]),
                         ("literal", False, 1))
        symbol = self.grep(pattern.replace("_", " "), match_mode="symbol", flex_separator=False, max_hits=10)
        self.assertTrue(symbol["flex_separator"])
        self.assertEqual([item["contexts"][0]["match"] for item in symbol["results"]], texts[:2])
        self.assertEqual(self.grep(r"VDD_A\+", flex_separator=False)["total"], 1)
        self.assertEqual(self.grep(r"VDD_A\+")["total"], 2)
        self.assertEqual(self.grep("[", match_mode="literal")["total"], 3)
        self.assert_error("INVALID_ARGUMENT", pattern="[")
        self.assert_error("INVALID_ARGUMENT", match_mode="other")

    def test_files_scope_pushdown_arrow_intersection_and_digest(self):
        target = "cat/sub/O'X_1%.pdf"
        paths = [target, "cat/sub/O'X_1%.pdf.bak", "cat/sub/O'X-1%.pdf", "cat/sub2/O'X_1%.pdf"]
        self.scan.return_value = pa.Table.from_pylist([
            dict(row("VDD"), file=path, md5=str(i) * 32) for i, path in enumerate(paths)])
        self.assertEqual(self.grep(files=[])["total"], 0)
        self.scan.assert_not_called()
        result = self.grep(category="cat\\sub/", file="_1%", files=[
            target.replace("/", "\\"), target, paths[2], paths[3]])
        self.assertEqual(result["total"], 1)
        self.assertEqual(result["results"][0]["file"], target)
        self.assertEqual(result["results"][0]["index_md5"], "0" * 32)
        self.assertIn("md5", self.scan.call_args.args[1])
        where = self.scan.call_args.kwargs["where"]
        self.assertIn("file LIKE 'cat/sub/%'", where)
        self.assertIn(r"file LIKE '%\_1\%%'", where)
        self.assertIn("file IN (", where)
        self.assertEqual(where.count("'cat/sub/O''X_1%.pdf'"), 1)
        self.assertEqual(self.grep(files=None)["total"], 4)

    def test_paging_reuses_only_an_equivalent_scope_and_returns_fresh_items(self):
        files = ["cat/QMC6309.pdf", "cat/other.pdf"]
        with patch.object(agent_grep, "_windows", wraps=agent_grep._windows) as windows:
            first = self.grep(files=files)
            self.assertEqual(windows.call_count, 1)
        first["results"][0]["contexts"][0]["context"] = "mutated"
        cursor = first["next_cursor"]
        self.table = SimpleNamespace(version=1)  # 同清单不同句柄
        second = self.grep(files=[files[1], "cat\\QMC6309.pdf", files[1]], cursor=cursor, max_hits=2)
        self.assertEqual([item["page"] for item in second["results"]], [2, 3])
        self.assertEqual(self.grep(files=files)["results"][0]["contexts"][0]["context"], "VDD 0")
        self.scan.assert_called_once()
        for change in ({"files": None}, {"files": []}, {"files": files[:1]},
                       {"match_mode": "symbol"}, {"context": 3}, {"flex_separator": False}):
            self.assert_error("INVALID_CURSOR", cursor=cursor, **{"files": files, **change})
        self.assert_error("INVALID_CURSOR", files=files, cursor="malformed")

    def test_table_replacement_and_version_advance_invalidate_cursor(self):
        cursor = self.grep()["next_cursor"]
        self.identity.return_value = "db2"
        self.assert_error("STALE_CURSOR", cursor=cursor)
        cursor = self.grep()["next_cursor"]
        self.table.version += 1
        self.assert_error("STALE_CURSOR", cursor=cursor)
        self.assertEqual(self.scan.call_count, 3)

    def test_no_identity_means_rescan_and_hit_counts_still_validate_cursor(self):
        self.identity.return_value = None
        cursor = self.grep()["next_cursor"]
        self.assertEqual(self.grep(cursor=cursor)["results"][0]["page"], 2)
        self.scan.return_value = pa.Table.from_pylist([row("VDD VDD", page=i) for i in range(4)])
        self.assert_error("STALE_CURSOR", cursor=cursor)
        self.assertEqual(self.scan.call_count, 3)

    def test_cache_expiry_eviction_and_oversize_rebuild_without_truncation(self):
        with patch.object(agent_grep, "_CACHE_ENTRIES", 1), \
             patch.object(agent_grep.time, "monotonic", return_value=1) as clock:
            cursor = self.grep()["next_cursor"]
            clock.return_value += agent_grep._CACHE_TTL + 1
            self.assertEqual(self.grep(cursor=cursor)["total"], 4)
            self.grep(pattern="DD")
            self.grep(cursor=cursor)
            self.assertEqual(self.scan.call_count, 4)
        agent_grep.clear_cache()
        with patch.object(agent_grep, "_CACHE_BYTES", 1):
            first = self.grep()
            rest = self.grep(cursor=first["next_cursor"], max_hits=10)
            self.assertEqual([r["page"] for r in rest["results"]], [2, 3, 4])
            self.assertEqual(self.scan.call_count, 6)

    def test_byte_budget_keeps_overlarge_later_page_out_of_first_response(self):
        self.scan.return_value = pa.Table.from_pylist([
            row("VDD" + "\u0001" * 6000, page=1), row("VDD", page=0)])
        first = self.grep(pattern="VDD.*", max_hits=10)
        self.assertEqual((first["count"], first["total"]), (1, 2))
        self.assertLessEqual(agent_paging.json_size(first), agent_paging.MAX_RESPONSE_BYTES)
        self.assert_error("ITEM_TOO_LARGE", pattern="VDD.*", cursor=first["next_cursor"])
        self.scan.assert_called_once()

    def test_interleaved_rows_preserve_chunk_order_and_exact_omissions(self):
        texts = [f"VDD {i}" for i in range(7)] + ["VDD 6", "VDD 0"]
        rows = [row(text, str(i)) for i, text in enumerate(texts)]
        rows.insert(1, row("VDD" * 3000, "later", page=1))
        self.scan.return_value = pa.Table.from_pylist(rows)
        first, second = self.grep(context=2, max_hits=10)["results"]
        with patch.object(agent_grep, "_PAGE_SEEN_BYTES", 1):
            self.assertEqual(self.grep(context=2, max_hits=10)["results"], [first, second])
        self.assertEqual([c["chunk_id"] for c in first["contexts"]], [str(i) for i in range(5)])
        self.assertEqual((first["indexed_matches"], first["omitted_contexts"]), (9, 2))
        self.assertEqual((second["indexed_matches"], len(second["contexts"])), (3000, 1))
        self.assertEqual(second["contexts"][0]["end_offset"], 9000)


# retrieval_optimizations
# 检索质量、并发召回、grep 下推与入库去碎片化的回归测试。

class GrepPushdownTest(unittest.TestCase):
    def test_grep_pushes_down_where_clause_and_keeps_literal_underscore(self):
        rows = [
            {"uid": "u1", "file": "01_sensor/BH1750FVI_TR.pdf", "page": 0,
             "category": "01_sensor", "model_no": "BH1750", "text": "VDD 3.3V"},
            {"uid": "u2", "file": "01_sensor/BH1750FVI-TR.pdf", "page": 0,
             "category": "01_sensor", "model_no": "BH1750", "text": "VDD 3.3V"},
        ]
        seen_where = []

        def fake_scan(table, columns, where=None):
            seen_where.append(where)
            return pa.Table.from_pylist(rows)

        with patch.object(library, "scan_arrow", side_effect=fake_scan):
            res = agent_grep.grep(SimpleNamespace(version=1), "VDD", "01_sensor",
                                  "BH1750FVI_TR", 20, 60, True, "")
        self.assertEqual(len(seen_where), 1)
        self.assertIn("category = '01_sensor'", seen_where[0])
        self.assertIn(r"BH1750FVI\_TR", seen_where[0])
        self.assertEqual(res["count"], 1)
        self.assertEqual(res["results"][0]["file"], "01_sensor/BH1750FVI_TR.pdf")


if __name__ == "__main__":
    unittest.main()
