"""检索质量、并发召回、grep 下推与入库去碎片化的回归测试。"""
import shutil
import tempfile
import threading
import time
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import lancedb
import pyarrow as pa

from backend import agent_grep, ingest, library, retrieval, vecstore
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

        # 自动整理应保持 FTS 索引与行数完好
        table.create_fts_index("text", replace=True)
        ingest._auto_optimize([("chunks", table)], keep_minutes=0)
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

        def fake_fts(table, query, limit, category, file, cands, degraded):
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

        self.assertEqual(rerank_counts, [24, 50])


if __name__ == "__main__":
    unittest.main()
