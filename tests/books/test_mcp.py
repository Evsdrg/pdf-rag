"""Grouped books tests; original test cases and fixtures retained."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from fastmcp import Client
from fastmcp.client.transports import StdioTransport
from backend import books
from tests.fixtures import requires_books_source, REPO_ROOT
from backend import books_exact, books_quantity
from tests.fixtures import integration


# books_mcp
# Exercise independent read-only books server over the actual stdio protocol.

@integration
@requires_books_source
class BooksMCPTests(unittest.IsolatedAsyncioTestCase):
    async def test_stdio_discovery_scoped_search_and_verified_read(self):
        with TemporaryDirectory() as directory:
            folder=Path(directory)
            source=folder/"source"
            source.mkdir()
            (source/"test.txt").write_text("Elizabeth Bennet letter. 賈寶玉與林黛玉。", encoding="utf-8")
            cfg=folder/"registry.json"
            cfg.write_text(json.dumps({"schema_version":1,"collections":[{
                  "id":"books","index_dir":str(folder/"db"),
                  "roots":[{"id":"local","path":str(source),"source":"local"}],
                  "ingest_profile":{},"query_profile":{"mode":"fts","rerank":False}
            }]}))
            c=books.load_collection(cfg,"books")
            books.index_file(c,"local","test.txt")
            transport=StdioTransport(sys.executable,["-m","backend.books_mcp","--registry",str(cfg),"--collection","books"],
                                     cwd=str(REPO_ROOT))
            async with Client(transport,timeout=30) as client:
                tools=await client.list_tools()
                self.assertEqual({t.name for t in tools},{"books_list","books_search","books_read"})
                for tool in tools:
                    self.assertTrue(tool.annotations.read_only_hint)
                    self.assertFalse(tool.annotations.open_world_hint)
                search=await client.call_tool("books_search",{"query":"賈寶玉","source":"local"})
                data=json.loads(search.content[0].text)
                self.assertEqual(len(data["results"]),1)
                hit=data["results"][0]
                read=await client.call_tool("books_read",{"doc_id":hit["doc_id"],
                      "block_id":hit["block_id"],"expected_version":hit["version_id"]})
                verified=json.loads(read.content[0].text)
                self.assertIn("賈寶玉",verified["text"])
                invalid=await client.call_tool("books_read", {"doc_id":hit["doc_id"],
                    "block_id":"a"*64,"expected_version":hit["version_id"]},raise_on_error=False)
                self.assertTrue(invalid.is_error)
                self.assertEqual(verified["source_status"],"locator_verified")
                none=await client.call_tool("books_search",{"query":"Elizabeth","source":"absent"})
                self.assertEqual(json.loads(none.content[0].text)["results"],[])
                listing=await client.call_tool("books_list",{"category":[]})
                self.assertEqual(len(json.loads(listing.content[0].text)["documents"]),1)
                self.assertLessEqual(len(search.content[0].text.encode()),32_000)
                self.assertLessEqual(len(read.content[0].text.encode()),32_000)


# books_mcp_lexical
# Opt-in lexical sidecar tools through real read-only stdio Books MCP.

@integration
@requires_books_source
class LexicalMCPTests(unittest.IsolatedAsyncioTestCase):
    async def test_optional_tools_scope_quantity_unknown_and_stale(self):
        with TemporaryDirectory() as directory:
            d=Path(directory)
            a,b=d/"a",d/"b"
            a.mkdir(); b.mkdir()
            (a/"x.txt").write_text("DEVICE_A2 voltage: 3 V.",encoding="utf-8")
            (a/"unknown.txt").write_text("Voltage is not known.",encoding="utf-8")
            (b/"x.txt").write_text("DEVICE_A2 voltage: 3 V.",encoding="utf-8")
            cfg=d/"registry.json"
            cfg.write_text(json.dumps({"schema_version":1,"collections":[{
                "id":"books","index_dir":str(d/"index"),"roots":[
                    {"id":"a","path":str(a),"source":"a"},
                    {"id":"b","path":str(b),"source":"b"}],
                "ingest_profile":{"max_chars":100},
                "query_profile":{"mode":"fts","rerank":False,"max_per_doc":8}}]}))
            c=books.load_collection(cfg,"books")
            for root in ("a","b"):
                books.index_file(c,root,"x.txt")
            books.index_file(c,"a","unknown.txt")
            exact,quantity=d/"exact.sqlite3",d/"quantity.sqlite3"
            books_exact.build(c,exact)
            books_quantity.build(c,quantity)
            tr=StdioTransport(sys.executable,["-m","backend.books_mcp","--registry",str(cfg),
                "--collection","books","--exact-sidecar",str(exact),"--quantity-sidecar",str(quantity)],
                cwd=str(REPO_ROOT))
            async with Client(tr,timeout=30) as client:
                tools=await client.list_tools()
                self.assertEqual({t.name for t in tools},
                                 {"books_list","books_search","books_read","books_search_exact","books_search_quantity"})
                for tool in tools:
                    self.assertTrue(tool.annotations.read_only_hint)
                    self.assertFalse(tool.annotations.open_world_hint)
                    self.assertNotIn("sidecar",tool.input_schema.get("properties",{}))
                async def call(name,args):
                    r=await client.call_tool(name,args)
                    self.assertLessEqual(len(r.content[0].text.encode()),32_000)
                    return json.loads(r.content[0].text)
                e=await call("books_search_exact",{"query":"DEVICE_A2","root_id":"a"})
                self.assertEqual(len(e["results"]),1)
                self.assertEqual(e["results"][0]["root_id"],"a")
                self.assertIn("DEVICE_A2",e["results"][0]["snippet"])
                no=await call("books_search_exact",{"query":"DEVICE_A3"})
                self.assertEqual(no["results"],[])
                q=await call("books_search_quantity",{"query":"voltage","root_id":"a",
                        "concept":"voltage","op":"eq","value":"3000","unit":"mV"})
                self.assertEqual(len(q["matches"]),1)
                self.assertEqual(len(q["unknown"]),1)
                self.assertEqual(q["matches"][0]["root_id"],"a")
                self.assertEqual(q["unknown"][0]["quantity_status"],"unknown")
                hit=q["matches"][0]
                verified=await call("books_read",{"doc_id":hit["doc_id"],"block_id":hit["block_id"],
                                     "expected_version":hit["version_id"]})
                self.assertEqual(verified["source_status"],"locator_verified")
                self.assertIn("voltage: 3 V",verified["text"])
                # Generation change: enhanced tools fail closed; baseline still works.
                (b/"new.txt").write_text("new content",encoding="utf-8")
                books.index_file(c,"b","new.txt")
                stale=await client.call_tool("books_search_exact",{"query":"DEVICE_A2"},raise_on_error=False)
                self.assertTrue(stale.is_error)
                stale=await client.call_tool("books_search_quantity",{"query":"voltage","concept":"voltage",
                             "op":"eq","value":"3","unit":"V"},raise_on_error=False)
                self.assertTrue(stale.is_error)
                normal=await call("books_search",{"query":"new content missing","match":"natural"})
                self.assertTrue(normal["results"])


if __name__ == "__main__":
    unittest.main()
