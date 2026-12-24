"""Grouped runtime tests; original test cases and fixtures retained."""
import json
import socket
import unittest
from unittest.mock import patch
from fastmcp import Client
from jsonschema import Draft202012Validator
import server
from backend import agent_api, agent_images, agent_tasks, library
from fastapi.testclient import TestClient
from tests.fixtures.mcp import ACCEPT, INITIALIZE, _parse_sse
from tests.fixtures import integration


# mcp_discovery
# 离线检查 MCP 发现、参数转发和实际 tools/call 载荷，不调用模型或商城。

LOCAL = {"grep", "get_outline", "render_page", "list_files", "list_categories", "status", "list_providers",
         "archive_options"}


MAY_USE_UPSTREAM = {"search", "find_evidence", "resolve_part", "read_page", "read_pages", "read_section",
                    "provider_search", "provider_part", "provider_documents", "provider_catalogs", "provider_filter",
                    "provider_preview", "provider_import"}


def wire(result):
    return result.model_dump_json(by_alias=True, exclude_none=True).encode("utf-8")


@integration
class MCPDiscoveryTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.enterContext(patch.object(socket.socket, "connect", side_effect=AssertionError("network forbidden")))

    async def call(self, client, name, arguments, *, error=False):
        result = await client.call_tool("pdf_rag_" + name, arguments, raise_on_error=False)
        self.assertIs(result.is_error, error, result.content)
        self.assertIsNone(result.structured_content)
        self.assertEqual([item.type for item in result.content], ["text"])
        data = json.loads(result.content[0].text)
        self.assertEqual(data["schema_version"], 2)
        return data

    async def test_discovery_budget_and_read_only_network_hints(self):
        async with Client(server.mcp) as client:
            listing = await client.list_tools_mcp()
        # 计入完整的 schema、注解和 SDK 元数据；这是 UTF-8 字节预算，不是 token 数。
        # 原 18 项保留 18 KB 上限，单独限制三个手册工具（锁定 SDK 实测约 2.37 KB）。
        additions = {"pdf_rag_archive_options", "pdf_rag_provider_preview", "pdf_rag_provider_import"}
        manual_bytes = sum(len(wire(t)) + 1 for t in listing.tools if t.name in additions)
        self.assertLessEqual(manual_bytes, 2_500)
        self.assertLessEqual(len(wire(listing)) - manual_bytes, 18_000)
        self.assertLessEqual(len(wire(listing)), 20_000)
        self.assertLessEqual(sum(len(t.description.encode()) for t in listing.tools), 2300)
        instructions = server.mcp.instructions
        self.assertLessEqual(len(instructions.encode()), 1200)
        for hint in ("grep", "resolve_part", "find_evidence", "read_page", "render_page", "expected_md5",
                     "SOURCE_CHANGED", "rerank=false", "联网", "next_cursor", "refine_query"):
            self.assertIn(hint, instructions)
        names = {"pdf_rag_" + n for n in LOCAL | MAY_USE_UPSTREAM}
        self.assertCountEqual([t.name for t in listing.tools], names)
        for item in listing.tools:
            tool = item.model_dump(by_alias=True, exclude_none=True)
            with self.subTest(tool=item.name):
                self.assertIs(tool["annotations"]["readOnlyHint"], item.name != "pdf_rag_provider_import")
                self.assertIs(tool["annotations"]["openWorldHint"], item.name.removeprefix("pdf_rag_") in MAY_USE_UPSTREAM)
                self.assertNotIn("outputSchema", tool)
                self.assertTrue(tool["description"])
                for prop in tool["inputSchema"]["properties"].values():
                    self.assertTrue(prop.get("description"), prop)

    async def test_input_schemas_describe_valid_ranges_without_excluding_sentinels(self):
        async with Client(server.mcp) as client:
            tools = await client.list_tools()
        schemas = {t.name.removeprefix("pdf_rag_"): t.model_dump(by_alias=True)["inputSchema"] for t in tools}

        def check(name, field, valid, invalid):
            validator = Draft202012Validator(schemas[name]["properties"][field])
            for expected, values in ((True, valid), (False, invalid)):
                for value in values:
                    with self.subTest(tool=name, field=field, value=value):
                        self.assertIs(validator.is_valid(value), expected)

        for name, mode, rerank, top_k in (("search", "mixed", None, 20), ("find_evidence", "fts", False, 5)):
            props = schemas[name]["properties"]
            self.assertEqual(schemas[name]["required"], ["query"])
            self.assertEqual(props["mode"]["default"], mode)
            self.assertIs(props["rerank"]["default"], rerank)
            self.assertIs(props["structured"]["default"], False)
            check(name, "mode", ["fts", "mixed", "vector", "auto"], ["other"])
            check(name, "query", ["q", "文" * 200], ["", "文" * 201])
            check(name, "top_k", [1, top_k], [0, top_k + 1])
        check("search", "rerank", [None, True, False], [1])
        check("find_evidence", "rerank", [True, False], [None])
        check("search", "detail", ["compact", "standard", "debug"], ["large"])
        check("search", "max_per_doc", [0, 20], [-1, 21])
        for name in ("list_files", "search", "find_evidence", "grep"):
            self.assertEqual(schemas[name]["properties"]["manufacturer"]["default"], "")
            self.assertNotIn("manufacturer", schemas[name].get("required", []))
            check(name, "manufacturer", ["", "厂商 A"], [None, ["A"], 1])
        for name in ("search", "find_evidence", "grep"):
            check(name, "files", [None, [], ["a.pdf"] * 50], [[""], ["a.pdf"] * 51, ["x" * 1025]])
        check("grep", "match_mode", ["regex", "literal", "symbol"], ["substring"])
        check("grep", "pattern", ["a" * 300], ["", "a" * 301])
        check("grep", "context", [0, 500], [-1, 501])
        check("grep", "max_hits", [1, 100], [0, 101])
        for name in ("read_page", "read_pages", "read_section", "render_page"):
            check(name, "expected_md5", ["", "aF" * 16], ["xyz", "g" * 32])
            if name != "render_page":
                check(name, "max_chars", [0, 256, 12000], [-1, 1, 255, 12001])
        check("get_outline", "max_level", [1, 6], [0, 7])
        check("render_page", "clip", [None, [0, 0.25, 1, 1]], [[0, 1], [0, 0, 1.1, 1]])
        check("render_page", "max_size", [256, 2400], [255, 2401])
        for name in ("get_outline", "list_files", "provider_catalogs", "archive_options"):
            check(name, "limit", [1, 100], [0, 101])
        self.assertEqual(set(schemas["archive_options"]["properties"]), {"limit", "cursor"})
        for name in ("provider_preview", "provider_import"):
            self.assertEqual(set(schemas[name]["required"]), {"provider", "product_id", "document_id"})
            self.assertEqual(set(schemas[name]["properties"]),
                             {"provider", "product_id", "document_id", "location", "category"})
            check(name, "document_id", ["a1" * 32], ["", "a" * 63, "g" * 64, "https://example.invalid/a.pdf"])
            for key in ("category", "location"):
                check(name, key, ["", "lab-1", "A_2"], ["../lab", "a" * 49, "/root"])
        for name in ("provider_search", "provider_filter"):
            check(name, "sort", [0, 1, 2, 6, 8, 9], [3, 4, 5, 7, "1"])
            check(name, "page", [1, 150], [0, 151])
            check(name, "limit", [1, 30], [0, 31])
        check("provider_catalogs", "match", ["", "a" * 200], ["a" * 201])
        check("provider_documents", "kind", ["all", "spec", "cert"], ["pdf"])
        check("provider_filter", "catalog_id", [None, 1], [0, -1, 2**31])
        for key in ("min_price", "max_price"):
            check("provider_filter", key, ["", "0.0010", ".25"], [0.5, "-1", "2e5", "0" * 33])
        for key, value in (("brands", 1), ("packages", "0603"), ("params", "精度=5%")):
            check("provider_filter", key, [None, [], [value] * 30], [[value] * 31])

    async def test_explicit_modes_and_auto_rerank_reach_real_routing(self):
        # 空范围在路由之后、召回之前短路；不依赖真实索引、模型或缓存。
        async with Client(server.mcp) as client:
            with patch.object(agent_api, "require_table", return_value=object()), \
                 patch.object(agent_api.retrieval, "_search_uncached", side_effect=AssertionError("unexpected recall")):
                for mode in ("mixed", "fts", "vector"):
                    args = {"query": "VDD_IO", "files": [], "detail": "debug"}
                    if mode != "mixed":
                        args["mode"] = mode
                    data = await self.call(client, "search", args)
                    self.assertEqual(data["debug"]["mode"], mode)
                    self.assertIs(data["debug"]["rerank"], True)
                for name in ("search", "find_evidence"):
                    args = {"query": "VDD_IO", "mode": "auto", "files": []}
                    if name == "search":
                        args["detail"] = "compact"
                    for override in ({}, {"rerank": True}, {"rerank": False}):
                        data = await self.call(client, name, {**args, **override})
                        self.assertEqual(data["strategy"], {"intent": "lookup", "mode": "fts",
                                                            "rerank": override.get("rerank", False)})
                    data = await self.call(client, name, {**args, "query": "如何降低空闲功耗"})
                    self.assertEqual(data["strategy"]["mode"], "mixed")
                    self.assertIs(data["strategy"]["rerank"], name == "search")

    async def test_provider_arguments_and_defaults_reach_the_declared_domain_entry_points(self):
        product = {"product_id": "C123"}
        paging = {"page": 1, "sort": 0}
        cases = [
            ("provider_search", {"query": "LM358"}, {"limit": 30, **paging, "stock": False},
             {"limit": 7, "page": 2, "sort": 9, "stock": True}),
            ("provider_part", product, {"include_price": True}, {"include_price": False}),
            ("provider_documents", product, {"local_only": False, "kind": "all"}, {"local_only": True, "kind": "spec"}),
            ("provider_catalogs", {}, {"match": "", "leaf": False, "limit": 30, "cursor": ""},
             {"match": "电阻", "leaf": True, "limit": 80, "cursor": "signed+cursor"}),
            ("provider_filter", {"query": "电阻"},
             {"catalog_id": None, "limit": 10, **paging, "preorder": False, "brands": None, "packages": None,
              "arrange": "", "params": None, "min_price": "", "max_price": "", "facets": False},
             {"catalog_id": 3, "limit": 20, "page": 3, "sort": 2, "preorder": True, "brands": [1, 2],
              "packages": ["0402", "QFN-32,5x5"], "arrange": "编带", "params": ["精度=5%", "阻值>=10kΩ"],
              "min_price": "0.0010", "max_price": "1.50", "facets": True}),
        ]
        async with Client(server.mcp) as client:
            for name, required, defaults, explicit in cases:
                endpoint = "provider_product" if name == "provider_part" else name
                for options in ({}, explicit):
                    args = {"provider": "lcsc", **required, **options}
                    with self.subTest(name=name, args=args), patch.object(agent_api, endpoint, autospec=True) as fn:
                        fn.return_value = agent_api.response(provider="lcsc", warnings=[])
                        self.assertEqual(await self.call(client, name, args), fn.return_value)
                        fn.assert_called_once_with(**{**defaults, **args})

    async def test_domain_validation_errors_are_not_replaced_by_framework_text(self):
        cases = [
            (agent_api.search, {"query": "test", "files": ["a.pdf", ""]}),
            (agent_api.search, {"query": "x" * 201}),
            (agent_api.grep, {"pattern": "IO", "context": 501}),
            (agent_tasks.find_evidence, {"query": "abc", "top_k": 6}),
            (agent_api.read_pages, {"file": "a.pdf", "pages": "1-51"}),
            (agent_api.read_section, {"file": "a.pdf", "section_id": ""}),
            (agent_api.read_page, {"file": "a.pdf", "page": 1, "max_chars": 255}),
            (agent_api.provider_search, {"provider": "lcsc", "query": "part", "sort": 7}),
            (agent_api.provider_filter, {"provider": "lcsc"}),
            (agent_api.provider_filter, {"provider": "lcsc", "catalog_id": 1, "brands": [1] * 31}),
        ]
        async with Client(server.mcp) as client:
            for function, arguments in cases:
                with self.subTest(tool=function.__name__):
                    expected, status = agent_api.invoke(function, **arguments)
                    self.assertEqual(status, 400)
                    self.assertEqual(await self.call(client, function.__name__, arguments, error=True), expected)
            exc = library.LibraryError("数据源未启用", code="PROVIDER_DISABLED", details={"provider": "lcsc"})
            with patch.object(agent_api, "provider_search", side_effect=exc):
                data = await self.call(client, "provider_search", {"provider": "lcsc", "query": "a"}, error=True)
                self.assertEqual(data, agent_api.error_payload(exc))

    async def test_wire_cost_counts_one_compact_json_and_no_base64_in_text(self):
        text = "测量条件与单位" * 1000
        payload = agent_api.response(file="a.pdf", page=1, text=text, warnings=[])
        metadata = agent_api.response(file="a.pdf", page=1, mime_type="image/jpeg")
        async with Client(server.mcp) as client:
            args = {"file": "a.pdf", "page": 1}
            with patch.object(agent_api, "read_page", return_value=payload):
                result = await client.call_tool_mcp("pdf_rag_read_page", args)
            body = wire(result)
            compact = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
            self.assertEqual(result.content[0].text, compact)
            self.assertEqual(body.count(text.encode()), 1)
            self.assertNotIn(b"structuredContent", body)
            self.assertLess(len(body) - len(compact.encode()), 256)
            with patch.object(agent_images, "render", return_value=(metadata, b"\xff\xd8\xff\xd9")):
                image = await client.call_tool_mcp("pdf_rag_render_page", args)
            self.assertEqual([item.type for item in image.content], ["text", "image"])
            self.assertEqual(json.loads(image.content[0].text), metadata)
            self.assertNotIn(b"structuredContent", wire(image))
            self.assertEqual(wire(image).count(image.content[1].data.encode()), 1)


