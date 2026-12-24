"""Synthetic deployment portability tests; no external corpus, credentials or models."""
from pathlib import Path
import hashlib
import json
import os
import tarfile
import subprocess
import sys
import tempfile
import unittest
from backend import books, bundle
from tools.deployment_smoke import isolated_full
from tests.fixtures import BOOKS_SECURE_SOURCE, REPO_ROOT
from tests.fixtures import integration


@integration
class CrossPlatformMigrationTest(unittest.TestCase):
    def test_full_profile_bundle_roundtrip_new_root(self):
        # Separate processes prevent already-open LanceDB file handles from
        # masking migration errors (and mirror producer/consumer CI jobs).
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp) / "portable fixture"
            commands = ("export-fixture", "import-fixture")
            env = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}
            for operation in commands:
                result = subprocess.run([sys.executable, "-m", "tools.deployment_smoke", operation, str(folder)],
                                        cwd=REPO_ROOT, env=env, timeout=120,
                                        capture_output=True, text=True, encoding="utf-8")
                self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
                self.assertIn("PASS:", result.stdout)


    @unittest.skipUnless(os.name == "nt", "case-alias and reserved names are Windows restore constraints")
    def test_windows_rejects_nonportable_bundle_before_writing_live_documents(self):
        import zstandard

        cases = [
            ("case-alias", {"Guide.md": b"first", "guide.md": b"second"}),
            ("reserved-device", {"NUL.md": b"reserved"}),
            ("alternate-stream", {"guide.md:secret": b"stream"}),
        ]
        for label, files in cases:
            with self.subTest(label=label), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                archive = root / "foreign.tar.zst"
                target = root / "target"
                target.mkdir()
                with isolated_full(target) as (docs, index):
                    original = docs / "existing.md"
                    original.write_bytes(b"original")
                    manifest = {"format": bundle.BUNDLE_FORMAT, "version": bundle.BUNDLE_VERSION,
                                "documents": [{"file": name, "origin": "pdf_root",
                                               "md5": hashlib.md5(data).hexdigest()}
                                              for name, data in files.items()],
                                "includes_documents": True, "includes_external_documents": False}
                    with archive.open("wb") as fh, zstandard.ZstdCompressor().stream_writer(fh) as stream, \
                            tarfile.open(fileobj=stream, mode="w|") as tar:
                        bundle._tar_add_bytes(tar, bundle.MANIFEST_NAME, json.dumps(manifest).encode())
                        for name, data in files.items():
                            bundle._tar_add_bytes(tar, "docs/" + name, data)
                    result = bundle.import_bundle(archive, replace_index=False)
                    self.assertFalse(result["ok"], result)
                    self.assertEqual(set(docs.iterdir()), {original})
                    self.assertEqual(original.read_bytes(), b"original")
                    self.assertFalse(index.exists())


@integration
@unittest.skipIf(BOOKS_SECURE_SOURCE, "platform provides POSIX no-follow directory descriptors")
class BooksNativeUnsupportedTest(unittest.TestCase):
    def test_native_platform_refuses_books_source_open_without_secure_primitives(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            source = root / "source"
            source.mkdir()
            (source / "safe.txt").write_text("synthetic fixture", encoding="utf-8")
            cfg = root / "registry.json"
            cfg.write_text(json.dumps({"schema_version": 1, "collections": [{
                "id": "books", "index_dir": str(root / "books-index"),
                "roots": [{"id": "local", "path": str(source), "source": "local"}],
                "ingest_profile": {}, "query_profile": {"mode": "fts", "rerank": False}
            }]}), encoding="utf-8")
            with self.assertRaisesRegex(books.BooksError, r"POSIX|no-follow|secure source"):
                collection = books.load_collection(cfg, "books")
                books.index_file(collection, "local", "safe.txt")
            self.assertFalse((root / "books-index").exists(), "unsupported platform created an index")


if __name__ == "__main__":
    unittest.main()
