"""Windows-specific contracts exercised both on POSIX and in native Windows CI."""
import errno
import hashlib
import ntpath
import os
import socket
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from backend import (
    agent_api,
    agent_documents,
    config,
    doc_utils,
    file_guard,
    fs_compat,
    ingest_lock,
    library,
)
from tests.fixtures import REPO_ROOT, integration, offline_network


class PortablePaths(unittest.TestCase):
    def test_drive_share_and_cross_drive(self):
        cases = [
            ("D:\\", "D:\\folder\\a.pdf", True),
            ("D:\\manuals", "D:\\manuals-old\\a.pdf", False),
            ("D:\\manuals", "E:\\manuals\\a.pdf", False),
            (r"\\nas\share", r"\\nas\share\中文\a.pdf", True),
            (r"\\nas\share", r"\\other\share\a.pdf", False),
        ]
        for root, path, wanted in cases:
            with self.subTest(root=root, path=path):
                self.assertEqual(fs_compat.contains_path(root, path, pathmod=ntpath), wanted)

    def test_windows_reserved_components(self):
        for value in ("NUL.pdf", "manual.pdf:stream", "a/CON/part.pdf", "trailing.", "a/abc "):
            self.assertTrue(fs_compat.is_windows_reserved(value), value)
        self.assertFalse(fs_compat.is_windows_reserved("中文资料/STM32F103C8T6.pdf"))

    def test_root_and_absolute_paths(self):
        with tempfile.TemporaryDirectory(prefix="pdf rag 中文 ") as folder:
            root = Path(folder)
            child = root / "test.pdf"
            child.write_bytes(b"test")
            self.assertEqual(doc_utils.resolve_under(str(root), "test.pdf"), str(child.resolve()))
            for rel in (str(child), "C:relative", r"\\server\share\file.pdf"):
                with self.subTest(rel=rel), self.assertRaises(FileNotFoundError):
                    doc_utils.resolve_under(str(root), rel)

    @unittest.skipUnless(os.name == "nt", "native Win32 path validation")
    def test_native_reserved_rejected(self):
        for value in ("NUL.pdf", "x.pdf:stream", "folder/CON/x.pdf", "ending."):
            with self.subTest(value=value), self.assertRaises(FileNotFoundError):
                doc_utils._check_relative(value)

    def test_db_file_uri(self):
        with tempfile.TemporaryDirectory(prefix="pdf rag 中文 ") as folder:
            root = Path(folder).resolve()
            self.assertEqual(fs_compat.local_path(root.as_uri()), root)
            self.assertEqual(fs_compat.local_path(str(root)), root)


class AtomicReplace(unittest.TestCase):
    def test_windows_retry_does_not_copy_or_overwrite_on_failure(self):
        denied = PermissionError(errno.EACCES, "sharing violation")
        denied.winerror = 32
        with patch.object(fs_compat.os, "name", "nt"), \
                patch.object(fs_compat.os, "replace", side_effect=[denied, None]) as replace, \
                patch.object(fs_compat.time, "sleep") as sleep:
            fs_compat.replace("old", "new")
            self.assertEqual(replace.call_count, 2)
            sleep.assert_called_once()
        with patch.object(fs_compat.os, "name", "nt"), \
                patch.object(fs_compat.os, "replace", side_effect=denied) as replace, \
                patch.object(fs_compat.time, "sleep"):
            with self.assertRaises(PermissionError):
                fs_compat.replace("old", "new", attempts=3)
            self.assertEqual(replace.call_count, 3)

    def test_no_retry_unrelated_error(self):
        exc = OSError(errno.ENOSPC, "disk full")
        with patch.object(fs_compat.os, "name", "nt"), \
                patch.object(fs_compat.os, "replace", side_effect=exc) as replace:
            with self.assertRaises(OSError):
                fs_compat.replace("old", "new")
            replace.assert_called_once()


