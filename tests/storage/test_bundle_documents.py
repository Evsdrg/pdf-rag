"""离线数据包回归:还原边界、整体预检和商品关联随所选原件迁移。"""
import errno
import hashlib
import json
import os
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import lancedb
import zstandard as zstd
from tests.fixtures import symlink_or_skip
from backend import bundle, config, library, provider_bindings
from tests.fixtures import integration


def document(rel, data):
    return {"file": rel, "md5": hashlib.md5(data).hexdigest(),
            "origin": "external" if rel.startswith("external/") else "pdf_root"}


def binding(rel, data, product):
    return {"provider": "lcsc", "external_id": product, "document_id": "doc-1",
            "name": "manual.pdf", "file": rel, "md5": hashlib.md5(data).hexdigest(),
            "sha256": hashlib.sha256(data).hexdigest(), "size": len(data)}


class BundleFixture(unittest.TestCase):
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

    def _pack(self, files, *, documents=None, with_index=True, index_files=None, bindings=None,
              settings=b'{"rrf_k": 42}', **extra):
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
            for rel, data in (index_files or {}).items():
                bundle._tar_add_bytes(tar, f"index/{rel}", data)
            if settings is not None:
                bundle._tar_add_bytes(tar, bundle.SETTINGS_NAME, settings)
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


@integration
class ReleaseIntegrityTest(BundleFixture):
    def test_release_ignores_backup_workspaces_but_keeps_active_pending_metadata(self):
        from tools import build_release
        stage = self.root / "release"
        for name in (".pdfrag-index-bak-old", ".bundle-stage"):
            (self.index / name).mkdir()
            (self.index / name / "stale").write_text("backup")
        pending = ".ingest-pending-fixture.json"
        (self.index / pending).write_text('["chip.md"]')
        build_release.stage_index(stage)
        self.assertEqual({p.name for p in (stage / "index.lance").iterdir()}, {"local", pending})
        (self.index / library.INGEST_REBUILD_DIR).mkdir()
        with self.assertRaisesRegex(ValueError, "重建"):
            build_release.stage_index(self.root / "incomplete")

    def test_release_copies_only_internal_docs_and_verifies_the_bytes(self):
        from tools import build_release
        stage = self.root / "release"
        manual = self.internal / "manual.md"
        manual.write_bytes(b"example")
        external = self.internal / "external"
        external.mkdir()
        (external / "guide.pdf").write_bytes(b"not an external manual")
        docs = [document("manual.md", b"example"), document("external/guide.pdf", b"unselected")]
        with patch.object(bundle, "_indexed_files", return_value=docs):
            self.assertEqual(build_release.stage_docs(stage), (1, []))
            self.assertEqual((stage / "pdf" / "manual.md").read_bytes(), b"example")
            self.assertFalse((stage / "pdf" / "external").exists())
            self.assertFalse(any("手册" in problem for problem in build_release.verify(stage, [])))
            self.assertFalse(any("手册" in problem for problem in build_release.verify(
                self.root / "no-docs", [], include_docs=False)))
            manual.write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "md5"):
                build_release.stage_docs(self.root / "other")


