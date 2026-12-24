"""Grouped storage tests; original test cases and fixtures retained."""
import json
import random
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch
import lancedb
import lancedb.index as LI
import pyarrow as pa
from backend import ingest, library, vecstore
from tests.fixtures import override_config
from fastapi.testclient import TestClient
from backend import config, main
from tests.fixtures import integration


# index_health
# 索引健康度视图的回归测试。
#
# 这个视图存在的理由:库变大后,"有多少文件"已经不足以判断索引是否可信。
# 需要能回答——全文/向量索引是否就位、磁盘是否被历史版本撑大、上次索引是否
# 有文件没进来、结构化快照在不在。
#
# 测试重点是**口径正确**:碎片比必须以真实数据量(含向量列)为分母。早先按
# "每块 400 字节"估算,把 768 维向量漏掉,2.2 倍的正常索引被误报成 28 倍。

def _vector(row: int):
    rng = random.Random(0x5EED + row)
    return [rng.uniform(-1.0, 1.0) for _ in range(768)]


def _chunks(n: int = 20):
    return [{"uid": f"u{i}", "file": "cat/manual.pdf", "page": i, "category": "cat",
             "model_no": "QMC6309", "text": f"QMC6309 VDD 3.3V block {i}", "md5": "0" * 32}
            for i in range(n)]


