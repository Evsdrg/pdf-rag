"""Grouped books tests; original test cases and fixtures retained."""
from __future__ import annotations

from contextlib import closing
import hashlib
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from backend import books, books_lexicon
from tests.fixtures import requires_books_source, REPO_ROOT
import random
from tests.fixtures import integration


# books_natural_profile
# Natural query is explicit OR; optional dictionary is separate/hash-bound.

class Fixture:
    def __init__(self, path):
        self.path = path
        self.source = path / "source"
        self.source.mkdir()
        (self.source / "fiction").mkdir()
        (self.source / "history").mkdir()
        self.positive = self.source / "fiction" / "a.txt"
        self.positive.write_text("自然语言处理是计算机科学。Elizabeth writes a letter.", encoding="utf-8")
        (self.source / "history" / "b.txt").write_text("档案记录 Elizabeth writes history.", encoding="utf-8")
        self.registry = path / "registry.json"
        self.dict = path / "words.txt"
        self.dict.write_text("自然\n自然语言\n语言\n处理\n计算机\n科学\n档案\n记录\n", encoding="utf-8")
        self.spec = {"kind": "word-dict-v1", "dictionary_path": str(self.dict),
                     "sha256": hashlib.sha256(self.dict.read_bytes()).hexdigest()}
        self.rows = {"schema_version": 1, "collections": [self.row("books", "db"), self.row("words", "db-words", self.spec)]}
        self.save()

    def row(self, cid, name, lexicon=None):
        return {"id":cid,"index_dir":str(self.path/name),"roots":[{"id":"local","path":str(self.source),
                "source":"local","category_map":[{"source_prefix":["fiction"],"category":["literature"]},
                                                  {"source_prefix":["history"],"category":["history"]}]}],
                "ingest_profile":{} if lexicon is None else {"lexicon": lexicon},
                "query_profile":{"mode":"fts","rerank":False,"top_k":1,"candidate_pool":1}}

    def save(self):
        self.registry.write_text(json.dumps(self.rows), encoding="utf-8")

    def load(self, cid="books"):
        return books.load_collection(self.registry, cid)

    def index(self, cid="books"):
        c = self.load(cid)
        for file in ("fiction/a.txt", "history/b.txt"):
            books.index_file(c, "local", file)
        return c

    def cli(self, *args, cid="books", ok=True):
        result=subprocess.run([sys.executable,"-m","backend.books","--registry",str(self.registry),
                               "--collection",cid,*args],cwd=REPO_ROOT,
                              capture_output=True,text=True,check=ok)
        return json.loads(result.stdout) if ok else result


