"""MCP 与 REST 共用的手册消歧：同型号、不同厂商/修订版、不同适用条件。"""
import asyncio
import hashlib
import json
from pathlib import Path
import socket
import tempfile
import unittest
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
from fastmcp import Client
import lancedb
from lancedb.index import FTS
from backend import (
    agent_api,
    agent_documents,
    agent_routes,
    api_models,
    config,
    library,
    provider_service,
    retrieval,
)
from backend.agent_paging import json_size, MAX_RESPONSE_BYTES
import server
from tests.fixtures import integration


@integration
class ManualResolutionTest(unittest.TestCase):
    first = "chips/vendor-A/ABC123_rev1.md"
    second = "chips/vendor-B/ABC123_rev2.md"
    sibling = "archive/ABC123B.md"

    @classmethod
    def setUpClass(cls):
        root = Path(cls.enterClassContext(tempfile.TemporaryDirectory()))
        cls.enterClassContext(patch.multiple(config, DB_PATH=str(root / "db"), PDF_ROOT=str(root / "docs"),
                                             EXTERNAL_ROOT=str(root / "ext"), LCSC_ENABLED=False))
        cls.enterClassContext(patch.object(socket.socket, "connect", side_effect=AssertionError("禁止联网")))
        cls.enterClassContext(patch.object(provider_service, "search", side_effect=AssertionError("禁止商城搜索")))
        for reset in (library.reset_table, retrieval.reset_cache, agent_documents.clear_cache, provider_service.reset):
            reset()
            cls.addClassCleanup(reset)
        rows = []
        for file, model, version, text in [
            (cls.first, "ABC123", "1.0", "VDD supply 3.3 V at 10mA"),
            (cls.second, "abc123", "2.0", "VDD supply 5.0 V at 20mA"),
            (cls.sibling, "ABC123B", "", "VDD supply 1.8 V at 10mA"),
        ]:
            path = Path(config.PDF_ROOT) / file
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("# Ratings\n" + text, encoding="utf-8")
            rows.append(dict(file=file, model_no=model, version=version, uid=file, category=file.split("/")[0],
                             page=0, text=text, md5=hashlib.md5(path.read_bytes()).hexdigest(), c_id="", title=""))
        table = lancedb.connect(config.DB_PATH).create_table("chunks", data=rows)
        table.create_index("text", config=FTS())
        app = FastAPI()
        app.include_router(agent_routes.router)
        cls.client = cls.enterClassContext(TestClient(app))
        cls.schemas = app.openapi()["components"]["schemas"]

    def both(self, name, **params):
        endpoint, schema = {"resolve_part": ("resolve-part", api_models.PartResolution),
                            "find_evidence": ("evidence", api_models.EvidenceResponse)}[name]
        rest = dict(params)
        if rest.get("files") == []:
            rest["files"] = ""
        response = self.client.get("/api/v2/" + endpoint, params=rest)
        self.assertEqual(response.status_code, 200, response.text)
        payload = response.json()
        self.assertEqual(schema.model_validate(payload, strict=True).model_dump(exclude_unset=True), payload)
        self.assertLessEqual(json_size(payload), MAX_RESPONSE_BYTES)

        async def call():
            async with Client(server.mcp) as client:
                result = await client.call_tool("pdf_rag_" + name, params)
                return json.loads(result.content[0].text)

        self.assertEqual(asyncio.run(call()), payload)
        return payload

    def test_one_exact_model_is_not_one_manual(self):
        part = self.both("resolve_part", query="abc123", limit=1)
        self.assertEqual((part["resolution"], part["total"]), ("exact", 1))
        candidate, = part["candidates"]
        self.assertTrue(candidate["exact"])
        self.assertEqual(candidate["files"], [self.first, self.second])
        self.assertEqual(candidate["file_versions"], ["1.0", "2.0"])
        for item in (candidate, part):
            self.assertEqual((item["manual_resolution"], item["manual_count"]), ("ambiguous", 2))
        self.assertEqual(part["warnings"][0]["code"], "MANUAL_AMBIGUOUS")
        for name in ("PartResolution", "PartCandidate", "EvidenceResponse"):
            self.assertIn("manual_resolution", self.schemas[name]["properties"])
        unique = self.both("resolve_part", query="ABC123B")
        self.assertEqual(unique["manual_resolution"], "unique")
        self.assertEqual(unique["warnings"], [])
        self.assertEqual(self.both("resolve_part", query="ABC12X")["manual_resolution"], "not_found")

    def test_product_numbers_and_limits_do_not_hide_other_manuals(self):
        local = [dict(file=self.first, model_no="ABC123", c_id="C100", version="A"),
                 dict(file=self.second, model_no="ABC123", c_id="C200", version="B")]
        with patch.object(library, "files_index", return_value=local):
            part = self.both("resolve_part", query="ABC123", limit=1)
            self.assertTrue(part["truncated"])
            self.assertEqual((part["resolution"], part["total"]), ("ambiguous", 2))
            self.assertEqual(part["manual_resolution"], "ambiguous")
            self.assertEqual(part["candidates"][0]["manual_resolution"], "unique")
            exact = self.both("resolve_part", query="C100")
            self.assertEqual(exact["manual_resolution"], "unique")
            self.assertEqual(exact["candidates"][0]["files"], [self.first])
            local[1]["c_id"] = "C100"
            exact = self.both("resolve_part", query="C100")
            self.assertEqual((exact["resolution"], exact["manual_resolution"]), ("exact", "ambiguous"))

    def test_ambiguity_stops_before_rank_or_context_even_when_query_matches_one_condition(self):
        with patch.object(agent_api, "search", side_effect=AssertionError("不能按检索分数选版本")), \
                patch.object(agent_documents, "Reader", side_effect=AssertionError("不应回读或 OCR")):
            for params in (dict(model_no="ABC123"), dict(files=[self.first, self.second]),
                           dict(model_no="abc123", files=[self.first, self.second, self.sibling]), {}):
                with self.subTest(params=params):
                    result = self.both("find_evidence", query="ABC123 supply 10mA", top_k=1, include_context=True,
                                       mode="mixed", rerank=True, structured=True, **params)
                    self.assertEqual((result["count"], result["evidence"]), (0, []))
                    self.assertEqual(result["manual_resolution"], "ambiguous")
                    self.assertEqual(result["warnings"][0]["code"], "MANUAL_AMBIGUOUS")
                    self.assertEqual(result["continuation"]["type"], "refine_query")
                    self.assertEqual([m["file"] for m in result["manuals"]], [self.first, self.second])
                    self.assertEqual([m["version"] for m in result["manuals"]], ["1.0", "2.0"])
                    self.assertNotIn("3.3 V", json.dumps(result))
        general = self.both("find_evidence", query="supply 20mA", category="chips", top_k=1)
        self.assertEqual((general["count"], general["manual_resolution"]), (0, "ambiguous"))

    def test_post_search_ambiguity_retains_diagnostics_not_snippets(self):
        search = {"results": [{"file": self.second, "model_no": "ABC123", "snippet": "5 V at 20mA"}],
                  "warnings": [{"code": "PARTIAL", "message": "partial results"}],
                  "identity": [], "degraded": ["fts:unavailable"]}
        with patch.object(agent_api, "search", return_value=search):
            result = self.both("find_evidence", query="supply", top_k=1)
        self.assertEqual(result["degraded"], search["degraded"])
        self.assertEqual([w["code"] for w in result["warnings"]], ["MANUAL_AMBIGUOUS", "PARTIAL"])
        self.assertNotIn("20mA", json.dumps(result))

    def test_exact_intersections_never_relax_or_leak_other_conditions(self):
        for scope in (dict(files=[self.first, self.first, self.sibling]), dict(category="chips/vendor-A"),
                      dict(files=[self.first.replace("/", "\\")])):
            result = self.both("find_evidence", query="supply", model_no="abc123", include_context=True, **scope)
            self.assertEqual(result["manual_resolution"], "unique")
            item, = result["evidence"]
            self.assertEqual((item["file"], item["version"]), (self.first, "1.0"))
            self.assertIn("10mA", item["text"])
            self.assertNotIn("20mA", json.dumps(result))
        for scope in (dict(files=[]), dict(files=[self.sibling]), dict(files=["ABC123_rev1.md"]),
                      dict(category="chips/vendor-B", files=[self.first])):
            result = self.both("find_evidence", query="supply", model_no="ABC123", **scope)
            self.assertEqual((result["count"], result["manual_resolution"]), (0, "not_found"))
        self.assertEqual(self.both("find_evidence", query="supply", model_no="ABC12")["count"], 0)
        result = self.both("find_evidence", query="supply", files=[self.first, self.sibling])
        self.assertCountEqual([i["file"] for i in result["evidence"]], [self.first, self.sibling])

    def test_response_budget_and_input_limit_are_independent(self):
        rows = [dict(file=f"chips/{i}/" + "文" * 700, version="B", category="chips", model_no="ABC123", c_id="")
                for i in range(50)]
        with patch.object(library, "files_index", return_value=rows):
            part = self.both("resolve_part", query="ABC123")
            candidate, = part["candidates"]
            self.assertEqual(candidate["manual_count"], 50)
            self.assertEqual(len(candidate["file_versions"]), len(candidate["files"]))
            self.assertEqual(len(candidate["files"]) + candidate["files_omitted"], 50)
            result = self.both("find_evidence", query="supply", model_no="ABC123")
            self.assertTrue(result["truncated"])
            self.assertLess(len(result["manuals"]), result["manual_count"])
            self.assertEqual(result["manual_count"], 50)
        for files in ([self.first] * 51, ["", self.second]):
            response = self.client.get("/api/v2/evidence", params=dict(query="supply", files=files))
            self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