@integration
class IndexHealthTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.db_path = self.root / "index.lance"
        self.db = lancedb.connect(str(self.db_path))
        self.table = self.db.create_table("chunks", data=pa.Table.from_pylist(_chunks()))
        patcher = patch.object(library.config, "DB_PATH", str(self.db_path))
        patcher.start()
        self.addCleanup(patcher.stop)
        settings = self.root / "data" / "settings.json"
        patcher2 = patch.object(library.config, "SETTINGS_FILE", settings)
        patcher2.start()
        self.addCleanup(patcher2.stop)
        self.addCleanup(library.reset_table)

    def test_healthy_index_reports_ok(self):
        ingest.ensure_fts_index(self.table)
        # 已有的向量索引在小分区上也应识别为 indexed。
        part = self.db.create_table("vec_probe__768__", data=pa.Table.from_pylist(
            [{"uid": f"u{i}", "file": "cat/manual.pdf", "page": i, "category": "cat",
              "model_no": "QMC6309", "vector": _vector(i)} for i in range(20)]))
        # 用 IVF_FLAT:默认 IVF_PQ 需要 256 行才能训练,小夹具建不出来。
        part.create_index("vector", config=LI.IvfFlat(distance_type="cosine", num_partitions=1))
        vecstore.upsert_partition_meta(self.db, "probe__768__", model="probe", dim=768, blocks=20, files=1)
        with override_config(embed_model="probe", embed_dimensions=768, embed_input_type_doc="",
                             vector_models_priority="", vector_models_exclude=""):
            health = library.index_health(self.table)
        self.assertEqual(health["status"], "ok", health["warnings"])
        self.assertEqual(health["rows"], 20)
        self.assertEqual(health["fts_index"], ["text_idx"])
        self.assertEqual(health["warnings"], [])

    def test_small_exact_scan_is_healthy_and_scalar_index_does_not_count(self):
        self.table.add(_chunks(209)[20:])
        ingest.ensure_fts_index(self.table)
        part = vecstore.ensure_partition(self.db, 'probe__4__', 4)
        part.add([{**{k: row[k] for k in ('uid', 'file', 'page', 'category', 'md5')},
                   'vector': [1., 2., 3., 4.]} for row in _chunks(209)])
        vecstore.upsert_partition_meta(self.db, 'probe__4__', model='probe', dim=4, blocks=209, files=1)
        with override_config(vector_models_priority='probe__4__', vector_models_exclude=''):
            health = library.index_health(self.table)
            self.assertEqual(health['status'], 'ok', health['warnings'])
            self.assertEqual(health['vector_partitions'][0]['index_state'], 'exact')
            part.create_index('uid', config=LI.BTree())
            self.assertFalse(vecstore.has_vector_index(part))
            with patch.object(vecstore, 'MIN_ROWS_FOR_INDEX', 209):
                health = library.index_health(self.table)
                self.assertEqual(health['vector_partitions'][0]['index_state'], 'missing')
                self.assertEqual([w['code'] for w in health['warnings']], ['VECTOR_INDEX_MISSING'])
            vecstore.ensure_partition(self.db, 'empty__4__', 4)
            health = library.index_health(self.table)
            self.assertEqual({p['index_state'] for p in health['vector_partitions']}, {'empty', 'exact'})
            self.assertEqual([w['code'] for w in health['warnings']], ['VECTOR_ROW_MISMATCH'])

    def test_threshold_is_inclusive(self):
        self.assertEqual(vecstore.index_state(0, False), 'empty')
        self.assertEqual(vecstore.index_state(4095, False), 'exact')
        self.assertEqual(vecstore.index_state(4096, False), 'missing')
        self.assertEqual(vecstore.index_state(4096, True), 'indexed')

    def test_physical_partition_without_matching_selection_is_not_healthy(self):
        ingest.ensure_fts_index(self.table)
        part = vecstore.ensure_partition(self.db, 'legacy__768__', 768)
        part.add([{**{k: v for k, v in row.items() if k not in ('text', 'model_no')}, 'vector': _vector(i)}
                  for i, row in enumerate(_chunks())])
        part.create_index('vector', config=LI.IvfFlat(distance_type='cosine', num_partitions=1))
        vecstore.upsert_partition_meta(self.db, 'legacy__768__', model='legacy', dim=768, blocks=20, files=1)
        with override_config(embed_model='vendor/legacy', embed_dimensions=768, embed_input_type_doc='',
                             vector_models_priority='', vector_models_exclude=''):
            health = library.index_health(self.table)
            self.assertEqual(health['status'], 'degraded')
            self.assertIn('VECTOR_NO_PARTITION', [w['code'] for w in health['warnings']])
            self.assertIs(health['vector_partitions'][0]['selected'], False)
            with override_config(vector_models_priority='legacy'):
                healthy = library.index_health(self.table)
                self.assertEqual(healthy['status'], 'ok')
                self.assertIs(healthy['vector_partitions'][0]['selected'], True)

    def test_missing_fts_index_is_flagged(self):
        health = library.index_health(self.table)
        codes = [w["code"] for w in health["warnings"]]
        self.assertIn("FTS_INDEX_MISSING", codes)
        self.assertEqual(health["status"], "degraded")

    def test_missing_vector_partition_is_flagged(self):
        ingest.ensure_fts_index(self.table)
        health = library.index_health(self.table)
        codes = [w["code"] for w in health["warnings"]]
        self.assertIn("VECTOR_MISSING", codes)
        self.assertEqual(health["index_profile"], "full")

    def test_fts_only_profile_does_not_report_missing_vectors(self):
        ingest.ensure_fts_index(self.table)
        marker = self.db_path / ".index-profile.json"
        marker.write_text(json.dumps({"schema_version": 1, "index_profile": "fts_only"}), encoding="utf-8")
        health = library.index_health(self.table)
        self.assertEqual(health["index_profile"], "fts_only")
        self.assertEqual(health["vector_partitions"], [])
        self.assertEqual(health["warnings"], [])
        self.assertEqual(health["status"], "ok")
        marker.write_text("{bad", encoding="utf-8")
        self.assertEqual(library.index_health(self.table)["index_profile"], "unknown")

    def test_fragmentation_uses_real_data_size(self):
        """碎片比的分母必须包含向量列,否则正常索引会被误报。"""
        ingest.ensure_fts_index(self.table)
        # 建一个带 768 维向量的分区,模拟真实部署
        vec_rows = [{"uid": f"u{i}", "file": "cat/manual.pdf", "page": i,
                     "category": "cat", "model_no": "QMC6309",
                     "vector": _vector(i)} for i in range(20)]
        self.db.create_table("vec_probe__768__", data=pa.Table.from_pylist(vec_rows))

        with patch("lancedb.table.Table.to_arrow",
                   side_effect=AssertionError("状态检查不得物化整表")):
            health = library.index_health(self.table)
        self.assertIn("data_bytes", health)
        # 向量数据必须被计入分母:768*4*20 ≈ 61KB,远超文本
        self.assertGreater(health["data_bytes"], 60_000)
        # 正常规模的小索引不应该被判为碎片化
        self.assertNotIn("INDEX_FRAGMENTED", [w["code"] for w in health["warnings"]])

    def test_disk_usage_prunes_root_workspaces_but_counts_live_metadata(self):
        # 真实表内的文件照计,只有索引顶层保留名才代表工作区。
        nested = self.db_path / "chunks.lance" / ".ingest-rebuild"
        nested.mkdir()
        (nested / "live").write_bytes(b"x" * 200_000)
        pending = self.db_path / ".ingest-pending-fixture__4__.json"
        pending.write_bytes(b'["a.md"]')
        active = [p for p in self.db_path.rglob("*") if p.is_file()]
        total = sum(p.stat().st_size for p in active)
        for rel in (".ingest-rebuild/new", ".ingest-rebuild/switching", ".pdfrag-index-bak-old",
                    ".pdfrag-index-stage-next", ".bundle-tmp"):
            folder = self.db_path / rel / "chunks.lance"
            folder.mkdir(parents=True)
            with (folder / "data").open("wb") as stream:
                stream.truncate(5_000_000)
        with patch.object(library, "_arrow_bytes", return_value=1_000_000):
            health = library.index_health(self.table)
        self.assertEqual((health["disk_bytes"], health["disk_files"]), (total, len(active)))
        self.assertEqual(health["fragmentation_ratio"], round(total / 1_000_000, 2))
        self.assertNotIn("INDEX_FRAGMENTED", [w["code"] for w in health["warnings"]])
        self.assertEqual(ingest.dir_size_mb(str(self.db_path)), round(total / 1048576, 1))

    def test_arrow_size_cache_avoids_repeat_scans(self):
        self.db.create_table("vec_probe__768__", data=pa.Table.from_pylist([
            {"uid": "u0", "file": "cat/manual.pdf", "page": 0, "category": "cat",
             "model_no": "QMC6309", "vector": _vector(0)},
        ]))
        with patch.object(library, "_streamed_arrow_bytes",
                          wraps=library._streamed_arrow_bytes) as scan:
            first = library._arrow_bytes(self.table)
            second = library._arrow_bytes(self.table)
        self.assertEqual(first, second)
        self.assertEqual(scan.call_count, 2, "主表和一个分区只应在首次读取时各扫描一次")

    def test_fts_metadata_failure_is_explicitly_degraded(self):
        main = SimpleNamespace(count_rows=lambda: 1, version=1,
                               list_indices=Mock(side_effect=RuntimeError("broken")))
        part = SimpleNamespace(count_rows=lambda: 1,
                               list_indices=lambda: [SimpleNamespace(name="vector_idx")])
        db = SimpleNamespace(list_tables=lambda: SimpleNamespace(tables=["vec_test"]),
                             open_table=lambda name: part)
        with patch("lancedb.connect", return_value=db), patch.object(library, "_arrow_bytes", return_value=None):
            health = library.index_health(main)
        self.assertEqual(health["status"], "degraded")
        self.assertIsNone(health["fts_index"])
        self.assertIsNone(health["data_bytes"])
        self.assertIn("FTS_INDEX_UNAVAILABLE", [w["code"] for w in health["warnings"]])
        self.assertIn("DATA_SIZE_UNAVAILABLE", [w["code"] for w in health["warnings"]])

    def test_unreadable_partition_never_returns_partial_data_size(self):
        main = SimpleNamespace(version=1)
        parts = {name: SimpleNamespace(version=1, uri=name) for name in ("vec_good", "vec_bad")}
        db = SimpleNamespace(list_tables=lambda: SimpleNamespace(tables=list(parts)),
                             open_table=parts.__getitem__)
        with patch("lancedb.connect", return_value=db), patch.object(
                library, "_streamed_arrow_bytes", side_effect=[100, 50, RuntimeError("broken")]):
            self.assertIsNone(library._arrow_bytes(main))

    def test_missing_table_reports_missing(self):
        health = library.index_health(None)
        self.assertEqual(health["status"], "missing")
        self.assertEqual(health["warnings"][0]["code"], "INDEX_MISSING")

    def test_skipped_files_from_history_are_surfaced(self):
        ingest.ensure_fts_index(self.table)
        history = self.root / "ingest_history.json"
        history.write_text(json.dumps([{
            "time": "2026-11-10T10:00:00", "added": 3, "removed": 0, "chunks": 60,
            "elapsed": 1.5, "skipped": ["a/empty.pdf", "b/scan-only.pdf"], "skipped_omitted": 8}]), encoding="utf-8")
        health = library.index_health(self.table)
        self.assertEqual(health["last_ingest"]["skipped"], 10)
        self.assertEqual(health["last_ingest"]["skipped_omitted"], 8)
        self.assertEqual(health["last_ingest"]["skipped_examples"], ["a/empty.pdf", "b/scan-only.pdf"])
        codes = [w["code"] for w in health["warnings"]]
        self.assertIn("FILES_SKIPPED", codes)
        warning = next(w for w in health["warnings"] if w["code"] == "FILES_SKIPPED")
        self.assertIn("10 个文件", warning["message"])

    def test_no_history_is_not_an_ingest_record(self):
        health = library.index_health(self.table)
        self.assertIsNone(health["last_ingest"])

    def test_health_never_raises_on_broken_paths(self):
        """健康度采集失败不能拖垮 status 接口。"""
        broken = self.root / "not-a-directory"
        broken.touch()
        with patch.object(library.config, "DB_PATH", str(broken / "index.lance")):
            health = library.index_health(self.table)
        self.assertIn("status", health)
        self.assertIn("warnings", health)