@integration
@requires_books_source
class NaturalProfileTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.f=Fixture(Path(self.tmp.name))

    def test_explicit_natural_same_ranking_as_any_scoped_bounded(self):
        c=self.f.index()
        self.assertEqual(books.search(c,"Elizabeth missing",category=["literature"])["results"],[])
        a=books.search(c,"Elizabeth missing",category=["literature"],match="any")
        n=books.search(c,"Elizabeth missing",category=["literature"],match="natural")
        self.assertEqual(n["match"],"natural")
        self.assertEqual(n["candidate_limit"],1)
        self.assertEqual(n["results"],a["results"])
        self.assertEqual(n["skipped_sources"],a["skipped_sources"])
        self.assertEqual(len(n["results"]),1)
        h=n["results"][0]
        self.assertEqual(h["file"],"fiction/a.txt")
        self.assertEqual(books.read_block(c,h["doc_id"],h["block_id"],expected_version=h["version_id"])["text"],h["text"])
        self.assertEqual(books.search(c,"Elizabeth missing",category=["absent"],match="natural")["results"],[])
        for q in ("", "!"*20, "a"*1025, " ".join(f"w{i}" for i in range(129))):
            with self.assertRaises(books.BooksError):
                books.search(c,q,match="natural")
        self.f.positive.write_text("different text now",encoding="utf-8")
        stale=books.search(c,"Elizabeth missing",category=["literature"],match="natural")
        self.assertEqual(stale["results"],[])
        self.assertTrue(stale["skipped_sources"])
        with self.assertRaises(books.BooksError):
            books.read_block(c,h["doc_id"],h["block_id"],expected_version=h["version_id"])

    def test_v1_hash_and_explicit_v1_backward_compat(self):
        c=self.f.index()
        # Exact historical contract formula (query-only settings are excluded).
        expected=books._hash([books.SCHEMA_VERSION,c.collection_id,c.max_chars,c.max_file_bytes,
                      [(r.root_id,str(r.path),r.source,sorted((q.source_prefix,q.category) for q in r.rules))
                       for r in sorted(c.roots.values(),key=lambda r:r.root_id)],"sqlite-fts5-cjk-v1"])
        self.assertEqual(c.contract,expected)
        self.f.rows["collections"][0]["ingest_profile"]["lexicon"]={"kind":"v1"}
        self.f.save()
        explicit=self.f.load()
        self.assertEqual(explicit.contract,expected)
        self.assertEqual(books.index_file(explicit,"local","fiction/a.txt")["status"],"unchanged")
        for phrase in ("ABC-123自然语言", "𠮷𠀀", "日本語한국어", "Äçcéñt Ｉ２Ｃ"):
            self.assertEqual(list(books._profile_tokens(phrase)),list(books.tokens(phrase)))

    def test_word_profile_real_index_query_and_no_v1_fallback(self):
        c=self.f.index("words")
        self.assertEqual(list(c.lexicon.segment("自然语言处理未知")) , ["自然语言","处理","未","知"])
        self.assertEqual(list(c.lexicon.tokens("自然语言处理",books._cjk)),
                         ["zww81eax7136x8bedx8a00","zww5904x7406"])
        self.assertTrue(books.search(c,"自然语言 处理",category=["literature"])["results"])
        self.assertEqual(books.search(c,"语言",category=["literature"])["results"],[])
        v=self.f.index("books")
        self.assertTrue(books.search(v,"语言",category=["literature"])["results"])
        n=books.search(c,"自然语言 不存在",category=["literature"],match="natural")
        self.assertEqual(len(n["results"]),1)
        h=n["results"][0]
        self.assertEqual(books.read_block(c,h["doc_id"],h["block_id"],expected_version=h["version_id"])["text"],h["text"])
        with closing(sqlite3.connect(c.database)) as conn:
            self.assertTrue(any("zww" in row[0] for row in conn.execute("SELECT body_tokens FROM blocks_fts")))
            self.assertFalse(any("zhb" in row[0] for row in conn.execute("SELECT body_tokens FROM blocks_fts")))
        # Immutable loaded lexicon keeps its verified bytes even if disk changes later.
        self.f.dict.write_text("历史\n",encoding="utf-8")
        self.assertTrue(books.search(c,"自然语言",category=["literature"])["results"])
        with self.assertRaisesRegex(books.BooksError,"SHA256 mismatch"):
            self.f.load("words")

    def test_cross_profile_rejection_without_rewriting_old_index(self):
        c=self.f.index()
        old_contract=c.contract
        self.f.rows["collections"][0]["ingest_profile"]["lexicon"]=self.f.spec
        self.f.save()
        proposed=self.f.load()
        self.assertNotEqual(proposed.contract,old_contract)
        with self.assertRaisesRegex(books.BooksError,"contract differs"):
            books.search(proposed,"自然语言")
        with self.assertRaisesRegex(books.BooksError,"contract differs"):
            books.index_file(proposed,"local","fiction/a.txt",force=True)
        self.assertTrue(books.search(c,"自然语言")["results"])
        # Reverse: a word index cannot be reused by v1.
        word=self.f.index("words")
        self.f.rows["collections"][1]["ingest_profile"]={}
        self.f.save()
        with self.assertRaisesRegex(books.BooksError,"contract differs"):
            books.search(self.f.load("words"),"自然语言")
        self.assertTrue(books.search(word,"自然语言")["results"])

    def test_dictionary_hash_and_validation_fail_closed(self):
        row=self.f.rows["collections"][1]
        for bad in ({"kind":"unknown"},{"kind":"v1","sha256":"0"*64},
                    {**self.f.spec,"dictionary_path":"relative.txt"},{**self.f.spec,"sha256":"x"*64},
                    {**self.f.spec,"dictionary_path":"//tmp/words.txt"},
                    {**self.f.spec,"dictionary_path":str(self.f.source/"words.txt")},
                    {**self.f.spec,"sha256":"0"*64}):
            row["ingest_profile"]["lexicon"]=bad
            self.f.save()
            with self.assertRaises(books.BooksError):
                self.f.load("words")
        row["ingest_profile"]["lexicon"]=self.f.spec
        self.f.save()
        for data in (b"\xff",b"english\n","中文\n中文\n".encode(),"甲\n".encode(),
                     "中文 100 n\n".encode(),"中文\t\n".encode(),b""):
            self.f.dict.write_bytes(data)
            row["ingest_profile"]["lexicon"]={**self.f.spec,"sha256":hashlib.sha256(data).hexdigest()}
            self.f.save()
            with self.assertRaises(books.BooksError):
                self.f.load("words")
        data="中文\n".encode();self.f.dict.write_bytes(data)
        row["ingest_profile"]["lexicon"]={**self.f.spec,"sha256":hashlib.sha256(data).hexdigest()}
        self.f.save()
        with patch.object(books_lexicon,"MAX_DICTIONARY_BYTES",3):
            with self.assertRaises(books.BooksError):
                self.f.load("words")
        sym=self.f.path/"link.txt"
        sym.symlink_to(self.f.dict)
        row["ingest_profile"]["lexicon"]["dictionary_path"]=str(sym)
        self.f.save()
        with self.assertRaises(books.BooksError):
            self.f.load("words")
        self.assertFalse((self.f.path/"db-words").exists())

    def test_natural_and_dictionary_are_offline(self):
        with patch("socket.socket.connect", side_effect=AssertionError("unexpected network")), \
             patch("socket.socket.connect_ex", side_effect=AssertionError("unexpected network")):
            c = self.f.index("words")
            result = books.search(c, "自然语言 missing", category=["literature"], match="natural")
            h = result["results"][0]
            self.assertEqual(books.read_block(c,h["doc_id"],h["block_id"])["text"],h["text"])

    def test_cli_natural_and_word_dictionary(self):
        self.f.cli("index","--root","local","--file","fiction/a.txt",cid="words")
        data=self.f.cli("search","自然语言 不存在","--match","natural","--category","literature",cid="words")
        self.assertEqual(data["match"],"natural")
        self.assertEqual(len(data["results"]),1)
        self.assertEqual(self.f.cli("search","自然语言 不存在","--category","literature",cid="words")["results"],[])


