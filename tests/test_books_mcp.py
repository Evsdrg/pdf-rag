"""Exercise independent read-only books server over the actual stdio protocol."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

from fastmcp import Client
from fastmcp.client.transports import StdioTransport

from backend import books


from tests.support import requires_books_source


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
                                     cwd=str(Path(__file__).resolve().parents[1]))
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


if __name__=="__main__":
    unittest.main()