@integration
class RealProcessLocks(unittest.TestCase):
    def test_process_exit_while_handle_retained(self):
        with subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"]) as proc:
            try:
                self.assertTrue(ingest_lock.pid_alive(proc.pid))
            finally:
                proc.terminate()
                proc.wait(timeout=10)
            self.assertFalse(ingest_lock.pid_alive(proc.pid))

    def test_exclusive_guard_released_after_kill(self):
        body = """
import sys, time
from pathlib import Path
from backend.file_guard import file_guard
with file_guard(Path(sys.argv[1])):
    print('ready', flush=True)
    time.sleep(60)
"""
        with tempfile.TemporaryDirectory() as folder:
            lock = Path(folder) / "guard"
            with subprocess.Popen([sys.executable, "-c", body, str(lock)],
                                  stdout=subprocess.PIPE, text=True, encoding="utf-8") as proc:
                try:
                    self.assertEqual(proc.stdout.readline().strip(), "ready")
                    with file_guard.file_guard(lock, blocking=False) as acquired:
                        self.assertFalse(acquired)
                finally:
                    proc.terminate()
                    proc.wait(timeout=10)
            with file_guard.file_guard(lock, blocking=False) as acquired:
                self.assertTrue(acquired)


class CacheCompatibility(unittest.TestCase):
    def test_windows_metadata_cache_does_not_keep_handle(self):
        class Table:
            version = 1
        table = Table()
        other = Table()
        with patch.object(library, "_CACHE_INDEX_HANDLES", False), \
                patch.object(library, "_META_CACHE", {}), \
                patch.object(library, "table_identity", return_value="same"):
            self.assertEqual(library.cached("k", table, lambda: ["a"]), ["a"])
            self.assertIsNone(library._META_CACHE["k"][0])
            self.assertEqual(library.cached("k", other, lambda: ["b"]), ["a"])

    def test_unidentified_windows_table_not_cached(self):
        class Table:
            version = 1
        with patch.object(library, "_CACHE_INDEX_HANDLES", False), \
                patch.object(library, "_META_CACHE", {}), \
                patch.object(library, "table_identity", return_value=None):
            self.assertEqual(library.cached("k", Table(), lambda: 1), 1)
            self.assertEqual(library.cached("k", Table(), lambda: 2), 2)
            self.assertEqual(library._META_CACHE, {})


@integration
class BindingConfig(unittest.TestCase):
    def test_bind_env_precedence(self):
        # Import startup module in a temporary copy so its existing logging
        # side effect never creates a log handle in this test process.
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            source = REPO_ROOT / "run_backend.py"
            (root / "run_backend.py").write_bytes(source.read_bytes())
            (root / ".env").write_text("BACKEND_HOST=0.0.0.0\nBACKEND_PORT=8123\n", encoding="utf-8")
            env = dict(os.environ)
            env.pop("BACKEND_HOST", None)
            env.pop("BACKEND_PORT", None)
            command = [sys.executable, "-c", "import run_backend as r; print(r.HOST, r.PORT)"]
            result = subprocess.check_output(command, cwd=root, env=env, text=True)
            self.assertEqual(result.strip(), "0.0.0.0 8123")
            result = subprocess.check_output(command, cwd=root, env=env | {"BACKEND_PORT": "8124"}, text=True)
            self.assertEqual(result.strip(), "0.0.0.0 8124")


