"""Explicit quantity evidence, no models/network or production index changes."""
from contextlib import closing
from decimal import Decimal
from pathlib import Path
import hashlib
import json
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

from backend import books, books_quantity as q, books_sidecar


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


from tests.support import requires_books_source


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


if __name__=="__main__":unittest.main()
