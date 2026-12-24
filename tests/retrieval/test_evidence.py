"""Grouped retrieval tests; original test cases and fixtures retained."""
import unittest
from unittest.mock import patch
from backend import evidence, retrieval
from tests.fixtures import override_config
from types import SimpleNamespace
from tests.fixtures import reset_retrieval_cache


# evidence
# 结构化证据包与重排输入使用相同原文窗口。

def row(uid, text):
    return {"uid": uid, "text": text, "md5": "hash", "file": "part.pdf", "page": 1,
            "model_no": "ABC123", "category": "cat", "c_id": ""}


class EvidenceTest(unittest.TestCase):
    def test_cross_chunk_bundle_is_identical_to_rerank_content(self):
        chunks = [row("header", "ABC123 overview"), row("voltage", "Supply voltage 3.3 V"),
                  row("current", "Supply current 0.45 mA")]
        key = ("part.pdf", 1)
        cands = retrieval._Candidates(60, 5)
        for rank, chunk in enumerate(chunks):
            cands.add(chunk, rank)
        with override_config(rerank_on_window=True, rerank_meta=False):
            bundle = evidence.select(chunks, "supply voltage current")
            docs = retrieval._rerank_docs(cands.top(5), cands.rows, "supply voltage current", {key: bundle})
            hits = retrieval._build_results(cands.top(5), cands, {}, "supply voltage current", 5, 0, {key: bundle})
        self.assertEqual(docs, [hits[0]["snippet"]])
        self.assertEqual(len(hits[0]["evidence_refs"]), 2)
        self.assertIn("3.3 V", hits[0]["snippet"])
        self.assertIn("0.45 mA", hits[0]["snippet"])
        by_uid = {chunk["uid"]: chunk for chunk in chunks}
        for ref in hits[0]["evidence_refs"]:
            text = by_uid[ref["chunk_id"]]["text"]
            self.assertEqual(bundle["text"][ref["snippet_start"]:ref["snippet_end"]],
                             text[ref["start_offset"]:ref["end_offset"]])

    def test_duplicate_chunks_do_not_consume_second_window(self):
        chunks = [row("a", "Supply voltage 3.3 V"), row("a", "Supply voltage 3.3 V"),
                  row("b", "Supply voltage 3.3 V"), row("c", "Supply current 2 mA")]
        bundle = evidence.select(chunks, "supply voltage current")
        self.assertEqual(len(bundle["references"]), 2)
        self.assertIn("Supply current", bundle["text"])

    def test_header_from_unrelated_previous_table_is_not_inherited(self):
        old = "| Parameter | Value |\n| --- | --- |\n| Old | 1 V |\n\nUnrelated section\n"
        self.assertIsNone(evidence._table_header(old, len(old)))
        active = "| Parameter | Value |\n| --- | --- |\n| VDD | 3.3 V |\n"
        self.assertIn("Parameter", evidence._table_header(active, active.index("| VDD")))
        separate = active + "\n| detached row | 1 mA |\n"
        self.assertIsNone(evidence._table_header(separate, separate.index("| detached")))

    def test_two_windows_share_existing_text_budget(self):
        chunks = [row("a", "voltage 3.3 V\n" * 3), row("b", "current 2 mA\n" * 3)]
        with override_config(snippet_width=200):
            bundle = evidence.select(chunks, "voltage current")
        self.assertLessEqual(len(bundle["text"]), 200)
        self.assertEqual(len(bundle["references"]), 2)

    def test_main_conditions_are_not_cut_to_make_room_for_redundant_window(self):
        text = "Output voltage 3.3 V " + "condition IO=10mA " * 8 + "limit 18 mV\n"
        chunks = [row("main", text), row("duplicate", "| Output voltage | 3.3 V |")]
        with override_config(snippet_width=220):
            bundle = evidence.select(chunks, "output voltage")
        self.assertEqual(len(bundle["references"]), 1)
        self.assertIn("limit 18 mV", bundle["text"])
        self.assertIn("IO=10mA", bundle["text"])

    def test_separate_condition_paragraph_is_not_removed_by_query_matching(self):
        text = "Supply voltage 3.3 V\n\nValid only under mode=low\n"
        bundle = evidence.select([row("main", text), row("blank", " \n")], "supply voltage")
        self.assertIn("Valid only under mode=low", bundle["text"])
        for reference in bundle["references"]:
            self.assertLess(reference["start_offset"], reference["end_offset"])

    def test_secondary_window_requires_new_query_evidence(self):
        chunks = [row("a", "Supply voltage 3.3 V"), row("b", "| Supply voltage | 3.3 V |")]
        self.assertEqual(len(evidence.select(chunks, "supply voltage")["references"]), 1)

    def test_structured_facts_keep_row_conditions_and_index_references(self):
        text = ("| Parameter | Symbol | Conditions | Unit | Value |\n|---|---|---|---|---|\n"
                "| Supply Current | IDD | mode=low | mA | 0.45 |\n"
                "| Supply Current | IDD | mode=high | mA | 1.20 |\n")
        chunk = row("table", text)
        key = ("part.pdf", 1)
        cands = retrieval._Candidates(60, 5)
        cands.add(chunk, 0)
        bundle = evidence.select([chunk], "ABC123 电流")
        result = retrieval._build_results(cands.top(5), cands, {}, "ABC123 电流", 5, 0, {key: bundle})
        facts = result[0]["structured_facts"]
        self.assertEqual(len(facts), 2)
        self.assertEqual({fact["conditions"] for fact in facts}, {"mode=low", "mode=high"})
        for fact in facts:
            ref = fact["source"]
            self.assertEqual(ref["file"], "part.pdf")
            self.assertEqual(ref["page"], 2)
            self.assertIn(fact["conditions"], text[ref["start_offset"]:ref["end_offset"]])

    def test_evidence_bundles_are_lazy_but_window_rerank_still_uses_each_candidate(self):
        chunks = {("part.pdf", page): [dict(row(str(page), "Supply voltage 3.3 V"), page=page)]
                  for page in range(3)}
        with patch.object(evidence, "select", wraps=evidence.select) as select:
            bundles = evidence.Bundles(chunks, "voltage")
            self.assertEqual(select.call_count, 0)
            first = bundles[("part.pdf", 0)]
            self.assertIs(first, bundles[("part.pdf", 0)])
            self.assertEqual(select.call_count, 1)
            picked = [(key, 1) for key in chunks]
            with override_config(rerank_on_window=True, rerank_meta=False):
                documents = retrieval._rerank_docs(picked, {key: value[0] for key, value in chunks.items()},
                                                   "voltage", bundles)
            self.assertEqual(select.call_count, 3)
            self.assertEqual(documents, [bundles[key]["text"] for key in chunks])

    def test_empty_structured_bundle_keeps_default_reference_fallback(self):
        chunk = row("empty", " \n")
        key = ("part.pdf", 1)
        cands = retrieval._Candidates(60, 5)
        cands.add(chunk, 0)
        expected = retrieval.snippet_reference([chunk], "voltage")
        hits = retrieval._build_results(cands.top(5), cands, {}, "voltage", 5, 0,
                                        {key: {"text": "", "references": []}})
        self.assertEqual(hits[0]["snippet_ref"], expected)

    def test_structured_results_do_not_recompute_overwritten_default_windows(self):
        chunk = row("a", "Supply voltage 3.3 V")
        key = ("part.pdf", 1)
        cands = retrieval._Candidates(60, 5)
        cands.add(chunk, 0)
        bundle = evidence.select([chunk], "voltage")
        with patch.object(retrieval, "page_snippet", side_effect=AssertionError("unused default window")), \
             patch.object(retrieval, "snippet_reference", side_effect=AssertionError("unused default reference")):
            hits = retrieval._build_results(cands.top(5), cands, {}, "voltage", 5, 0, {key: bundle})
        self.assertEqual(hits[0]["snippet"], bundle["text"])
        self.assertEqual(hits[0]["snippet_ref"], bundle["references"][0])

    def test_nonwindow_rerank_setting_remains_explicit(self):
        chunk = row("a", "full text")
        with override_config(rerank_on_window=False, rerank_meta=False):
            docs = retrieval._rerank_docs([(("part.pdf", 1), 1)], {("part.pdf", 1): chunk},
                                          "voltage", {("part.pdf", 1): {"text": "selected"}})
        self.assertEqual(docs, ["full text"])