@integration
class StatusIntegrationTest(unittest.TestCase):
    def test_status_payload_contains_health(self):
        """status 必须带上 health 字段,否则前端/客户端看不到诊断。"""
        from backend import agent_api

        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        with patch.multiple(library.config, DB_PATH=str(root / "index.lance"), PDF_ROOT=str(root / "manuals"),
                            EXTERNAL_ROOT=str(root / "external"), SETTINGS_FILE=root / "settings.json"):
            payload = agent_api.status()
        self.assertIn("health", payload)
        self.assertIn("status", payload["health"])
        self.assertIsInstance(payload["health"]["warnings"], list)


# ingest_history
# 索引历史必须写入持久数据目录,而不是容器临时层。
#
# 线上现象:资料库的“索引历史”一直为空。原因是 ingest/main/library 各自从代码根目录
# (/app/ingest_history.json)读写;容器重建后文件消失,运行数据没有进入 data/ 挂载。

@integration
class IngestHistoryTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.db_path = self.root / "index.lance"
        self.settings = self.root / "data" / "settings.json"
        self.patchers = [
            patch.object(config, "DB_PATH", str(self.db_path)),
            patch.object(config, "SETTINGS_FILE", self.settings),
        ]
        for patcher in self.patchers:
            patcher.start()
            self.addCleanup(patcher.stop)
        library.reset_table()
        self.addCleanup(library.reset_table)

    def test_history_is_written_under_mounted_data_directory(self):
        ingest._append_history(2, 0, 42, 1.5, [])
        path = library.ingest_history_file()
        self.assertEqual(path, self.settings.parent / "ingest_history.json")
        self.assertTrue(path.exists())
        records = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(len(records), 1)
        self.assertEqual((records[0]["added"], records[0]["chunks"]), (2, 42))

    def test_legacy_container_history_is_preserved_on_next_write(self):
        legacy = self.root / "ingest_history.json"
        legacy.write_text(json.dumps([{"time": "old", "added": 1, "chunks": 10}]), encoding="utf-8")
        self.assertEqual(library.read_ingest_history()[0]["time"], "old")

        ingest._append_history(3, 0, 60, 2.0, [])
        records = library.read_ingest_history()
        self.assertEqual([r["time"] for r in records][:1], ["old"])
        self.assertEqual(records[-1]["added"], 3)
        self.assertTrue(library.ingest_history_file().exists())
        self.assertEqual(len(records), 2)

    def test_history_is_bounded_and_atomic(self):
        for i in range(105):
            library.append_ingest_history({"time": str(i), "added": 1})
        records = library.read_ingest_history()
        self.assertEqual(len(records), 100)
        self.assertEqual(records[0]["time"], "5")
        self.assertEqual(records[-1]["time"], "104")
        self.assertFalse(list(self.settings.parent.glob("*.tmp")))

    def test_valid_legacy_json_is_also_limited_to_latest_hundred_records(self):
        path = library.ingest_history_file()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps([{"time": str(i)} for i in range(105)]), encoding="utf-8")
        records = library.read_ingest_history()
        self.assertEqual(len(records), library.MAX_INGEST_HISTORY_RECORDS)
        self.assertEqual(records[0]["time"], "5")
        self.assertEqual(records[-1]["time"], "104")

    def test_history_size_is_bounded_by_dropping_oldest_summaries(self):
        for i in range(100):
            library.append_ingest_history({
                "time": f"2026-11-10T10:{i:02}:00", "added": 1,
                "skipped": [f"category-{i}/manual-{j}.pdf" for j in range(100)],
            })
        path = library.ingest_history_file()
        self.assertLessEqual(path.stat().st_size, library.MAX_INGEST_HISTORY_BYTES)
        records = library.read_ingest_history()
        self.assertLessEqual(len(records), library.MAX_INGEST_HISTORY_RECORDS)
        self.assertEqual(records[-1]["time"], "2026-11-10T10:99:00")

    def test_single_large_record_keeps_counts_and_bounds_path_list(self):
        ingest._append_history(1, 0, 1, 0.5, ["x" * 512] * 2000)
        path = library.ingest_history_file()
        self.assertLessEqual(path.stat().st_size, library.MAX_INGEST_HISTORY_BYTES)
        record = library.read_ingest_history()[-1]
        self.assertEqual(record["added"], 1)
        self.assertEqual(len(record["skipped"]), library.MAX_INGEST_SKIPPED)
        self.assertEqual(record["skipped_omitted"], 2000 - library.MAX_INGEST_SKIPPED)
        # 再入库一次后,已省略的数量不能被重复归一化弄丢。
        ingest._append_history(2, 0, 2, 0.3, [])
        self.assertEqual(library.read_ingest_history()[0]["skipped_omitted"],
                         2000 - library.MAX_INGEST_SKIPPED)

    def test_oversized_or_corrupt_json_is_not_partially_parsed(self):
        path = library.ingest_history_file()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b'[' + b'x' * (library.MAX_INGEST_HISTORY_BYTES + 1))
        self.assertEqual(library.read_ingest_history(), [])
        path.write_text('{"not": "a list"}', encoding="utf-8")
        self.assertEqual(library.read_ingest_history(), [])
        path.write_text('[{"time": "ok"},', encoding="utf-8")
        self.assertEqual(library.read_ingest_history(), [])

    def test_non_finite_numbers_do_not_produce_nonstandard_json(self):
        library.write_ingest_history([{"time": "x", "elapsed": float("nan"), "added": 1}])
        raw = library.ingest_history_file().read_text(encoding="utf-8")
        self.assertNotIn("NaN", raw)
        self.assertNotIn("elapsed", json.loads(raw)[0])

    def test_stats_endpoint_reads_persistent_history(self):
        db = lancedb.connect(str(self.db_path))
        db.create_table("chunks", data=pa.Table.from_pylist([
            {"file": "cat/a.pdf", "category": "cat", "model_no": "M1", "c_id": "",
             "version": "", "md5": "x", "page": 1, "text": "text"},
        ]))
        ingest._append_history(1, 0, 1, 0.2, [])
        with TestClient(main.app) as client:
            response = client.get("/api/stats")
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(len(payload["history"]), 1)
        self.assertEqual(payload["history"][0]["added"], 1)
        self.assertEqual(payload["files"], 1)


if __name__ == "__main__":
    unittest.main()
