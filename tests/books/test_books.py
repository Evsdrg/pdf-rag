"""Books registry, FTS search, version verification and failure isolation."""
from __future__ import annotations

from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import hashlib
import json
import os
import sqlite3
import subprocess
import sys
import unittest
from backend import books, document_contract
from tests.fixtures import requires_books_source
from tests.fixtures import integration


@integration
class BooksTests(unittest.TestCase):
    def setUp(self):
        self.temp=TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path=Path(self.temp.name)
        self.a=self.path/"source_a"; self.b=self.path/"source_b"
        (self.a/"Fiction").mkdir(parents=True)
        (self.b/"Other").mkdir(parents=True)
        self.cfg=self.path/"books.json"
        self.registry={"schema_version":1,"collections":[
            {"id":"books","index_dir":str(self.path/"index-books"),"roots":[
                {"id":"a","path":str(self.a),"source":"gutenberg",
                 "category_map":[{"source_prefix":["Fiction"],"category":["literature","fiction"]}]},
                {"id":"b","path":str(self.b),"source":"wikisource",
                 "category_map":[{"source_prefix":["Other"],"category":["history"]}]},
             ], "ingest_profile":{"max_chars":1200,"ocr":False},
             "query_profile":{"mode":"fts","rerank":False}},
            {"id":"other","index_dir":str(self.path/"index-other"),"roots":[
                {"id":"a","path":str(self.a),"source":"gutenberg"}],
             "ingest_profile":{},"query_profile":{"mode":"fts","rerank":False}}
        ]}
        self.save()
        self.c=books.load_collection(self.cfg,"books")

    def save(self):
        self.cfg.write_text(json.dumps(self.registry),encoding="utf-8")

    def write(self,root,rel,text):
        f=root/rel; f.parent.mkdir(parents=True,exist_ok=True)
        f.write_text(text,encoding="utf-8")
        return f

    def seed(self):
        self.write(self.a,"Fiction/same.txt","Elizabeth Bennet letter\n\n賈寶玉與林黛玉在紅樓夢。")
        self.write(self.b,"Other/same.txt","Elizabeth Bennet history")
        return books.index_file(self.c,"a","Fiction/same.txt"),books.index_file(self.c,"b","Other/same.txt")

    @requires_books_source
    def test_isolation_scope_exact_categories_and_verify(self):
        a,b=self.seed()
        self.assertNotEqual(a["doc_id"],b["doc_id"])
        r=books.search(self.c,"Elizabeth Bennet")["results"]
        self.assertEqual({item["root_id"] for item in r},{"a","b"})
        r=books.search(self.c,"Elizabeth",source="gutenberg",category=["literature"])["results"]
        self.assertEqual(len(r),1)
        self.assertEqual(r[0]["source_category"],["Fiction"])
        self.assertEqual(r[0]["category"],["literature","fiction"])
        verified=books.read_block(self.c,r[0]["doc_id"],r[0]["block_id"],expected_version=r[0]["version_id"])
        self.assertEqual(verified["text"],r[0]["text"])
        self.assertEqual(verified["source_status"],"locator_verified")
        self.assertEqual(books.search(self.c,"Elizabeth",category=["literatures"])["results"],[])
        self.assertEqual(books.search(self.c,"Elizabeth",source_category=["Fic"])["results"],[])
        self.assertEqual(books.search(self.c,"Elizabeth",category=[])["results"],[])
        self.assertEqual(books.search(self.c,"Elizabeth",file="Fiction/same.txt",root_id="b")["results"],[])
        with self.assertRaises(books.BooksError):
            books.search(self.c,"Elizabeth",file="Fiction/same.txt")
        with self.assertRaises(books.BooksError):
            books.search(books.load_collection(self.cfg,"other"),"Elizabeth")
        another=books.load_collection(self.cfg,"other")
        books.index_file(another,"a","Fiction/same.txt")
        self.assertEqual(len(books.search(another,"Elizabeth")["results"]),1)
        self.assertEqual(books.list_documents(self.c)["generation"],2)
        self.assertEqual(books.list_documents(another)["generation"],1)
        with self.assertRaises(books.BooksError):
            books.read_block(another,r[0]["doc_id"],r[0]["block_id"])

    @requires_books_source
    def test_chinese_search_and_no_automatic_scope_widen(self):
        self.seed()
        self.assertEqual(len(books.search(self.c,"賈寶玉 林黛玉")["results"]),1)
        self.assertEqual(books.search(self.c,"賈寶玉",source="wikisource")["results"],[])
        self.assertEqual(books.search(self.c,"Elizabeth absent")["results"],[])
        self.assertTrue(books.search(self.c,"Elizabeth absent",match="any")["results"])
        self.assertEqual(books.search(self.c,"absent")["results"],[])

    @requires_books_source
    def test_scope_is_applied_before_candidate_limit(self):
        self.seed()
        self.registry["collections"][0]["query_profile"].update(candidate_pool=1,top_k=1)
        self.save()
        limited=books.load_collection(self.cfg,"books")
        for root in ("a","b"):
            found=books.search(limited,"Elizabeth",root_id=root)["results"]
            self.assertEqual(len(found),1)
            self.assertEqual(found[0]["root_id"],root)

    @requires_books_source
    def test_incremental_changed_and_transaction_rollback(self):
        self.seed()
        old=books.search(self.c,"Elizabeth",root_id="a")["results"][0]
        old_gen=books.list_documents(self.c)["generation"]
        unchanged=books.index_file(self.c,"a","Fiction/same.txt")
        self.assertEqual(unchanged["status"],"unchanged")
        self.assertEqual(unchanged["generation"],old_gen)
        file=self.write(self.a,"Fiction/same.txt","New text replacement.")
        self.assertEqual(books.search(self.c,"Elizabeth",root_id="a")["results"],[])
        self.assertTrue(books.search(self.c,"Elizabeth",root_id="a")["skipped_sources"])
        with self.assertRaises(books.BooksError):
            books.read_block(self.c,old["doc_id"],old["block_id"])
        orig=document_contract.iter_document
        def bad(*args,**kw):
            for i,item in enumerate(orig(*args,**kw)):
                yield item
                if i>=1:
                    raise document_contract.DocumentError("intentional fixture",code="TEST_FAILURE")
            raise document_contract.DocumentError("intentional fixture",code="TEST_FAILURE")
        with patch.object(document_contract,"iter_document",side_effect=bad):
            with self.assertRaises(books.BooksError):
                books.index_file(self.c,"a","Fiction/same.txt")
        docs=books.list_documents(self.c,root_id="a")
        self.assertEqual(docs["generation"],old_gen)
        self.assertEqual(docs["documents"][0]["version_id"],old["version_id"])
        # Old FTS rows survive rollback, but original is changed, so search hides them.
        with closing(sqlite3.connect(self.c.database)) as conn:
            self.assertEqual(conn.execute("SELECT count(*) FROM blocks_fts").fetchone()[0],
                             conn.execute("SELECT count(*) FROM blocks").fetchone()[0])
            self.assertEqual(conn.execute("SELECT version_id FROM documents WHERE root_id='a'").fetchone()[0],old["version_id"])
        new=books.index_file(self.c,"a","Fiction/same.txt")
        self.assertEqual(new["generation"],old_gen+1)
        self.assertNotEqual(new["version_id"],old["version_id"])
        self.assertEqual(books.search(self.c,"Elizabeth",root_id="a")["results"],[])
        self.assertEqual(len(books.search(self.c,"replacement",root_id="a")["results"]),1)
        with self.assertRaises(books.BooksError):
            books.read_block(self.c,old["doc_id"],old["block_id"])
        self.assertEqual(file.read_text(),"New text replacement.")

    @requires_books_source
    def test_path_escape_symlinks_and_hard_scope(self):
        private=self.path/"private.txt"; private.write_text("private",encoding="utf-8")
        (self.a/"Fiction/link.txt").symlink_to(private)
        for rel in ("../private.txt","/etc/passwd","Fiction/../link.txt","Fiction/link.txt"):
            with self.subTest(rel=rel), self.assertRaises(books.BooksError):
                books.index_file(self.c,"a",rel)
        self.seed()
        old=books.search(self.c,"Elizabeth",root_id="a")["results"][0]
        src=self.a/"Fiction/same.txt"
        src.unlink(); src.symlink_to(private)
        with self.assertRaises(books.BooksError):
            books.read_block(self.c,old["doc_id"],old["block_id"])
        self.assertEqual(books.search(self.c,"Elizabeth",root_id="a")["results"],[])

    @requires_books_source
    def test_equal_stat_still_requires_strict_hash_read(self):
        self.seed()
        old=books.search(self.c,"Elizabeth",root_id="b")["results"][0]
        f=self.b/"Other/same.txt"; st=f.stat()
        f.write_bytes(b"x"*st.st_size)
        os.utime(f,ns=(st.st_atime_ns,st.st_mtime_ns))
        self.assertEqual(books.search(self.c,"Elizabeth",root_id="b")["results"][0]["source_status"],
                         "stat_match_unverified")
        with self.assertRaises(books.BooksError):
            books.read_block(self.c,old["doc_id"],old["block_id"])

    def test_contract_policy_and_index_path_separation(self):
        with self.assertRaises(books.BooksError):
            books.load_collection(self.cfg,"missing")
        self.registry["collections"][1]["query_profile"]["rerank"]=True
        self.save()
        with self.assertRaises(books.BooksError):
            books.load_collection(self.cfg,"books")
        self.registry["collections"][1]["query_profile"]["rerank"]=False
        self.registry["collections"][1]["index_dir"]=str(self.path/"index-books"/"nested")
        self.save()
        with self.assertRaises(books.BooksError):
            books.load_collection(self.cfg,"books")
        self.registry["collections"][1]["index_dir"]=str(self.a/"nested")
        self.save()
        with self.assertRaises(books.BooksError):
            books.load_collection(self.cfg,"books")

    @requires_books_source
    def test_changed_ingest_contract_fails_closed_but_query_limit_can_change(self):
        self.seed()
        row=self.registry["collections"][0]
        row["query_profile"]["top_k"]=4
        self.save()
        self.assertTrue(books.search(books.load_collection(self.cfg,"books"),"Elizabeth")["results"])
        row["ingest_profile"]["max_chars"]=1000
        self.save()
        fresh=books.load_collection(self.cfg,"books")
        with self.assertRaises(books.BooksError):
            books.list_documents(fresh)
        with self.assertRaises(books.BooksError):
            books.index_file(fresh,"a","Fiction/same.txt")

    @requires_books_source
    def test_parser_upgrade_reindexes_same_source_and_retires_old_block(self):
        self.seed()
        old=books.search(self.c,"Elizabeth",root_id="a")["results"][0]
        fn=document_contract.parser_version_for_format
        def changed(fmt):
            return fn(fmt)+"-test-revision"
        with patch.object(document_contract,"parser_version_for_format",side_effect=changed):
            self.assertEqual(books.search(self.c,"Elizabeth",root_id="a")["results"],[])
            self.assertEqual(books.search(self.c,"Elizabeth",root_id="a")["skipped_sources"][0]["status"],"parser_changed")
            newer=books.index_file(self.c,"a","Fiction/same.txt")
            self.assertEqual(newer["status"],"indexed")
            self.assertNotEqual(newer["version_id"],old["version_id"])
            with self.assertRaises(books.BooksError):
                books.read_block(self.c,old["doc_id"],old["block_id"])
            hit=books.search(self.c,"Elizabeth",root_id="a")["results"][0]
            self.assertEqual(books.read_block(self.c,hit["doc_id"],hit["block_id"])["source_status"],"locator_verified")

    def test_resume_prunes_completed_subtrees_and_preserves_dfs(self):
        paths = ["top.txt", "A/one.txt", "A/nested/two.txt", "Z/last.txt"]
        for path in paths:
            self.write(self.a, path, "test")
        with patch.object(books, "index_file", return_value={}), \
             patch.object(os, "scandir", wraps=os.scandir) as scan:
            page = books.index_root(self.c, "a", after=paths[2])
            self.assertEqual([row["file"] for row in page["results"]], paths[3:])
            scan.reset_mock()
            books.index_root(self.c, "a", after=paths[-1])
            self.assertNotIn(self.a/"A", [Path(c.args[0]) for c in scan.call_args_list])
            (self.a/paths[2]).unlink()
            with self.assertRaises(books.BooksError):
                books.index_root(self.c, "a", after=paths[2])

    def test_scan_small_pages_and_many_shared_prefixes(self):
        for n in range(100):
            self.write(self.a, f"{n:03}.txt", "test")
        check = Path.is_symlink
        with patch.object(books, "index_file", return_value={}), \
             patch.object(Path, "is_symlink", autospec=True, side_effect=check) as probe:
            after = None
            seen = []
            while True:
                page = books.index_root(self.c, "a", after=after, limit=5)
                seen.extend(row["file"] for row in page["results"])
                after = page["next_after"]
                if after is None:
                    break
            self.assertEqual(seen, [f"{n:03}.txt" for n in range(100)])
            self.assertLess(probe.call_count, 200)
        rules = (books.Rule((), ("fallback",)), books.Rule(("A",), ("parent",))) + tuple(
            books.Rule(("A", str(n)), (str(n),)) for n in range(10000))
        root = books.SourceRoot("a", self.a, "test", rules)
        self.assertEqual(root.classify("A/9999/sub/file.txt")[1], ("9999",))
        self.assertEqual(root.classify("A/other/file.txt")[1], ("parent",))
        self.assertEqual(root.classify("file.txt")[1], ("fallback",))

    @requires_books_source
    def test_list_generation_resume_and_scan_pagination(self):
        self.seed()
        page=books.list_documents(self.c,limit=1)
        self.assertTrue(page["next_after"])
        with self.assertRaises(books.BooksError):
            books.list_documents(self.c,limit=1,after=page["next_after"])
        next_page=books.list_documents(self.c,limit=1,after=page["next_after"], expected_generation=page["generation"])
        self.assertNotEqual(page["documents"][0]["doc_id"],next_page["documents"][0]["doc_id"])
        self.write(self.a,"Fiction/another.txt","Another document.")
        self.write(self.a,"Fiction/third.txt","Third document.")
        scan1=books.index_root(self.c,"a",limit=1)
        self.assertTrue(scan1["truncated"])
        scan2=books.index_root(self.c,"a",limit=5,after=scan1["next_after"])
        self.assertFalse(scan2["truncated"])
        self.assertEqual(scan2["scanned"],2)
        with self.assertRaises(books.BooksError):
            books.list_documents(self.c,limit=1,after=page["next_after"],expected_generation=page["generation"])
        with self.assertRaises(books.BooksError):
            books.index_root(self.c,"a",after="missing.txt")

    @requires_books_source
    def test_no_docs_and_existing_unrelated_index_are_not_overwritten(self):
        self.c.index_dir.mkdir()
        body=self.c.index_dir/"legacy.lance"
        body.write_bytes(b"keep")
        self.write(self.a,"a.txt","a valid text")
        with self.assertRaises(books.BooksError):
            books.index_file(self.c,"a","a.txt")
        self.assertEqual(body.read_bytes(),b"keep")
        self.assertFalse(self.c.database.exists())

    @requires_books_source
    def test_actual_cli_and_no_network_modules(self):
        self.write(self.a,"Fiction/book.txt","Asteria test phrase.")
        base=[sys.executable,"-m","backend.books","--registry",str(self.cfg),"--collection","books"]
        indexed=subprocess.run(base+["index","--root","a","--file","Fiction/book.txt"],capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(indexed.stdout)["status"],"indexed")
        found=subprocess.run(base+["search","Asteria"],capture_output=True,text=True,check=True)
        hit=json.loads(found.stdout)["results"][0]
        read=subprocess.run(base+["read","--doc-id",hit["doc_id"],"--block-id",hit["block_id"],
                         "--expected-version",hit["version_id"]],capture_output=True,text=True,check=True)
        self.assertIn("Asteria",json.loads(read.stdout)["text"])
        with patch("socket.create_connection",side_effect=AssertionError("network forbidden")), patch("socket.socket.connect",side_effect=AssertionError("network forbidden")):
            self.assertTrue(books.search(self.c,"Asteria")["results"])
            self.assertEqual(books.index_file(self.c,"a","Fiction/book.txt")["status"],"unchanged")
            self.write(self.a,"Fiction/book.txt","New Asteria phrase.")
            self.assertEqual(books.index_file(self.c,"a","Fiction/book.txt")["status"],"indexed")
            new=books.search(self.c,"Asteria")["results"][0]
            self.assertEqual(books.read_block(self.c,new["doc_id"],new["block_id"])["source_status"],"locator_verified")


if __name__ == "__main__":
    unittest.main()
