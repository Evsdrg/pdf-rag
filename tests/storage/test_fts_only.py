"""FTS-only integration tests: real LanceDB+CLI under explicit network denial."""
from contextlib import ExitStack
import hashlib
import json
import os
from pathlib import Path
import subprocess
import socket
import sys
import tempfile
import unittest
from unittest.mock import patch
import lancedb
import pymupdf as fitz
from backend import config, index_profile, library, vecstore
from tests.fixtures import integration


@integration
class FTSOnlyIntegration(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.pdf = self.root / "pdf"
        self.db_path = self.root / "index"
        self.pdf.mkdir()
        (self.root / "external").mkdir()
        deny = self.root / "deny"
        deny.mkdir()
        # Also imported by spawned extraction workers; leave Unix IPC alone.
        # Windows asyncio's self-pipe uses a loopback socketpair, so loopback
        # stays reachable while every external destination is denied.
        (deny / "sitecustomize.py").write_text(
            """import socket
_orig_connect=socket.socket.connect
_orig_connect_ex=socket.socket.connect_ex
_LOOPBACK={"127.0.0.1", "::1", "localhost"}
def _loopback(address):
    return isinstance(address, tuple) and bool(address) and str(address[0]).strip("[]").lower() in _LOOPBACK
def guarded_connect(self, address):
    if self.family in (socket.AF_INET, socket.AF_INET6) and not _loopback(address):
        raise AssertionError("TEST_NETWORK_DENIED")
    return _orig_connect(self, address)
def guarded_connect_ex(self, address):
    if self.family in (socket.AF_INET, socket.AF_INET6) and not _loopback(address):
        raise AssertionError("TEST_NETWORK_DENIED")
    return _orig_connect_ex(self, address)
socket.socket.connect=guarded_connect
socket.socket.connect_ex=guarded_connect_ex
""", encoding="utf-8")
        self.env = {**os.environ, "PDF_ROOT": str(self.pdf), "DB_PATH": str(self.db_path),
                    "EXTERNAL_ROOT": str(self.root/"external"), "EXTERNAL_ROOTS_JSON": "{}",
                    "INDEX_PROFILE": "", "PYTHONPATH": str(deny),
                    "OCR_MIN_CHARS": "200", "OCR_SMART_FILTER": "true",
                    "EMBED_BASE_URL": "http://127.0.0.1:9",
                    "OCR_URL": "http://127.0.0.1:9/ocr",
                    "LCSC_ENABLED": "0"}
        # Avoid touching a checkout's state/history/lock by running the exact ingest
        # main (argparse + lock + worker + DB) from a temporary repo snapshot.
        self.repo = self.root / "repo"
        self.repo.mkdir()
        import shutil
        shutil.copytree(Path(config.ROOT) / "backend", self.repo / "backend",
                        ignore=shutil.ignore_patterns("__pycache__"))
        (self.repo / "data").mkdir()

    def cli(self, *args, ok=True, env=None):
        r = subprocess.run([sys.executable, "-m", "backend.ingest", *args],
                           cwd=self.repo, env=env or self.env, text=True,
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=90)
        if ok:
            self.assertEqual(r.returncode, 0, r.stdout)
        else:
            self.assertNotEqual(r.returncode, 0, r.stdout)
        self.assertNotIn("TEST_NETWORK_DENIED", r.stdout)
        self.assertFalse((self.repo/"ingest.lock").exists())
        return r.stdout

    def evaluate(self, code):
        r = subprocess.run([sys.executable, "-c", code], cwd=self.repo, env=self.env,
                           text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=30)
        self.assertEqual(r.returncode, 0, r.stdout)
        return r.stdout

    def seed_marked_native(self, name, text):
        """Build a real native-text fixture without a CLI whose behavior is covered elsewhere.

        Used only for API/profile/transaction tests that need existing valid rows,
        not to replace the end-to-end ingest, marker persistence or recovery cases.
        Keep the same production profile, extraction, schema, UID and FTS index.
        """
        from backend import ingest
        self.md(name, text)
        source = self.pdf / name
        attempts = []
        original_connect = socket.socket.connect
        original_connect_ex = socket.socket.connect_ex

        def guarded(original):
            def call(sock, address):
                loopback = (isinstance(address, tuple) and bool(address)
                            and str(address[0]).strip("[]").lower() in {"127.0.0.1", "::1", "localhost"})
                if sock.family in (socket.AF_INET, socket.AF_INET6) and not loopback:
                    attempts.append(address)
                    raise AssertionError("TEST_NETWORK_DENIED")
                return original(sock, address)
            return call

        with ExitStack() as stack:
            stack.enter_context(patch.dict(os.environ, {"INDEX_PROFILE": "fts_only"}))
            stack.enter_context(patch.multiple(config, PDF_ROOT=str(self.pdf), DB_PATH=str(self.db_path),
                                               EXTERNAL_ROOT=str(self.root / "external"), EXTERNAL_ROOTS_JSON="{}",
                                               SETTINGS_FILE=self.repo / "data" / "settings.json",
                                               _loaded=False, _overrides={}))
            stack.enter_context(patch.object(socket.socket, "connect", guarded(original_connect)))
            stack.enter_context(patch.object(socket.socket, "connect_ex", guarded(original_connect_ex)))
            db = lancedb.connect(str(self.db_path))
            self.assertTrue(index_profile.prepare_write(db))
            digest = ingest.file_md5(source)
            rel, _, actual_md5, meta, chunks = ingest.extract_one(
                (name, str(source), digest, str(self.pdf), None))
            self.assertTrue(chunks)
            rows, vectors = ingest._rows_from_embedding(
                [{"text": chunk, "page": page} for chunk, page in chunks],
                rel, actual_md5, meta, lexical=True)
            self.assertEqual(vectors, [])
            table = db.create_table("chunks", data=rows, schema=ingest.schema())
            ingest.ensure_fts_index(table)
            self.assertEqual(vecstore.table_names(db), ["chunks"])
            self.assertNotIn("vector", table.schema.names)
            self.assertTrue(all(row["md5"] == digest for row in rows))
        self.assertEqual(attempts, [])
        # Check the durable marker with no explicit profile; it must not depend on
        # the environment used to initialize the fixture.
        with patch.dict(os.environ, {"INDEX_PROFILE": ""}):
            self.assertTrue(index_profile.is_fts_only(self.db_path))

    def table(self):
        return lancedb.connect(str(self.db_path)).open_table("chunks")

    def rows(self):
        return self.table().to_arrow().to_pylist()

    def md(self, name, text):
        (self.pdf / name).write_text("# Notes\n\n" + text, encoding="utf-8")

    def native_pdf(self, name, text):
        path = self.pdf / name
        doc = fitz.open()
        doc.new_page().insert_text((72,72), text)
        doc.new_page()  # intentionally blank
        if path.exists():
            path.unlink()
        doc.save(path)
        doc.close()

    def mixed_pdf(self, name, *, text_pages, image_pages):
        """正文页有足够原生文字，image_pages 张只有一张图片（封面/插图）。"""
        path = self.pdf / name
        if path.exists():
            path.unlink()
        doc = fitz.open()
        for _ in range(text_pages):
            page = doc.new_page()
            page.insert_textbox(fitz.Rect(30, 30, 550, 800), "Native chapter text fixture. " * 40, fontsize=10)
        for _ in range(image_pages):
            page = doc.new_page()
            pix = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 20, 20), False)
            pix.clear_with(0)
            page.insert_image(fitz.Rect(10, 10, 400, 400), pixmap=pix)
        doc.save(path)
        doc.close()

    def scanned_pdf(self, name):
        path=self.pdf/name
        if path.exists(): path.unlink()
        doc=fitz.open()
        p=doc.new_page()
        pix=fitz.Pixmap(fitz.csRGB, fitz.IRect(0,0,10,10),False)
        pix.clear_with(0)
        p.insert_image(fitz.Rect(1,1,100,100),pixmap=pix)
        doc.save(path)
        doc.close()

    def test_corrupt_marker_status(self):
        self.seed_marked_native("book.md", "cerulean chronometer")
        (self.db_path/index_profile.MARKER).write_text("{", encoding="utf-8")
        self.evaluate("""
from fastapi.testclient import TestClient
from backend import main, index_profile
client = TestClient(main.app)
for path in ("/api/health", "/api/stats", "/api/v2/status"):
    response = client.get(path)
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["index_profile"] == "unknown", data
    if path != "/api/health":
        codes = [w["code"] for w in data.get("health", data)["warnings"]]
        assert "INDEX_PROFILE_UNKNOWN" in codes and "VECTOR_MISSING" not in codes, data
try:
    index_profile.require_models("test")
except ValueError:
    pass
else:
    raise AssertionError("corrupt marker allowed models")
""")

    def test_cli_native_and_md_marker_query_update_and_rebuild(self):
        self.md("book.md", "cerulean chronometer\n\n# Old section\n\nretired crimson evidence")
        self.native_pdf("native.pdf", "rare orchid native text and provenance")
        self.cli("--fts-only", "--only", "book.md", "native.pdf")
        self.assertEqual(json.loads((self.db_path/index_profile.MARKER).read_text())["index_profile"],"fts_only")
        self.assertEqual(vecstore.table_names(lancedb.connect(str(self.db_path))), ["chunks"])
        rows=self.rows()
        self.assertEqual({r["file"] for r in rows},{"book.md","native.pdf"})
        self.assertNotIn("vector",self.table().schema.names)
        for r in rows:
            self.assertEqual(r["md5"],hashlib.md5((self.pdf/r["file"]).read_bytes()).hexdigest())
        book=next(r for r in rows if r["file"]=="book.md")
        self.assertEqual(book["uid"],vecstore.make_uid("book.md",book["page"],0))
        self.evaluate("""
from backend import agent_api, library, index_profile
assert index_profile.is_fts_only()
from unittest.mock import patch
with patch.object(index_profile, "_marked", wraps=index_profile._marked) as marked:
    r=agent_api.search("cerulean",detail="debug")
    assert marked.call_count == 1, marked.call_count
assert r["results"] and r["results"][0]["file"]=="book.md",r
assert r["strategy"]["mode"]=="fts" and not r["strategy"]["rerank"],r
assert "FTS_ONLY_PROFILE" in [x["code"] for x in r["warnings"]],r
for kw in ({"mode":"vector"},{"rerank":True},{"structured":True}):
    try: agent_api.search("cerulean",**kw)
    except library.LibraryError as e: assert e.code=="MODEL_DISABLED"
    else: raise AssertionError(kw)
page=agent_api.read_page("native.pdf",2)
assert page["warnings"] and "FTS_ONLY_EMPTY_PAGE" in [x["code"] for x in page["warnings"]],page
""")
        # Marker alone keeps all subsequent CLI/API operations in native-only mode.
        self.md("book.md","vermilion sundial")
        self.cli("--only","book.md")
        self.assertEqual({r["file"] for r in self.rows()},{"book.md","native.pdf"})
        self.evaluate("""
from backend import agent_api
assert agent_api.search("vermilion")["results"]
assert not agent_api.search("cerulean")["results"]
assert not agent_api.search("retired crimson")["results"]
""")
        self.assertEqual(next(r["uid"] for r in self.rows() if r["file"]=="book.md"),book["uid"])
        self.cli("--rebuild-fts")
        self.cli("--rebuild")
        self.assertEqual(vecstore.table_names(lancedb.connect(str(self.db_path))), ["chunks"])
        self.assertFalse(list(self.db_path.glob(".ingest-pending-*")))
        self.cli("--rebuild-vectors","anything",ok=False)
        self.cli("--only","book.md",ok=False,env={**self.env,"INDEX_PROFILE":"full"})

    def test_failed_scanned_version_preserves_live_rows_pending_and_recovery(self):
        self.native_pdf("book.pdf","native lexicon provenance")
        self.md("other.md","unmodified other text")
        self.cli("--fts-only","--only","book.pdf","other.md")
        before=self.rows()
        self.scanned_pdf("book.pdf")
        self.cli("--only","book.pdf",ok=False)
        self.assertEqual(self.rows(),before)
        pending=self.db_path / f".ingest-pending-{index_profile.LEXICAL_PENDING_SLUG}.json"
        self.assertEqual(json.loads(pending.read_text()),["book.pdf"])
        self.evaluate("""
from backend import agent_api
page=agent_api.read_page("book.pdf",1)
assert "FTS_ONLY_OCR_REQUIRED" in [w["code"] for w in page["warnings"]],page
""")
        self.cli("--rebuild",ok=False)
        self.assertEqual(self.rows(),before)
        self.assertEqual(json.loads(pending.read_text()),["book.pdf"])
        self.native_pdf("book.pdf","recovered quartz narrative")
        self.cli("--only","book.pdf")
        self.assertFalse(pending.exists())
        self.assertNotEqual(self.rows(),before)
        (self.pdf/"book.pdf").unlink()
        self.cli()
        self.assertEqual({r["file"] for r in self.rows()},{"other.md"})

    def test_unmarked_existing_vector_or_text_db_rejected_before_mutation(self):
        db=lancedb.connect(str(self.db_path))
        # Even a text-only unmarked table may be an interrupted legacy write.
        db.create_table("chunks",[{"text":"legacy","uid":"a"}])
        self.md("new.md","my new lexical data")
        self.cli("--fts-only","--only","new.md",ok=False)
        self.assertFalse((self.db_path/index_profile.MARKER).exists())
        self.assertEqual(db.open_table("chunks").count_rows(),1)
        db.create_table("vec_old",[{"uid":"a","vector":[1.0,2.0]}])
        self.cli("--fts-only","--rebuild",ok=False)
        self.assertFalse((self.db_path/index_profile.MARKER).exists())
        self.assertEqual(db.open_table("vec_old").to_arrow().to_pylist()[0]["uid"],"a")
        self.assertEqual(db.open_table("chunks").to_arrow().to_pylist(),[{"text":"legacy","uid":"a"}])

    def test_source_change_during_native_extract_fails(self):
        from backend import ingest
        self.md("changing.md","first")
        path=self.pdf/"changing.md"
        old=hashlib.md5(path.read_bytes()).hexdigest()
        def changed(*args):
            path.write_text("changed during extraction",encoding="utf-8")
            return {"category":"","model_no":"","c_id":"","version":""},[("first",0)]
        with patch.dict(os.environ,{"INDEX_PROFILE":"fts_only"}), patch.object(ingest,"extract_chunks",side_effect=changed):
            with self.assertRaisesRegex(ValueError,"SOURCE_CHANGED"):
                ingest.extract_one(("changing.md",str(path),old,str(self.pdf),None))

    def test_failed_atomic_native_merge_keeps_old_rows_and_pending(self):
        from backend import ingest, ingest_recovery
        self.seed_marked_native("book.md", "first source")
        db=lancedb.connect(self.db_path)
        table=db.open_table("chunks")
        before=table.to_arrow().to_pylist()
        new=[dict(before[0],text="new source")]
        pending=ingest_recovery.Pending(db,index_profile.LEXICAL_PENDING_SLUG)
        state={"errors":[]}
        with patch.object(config,"DB_PATH",str(self.db_path)), patch.object(ingest,"write_state"), patch.object(table,"merge_insert",side_effect=RuntimeError("injected merge failure")):
            writer=ingest._BatchWriter(db,table,None,{"book.md"},state,pending)
            writer.add("book.md",new,[])
            writer.flush()
        self.assertTrue(state["errors"])
        self.assertEqual(table.to_arrow().to_pylist(),before)
        self.assertEqual(pending.files,{"book.md"})

    def test_bundle_fail_closed(self):
        self.seed_marked_native("book.md", "native only text")
        with patch.object(config,"DB_PATH",str(self.db_path)):
            from backend import bundle
            with self.assertRaises(ValueError):
                bundle.export_bundle(self.root/"bad.tar.zst")
            r=bundle.import_bundle(self.root/"unused.tar.zst")
            self.assertFalse(r["ok"])
            self.assertIn("FTS-only",r["error"])
        self.assertFalse((self.root/"bad.tar.zst").exists())

    def test_minority_ocr_pages_are_indexed_with_warning_and_majority_are_rejected(self):
        self.mixed_pdf("illustrated.pdf", text_pages=4, image_pages=1)
        self.mixed_pdf("mostly_scanned.pdf", text_pages=1, image_pages=2)
        self.cli("--fts-only", "--only", "illustrated.pdf")
        rows = self.rows()
        self.assertEqual({r["file"] for r in rows}, {"illustrated.pdf"})
        self.assertTrue(any(r["page"] == 0 for r in rows))
        self.evaluate("""
from backend import agent_api
page = agent_api.read_page("illustrated.pdf", 5)
assert "FTS_ONLY_OCR_REQUIRED" in [w["code"] for w in page["warnings"]], page
""")
        self.cli("--only", "mostly_scanned.pdf", ok=False)
        self.assertEqual({r["file"] for r in self.rows()}, {"illustrated.pdf"})
        pending = self.db_path / f".ingest-pending-{index_profile.LEXICAL_PENDING_SLUG}.json"
        self.assertEqual(json.loads(pending.read_text()), ["mostly_scanned.pdf"])

    def test_health_and_status_report_fts_only_without_vector_warnings(self):
        self.seed_marked_native("book.md", "native only text")
        with patch.object(config, "DB_PATH", str(self.db_path)):
            health = library.index_health(lancedb.connect(str(self.db_path)).open_table("chunks"))
        self.assertEqual(health["index_profile"], "fts_only")
        self.assertEqual(health["warnings"], [])
        self.assertEqual(health["status"], "ok")
        self.assertEqual(health["vector_partitions"], [])
        self.evaluate("""
from fastapi.testclient import TestClient
from backend import main, config
from backend import library
client = TestClient(main.app)
health = client.get("/api/health").json()
assert health["index_profile"] == "fts_only", health
stats = client.get("/api/stats").json()
assert stats["index_profile"] == "fts_only", stats
assert stats["vectors"]["partitions"] == [], stats["vectors"]
status = client.get("/api/v2/status").json()
assert status["index_profile"] == "fts_only", status
assert status["health"]["index_profile"] == "fts_only", status["health"]
assert "VECTOR_MISSING" not in [w["code"] for w in status["health"]["warnings"]], status["health"]
""")


if __name__ == "__main__":
    unittest.main()
