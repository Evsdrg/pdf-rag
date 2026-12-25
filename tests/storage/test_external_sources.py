"""Offline tests for external source paths, bindings, and targeted imports."""
import hashlib
import json
import os
import socket
import tarfile
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from urllib.parse import unquote
import httpx
import pymupdf as fitz
from fastapi import HTTPException
from fastapi.testclient import TestClient
from backend import (
    bundle,
    config,
    doc_utils,
    document_import,
    ingest,
    ingest_lock,
    library,
    main,
    provider_bindings,
    provider_service,
    scope,
    vecstore,
)
from backend.providers.base import safe_external_name
from backend.providers import (
    LCSCProvider,
    ProductAttachment,
    ProductDetail,
    Provider,
    ProviderRegistry,
    manufacturer,
)
from backend.providers.lcsc import LCSCAttachment
from tests.fixtures import override_config, offline_network
from tests.fixtures import integration


@integration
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
        self.network = self.enterContext(offline_network("network forbidden"))
        self.patchers = [
            patch.object(config, "DB_PATH", str(self.root / "index.lance")),
            patch.object(ingest, "STATE_FILE", str(self.root / "run_state.json")),
            patch.object(ingest_lock, "LOCK_FILE", self.root / "ingest.lock"),
            patch.object(config, "PDF_ROOT", str(self.internal)),
            patch.object(config, "EXTERNAL_ROOT", str(self.external)),
            patch.object(config, "SETTINGS_FILE", self.settings),
            patch.object(config, "EXTERNAL_MAX_BYTES", 1024 * 1024),
            patch.object(config, "ADMIN_TOKEN", "secret-token"),
        ]
        for patcher in self.patchers:
            patcher.start()
            self.addCleanup(patcher.stop)
        library.reset_table()
        self.addCleanup(library.reset_table)
        library.ingest_history_file().write_text("[]", encoding="utf-8")

    def test_source_namespace_resolves_external_and_rejects_traversal(self):
        manual = self.external / "lcsc" / "C123" / "manual.pdf"
        manual.parent.mkdir(parents=True)
        manual.write_bytes(b"fixture")
        self.assertEqual(Path(doc_utils.resolve_source("external/lcsc/C123/manual.pdf")), manual.resolve())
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
        self.assertEqual(kwargs["known_files"], set())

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
             patch.object(ingest_lock, "busy", return_value=""), \
             patch.object(ingest_lock, "spawn") as spawn, \
             patch.object(main.provider_service, "attachment_by_id", return_value=attachment), \
             patch.object(main.provider_service, "product", return_value={"detail": detail}), \
             patch.object(main.provider_service, "download_attachment", return_value=body):
            result = main.import_provider_document("lcsc", "C123", document_id, "secret-token")

        self.assertTrue(result["ok"])
        self.assertEqual(result["file"], "external/MCU/C123_ABC123_规格书.pdf")
        self.assertTrue(result["ingest_started"])
        spawn.assert_called_once_with(["--only", result["file"]])
        path = Path(doc_utils.resolve_source(result["file"]))
        self.assertEqual(path.read_bytes(), body)
        bindings = provider_bindings.list_bindings(provider="lcsc", external_id="C123")
        self.assertEqual(bindings[0]["sha256"], hashlib.sha256(body).hexdigest())
        self.assertEqual(bindings[0]["category"], "MCU")

    def test_category_is_one_portable_component_and_cert_is_not_a_spec(self):
        data = self._pdf_bytes()
        sha = hashlib.sha256(data).hexdigest()
        catalog = " ../..\\模拟/信号:转换\x00\r\n" + "放大器" * 80
        rel, stored = document_import.store_pdf("lcsc", "C123", "AB_123/xyz", data, sha,
                                                catalog_name=catalog, kind="cert")
        self.assertTrue(stored)
        prefix, category, name = rel.split("/")
        self.assertEqual((prefix, name), ("external", "C123_AB_123_xyz_证书.pdf"))
        self.assertTrue(category.startswith("模拟_信号_转换"))
        self.assertLessEqual(len(category.encode()), 96)
        self.assertNotRegex(category, r'[\x00-\x1f\\/:*?"<>|]|\.\.')
        self.assertIn("证书", name)
        self.assertNotIn("规格书", name)
        self.assertEqual((self.external / category / name).read_bytes(), data)
        for bad in ("", "  ", "..", "../\\:*"):
            with self.subTest(empty=bad):
                path, _ = document_import.store_pdf("lcsc", "C456", "T123", data, sha, catalog_name=bad)
                self.assertEqual(path, "external/未分类/C456_T123_规格书.pdf")
        reserved, _ = document_import.store_pdf("lcsc", "C789", "T123", data, sha, catalog_name="CON")
        self.assertEqual(reserved.split("/")[1], "_CON")

    def test_category_reuses_unindexed_legacy_pdf_and_refuses_to_overwrite_collisions(self):
        data = self._pdf_bytes()
        sha = hashlib.sha256(data).hexdigest()
        legacy = 'external/LCSC/C1/C1_LCSC_A_1_规格书.pdf'
        old = Path(doc_utils.resolve_source(legacy))
        old.parent.mkdir(parents=True)
        old.write_bytes(data)
        self.assertEqual(document_import.store_pdf("lcsc", "C1", "A_1", data, sha, catalog_name="IC"),
                         (legacy, False))
        for category in ("", "IC"):
            self.assertEqual(document_import.store_pdf("lcsc", "C1", "A_1", data, sha,
                                                       catalog_name=category, kind="cert"), (legacy, False))
        self.assertFalse((self.external / "IC").exists())
        for suffix in ('', '_' + sha[:12]):
            full = self.external / 'IC' / f'C2_A_1_规格书{suffix}.pdf'
            full.parent.mkdir(parents=True, exist_ok=True)
            full.write_bytes(b"conflict")
        with self.assertRaises(document_import.ImportFailure) as error:
            document_import.store_pdf("lcsc", "C2", "A_1", data, sha, catalog_name="IC")
        self.assertEqual(error.exception.status, 409)
        self.assertEqual([p.read_bytes() for p in (self.external / "IC").rglob("*.pdf")], [b"conflict"] * 2)
        self.assertEqual(Path(doc_utils.resolve_source(legacy)).read_bytes(), data)

    def test_publish_does_not_replace_a_file_created_after_existence_check(self):
        data = self._pdf_bytes()
        sha = hashlib.sha256(data).hexdigest()
        link = os.link
        created = []

        def another_writer(temp, target):
            if not created:
                target.write_bytes(b"other writer")
                created.append(target)
            link(temp, target)

        with patch.object(os, "link", side_effect=another_writer):
            rel, stored = document_import.store_pdf("lcsc", "C123", "ABC123", data, sha, catalog_name="MCU")
        self.assertTrue(stored)
        self.assertEqual(created[0].read_bytes(), b"other writer")
        self.assertEqual(Path(rel).name, f'C123_ABC123_规格书_{sha[:12]}.pdf')
        self.assertFalse(list(self.external.rglob(".provider-*")))

    def _offline_ingest(self):
        self.enterContext(patch.multiple(config, _loaded=False, _overrides={}))
        self.enterContext(override_config(embed_model="fixture", embed_dimensions=4, embed_workers=1,
                                          extract_workers=1, ocr_min_chars=0, min_chars_per_page=0))
        self.enterContext(patch.object(ingest, "ProcessPoolExecutor",
                                       side_effect=lambda n, **_: ThreadPoolExecutor(n)))
        self.enterContext(patch.object(ingest.ocr_queue, "OCRPool"))
        self.enterContext(patch.object(ingest, "_new_client"))
        return self.enterContext(patch.object(ingest, "embed_batch", side_effect=lambda client, texts: [
            [float(len(text)), 2., 3., 4.] for text in texts]))

    def _bind(self, file, data, *, code="C1", model="A_123/BC", document="doc", **changes):
        row = dict(provider="lcsc", external_id=code, document_id=document, file=file, model_no=model,
                   md5=hashlib.md5(data).hexdigest(), sha256=hashlib.sha256(data).hexdigest(), size=len(data))
        return provider_bindings.bind_document(**{**row, **changes})

    def _rows(self):
        return {row["file"]: row for row in library.get_table().to_arrow().to_pylist()}

    def test_import_only_and_rebuild_keep_real_identity_and_both_category_filters(self):
        embed = self._offline_ingest()
        data = self._pdf_bytes()
        sha = hashlib.sha256(data).hexdigest()
        model = "ABC123_X/Y+Z#R"
        target = self.external / '模拟_IC' / 'C123_ABC123_X_Y+Z#R_规格书.pdf'
        target.parent.mkdir(parents=True)
        target.write_bytes(b"conflicting file must not be indexed by --only")
        detail = {"provider_product_id": "C123", "manufacturer_part_number": model,
                  "attributes": {"catalog_name": "模拟/IC"}}
        with patch.object(provider_service, "attachment_by_id", return_value={"url": "https://atta.szlcsc.com/a"}), \
             patch.object(provider_service, "product", return_value={"detail": detail}), \
             patch.object(provider_service, "download_attachment", return_value=data) as download, \
             patch.object(ingest, "iter_pdfs", side_effect=AssertionError("--only must not scan")), \
             patch.object(ingest_lock, "spawn", side_effect=lambda args: ingest._run_only(args[1:])) as spawn:
            result = main.import_provider_document("lcsc", "c123", "a" * 64, "secret-token")
            rel = result["file"]
            self.assertEqual(rel, f'external/模拟_IC/C123_ABC123_X_Y+Z#R_规格书_{sha[:12]}.pdf')
            self.assertEqual(target.read_bytes(), b"conflicting file must not be indexed by --only")
            self.assertEqual(list(self._rows()), [rel])
            again = main.import_provider_document("lcsc", "C123", "a" * 64, "secret-token")
            self.assertTrue(again["indexed"])
            self.assertFalse(again["ingest_started"])
            self.assertFalse(again["stored"])
            spawn.assert_called_once_with(["--only", rel])
            download.assert_called_once()
        target.unlink()
        embed.reset_mock()
        ingest.run_external_sync()
        self.assertEqual(json.loads(Path(ingest.STATE_FILE).read_text())["total_files"], 0)
        ingest._run_documents("full_sync", rebuild=True)
        embed.assert_not_called()  # 复用已有向量，仍重新核验原件与绑定。
        row = self._rows()[rel]
        self.assertEqual((row["category"], row["model_no"], row["c_id"], row["title"]),
                         ("模拟_IC", model, "C123", model))
        table = library.get_table()
        vectors = vecstore.open_partition(library.get_db(), vecstore.current_slug())
        for cat in ("模拟_IC", "external/模拟_IC"):
            self.assertIn(cat, library.category_prefixes(table))
            self.assertTrue(scope.accepts(row, cat, None))
            for source in (table, vectors):
                hits = scope.apply_filter(source.search(), cat, None).select(["file"]).to_list()
                self.assertEqual(hits, [{"file": rel}])

    def test_external_sync_corrects_legacy_metadata_once_and_ignores_other_paths_and_hashes(self):
        embed = self._offline_ingest()
        data = self._pdf_bytes()
        legacy = 'external/LCSC/C1/C1_LCSC_A_123_BC_规格书.pdf'
        original = Path(doc_utils.resolve_source(legacy))
        original.parent.mkdir(parents=True)
        original.write_bytes(data)
        clone = "external/OEM/ordinary_XY123.pdf"
        clone_path = Path(doc_utils.resolve_source(clone))
        clone_path.parent.mkdir()
        clone_path.write_bytes(data)
        ingest.run_external_sync()
        before = self._rows()
        self.assertNotEqual(before[legacy]["model_no"], "A_123/BC")
        for document in ("first", "first", "second"):
            self._bind(legacy, data, document=document)
        self._bind(legacy, data, document="bad-sha", code="C555", model="WRONG", sha256="0" * 64)
        self._bind(legacy, data, document="bad-md5", code="C666", model="WRONG", md5="0" * 32)
        self.assertEqual(len(provider_bindings.list_bindings()), 4)
        embed.reset_mock()
        with patch.object(provider_bindings, "list_bindings", wraps=provider_bindings.list_bindings) as bindings, \
             patch.object(provider_bindings, "document_hashes", wraps=provider_bindings.document_hashes) as hashes:
            ingest.run_external_sync()
            bindings.assert_called_once()
            hashes.assert_called_once_with(doc_utils.resolve_source(legacy))
        embed.assert_called_once()
        after = self._rows()
        self.assertEqual(after[clone], before[clone])
        row = after[legacy]
        self.assertEqual((row["category"], row["model_no"], row["c_id"]), ("LCSC", "A_123/BC", "C1"))
        self.assertIn("external/LCSC/C1", library.category_prefixes(library.get_table()))
        ingest.run_external_sync()
        embed.assert_called_once()
        # 即使文件名、索引 MD5 都没有变，同路径伪造的单一摘要不能提供身份。
        self._bind(clone, data, code="C77", model="FORGED", sha256="a" * 64)
        with patch.object(provider_bindings, "document_hashes", wraps=provider_bindings.document_hashes) as hashes:
            ingest._run_only([clone])
            hashes.assert_called_once_with(str(clone_path))
        row = self._rows()[clone]
        self.assertEqual((row["model_no"], row["c_id"]), ("", ""))

    def test_retry_after_vector_failure_uses_saved_pdf_and_only_repairs_current_model(self):
        self._offline_ingest()
        data = self._pdf_bytes()
        rel, _ = document_import.store_pdf('lcsc', 'C1', 'A123', data, hashlib.sha256(data).hexdigest())
        self._bind(rel, data, document='a' * 64)
        with patch.object(vecstore, 'add_rows', side_effect=OSError('vector write failed')), \
                self.assertRaises(SystemExit):
            ingest._run_only([rel])
        self.assertIn(rel, self._rows())

        def indexed():
            return provider_service.documents('lcsc', 'C1', local_only=True)['local_documents'][0]['indexed']

        self.assertFalse(indexed())
        with override_config(embed_model='different'):
            self.assertTrue(indexed())
        with patch.object(document_import, '_download', side_effect=AssertionError('no download')), \
                patch.object(ingest_lock, 'spawn', side_effect=lambda args: ingest._run_only(args[1:])) as spawn:
            first = main.import_provider_document('lcsc', 'C1', 'a' * 64, 'secret-token')
            self.assertTrue(first['ingest_started'])
            self.assertFalse(first['indexed'])
            self.assertTrue(indexed())
            self.assertFalse(main.import_provider_document('lcsc', 'C1', 'a' * 64, 'secret-token')['ingest_started'])
            spawn.assert_called_once_with(['--only', rel])
        self.assertEqual(vecstore.coverage(library.get_db(), library.get_table(), vecstore.current_slug())['ratio'], 1)

    def test_reimport_after_move_refreshes_all_matching_edges_without_claiming_copies(self):
        self._offline_ingest()
        data = self._pdf_bytes()
        old, _ = document_import.store_pdf('lcsc', 'C1', 'A123', data, hashlib.sha256(data).hexdigest())
        for code in ('C1', 'C2'):
            self._bind(old, data, code=code, document='b' * 64)
        ingest._run_only([old])
        new = 'external/IC/moved.pdf'
        path = Path(doc_utils.resolve_source(new))
        path.parent.mkdir()
        Path(doc_utils.resolve_source(old)).rename(path)
        ingest.run_external_sync()
        with patch.object(document_import, '_download', side_effect=AssertionError('no download')), \
                patch.object(ingest_lock, 'spawn', side_effect=lambda args: ingest._run_only(args[1:])) as spawn:
            result = main.import_provider_document('lcsc', 'C1', 'b' * 64, 'secret-token')
            self.assertEqual(result['file'], new)
            spawn.assert_called_once_with(['--only', new])
        self.assertEqual([row['file'] for row in provider_bindings.list_bindings()], [new, new])
        self.assertEqual((self._rows()[new]['model_no'], self._rows()[new]['c_id']), ('A_123/BC', ''))
        copy = 'external/IC/duplicate.pdf'
        path.with_name('duplicate.pdf').write_bytes(data)
        ingest.run_external_sync()
        self.assertNotEqual(self._rows()[copy]['model_no'], 'A_123/BC')

    def test_non_lcsc_binding_keeps_adapter_directory_and_never_claims_a_c_number(self):
        self._offline_ingest()
        data = self._pdf_bytes()
        rel = "external/OEM/C345/C345_LCSC_WRONG123_规格书.pdf"
        path = Path(doc_utils.resolve_source(rel))
        path.parent.mkdir(parents=True)
        path.write_bytes(data)
        self._bind(rel, data, provider="oem", code="C345", model="Some_Real/MPN", category="different")
        ingest._run_only([rel])
        row = self._rows()[rel]
        self.assertEqual((row["model_no"], row["c_id"], row["category"]), ("Some_Real/MPN", "", "OEM"))
        path.write_bytes(self._pdf_bytes() + b"\n% changed")
        ingest.run_external_sync()
        row = self._rows()[rel]
        self.assertEqual((row["model_no"], row["c_id"]), ("", ""))

    def test_shared_pdf_binding_does_not_choose_first_sku_or_distort_regular_manual(self):
        embed = self._offline_ingest()
        data = self._pdf_bytes()
        regular = "普通/C42_器件_XYZ901_规格书.pdf"
        path = self.internal / regular
        path.parent.mkdir()
        path.write_bytes(self._pdf_bytes())
        self._bind(regular, path.read_bytes(), code="C55", model="NOT_THE_MANUAL_MODEL")
        with patch.object(provider_bindings, "list_bindings", side_effect=AssertionError("ordinary source")):
            ingest._run_only([regular])
        before = self._rows()[regular]
        self.assertEqual((before["category"], before["model_no"], before["c_id"]), ("普通", "XYZ901", "C42"))
        models = {"C1": "AB123_A", "C2": "AB123_A", "C3": "XYZ_456/B"}

        def product(source, code, **kwargs):
            return {"detail": {"provider_product_id": code, "manufacturer_part_number": models[code]}}

        with patch.object(provider_service, "attachment_by_id", return_value={"url": "https://atta.szlcsc.com/a"}), \
             patch.object(provider_service, "product", side_effect=product), \
             patch.object(provider_service, "download_attachment", return_value=data) as download, \
             patch.object(ingest_lock, "spawn", side_effect=lambda args: ingest._run_only(args[1:])) as spawn:
            for code, expected in (("C1", ("AB123_A", "C1")), ("C2", ("AB123_A", "")), ("C3", ("", ""))):
                result = main.import_provider_document("lcsc", code, "b" * 64, "secret-token")
                if code == "C1":
                    shared = result["file"]
                    self.assertEqual(shared, 'external/未分类/C1_AB123_A_规格书.pdf')
                else:
                    self.assertEqual(result["file"], shared)
                    self.assertTrue(result["indexed"])
                    self.assertFalse(result["stored"])
                row = self._rows()[shared]
                self.assertEqual((row["model_no"], row["c_id"]), expected)
            embed.reset_mock()
            for code in reversed(models):
                again = main.import_provider_document("lcsc", code, "b" * 64, "secret-token")
                self.assertFalse(again["ingest_started"])
            self.assertEqual(download.call_count, 3)
            self.assertEqual(spawn.call_count, 3)
        ingest.run_external_sync()
        ingest._run_documents("full_sync", rebuild=True)
        embed.assert_not_called()
        self.assertEqual(len(list(self.external.rglob("*.pdf"))), 1)
        self.assertEqual(self._rows()[regular], before)
        row = self._rows()[shared]
        self.assertEqual((row["model_no"], row["c_id"], row["title"]), ("", "", ""))
        for code in models:
            info, = provider_service.documents("lcsc", code, local_only=True)["local_documents"]
            self.assertEqual((info["file"], info["model_no"], info["indexed"]), (shared, models[code], True))

    def _download_client(self, handler, *, name="元件资料.pdf"):
        source = LCSCProvider(enabled=True, retries=0, transport=httpx.MockTransport(handler))
        self.addCleanup(source.close)
        source.get_product_detail = lambda code: ProductDetail("lcsc", code, "AB_123")
        source.list_attachments = lambda code: (ProductAttachment(
            "https://atta.szlcsc.com/doc.pdf?sign=private", name, "cert"),)
        self.enterContext(patch.object(provider_service, "_REGISTRY", ProviderRegistry([source])))
        client = self.enterContext(TestClient(main.app))
        doc, = provider_service.attachments("lcsc", "C123")["attachments"]
        return client, f"/api/providers/lcsc/products/C123/download/{doc['document_id']}"

    def test_admin_download_returns_original_pdf_without_importing_or_reading_local_library(self):
        data = self._pdf_bytes() + b"\n" * 2048
        client, path = self._download_client(lambda request: httpx.Response(200, content=data),
                                             name='../dir\\元件_规格书\r\n".PDF')
        before = set(self.root.rglob("*"))
        with patch.object(ingest_lock, "busy", side_effect=AssertionError("no ingest lock")), \
             patch.object(ingest_lock, "spawn", side_effect=AssertionError("no ingest job")), \
             patch.object(library, "get_table", side_effect=AssertionError("no local index")), \
             patch.object(provider_bindings, "list_bindings", side_effect=AssertionError("no bindings")):
            response = client.post(path, headers={"X-Admin-Token": "secret-token"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content, data)
        self.assertEqual(response.headers["content-type"], "application/pdf")
        self.assertEqual(int(response.headers["content-length"]), len(data))
        self.assertEqual(response.headers["cache-control"], "no-store")
        disposition = response.headers["content-disposition"]
        self.assertTrue(disposition.startswith('attachment; filename="'))
        filename = unquote(disposition.split("filename*=UTF-8''")[1])
        self.assertEqual(filename, "元件_证书.pdf")
        self.assertEqual(set(self.root.rglob("*")), before)
        api = main.app.openapi()["paths"]["/api/providers/{provider}/products/{product_id}/download/{document_id}"]["post"]
        self.assertEqual(set(api["responses"]["200"]["content"]), {"application/pdf"})
        self.assertNotIn("requestBody", api)

    def test_download_rejects_invalid_requests_stale_ids_and_busy_before_transfer(self):
        client, path = self._download_client(lambda request: self.fail("transfer forbidden"))
        auth = {"X-Admin-Token": "secret-token"}
        with patch.object(provider_service, "attachment_by_id", wraps=provider_service.attachment_by_id) as lookup:
            self.assertEqual(client.post(path).status_code, 403)
            self.assertEqual(client.post(path, headers={"X-Admin-Token": "wrong"}).status_code, 403)
            for action in ('download', 'import'):
                operation = path.replace('/download/', f'/{action}/')
                self.assertEqual(client.post(operation, params={'url': 'https://invalid'}, headers=auth).status_code, 400)
                self.assertEqual(client.post(operation, json={'url': 'https://invalid'}, headers=auth).status_code, 400)
            self.assertEqual(client.post(path.replace("C123", "model"), headers=auth).status_code, 400)
            self.assertEqual(client.post(path[:-1], headers=auth).status_code, 400)
            with patch.object(document_import._DOWNLOAD_SLOTS, "acquire", return_value=False):
                self.assertEqual(client.post(path, headers=auth).status_code, 503)
            lookup.assert_not_called()
            expired = client.post(path[:-64] + "a" * 64, headers=auth)
            self.assertEqual(expired.status_code, 404)
            self.assertIn("刷新", expired.json()["detail"])
        for attachment in ({"external": True, "url": "file:///manual.pdf"},
                           {"url": "https://other.invalid/manual.pdf"}, {"url": "https://item.szlcsc.com/a.pdf"}):
            with self.subTest(attachment=attachment), patch.object(provider_service, "attachment_by_id",
                                                                   return_value=attachment):
                self.assertEqual(client.post(path, headers=auth).status_code, 422)
        with patch.object(provider_service, "attachment_by_id", return_value={
                "url": "https://atta.szlcsc.com/large.pdf", "size_bytes": config.EXTERNAL_MAX_BYTES + 1}):
            self.assertEqual(client.post(path, headers=auth).status_code, 413)
        with patch.object(provider_service, "product", return_value={"detail": {"provider_product_id": "C999"}}):
            self.assertEqual(client.post(path, headers=auth).status_code, 400)
        with patch.object(provider_service, "_REGISTRY", ProviderRegistry([Provider("lcsc", enabled=False)])):
            self.assertEqual(client.post(path, headers=auth).status_code, 404)

    def test_import_and_download_share_stream_limit_pdf_validation_and_safe_provider_errors(self):
        statuses = [(200, b"<html>no pdf</html>", 422), (200, b"%PDF-not really a PDF", 422),
                    (200, self._pdf_bytes() + b"x" * 4097, 413), (302, b"", 502),
                    (403, b"", 404), (429, b"", 503), (500, b"", 502)]

        def transfer(request):
            self.assertEqual(request.url.host, "atta.szlcsc.com")
            return httpx.Response(status, content=body, headers={"location": "https://other.invalid/x.pdf"})

        client, path = self._download_client(transfer)
        with patch.object(config, "EXTERNAL_MAX_BYTES", 4096), patch.object(ingest_lock, "spawn") as spawn:
            for status, body, expected in statuses:
                for op in ("download", "import"):
                    with self.subTest(op=op, status=status, expected=expected):
                        response = client.post(path.replace("/download/", f"/{op}/"),
                                               headers={"X-Admin-Token": "secret-token"})
                        self.assertEqual(response.status_code, expected, response.text)
                        self.assertNotIn("sign=private", response.text)
            spawn.assert_not_called()
        self.assertEqual(list(self.external.iterdir()), [])
        self.assertEqual(provider_bindings.list_bindings(), [])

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
             patch.object(library, "table_identity", return_value="fixture"), \
             patch.object(library, "scan_columns", return_value=rows) as scan, \
             patch.object(ingest_lock, "busy", return_value=""), \
             patch.object(ingest_lock, "spawn") as spawn, \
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
             patch.object(ingest_lock, "busy", return_value=""), \
             patch.object(ingest_lock, "spawn", side_effect=main.ingest_lock.IngestBusy(123)), \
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
        provider.validate_attachment_url = lambda url, *, external=False: self.assertEqual(url, "https://example.invalid/guide.pdf")
        provider.download_attachment = lambda url, max_bytes: self._pdf_bytes()
        provider.import_paths = lambda code, model, digest: (first_path, f"external/OEM/{code}/{digest}.pdf")
        self.enterContext(patch.object(provider_service, "_REGISTRY", ProviderRegistry([provider])))
        self.enterContext(patch.object(library, "get_table", return_value=None))
        self.enterContext(patch.object(ingest_lock, "busy", return_value=""))
        return provider_service.attachments("oem", "p-42")["attachments"][0]["document_id"]

    def test_administrator_can_import_and_sync_by_capability_without_lcsc_conventions(self):
        document = self._other_provider()
        with patch.object(ingest_lock, "spawn") as spawn:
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
            with self.subTest(path=name), patch.object(ingest_lock, "spawn") as spawn:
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
             patch.object(ingest_lock, "busy", return_value=""):
            with self.assertRaises(HTTPException) as error:
                main.import_provider_document("catalog", "X123", "d" * 64, "secret-token")
            self.assertEqual(error.exception.status_code, 501)
            lookup.assert_not_called()

    def test_import_requires_admin_token(self):
        with self.assertRaises(HTTPException) as caught:
            main.import_provider_document("lcsc", "C123", "a" * 64, "wrong")
        self.assertEqual(caught.exception.status_code, 403)

    def _manufacturer_client(self):
        source = self.enterContext(LCSCProvider(enabled=True, retries=0, transport=httpx.MockTransport(self.fail)))
        source.get_product_detail = lambda code: ProductDetail('lcsc', code, 'AB_123', attributes={'catalog_name': 'MCU'})
        source.list_attachments = lambda code: tuple(
            LCSCAttachment(f'https://vendor.example/get?file={name}', name, 'spec', external=True)
            for name in ('first.pdf', 'second.pdf'))
        self.enterContext(patch.object(provider_service, '_REGISTRY', ProviderRegistry([source])))
        self.enterContext(patch.object(ingest_lock, 'busy', return_value=''))
        client = self.enterContext(TestClient(main.app))
        prefix = '/api/providers/lcsc/products/C123'
        with patch.object(manufacturer, 'download', side_effect=AssertionError('listing must not download')):
            first, second = client.get(prefix + '/documents?kind=spec').json()['attachments']
        self.assertTrue(second['external'])
        self.assertNotEqual(first['document_id'], second['document_id'])
        return client, prefix + '/download/' + second['document_id'], second['url']

    def test_external_download_then_import_only_the_selected_attachment(self):
        self._offline_ingest()
        client, path, url = self._manufacturer_client()
        body = self._pdf_bytes()
        headers = {'X-Admin-Token': config.ADMIN_TOKEN}
        with patch.object(manufacturer, 'download', return_value=body) as fetch, \
                patch.object(ingest_lock, 'spawn', side_effect=lambda args: ingest._run_only(args[1:])) as spawn:
            self.assertEqual(client.post(path).status_code, 403)
            fetch.assert_not_called()
            r = client.post(path, headers=headers)
            self.assertEqual((r.status_code, r.content), (200, body))
            fetch.assert_called_once_with(url, config.EXTERNAL_MAX_BYTES)
            self.assertEqual(provider_bindings.list_bindings(), [])
            self.assertEqual(list(self.external.iterdir()), [])
            spawn.assert_not_called()
            path = path.replace('/download/', '/import/')
            result = client.post(path, headers=headers).json()
            self.assertTrue(result['stored'] and result['ingest_started'])
            self.assertEqual(result['sha256'], hashlib.sha256(body).hexdigest())
            self.assertEqual(result['file'], 'external/MCU/C123_second_规格书.pdf')
            self.assertEqual(self._rows()[result['file']]['model_no'], 'AB_123')
            self.assertTrue(client.post(path, headers=headers).json()['indexed'])
            spawn.assert_called_once_with(['--only', result['file']])
            self.assertEqual(fetch.call_count, 2)
            self.assertNotIn(url, str(provider_bindings.list_bindings()))

    def test_external_non_pdf_response_never_creates_binding_or_starts_ingest(self):
        client, path, _ = self._manufacturer_client()
        headers = {'X-Admin-Token': config.ADMIN_TOKEN}
        with patch.object(ingest_lock, 'spawn') as spawn, patch.object(manufacturer, 'download') as fetch:
            for body in (b'<html>login</html>', '{"code":1,"message":"请刷新页面后再重试!"}'.encode(),
                         b'%PDF-broken', None):
                fetch.return_value = body
                for action in ('download', 'import'):
                    r = client.post(path.replace('/download/', f'/{action}/'), headers=headers)
                    self.assertEqual(r.status_code, 422, r.text)
                    self.assertIn('打开原厂链接', r.json()['detail'])
                    self.assertNotIn('vendor.example', r.text)
            spawn.assert_not_called()
        self.assertEqual(list(self.external.iterdir()), [])
        self.assertEqual(provider_bindings.list_bindings(), [])

    def test_external_transfer_failures_preserve_status_without_disclosing_url(self):
        client, path, url = self._manufacturer_client()
        headers = {'X-Admin-Token': config.ADMIN_TOKEN}
        cases = [(401, {}, 422), (403, {}, 422), (404, {}, 404), (429, {}, 503),
                 (302, {'Location': 'http://vendor.example/get'}, 422),
                 (200, {'Content-Length': str(config.EXTERNAL_MAX_BYTES + 1)}, 413),
                 (None, {}, 503)]
        answers = [(socket.AF_INET, socket.SOCK_STREAM, 6, '', ('1.1.1.1', 443))]
        with patch.object(ingest_lock, 'spawn') as spawn, patch.object(socket, 'getaddrinfo', return_value=answers), \
                patch.object(httpx.HTTPTransport, 'handle_request') as send:
            for status, response_headers, expected in cases:
                for action in ('download', 'import'):
                    with self.subTest(status=status, action=action):
                        if status is None:
                            send.side_effect = httpx.ReadTimeout(url)
                        else:
                            send.return_value = httpx.Response(status, headers=response_headers)
                        r = client.post(path.replace('/download/', f'/{action}/'), headers=headers)
                        self.assertEqual(r.status_code, expected, r.text)
                        if expected == 422:
                            self.assertIn('打开原厂链接', r.json()['detail'])
                        self.assertNotIn('vendor.example', r.text)
                        self.assertNotIn('second.pdf', r.text)
            spawn.assert_not_called()
        self.assertEqual(list(self.external.iterdir()), [])
        self.assertEqual(provider_bindings.list_bindings(), [])

    def test_import_refuses_active_ingest_before_network_or_file_write(self):
        with patch.object(ingest_lock, "busy", return_value="123"), \
             patch.object(main.provider_service, "attachment_by_id") as attachment:
            with self.assertRaises(HTTPException) as caught:
                main.import_provider_document("lcsc", "C123", "a" * 64, "secret-token")
        self.assertEqual(caught.exception.status_code, 409)
        attachment.assert_not_called()


if __name__ == "__main__":
    unittest.main()
