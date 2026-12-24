"""Opt-in Books graph: correctness and fail-closed isolation, local only."""
from contextlib import closing
from hashlib import sha256
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from backend import books, graph_sidecar as graph
from tests.fixtures import requires_books_source
from tests.fixtures import integration


@integration
@requires_books_source
class GraphTests(unittest.TestCase):
    def setUp(self):
        td = tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        self.base = Path(td.name)
        self.a = self.base / "source-a"
        self.b = self.base / "source-b"
        self.a.mkdir()
        self.b.mkdir()
        self.registry = self.base / "registry.json"
        self.graph = self.base / "sidecar.sqlite3"
        self.lexicon = self.base / "lexicon.json"
        data = {"schema_version": 1, "collections": [
            {"id":"books","index_dir":str(self.base/"books-index"),"roots":[
                {"id":"a","source":"local-a","path":str(self.a),"category_map":[
                    {"source_prefix":["Fiction"],"category":["literature","fiction"]}]},
                {"id":"b","source":"local-b","path":str(self.b),"category_map":[
                    {"source_prefix":["History"],"category":["history"]}]}
                ],"ingest_profile":{"max_chars":100},"query_profile":{"mode":"fts","rerank":False,"max_per_doc":8}},
            {"id":"other","index_dir":str(self.base/"other-index"),"roots":[
                {"id":"a","source":"local-a","path":str(self.a)}],
                "ingest_profile":{"max_chars":100},"query_profile":{"mode":"fts","rerank":False}}
        ]}
        self.registry.write_text(json.dumps(data),encoding="utf-8")
        self.c = books.load_collection(self.registry,"books")
        self.lexicon.write_text(json.dumps({"schema_version":1,"collection":"books","entities":[
            {"id":"asteria","terms":["Asteria"]},
            {"id":"lantern","terms":["hidden lantern"]},
            {"id":"baoyu","terms":["賈寶玉"]}
        ]}),encoding="utf-8")
        self.write("a","Fiction/seed.txt","Asteria blue comet.\n\nAn adjacent diary note.")
        self.write("a","Fiction/target.txt","Asteria found the hidden lantern.")
        self.write("a","Fiction/zh.md","# 章一\n\n賈寶玉談論茶。\n\n賈寶玉與林黛玉同遊。")
        self.write("b","History/outside.txt","Asteria secret outside scope.")
        self.seed()

    def write(self,root,rel,content):
        folder=self.a if root=="a" else self.b
        p=folder/rel
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(content,encoding="utf-8")
        return p

    def seed(self):
        for rid in ("a","b"):
            books.index_root(self.c,rid)

    def build(self,**kw):
        return graph.build(self.c,self.graph,self.lexicon,**kw)

    def test_lexicon_literal_boundaries_and_ambiguous_rejection(self):
        lex=graph.load_lexicon(self.lexicon,"books")
        self.assertEqual(lex.mentions("asteria asterial ASTERIA, 賈寶玉呀",10),("asteria","baoyu"))
        self.assertEqual(lex.mentions("xasteria asterial",10),())
        self.lexicon.write_text(json.dumps({"schema_version":1,"collection":"books","entities":[
            {"id":"one","terms":["Ａsteria"]},{"id":"two","terms":["asteria"]}
        ]}),encoding="utf-8")
        with self.assertRaises(graph.GraphError):
            self.build()

    def test_build_no_source_write_or_text_and_no_entity_clique(self):
        before=sha256(self.c.database.read_bytes()).hexdigest()
        out=self.build()
        self.assertGreater(out["stats"]["edges"],0)
        self.assertEqual(before,sha256(self.c.database.read_bytes()).hexdigest())
        self.assertNotIn(b"secret outside scope",self.graph.read_bytes())
        self.assertNotIn(b"Asteria blue comet",self.graph.read_bytes())
        with closing(sqlite3.connect(self.graph)) as conn:
            self.assertEqual(out["stats"]["nodes"],conn.execute("SELECT count(*) FROM nodes").fetchone()[0])
            self.assertEqual(out["stats"]["edges"],conn.execute("SELECT count(*) FROM edges").fetchone()[0])
            self.assertEqual(conn.execute("""SELECT count(*) FROM edges e JOIN nodes a ON a.id=e.src
                  JOIN nodes b ON b.id=e.dst WHERE a.kind='entity' AND b.kind='entity'""").fetchone()[0],0)
            self.assertEqual(conn.execute("""SELECT count(*) FROM edges e JOIN nodes a ON a.id=e.src
                  JOIN nodes b ON b.id=e.dst WHERE e.type IN ('next','prev','member_of','section_contains')
                      AND (a.doc_id!=b.doc_id OR a.version_id!=b.version_id)""").fetchone()[0],0)
            self.assertGreater(conn.execute("SELECT count(*) FROM edges WHERE type='mentions'").fetchone()[0],0)
            self.assertGreater(conn.execute("SELECT count(*) FROM edges WHERE type='section_contains'").fetchone()[0],0)
            names={r[1] for r in conn.execute("PRAGMA table_info(nodes)")}
            self.assertNotIn("text",names)

    def test_baseline_identity_expansion_scope_and_verified_locator(self):
        self.build()
        query="blue comet"
        opts=dict(top_k=6,max_per_doc=6,root_id="a",source="local-a",category=["literature"])
        baseline=books.search(self.c,query,**opts)
        off=graph.search(self.c,None,query,graph=False,**opts)
        self.assertEqual(off,baseline)
        self.assertEqual(len(off["results"]),1)
        on=graph.search(self.c,self.graph,query,graph=True,**opts)
        self.assertGreater(on["graph"]["expanded"],0)
        self.assertEqual(on["results"][0]["block_id"],off["results"][0]["block_id"])
        self.assertTrue(all(x["root_id"]=="a" and x["category"]==["literature","fiction"] for x in on["results"]))
        self.assertLessEqual(len(on["results"]),6)
        self.assertTrue(any("target.txt" in x["file"] for x in on["results"]))
        for hit in on["results"]:
            if "graph_trace" in hit:
                trace=hit["graph_trace"]
                self.assertTrue(trace["retrieval_only"])
                self.assertLessEqual(trace["hops"],2)
                self.assertEqual(books.read_block(self.c,hit["doc_id"],hit["block_id"],
                    expected_version=hit["version_id"])["text"],hit["text"])
        scoped=graph.search(self.c,self.graph,query,graph=True,root_id="b")
        self.assertEqual(scoped["results"],[])
        self.assertEqual(scoped["graph"]["seed_count"],0)

    def test_fixed_baseline_prefix_and_budget(self):
        for n in range(6):
            self.write("a",f"Fiction/seed{n}.txt",f"Asteria blue comet dispatch {n}.")
        self.seed()
        self.build()
        baseline=books.search(self.c,"blue comet",top_k=5,max_per_doc=5)
        result=graph.search(self.c,self.graph,"blue comet",top_k=5,max_per_doc=5)
        protected=result["graph"]["protected_baseline_count"]
        self.assertEqual(protected,3)
        self.assertEqual([x["block_id"] for x in result["results"][:protected]],
                         [x["block_id"] for x in baseline["results"][:protected]])
        self.assertLessEqual(len(result["results"]),5)
        tiny=graph.search(self.c,self.graph,"blue comet",top_k=5,max_visits=1,fanout=1,max_per_doc=8)
        self.assertLessEqual(tiny["graph"]["visited"],1)
        self.assertTrue(tiny["graph"]["traversal_budget_exhausted"])
        single=graph.search(self.c,self.graph,"blue comet",top_k=1)
        base1=books.search(self.c,"blue comet",top_k=1)
        self.assertEqual(single["results"],base1["results"])
        self.assertEqual(single["graph"]["expanded"],0)

    def test_fill_only_preserves_every_baseline_hit_and_only_fills_vacancies(self):
        self.build()
        opts=dict(top_k=6,max_per_doc=6,root_id="a")
        baseline=books.search(self.c,"blue comet",**opts)
        filled=graph.search(self.c,self.graph,"blue comet",fill_only=True,**opts)
        self.assertTrue(filled["graph"]["fill_only"])
        protected=len(baseline["results"])
        self.assertEqual(filled["graph"]["protected_baseline_count"],protected)
        self.assertEqual(filled["results"][:protected],baseline["results"])
        self.assertTrue(filled["graph"]["expanded"])
        self.assertLessEqual(len(filled["results"]),6)
        self.assertEqual(filled["graph"]["expanded"],len(filled["results"])-protected)
        capped=graph.search(self.c,self.graph,"blue comet",fill_only=True,root_id="a",top_k=6,max_per_doc=1)
        self.assertEqual(len({x["doc_id"] for x in capped["results"]}),len(capped["results"]))
        empty=graph.search(self.c,self.graph,"missingquery",fill_only=True,top_k=6)
        self.assertEqual(empty["results"],[])
        self.assertEqual(empty["graph"]["visited"],0)
        prefix=[sys.executable,"-m","backend.graph_sidecar","--registry",str(self.registry),
                "--collection","books","--graph-path",str(self.graph)]
        run=subprocess.run(prefix+["search","blue comet","--graph","on","--fill-only",
                                   "--root","a","--top-k","6","--max-per-doc","6"],
                           capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(run.stdout),filled)
        off=subprocess.run(prefix+["search","blue comet","--graph","off","--fill-only",
                                   "--root","a","--top-k","6","--max-per-doc","6"],
                            capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(off.stdout),baseline)

    def test_fill_only_full_k_checks_graph_but_never_traverses(self):
        for n in range(6):
            self.write("a",f"Fiction/full{n}.txt",f"Asteria blue comet entry {n}.")
        self.seed()
        self.build()
        opts=dict(top_k=4,max_per_doc=4,root_id="a")
        baseline=books.search(self.c,"blue comet",**opts)
        self.assertEqual(len(baseline["results"]),4)
        with patch.object(graph,"_neighbors",side_effect=AssertionError("must not traverse graph")):
            filled=graph.search(self.c,self.graph,"blue comet",fill_only=True,**opts)
        self.assertEqual(filled["results"],baseline["results"])
        self.assertEqual(filled["graph"]["protected_baseline_count"],4)
        self.assertEqual(filled["graph"]["visited"],0)
        self.assertEqual(filled["graph"]["seed_count"],0)
        self.assertEqual(filled["graph"]["expanded"],0)
        prefix=[sys.executable,"-m","backend.graph_sidecar","--registry",str(self.registry),
                "--collection","books","--graph-path",str(self.graph)]
        run=subprocess.run(prefix+["search","blue comet","--graph","on","--fill-only",
                                   "--root","a","--top-k","4","--max-per-doc","4"],
                            capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(run.stdout),filled)
        self.write("a","Fiction/stale.txt","Asteria blue comet new document.")
        books.index_file(self.c,"a","Fiction/stale.txt")
        with self.assertRaisesRegex(graph.GraphError,"STALE_GRAPH"):
            graph.search(self.c,self.graph,"blue comet",fill_only=True,**opts)

    def test_entity_and_section_hubs_pruned(self):
        out=self.build(max_entity_degree=1,max_section_degree=1)
        self.assertIn("asteria",out["stats"]["excluded_entity_hubs"])
        self.assertGreater(out["stats"]["excluded_section_hubs"],0)
        with closing(sqlite3.connect(self.graph)) as conn:
            self.assertEqual(conn.execute("SELECT count(*) FROM nodes WHERE entity_id='asteria'").fetchone()[0],0)
            self.assertEqual(out["stats"]["edges"],conn.execute("SELECT count(*) FROM edges").fetchone()[0])

    def test_source_mutation_refused_and_new_generation_stale(self):
        self.build()
        self.write("a","Fiction/target.txt","Asteria altered target now no lantern.")
        result=graph.search(self.c,self.graph,"blue comet",root_id="a",top_k=6,max_per_doc=6)
        self.assertFalse(any("target.txt" in x["file"] for x in result["results"]))
        books.index_file(self.c,"a","Fiction/target.txt")
        with self.assertRaisesRegex(graph.GraphError,"STALE_GRAPH"):
            graph.search(self.c,self.graph,"blue comet")
        self.assertNotIn("graph",graph.search(self.c,None,"blue comet",graph=False))
        self.build()
        self.assertTrue(graph.search(self.c,self.graph,"blue comet")["graph"]["enabled"])

    def test_replaced_database_with_same_generation_stales(self):
        self.build()
        replacement=self.base/"replacement.sqlite3"
        replacement.write_bytes(self.c.database.read_bytes())
        os.replace(replacement,self.c.database)
        with self.assertRaisesRegex(graph.GraphError,"STALE_GRAPH"):
            graph.search(self.c,self.graph,"blue comet")

    def test_old_graph_preserved_on_bad_lexicon_budget_and_unsafe_path(self):
        self.build()
        old=sha256(self.graph.read_bytes()).hexdigest()
        good=self.lexicon.read_bytes()
        self.lexicon.write_text("not-json")
        with self.assertRaises(graph.GraphError):
            self.build()
        self.lexicon.write_bytes(good)
        with self.assertRaises(graph.GraphError):
            self.build(max_blocks=1)
        with self.assertRaises(graph.GraphError):
            self.build(max_edges=1)
        self.assertEqual(sha256(self.graph.read_bytes()).hexdigest(),old)
        symlink=self.base/"symlink.sqlite"; symlink.symlink_to(self.graph)
        unrelated=self.base/"unrelated.sqlite"; unrelated.write_bytes(b"operator data")
        for p in (self.c.database,self.a/"sidecar.sqlite3",self.c.index_dir/"sidecar.sqlite3",
                  symlink,unrelated,self.base,"relative.sqlite3"):
            with self.subTest(path=p),self.assertRaises(graph.GraphError):
                graph.build(self.c,p,self.lexicon)
        self.assertEqual(unrelated.read_bytes(),b"operator data")

    def test_wrong_collection_and_scope(self):
        self.build()
        other=books.load_collection(self.registry,"other")
        books.index_root(other,"a")
        with self.assertRaisesRegex(graph.GraphError,"STALE_GRAPH"):
            graph.search(other,self.graph,"blue comet")
        lx=self.base/"other-lexicon.json"
        lx.write_text(json.dumps({"schema_version":1,"collection":"other","entities":[]}))
        with self.assertRaises(graph.GraphError):
            graph.build(other,self.graph,lx)
        with self.assertRaises(books.BooksError):
            graph.search(self.c,self.graph,"blue comet",root_id="unknown")
        base=books.search(self.c,"blue comet",root_id="a")["results"][0]
        on=graph.search(self.c,self.graph,"blue comet",root_id="a",file=base["file"],top_k=6,max_per_doc=6)
        self.assertTrue(all(x["file"]==base["file"] for x in on["results"]))

    def test_actual_cli_and_network_forbidden(self):
        prefix=[sys.executable,"-m","backend.graph_sidecar","--registry",str(self.registry),
                "--collection","books","--graph-path",str(self.graph)]
        run=subprocess.run(prefix+["build","--lexicon",str(self.lexicon)],capture_output=True,text=True,check=True)
        self.assertGreater(json.loads(run.stdout)["stats"]["blocks"],0)
        on=subprocess.run(prefix+["search","blue comet","--graph","on","--root","a"],capture_output=True,text=True,check=True)
        self.assertTrue(json.loads(on.stdout)["graph"]["enabled"])
        off=subprocess.run(prefix+["search","blue comet","--graph","off","--root","a"],capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(off.stdout),books.search(self.c,"blue comet",root_id="a"))
        with patch("socket.create_connection",side_effect=AssertionError("network forbidden")), \
                patch("socket.socket.connect",side_effect=AssertionError("network forbidden")):
            self.build()
            self.assertTrue(graph.search(self.c,self.graph,"blue comet")["results"])


if __name__ == "__main__":
    unittest.main()