class EvidenceChangeTime(unittest.TestCase):
    def test_equal_size_restored_mtime_invalidates_pinned_page(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            path = root / "guide.md"
            original = b"# Test\n3.3 V"
            edited = b"# Test\n5.0 V"
            path.write_bytes(original)
            expected = hashlib.md5(original).hexdigest()
            previous = path.stat()
            with patch.multiple(config, PDF_ROOT=str(root), EXTERNAL_ROOT=str(root.parent / "external-unused")):
                agent_documents.clear_cache()
                self.assertIn("3.3", agent_api.read_page("guide.md", 1, expected_md5=expected)["text"])
                path.write_bytes(edited)
                os.utime(path, ns=(previous.st_atime_ns, previous.st_mtime_ns))
                self.assertEqual(path.stat().st_size, previous.st_size)
                with self.assertRaises(agent_documents.SourceChanged):
                    agent_api.read_page("guide.md", 1, expected_md5=expected)
                self.assertIn("5.0", agent_api.read_page("guide.md", 1)["text"])


class WindowsOfflineAndPdfGuards(unittest.TestCase):
    def test_offline_network_allows_fallback_socketpair_but_blocks_loopback_tcp(self):
        with offline_network("blocked") as denied:
            # Simulates Windows ProactorEventLoop self-pipe (loopback TCP socketpair).
            left, right = socket._fallback_socketpair()
            try:
                left.sendall(b"x")
                self.assertEqual(right.recv(1), b"x")
            finally:
                left.close()
                right.close()
            self.assertEqual(denied, [])
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
                with self.assertRaisesRegex(AssertionError, "blocked"):
                    sock.connect(("127.0.0.1", 9))
                with self.assertRaisesRegex(AssertionError, "blocked"):
                    sock.connect_ex(("127.0.0.1", 9))
            with self.assertRaisesRegex(AssertionError, "blocked"):
                socket.create_connection(("127.0.0.1", 9), timeout=0.1)
            self.assertEqual(len(denied), 3)

    def test_windows_reader_bounds_in_memory_pdf_buffering(self):
        import pymupdf
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            pdf = root / "sample.pdf"
            with pymupdf.open() as doc:
                doc.new_page().insert_text((72, 72), "Hello Windows")
                doc.save(pdf)
            with patch.multiple(config, PDF_ROOT=str(root), EXTERNAL_ROOT=str(root.parent / "external-unused")), \
                    patch.object(agent_documents, "_IS_WINDOWS", True):
                with patch.object(doc_utils, "open_pdf_bytes", wraps=doc_utils.open_pdf_bytes) as mem_open, \
                        patch.object(doc_utils, "open_pdf", wraps=doc_utils.open_pdf) as path_open:
                    with agent_documents.Reader("sample.pdf") as reader:
                        self.assertIn("Hello Windows", reader.page(1)["text"])
                    mem_open.assert_called_once()
                    path_open.assert_not_called()
                with patch.object(agent_documents, "_WIN_MEMORY_PDF_BYTES", 1), \
                        patch.object(doc_utils, "open_pdf_bytes", wraps=doc_utils.open_pdf_bytes) as mem_open, \
                        patch.object(doc_utils, "open_pdf", wraps=doc_utils.open_pdf) as path_open:
                    with agent_documents.Reader("sample.pdf") as reader:
                        self.assertIn("Hello Windows", reader.page(1)["text"])
                    mem_open.assert_not_called()
                    path_open.assert_called_once()

    def test_open_pdf_clears_exception_frames_only_on_windows(self):
        with tempfile.TemporaryDirectory() as folder:
            bad = Path(folder) / "bad.pdf"
            bad.write_bytes(b"not a pdf")
            with patch.object(doc_utils, "_clear_exception_frames", wraps=doc_utils._clear_exception_frames) as clear:
                with patch.object(doc_utils, "_IS_WINDOWS", False):
                    try:
                        doc_utils.open_pdf(bad)
                    except Exception as posix_err:
                        # Catch directly (assertRaises strips __traceback__ on exit)
                        # and verify inner pymupdf frames remain intact on POSIX.
                        self.assertIsNotNone(posix_err.__traceback__)
                        self.assertIsNotNone(posix_err.__traceback__.tb_next)
                        self.assertIsNotNone(posix_err.__traceback__.tb_next.tb_next)
                    else:
                        self.fail("open_pdf unexpectedly accepted non-PDF bytes")
                    clear.assert_not_called()
                with patch.object(doc_utils, "_IS_WINDOWS", True):
                    try:
                        doc_utils.open_pdf(bad)
                    except Exception as win_err:
                        # Inner pymupdf frames were cleared before re-raising.
                        self.assertIsNotNone(win_err.__traceback__)
                        self.assertIsNone(win_err.__traceback__.tb_next)
                    else:
                        self.fail("open_pdf unexpectedly accepted non-PDF bytes")
                    clear.assert_called_once()


if __name__ == "__main__":
    unittest.main()
