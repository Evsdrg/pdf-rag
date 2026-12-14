"""Offline tests for external source paths, bindings, and targeted imports."""
import hashlib
import tarfile
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import pymupdf as fitz
from fastapi import HTTPException

from backend import (bundle, config, doc_utils, document_import, ingest, library, main,
                     provider_bindings, provider_service)
from backend.providers.base import safe_external_name
from backend.providers import ProductAttachment, ProductDetail, Provider, ProviderRegistry
import tests  # noqa: F401 -- isolate persistent data before provider sidecars are used


class ExternalSourceTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.internal = self.root / "manuals"
        self.external = self.root / "data" / "external"
        self.internal.mkdir(parents=True)
        self.external.mkdir(parents=True)
        self.settings = self.root / "data" / "settings.json"
        self.settings.parent.mkdir(parents=True, exist_ok=True)
        self.patchers = [
            patch.object(config, "PDF_ROOT", str(self.internal)),
            patch.object(config, "EXTERNAL_ROOT", str(self.external)),
            patch.object(config, "SETTINGS_FILE", self.settings),
            patch.object(config, "EXTERNAL_MAX_BYTES", 1024 * 1024),
            patch.object(config, "ADMIN_TOKEN", "secret-token"),
        ]
        for patcher in self.patchers:
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_source_namespace_resolves_external_and_rejects_traversal(self):
        manual = self.external / "lcsc" / "C123" / "manual.pdf"
        manual.parent.mkdir(parents=True)
        manual.write_bytes(b"fixture")
        self.assertEqual(Path(doc_utils.resolve_source("external/lcsc/C123/manual.pdf")), manual)
        with self.assertRaises(FileNotFoundError):
            doc_utils.resolve_source("external/../../etc/passwd")
        with self.assertRaises(FileNotFoundError):
            doc_utils.resolve_source("/etc/passwd")

    def test_bindings_are_atomic_multihop_and_merge_idempotently(self):
        body = b"same-manual"
        target = self.external / "lcsc" / "manual.pdf"
        target.parent.mkdir()
        target.write_bytes(body)
        md5 = hashlib.md5(body).hexdigest()
        sha = hashlib.sha256(body).hexdigest()
        first = provider_bindings.bind_document(
            provider="lcsc", external_id="C123", document_id="doc-a",
            file="external/lcsc/manual.pdf", md5=md5, sha256=sha, name="manual.pdf")
        second = provider_bindings.bind_document(
            provider="lcsc", external_id="C456", document_id="doc-a",
            file="external/lcsc/manual.pdf", md5=md5, sha256=sha, name="manual.pdf")
        payload = provider_bindings.export_payload()
        self.assertEqual(len(payload["bindings"]), 2)
        self.assertEqual(provider_bindings.merge_payload(payload), 2)
        self.assertEqual(len(provider_bindings.list_bindings()), 2)
        self.assertEqual(first["sha256"], second["sha256"])
        self.assertFalse(list(self.settings.parent.glob("source_bindings_*.tmp")))

    def test_binding_is_found_after_indexed_path_is_renamed(self):
        body = b"portable product manual"
        original = self.external / "lcsc" / "source.pdf"
        original.parent.mkdir()
        original.write_bytes(body)
        md5 = hashlib.md5(body).hexdigest()
        sha = hashlib.sha256(body).hexdigest()
        provider_bindings.bind_document(
            provider="lcsc", external_id="C123", document_id="doc-a",
            file="external/lcsc/source.pdf", md5=md5, sha256=sha, name="source.pdf")
        target = self.external / "lcsc" / "renamed.pdf"
        target.write_bytes(body)
        table = [{"file": "external/lcsc/renamed.pdf", "md5": md5}]
        with patch.object(library, "get_table", return_value=SimpleNamespace(version=1)), \
             patch.object(library, "scan_columns", return_value=table), \
             patch.object(provider_service, "attachments", return_value={"attachments": []}):
            result = provider_service.documents("lcsc", "C123")
        self.assertEqual(result["local_documents"][0]["file"], "external/lcsc/renamed.pdf")
        self.assertTrue(result["local_documents"][0]["exists"])
        self.assertTrue(result["local_documents"][0]["indexed"])

    def test_bundle_exports_matching_binding_with_external_opt_in(self):
        body = b"portable product manual"
        source = self.external / "lcsc" / "source.pdf"
        source.parent.mkdir()
        source.write_bytes(body)
        md5 = hashlib.md5(body).hexdigest()
        sha = hashlib.sha256(body).hexdigest()
        provider_bindings.bind_document(
            provider="lcsc", external_id="C123", document_id="doc-a",
            file="external/lcsc/source.pdf", md5=md5, sha256=sha, name="source.pdf")
        index = self.root / "index.lance"
        index.mkdir()
        with patch.object(bundle, "_manifest", return_value={
                "documents": [{"file": "external/lcsc/source.pdf", "md5": md5}]}), \
             patch.object(config, "DB_PATH", str(index)):
            result = bundle.export_bundle(self.root / "fixture.tar.zst", include_docs=False,
                                          include_external=True)
        self.assertTrue(result["manifest"]["includes_provider_bindings"])
        self.assertEqual(len(result["manifest"]["documents"]), 1)

    def test_source_inventory_counts_both_roots_with_logical_paths(self):
        (self.internal / "manual.pdf").write_bytes(b"internal")
        external_file = self.external / "lcsc" / "datasheet.pdf"
        external_file.parent.mkdir()
        external_file.write_bytes(b"external")
        result = library.source_inventory([
            {"file": "manual.pdf", "kind": "pdf"},
            {"file": "external/lcsc/datasheet.pdf", "kind": "pdf"},
        ])
        self.assertEqual(result["source_files"], 2)
        self.assertEqual(result["indexed_files"], 2)
        self.assertEqual(result["missing_source_files"], 0)

    def test_bundle_add_documents_requires_explicit_external_opt_in(self):
        internal = self.internal / "manual.pdf"
        external = self.external / "manual.pdf"
        internal.write_bytes(b"internal")
        external.write_bytes(b"external")
        docs = [{"file": "manual.pdf", "md5": hashlib.md5(b"internal").hexdigest(), "origin": "pdf_root"},
                {"file": "external/manual.pdf", "md5": hashlib.md5(b"external").hexdigest(), "origin": "external"}]
        outputs = {}
        for label, include_internal, include_external in (
                ("internal", True, False), ("external", False, True)):
            path = self.root / f"{label}.tar"
            with tarfile.open(path, "w") as archive:
                bundle._add_documents(archive, docs, lambda _: None,
                                      include_internal=include_internal,
                                      include_external=include_external)
            with tarfile.open(path) as archive:
                outputs[label] = set(archive.getnames())
        self.assertEqual(outputs["internal"], {"docs/manual.pdf"})
        self.assertEqual(outputs["external"], {"docs/external/manual.pdf"})

    def test_bundle_restore_verifies_external_hash_and_refuses_conflicting_overwrite(self):
        rel = "external/lcsc/manual.pdf"
        body = b"fixture PDF data"
        docs = self.root / "bundle-docs"
        target = docs / rel
        target.parent.mkdir(parents=True)
        target.write_bytes(body)
        manifest = {"documents": [{"file": rel, "origin": "external",
                                   "md5": hashlib.md5(body).hexdigest()}]}
        written, skipped = bundle._restore_documents(docs, manifest, lambda _: None)
        self.assertEqual((written, skipped), (1, 0))
        destination = Path(doc_utils.resolve_source(rel))
        self.assertEqual(destination.read_bytes(), body)
        destination.write_bytes(b"different")
        with self.assertRaises(FileExistsError):
            bundle._restore_documents(docs, manifest, lambda _: None)
        self.assertEqual(destination.read_bytes(), b"different")

    def test_normal_ingest_source_scan_rejects_reserved_external_prefix(self):
        (self.internal / "external").mkdir()
        (self.internal / "external" / "manual.pdf").write_bytes(b"fixture")
        with patch.object(config, "PDF_ROOT", str(self.internal)), \
             patch.object(config, "EXTERNAL_ROOT", str(self.external)):
            with self.assertRaisesRegex(ValueError, "保留路径"):
                ingest.source_files()
            with self.assertRaisesRegex(library.LibraryError, "保留路径") as error:
                library.source_inventory([])
            self.assertEqual(error.exception.code, "SOURCE_UNAVAILABLE")

    def test_only_ingest_hashes_and_processes_selected_files_only(self):
        first = self.internal / "first.pdf"
        second = self.internal / "second.pdf"
        first.write_bytes(b"first")
        second.write_bytes(b"second")
        with patch.object(ingest.lancedb, "connect") as connect, \
             patch.object(ingest.vecstore, "table_names", return_value=[]), \
             patch.object(ingest, "source_files", side_effect=AssertionError("full scan forbidden")), \
             patch.object(ingest, "_run_plan") as run_plan:
            ingest._run_only(["first.pdf"])
        connect.assert_called_once()
        args, kwargs = run_plan.call_args
        self.assertEqual([row[0] for row in args[2]], ["first.pdf"])
        self.assertEqual(args[3], set())
        self.assertEqual(kwargs["known_files"], {"first.pdf"})

    @staticmethod
    def _pdf_bytes() -> bytes:
        document = fitz.open()
        page = document.new_page()
        page.insert_text((72, 72), "LCSC fixture datasheet")
        data = document.tobytes()
        document.close()
        return data

    def test_admin_import_downloads_validates_binds_and_starts_only_target_ingest(self):
        body = self._pdf_bytes()
        document_id = "a" * 64
        attachment = {"url": "https://atta.szlcsc.com/example.pdf", "name": "datasheet.pdf",
                      "kind": "spec", "external": False}
        detail = {"provider_product_id": "C123", "manufacturer_part_number": "ABC123",
                  "attributes": {"catalog_name": "MCU"}}
        with patch.object(library, "get_table", return_value=None), \
             patch.object(main, "_ingest_busy", return_value=""), \
             patch.object(main, "_spawn_ingest") as spawn, \
             patch.object(main.provider_service, "attachment_by_id", return_value=attachment), \
             patch.object(main.provider_service, "product", return_value={"detail": detail}), \
             patch.object(main.provider_service, "download_attachment", return_value=body):
            result = main.import_provider_document("lcsc", "C123", document_id, "secret-token")

        self.assertTrue(result["ok"])
        self.assertEqual(result["file"], "external/LCSC/C123/C123_LCSC_ABC123_规格书.pdf")
        self.assertTrue(result["ingest_started"])
        spawn.assert_called_once_with(["--only", result["file"]])
        path = Path(doc_utils.resolve_source(result["file"]))
        self.assertEqual(path.read_bytes(), body)
        bindings = provider_bindings.list_bindings(provider="lcsc", external_id="C123")
        self.assertEqual(bindings[0]["sha256"], hashlib.sha256(body).hexdigest())
        self.assertEqual(bindings[0]["category"], "MCU")

    def test_external_pdf_suffix_survives_byte_limit(self):
        for stem in ("A" * 300, "规格" * 300):
            result = safe_external_name(stem + ".PDF", "fallback.pdf")
            self.assertTrue(result.endswith(".pdf"))
            self.assertLessEqual(len(result.encode("utf-8")), 180)

    def test_import_reuses_existing_internal_pdf_after_verifying_bytes(self):
        body = self._pdf_bytes()
        md5 = hashlib.md5(body).hexdigest()
        (self.internal / "changed.pdf").write_bytes(b"no longer the indexed document")
        (self.internal / "existing.pdf").write_bytes(body)
        rows = [{"file": f, "md5": md5} for f in ("changed.pdf", "existing.pdf", "existing.pdf")]
        attachment = {"url": "https://atta.szlcsc.com/d.pdf", "name": "d.pdf"}
        table = SimpleNamespace(version=1)
        with patch.object(library, "get_table", return_value=table), \
             patch.object(library, "scan_columns", return_value=rows) as scan, \
             patch.object(main, "_ingest_busy", return_value=""), \
             patch.object(main, "_spawn_ingest") as spawn, \
             patch.object(provider_service, "attachment_by_id", return_value=attachment), \
             patch.object(provider_service, "product", return_value={"detail": {"provider_product_id": "C123"}}), \
             patch.object(provider_service, "download_attachment", return_value=body) as download:
            for _ in range(2):
                result = main.import_provider_document("lcsc", "C123", "a" * 64, "secret-token")
                self.assertEqual(result["file"], "existing.pdf")
                self.assertTrue(result["indexed"])
                self.assertFalse(result["stored"])
            scan.assert_called_once_with(table, ["file", "md5"])
            spawn.assert_not_called()
            download.assert_called_once()
        self.assertEqual(list(self.external.iterdir()), [])
        self.assertEqual(provider_bindings.list_bindings()[0]["file"], "existing.pdf")

    def test_index_md5_alone_cannot_confirm_a_duplicate(self):
        body = self._pdf_bytes()
        (self.internal / "manual.pdf").write_bytes(body)
        row = {"md5": hashlib.md5(body).hexdigest(), "sha256": "f" * 64}
        self.assertEqual(provider_bindings.locate(row, {row["md5"]: ("manual.pdf",)}), (None, False))
        with self.assertRaises(ValueError):
            provider_bindings.bind_document(provider="lcsc", external_id="C1", document_id="doc",
                                            file="manual.pdf", name="manual.pdf", **row)

    def test_pending_when_another_task_claims_the_lock_during_download(self):
        attachment = {"url": "https://atta.szlcsc.com/d.pdf", "name": "d.pdf"}
        with patch.object(library, "get_table", return_value=None), \
             patch.object(main, "_ingest_busy", return_value=""), \
             patch.object(main, "_spawn_ingest", side_effect=main.ingest_lock.IngestBusy(123)), \
             patch.object(provider_service, "attachment_by_id", return_value=attachment), \
             patch.object(provider_service, "product", return_value={"detail": {"provider_product_id": "C123"}}), \
             patch.object(provider_service, "download_attachment", return_value=self._pdf_bytes()):
            result = main.import_provider_document("lcsc", "C123", "a" * 64, "secret-token")
        self.assertTrue(result["pending_indexing"])
        self.assertFalse(result["ingest_started"])
        self.assertTrue(Path(doc_utils.resolve_source(result["file"])).is_file())

    def test_reset_invalidates_same_version_metadata_even_for_inflight_builds(self):
        table = SimpleNamespace(version=1)
        self.addCleanup(library.reset_table)
        library.cached("warm", table, lambda: "old")

        def inflight():
            library.reset_table()
            return "old"

        library.cached("inflight", table, inflight)
        for key in ("warm", "inflight"):
            self.assertEqual(library.cached(key, table, lambda: "new"), "new")

    def test_conflict_name_stays_bounded_and_keeps_pdf_extension(self):
        first = b"first document"
        second = b"second document with different bytes"
        model = "VeryLongModel" * 100
        first_rel, first_stored = document_import.store_pdf(
            "lcsc", "C123", model, first, hashlib.sha256(first).hexdigest())
        second_rel, second_stored = document_import.store_pdf(
            "lcsc", "C123", model, second, hashlib.sha256(second).hexdigest())
        self.assertTrue(first_stored)
        self.assertTrue(second_stored)
        self.assertNotEqual(first_rel, second_rel)
        self.assertTrue(second_rel.lower().endswith(".pdf"))
        self.assertLessEqual(len(Path(second_rel).name.encode("utf-8")), 180)
        self.assertEqual(Path(doc_utils.resolve_source(second_rel)).read_bytes(), second)

    def _other_provider(self, first_path="external/OEM/p-42/guide.pdf"):
        provider = Provider("oem", enabled=True)
        provider.supports_sync = True
        provider.get_product_detail = lambda code: ProductDetail("oem", code, "MCU-X")
        provider.list_attachments = lambda code: (ProductAttachment("https://example.invalid/guide.pdf"),)
        provider.download_attachment = lambda url, max_bytes: self._pdf_bytes()
        provider.import_paths = lambda code, model, digest: (first_path, f"external/OEM/{code}/{digest}.pdf")
        self.enterContext(patch.object(provider_service, "_REGISTRY", ProviderRegistry([provider])))
        self.enterContext(patch.object(library, "get_table", return_value=None))
        self.enterContext(patch.object(main, "_ingest_busy", return_value=""))
        return provider_service.attachments("oem", "p-42")["attachments"][0]["document_id"]

    def test_administrator_can_import_and_sync_by_capability_without_lcsc_conventions(self):
        document = self._other_provider()
        with patch.object(main, "_spawn_ingest") as spawn:
            result = main.import_provider_document("oem", "p-42", document, "secret-token")
            self.assertEqual(result["file"], "external/OEM/p-42/guide.pdf")
            self.assertEqual(result["product_id"], "p-42")
            spawn.assert_called_once_with(["--only", result["file"]])
            spawn.reset_mock()
            main.sync_provider_documents("oem", "secret-token")
            spawn.assert_called_once_with([], module="backend.external_ingest")
        row, = provider_bindings.list_bindings()
        self.assertEqual((row["provider"], row["external_id"], row["category"]), ("oem", "p-42", "OEM"))

    def test_provider_path_must_be_an_external_pdf(self):
        for name in ("guide.pdf", "external/../guide.pdf", "external/foo/guide.txt", "external//guide.pdf"):
            with self.subTest(path=name), patch.object(main, "_spawn_ingest") as spawn:
                document = self._other_provider(name)
                with self.assertRaises(HTTPException) as error:
                    main.import_provider_document("oem", "p-42", document, "secret-token")
                self.assertEqual(error.exception.status_code, 422)
                spawn.assert_not_called()
                self.assertEqual(list(self.internal.iterdir()), [])
                self.assertEqual(list(self.external.iterdir()), [])

    def test_query_only_provider_is_rejected_before_downloading(self):
        registry = ProviderRegistry([Provider("catalog", enabled=True)])
        with patch.object(provider_service, "_REGISTRY", registry), \
             patch.object(provider_service, "attachment_by_id") as lookup, \
             patch.object(main, "_ingest_busy", return_value=""):
            with self.assertRaises(HTTPException) as error:
                main.import_provider_document("catalog", "X123", "d" * 64, "secret-token")
            self.assertEqual(error.exception.status_code, 501)
            lookup.assert_not_called()

    def test_import_requires_admin_token(self):
        with self.assertRaises(HTTPException) as caught:
            main.import_provider_document("lcsc", "C123", "a" * 64, "wrong")
        self.assertEqual(caught.exception.status_code, 403)

    def test_import_refuses_original_manufacturer_external_link(self):
        with patch.object(main, "_ingest_busy", return_value=""), \
             patch.object(main.provider_service, "attachment_by_id",
                          return_value={"external": True, "url": "https://vendor.example/datasheet.pdf"}), \
             patch.object(main.provider_service, "product") as product:
            with self.assertRaises(HTTPException) as caught:
                main.import_provider_document("lcsc", "C123", "a" * 64, "secret-token")
        self.assertEqual(caught.exception.status_code, 422)
        product.assert_not_called()

    def test_import_refuses_active_ingest_before_network_or_file_write(self):
        with patch.object(main, "_ingest_busy", return_value="123"), \
             patch.object(main.provider_service, "attachment_by_id") as attachment:
            with self.assertRaises(HTTPException) as caught:
                main.import_provider_document("lcsc", "C123", "a" * 64, "secret-token")
        self.assertEqual(caught.exception.status_code, 409)
        attachment.assert_not_called()


if __name__ == "__main__":
    unittest.main()
