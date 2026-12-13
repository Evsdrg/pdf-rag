"""离线数据包回归:还原边界、整体预检和商品关联随所选原件迁移。"""
import hashlib
import json
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import lancedb
import zstandard as zstd

from backend import bundle, config, library, provider_bindings


def document(rel, data):
    return {"file": rel, "md5": hashlib.md5(data).hexdigest(),
            "origin": "external" if rel.startswith("external/") else "pdf_root"}


def binding(rel, data, product):
    return {"provider": "lcsc", "external_id": product, "document_id": "doc-1",
            "name": "manual.pdf", "file": rel, "md5": hashlib.md5(data).hexdigest(),
            "sha256": hashlib.sha256(data).hexdigest(), "size": len(data)}


class BundleDocumentsTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.internal = self.root / "manuals"
        self.external = self.root / "external"
        self.index = self.root / "index.lance"
        for path in (self.internal, self.external, self.index):
            path.mkdir()
        (self.index / "local").write_bytes(b"old index")
        self.archive = self.root / "bundle.tar.zst"
        self.settings = self.root / "settings.json"
        self.original = b'{"rrf_k": 60, "embed_model": "local-model"}'
        self.settings.write_bytes(self.original)
        paths = patch.multiple(config, PDF_ROOT=str(self.internal), EXTERNAL_ROOT=str(self.external),
                               DB_PATH=str(self.index), SETTINGS_FILE=self.settings,
                               _loaded=False, _overrides={})
        paths.start()
        self.addCleanup(paths.stop)
        config.reload()

    def _pack(self, files, *, documents=None, with_index=True, bindings=None, **extra):
        manifest = {"format": bundle.BUNDLE_FORMAT, "version": bundle.BUNDLE_VERSION,
                    "embedding": {"model": "other-model", "dim": 256},
                    "provider": {"embed_model": "other-model"},
                    "documents": documents if documents is not None else
                    [document(rel, data) for rel, data in files.items()],
                    "includes_documents": True, "includes_external_documents": True,
                    "includes_provider_bindings": bool(bindings), **extra}
        with self.archive.open("wb") as fh, zstd.ZstdCompressor().stream_writer(fh) as stream, \
                tarfile.open(fileobj=stream, mode="w|") as tar:
            bundle._tar_add_bytes(tar, bundle.MANIFEST_NAME, json.dumps(manifest).encode())
            if with_index:
                bundle._tar_add_bytes(tar, "index/incoming", b"new index")
            bundle._tar_add_bytes(tar, bundle.SETTINGS_NAME, b'{"rrf_k": 42}')
            for rel, data in files.items():
                bundle._tar_add_bytes(tar, f"docs/{rel}", data)
            if bindings:
                payload = {"version": 1, "bindings": bindings}
                bundle._tar_add_bytes(tar, bundle.SOURCE_BINDINGS_NAME, json.dumps(payload).encode())

    def _assert_local_state_unchanged(self):
        self.assertEqual(self.settings.read_bytes(), self.original)
        self.assertEqual(config.get("rrf_k"), 60)
        self.assertEqual(config.get("embed_model"), "local-model")
        self.assertEqual((self.index / "local").read_bytes(), b"old index")
        self.assertFalse(list(self.root.glob("index.lance.bak-*")))

    def test_documents_only_ignores_provider_and_model_compatibility(self):
        for apply_provider in (True, False):
            with self.subTest(apply_provider=apply_provider):
                rel = f"manual-{apply_provider}.pdf"
                self._pack({rel: b"manual"}, with_index=False)
                with patch.object(bundle, "apply_provider_config") as apply, \
                        patch.object(config, "reload") as reload_config:
                    result = bundle.import_bundle(self.archive, replace_index=False,
                                                  apply_provider=apply_provider)
                self.assertTrue(result["ok"], result)
                apply.assert_not_called()
                reload_config.assert_not_called()
                self.assertEqual(result["provider_applied"], {})
                self.assertEqual(result["partition_priority"], [])
                self.assertFalse(result["index_replaced"])
                self.assertEqual((self.internal / rel).read_bytes(), b"manual")
                self._assert_local_state_unchanged()

    def test_documents_only_never_overwrites_a_different_internal_file(self):
        (self.internal / "z.pdf").write_bytes(b"old")
        self._pack({"a.pdf": b"first", "z.pdf": b"new"})
        result = bundle.import_bundle(self.archive, replace_index=False)
        self.assertFalse(result["ok"])
        self.assertFalse((self.internal / "a.pdf").exists())
        self.assertEqual((self.internal / "z.pdf").read_bytes(), b"old")
        self._assert_local_state_unchanged()

    def test_documents_only_still_rejects_unknown_format(self):
        self._pack({"a.pdf": b"manual"}, format="unknown")
        self.assertFalse(bundle.import_bundle(self.archive, replace_index=False)["ok"])
        self.assertFalse((self.internal / "a.pdf").exists())
        self._assert_local_state_unchanged()

    def test_missing_required_index_does_not_restore_anything(self):
        self._pack({"a.pdf": b"manual"}, with_index=False)
        result = bundle.import_bundle(self.archive)
        self.assertFalse(result["ok"])
        self.assertFalse((self.internal / "a.pdf").exists())
        self._assert_local_state_unchanged()

    def test_late_conflict_leaves_prior_files_config_and_index_intact(self):
        (self.internal / "a.pdf").write_bytes(b"old")
        (self.external / "last.pdf").write_bytes(b"local")
        self._pack({"a.pdf": b"new", "b/first.pdf": b"first", "external/last.pdf": b"incoming"})
        result = bundle.import_bundle(self.archive)
        self.assertFalse(result["ok"])
        self.assertIn("拒绝覆盖", result["error"])
        self.assertEqual((self.internal / "a.pdf").read_bytes(), b"old")
        self.assertFalse((self.internal / "b").exists())
        self.assertEqual((self.external / "last.pdf").read_bytes(), b"local")
        self._assert_local_state_unchanged()

    def test_preflight_hashes_even_when_target_already_matches_manifest(self):
        (self.internal / "z.pdf").write_bytes(b"expected")
        self._pack({"a.pdf": b"first", "z.pdf": b"damaged"},
                   documents=[document("a.pdf", b"first"), document("z.pdf", b"expected")])
        result = bundle.import_bundle(self.archive)
        self.assertFalse(result["ok"])
        self.assertIn("md5", result["error"])
        self.assertFalse((self.internal / "a.pdf").exists())
        self._assert_local_state_unchanged()

    def test_bad_later_path_or_hash_fails_before_any_write(self):
        (self.internal / "blocked").write_bytes(b"not a directory")
        (self.internal / "outside").symlink_to(self.root, target_is_directory=True)
        for last in (document("outside/z.pdf", b"z"), document("blocked/z.pdf", b"z"),
                     document("../z.pdf", b"z"), {**document("z.pdf", b"z"), "md5": "?" * 32},
                     {**document("z.pdf", b"z"), "origin": "external"}):
            with self.subTest(last=last):
                self._pack({"a.pdf": b"first", last["file"]: b"z"},
                           documents=[document("a.pdf", b"first"), last])
                result = bundle.import_bundle(self.archive)
                self.assertFalse(result["ok"])
                self.assertFalse((self.internal / "a.pdf").exists())
                self.assertFalse((self.root / "z.pdf").exists())
                self._assert_local_state_unchanged()

    def test_full_restore_preserves_settings_order_and_skips_equal_files(self):
        (self.internal / "a.pdf").write_bytes(b"old")
        (self.external / "z.pdf").write_bytes(b"same")
        self._pack({"a.pdf": b"new", "b.md": b"text", "external/z.pdf": b"same"})
        result = bundle.import_bundle(self.archive)
        self.assertTrue(result["ok"], result)
        self.assertEqual((result["documents_written"], result["documents_skipped"]), (2, 1))
        self.assertEqual((self.internal / "a.pdf").read_bytes(), b"new")
        self.assertEqual((self.internal / "b.md").read_bytes(), b"text")
        self.assertEqual((self.index / "incoming").read_bytes(), b"new index")
        self.assertEqual(config.get("rrf_k"), 42)
        self.assertEqual(config.get("embed_model"), "other-model")

    def _export(self, docs, rows, internal, external):
        with patch.object(bundle, "_manifest", return_value={"documents": docs}), \
                patch.object(provider_bindings, "export_payload",
                             return_value={"version": 1, "bindings": rows}) as read:
            result = bundle.export_bundle(self.archive, include_docs=internal, include_external=external)
            if not external:
                read.assert_not_called()
        with self.archive.open("rb") as fh, zstd.ZstdDecompressor().stream_reader(fh) as stream, \
                tarfile.open(fileobj=stream, mode="r|") as tar:
            entries = {m.name: tar.extractfile(m).read() for m in tar if m.isfile()}
        self.assertEqual(result["manifest"]["includes_provider_bindings"],
                         bundle.SOURCE_BINDINGS_NAME in entries)
        packed = json.loads(entries[bundle.SOURCE_BINDINGS_NAME])["bindings"] \
            if bundle.SOURCE_BINDINGS_NAME in entries else []
        return {k for k in entries if k.startswith("docs/")}, packed

    def test_export_bindings_require_opt_in_and_exact_selected_source(self):
        data = b"same content in both roots"
        (self.internal / "a.pdf").write_bytes(data)
        (self.external / "b.pdf").write_bytes(data)
        docs = [document("a.pdf", data), document("external/b.pdf", data)]
        rows = [binding("a.pdf", data, "C1"), binding("external/b.pdf", data, "C2")]
        for internal, external in ((False, False), (True, False), (False, True), (True, True)):
            with self.subTest(internal=internal, external=external):
                files, packed = self._export(docs, rows, internal, external)
                expected = ({"docs/a.pdf"} if internal else set()) | \
                           ({"docs/external/b.pdf"} if external else set())
                self.assertEqual(files, expected)
                self.assertEqual(packed, [r for r in rows if external and "docs/" + r["file"] in files])

    def test_missing_or_stale_binding_cannot_borrow_another_pdf(self):
        data = b"duplicate"
        (self.external / "copy.pdf").write_bytes(data)
        (self.internal / "other.pdf").write_bytes(data)
        docs = [document(rel, data) for rel in ("external/copy.pdf", "external/gone.pdf",
                                                "other.pdf", "missing.pdf")]
        rows = [binding("external/gone.pdf", data, "C1"), binding("missing.pdf", data, "C2"),
                {**binding("external/copy.pdf", data, "C3"), "sha256": "0" * 64},
                binding("other.pdf", b"old", "C4")]
        files, packed = self._export(docs, rows, True, True)
        self.assertEqual(files, {"docs/external/copy.pdf", "docs/other.pdf"})
        self.assertEqual(packed, [])

    def test_import_only_merges_verified_bindings_for_packaged_files(self):
        data = b"same"
        (self.internal / "not-packed.pdf").write_bytes(data)
        files = {"a.pdf": data, "external/b.pdf": data}
        docs = [document(rel, data) for rel in (*files, "not-packed.pdf")]
        rows = [binding("a.pdf", data, "C1"), binding("external/b.pdf", data, "C2"),
                binding("not-packed.pdf", data, "C3"),
                {**binding("a.pdf", data, "C4"), "sha256": "0" * 64}]
        self._pack(files, documents=docs, bindings=rows)
        result = bundle.import_bundle(self.archive)
        self.assertEqual(result["provider_bindings_merged"], 2)
        self.assertEqual([row["external_id"] for row in provider_bindings.list_bindings()],
                         ["C1", "C2"])

    def test_index_only_or_no_opt_in_cannot_attach_to_existing_pdf(self):
        data = b"existing"
        (self.internal / "a.pdf").write_bytes(data)
        for restore_docs, opt_in in ((False, True), (True, False)):
            with self.subTest(restore_docs=restore_docs, opt_in=opt_in):
                self._pack({"a.pdf": data}, bindings=[binding("a.pdf", data, "C1")],
                           includes_external_documents=opt_in)
                result = bundle.import_bundle(self.archive, restore_docs=restore_docs,
                                              replace_index=not restore_docs)
                self.assertTrue(result["ok"], result)
                self.assertEqual(result["provider_bindings_merged"], 0)
                self.assertEqual(provider_bindings.list_bindings(), [])

    def test_round_trip_both_roots_shared_content_and_multiple_products(self):
        data = b"same manual in both roots"
        (self.internal / "a.pdf").write_bytes(data)
        (self.external / "b.pdf").write_bytes(data)
        paths = ["a.pdf", "external/b.pdf"]
        db = lancedb.connect(config.DB_PATH)
        db.create_table("chunks", data=[{**document(rel, data), "page": 0, "text": "manual"}
                                        for rel in paths])
        for product, rel in (("C1", paths[0]), ("C2", paths[1]), ("C3", paths[0])):
            provider_bindings.bind_document(**binding(rel, data, product))
        with patch.object(provider_bindings, "document_hashes",
                          wraps=provider_bindings.document_hashes) as hashes:
            exported = bundle.export_bundle(self.archive, include_docs=True, include_external=True)
            self.assertEqual(hashes.call_count, 2)
        self.assertTrue(exported["manifest"]["includes_provider_bindings"])
        self.assertEqual(exported["manifest"]["counts"], {"documents": 2, "chunks": 2})
        with patch.multiple(config, PDF_ROOT=str(self.root / "dest-internal"),
                            EXTERNAL_ROOT=str(self.root / "dest-external"),
                            SETTINGS_FILE=self.root / "dest" / "settings.json",
                            DB_PATH=str(self.root / "dest-index.lance")):
            imported = bundle.import_bundle(self.archive)
            self.assertTrue(imported["ok"], imported)
            self.assertEqual(imported["documents_written"], 2)
            self.assertEqual(imported["provider_bindings_merged"], 3)
            self.assertEqual({row["external_id"]: row["file"] for row in provider_bindings.list_bindings()},
                             {"C1": paths[0], "C2": paths[1], "C3": paths[0]})
            self.assertEqual(bundle._indexed_files(), exported["manifest"]["documents"])

    def test_metadata_scan_projects_columns_and_count_uses_table_metadata(self):
        with patch("lancedb.connect") as connect, patch.object(library, "scan_arrow") as scan:
            db = connect.return_value
            db.list_tables.return_value = ["chunks"]
            table = db.open_table.return_value
            table.to_arrow.side_effect = AssertionError("不能读取整张 chunks 表")
            table.count_rows.return_value = 3
            scan.return_value.to_pylist.return_value = [
                {"file": "a.pdf", "page": 2, "md5": "a"},
                {"file": "external/b.pdf", "page": 0, "md5": "b"},
                {"file": "a.pdf", "page": 0, "md5": "a"}]
            self.assertEqual(bundle._indexed_files(), [
                {"file": "a.pdf", "pages": 3, "md5": "a", "origin": "pdf_root"},
                {"file": "external/b.pdf", "pages": 1, "md5": "b", "origin": "external"}])
            scan.assert_called_once_with(table, ["file", "page", "md5"])
            self.assertEqual(bundle._chunk_count(), 3)