# retrieval_optimizations
# 检索质量、并发召回、grep 下推与入库去碎片化的回归测试。

class DefaultEvidenceRerankTest(unittest.TestCase):
    tearDown = reset_retrieval_cache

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


# snippet
# 片段窗口:当前准确率瓶颈(snippet@1)所在的定位逻辑。

LONG_TEXT = "W25Q32JW 手册\n" + "目录与概述内容。\n" * 100 + "供电电压范围 2.7V 至 3.6V\n" + "尾部说明。\n" * 20


class MakeSnippetTest(unittest.TestCase):
    def test_short_text_returned_whole(self):
        self.assertEqual(retrieval.make_snippet("短文本", "查询", width=600), "短文本")

    def test_window_positions_on_query_terms_not_block_head(self):
        with override_config(snippet_width=600, window_stride_div=4, num_unit_bonus=1.5):
            sn = retrieval.make_snippet(LONG_TEXT, "供电电压 范围", width=600)
        self.assertIn("供电电压", sn)
        self.assertIn("3.6", sn)

    def test_no_hit_falls_back_to_head(self):
        with override_config(snippet_width=150, window_stride_div=4, num_unit_bonus=1.5):
            sn = retrieval.make_snippet("A" * 500 + "\n" + "B" * 100, "毫不相关的词", width=150)
        self.assertTrue(sn.startswith("A"))


