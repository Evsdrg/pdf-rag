"""被动检索计时:记录内容有界,汇总口径正确。"""
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from backend import retrieval
from tests.support import override_config
from tools import timing_report


class TimingRecordTest(unittest.TestCase):
    def tearDown(self):
        retrieval.reset_cache()

    def test_record_excludes_query_and_keeps_stage_names(self):
        diag = {
            "timings_ms": {"total": 12.5, "fts": 3.0, "rerank": 8.0},
            "upstream": {"rerank": {"calls": 1, "attempts": 1, "retries": 0, "elapsed_ms": 7.5},
                         "embedding_cache_hits": 1, "embedding_cache_misses": 0},
            "cached": False, "degraded": [],
        }
        record = retrieval._timing_record(diag, "mixed", True, False)
        self.assertEqual(record["total_ms"], 12.5)
        self.assertEqual(record["stages_ms"], {"fts": 3.0, "rerank": 8.0})
        self.assertEqual(record["upstream"]["rerank"]["calls"], 1)
        self.assertNotIn("embedding_cache_hits", record["upstream"])
        self.assertFalse(record["cached"])
        self.assertNotIn("query", json.dumps(record))

    def test_search_emits_one_log_line_per_request(self):
        def add(table, query, limit, category, file, candidates, degraded):
            candidates.add({"uid": "u", "file": "a.pdf", "page": 0, "text": "VDD 3.3 V",
                            "category": "c", "model_no": "M", "c_id": "", "version": ""}, 0)
        with patch.object(retrieval, "_channel_fts", side_effect=add), \
             patch.object(retrieval, "_channel_substring"), \
             override_config(query_cache_ttl=0):
            with self.assertLogs("pdfrag.retrieval", level="INFO") as captured:
                retrieval.search(SimpleNamespace(version=1), "VDD 3.3V", mode="fts", rerank=False)
        lines = [line for line in captured.output if "retrieval_timing " in line]
        self.assertEqual(len(lines), 1)
        payload = json.loads(lines[0].split("retrieval_timing ", 1)[1])
        self.assertIn("total_ms", payload)
        self.assertEqual(payload["mode"], "fts")
        self.assertNotIn("3.3V", lines[0])


class ReportTest(unittest.TestCase):
    def write(self, records):
        handle = tempfile.NamedTemporaryFile("w", suffix=".log", delete=False, encoding="utf-8")
        for record in records:
            handle.write(f"2026-11-22 10:00:00,000 INFO retrieval_timing {json.dumps(record)}\n")
        handle.write("INFO: unrelated access line\n")
        handle.close()
        self.addCleanup(Path(handle.name).unlink)
        return Path(handle.name)

    def test_cached_requests_are_excluded_by_default(self):
        path = self.write([
            {"total_ms": 100.0, "stages_ms": {"fts": 10.0}, "cached": False,
             "mode": "mixed", "rerank": True, "structured": False},
            {"total_ms": 0.3, "stages_ms": {"result_cache_lookup": 0.02}, "cached": True,
             "mode": "mixed", "rerank": True, "structured": False},
        ])
        with path.open(encoding="utf-8") as handle:
            records = timing_report.parse_records(handle, include_cached=False)
        self.assertEqual(len(records), 1)
        with path.open(encoding="utf-8") as handle:
            all_records = timing_report.parse_records(handle, include_cached=True)
        self.assertEqual(len(all_records), 2)

    def test_stage_percentiles_skip_absent_stages(self):
        records = [
            {"total_ms": 10.0, "stages_ms": {"fts": 2.0, "vector": 5.0}, "cached": False},
            {"total_ms": 20.0, "stages_ms": {"fts": 4.0}, "cached": False},
        ]
        summary = timing_report.summarize(records)
        self.assertEqual(summary["requests"], 2)
        self.assertEqual(summary["stages"]["fts"]["n"], 2)
        self.assertEqual(summary["stages"]["vector"]["n"], 1)
        self.assertEqual(summary["total_ms"]["p50"], 15.0)
        self.assertEqual(summary["total_ms"]["max"], 20.0)

    def test_malformed_lines_are_ignored(self):
        handle = tempfile.NamedTemporaryFile("w", suffix=".log", delete=False, encoding="utf-8")
        handle.write("retrieval_timing not-json\n")
        handle.write("retrieval_timing {\"total_ms\": 1.0}\n")
        handle.close()
        self.addCleanup(Path(handle.name).unlink)
        with Path(handle.name).open(encoding="utf-8") as stream:
            records = timing_report.parse_records(stream, include_cached=False)
        self.assertEqual(len(records), 1)


if __name__ == "__main__":
    unittest.main()
