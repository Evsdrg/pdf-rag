"""关键文档契约：端点清单与配置数量不能脱离实现。"""
import asyncio
import unittest
from fastmcp import Client
from backend import config
from backend.main import app
import server
from tests.fixtures import REPO_ROOT
from tests.fixtures import integration


ROOT = REPO_ROOT


@integration
class DocumentationContractTest(unittest.TestCase):
    def test_http_reference_covers_every_registered_api_path(self):
        text = (ROOT / "docs" / "HTTP-API.md").read_text(encoding="utf-8")
        missing = [path for path in app.openapi()["paths"] if path not in text]
        self.assertEqual(missing, [])

    def test_configuration_count_matches_registry(self):
        text = (ROOT / "docs" / "CONFIGURATION.md").read_text(encoding="utf-8")
        self.assertIn(f"{len(config.SPECS)} 项可调参数 / {len(config.GROUPS)} 个后端分组", text)

    def test_mcp_documentation_covers_new_tools(self):
        text = (ROOT / "DEPLOY.md").read_text(encoding="utf-8")
        async def list_tools():
            async with Client(server.mcp) as client:
                return await client.list_tools()

        tools = asyncio.run(list_tools())
        self.assertIn(f"系统提供 {len(tools)} 个 `pdf_rag_*` 工具", text)
        writes = [tool.name for tool in tools if not (tool.annotations and tool.annotations.read_only_hint)]
        self.assertEqual(writes, ["pdf_rag_provider_import"])
        architecture = (ROOT / "docs" / "ARCHITECTURE.md").read_text(encoding="utf-8")
        self.assertIn(f"MCP 只有 `{writes[0]}` 写库", architecture)
        http = (ROOT / "docs" / "HTTP-API.md").read_text(encoding="utf-8")
        protocol = (ROOT / "docs" / "MCP-PROTOCOL.md").read_text(encoding="utf-8")
        for name in ("pdf_rag_read_section", "pdf_rag_render_page", "pdf_rag_archive_options",
                     "pdf_rag_provider_preview", "pdf_rag_provider_import"):
            self.assertIn(name, http + protocol)
        for code in ("INGEST_BUSY", "ARCHIVE_RULES_UNAVAILABLE", "PENDING_UNAVAILABLE", "SEARCH_INVALIDATED",
                     "PROVIDER_RATE_LIMITED", "MODEL_DISABLED"):
            self.assertIn(code, http)
            self.assertIn(code, protocol)
        self.assertIn("MANUAL_BACKEND_ERROR", protocol)


if __name__ == "__main__":
    unittest.main()