@integration
class BundleIntegrityTest(BundleFixture):
    def test_rebuild_in_package_blocks_index_restore_but_not_documents_only(self):
        # 旧包可能没有目录条目,只含 switching 下面的文件。
        self._pack({"a.md": b"manual"}, index_files={".ingest-rebuild/switching/chunks.lance/old": b"old"})
        result = bundle.import_bundle(self.archive)
        self.assertFalse(result["ok"], result)
        self.assertIn(".ingest-rebuild", result["error"])
        self._assert_local_state_unchanged()
        self.assertFalse((self.internal / "a.md").exists())
        self.assertFalse((self.index / ".ingest-rebuild").exists())

        local = self.index / ".ingest-rebuild" / "new"
        local.mkdir(parents=True)
        result = bundle.import_bundle(self.archive, replace_index=False)
        self.assertTrue(result["ok"], result)
        self.assertEqual((self.internal / "a.md").read_bytes(), b"manual")
        self.assertTrue(local.is_dir())
        self._assert_local_state_unchanged()

    def test_local_rebuild_blocks_migration_before_scanning_or_publishing(self):
        self._pack({"a.md": b"manual"})
        original = self.archive.read_bytes()
        work = self.index / ".ingest-rebuild"
        work.mkdir()
        with patch.object(bundle, "_manifest", wraps=bundle._manifest) as scan, \
                self.assertRaisesRegex(ValueError, "重建"):
            bundle.export_bundle(self.archive, include_docs=False)
        scan.assert_not_called()
        self.assertEqual(self.archive.read_bytes(), original)
        with patch.object(Path, "is_mount", return_value=True):
            result = bundle.import_bundle(self.archive)
        self.assertFalse(result["ok"], result)
        self.assertIn(".ingest-rebuild", result["error"])
        self.assertFalse((self.internal / "a.md").exists())
        self.assertEqual(set(self.index.iterdir()), {work, self.index / "local"})
        self._assert_local_state_unchanged()

    def test_export_refuses_stale_source_and_preserves_previous_archive(self):
        (self.external / "a.pdf").write_bytes(b"changed")
        self.archive.write_bytes(b"previous export")
        docs = [document("external/a.pdf", b"indexed")]
        before = set(self.root.iterdir())
        with patch.object(bundle, "_manifest", return_value={"documents": docs}), \
                self.assertRaisesRegex(ValueError, "md5.*external/a.pdf"):
            bundle.export_bundle(self.archive, include_docs=False, include_external=True)
        self.assertEqual(self.archive.read_bytes(), b"previous export")
        self.assertEqual(set(self.root.iterdir()), before)

    def test_export_hashes_the_stream_read_by_tar_not_an_earlier_scan(self):
        source = self.internal / "a.md"
        source.write_bytes(b"good")
        docs = [document("a.md", b"good")]
        addfile = tarfile.TarFile.addfile
        visible = []

        def change_at_read(tar, info, fileobj=None):
            if info.name == "docs/a.md":
                visible.append(self.archive.exists())
                source.write_bytes(b"oops")
            return addfile(tar, info, fileobj)

        before = set(self.root.iterdir())
        with patch.object(bundle, "_manifest", return_value={"documents": docs}), \
                patch.object(tarfile.TarFile, "addfile", change_at_read), \
                self.assertRaisesRegex(ValueError, "md5.*a.md"):
            bundle.export_bundle(self.archive)
        self.assertEqual(visible, [False])
        self.assertEqual(set(self.root.iterdir()), before)

    def test_export_rejects_conflicting_index_digests_for_one_path(self):
        (self.internal / "a.pdf").write_bytes(b"first")
        db = lancedb.connect(config.DB_PATH)
        db.create_table("chunks", data=[{**document("a.pdf", data), "page": page}
                                        for page, data in enumerate((b"first", b"second"))])
        with self.assertRaisesRegex(ValueError, "md5.*a.pdf"):
            bundle.export_bundle(self.archive)
        self.assertFalse(self.archive.exists())

    def test_missing_selected_sources_are_reported_without_progress_callback(self):
        docs = [document("absent.pdf", b"a"), document("external/not-selected.pdf", b"b")]
        with patch.object(bundle, "_manifest", return_value={"documents": docs}):
            result = bundle.export_bundle(self.archive)
        self.assertEqual(result["missing_documents"], ["absent.pdf"])
        self.assertTrue(result["warnings"])
        self.assertEqual(bundle.inspect_bundle(self.archive)["missing_documents"], ["absent.pdf"])

    def test_keep_provider_uses_effective_values_and_local_partition_selection(self):
        other = dict(embed_model="remote", embed_base_url="remote-base", reranker_model="remote-rerank",
                     embed_input_type_doc="doc", embed_input_type_query="query", embed_dimensions=512)
        parts = [{"model": "remote", "slug": "remote-part"}, {"model": "local-model", "slug": "p"}]
        for priority in ("", "manual-choice"):
            with self.subTest(priority=priority), patch.dict(os.environ, {"RERANKER_MODEL": "from-env"}):
                config.override_local({"embed_input_type_doc": "", "embed_input_type_query": "",
                                       "embed_dimensions": 0, "embed_base_url": "local-url",
                                       "vector_models_priority": priority, "vector_models_exclude": "x"})
                local = bundle.provider_block()
                settings = {**other, "rrf_k": 44, "vector_models_priority": "remote-part",
                            "vector_models_exclude": "p"}
                self._pack({}, provider=other, vector_partitions=parts, settings=json.dumps(settings).encode())
                result = bundle.import_bundle(self.archive, apply_provider=False)
                self.assertTrue(result["ok"], result)
                self.assertEqual(result["provider_applied"], {})
                self.assertEqual(bundle.provider_block(), local)
                config.reload()
                self.assertEqual(bundle.provider_block(), local)
                self.assertFalse(config.snapshot()["reranker_model"]["overridden"])
                self.assertEqual(config.get("rrf_k"), 44)
                self.assertEqual(config.get("vector_models_priority"), priority or "p")
                self.assertEqual(config.get("vector_models_exclude"), "x")
                self.assertEqual(result["partition_priority"], [] if priority else ["p"])

    def test_manifest_provider_can_clear_input_types_and_dimensions(self):
        old = {"embed_input_type_doc": "doc", "embed_input_type_query": "query", "embed_dimensions": 256}
        config.set_many(old)
        clear = {"embed_input_type_doc": "", "embed_input_type_query": "", "embed_dimensions": 0}
        self._pack({}, settings=json.dumps(old).encode(), provider=clear)
        preview = bundle.provider_diff(bundle.inspect_bundle(self.archive))
        self.assertEqual(set(preview["changed"]), set(clear))
        result = bundle.import_bundle(self.archive)
        self.assertTrue(result["ok"], result)
        self.assertEqual(result["provider_applied"], clear)
        config.reload()
        self.assertEqual({k: config.get(k) for k in clear}, clear)


