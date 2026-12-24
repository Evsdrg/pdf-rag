"""Grouped runtime tests; original test cases and fixtures retained."""
import logging
import unittest
from backend import log_filters
import json
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from backend import retrieval
from tests.fixtures import override_config
from tools import timing_report
from tests.fixtures import reset_retrieval_cache


# log_filters
# TLS 探活告警去噪:只丢固定消息,不影响其他日志与请求处理。

class ProbeFilterTest(unittest.TestCase):
    def setUp(self):
        self.logger = logging.getLogger("test.uvicorn.error")
        self.logger.handlers[:] = []
        self.logger.filters[:] = []
        self.logger.propagate = False
        self.logger.setLevel(logging.INFO)
        self.records = []

        class Collect(logging.Handler):
            def __init__(self, sink):
                super().__init__()
                self.sink = sink

            def emit(self, record):
                self.sink.append(record.getMessage())

        self.logger.addHandler(Collect(self.records))

    def test_only_probe_warning_is_dropped(self):
        log_filters.install_probe_filter(self.logger)
        self.logger.warning(log_filters.PROBE_WARNING)
        self.logger.warning("Invalid HTTP request received. retry=1")
        self.logger.warning("GET /mcp/ HTTP/1.1 405 Method Not Allowed")
        self.logger.error("ASGI application failed")
        self.assertEqual(self.records, [
            "Invalid HTTP request received. retry=1",
            "GET /mcp/ HTTP/1.1 405 Method Not Allowed",
            "ASGI application failed",
        ])

    def test_install_is_idempotent(self):
        log_filters.install_probe_filter(self.logger)
        log_filters.install_probe_filter(self.logger)
        filters = [item for item in self.logger.filters
                   if isinstance(item, log_filters._DropProbeWarnings)]
        self.assertEqual(len(filters), 1)

    def test_importing_app_installs_filter_on_uvicorn(self):
        # main 模块导入时应已挂到 uvicorn.error 上;这里只校验存在性,不重复导入。
        from backend import main  # noqa: F401
        target = logging.getLogger("uvicorn.error")
        self.assertTrue(any(isinstance(item, log_filters._DropProbeWarnings)
                            for item in target.filters))
        access = logging.getLogger("uvicorn.access")
        self.assertTrue(any(isinstance(item, log_filters._DropHealthAccess)
                            for item in access.filters))

    def test_health_access_filter_drops_only_200_health_checks(self):
        log_filters.install_health_access_filter(self.logger)
        self.logger.info('127.0.0.1:12345 - "GET /api/health HTTP/1.1" 200')
        self.logger.info('127.0.0.1:12345 - "GET /api/health HTTP/1.1" 200 OK')
        self.logger.info('127.0.0.1:12345 - "GET /api/health HTTP/1.1" 500')
        self.logger.info('127.0.0.1:12345 - "GET /api/stats HTTP/1.1" 200')
        self.assertEqual(self.records, [
            '127.0.0.1:12345 - "GET /api/health HTTP/1.1" 500',
            '127.0.0.1:12345 - "GET /api/stats HTTP/1.1" 200',
        ])


# timing_report
# 被动检索计时:记录内容有界,汇总口径正确。

class TimingRecordTest(unittest.TestCase):
    tearDown = reset_retrieval_cache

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
