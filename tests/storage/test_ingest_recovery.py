"""Grouped storage tests; original test cases and fixtures retained."""
import argparse
import json
import os
import shutil
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch
import lancedb
import lancedb.index as LI
from backend import bundle, config, ingest, library, vecstore
from tests.fixtures import override_config
import time
from tests.fixtures import cleanup_temp_dir, setup_temp_lance
from tests.fixtures import integration


# ingest_recovery
# 入库故障注入:真实临时 LanceDB、Markdown 提取、本地假向量,不访问上游。

@integration
class IngestRecoveryTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.db_path = self.root / "index.lance"
        self.pdf, self.external = self.root / "manuals", self.root / "outside"
        self.pdf.mkdir()
        self.external.mkdir()
        self.state_path = self.root / "run_state.json"
        self.enterContext(patch.multiple(config, DB_PATH=str(self.db_path), PDF_ROOT=str(self.pdf),
                                         EXTERNAL_ROOT=str(self.external), SETTINGS_FILE=self.root / "settings.json",
                                         _loaded=False, _overrides={}))
        self.enterContext(patch.object(ingest, "STATE_FILE", str(self.state_path)))
        self.enterContext(override_config(embed_model="fixture", embed_dimensions=4, embed_workers=1,
                                          embed_input_type_doc="", extract_workers=1))
        # 保留生产提取/异常隔离逻辑,但不用子进程和 OCR 服务。
        self.enterContext(patch.object(ingest, "ProcessPoolExecutor",
                                       side_effect=lambda n, **_: ThreadPoolExecutor(n)))
        self.enterContext(patch.object(ingest.ocr_queue, "OCRPool"))
        self.enterContext(patch.object(ingest, "_refresh_entity_snapshot"))
        self.enterContext(patch.object(ingest, "_new_client"))
        self.embed = self.enterContext(patch.object(ingest, "embed_batch", side_effect=self.vectors))
        library.ingest_history_file().write_text("[]")  # 不回退读取工作区的旧历史
        self.history = self.enterContext(patch.object(library, "append_ingest_history",
                                                     wraps=library.append_ingest_history))
        self.db = lancedb.connect(str(self.db_path))
        self.slug = vecstore.current_slug()
        self.part = vecstore.partition_table_name(self.slug)
        self.a = self.pdf / "a.md"
        self.a.write_text("original")

    @staticmethod
    def vectors(client, texts, *, profile=None):
        return [[float(len(text)), 2.0, 3.0, 4.0] for text in texts]

    def run_job(self, **kwargs):
        args = argparse.Namespace(rebuild=False, force=None, only=None)
        vars(args).update(kwargs)
        ingest._run(args)

    def failed_job(self, job=None, **kwargs):
        self.state_path.unlink(missing_ok=True)
        self.history.reset_mock()
        with self.assertRaises((SystemExit, RuntimeError, OSError, ValueError)):
            (job or self.run_job)(**kwargs)
        self.assert_stats("failed", 0, 0)

    def assert_stats(self, phase, done, chunks, removed=0):
        state = json.loads(self.state_path.read_text())
        self.assertEqual((state["phase"], state["done"], state["chunks"], state["removed"]),
                         (phase, done, chunks, removed))
        history = self.history.call_args.args[0]
        self.assertEqual((history["status"], history["added"], history["chunks"], history["removed"]),
                         (phase, done, chunks, removed))
        self.assertEqual(history["total_files"], state["total_files"])
        self.assertEqual(history["error_count"], len(state["errors"]))
        self.assertEqual(history, library.read_ingest_history()[-1])
        if phase != "done":
            self.assertTrue(state["errors"] or state["skipped"])

    def rows(self, name):
        return self.db.open_table(name).to_arrow().to_pylist()

    def snapshot(self):
        return {name: (self.db.open_table(name).version, self.rows(name),
                       [idx.name for idx in self.db.open_table(name).list_indices()])
                for name in vecstore.table_names(self.db)}

    def test_rebuild_aborts_on_each_failure_with_live_tables_intact(self):
        self.run_job()
        before = self.snapshot()
        self.a.write_text("replacement")
        (self.pdf / "good.md").write_text("also new")
        extract = ingest.extract_one

        def bad_file(args):
            if args[0] == "a.md":
                raise ValueError("parse failed")
            return extract(args)

        for target, method, failure in (
                (ingest, "file_md5", OSError("unreadable")),
                (ingest, "extract_one", bad_file),
                (ingest, "embed_batch", RuntimeError("offline")),
                (ingest, "embed_batch", lambda *_: []),
                (vecstore, "add_rows", OSError("partition failed")),
                (ingest, "ensure_fts_index", RuntimeError("fts failed")),
                (vecstore, "upsert_partition_meta", OSError("meta failed"))):
            with self.subTest(method=method, failure=failure), patch.object(target, method, side_effect=failure):
                self.failed_job(rebuild=True)
                self.assertEqual(self.snapshot(), before)
                self.assertEqual({p.name for p in self.db_path.iterdir()}, {name + ".lance" for name in before})

    def test_rebuild_never_publishes_an_empty_or_skipped_source(self):
        self.run_job()
        before = self.snapshot()
        self.a.write_text("")
        self.failed_job(rebuild=True)
        self.assertEqual(self.snapshot(), before)
        self.a.unlink()
        self.failed_job(rebuild=True)
        self.assertEqual(self.snapshot(), before)

    def test_vector_only_rebuild_does_not_delete_live_data_on_failure(self):
        self.run_job()
        before = self.snapshot()
        for drop in (False, True):
            args = {"rebuild_vectors": "fixture", "drop_old_vectors": drop}
            for error in (RuntimeError("offline"), lambda *_, **kw: [], lambda *_, **kw: [[1.0]]):
                with self.subTest(drop=drop, error=error), patch.object(ingest, "embed_batch", side_effect=error):
                    with self.assertRaises((RuntimeError, ValueError)):
                        self.run_job(**args)
                    self.assertEqual(self.snapshot(), before)
                    self.assertFalse((self.db_path / library.INGEST_REBUILD_DIR).exists())

    def test_vector_only_rebuild_publishes_complete_batches_and_preserves_orphans_by_default(self):
        (self.pdf / "b.md").write_text("second")
        self.run_job()
        previous = self.db.open_table(self.part)
        orphan = {**self.rows(self.part)[0], "uid": "orphan", "file": "removed.md"}
        previous.add([orphan])
        other = vecstore.ensure_partition(self.db, "other", 4)
        other.add([orphan])
        vecstore.upsert_partition_meta(self.db, "other", model="other", blocks=1, files=1)
        before = self.snapshot()
        other_meta = vecstore.get_partition_meta(self.db, "other")
        with override_config(embed_batch=1), patch.object(ingest, "WRITE_FLUSH_CHUNKS", 1):
            self.embed.side_effect = [[[9., 0., 0., 0.]], RuntimeError("second batch failed")]
            with self.assertRaisesRegex(RuntimeError, "second batch"):
                self.run_job(rebuild_vectors="fixture", drop_old_vectors=False)
            self.assertEqual(self.snapshot(), before)
        self.embed.side_effect = lambda _, texts, **kw: [[9., 0., 0., 0.] for text in texts]
        for drop in (False, True):
            with self.subTest(drop=drop):
                self.run_job(rebuild_vectors="fixture", drop_old_vectors=drop)
                rows = self.rows(self.part)
                self.assertEqual(len(rows), 2 if drop else 3)
                self.assertEqual(orphan in rows, not drop)
                fresh = [r for r in rows if r["uid"] != "orphan"]
                self.assertEqual([r["vector"][0] for r in fresh], [9., 9.])
                self.assertEqual(self.snapshot()["chunks"], before["chunks"])
                self.assertEqual(self.snapshot()["vec_other"], before["vec_other"])
                self.assertEqual(vecstore.get_partition_meta(self.db, "other"), other_meta)
                current = vecstore.get_partition_meta(self.db, self.slug)
                self.assertEqual((current["blocks"], current["files"]), (len(rows), len(rows)))

    def test_rebuild_checks_space_before_embedding(self):
        self.run_job()
        before = self.snapshot()
        self.a.write_text("changed")
        self.embed.reset_mock()
        with patch.object(shutil, "disk_usage") as usage:
            usage.return_value.free = 0
            self.failed_job(rebuild=True)
        self.embed.assert_not_called()
        self.assertEqual(self.snapshot(), before)

    def test_rebuild_keeps_indexed_extra_partition_and_reuses_unchanged_vectors(self):
        ext = self.external / "x.md"
        ext.write_text("untouched")
        self.run_job()
        ingest.run_external_sync()
        other = vecstore.ensure_partition(self.db, "other", 4)
        other.add(self.rows(self.part))
        other.create_index("file", config=LI.BTree())
        vecstore.upsert_partition_meta(self.db, "other", model="other", dim=4, blocks=2, files=2)
        before = self.snapshot()["vec_other"]
        meta = vecstore.get_partition_meta(self.db, "other")
        self.a.unlink()
        (self.pdf / "new.md").write_text("replacement")
        self.embed.reset_mock()
        self.run_job(rebuild=True)
        self.assert_stats("done", 2, 2, 1)
        self.assertEqual([c.args[1] for c in self.embed.call_args_list], [["replacement"]])
        self.assertEqual(self.snapshot()["vec_other"], before)
        self.assertEqual(vecstore.get_partition_meta(self.db, "other"), meta)
        self.assertEqual(vecstore.get_partition_meta(self.db, self.slug)["files"], 2)
        self.assertEqual({r["file"] for r in self.rows(self.part)}, {"external/x.md", "new.md"})
        table = self.db.open_table("chunks")
        self.assertEqual(table.schema, ingest.schema())
        self.assertEqual(table.search("replacement", query_type="fts").limit(1).to_list()[0]["file"], "new.md")
        self.assertEqual({r["uid"] for r in self.rows("chunks")}, {r["uid"] for r in self.rows(self.part)})

    def test_rebuild_rolls_back_a_failed_final_rename(self):
        self.run_job()
        before = self.snapshot()
        self.a.write_text("replacement")
        replace = os.replace
        failed = []

        def fail_once(src, dst):
            if Path(dst).resolve() == (self.db_path / "chunks.lance").resolve() and not failed:
                failed.append(True)
                raise OSError("publish failed")
            return replace(src, dst)

        with patch.object(os, "replace", side_effect=fail_once):
            self.failed_job(rebuild=True)
        self.assertTrue(failed)
        self.assertEqual(self.snapshot(), before)
        self.run_job(rebuild=True)
        self.assertEqual(self.rows("chunks")[0]["text"], "replacement")

    def test_partial_batch_failure_and_same_hash_only_retry_just_the_failed_file(self):
        self.run_job()
        other = self.pdf / "other.md"
        other.write_text("second")
        add = vecstore.add_rows

        def fail_one(table, rows):
            if rows[0]["file"] == "a.md":
                raise OSError("write failed")
            add(table, rows)

        with patch.object(ingest, "WRITE_FLUSH_CHUNKS", 1), patch.object(vecstore, "add_rows", fail_one):
            with self.assertRaises((SystemExit, RuntimeError)):
                self.run_job(only=["a.md", "other.md"])
        self.assert_stats("partial", 1, 1)
        self.assertEqual(len(self.rows("chunks")), 2)
        self.assertEqual([r["file"] for r in self.rows(self.part)], ["other.md"])
        self.embed.reset_mock()
        self.run_job()
        self.assert_stats("done", 1, 1)
        self.assertEqual([c.args[1] for c in self.embed.call_args_list], [["original"]])
        self.assertEqual(len(self.rows(self.part)), 2)
        self.run_job()
        self.embed.assert_called_once()

    def test_partial_extraction_and_embedding_count_only_successful_files(self):
        (self.pdf / "bad.pdf").write_bytes(b"not a pdf")
        (self.pdf / "empty.md").write_text("")
        (self.pdf / "short.md").write_text("# first\n\n# second")
        self.embed.side_effect = lambda c, texts: self.vectors(c, texts[:1])
        with self.assertRaises((SystemExit, RuntimeError)):
            self.run_job()
        self.assert_stats("partial", 1, 1)
        self.assertEqual(self.history.call_args.args[0]["skipped"], ["empty.md"])
        self.assertEqual(self.history.call_args.args[0]["total_files"], 4)
        self.assertEqual([r["file"] for r in self.rows("chunks")], ["a.md"])

    def test_incremental_vector_failure_survives_restart_and_model_switch(self):
        with patch.object(vecstore, "add_rows", side_effect=OSError("write failed")):
            self.failed_job()
        self.assertEqual(len(self.rows("chunks")), 1)
        self.embed.reset_mock()
        with override_config(embed_model="different"):
            self.run_job()
        self.embed.assert_not_called()
        self.assertNotIn(vecstore.partition_table_name("different__4__"), vecstore.table_names(self.db))
        self.state_path.unlink()
        self.run_job()
        self.assert_stats("done", 1, 1)
        self.assertEqual(len(self.rows(self.part)), 1)
        self.run_job()
        self.embed.assert_called_once()

    def test_failed_vector_write_is_repaired_after_bundle_migration(self):
        with patch.object(vecstore, "add_rows", side_effect=OSError("write failed")):
            self.failed_job()
        pending = f".ingest-pending-{self.slug}.json"
        archive = self.root / "pending.tar.zst"
        bundle.export_bundle(archive, include_docs=False)
        self.assertIn("待补清单", "".join(bundle.inspect_bundle(archive)["warnings"]))

        # 新库只继承包内清单;目的地同名清单随旧库备份,不合并、不丢弃。
        target = self.root / "target.lance"
        target.mkdir()
        (target / pending).write_bytes(b'["local.md"]')
        with patch.object(config, "DB_PATH", str(target)):
            result = bundle.import_bundle(archive, restore_docs=False)
            self.assertTrue(result["ok"], result)
            self.assertEqual((Path(result["index_backup"]) / pending).read_bytes(), b'["local.md"]')
            self.assertEqual(json.loads((target / pending).read_bytes()), ["a.md"])
            self.embed.reset_mock()
            self.run_job()
            self.embed.assert_called_once()
            self.assertFalse((target / pending).exists())
            self.assertEqual(lancedb.connect(str(target)).open_table(self.part).count_rows(), 1)
            self.run_job()
            self.embed.assert_called_once()

    def test_ordinary_sync_repairs_external_pending_without_scanning_other_external_docs(self):
        self.run_job()
        ext = self.external / "x.md"
        ext.write_text("external first")
        with patch.object(vecstore, "add_rows", side_effect=OSError("write failed")):
            self.failed_job(ingest.run_external_sync)
        (self.external / "not-selected.md").write_text("not selected")
        self.embed.reset_mock()
        self.run_job()
        self.assert_stats("done", 1, 1)
        self.assertEqual([c.args[1] for c in self.embed.call_args_list], [["external first"]])
        self.assertEqual({r["file"] for r in self.rows(self.part)}, {"external/x.md", "a.md"})
        ext.write_text("external second")
        with patch.object(vecstore, "add_rows", side_effect=OSError("write failed")):
            self.failed_job(only=["external/x.md"])
        self.run_job()
        self.assertEqual({r["file"] for r in self.rows(self.part)}, {"external/x.md", "a.md"})
        self.assertEqual({r["file"] for r in self.rows("chunks")}, {"external/x.md", "a.md"})

    def test_missing_external_root_is_not_an_empty_sync_or_rebuild(self):
        self.run_job()
        (self.external / "x.md").write_text("external")
        ingest.run_external_sync()
        before = self.snapshot()
        self.external.rename(self.root / "unmounted")
        self.failed_job(ingest.run_external_sync)
        self.assertFalse(self.external.exists())
        self.failed_job(rebuild=True)
        self.run_job()
        self.assertEqual(self.snapshot(), before)

    def test_cli_skip_exits_nonzero_releases_lock_and_does_not_claim_success(self):
        self.a.write_text("")
        lock = self.root / "ingest.lock"
        with patch.object(ingest, "LOCK_FILE", str(lock)), patch("sys.argv", ["ingest"]):
            with self.assertRaises(SystemExit) as error:
                ingest.main()
        self.assertTrue(error.exception.code)
        self.assertFalse(lock.exists())
        self.assert_stats("failed", 0, 0)
        self.assertEqual(library.read_ingest_history()[-1]["skipped"], ["a.md"])

    def test_rebuild_reembeds_changed_extraction_even_with_same_md5_and_uid(self):
        self.run_job()
        original = self.rows("chunks")[0]
        extract = ingest.extract_one

        def reparse(args):
            return (*extract(args)[:-1], [("rescued by OCR", 0)])

        self.embed.reset_mock()
        with patch.object(ingest, "extract_one", side_effect=reparse):
            self.run_job(rebuild=True)
        current = self.rows("chunks")[0]
        self.assertEqual((current["uid"], current["md5"]), (original["uid"], original["md5"]))
        self.assertEqual(self.embed.call_args.args[1], ["rescued by OCR"])
        self.assertEqual(self.rows(self.part)[0]["vector"][0], len("rescued by OCR"))

    def test_interrupted_switch_is_undone_by_next_ingest_before_inventory(self):
        self.run_job()
        before = self.snapshot()
        archive = self.root / "complete.tar.zst"
        bundle.export_bundle(archive)
        self.a.write_text("replacement")
        replace = os.replace

        def stop_at_main(src, dst):
            if Path(dst).resolve() == (self.db_path / "chunks.lance").resolve():
                raise KeyboardInterrupt
            return replace(src, dst)

        # 模拟硬中断:发布已切换分区、移走旧主表,进程来不及运行 finally。
        with patch.object(os, "replace", side_effect=stop_at_main), \
             patch.object(ingest.ingest_recovery, "recover"), self.assertRaises(KeyboardInterrupt):
            self.run_job(rebuild=True)
        self.assertFalse((self.db_path / "chunks.lance").exists())
        with self.assertRaisesRegex(ValueError, "重建"):
            bundle.export_bundle(self.root / "partial.tar.zst", include_docs=False)
        result = bundle.import_bundle(archive)
        self.assertFalse(result["ok"], result)
        self.assertIn("重建", result["error"])
        self.assertEqual(self.a.read_text(), "replacement")
        self.assertFalse((self.db_path / "chunks.lance").exists())
        self.a.write_text("original")
        self.embed.reset_mock()
        self.run_job()
        self.embed.assert_not_called()
        self.assertEqual(self.snapshot(), before)
        self.assertEqual(bundle.export_bundle(archive)["documents"], 1)

    def test_vanished_external_pending_is_not_an_implicit_delete(self):
        self.run_job()
        ext = self.external / "pending.md"
        ext.write_text("vanished")
        with patch.object(vecstore, "add_rows", side_effect=OSError("interrupted")):
            self.failed_job(only=["external/pending.md"])
        ext.unlink()
        self.failed_job()
        self.assertEqual({r["file"] for r in self.rows("chunks")}, {"a.md", "external/pending.md"})
        ingest.run_external_sync()
        self.assert_stats("done", 0, 0, 1)
        self.run_job()
        self.assertEqual([r["file"] for r in self.rows("chunks")], ["a.md"])

    def test_orphan_cleanup_is_namespace_scoped_and_does_not_embed(self):
        self.run_job()
        (self.external / "x.md").write_text("external")
        ingest.run_external_sync()
        self.db.open_table("chunks").delete("file = 'a.md'")
        self.a.unlink()
        (self.external / "x.md").unlink()
        self.embed.reset_mock()
        self.run_job()
        self.assertEqual([r["file"] for r in self.rows(self.part)], ["external/x.md"])
        self.assertEqual([r["file"] for r in self.rows("chunks")], ["external/x.md"])
        ingest.run_external_sync()
        self.assert_stats("done", 0, 0, 1)
        self.assertEqual(self.rows(self.part), [])
        self.assertEqual(self.rows("chunks"), [])
        self.embed.assert_not_called()


# retrieval_optimizations
# 检索质量、并发召回、grep 下推与入库去碎片化的回归测试。

@integration
class IngestBatchingAndCompactTest(unittest.TestCase):
    setUp = setup_temp_lance

    tearDown = cleanup_temp_dir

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


if __name__ == "__main__":
    unittest.main()