class ModelTokensTest(unittest.TestCase):
    def test_extracts_mixed_alnum_tokens(self):
        self.assertIn("w25q32jw", [t.lower() for t in retrieval._model_tokens("W25Q32JW 供电电压")])

    def test_min_length(self):
        # 太短的 token 不算型号
        self.assertEqual(retrieval._model_tokens("ab 12 供电"), [])

    def test_requires_digit_and_letter(self):
        # 纯字母或纯数字不算型号
        self.assertEqual(retrieval._model_tokens("abcdef 123456 供电"), [])


class ScoreWindowTest(unittest.TestCase):
    def test_number_unit_bonus_applies(self):
        with override_config(num_unit_bonus=1.5):
            with_unit = retrieval._score_window("输出 3.6V", ["输出"], set())
            without = retrieval._score_window("输出", ["输出"], set())
        self.assertGreater(with_unit, without)

    def test_model_tokens_excluded_from_window_scoring(self):
        # 型号 token 每页页眉都有,参与定位会让页眉窗口压过答案窗口(实测回归)
        with override_config(num_unit_bonus=0.0):
            sc = retrieval._score_window("W25Q32JW W25Q32JW W25Q32JW", ["w25q32jw"], {"w25q32jw"})
        self.assertEqual(sc, 0.0)


class SnippetReferenceTest(unittest.TestCase):
    def test_reference_recovers_exact_indexed_span(self):
        text = "Header\n" + "background sentence\n" * 60 + "Supply voltage 3.3V\n" + "tail\n" * 60
        chunks = [{"uid": "block1", "md5": "hash", "text": text}]
        ref = retrieval.snippet_reference(chunks, "Supply voltage", 200)
        self.assertEqual(ref["chunk_id"], "block1")
        self.assertEqual(ref["index_md5"], "hash")
        self.assertEqual(ref["text"], text[ref["start_offset"]:ref["end_offset"]])
        self.assertIn("Supply voltage", ref["text"])

    def test_display_cleanup_does_not_change_reranker_window(self):
        text = "voltage 3.3V\x03\n" * 100
        row = {"uid": "u", "text": text, "file": "a.pdf", "page": 1}
        key = ("a.pdf", 1)
        with override_config(rerank_on_window=True, rerank_meta=False):
            before = retrieval._rerank_docs([(key, 1)], {key: row}, "voltage")
            ref = retrieval.snippet_reference([row], "voltage")
            after = retrieval._rerank_docs([(key, 1)], {key: row}, "voltage")
        self.assertEqual(before, after)
        self.assertNotIn("\x03", ref["text"])
        self.assertEqual(ref["warnings"][0]["code"], "TEXT_CONTROLS_REMOVED")

    def test_best_chunk_reference_not_page_head(self):
        chunks = [{"uid": "head", "text": "Unrelated title"},
                  {"uid": "answer", "text": "Supply voltage 3.3V"}]
        ref = retrieval.snippet_reference(chunks, "Supply voltage")
        self.assertEqual(ref["chunk_id"], "answer")


if __name__ == "__main__":
    unittest.main()