# mcp_stateless
# MCP Streamable HTTP 传输必须是**无状态**的。
#
# 背景(2026-11-05 线上故障):服务端默认的有状态会话只存在进程内存里,
# 容器一重启,客户端拿着旧的 Mcp-Session-Id 继续请求就会收到
# `-32600 Session not found`。本项目的工具都不接收 Context,不使用
# sampling / elicitation / 进度通知 / 资源订阅,分页游标也是 HMAC 自包含的,
# 所以会话不承载任何业务语义；新增的 provider 工具同样不接收 Context。
#
# 这些测试直接打 ASGI 传输层,而不是 `fastmcp.Client` 的内存传输——
# 后者根本不会产生 Mcp-Session-Id,测不到线上故障的那条路径。

@integration
class StatelessHTTPTest(unittest.TestCase):
    def setUp(self):
        # path="/" 与 backend/main.py 的挂载方式一致;stateless_http 是本测试的对象。
        # FastMCP 的 StreamableHTTPSessionManager 需要父 app 跑它的 lifespan,
        # 生产方式见 backend/main.py 的 _lifespan,这里同样接上。
        self.mcp_app = server.mcp.http_app(path="/", stateless_http=True)
        from contextlib import asynccontextmanager
        from fastapi import FastAPI

        @asynccontextmanager
        async def lifespan(_app):
            async with self.mcp_app.lifespan(_app):
                yield

        outer = FastAPI(lifespan=lifespan)
        outer.mount("/", self.mcp_app)
        # TestClient 只有在上下文里才会真正跑 lifespan(触发 session manager 的 task group)。
        self.client = TestClient(outer)
        self.client.__enter__()
        self.addCleanup(self.client.__exit__, None, None, None)

    def _initialize(self):
        response = self.client.post("/", json=INITIALIZE, headers=ACCEPT)
        self.assertEqual(response.status_code, 200, response.text)
        return response

    def test_initialize_does_not_hand_out_session_id(self):
        """无状态模式不应分配会话标识。"""
        response = self._initialize()
        self.assertIsNone(response.headers.get("mcp-session-id"))
        messages = _parse_sse(response.text)
        self.assertEqual(messages[0]["id"], 1)
        result = messages[0]["result"]
        self.assertEqual(result["serverInfo"]["name"], "pdf-rag")
        self.assertIn("find_evidence", result["instructions"])
        self.assertIn("联网", result["instructions"])

    def test_repeated_initialize_all_succeed(self):
        """多次 initialize 都应成功——有状态模式会因会话互斥/超限出现失败。"""
        for _ in range(3):
            self._initialize()

    def test_stale_session_id_is_not_rejected(self):
        """核心回归:带任意旧 session id 的请求仍被正常处理。

        有状态模式下这里会返回 404 + `-32600 Session not found`,
        正是线上客户端报的错。
        """
        request = {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}}
        response = self.client.post(
            "/", json=request,
            headers={**ACCEPT, "Mcp-Session-Id": "deadbeefdeadbeefdeadbeefdeadbeef"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        messages = _parse_sse(response.text)
        self.assertEqual(messages[0]["id"], 2)
        self.assertIn("tools", messages[0]["result"])
        self.assertNotIn("error", messages[0])

    def test_tools_list_includes_provider_queries(self):
        """真实 HTTP 发现也应包含新增工具，不要求先 initialize。"""
        request = {"jsonrpc": "2.0", "id": 3, "method": "tools/list", "params": {}}
        response = self.client.post("/", json=request, headers=ACCEPT)
        self.assertEqual(response.status_code, 200, response.text)
        tools = _parse_sse(response.text)[0]["result"]["tools"]
        self.assertEqual(len(tools), 21)
        by_name = {tool["name"]: tool for tool in tools}
        self.assertTrue({"pdf_rag_provider_catalogs", "pdf_rag_provider_filter", "pdf_rag_archive_options",
                         "pdf_rag_provider_preview", "pdf_rag_provider_import"} <= by_name.keys())
        for tool in tools:
            self.assertIs(tool["annotations"]["readOnlyHint"], tool["name"] != "pdf_rag_provider_import", tool["name"])
            self.assertNotIn("outputSchema", tool)

    def test_tools_call_without_session_preserves_domain_error(self):
        request = {"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {
            "name": "pdf_rag_read_page", "arguments": {"file": "guide.md", "page": 0},
        }}
        response = self.client.post("/", json=request, headers=ACCEPT)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertIsNone(response.headers.get("mcp-session-id"))
        result = _parse_sse(response.text)[0]["result"]
        self.assertIs(result["isError"], True)
        self.assertNotIn("structuredContent", result)
        self.assertEqual([block["type"] for block in result["content"]], ["text"])
        payload = json.loads(result["content"][0]["text"])
        self.assertEqual(payload["schema_version"], 2)
        self.assertEqual(payload["error"]["code"], "INVALID_ARGUMENT")
        self.assertEqual(payload["error"]["details"], {"parameter": "page"})


if __name__ == "__main__":
    unittest.main()
