"""Grouped books tests; original test cases and fixtures retained."""
from __future__ import annotations

from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from backend import books, books_exact as exact
from backend.books_sidecar import SidecarError, build_sidecar
from tests.fixtures import requires_books_source
from decimal import Decimal
from backend import books_quantity as q, books_sidecar
from tests.fixtures import integration


# books_exact
# Books exact optional sidecar: literal boundaries, scope, stale safety and CLI.

@integration
class ExactTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.a = self.root / "source-a"; self.b = self.root / "source-b"
        (self.a / "analog").mkdir(parents=True); (self.b / "digital").mkdir(parents=True)
        self.registry = self.root / "registry.json"
        self.side = self.root / "exact.sqlite3"
        self.cfg = {"schema_version":1,"collections":[
            {"id":"tech","index_dir":str(self.root/"index"),"roots":[
                {"id":"a","path":str(self.a),"source":"docs",
                 "category_map":[{"source_prefix":["analog"],"category":["tech","analog"]}]},
                {"id":"b","path":str(self.b),"source":"manual",
                 "category_map":[{"source_prefix":["digital"],"category":["tech","digital"]}]}
            ],"ingest_profile":{"max_chars":1200,"ocr":False},
             "query_profile":{"mode":"fts","rerank":False,"top_k":5,"max_per_doc":3,"candidate_pool":200}},
            {"id":"other","index_dir":str(self.root/"index-other"),
             "roots":[{"id":"a","path":str(self.a),"source":"docs"}],"ingest_profile":{},
             "query_profile":{"mode":"fts","rerank":False}}]}
        self.save()
        self.c = books.load_collection(self.registry,"tech")

    def save(self):
        self.registry.write_text(json.dumps(self.cfg),encoding="utf-8")

    def index(self,rid,rel,text,c=None):
        c=c or self.c
        p=c.root(rid).path/rel
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(text,encoding="utf-8")
        return books.index_file(c,rid,rel)

    def seed(self):
        self.index("a","analog/first.txt","型号TPS55289-Q1用于电源 3.3V 5mA. C++ 10µF")
        self.index("b","digital/other.txt","TPS55289-Q10 3.30V 5MA. C# 10μF")
        return exact.build(self.c,self.side)

    def query(self,q,**kw):
        return exact.search(self.c,self.side,q,**kw)

    def test_atoms_boundaries_and_unicode(self):
        cases = [
            ("_CAN_MODE_FD","CAN_MODE_FD",False),
            ("CAN_MODE_FD_","CAN_MODE_FD",False),
            ("TPS55289--Q1","TPS55289",False),
            ("-3.3V","3.3V",False), ("+3.3V","3.3V",False),
            ("−3.3V","3.3V",False), ("USB-C+","USB-C",False),
            ("C##","C#",False), ("αTPS55289-Q1","TPS55289-Q1",False),
            ("a\u0301TPS55289-Q1","TPS55289-Q1",False),
            ("\u200bTPS55289-Q1","TPS55289-Q1",False),
            ("TPS55289-Q1\u200d","TPS55289-Q1",False),
            ("TPS55289‐Q1","TPS55289",False), ("TPS55289‐Q1","Q1",False),
            (".3V","3V",False), ("C++17","C++",False), ("C#12","C#",False),
            ("5MA","5mA",False), ("10µF","10μF",False),
            ("型号TPS55289-Q1用于电源","TPS55289-Q1",True),
            ("[CAN_MODE_FD].","CAN_MODE_FD",True),
            ("型号 ＴＰＳ５５２８９－Ｑ１","TPS55289-Q1",True),
            ("-3.3V","-3.3V",True),("+3.3V","+3.3V",True),
            ("_CAN_MODE_FD","_CAN_MODE_FD",True),("CAN_MODE_FD_","CAN_MODE_FD_",True),
            ("C++17","C++17",True),("C#12","C#12",True),
        ]
        for text,q,expected in cases:
            with self.subTest(text=text,q=q):
                self.assertEqual(exact.query_atom(q) in set(exact.iter_atoms(text)),expected)
        for q in ("ordinary", "水", "USB C", "", "x"*200+"1", "C++?","−3.3V","USB-C3\u200b",False):
            with self.subTest(q=q), self.assertRaises(SidecarError):
                exact.query_atom(q)
        self.assertEqual(exact.query_atom(" ＴＰＳ５５２８９－Ｑ１ "),"TPS55289-Q1")

    @requires_books_source
    def test_exact_evidence_original_scope_and_no_baseline_change(self):
        self.seed()
        base=books.search(self.c,"TPS55289-Q1")
        r=self.query("ＴＰＳ５５２８９－Ｑ１")
        self.assertEqual(r["mode"],"exact")
        self.assertEqual(len(r["results"]),1)
        doc=r["results"][0]
        self.assertEqual(doc["file"],"analog/first.txt")
        self.assertEqual(doc["rank"],1); self.assertEqual(doc["exact_frequency"],1)
        self.assertIn("3.3V",doc["text"])
        self.assertEqual(doc["source_status"],"stat_match_unverified")
        verified=books.read_block(self.c,doc["doc_id"],doc["block_id"],expected_version=doc["version_id"])
        self.assertEqual(verified["text"],doc["text"])
        self.assertEqual(verified["source_status"],"locator_verified")
        self.assertEqual(books.search(self.c,"TPS55289-Q1"),base)
        for q,file in (("TPS55289-Q10","digital/other.txt"),("3.3V","analog/first.txt"),
                       ("3.30V","digital/other.txt"),("5MA","digital/other.txt"),
                       ("5mA","analog/first.txt"),("C++","analog/first.txt"),
                       ("C#","digital/other.txt"),("10µF","analog/first.txt"),("10μF","digital/other.txt")):
            self.assertEqual([x["file"] for x in self.query(q)["results"]],[file])
        for q in ("TPS55289-Q7","5ma","USB-C"):
            r=self.query(q)
            self.assertEqual(r["results"],[])
            self.assertFalse(r["truncated"])
        self.assertEqual(self.query("TPS55289-Q1",source="manual")["results"],[])
        self.assertEqual(self.query("TPS55289-Q1",category=["tech","analog"] )["results"][0]["doc_id"],doc["doc_id"])
        self.assertEqual(self.query("TPS55289-Q1",category=["technology"])["results"],[])
        self.assertEqual(self.query("TPS55289-Q1",source_category=["anal"])["results"],[])
        self.assertEqual(self.query("TPS55289-Q1",doc_id=doc["doc_id"])["results"][0]["file"],doc["file"])
        with self.assertRaises(books.BooksError): self.query("TPS55289-Q1",file="analog/first.txt")
        with self.assertRaises(SidecarError): self.query("TPS55289-Q1 电源")
        with closing(sqlite3.connect(self.side)) as con:
            cols={r[1] for r in con.execute("PRAGMA table_info(postings)")}
            self.assertEqual(cols,{"token","frequency","block_id","doc_id"})
            self.assertNotIn("text",{r[1] for r in con.execute("PRAGMA table_info(documents)")})

    @requires_books_source
    def test_scope_before_candidate_limit_and_truncation(self):
        self.index("a","analog/a.txt","USB-C USB-C USB-C\n\nUSB-C USB-C\n\nUSB-C USB-C")
        self.index("b","digital/b.txt","USB-C")
        exact.build(self.c,self.side)
        self.cfg["collections"][0]["query_profile"].update(candidate_pool=1,top_k=1)
        self.save(); limited=books.load_collection(self.registry,"tech")
        for rid,file in [("a","analog/a.txt"),("b","digital/b.txt")]:
            r=exact.search(limited,self.side,"USB-C",root_id=rid)
            self.assertEqual([x["file"] for x in r["results"]],[file])
        self.assertEqual(exact.search(limited,self.side,"USB-C",source="manual")["results"][0]["file"],"digital/b.txt")
        # Top-K is not guaranteed when quotas or stale candidates consume cap.
        r=self.query("USB-C",top_k=2,max_per_doc=1,scan_limit=2)
        self.assertEqual(len(r["results"]),1); self.assertTrue(r["truncated"])
        self.assertEqual(r["candidate_limit"],2)
        r=self.query("USB-C",top_k=2,max_per_doc=1)
        self.assertEqual(len(r["results"]),2); self.assertFalse(r["truncated"])
        with self.assertRaises(SidecarError): self.query("USB-C",top_k=3,scan_limit=2)
        with self.assertRaises(books.BooksError): self.query("USB-C",scan_limit=0)

    @requires_books_source
    def test_source_stale_generation_replace_and_rebuild(self):
        self.seed()
        old=self.query("TPS55289-Q1")["results"][0]
        self.a.joinpath("analog/first.txt").write_text("Replacement TPS55289-Q2 different",encoding="utf-8")
        r=self.query("TPS55289-Q1")
        self.assertEqual(r["results"],[])
        self.assertEqual(r["skipped_unverified_or_stale"],1)
        old_sidecar=hashlib.sha256(self.side.read_bytes()).hexdigest()
        with self.assertRaises(SidecarError): exact.build(self.c,self.side)
        self.assertEqual(hashlib.sha256(self.side.read_bytes()).hexdigest(),old_sidecar)
        books.index_file(self.c,"a","analog/first.txt")
        with self.assertRaises(SidecarError): self.query("TPS55289-Q1")
        exact.build(self.c,self.side)
        self.assertEqual(self.query("TPS55289-Q1")["results"],[])
        got=self.query("TPS55289-Q2")["results"][0]
        self.assertNotEqual(old["version_id"],got["version_id"])
        copy=self.root/"replace.sqlite3"; shutil.copyfile(self.c.database,copy); os.replace(copy,self.c.database)
        with self.assertRaises(SidecarError): self.query("TPS55289-Q2")
        exact.build(self.c,self.side)
        self.assertEqual(len(self.query("TPS55289-Q2")["results"]),1)

    @requires_books_source
    def test_budget_abort_previous_and_path_kind_contract(self):
        self.seed()
        before=hashlib.sha256(self.side.read_bytes()).hexdigest()
        for kw in ({"max_blocks":1},{"max_postings":1},{"max_atoms_per_block":1}):
            with self.subTest(kw=kw),self.assertRaises(SidecarError):
                exact.build(self.c,self.side,**kw)
            self.assertEqual(hashlib.sha256(self.side.read_bytes()).hexdigest(),before)
        self.assertEqual(len(self.query("C++")["results"]),1)
        with self.assertRaises(SidecarError): exact.build(self.c,self.a/"bad.sqlite3")
        with self.assertRaises(SidecarError): exact.build(self.c,self.c.index_dir/"bad.sqlite3")
        with self.assertRaises(SidecarError): exact.build(self.c,Path("relative.sqlite3"))
        otherpath=self.root/"wrongkind.sqlite3"
        with build_sidecar(self.c,otherpath,kind="different",schema_version=1):
            pass
        with self.assertRaises(SidecarError): exact.search(self.c,otherpath,"C++")
        with self.assertRaises(SidecarError): exact.build(self.c,otherpath)
        another=books.load_collection(self.registry,"other")
        books.index_file(another,"a","analog/first.txt")
        with self.assertRaises(SidecarError): exact.search(another,self.side,"C++")
        with self.assertRaises(SidecarError): exact.build(another,self.side)
        linked=self.root/"hardlink.sqlite3"; os.link(self.side,linked)
        with self.assertRaises(SidecarError): exact.search(self.c,linked,"C++")
        linked.unlink()
        symbolic=self.root/"symlink.sqlite3"; symbolic.symlink_to(self.side)
        with self.assertRaises(SidecarError): exact.search(self.c,symbolic,"C++")

    @requires_books_source
    def test_corrupt_posting_fails_closed(self):
        self.seed()
        with closing(sqlite3.connect(self.side)) as con:
            con.execute("UPDATE postings SET frequency=9 WHERE token='C++'");con.commit()
        with self.assertRaises(SidecarError): self.query("C++")
        exact.build(self.c,self.side)
        with closing(sqlite3.connect(self.side)) as con:
            con.execute("UPDATE postings SET token='C++999' WHERE token='C++'");con.commit()
        with self.assertRaises(SidecarError): self.query("C++999")
        exact.build(self.c,self.side)
        with closing(sqlite3.connect(self.side)) as con:
            con.execute("UPDATE exact_profile SET normalizer='invalid'");con.commit()
        with self.assertRaises(SidecarError): self.query("C++")

    @requires_books_source
    def test_real_cli_build_search_and_rejections(self):
        self.index("a","analog/a.txt","C++ C# USB-C TPS55289-Q1")
        cmd=[sys.executable,"-m","backend.books_exact","--registry",str(self.registry),
             "--collection","tech","--sidecar",str(self.side)]
        proc=subprocess.run(cmd+["build"],capture_output=True,text=True)
        self.assertEqual(proc.returncode,0,proc.stderr)
        self.assertEqual(json.loads(proc.stdout)["stats"]["postings"],4)
        proc=subprocess.run(cmd+["search","C++","--root","a","--top-k","1"],capture_output=True,text=True)
        self.assertEqual(proc.returncode,0,proc.stderr)
        self.assertEqual(json.loads(proc.stdout)["results"][0]["exact_atom"],"C++")
        proc=subprocess.run(cmd+["search","TPS55289-Q7"],capture_output=True,text=True)
        self.assertEqual(proc.returncode,0,proc.stderr)
        self.assertEqual(json.loads(proc.stdout)["results"],[])
        proc=subprocess.run(cmd+["search","ordinary text"],capture_output=True,text=True)
        self.assertEqual(proc.returncode,2,proc.stderr)
        self.assertIn("one supported technical atom",json.loads(proc.stderr)["error"])

    @requires_books_source
    def test_no_network_model_call_path(self):
        self.index("a","analog/a.txt","TPS55289-Q1")
        with patch("socket.socket.connect",side_effect=AssertionError("network denied")), \
             patch("socket.getaddrinfo",side_effect=AssertionError("DNS denied")):
            exact.build(self.c,self.side)
            self.assertEqual(len(self.query("TPS55289-Q1")["results"]),1)


