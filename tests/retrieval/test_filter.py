"""Grouped retrieval tests; original test cases and fixtures retained."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import lancedb
from backend import agent_api, config, ingest, library, retrieval
from unittest import mock
from tests.fixtures import override_config
from types import SimpleNamespace
import pyarrow as pa
from backend import entity, vecstore
from tests.fixtures import reset_retrieval_cache
from tests.fixtures import integration


# archive_basics
# 通用知识库/档案第一阶段优化：多级目录分类过滤与 Markdown frontmatter 解析。

@integration
class SubcategoryFilterTest(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.db_path = str(Path(self.tmpdir.name) / "index.lance")
        self.db = lancedb.connect(self.db_path)
        rows = [
            {
                "uid": "u1",
                "file": "01_MCU/WCH/CH592.pdf",
                "page": 0,
                "category": "01_MCU",
                "model_no": "CH592",
                "c_id": "",
                "version": "1.9",
                "title": "CH592",
                "md5": "m1",
                "text": "CH592 低功耗睡眠模式电流 1.5uA",
            },
            {
                "uid": "u2",
                "file": "01_MCU/WCH2/CH999.pdf",
                "page": 0,
                "category": "01_MCU",
                "model_no": "CH999",
                "c_id": "",
                "version": "1.0",
                "title": "CH999",
                "md5": "m2",
                "text": "CH999 低功耗睡眠模式电流 9.9uA",
            },
            {
                "uid": "u3",
                "file": "01_MCU/ESP32/ESP32-C3.pdf",
                "page": 0,
                "category": "01_MCU",
                "model_no": "ESP32-C3",
                "c_id": "",
                "version": "1.0",
                "title": "ESP32-C3",
                "md5": "m3",
                "text": "ESP32-C3 低功耗睡眠模式电流 5.0uA",
            },
            {
                "uid": "u4",
                "file": "notes/readme.md",
                "page": 0,
                "category": "notes",
                "model_no": "",
                "c_id": "",
                "version": "",
                "title": "README",
                "md5": "m4",
                "text": "通用知识库说明文档",
            },
        ]
        self.table = self.db.create_table("chunks", rows, schema=ingest.schema())
        ingest.ensure_fts_index(self.table)
        library.reset_table()
        library._META_CACHE.clear()
        retrieval.reset_cache()

    def tearDown(self):
        retrieval.reset_cache()
        library._META_CACHE.clear()
        library.reset_table()
        self.tmpdir.cleanup()

    def test_category_tree_and_subcategory_filtering(self):
        tree = library.category_tree(self.table)
        self.assertEqual(tree["01_MCU"], ["01_MCU/ESP32", "01_MCU/WCH", "01_MCU/WCH2"])
        self.assertEqual(tree["notes"], [])
        self.assertIn("01_MCU/WCH", library.category_prefixes(self.table))

        with patch.object(library, "get_table", return_value=self.table), \
             patch.object(config, "DB_PATH", self.db_path):
            cats = agent_api.list_categories()
            self.assertEqual(cats["categories"], ["01_MCU", "notes"])
            self.assertEqual(cats["subcategories"]["01_MCU"], ["01_MCU/ESP32", "01_MCU/WCH", "01_MCU/WCH2"])

            listed = agent_api.list_files(category="01_MCU/WCH/")
            self.assertEqual([f["file"] for f in listed["files"]], ["01_MCU/WCH/CH592.pdf"])

            with self.assertRaises(library.LibraryError) as ctx:
                agent_api.list_files(category="01_MCU/MISSING")
            self.assertEqual(ctx.exception.code, "CATEGORY_NOT_FOUND")

            fts_hits = agent_api.search("低功耗睡眠模式", category="01_MCU/WCH", mode="fts", rerank=False)
            self.assertEqual([r["file"] for r in fts_hits["results"]], ["01_MCU/WCH/CH592.pdf"])

            sub_hits = agent_api.search("CH592", category="01_MCU/WCH", mode="fts", rerank=False)
            self.assertEqual([r["file"] for r in sub_hits["results"]], ["01_MCU/WCH/CH592.pdf"])

            grep_hits = agent_api.grep("睡眠模式", category="01_MCU/WCH")
            self.assertEqual([r["file"] for r in grep_hits["results"]], ["01_MCU/WCH/CH592.pdf"])


# filter
# file 过滤:LIKE 字面量化与分隔符归一(下推与 Python 兜底两侧行为必须一致)。

class LikeLiteralTest(unittest.TestCase):
    def test_underscore_escaped(self):
        self.assertEqual(retrieval._like_literal("a_b"), "a\\_b")

    def test_percent_escaped(self):
        self.assertEqual(retrieval._like_literal("a%b"), "a\\%b")

    def test_backslash_normalized_to_slash(self):
        self.assertEqual(retrieval._like_literal("01_x\\y.PDF"), "01\\_x/y.PDF")


class ApplyFilterTest(unittest.TestCase):
    def _cond(self, file):
        q = mock.MagicMock()
        out = retrieval._apply_filter(q, None, file)
        self.assertIsNot(out, q)          # 有 file 条件时必须经过 .where() 下推
        return q.where.call_args[0][0]    # 下推的 SQL 条件串

    def test_contains_escaped_pattern(self):
        cond = self._cond("BH1750FVI_TR")
        self.assertIn("BH1750FVI\\_TR", cond)
        self.assertIn("LIKE", cond)

    def test_normal_path_keeps_slash(self):
        cond = self._cond("01_传感器/BH1750")
        self.assertIn("01\\_传感器/BH1750", cond)

    def test_single_quote_escaped(self):
        cond = self._cond("it's")
        self.assertIn("it''s", cond)


class AcceptsTest(unittest.TestCase):
    ROW = {"file": "01_传感器/BH1750FVI-TR.PDF", "category": "01_传感器"}

    def test_substring_match(self):
        self.assertTrue(retrieval._accepts(self.ROW, None, "BH1750"))

    def test_backslash_input_normalized(self):
        self.assertTrue(retrieval._accepts(self.ROW, None, "01_传感器\\BH1750"))

    def test_literal_underscore_does_not_wildcard(self):
        # 与 SQL 下推的字面语义一致:_ 不当单字符通配符
        self.assertFalse(retrieval._accepts(self.ROW, None, "BH1750FVI_TR"))

    def test_category_mismatch(self):
        self.assertFalse(retrieval._accepts(self.ROW, "02_存储", None))


# retrieval_optimizations
# 检索质量、并发召回、grep 下推与入库去碎片化的回归测试。

class FileScopedRerankPoolTest(unittest.TestCase):
    tearDown = reset_retrieval_cache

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
    tearDown = reset_retrieval_cache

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


if __name__ == "__main__":
    unittest.main()
