"""检索质量、并发召回、grep 下推与入库去碎片化的回归测试。"""
import shutil
import tempfile
import threading
import time
import unittest
from concurrent.futures import Future as _Future, ThreadPoolExecutor
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import lancedb
import pyarrow as pa

from backend import agent_api, agent_grep, entity, ingest, library, retrieval, search_cache, vecstore
from tests.support import override_config


class DefaultEvidenceRerankTest(unittest.TestCase):
    def tearDown(self):
        retrieval.reset_cache()

    def test_default_rerank_uses_cross_chunk_table_window_without_structured_fields(self):
        header_chunk = {
            "uid": "u-head", "file": "cat/QMC6309.pdf", "page": 4, "category": "cat",
            "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
            "text": "QMC6309 Datasheet\nOverview of magnetic sensor features.",
        }
        table_chunk = {
            "uid": "u-tbl", "file": "cat/QMC6309.pdf", "page": 4, "category": "cat",
            "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
            "text": (
                "| Parameter | Min | Typ | Max | Unit |\n"
                "| --- | --- | --- | --- | --- |\n"
                + "| Filler | 0 | 0 | 0 | V |\n" * 12
                + "| Supply Voltage | 2.5 | 3.3 | 3.6 | V |\n"
                + "| Tail | 0 | 0 | 0 | V |\n" * 6
            ),
        }

        def fake_fts(table, query, limit, category, file, cands, degraded):
            cands.add(header_chunk, 0)  # 代表块是页首概述
            cands.add(table_chunk, 5)   # 真正参数表在同页第二块

        seen_docs = []

        def fake_reranker(query, docs):
            seen_docs.extend(docs)
            return [0.95] * len(docs)

        with patch.object(retrieval, "_channel_fts", side_effect=fake_fts), \
             patch.object(retrieval, "_channel_substring"), \
             patch.object(retrieval, "_call_reranker", side_effect=fake_reranker), \
             override_config(query_cache_ttl=0, rerank_on_window=True, rerank_meta=False, snippet_width=240):
            hits = retrieval.search(SimpleNamespace(version=1), "Supply Voltage",
                                    mode="fts", rerank=True, structured=False)

        self.assertEqual(len(hits), 1)
        self.assertEqual(len(seen_docs), 1)
        # 默认重排应看到跨块的参数表窗口与回补表头
        self.assertIn("Supply Voltage", seen_docs[0])
        self.assertIn("| Parameter | Min | Typ | Max | Unit |", seen_docs[0])
        self.assertEqual(hits[0]["snippet"], seen_docs[0])
        # 默认模式不附带 structured 专属字段
        self.assertNotIn("evidence_refs", hits[0])
        self.assertNotIn("structured_facts", hits[0])


class SubstringRankDecayTest(unittest.TestCase):
    def test_substring_channel_decays_score_by_rank(self):
        rows = [
            {"uid": "u0", "file": "a.pdf", "page": 0, "category": "c", "model_no": "QMC6309",
             "c_id": "", "version": "", "md5": "m", "text": "QMC6309 supply voltage 3.3V"},
            {"uid": "u1", "file": "a.pdf", "page": 1, "category": "c", "model_no": "QMC6309",
             "c_id": "", "version": "", "md5": "m", "text": "QMC6309 packaging notes"},
        ]
        cands = retrieval._Candidates(rrf_k=60, bonus_rank=5)
        with patch.object(retrieval, "_substring_recall", return_value=rows), \
             override_config(rrf_k=60, substring_bonus_rank=5):
            retrieval._channel_substring(object(), "QMC6309 voltage", 10, None, None, cands, [])
        self.assertAlmostEqual(cands.scores[("a.pdf", 0)], 1.0 / 65.0)
        self.assertAlmostEqual(cands.scores[("a.pdf", 1)], 1.0 / 66.0)
        self.assertGreater(cands.scores[("a.pdf", 0)], cands.scores[("a.pdf", 1)])