@integration
class BundleRollbackTest(BundleFixture):
    def _prepare(self):
        (self.internal / "a.pdf").write_bytes(b"old")
        (self.internal / "b.pdf").write_bytes(b"also old")
        self._pack({"a.pdf": b"new", "b.pdf": b"also new", "sub/c.md": b"added",
                    "external/new.pdf": b"manual"}, bindings=[binding("external/new.pdf", b"manual", "C1")])

    def _assert_rollback(self, result):
        self.assertFalse(result["ok"], result)
        self._assert_local_state_unchanged()
        self.assertEqual((self.internal / "a.pdf").read_bytes(), b"old")
        self.assertEqual((self.internal / "b.pdf").read_bytes(), b"also old")
        self.assertFalse((self.internal / "sub").exists())
        self.assertEqual(list(self.external.iterdir()), [])
        self.assertEqual(list(self.index.iterdir()), [self.index / "local"])
        self.assertFalse(list(self.root.rglob(".bundle-*")))

    def _inject_replace_error(self, target=None, *, mounted=False):
        replace = os.replace

        def move(src, dst, *args, **kwargs):
            nonlocal target
            if mounted and Path(src).resolve() == self.index.resolve():
                raise OSError(errno.EBUSY, "mount point")
            if target is not None and Path(dst).resolve() == target.resolve():
                target = None
                raise OSError("publish failed")
            return replace(src, dst, *args, **kwargs)

        return patch.object(os, "replace", move)

    def test_second_manual_publish_failure_restores_first_manual(self):
        self._prepare()
        with self._inject_replace_error(self.internal / "b.pdf"):
            result = bundle.import_bundle(self.archive)
        self._assert_rollback(result)

    def test_documents_only_rolls_back_new_files_without_touching_settings(self):
        self._pack({"a.pdf": b"first", "b.pdf": b"second"}, settings=b"invalid", with_index=False)
        with self._inject_replace_error(self.internal / "b.pdf"):
            result = bundle.import_bundle(self.archive, replace_index=False)
        self.assertFalse(result["ok"], result)
        self.assertEqual(list(self.internal.iterdir()), [])
        self._assert_local_state_unchanged()

    def test_broad_manual_root_cannot_publish_over_index_or_local_config(self):
        external = self.enterContext(tempfile.TemporaryDirectory())
        for rel in ("index.lance/a.pdf", "settings.json", bundle.SOURCE_BINDINGS_NAME):
            with self.subTest(rel=rel), patch.multiple(config, PDF_ROOT=str(self.root), EXTERNAL_ROOT=external):
                self._pack({rel: b"not a local data file"})
                result = bundle.import_bundle(self.archive)
                self.assertFalse(result["ok"], result)
                self._assert_local_state_unchanged()

    def test_invalid_settings_fail_before_publishing_any_manual(self):
        self._pack({"a.pdf": b"new"}, settings=b'{"rrf_k": -1}')
        progress = []
        result = bundle.import_bundle(self.archive, progress=progress.append)
        self.assertFalse(result["ok"], result)
        self.assertFalse(any("还原文档" in msg for msg in progress))
        self.assertFalse((self.internal / "a.pdf").exists())
        self._assert_local_state_unchanged()

    def test_settings_publish_failure_restores_all_manuals(self):
        self._prepare()
        with self._inject_replace_error(self.settings):
            result = bundle.import_bundle(self.archive)
        self._assert_rollback(result)

    def test_index_publish_failure_restores_original_index_config_and_manuals(self):
        self._prepare()
        config.override_local({"embed_dimensions": 0})
        with self._inject_replace_error(self.index):
            result = bundle.import_bundle(self.archive)
        self._assert_rollback(result)
        self.assertEqual(config.get("embed_dimensions"), 0)

    def test_rebuild_appearing_at_switch_rolls_back_documents_and_config(self):
        self._prepare()
        work = self.index / ".ingest-rebuild"

        def interrupt(message):
            if message == "替换索引":
                work.mkdir()

        result = bundle.import_bundle(self.archive, progress=interrupt)
        self.assertFalse(result["ok"], result)
        self.assertIn("重建", result["error"])
        self.assertTrue(work.is_dir())
        self._assert_local_state_unchanged()
        self.assertEqual((self.internal / "a.pdf").read_bytes(), b"old")
        self.assertFalse((self.internal / "sub").exists())
        self.assertFalse(list(self.external.iterdir()))

    def test_if_index_rollback_itself_fails_report_the_intact_backup(self):
        self._prepare()
        replace = os.replace

        def blocked(src, dst):
            if Path(dst).resolve() == self.index.resolve():
                raise OSError("index unavailable")
            return replace(src, dst)

        with patch.object(os, "replace", blocked):
            result = bundle.import_bundle(self.archive)
        self.assertFalse(result["ok"], result)
        self.assertIn("回滚未完成", result["error"])
        self.assertIn(result["index_backup"], result["error"])
        self.assertEqual((Path(result["index_backup"]) / "local").read_bytes(), b"old index")
        self.assertEqual(self.settings.read_bytes(), self.original)
        self.assertEqual((self.internal / "a.pdf").read_bytes(), b"old")

    def test_binding_failure_even_after_write_rolls_back_the_whole_import(self):
        self._prepare()
        provider_bindings.bind_document(**binding("external/old.pdf", b"prior", "C0"))
        sidecar = self.settings.parent / bundle.SOURCE_BINDINGS_NAME
        original = sidecar.read_bytes()
        merge = provider_bindings.merge_payload

        def fail_after_merge(payload):
            self.assertEqual(merge(payload), 1)
            raise RuntimeError("merge failed")

        with patch.object(provider_bindings, "merge_payload", fail_after_merge):
            result = bundle.import_bundle(self.archive)
        self.assertIn("merge failed", result["error"])
        self._assert_rollback(result)
        self.assertEqual(sidecar.read_bytes(), original)

    def test_late_failure_removes_new_index_settings_and_bindings(self):
        self._prepare()
        (self.index / "local").unlink()
        self.index.rmdir()
        self.settings.unlink()
        config.reload()
        with patch.object(provider_bindings, "merge_payload", side_effect=ValueError("bad binding")):
            result = bundle.import_bundle(self.archive)
        self.assertFalse(result["ok"], result)
        self.assertFalse(self.index.exists())
        self.assertFalse(self.settings.exists())
        self.assertFalse((self.settings.parent / bundle.SOURCE_BINDINGS_NAME).exists())
        self.assertFalse((self.external / "new.pdf").exists())
        self.assertEqual((self.internal / "a.pdf").read_bytes(), b"old")

    def test_mount_fallback_preserves_root_and_does_not_reexport_backup(self):
        self._prepare()
        marker = self.index / ".ingest-pending-other__4__.json"
        marker.write_bytes(b'["old.md"]')
        inode = self.index.stat().st_ino
        with self._inject_replace_error(mounted=True):
            result = bundle.import_bundle(self.archive)
        self.assertTrue(result["ok"], result)
        self.assertEqual(self.index.stat().st_ino, inode)
        self.assertEqual((self.index / "incoming").read_bytes(), b"new index")
        backup = Path(result["index_backup"])
        self.assertEqual((backup / "local").read_bytes(), b"old index")
        self.assertEqual((backup / marker.name).read_bytes(), b'["old.md"]')
        for name in (".pdfrag-index-stage-aborted", ".bundle-aborted"):
            folder = self.index / name
            folder.mkdir()
            (folder / "partial").write_bytes(b"partial")
        with patch.object(bundle, "_manifest", return_value={"documents": []}):
            bundle.export_bundle(self.archive, include_docs=False)
        with self.archive.open("rb") as fh, zstd.ZstdDecompressor().stream_reader(fh) as stream, \
                tarfile.open(fileobj=stream, mode="r|") as tar:
            self.assertEqual([m.name for m in tar if m.name.startswith("index/")], ["index/incoming"])

    def test_mount_switch_failure_restores_original_entries(self):
        self._prepare()
        with self._inject_replace_error(self.index / "incoming", mounted=True):
            result = bundle.import_bundle(self.archive)
        self._assert_rollback(result)


@integration
class BundleDocumentsTest(BundleFixture):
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
        symlink_or_skip(self, self.internal / "outside", self.root, target_is_directory=True)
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


if __name__ == "__main__":
    unittest.main()
