"""多存储根离线回归：隔离设置、手册、LanceDB、状态与待补清单，禁止联网。"""
import hashlib
import json
import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch
import pymupdf
from tests.fixtures import symlink_or_skip
from backend import (
    agent_api,
    archive_layout,
    archive_rules,
    bundle,
    config,
    doc_utils,
    document_import,
    ingest,
    ingest_recovery,
    library,
    provider_bindings,
    scope,
    vecstore,
)
from tests.fixtures import integration, offline_network


@integration
class StorageRootsTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.internal, self.default, self.lab = [self.root / name for name in ("manuals", "outside", "device")]
        for root in (self.internal, self.default, self.lab):
            root.mkdir()
        self.archive = self.root / "bundle.tar.zst"
        self.enterContext(patch.multiple(
            config, PDF_ROOT=str(self.internal), EXTERNAL_ROOT=str(self.default),
            EXTERNAL_ROOTS_JSON=json.dumps({"lab": str(self.lab)}), DB_PATH=str(self.root / "index.lance"),
            SETTINGS_FILE=self.root / "settings.json", _loaded=True, _overrides={}))
        config.override_local(dict(embed_model="fixture", embed_dimensions=4, extract_workers=1,
                                   embed_workers=1, ocr_min_chars=0, min_chars_per_page=0))
        self.enterContext(patch.multiple(ingest, STATE_FILE=str(self.root / "state.json"),
                                         LOCK_FILE=str(self.root / "ingest.lock")))
        self.enterContext(offline_network("no network"))
        self.enterContext(patch.object(ingest, "ProcessPoolExecutor", side_effect=lambda n, **_: ThreadPoolExecutor(n)))
        self.enterContext(patch.object(ingest.ocr_queue, "OCRPool"))
        self.enterContext(patch.object(ingest, "_new_client", side_effect=AssertionError("no model")))
        self.embed = self.enterContext(patch.object(ingest, "embed_file", side_effect=lambda rel, chunks, _: [
            {"text": text, "page": page, "vector": [1., 2., 3., 4.]} for text, page in chunks]))
        self.enterContext(patch.object(ingest, "_auto_optimize"))
        self.enterContext(patch.object(ingest, "_refresh_entity_snapshot"))
        library.ingest_history_file().write_text("[]", encoding="utf-8")  # 不查找工作区的旧历史
        library.reset_table()
        self.addCleanup(library.reset_table)

    @staticmethod
    def put(root, rel, content):
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        return path

    @staticmethod
    def rows():
        return {row["file"]: row for row in library.get_table().to_arrow().to_pylist()}

    @staticmethod
    def versions():
        db = library.get_db()
        return {name: db.open_table(name).version for name in library.db_table_names(db)}

    def test_mapping_and_reserved_namespace(self):
        self.assertEqual(doc_utils.source_roots(),
                         (os.path.realpath(self.internal), os.path.realpath(self.default)))
        self.assertEqual(doc_utils.external_roots(),
                         {"default": str(self.default.resolve()), "lab": str(self.lab.resolve())})
        for key, root, prefix in (("default", self.default, "external/"), ("lab", self.lab, "external/@roots/lab/")):
            rel = "user/分类/same.pdf"
            logical = prefix + rel
            self.assertEqual(doc_utils.external_prefix(key), prefix)
            self.assertEqual(doc_utils.external_parts(logical), (key, rel))
            self.assertEqual(Path(doc_utils.resolve_source(logical.replace("/", "\\"))), (root / rel).resolve())
            self.assertEqual(doc_utils.source_relative(root, root / rel, external=True), logical)
            self.assertEqual(ingest.source_root(logical), str(root.resolve()))
        for rel in ("ordinary.pdf", "external", "external/", "external/@roots", "external/@roots/lab",
                    "external/@roots/default/x.pdf", "external/@roots/absent/x.pdf", "external/@roots//x.pdf",
                    "external/@roots/lab/../x.pdf", "external/@roots/lab/C:/x.pdf", "external/./@roots/lab/x.pdf",
                    "external\\@roots\\lab\\..\\x.pdf", "external/@roots/lab//x.pdf"):
            with self.subTest(rel=rel), self.assertRaises(FileNotFoundError):
                doc_utils.external_parts(rel)
            if rel.startswith("external/"):
                with self.assertRaises(FileNotFoundError):
                    doc_utils.resolve_source(rel)
        with self.assertRaises(ValueError):
            doc_utils.external_prefix("absent")
        with self.assertRaises(ValueError):
            doc_utils.source_relative(self.default, self.default / "@roots/lab/x.pdf", external=True)
        with self.assertRaises(ValueError):
            doc_utils.source_relative(self.internal, self.internal / "x.pdf", external=True)

    def test_configuration_rejects_malformed_duplicate_and_nested_roots(self):
        alias = self.root / "alias"
        symlink_or_skip(self, alias, self.lab, target_is_directory=True)
        bad = ["[", "[]", "null", '{"a":"/a","a":"/b"}', '{"lab":false}', '{"lab":"relative"}']
        bad += [json.dumps({key: str(self.lab)}) for key in ("", "default", "..", "a/b", "@roots", "a\\b")]
        bad += [json.dumps({"lab": str(self.lab), "other": str(path)}) for path in
                (self.root, self.internal, self.default / "child", self.lab / "sub", alias)]
        for raw in bad:
            with self.subTest(raw=raw), patch.object(config, "EXTERNAL_ROOTS_JSON", raw):
                with self.assertRaises(ValueError):
                    doc_utils.source_roots()
                with self.assertRaises(library.LibraryError) as error:
                    library.source_inventory([])
                self.assertEqual(error.exception.code, "SOURCE_UNAVAILABLE")

    def test_reserved_physical_directories_and_file_links_cannot_cross_sources(self):
        for root, rel in ((self.internal, "external/x.md"), (self.default, "@roots/lab/x.md")):
            path = self.put(root, rel, "conflict")
            with self.assertRaisesRegex(ValueError, "保留路径"):
                ingest.source_files()
            with self.assertRaises(library.LibraryError):
                library.source_inventory([])
            path.unlink()
            path.parent.rmdir()
        (self.default / "@roots").rmdir()
        source = self.put(self.internal, "x.md", "ordinary")
        symlink_or_skip(self, self.lab / "link.md", source)
        with self.assertRaises(FileNotFoundError):
            doc_utils.resolve_source("external/@roots/lab/link.md")
        with self.assertRaises(FileNotFoundError):
            ingest.run_external_sync()
        self.embed.assert_not_called()

    def test_legacy_default_missing_before_first_use_and_explicit_deletion(self):
        self.default.rmdir()
        with patch.object(config, "EXTERNAL_ROOTS_JSON", "{}"):
            self.put(self.internal, "notes.md", "internal")
            ingest._run_documents("full_sync", rebuild=True)
            self.assertEqual(agent_api.status()["source_files"], 1)
            self.assertFalse(self.default.exists())
            source = self.put(self.default, "LCSC/C1/legacy.md", "legacy")
            ingest.run_external_sync()
            self.assertEqual(self.rows()["external/LCSC/C1/legacy.md"]["category"], "LCSC")
            source.unlink()
            ingest.run_external_sync()
            self.assertEqual(set(self.rows()), {"notes.md"})

    def test_independent_sync_status_same_names_and_rebuild(self):
        rel = "MCU/ABC/same.md"
        expected = {rel: "ordinary", "external/" + rel: "default", "external/@roots/lab/" + rel: "named"}
        for root, text in zip((self.internal, self.default, self.lab), expected.values()):
            self.put(root, rel, text)
        self.put(self.lab, ".git/ignored.md", "ignored")
        ingest._run_documents("full_sync")
        self.assertEqual(set(self.rows()), {rel})
        status = agent_api.status()
        self.assertEqual((status["source_status"], status["source_files"], status["indexed_files"]), ("ok", 3, 1))
        self.assertEqual(status["unindexed_examples"], sorted(set(expected) - {rel}))
        self.put(self.internal, rel, "ordinary changed")
        ingest.run_external_sync()
        rows = self.rows()
        self.assertEqual({key: row["text"] for key, row in rows.items()}, expected)
        self.assertEqual(len({row["uid"] for row in rows.values()}), 3)
        self.assertEqual({row["category"] for row in rows.values()}, {"MCU"})
        self.assertEqual(agent_api.read_page("external/@roots/lab/" + rel, 1)["text"], "named")
        self.put(self.lab, "other.md", "other")
        (self.lab / rel).unlink()
        ingest._run_documents("full_sync")
        self.assertEqual(set(self.rows()), set(expected))
        status = agent_api.status()
        self.assertEqual(status["missing_source_examples"], ["external/@roots/lab/" + rel])
        ingest.run_external_sync()
        self.assertEqual(set(self.rows()), {rel, "external/" + rel, "external/@roots/lab/other.md"})
        self.embed.reset_mock()
        ingest._run_documents("full_sync", rebuild=True)
        self.embed.assert_not_called()
        self.assertEqual(agent_api.status()["missing_source_files"], 0)

    def test_two_named_roots_and_old_windows_rows_keep_independent_ownership(self):
        other = self.root / "other"
        self.put(other, "manual.md", "other")
        self.put(self.lab, "manual.md", "lab")
        named = "external/@roots/lab/manual.md"
        second = "external/@roots/lab42/manual.md"
        with patch.object(config, "EXTERNAL_ROOTS_JSON", json.dumps({"lab": str(self.lab), "lab42": str(other)})):
            ingest.run_external_sync()
            rows = self.rows()
            self.assertEqual(set(rows), {named, second})
            self.assertEqual((rows[second]["model_no"], rows[second]["category"]), ("", ""))
            # 旧索引保留反斜杠时，普通增量也不能清掉外部记录。
            old = second.replace("/", "\\")
            for table in (library.get_table(), vecstore.open_partition(library.get_db(), vecstore.current_slug())):
                table.update(where=f"file = '{second}'", values={"file": old})
            before = self.versions()
            with patch.object(config, "EXTERNAL_ROOTS_JSON", json.dumps({"lab": str(self.lab)})):
                ingest._run_documents("full_sync")
                with self.assertRaises((OSError, ValueError)):
                    ingest.run_external_sync()
            self.assertEqual(self.versions(), before)
            self.assertEqual(self.rows()[old]["text"], "other")
            ingest.run_external_sync()
            self.assertEqual(set(self.rows()), {named, second})

    def test_only_and_verified_category_with_user_directories_do_not_repeat_sync(self):
        rules = archive_rules.Rules(
            locations=[archive_rules.Location(id="default"),
                       archive_rules.Location(id="alice", root="lab", path="team/alice")],
            categories=[archive_rules.Category(id="ic", primary="芯片", secondary="接口")])
        layout = archive_layout.layout("C1", "ABC123", rules=rules, location="alice", category="ic",
                                       manufacturer="Vendor")
        with pymupdf.open() as doc:
            doc.new_page().insert_text((72, 72), "Fixture manual")
            data = doc.tobytes()
        named, stored = document_import.store_pdf("lcsc", "C1", "ABC123", data, hashlib.sha256(data).hexdigest(),
                                                   layout=layout)
        self.assertTrue(stored)
        prefix = "external/@roots/lab/team/alice/芯片"
        self.assertEqual(named, f"{prefix}/接口/Vendor/{layout.filename}")
        self.assertEqual((self.lab / "team/alice/芯片/接口/Vendor" / layout.filename).read_bytes(), data)
        legacy = "external/LCSC/C1/manual.pdf"
        old = Path(doc_utils.resolve_source(legacy))
        old.parent.mkdir(parents=True)
        old.write_bytes(data)
        for rel, category in ((named, layout.primary), (legacy, "")):
            md5, sha, _ = provider_bindings.document_hashes(doc_utils.resolve_source(rel))
            provider_bindings.bind_document(file=rel, provider="lcsc", external_id="C1", document_id=rel,
                                            md5=md5, sha256=sha, model_no="ABC123", archive_category=category)
        ingest._run_only([named])
        self.assertEqual(set(self.rows()), {named})
        ingest.run_external_sync()
        rows = self.rows()
        self.assertEqual(rows[legacy]["category"], "LCSC")
        self.assertEqual([rows[named][k] for k in ("category", "model_no", "c_id")], ["芯片", "ABC123", "C1"])
        self.embed.reset_mock()
        ingest.run_external_sync()
        ingest._run_documents("full_sync", rebuild=True)
        self.embed.assert_not_called()
        table = library.get_table()
        self.assertEqual(library.category_tree(table), {
            "芯片": [prefix, prefix + "/接口", prefix + "/接口/Vendor"],
            "LCSC": ["external/LCSC", "external/LCSC/C1"],
        })
        for target in (table, vecstore.open_partition(library.get_db(), vecstore.current_slug())):
            for category in ("芯片", prefix, prefix + "/接口/Vendor"):
                hits = scope.apply_filter(target.search(), category, None).select(["file"]).to_list()
                self.assertEqual(hits, [{"file": named}])
        bundle.export_bundle(self.archive, include_docs=False, include_external=True)
        dest = self.root / "new-device"
        dest.mkdir()
        with patch.multiple(config, EXTERNAL_ROOTS_JSON=json.dumps({"lab": str(dest)}),
                            SETTINGS_FILE=self.root / "new-data/settings.json"):
            result = bundle.import_bundle(self.archive, replace_index=False)
            self.assertTrue(result["ok"], result)
            self.assertEqual(result["provider_bindings_merged"], 2)
            self.assertEqual({b["file"]: b["archive_category"] for b in provider_bindings.list_bindings()},
                             {legacy: "", named: "芯片"})

    def test_external_sync_detects_changed_archive_category_without_repeated_work(self):
        rel = 'external/team/芯片/接口/manual.pdf'
        path = Path(doc_utils.resolve_source(rel))
        path.parent.mkdir(parents=True)
        with pymupdf.open() as doc:
            doc.new_page().insert_text((72, 72), 'Fixture manual')
            doc.save(path)
        md5, sha, _ = provider_bindings.document_hashes(path)
        binding = dict(file=rel, provider='lcsc', external_id='C1', document_id='a' * 64,
                       md5=md5, sha256=sha, model_no='ABC123')
        for category in ('芯片', '接口'):
            provider_bindings.bind_document(**binding, archive_category=category)
            ingest.run_external_sync()
            self.assertEqual(self.rows()[rel]['category'], category)
            self.assertFalse(provider_bindings.indexed_identity_changed(rel, md5, sha))
            self.embed.reset_mock()
            ingest.run_external_sync()
            self.embed.assert_not_called()

    def test_unconfigured_unreadable_missing_and_empty_mount_preserve_all_rows(self):
        self.put(self.lab, "manual.md", "named")
        self.put(self.default, "manual.md", "default")
        self.put(self.internal, "ordinary.md", "ordinary")
        ingest._run_documents("full_sync", rebuild=True)
        before = self.versions()
        self.embed.reset_mock()
        (self.default / "manual.md").unlink()  # 故障时不能顺手删除其他位置的行

        def assert_preserved():
            for job in (ingest.run_external_sync, lambda: ingest._run_documents("full_sync", rebuild=True)):
                with self.assertRaises((OSError, ValueError)):
                    job()
                self.assertEqual(self.versions(), before)
                state = json.loads(Path(ingest.STATE_FILE).read_text())
                self.assertEqual((state["phase"], state["removed"]), ("failed", 0))
            self.embed.assert_not_called()

        with patch.object(config, "EXTERNAL_ROOTS_JSON", "{}"):
            assert_preserved()
            status = agent_api.status()
            self.assertEqual((status["source_status"], status["indexed_files"]), ("unavailable", 3))
            self.assertEqual(status["warnings"][0]["code"], "SOURCE_UNAVAILABLE")
        access = os.access
        with patch.object(os, "access", side_effect=lambda path, mode: (
                Path(path).resolve() != self.lab.resolve() and access(path, mode))):
            assert_preserved()
        self.lab.rename(self.root / "offline")
        assert_preserved()
        ingest._run_documents("full_sync")  # 普通增量不扫描缺失的外部根
        self.assertFalse(self.lab.exists())
        self.assertEqual(self.versions(), before)
        self.lab.mkdir()
        assert_preserved()

    def test_pending_or_orphan_alone_also_protects_unconfigured_root(self):
        rel = "external/@roots/lab/same.md"
        self.put(self.lab, "same.md", "named")
        self.put(self.default, "same.md", "default")
        self.put(self.internal, "same.md", "internal")
        ingest._run_documents("full_sync", rebuild=True)
        db = library.get_db()
        db.open_table("chunks").delete(f"file = '{rel}'")
        with patch.object(config, "EXTERNAL_ROOTS_JSON", "{}"):
            for orphan in (True, False):
                if not orphan:
                    vecstore.open_partition(db, vecstore.current_slug()).delete(f"file = '{rel}'")
                    pending = ingest_recovery.Pending(db, vecstore.current_slug())
                    pending.save({rel})
                before = self.versions()
                with self.assertRaises((OSError, ValueError)):
                    ingest.run_external_sync()
                self.assertEqual(before, self.versions())
            with self.assertRaises(SystemExit):
                ingest._run_documents("full_sync")
            self.assertEqual(json.loads(pending.path.read_text()), [rel])
        ingest._run_documents("full_sync")
        self.assertEqual(self.rows()[rel]["text"], "named")
        self.assertFalse(pending.path.exists())

    def test_bundle_remaps_only_by_logical_id_and_preflights_all_destinations(self):
        rel = "IC/manual.md"
        for root, text in ((self.internal, "ordinary"), (self.default, "default"), (self.lab, "named")):
            self.put(root, rel, text)
        ingest._run_documents("full_sync", rebuild=True)
        exported = bundle.export_bundle(self.archive, include_external=True)
        self.assertEqual(exported["external_documents"], 2)
        self.assertNotIn(str(self.lab), json.dumps(exported["manifest"]))
        internal, default, lab = (self.root / name for name in ("new-src", "new-ext", "new-device"))
        dest_db = self.root / "new-index"
        marker = self.put(dest_db, "old", "old index")
        with patch.multiple(config, DB_PATH=str(dest_db), SETTINGS_FILE=self.root / "new-data/settings.json",
                            PDF_ROOT=str(internal), EXTERNAL_ROOT=str(default)):
            for location in ({}, {"lab": str(lab)}, {"lab": str(dest_db / "nested")}):
                with self.subTest(location=location), patch.object(config, "EXTERNAL_ROOTS_JSON", json.dumps(location)):
                    (dest_db / "nested").mkdir(exist_ok=True)
                    result = bundle.import_bundle(self.archive)
                    self.assertFalse(result["ok"], result)
                    self.assertEqual(marker.read_text(), "old index")
                    self.assertFalse(internal.exists() or default.exists() or lab.exists())
            lab.mkdir()
            with patch.object(config, "EXTERNAL_ROOTS_JSON", json.dumps({"lab": str(lab)})):
                conflict = self.put(lab, rel, "local")
                result = bundle.import_bundle(self.archive)
                self.assertFalse(result["ok"], result)
                self.assertEqual(conflict.read_text(), "local")
                self.assertFalse(internal.exists() or default.exists())
                conflict.unlink()
                result = bundle.import_bundle(self.archive)
                self.assertTrue(result["ok"], result)
                self.assertEqual(result["documents_written"], 3)
                self.assertEqual([(root / rel).read_text() for root in (internal, default, lab)],
                                 ["ordinary", "default", "named"])
                self.assertFalse((default / "@roots").exists())
                self.assertEqual(bundle._indexed_files(), exported["manifest"]["documents"])
                self.assertEqual(bundle.import_bundle(self.archive, replace_index=False)["documents_skipped"], 3)

    def test_export_does_not_follow_unconfigured_roots_or_require_unselected_originals(self):
        self.put(self.lab, "named.md", "named")
        self.put(self.internal, "ordinary.md", "ordinary")
        ingest._run_documents("full_sync", rebuild=True)
        self.lab.rename(self.root / "offline")
        bundle.export_bundle(self.archive, include_external=False)
        before = self.archive.read_bytes()
        for raw in (config.EXTERNAL_ROOTS_JSON, "{}"):
            with patch.object(config, "EXTERNAL_ROOTS_JSON", raw), self.assertRaises((OSError, ValueError)):
                bundle.export_bundle(self.archive, include_external=True)
            self.assertEqual(self.archive.read_bytes(), before)
            self.assertFalse(self.lab.exists())
        with patch.object(config, "PDF_ROOT", str(self.root / "dest")):
            result = bundle.import_bundle(self.archive, replace_index=False)
            self.assertTrue(result["ok"], result)
            self.assertEqual(result["documents_written"], 1)
            self.assertFalse(self.lab.exists())


if __name__ == "__main__":
    unittest.main()