class ParallelMixedRecallTest(unittest.TestCase):
    def tearDown(self):
        retrieval.reset_cache()

    def test_mixed_mode_runs_vector_in_parallel_and_preserves_context_metrics(self):
        fts_started = threading.Event()
        vec_started = threading.Event()
        both_overlapped = False

        def fake_fts(table, query, limit, category, file, cands, degraded):
            nonlocal both_overlapped
            fts_started.set()
            if vec_started.wait(timeout=1.0):
                both_overlapped = True
            cands.add({"uid": "f1", "file": "a.pdf", "page": 0, "category": "c",
                       "model_no": "M1", "c_id": "", "version": "", "md5": "m",
                       "text": "Supply voltage 3.3V"}, 0)

        def fake_vec(table, query, limit, category, file, cands, degraded, diag):
            vec_started.set()
            fts_started.wait(timeout=1.0)
            retrieval.embed_query(query)
            diag["vector_partitions"] = ["p1"]
            cands.add({"uid": "v1", "file": "b.pdf", "page": 1, "category": "c",
                       "model_no": "M2", "c_id": "", "version": "", "md5": "m2",
                       "text": "Operating voltage 1.8V"}, 0)

        class FakeResp:
            def json(self):
                return {"data": [{"embedding": [0.1] * 4}]}

        diag = {}
        with patch.object(retrieval, "_channel_fts", side_effect=fake_fts), \
             patch.object(retrieval, "_channel_substring"), \
             patch.object(retrieval, "_channel_vector", side_effect=fake_vec), \
             patch.object(retrieval, "_post_retry", return_value=FakeResp()), \
             override_config(query_cache_ttl=0, embed_cache_size=8, embed_dimensions=4):
            hits = retrieval.search(SimpleNamespace(version=1), "voltage", mode="mixed",
                                    rerank=False, diagnostics=diag)

        self.assertTrue(both_overlapped, "mixed 模式下向量通道应与本地 FTS 并发执行")
        self.assertEqual({h["file"] for h in hits}, {"a.pdf", "b.pdf"})
        self.assertEqual(diag["vector_partitions"], ["p1"])
        self.assertEqual(diag["upstream"]["embedding_cache_misses"], 1)

    def test_embed_query_normalizes_whitespace_for_cache(self):
        calls = []

        class FakeResp:
            def json(self):
                return {"data": [{"embedding": [0.2] * 4}]}

        def fake_post(url, payload):
            calls.append(payload["input"][0])
            return FakeResp()

        with patch.object(retrieval, "_post_retry", side_effect=fake_post), \
             override_config(embed_cache_size=8, embed_dimensions=4):
            v1 = retrieval.embed_query("  QMC6309   供电电压 ")
            v2 = retrieval.embed_query("QMC6309 供电电压")
        self.assertEqual(v1, v2)
        self.assertEqual(calls, ["QMC6309 供电电压"])


class VectorIndexCacheTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.db = lancedb.connect(self.dir)
        vecstore.reset_index_cache()

    def tearDown(self):
        vecstore.reset_index_cache()
        shutil.rmtree(self.dir, ignore_errors=True)

    def test_has_vector_index_caches_per_table_version(self):
        part = vecstore.ensure_partition(self.db, "s", 4)
        part.add([{"uid": f"u{i}", "file": "a.pdf", "page": i, "category": "c",
                   "md5": "m", "vector": [float(i + 1), 1.0, 2.0, 3.0]} for i in range(10)])
        with patch.object(part, "list_indices", wraps=part.list_indices) as spy:
            self.assertFalse(vecstore.has_vector_index(part))
            self.assertFalse(vecstore.has_vector_index(part))
            self.assertEqual(spy.call_count, 1)
        # 写入新行推进版本后应重新检查
        part.add([{"uid": "u99", "file": "a.pdf", "page": 99, "category": "c",
                   "md5": "m", "vector": [9.0, 1.0, 2.0, 3.0]}])
        with patch.object(part, "list_indices", wraps=part.list_indices) as spy:
            self.assertFalse(vecstore.has_vector_index(part))
            self.assertEqual(spy.call_count, 1)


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


class IngestBatchingAndCompactTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.db = lancedb.connect(self.dir)

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def test_index_phase_batches_new_files_without_per_file_versions(self):
        extracted = [
            (f"cat/f{i}.pdf", f"/fake/f{i}.pdf", f"md5_{i}",
             {"category": "cat", "model_no": f"M{i}", "c_id": "", "version": "", "title": f"T{i}"},
             [(f"M{i} VDD 3.3V page {p}", p) for p in range(3)])
            for i in range(6)
        ]

        def fake_embed_file(rel, chunks, n_batches):
            n_batches[0] += 1
            return [{"text": text, "page": page, "vector": [0.1, 0.2, 0.3, 0.4]}
                    for text, page in chunks]

        state = {"errors": [], "skipped": []}
        with patch.object(ingest, "embed_file", side_effect=fake_embed_file), \
             patch.object(ingest, "write_state"), \
             override_config(embed_dimensions=4, embed_workers=2):
            table, n_chunks = ingest._index_phase(self.db, None, extracted, state, time.time(), [0],
                                                  known_files=set())

        self.assertEqual(n_chunks, 18)
        self.assertEqual(table.count_rows(), 18)
        # 6 个新文件合并为 1 次 create_table 写入,而不是逐文件 delete+add 产生 12 个版本
        self.assertEqual(table.version, 1)

        # 覆盖其中 2 个已有文件 + 新增 1 个文件:只应删这 2 个旧文件并批量写入
        update_extracted = [
            ("cat/f0.pdf", "/fake/f0.pdf", "md5_0_new",
             {"category": "cat", "model_no": "M0", "c_id": "", "version": "", "title": "T0"},
             [("M0 updated 5.0V", 0)]),
            ("cat/f6.pdf", "/fake/f6.pdf", "md5_6",
             {"category": "cat", "model_no": "M6", "c_id": "", "version": "", "title": "T6"},
             [("M6 new 1.8V", 0)]),
        ]
        with patch.object(ingest, "embed_file", side_effect=fake_embed_file), \
             patch.object(ingest, "write_state"), \
             override_config(embed_dimensions=4, embed_workers=2):
            table, n_chunks2 = ingest._index_phase(self.db, table, update_extracted, state,
                                                   time.time(), [0],
                                                   known_files={f"cat/f{i}.pdf" for i in range(6)})
        self.assertEqual(n_chunks2, 2)
        # 原 18 块 - f0 的 3 块 + f0 新 1 块 + f6 新 1 块 = 17 块
        self.assertEqual(table.count_rows(), 17)
        # 1 次 batch delete + 1 次 batch add → 版本仅前进 2
        self.assertEqual(table.version, 3)

        # 自动整理保持 FTS 和行数完好，近期读者仍可用原版本重开。
        ingest.ensure_fts_index(table)
        ingest._auto_optimize([("chunks", table)])
        reader = self.db.open_table("chunks")
        reader.checkout(1)
        self.assertEqual(reader.count_rows(), 18)
        self.assertEqual(table.count_rows(), 17)
        self.assertTrue(table.search("updated", query_type="fts").limit(5).to_list())


class FileScopedRerankPoolTest(unittest.TestCase):
    def tearDown(self):
        retrieval.reset_cache()

    def test_file_filter_caps_rerank_pool_to_reduce_upstream_payload(self):
        rows = [
            {"uid": f"u{i}", "file": "cat/QMC6309.pdf", "page": i, "category": "cat",
             "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
             "text": f"QMC6309 page {i} supply voltage 3.3V"}
            for i in range(50)
        ]

        def fake_fts(table, query, limit, category, file, cands, degraded, files=None):
            for i, row in enumerate(rows):
                cands.add(row, i)

        rerank_counts = []

        def fake_reranker(query, docs):
            rerank_counts.append(len(docs))
            return [0.5] * len(docs)

        with patch.object(retrieval, "_channel_fts", side_effect=fake_fts), \
             patch.object(retrieval, "_channel_substring"), \
             patch.object(retrieval, "_call_reranker", side_effect=fake_reranker), \
             override_config(query_cache_ttl=0, rerank_pool_floor=64, rerank_pool_mult=8):
            retrieval.search(SimpleNamespace(version=1), "Supply Voltage",
                             file="QMC6309", top_k=5, mode="fts", rerank=True)
            retrieval.search(SimpleNamespace(version=1), "Supply Voltage",
                             file=None, top_k=5, mode="fts", rerank=True)
            retrieval.search(SimpleNamespace(version=1), "Supply Voltage",
                             files=["cat/QMC6309.pdf"], top_k=5, mode="fts", rerank=True)

        self.assertEqual(rerank_counts, [24, 50, 24])