# books_quantity
# Explicit quantity evidence, no models/network or production index changes.

def request(concept="voltage",op="eq",value="5",unit="V",**extra):
    return {"concept":concept,"op":op,"value":value,"unit":unit,**extra}


class ParserTests(unittest.TestCase):
    def test_conversions_and_sign(self):
        self.assertEqual(q.normalize("5","mV","voltage"),Decimal(".005"))
        self.assertEqual(q.normalize("5","MV","voltage"),Decimal("5000000"))
        self.assertEqual(q.normalize("−3.5","V","voltage"),Decimal("-3.5"))
        self.assertEqual(q.normalize(Decimal("-2.5"),"mV","voltage"),Decimal("-.0025"))
        for unit in ("v","MV/m","A","mv"):
            with self.subTest(unit=unit),self.assertRaises(q.QuantityError):
                q.normalize("5",unit,"voltage")
        values,complete=q.extract_mentions("Voltage: −3–−1 V.","voltage")
        self.assertEqual(tuple(map(Decimal,values[0][:2])),(Decimal("-3"),Decimal("-1")))
        self.assertTrue(complete)
        self.assertFalse(q.satisfies(Decimal("-3"),Decimal("-1"),"eq",Decimal("-1"),None))
        self.assertTrue(q.satisfies(Decimal("-3"),Decimal("-1"),"between",Decimal("-3"),Decimal("-1")))
        self.assertFalse(q.satisfies(Decimal("-3"),Decimal("-1"),"gt",Decimal("-2"),None))
        values,_=q.extract_mentions("Voltage: -1.2e-3 V.","voltage")
        self.assertEqual(Decimal(values[0][0]),Decimal("-.0012"))

    def test_reject_unrelated_ambiguous_and_conditionals(self):
        texts=("Voltage discussed. Current: 5 A.",
               "Voltage: 5 V/m.", "Voltage: 5 V / m.", "Voltage: 5 V per m.",
               "Voltage was not 5 V.", "Voltage: 5 V is not allowed.",
               "Voltage: roughly 5 V.", "Voltage: 5 ± 1 V.", "Voltage: 5 V or 3 V.",
               "If ambient changes, voltage is 5 V.", "Voltage: 5 V when unloaded.",
               "At a voltage of 5 V, resistance is measured.",
               "Voltage: 5 V (nominal).", "Voltage: from 5 V.",
               "Voltage: 5 v.","Voltage: 5 V RMS.",
               "Supply voltage: 12 V max.", "Voltage: 12 V min.",
               "Voltage: 12 V typ.", "Voltage: 12 V nom.", "Voltage: 12 V approx.",
               "Max. voltage: 12 V", "Typ. voltage: 12 V", "Nom. voltage: 12 V", "Min. voltage: 12 V",
               "Voltage: 12 V maximum", "Voltage: 12 V rated")
        for text in texts:
            with self.subTest(text=text):
                self.assertEqual(q.extract_mentions(text,"voltage"),([],False))
        found,complete=q.extract_mentions("Voltage: 4 V. Voltage measured at five volts.","voltage")
        self.assertEqual(len(found),1)
        self.assertFalse(complete)
        found,complete=q.extract_mentions("Voltage: 5 mV. Current: 5 A.","voltage")
        self.assertTrue(complete)
        self.assertEqual(Decimal(found[0][0]),Decimal(".005"))

    def test_invalid_typed_requests(self):
        for req in (request(value=5),request(unit="A"),request(op="near"),request(op="between"),
                    request(op="between",upper="4"),request(upper="8"),request(concept="humidity"),
                    request(value="NaN"),request(value="1e999"),{"concept":"voltage"}):
            with self.subTest(req=req),self.assertRaises(q.QuantityError):
                q.validate_request(req)


