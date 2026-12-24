"""Books sidecar lifecycle integration, independent from feature extraction."""
from contextlib import closing
from dataclasses import replace
import hashlib
import json
import os
from pathlib import Path
import shutil
import sqlite3
import tempfile
import unittest
from backend import books, books_sidecar as sc
from tests.fixtures import requires_books_source
from tests.fixtures import integration


@integration
@requires_books_source
class SidecarLifecycleTest(unittest.TestCase):
    def setUp(self):
        td = tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        self.base = Path(td.name).resolve()
        self.a = self.base / "a"
        self.b = self.base / "b"
        self.a.mkdir()
        self.b.mkdir()
        (self.a / "manuals").mkdir()
        self.afile = self.a / "manuals" / "alpha.txt"
        self.bfile = self.b / "beta.txt"
        self.afile.write_text("alpha QA unique origin prose", encoding="utf-8")
        self.bfile.write_text("beta QA unique origin prose", encoding="utf-8")
        cfg = {
            "schema_version": 1,
            "collections": [
                {"id": "qa", "index_dir": str(self.base / "idx"),
                 "roots": [
                     {"id":"a","source":"local-a","path":str(self.a),
                      "category_map":[{"source_prefix":["manuals"],"category":["tech","manuals"]}]},
                     {"id":"b","source":"local-b","path":str(self.b)},
                 ],
                 "ingest_profile":{"max_chars":100},
                 "query_profile":{"mode":"fts","rerank":False}},
                {"id":"other","index_dir":str(self.base/"other-index"),
                 "roots":[{"id":"a","source":"local-a","path":str(self.a)}],
                 "ingest_profile":{"max_chars":100},
                 "query_profile":{"mode":"fts","rerank":False}},
            ],
        }
        registry = self.base / "registry.json"
        registry.write_text(json.dumps(cfg), encoding="utf-8")
        self.c = books.load_collection(registry, "qa")
        self.other = books.load_collection(registry, "other")
        books.index_file(self.c, "a", "manuals/alpha.txt")
        books.index_file(self.c, "b", "beta.txt")
        books.index_file(self.other, "a", "manuals/alpha.txt")
        self.path = self.base / "qa.sqlite3"

    def build(self, *, c=None, path=None, kind="qa-test", version=1,
              max_blocks=20, feature="qa-feature"):
        c = self.c if c is None else c
        path = self.path if path is None else path
        with sc.build_sidecar(c,path,kind=kind,schema_version=version) as (src,out,identity):
            out.execute("CREATE TABLE features(block_id TEXT NOT NULL, version_id TEXT NOT NULL, feature TEXT NOT NULL)")
            for row in sc.iter_current_blocks(c,src,max_blocks=max_blocks):
                out.execute("INSERT INTO features VALUES(?,?,?)",(row["block_id"], row["version_id"],feature))
        return identity

    def read(self):
        return sc.read_sidecar(self.c,self.path,kind="qa-test",schema_version=1)

    def test_build_scope_and_locator_without_mutating_books(self):
        prior = self.c.database.read_bytes()
        identity = self.build()
        self.assertEqual(prior,self.c.database.read_bytes())
        self.assertNotIn(b"unique origin prose",self.path.read_bytes())
        with self.read() as (src,side,source):
            self.assertEqual(identity,source)
            self.assertEqual(source["collection"],"qa")
            self.assertEqual(source["contract"],self.c.contract)
            self.assertEqual(side.execute("SELECT count(*) FROM features").fetchone()[0],2)
            meta = dict(side.execute("SELECT key,value FROM sidecar_metadata").fetchall())
            self.assertEqual(json.loads(meta["source"]),source)
            self.assertEqual(set(meta),{"source","kind","schema_version"})
            for row in side.execute("SELECT block_id,version_id FROM features"):
                bid,ver = row
                doc = sc.hydrate(self.c,src,bid,expected_version=ver)
                self.assertIsNotNone(doc)
                self.assertEqual(doc["source_status"],"stat_match_unverified")
                actual = sc.hydrate(self.c,src,bid,scope={"root_id":doc["root_id"]},
                                    expected_version=ver)
                self.assertEqual(doc,actual)
                other = "a" if doc["root_id"] == "b" else "b"
                self.assertIsNone(sc.hydrate(self.c,src,bid,scope={"root_id":other}))
                self.assertIsNone(sc.hydrate(self.c,src,bid,expected_version="0"*64))
                if doc["root_id"] == "a":
                    self.assertEqual(doc,sc.hydrate(self.c,src,bid,scope={"category":["tech"],"source":"local-a","root_id":"a","file":"manuals/alpha.txt"}))
                    self.assertIsNone(sc.hydrate(self.c,src,bid,scope={"category":["tech","wrong"]}))
                verified = books.read_block(self.c,doc["doc_id"],bid,expected_version=ver)
                self.assertEqual(verified["text"],doc["text"])
            self.assertIsNone(sc.hydrate(self.c,src,"0"*64))
            with self.assertRaises(books.BooksError):
                sc.hydrate(self.c,src,"not a digest")
            with self.assertRaises(books.BooksError):
                sc.hydrate(self.c,src,"0"*64,scope={"file":"beta.txt"})

    def test_invalid_target_paths_preserve_existing_files(self):
        regular = self.base / "unrelated.txt"
        regular.write_bytes(b"unrelated data")
        symlink = self.base / "link"
        symlink.symlink_to(regular)
        dangling = self.base / "dangling"
        dangling.symlink_to(self.base / "nonexistent")
        hardlink = self.base / "hardlink"
        os.link(regular,hardlink)
        db_alias = self.base / "db-alias"
        os.link(self.c.database,db_alias)
        parentlink = self.base / "parentlink"
        parentlink.symlink_to(self.b,target_is_directory=True)
        try:
            for path in ("relative.sqlite3",self.a/"data.db",self.c.index_dir/"data.db",
                         self.base/"missing"/"data.db",regular,symlink,dangling,hardlink,
                         db_alias,self.b,parentlink/"data.db"):
                with self.subTest(path=path), self.assertRaises(books.BooksError):
                    self.build(path=path)
            self.assertEqual(regular.read_bytes(),b"unrelated data")
            self.assertTrue(symlink.is_symlink())
            self.assertTrue(dangling.is_symlink())
            self.assertFalse((self.b/"data.db").exists())
        finally:
            db_alias.unlink()

    def test_other_collection_directory_protected(self):
        forbidden = self.other.index_dir/"unintended.sqlite3"
        with self.assertRaises(books.BooksError):
            self.build(path=forbidden)
        self.assertFalse(forbidden.exists())

    def test_sidecar_wal_mode_rejected(self):
        self.build()
        with closing(sqlite3.connect(self.path)) as conn:
            self.assertEqual(conn.execute("PRAGMA journal_mode=WAL").fetchone()[0],"wal")
        with self.assertRaises(books.BooksError):
            with self.read():
                self.fail("unexpected WAL sidecar accepted")

    def test_cross_kind_collection_and_contract_rejected(self):
        self.build()
        prior = self.path.read_bytes()
        for c, kind, version in ((self.c,"quantity",1),(self.c,"qa-test",2),
                                 (self.other,"qa-test",1),
                                 (replace(self.c,max_chars=101),"qa-test",1)):
            with self.subTest(c=c.collection_id,kind=kind,version=version):
                with self.assertRaises(books.BooksError):
                    self.build(c=c,kind=kind,version=version)
                with self.assertRaises(books.BooksError):
                    with sc.read_sidecar(c,self.path,kind=kind,schema_version=version):
                        self.fail("cross-bound sidecar accepted")
                self.assertEqual(self.path.read_bytes(),prior)

    def test_stale_generation_and_rebuild(self):
        old = self.build()
        self.afile.write_text("updated QA alpha text",encoding="utf-8")
        books.index_file(self.c,"a","manuals/alpha.txt")
        with self.assertRaises(books.BooksError):
            with self.read():
                self.fail("stale generation accepted")
        new = self.build()
        self.assertGreater(new["generation"],old["generation"])
        with self.read() as (src,side,ident):
            self.assertEqual(ident,new)
            for bid,ver in side.execute("SELECT block_id,version_id FROM features"):
                self.assertIsNotNone(sc.hydrate(self.c,src,bid,expected_version=ver))

    def test_database_replacement_equal_generation_rejected(self):
        first = self.build()
        copied = self.base/"copy.sqlite3"
        shutil.copy2(self.c.database,copied)
        os.replace(copied,self.c.database)
        with books.connect(self.c) as conn:
            self.assertEqual(int(books._metadata(conn,"generation")),first["generation"])
        with self.assertRaises(books.BooksError):
            with self.read():
                self.fail("copied DB accepted as same generation/identity")
        second = self.build()
        self.assertNotEqual(first["file_identity"],second["file_identity"])

    def test_source_change_during_pinned_read_rejected(self):
        self.build()
        copy = self.base/"source-copy.sqlite3"
        shutil.copy2(self.c.database,copy)
        with self.assertRaises(books.BooksError):
            with self.read():
                os.replace(copy,self.c.database)

    def test_sidecar_change_during_read_rejected(self):
        self.build()
        copy = self.base/"side-copy.sqlite3"
        shutil.copy2(self.path,copy)
        with self.assertRaises(books.BooksError):
            with self.read():
                os.replace(copy,self.path)

    def test_failed_build_preserves_existing_and_cleans_temporary(self):
        self.build()
        prior = hashlib.sha256(self.path.read_bytes()).hexdigest()
        with self.assertRaises(books.BooksError):
            self.build(max_blocks=1)
        with self.assertRaises(RuntimeError):
            with sc.build_sidecar(self.c,self.path,kind="qa-test",schema_version=1) as (_,out,_):
                out.execute("CREATE TABLE failure(value)")
                raise RuntimeError("abort build")
        with self.assertRaises(books.BooksError):
            with sc.build_sidecar(self.c,self.path,kind="qa-test",schema_version=1) as (_,out,_):
                out.commit()
        self.assertEqual(hashlib.sha256(self.path.read_bytes()).hexdigest(),prior)
        self.assertEqual(list(self.base.glob(".books-lexical-*")),[])
        with self.read() as (_,side,_):
            self.assertEqual(side.execute("SELECT count(*) FROM features").fetchone()[0],2)

    def test_changed_source_hydration_suppressed(self):
        self.build()
        self.afile.write_text("modified without reindex",encoding="utf-8")
        with self.read() as (src,side,_):
            live = [sc.hydrate(self.c,src,bid,expected_version=ver)
                    for bid,ver in side.execute("SELECT block_id,version_id FROM features")]
            self.assertEqual(sum(x is None for x in live),1)
            self.assertEqual([x["root_id"] for x in live if x is not None],["b"])

    def test_missing_source_does_not_publish_incomplete_sidecar(self):
        self.build()
        prior = self.path.read_bytes()
        temporary = self.base/"moved-alpha"
        self.afile.rename(temporary)
        try:
            with self.assertRaises(books.BooksError):
                self.build()
            self.assertEqual(self.path.read_bytes(),prior)
            self.assertEqual(list(self.base.glob(".books-lexical-*")),[])
            with self.read() as (src,side,_):
                hydrated = [sc.hydrate(self.c,src,bid,expected_version=ver)
                            for bid,ver in side.execute("SELECT block_id,version_id FROM features")]
                self.assertEqual(sum(x is None for x in hydrated),1)
        finally:
            temporary.rename(self.afile)
        # Restoring the exact same file without an indexing cycle must not
        # produce a silent hole from a previous incomplete sidecar build.
        with self.read() as (src,side,_):
            hydrated = [sc.hydrate(self.c,src,bid,expected_version=ver)
                        for bid,ver in side.execute("SELECT block_id,version_id FROM features")]
            self.assertEqual({x["root_id"] for x in hydrated if x is not None},{"a","b"})

    def test_metadata_corruption_fails_closed(self):
        self.build()
        with closing(sqlite3.connect(self.path)) as side:
            side.execute("UPDATE sidecar_metadata SET value='invalid-json' WHERE key='source'")
            side.commit()
        prior = self.path.read_bytes()
        with self.assertRaises(books.BooksError):
            with self.read():
                self.fail("bad metadata accepted")
        with self.assertRaises(books.BooksError):
            self.build()
        self.assertEqual(self.path.read_bytes(),prior)


if __name__ == "__main__":
    unittest.main()