class ExactFileSetFilterTest(unittest.TestCase):
    def tearDown(self):
        retrieval.reset_cache()

    def test_file_sets_normalize_slashes_and_key_the_exact_set(self):
        self.assertEqual(retrieval._normalize_files(["cat\\B.pdf", "cat/A.pdf", "cat/A.pdf"]),
                         ("cat/A.pdf", "cat/B.pdf"))

        class Table:
            version = 1

        common = dict(query="voltage", category=None, top_k=5, mode="fts", rerank=False,
                      file=None, max_per_doc=0)
        first = retrieval._cache_key(Table, files=["cat\\A.pdf", "cat/B.pdf"], **common)
        same = retrieval._cache_key(Table, files=["cat/B.pdf", "cat/A.pdf"], **common)
        other = retrieval._cache_key(Table, files=["cat/A.pdf"], **common)
        self.assertEqual(first, same)
        self.assertNotEqual(first, other)

    def test_exact_substring_scan_projects_only_selected_paths(self):
        rows = [
            {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
             "model_no": "QMC6309", "c_id": "", "version": "", "title": "",
             "md5": "m1", "text": "QMC6309 supply voltage 3.3V"},
            {"uid": "u2", "file": "cat/QMC6309-extra.pdf", "page": 0, "category": "cat",
             "model_no": "QMC6309", "c_id": "", "version": "", "title": "",
             "md5": "m2", "text": "QMC6309 supply voltage 3.3V"},
        ]
        table = SimpleNamespace(version=1, to_arrow=lambda: self.fail("wide projection was materialized"))
        scans = []

        def fake_scan(scanned_table, columns, where=None):
            scans.append((columns, where))
            # Deliberately return an out-of-scope row to exercise the exact Python fallback.
            return pa.Table.from_pylist(rows)

        with patch.object(library, "scan_arrow", side_effect=fake_scan):
            found = retrieval._substring_recall(
                table, "QMC6309", 10, query="QMC6309 supply voltage",
                files=["cat\\QMC6309.pdf"])

        self.assertEqual([row["file"] for row in found], ["cat/QMC6309.pdf"])
        self.assertEqual(len(scans), 1)
        self.assertEqual(scans[0][0], retrieval._PROJ_COLS)
        self.assertIn("file IN ('cat/QMC6309.pdf')", scans[0][1])

    def test_public_results_equal_the_selected_file_subset(self):
        rows = [
            {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
             "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
             "text": "QMC6309 supply voltage 3.3V"},
            {"uid": "u2", "file": "cat/QMC6309-extra.pdf", "page": 0, "category": "cat",
             "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m2",
             "text": "QMC6309 supply voltage 3.3V"},
        ]

        def fake_recall(table, query, limit, category, file, mode, structured, cands,
                        degraded, diag, timings, *, lexical, files=None):
            for rank, row in enumerate(rows):
                if retrieval._accepts(row, category, file, files):
                    cands.add(row, rank)

        table = SimpleNamespace(version=10)
        with patch.object(retrieval, "_recall_channels", side_effect=fake_recall), \
             override_config(query_cache_ttl=0):
            all_hits = retrieval.search(table, "QMC6309 supply voltage", mode="fts", rerank=False)
            selected_hits = retrieval.search(
                table, "QMC6309 supply voltage", mode="fts", rerank=False,
                files=["cat\\QMC6309.pdf"])

        self.assertEqual(selected_hits, [hit for hit in all_hits if hit["file"] == "cat/QMC6309.pdf"])
        self.assertEqual({hit["file"] for hit in selected_hits}, {"cat/QMC6309.pdf"})

    def test_fts_channel_applies_exact_path_filter_and_fallback(self):
        rows = [
            {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
             "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
             "text": "QMC6309 supply voltage"},
            {"uid": "u2", "file": "cat/QMC6309.pdf.backup", "page": 0, "category": "cat",
             "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m2",
             "text": "QMC6309 supply voltage"},
        ]
        where_clauses = []

        class Query:
            def where(self, clause):
                where_clauses.append(clause)
                return self

            def limit(self, count):
                return self

            def to_list(self):
                return rows

        class Table:
            def search(self, *args, **kwargs):
                return Query()

        cands = retrieval._Candidates(60, 5)
        retrieval._channel_fts(Table(), "voltage", 10, None, None, cands, [],
                              files=["cat/QMC6309.pdf"])

        self.assertEqual(set(cands.rows), {("cat/QMC6309.pdf", 0)})
        self.assertIn("file IN ('cat/QMC6309.pdf')", where_clauses[0])

    def test_vector_partition_applies_exact_path_filter_and_fallback(self):
        rows = [
            {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat", "md5": "m1"},
            {"uid": "u2", "file": "cat/QMC6309.pdf.backup", "page": 0, "category": "cat", "md5": "m2"},
        ]
        where_clauses = []

        class Query:
            def distance_type(self, metric):
                return self

            def where(self, clause):
                where_clauses.append(clause)
                return self

            def limit(self, count):
                return self

            def to_list(self):
                return rows

        class Part:
            schema = SimpleNamespace(field=lambda name: SimpleNamespace(
                type=SimpleNamespace(list_size=4)))

            def search(self, vector, query_type):
                return Query()

        part = Part()
        table = SimpleNamespace(version=1)
        cands = retrieval._Candidates(60, 5)
        with patch.object(retrieval, "embed_query", return_value=[0.1] * 4), \
             patch.object(vecstore, "has_vector_index", return_value=False), \
             patch.object(vecstore, "select_partitions", return_value=[{"slug": "s"}]), \
             patch.object(vecstore, "open_partition", return_value=part), \
             patch.object(library, "get_db", return_value=object()), \
             patch.object(retrieval, "_hydrate", return_value={"u1": {
                 "uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
                 "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
                 "text": "QMC6309 voltage"}}), \
             patch.object(retrieval, "_check_partition_coverage"):
            retrieval._channel_vector(table, "voltage", 10, None, None, cands, [],
                                      files=["cat/QMC6309.pdf"])

        self.assertEqual(set(cands.rows), {("cat/QMC6309.pdf", 0)})
        self.assertIn("file IN ('cat/QMC6309.pdf')", where_clauses[0])

    def test_entity_recall_uses_exact_path_set(self):
        rows = [
            {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
             "model_no": "QMC6309", "text": "I2C address 0x6A"},
            {"uid": "u2", "file": "cat/QMC6309.pdf.backup", "page": 0, "category": "cat",
             "model_no": "QMC6309", "text": "I2C address 0x6B"},
        ]
        table = SimpleNamespace(version=91, count_rows=lambda: len(rows))
        with patch.object(entity, "_batches",
                          side_effect=lambda _: pa.Table.from_pylist(rows).to_batches()):
            found = entity.search(table, "I2C address", files=["cat/QMC6309.pdf"])

        self.assertEqual(found.ordered_uids, ("u1",))

    def test_structured_channel_forwards_exact_paths_to_entity_recall(self):
        row = {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
               "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
               "text": "QMC6309 I2C address"}
        result = entity.EntitySearch((), (), (), "empty")
        cands = retrieval._Candidates(60, 5)
        with patch.object(retrieval, "_balance_models", return_value=[]), \
             patch.object(entity, "search", return_value=result) as spy:
            retrieval._channel_structured(SimpleNamespace(version=1), "QMC6309 I2C", 10,
                                         None, None, cands, [], files=["cat/QMC6309.pdf"])
        self.assertEqual(spy.call_args.kwargs["files"], ("cat/QMC6309.pdf",))


def _tracking_future_type(waiters: threading.Event, expected: int = 7):
    lock = threading.Lock()
    joined = [0]

    class TrackingFuture(_Future):
        def result(self, timeout=None):
            with lock:
                joined[0] += 1
                if joined[0] >= expected:
                    waiters.set()
            return super().result(timeout)

    return TrackingFuture


class SingleFlightTest(unittest.TestCase):
    def setUp(self):
        retrieval.reset_cache()

    def tearDown(self):
        retrieval.reset_cache()

    @staticmethod
    def _launch_eight(fn):
        barrier = threading.Barrier(8)

        def run():
            barrier.wait(timeout=3)
            return fn()

        with ThreadPoolExecutor(max_workers=8) as pool:
            futures = [pool.submit(run) for _ in range(8)]
            return [future.result(timeout=5) for future in futures]

    def test_service_url_isolates_inflight_and_cached_embeddings_and_results(self):
        started, release = threading.Event(), threading.Event()
        first, second = "https://a.invalid/v1", "https://b.invalid/v1"
        table = SimpleNamespace(version=1)

        def post(url, payload):
            if url == first + "/embeddings":
                started.set()
                self.assertTrue(release.wait(5))
            return SimpleNamespace(json=lambda: {"data": [{"embedding": [1.0 if url.startswith(first) else 2.0]}]})

        def recall(table, query, *args):
            return [{"vector": retrieval.embed_query(query)}], True

        with patch.object(retrieval, "_post_retry", side_effect=post) as upstream, \
             patch.object(retrieval, "_search_uncached", side_effect=recall) as search, \
             override_config(embed_base_url=first + "/", embed_dimensions=1, query_cache_ttl=60,
                             query_cache_size=8, embed_cache_size=8), \
             ThreadPoolExecutor(max_workers=2) as pool:
            old = pool.submit(retrieval.search, table, "same")
            try:
                self.assertTrue(started.wait(3))
                with override_config(embed_base_url=second):
                    new = pool.submit(retrieval.search, table, "same")
                    self.assertEqual(new.result(timeout=3), [{"vector": [2.0]}])
            finally:
                release.set()
            self.assertEqual(old.result(timeout=3), [{"vector": [1.0]}])
            for url, expected in ((first, 1.0), (second + "/", 2.0)):
                with override_config(embed_base_url=url):
                    self.assertEqual(retrieval.search(table, "same"), [{"vector": [expected]}])
                    self.assertEqual(retrieval.embed_query("same"), [expected])
        self.assertEqual(search.call_count, 2)
        self.assertEqual([call.args[0] for call in upstream.call_args_list],
                         [first + "/embeddings", second + "/embeddings"])

    def test_reset_wakes_search_waiter_and_late_leader_cannot_refill_same_version(self):
        started, joined, release = threading.Event(), threading.Event(), threading.Event()
        old = SimpleNamespace(version=7, name="old")
        new = SimpleNamespace(version=7, name="new")

        def recall(table, *args):
            if table is old:
                started.set()
                self.assertTrue(release.wait(5))
            return [{"file": table.name}], True

        with patch.object(search_cache, "Future", _tracking_future_type(joined, expected=1)), \
             patch.object(retrieval, "_search_uncached", side_effect=recall) as search, \
             override_config(query_cache_ttl=60, query_cache_size=8), \
             ThreadPoolExecutor(max_workers=2) as pool:
            leader = pool.submit(retrieval.search, old, "same")
            try:
                self.assertTrue(started.wait(3))
                waiter = pool.submit(retrieval.search, old, "same")
                self.assertTrue(joined.wait(3))
                retrieval.reset_cache()
                with self.assertRaises(retrieval.SearchInvalidated):
                    waiter.result(timeout=3)
                self.assertEqual(retrieval.search(new, "same"), [{"file": "new"}])
            finally:
                release.set()
            self.assertEqual(leader.result(timeout=3), [{"file": "old"}])
            self.assertEqual(retrieval.search(new, "same"), [{"file": "new"}])
        self.assertEqual([call.args[0] for call in search.call_args_list], [old, new])
        self.assertFalse(search_cache.results.inflight)

    def test_reset_of_shared_embedding_aborts_mixed_search_instead_of_degrading(self):
        started, joined, release = threading.Event(), threading.Event(), threading.Event()
        table = SimpleNamespace(version=9)
        part = MagicMock()
        part.schema.field.return_value.type.list_size = 4
        part.search.return_value.distance_type.return_value.limit.return_value.to_list.return_value = []

        def post(url, payload):
            first = not started.is_set()
            if first:
                started.set()
                self.assertTrue(release.wait(5))
            return SimpleNamespace(json=lambda: {"data": [{"embedding": [1.0 if first else 2.0] * 4}]})

        # 两次搜索 mode 不同,只共享嵌入。走真实 mixed 并行通道和 _search_partition。
        with patch.object(search_cache, "Future", _tracking_future_type(joined, expected=1)), \
             patch.object(retrieval, "_post_retry", side_effect=post) as upstream, \
             patch.object(retrieval, "_channel_fts"), patch.object(retrieval, "_channel_substring"), \
             patch.object(library, "get_table", return_value=table), \
             patch.object(library, "get_db", return_value=object()), \
             patch.object(vecstore, "select_partitions", return_value=[{"slug": "s", "dim": 4}]), \
             patch.object(vecstore, "open_partition", return_value=part), \
             patch.object(vecstore, "has_vector_index", return_value=False), \
             override_config(embed_cache_size=8, embed_dimensions=4, vector_coverage_min=0), \
             ThreadPoolExecutor(max_workers=2) as pool:
            leader = pool.submit(retrieval.search, table, "same", mode="vector")
            try:
                self.assertTrue(started.wait(3))
                waiter = pool.submit(agent_api.invoke, agent_api.search, "same", mode="mixed")
                self.assertTrue(joined.wait(3))
                retrieval.reset_cache()
                payload, status = waiter.result(timeout=3)
                self.assertEqual(status, 409)
                self.assertEqual(payload["error"]["code"], "SEARCH_INVALIDATED")
                self.assertEqual(retrieval.embed_query("same"), [2.0] * 4)
            finally:
                release.set()
            self.assertEqual(leader.result(timeout=3), [])
            self.assertEqual(retrieval.embed_query("same"), [2.0] * 4)
        self.assertEqual(upstream.call_count, 2)
        self.assertFalse(search_cache.embeddings.inflight)
        self.assertFalse(search_cache.results.inflight)

    def test_reset_after_publish_still_rejects_delayed_waiter(self):
        joined = threading.Event()

        class DelayedFuture(_Future):
            def result(self, timeout=None):
                joined.set()
                try:
                    return super().result(timeout)
                finally:
                    retrieval.reset_cache()  # 已摘除 Future,等待线程尚未交付结果或异常。

        def post(url, payload):
            self.assertTrue(joined.wait(3))
            if payload["input"] == ["error"]:
                raise RuntimeError("old failure")
            return SimpleNamespace(json=lambda: {"data": [{"embedding": [1.0]}]})

        with patch.object(search_cache, "Future", DelayedFuture), \
             patch.object(retrieval, "_post_retry", side_effect=post), \
             override_config(embed_dimensions=1), \
             ThreadPoolExecutor(max_workers=2) as pool:
            for query, leader_error in (("ok", type(None)), ("error", RuntimeError)):
                with self.subTest(query=query):
                    joined.clear()
                    calls = [pool.submit(retrieval.embed_query, query) for _ in range(2)]
                    errors = [type(future.exception(timeout=5)) for future in calls]
                    self.assertCountEqual(errors, [leader_error, retrieval.SearchInvalidated])
                    self.assertFalse(search_cache.embeddings.entries)

    def test_eight_cold_embeddings_share_one_upstream_call(self):
        waiters = threading.Event()
        calls = []

        class FakeResp:
            def json(self):
                return {"data": [{"embedding": [0.25] * 4}]}

        def fake_post(url, payload):
            calls.append(payload)
            self.assertTrue(waiters.wait(timeout=3), "embedding waiters did not join")
            return FakeResp()

        with patch.object(search_cache, "Future", _tracking_future_type(waiters)), \
             patch.object(retrieval, "_post_retry", side_effect=fake_post), \
             override_config(embed_cache_size=8, embed_dimensions=4):
            vectors = self._launch_eight(lambda: retrieval.embed_query("shared cold query"))

        self.assertEqual(len(calls), 1)
        self.assertTrue(all(vector == vectors[0] for vector in vectors))

    def test_embedding_exception_reaches_waiters_and_next_call_recovers(self):
        waiters = threading.Event()
        calls = []

        class FakeResp:
            def json(self):
                return {"data": [{"embedding": [0.5] * 4}]}

        def fake_post(url, payload):
            calls.append(payload)
            if len(calls) == 1:
                self.assertTrue(waiters.wait(timeout=3), "embedding waiters did not join")
                raise RuntimeError("offline mock failure")
            return FakeResp()

        def capture():
            try:
                return retrieval.embed_query("retryable query")
            except RuntimeError as error:
                return error

        with patch.object(search_cache, "Future", _tracking_future_type(waiters)), \
             patch.object(retrieval, "_post_retry", side_effect=fake_post), \
             override_config(embed_cache_size=8, embed_dimensions=4):
            results = self._launch_eight(capture)
            self.assertTrue(all(isinstance(result, RuntimeError) for result in results))
            self.assertTrue(all(str(result) == "offline mock failure" for result in results))
            recovered = retrieval.embed_query("retryable query")

        self.assertEqual(len(calls), 2)
        self.assertEqual(recovered, [0.5] * 4)

    def test_eight_same_cold_searches_run_recall_once(self):
        waiters = threading.Event()
        calls = []
        row = {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
               "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
               "text": "QMC6309 supply voltage 3.3V"}

        def fake_fts(table, query, limit, category, file, cands, degraded):
            calls.append(query)
            self.assertTrue(waiters.wait(timeout=3), "search waiters did not join")
            cands.add(row, 0)

        table = SimpleNamespace(version=11)
        diagnostics = [{} for _ in range(8)]
        index_lock = threading.Lock()
        next_index = [0]

        def request():
            with index_lock:
                index = next_index[0]
                next_index[0] += 1
            return retrieval.search(table, "QMC6309 voltage", mode="fts", rerank=False,
                                    diagnostics=diagnostics[index])

        with patch.object(search_cache, "Future", _tracking_future_type(waiters)), \
             patch.object(retrieval, "_channel_fts", side_effect=fake_fts), \
             patch.object(retrieval, "_channel_substring"), \
             override_config(query_cache_ttl=0):
            results = self._launch_eight(request)

        self.assertEqual(len(calls), 1)
        self.assertTrue(all(result == results[0] for result in results))
        self.assertEqual(len({id(diag["degraded"]) for diag in diagnostics}), 8)
        self.assertTrue(all(diag["cached"] is False for diag in diagnostics))

    def test_search_exception_reaches_waiters_and_next_call_recovers(self):
        waiters = threading.Event()
        calls = []
        row = {"uid": "u1", "file": "cat/QMC6309.pdf", "page": 0, "category": "cat",
               "model_no": "QMC6309", "c_id": "", "version": "", "md5": "m1",
               "text": "QMC6309 supply voltage 3.3V"}

        def fake_recall(table, query, limit, category, file, mode, structured, cands,
                        degraded, diag, timings, *, lexical, files=None):
            calls.append(query)
            if len(calls) == 1:
                self.assertTrue(waiters.wait(timeout=3), "search waiters did not join")
                raise RuntimeError("retrieval mock failure")
            cands.add(row, 0)

        table = SimpleNamespace(version=12)

        def capture():
            try:
                return retrieval.search(table, "QMC6309 voltage", mode="fts", rerank=False)
            except RuntimeError as error:
                return error

        with patch.object(search_cache, "Future", _tracking_future_type(waiters)), \
             patch.object(retrieval, "_recall_channels", side_effect=fake_recall), \
             override_config(query_cache_ttl=60):
            results = self._launch_eight(capture)
            self.assertTrue(all(isinstance(result, RuntimeError) for result in results))
            self.assertTrue(all(str(result) == "retrieval mock failure" for result in results))
            self.assertFalse(search_cache.results.entries)
            recovered = retrieval.search(table, "QMC6309 voltage", mode="fts", rerank=False)

        self.assertEqual(len(calls), 2)
        self.assertEqual([hit["file"] for hit in recovered], ["cat/QMC6309.pdf"])


if __name__ == "__main__":
    unittest.main()