@integration
@requires_books_source
class SidecarTests(unittest.TestCase):
    def setUp(self):
        td=tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        self.base=Path(td.name)
        self.a=self.base/"source-a";self.b=self.base/"source-b"
        self.a.mkdir();self.b.mkdir()
        self.registry=self.base/"registry.json"; self.side=self.base/"quantity.sqlite"
        self.registry.write_text(json.dumps({"schema_version":1,"collections":[{
            "id":"books","index_dir":str(self.base/"index"),"roots":[
                {"id":"a","source":"tech","path":str(self.a),"category_map":[
                    {"source_prefix":["Lab"],"category":["electronics"]}]},
                {"id":"b","source":"other","path":str(self.b)}],
            "ingest_profile":{},"query_profile":{"mode":"fts","rerank":False,"candidate_pool":200}
        }]}))
        self.c=books.load_collection(self.registry,"books")
        self.write(self.a,"Lab/v1.txt","Voltage: 5000 mV. Direct test.")
        self.write(self.a,"Lab/v2.txt","Voltage: 5 MV. Mismatch.")
        self.write(self.a,"Lab/v3.txt","Voltage measured at five volts.")
        self.write(self.a,"Lab/v4.txt","Voltage mentioned; current: 5 A.")
        self.write(self.a,"Lab/v5.txt","Voltage: 4 V. Voltage measured at five volts.")
        self.write(self.b,"outside.txt","Voltage: 5 V. Outside allowed root.")
        for rid in ("a","b"):
            books.index_root(self.c,rid)

    def write(self,root,rel,content):
        p=root/rel;p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(content,encoding="utf8")
        return p

    def test_only_finalists_rehydrated_and_modified_source_rejected(self):
        source = self.write(self.a, "single.txt", "\n\n".join(
            f"Voltage: 5 V. Direct test {i}." for i in range(100)))
        books.index_root(self.c, "a")
        q.build(self.c, self.side)
        def search():
            return q.search(self.c, self.side, "voltage", request(), pool=50, top_k=3,
                            max_per_doc=3, root_id="a", file="single.txt")
        with patch.object(q, "hydrate", wraps=q.hydrate) as hydrate, \
             patch.object(books, "_source_status", wraps=books._source_status) as status:
            self.assertEqual(search()["match_count"], 3)
            self.assertEqual(hydrate.call_count, 3)
            self.assertEqual(status.call_count, 53)
        rank = q._rank_results
        def change_before_rank(*args):
            source.write_text("changed", encoding="utf-8")
            return rank(*args)
        with patch.object(q, "_rank_results", side_effect=change_before_rank):
            result = search()
            self.assertEqual(result["matches"], [])
            self.assertEqual(result["diagnostics"]["stale_skipped"], 50)

    def test_actual_baseline_scope_unknown_and_original(self):
        before=hashlib.sha256(self.c.database.read_bytes()).hexdigest()
        stats=q.build(self.c,self.side)
        self.assertGreater(stats["stats"]["mentions"],0)
        self.assertEqual(hashlib.sha256(self.c.database.read_bytes()).hexdigest(),before)
        self.assertNotIn(b"Direct test",self.side.read_bytes())
        baseline=books.search(self.c,"voltage",top_k=5,root_id="a")
        self.assertEqual(q.search(self.c,None,"voltage",top_k=5,root_id="a"),baseline)
        result=q.search(self.c,self.side,"voltage",request(),root_id="a",category=["electronics"],top_k=8)
        self.assertEqual([r["file"] for r in result["matches"]],["Lab/v1.txt"])
        self.assertEqual({r["file"] for r in result["unknown"]},{"Lab/v3.txt","Lab/v4.txt","Lab/v5.txt"})
        self.assertEqual(result["diagnostics"]["mismatch"],1)
        self.assertEqual(result["matches"][0]["source_status"],"stat_match_unverified")
        self.assertEqual(result["matches"][0]["quantity_spans"][0]["lo_si"],"5.000")
        span=result["matches"][0]["quantity_spans"][0]
        self.assertEqual(span["literal"],result["matches"][0]["text"][span["start"]:span["end"]])
        self.assertTrue(result["matches"][0]["retrieval_only"])
        self.assertTrue(all(r["quantity_status"]=="unknown" for r in result["unknown"]))
        verified=q.search(self.c,self.side,"voltage",request(),root_id="a",top_k=8,verify_original=True)
        self.assertEqual(verified["matches"][0]["source_status"],"locator_verified")
        empty=q.search(self.c,self.side,"voltage",request(),source="missing",top_k=4)
        self.assertEqual(empty["matches"]+empty["unknown"],[])
        capped=q.search(self.c,self.side,"voltage",request(),top_k=1)
        self.assertEqual(capped["match_count"]+capped["unknown_count"],1)

    def test_stale_sidecar_failed_build_preserves_previous(self):
        q.build(self.c,self.side)
        old=self.side.read_bytes()
        with self.assertRaises((books_sidecar.SidecarError,books.BooksError)):
            q.build(self.c,self.side,max_blocks=1)
        self.assertEqual(old,self.side.read_bytes())
        with self.assertRaises(books.BooksError):
            q.build(self.c,self.side,max_mentions=1)
        self.assertEqual(old,self.side.read_bytes())
        self.write(self.a,"Lab/v6.txt","Voltage: 5 V.")
        books.index_file(self.c,"a","Lab/v6.txt")
        with self.assertRaises(books.BooksError):
            q.search(self.c,self.side,"voltage",request())
        q.build(self.c,self.side)
        self.assertTrue(q.search(self.c,self.side,"voltage",request())["matches"])

    def test_source_changes_and_bad_sidecar_evidence(self):
        q.build(self.c,self.side)
        f=self.a/"Lab/v1.txt"
        f.write_text("Voltage: 2 V. Changed.",encoding="utf8")
        out=q.search(self.c,self.side,"voltage",request(),root_id="a")
        self.assertFalse(out["matches"])
        old=self.side.read_bytes()
        with self.assertRaises(books.BooksError):
            q.build(self.c,self.side)
        self.assertEqual(old,self.side.read_bytes())
        books.index_file(self.c,"a","Lab/v1.txt")
        q.build(self.c,self.side)
        with closing(sqlite3.connect(self.side)) as conn:
            conn.execute("UPDATE mentions SET lo='5' WHERE concept='voltage'");conn.commit()
        with self.assertRaises(q.QuantityError):
            q.search(self.c,self.side,"voltage",request(),root_id="a")

    def test_cli_and_offline(self):
        prefix=[sys.executable,"-m","backend.books_quantity","--registry",str(self.registry),
                "--collection","books","--sidecar",str(self.side)]
        run=subprocess.run(prefix+["build"],capture_output=True,text=True,check=True)
        self.assertGreater(json.loads(run.stdout)["stats"]["blocks"],0)
        typed=subprocess.run(prefix+["search","voltage","--concept","voltage","--op","eq","--value","5","--unit","V",
                                      "--root","a","--verify-original"],capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(typed.stdout)["matches"][0]["source_status"],"locator_verified")
        plain=subprocess.run(prefix+["search","voltage","--root","a"],capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(plain.stdout),books.search(self.c,"voltage",root_id="a"))
        bad=subprocess.run(prefix+["search","voltage","--concept","voltage"],capture_output=True,text=True)
        self.assertEqual(bad.returncode,2)
        with patch("socket.create_connection",side_effect=AssertionError("network forbidden")), \
                patch("socket.socket.connect",side_effect=AssertionError("network forbidden")):
            q.build(self.c,self.side)
            self.assertTrue(q.search(self.c,self.side,"voltage",request())["matches"])


if __name__ == "__main__":
    unittest.main()