@integration
@requires_books_source
class NaturalMCPTests(unittest.IsolatedAsyncioTestCase):
    async def test_actual_stdio_natural_word_profile_scope_and_read(self):
        from fastmcp import Client
        from fastmcp.client.transports import StdioTransport
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(Path(directory))
            f.index("words")
            transport=StdioTransport(sys.executable,["-m","backend.books_mcp","--registry",str(f.registry),
                        "--collection","words"],cwd=str(REPO_ROOT))
            async with Client(transport,timeout=30) as client:
                result=await client.call_tool("books_search",{"query":"自然语言 missing","match":"natural","category":["literature"]})
                data=json.loads(result.content[0].text)
                self.assertEqual(data["match"],"natural")
                self.assertEqual(len(data["results"]),1)
                h=data["results"][0]
                self.assertEqual(h["file"],"fiction/a.txt")
                verify=await client.call_tool("books_read",{"doc_id":h["doc_id"],"block_id":h["block_id"],"expected_version":h["version_id"]})
                verified=json.loads(verify.content[0].text)
                self.assertEqual(verified["source_status"],"locator_verified")
                self.assertIn("自然语言处理",verified["text"])
                absent=await client.call_tool("books_search",{"query":"自然语言 missing","match":"natural","category":["history"]})
                self.assertEqual(json.loads(absent.content[0].text)["results"],[])
                strict=await client.call_tool("books_search",{"query":"自然语言 missing","category":["literature"]})
                self.assertEqual(json.loads(strict.content[0].text)["results"],[])


# books_tokenizer_parity
# The fast character classifier must preserve the existing v1 index contract.

def legacy_cjk(ch):
    return any(lo <= ord(ch) <= hi for lo, hi in books._CJK_RANGES)


class TokenizerParityTests(unittest.TestCase):
    def test_every_unicode_codepoint(self):
        # Includes unassigned values and surrogate codepoints; classifier only,
        # no attempt to write invalid Unicode to a source or SQLite.
        for cp in range(0x110000):
            ch = chr(cp)
            if books._cjk(ch) != legacy_cjk(ch):
                self.fail(f"v1 CJK classification changed at U+{cp:04X}")

    def test_mixed_text_identical_query_and_index_tokens(self):
        fixed = [
            "输入Voltage电压 3.3Ｖ USB-C TPS55289-Q1 100µF 100μF",
            "賈寶玉与林黛玉、𠀀𰻞、ひらがな カタカナ 한국어",
            "Café cafe\u0301 CAFÉ; １２３ＦＯＯ; Straße STRASSE",
            "A_B A-B A.B A⁻¹; Ω ω; 𝑥 = 𝟛",
            "中" * 300, "word" * 100, "", "中中中",
        ]
        rng = random.Random(143)
        for _ in range(200):
            fixed.append("".join(rng.choice(fixed[0]+fixed[1]+fixed[2]+fixed[3])
                                 for _ in range(rng.randrange(1, 100))))
        for sample in fixed:
            for query in (False, True):
                actual = list(books.tokens(sample, query=query))
                with patch.object(books, "_cjk", legacy_cjk):
                    expected = list(books.tokens(sample, query=query))
                self.assertEqual(actual, expected)


if __name__ == "__main__":
    unittest.main()
