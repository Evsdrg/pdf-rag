"""离线检查 REST 的 OpenAPI 声明与 JSONResponse 实际载荷，不启动 HTTP 服务。"""
import hashlib
import json
import socket
import tempfile
import unittest
from decimal import Decimal
from pathlib import Path
from unittest.mock import Mock, patch
import lancedb
import pymupdf as fitz
from fastapi import FastAPI
from fastapi.testclient import TestClient
from lancedb.index import FTS
from backend import (
    agent_documents,
    agent_grep,
    agent_routes,
    api_models,
    config,
    library,
    provider_bindings,
    provider_routes,
    provider_service,
    retrieval,
)
from backend.providers import (
    PriceTier,
    ProductAttachment,
    ProductDetail,
    ProductPriceStock,
    ProductSearchResults,
    ProductSummary,
    Provider,
    ProviderRegistry,
    ProviderTransportError,
)
from tests.fixtures import integration


PROVIDERS = "/api/providers"


PRODUCT_SEARCH = PROVIDERS + "/{provider}/search"


PRODUCT = PROVIDERS + "/{provider}/products/{product_id}"


DOCUMENTS = PRODUCT + "/documents"


RENDER = "/api/v2/render"


MODELS = {
    "/api/v2/resolve-part": api_models.PartResolution,
    "/api/v2/evidence": api_models.EvidenceResponse,
    "/api/v2/search": api_models.SearchResponse,
    "/api/v2/grep": api_models.GrepResponse,
    "/api/v2/page": api_models.PageResponse,
    "/api/v2/pages": api_models.PagesResponse,
    "/api/v2/section": api_models.SectionResponse,
    "/api/v2/outline": api_models.OutlineResponse,
    "/api/v2/files": api_models.FilesResponse,
    "/api/v2/categories": api_models.CategoriesResponse,
    "/api/v2/status": api_models.StatusResponse,
    PROVIDERS: api_models.ProvidersResponse,
    PROVIDERS + "/plugins": api_models.PluginsResponse,
    PROVIDERS + "/archive-options": api_models.ArchiveOptions,
    PROVIDERS + "/{provider}/catalogs": api_models.CatalogResponse,
    PROVIDERS + "/{provider}/filter": api_models.FilterResponse,
    PRODUCT_SEARCH: api_models.ProductSearchResponse,
    PRODUCT: api_models.ProductResponse,
    DOCUMENTS: api_models.DocumentsResponse,
}


GUIDE = "chips/guide.md"


MANUAL = "chips/manual.pdf"


@integration
class OpenAPIContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(cls.enterClassContext(tempfile.TemporaryDirectory()))
        cls.enterClassContext(patch.object(socket.socket, "connect", side_effect=AssertionError("禁止联网")))
        source = root / "library"
        cls.enterClassContext(patch.multiple(config, PDF_ROOT=str(source), EXTERNAL_ROOT=str(root / "external"),
                                             DB_PATH=str(root / "db"), SETTINGS_FILE=root / "settings.json"))
        (root / "ingest_history.json").write_text("[]", encoding="utf-8")
        for reset in (library.reset_table, retrieval.reset_cache, agent_documents.clear_cache, agent_grep.clear_cache):
            reset()
            cls.addClassCleanup(reset)

        (source / "chips").mkdir(parents=True)
        table_text = ("| Parameter | Symbol | Unit | Typ |\n|---|---|---|---|\n"
                      "| Supply Voltage | VDD | V | 3.3 |")
        (source / GUIDE).write_text(f"# Supply\n{table_text}\n\n" + "Notes. " * 60 + "\n# Pins\nPin 1", encoding="utf-8")
        with fitz.open() as doc:
            doc.new_page().insert_text((72, 72), "VDD pin")
            doc.save(source / MANUAL)
        rows = [{"file": file, "uid": f"chunk-{i}", "text": text, "page": 0, "category": "chips",
                 "model_no": "ABC123", "version": "", "title": "", "c_id": "",
                 "md5": hashlib.md5((source / file).read_bytes()).hexdigest()}
                for i, (file, text) in enumerate(((GUIDE, table_text), (MANUAL, "VDD pin")))]
        cls.guide_md5 = rows[0]["md5"]
        table = lancedb.connect(config.DB_PATH).create_table("chunks", data=rows)
        table.create_index("text", config=FTS())
        app = FastAPI()
        app.include_router(agent_routes.router)
        app.include_router(provider_routes.router)
        cls.client = cls.enterClassContext(TestClient(app))
        cls.spec = app.openapi()

    def get(self, path, **params):
        response = self.client.get(path.format(provider="fixture", product_id="P1"), params=params)
        self.assertEqual(response.status_code, 200, response.text)
        payload = response.json()
        # JSONResponse 绕过 FastAPI 的 response_model 校验，故显式检查线上形状。
        result = MODELS[path].model_validate(payload, strict=True)
        self.assertEqual(result.model_dump(exclude_unset=True), payload)
        return result

    def test_openapi_success_and_shared_errors(self):
        self.assertEqual(set(api_models.ERROR_RESPONSES), {400, 404, 409, 500})
        for path, model in {**MODELS, RENDER: None}.items():
            with self.subTest(path=path):
                responses = self.spec["paths"][path]["get"]["responses"]
                if model:
                    schema = responses["200"]["content"]["application/json"]["schema"]
                    self.assertEqual(schema["$ref"], f"#/components/schemas/{model.__name__}")
                for code in api_models.ERROR_RESPONSES:
                    schema = responses[str(code)]["content"]["application/json"]["schema"]
                    self.assertEqual(schema["$ref"], "#/components/schemas/ErrorResponse")
        schemas = self.spec["components"]["schemas"]
        self.assertEqual(set(schemas["SearchResponse"]["required"]), {
            "schema_version", "query", "count", "results", "warnings", "degraded", "truncated",
            "omitted_results", "continuation_hint", "continuation", "identity",
        })
        for name in ("GrepResponse", "PageResponse", "PagesResponse", "SectionResponse", "OutlineResponse", "FilesResponse"):
            self.assertIn("continuation", schemas[name]["properties"])
            self.assertNotIn("continuation", schemas[name]["required"])
        self.assertIn("422", self.spec["paths"]["/api/v2/page"]["get"]["responses"])

    def test_manual_preview_and_import_declare_the_actual_rest_contract(self):
        from backend import main
        paths = main.app.openapi()['paths']
        for method, action, model in [('get', 'archive', 'ArchivePreview'), ('post', 'import', 'DocumentImport')]:
            route = paths[PRODUCT + '/' + action + '/{document_id}'][method]
            self.assertNotIn('requestBody', route)
            for status, schema_name in [('200', model), ('403', 'ManualError'), ('503', 'ManualError')]:
                schema = route['responses'][status]['content']['application/json']['schema']
                self.assertEqual(schema['$ref'], '#/components/schemas/' + schema_name)

    def test_online_routes_declare_retryable_upstream_errors(self):
        for path in (PRODUCT_SEARCH, PRODUCT, DOCUMENTS, "/api/v2/resolve-part"):
            with self.subTest(path=path):
                schema = self.spec["paths"][path]["get"]["responses"]["503"]["content"]["application/json"]["schema"]
                self.assertEqual(schema["$ref"], "#/components/schemas/ErrorResponse")
        self.assertNotIn("503", self.spec["paths"]["/api/v2/search"]["get"]["responses"])

    def test_archive_options_allow_only_public_fields(self):
        with patch.multiple(config, ADMIN_TOKEN='', MANUAL_ACCESS='', MANUAL_TOKEN='', MANUAL_TOKEN_HEADER=''):
            self.assertEqual(self.get(PROVIDERS).manual_access.mode, 'trusted')
            page = self.get(PROVIDERS + '/archive-options', limit=1)
        self.assertEqual(page.locations, ['default'])
        self.assertEqual(page.count, 1)
        self.assertEqual(set(page.categories[0].model_dump()), {'id', 'primary', 'secondary'})
        self.assertIsNotNone(page.next_cursor)

    def test_manufacturer_filter_and_optional_document_metadata(self):
        for path in ("files", "search", "grep", "evidence"):
            params = self.spec["paths"]["/api/v2/" + path]["get"]["parameters"]
            manufacturer, = [p for p in params if p["name"] == "manufacturer"]
            self.assertFalse(manufacturer["required"])
            self.assertEqual(manufacturer["schema"]["default"], "")
        schemas = self.spec["components"]["schemas"]
        for field in ("manufacturer", "current_manufacturer", "manufacturer_aliases"):
            self.assertIn(field, schemas["IndexedFile"]["properties"])
            self.assertNotIn(field, schemas["IndexedFile"]["required"])
        for field in ("manufacturer", "catalog_id", "catalog_name", "archive_category",
                      "original_manufacturer", "release_date"):
            self.assertNotIn(field, schemas["LocalDocument"]["required"])
            self.assertEqual(schemas["LocalDocument"]["properties"][field]["default"], 0 if field == "catalog_id" else "")

    def test_render_is_binary_with_json_metadata(self):
        success = self.spec["paths"][RENDER]["get"]["responses"]["200"]
        self.assertEqual(set(success["content"]), {"image/jpeg"})
        self.assertEqual(success["content"]["image/jpeg"]["schema"], {"type": "string", "format": "binary"})
        header = "X-PDF-RAG-Metadata"
        self.assertEqual(success["headers"][header]["schema"]["type"], "string")
        response = self.client.get(RENDER, params={"file": MANUAL, "page": 1, "max_size": 256})
        self.assertEqual(response.headers["content-type"], "image/jpeg")
        self.assertTrue(response.content.startswith(b"\xff\xd8"))
        self.assertEqual(json.loads(response.headers[header])["file"], MANUAL)

    def test_search_full_and_compact_preserve_references(self):
        params = dict(query="VDD", mode="fts", file=GUIDE, rerank=False, structured=True)
        full = self.get("/api/v2/search", **params)
        hit = full.results[0]
        self.assertEqual(hit.evidence_refs[0].index_md5, self.guide_md5)
        self.assertEqual(hit.structured_facts[0].source.chunk_id, hit.snippet_ref.chunk_id)
        self.assertIn("total", full.timings_ms)
        compact = self.get("/api/v2/search", detail="compact", **params)
        self.assertNotIn("timings_ms", compact.model_fields_set)
        self.assertIsNone(compact.continuation)
        self.assertEqual(compact.results[0].snippet_ref.chunk_id, hit.snippet_ref.chunk_id)
        debug = self.get("/api/v2/search", query="ZXQ999999", files="", mode="fts", rerank=False, detail="debug")
        self.assertEqual(debug.debug.file_count, 0)
        self.assertEqual(debug.identity[0].status, "unconfirmed")
        self.assertEqual(debug.warnings[0].code, "MODEL_IDENTITY_UNCONFIRMED")

    def test_resolve_part_and_evidence(self):
        part = self.get("/api/v2/resolve-part", query="abc123")
        self.assertEqual(part.resolution, "exact")
        self.assertCountEqual(part.candidates[0].files, [GUIDE, MANUAL])
        result = self.get("/api/v2/evidence", query="VDD", model_no="ABC123", files=GUIDE,
                          structured=True, include_context=True)
        self.assertEqual(result.count, 1)
        item = result.evidence[0]
        self.assertEqual(item.snippet_ref.index_md5, self.guide_md5)
        self.assertTrue(item.source_verified)
        self.assertEqual(item.snippet_match, "exact")
        self.assertIn("snippet_match", self.spec["components"]["schemas"]["EvidenceItem"]["required"])
        self.assertEqual([p.page for p in item.context], [1, 2])
        self.assertEqual(self.get("/api/v2/evidence", query="VDD", files="").count, 0)

    def test_grep_and_inventory(self):
        grep = self.get("/api/v2/grep", pattern="VDD", max_hits=1, match_mode="literal")
        self.assertEqual(grep.match_mode, "literal")
        self.assertEqual(grep.results[0].index_md5, self.guide_md5)
        self.assertEqual(grep.results[0].contexts[0].match, "VDD")
        self.assertEqual(grep.continuation.type, "cursor")
        files = self.get("/api/v2/files", limit=1)
        self.assertEqual(files.files[0].pages_basis, "indexed_max_page")
        last = self.get("/api/v2/files", limit=1, cursor=files.next_cursor)
        self.assertIsNone(last.next_cursor)
        browser = self.get("/api/v2/files", keyword="guide.md", kind="md", quality=True)
        self.assertEqual(browser.total, 1)
        self.assertTrue(browser.quality_checked)
        self.assertIsNotNone(browser.files[0].chars_per_page)
        self.assertIsNotNone(browser.suspect_count)
        self.assertEqual(self.get("/api/v2/categories").categories, ["chips"])
        self.assertEqual(self.get("/api/v2/status").indexed_files, 2)
        with patch.object(config, "PDF_ROOT", str(Path(config.PDF_ROOT) / "absent")):
            status = self.get("/api/v2/status")
        self.assertIsNone(status.source_files)
        self.assertEqual(status.warnings[0].code, "SOURCE_UNAVAILABLE")

    def test_page_cursor_partial_error_and_section(self):
        first = self.get("/api/v2/page", file=GUIDE, page=1, max_chars=256, expected_md5=self.guide_md5)
        self.assertEqual(first.source_md5, self.guide_md5)
        self.assertEqual(first.continuation.type, "cursor")
        last = self.get("/api/v2/page", file=GUIDE, page=1, cursor=first.next_cursor, max_chars=12000)
        self.assertEqual(last.start_offset, first.end_offset)
        self.assertNotIn("source_md5", last.model_fields_set)
        batch = self.get("/api/v2/pages", file=GUIDE, pages="2,99")
        self.assertIn("Pin 1", batch.pages[0].text)
        self.assertEqual(batch.pages[1].error.code, "PAGE_OUT_OF_RANGE")
        outline = self.get("/api/v2/outline", file=GUIDE, limit=1, expected_md5=self.guide_md5)
        self.assertEqual(outline.source_md5, self.guide_md5)
        section = self.get("/api/v2/section", file=GUIDE, section_id=outline.outline[0].section_id, max_chars=12000,
                           expected_md5=self.guide_md5)
        self.assertEqual(section.source_md5, self.guide_md5)
        self.assertEqual(section.pages[0].text, first.text + last.text)

    def test_provider_payloads_including_missing_price_and_local_binding(self):
        provider = Provider("fixture", enabled=True)
        provider.search = Mock(return_value=ProductSearchResults("ABC123", (ProductSummary("fixture", "P1"),)))
        provider.get_product_detail = Mock(return_value=ProductDetail("fixture", "P1"))
        provider.get_price_stock = Mock(return_value=ProductPriceStock(
            "fixture", "P1", "CNY", None, (PriceTier(1, Decimal("0.20")),)))
        provider.list_attachments = Mock(return_value=(ProductAttachment("https://example.invalid/manual.pdf"),))
        self.enterContext(patch.object(provider_service, "_REGISTRY", ProviderRegistry([provider])))
        self.assertIn("search", self.get(PROVIDERS).providers[0].capabilities)
        self.assertEqual(self.get(PRODUCT_SEARCH, query="ABC123").candidates[0].provider_product_id, "P1")
        self.assertEqual(self.get(PRODUCT).price_stock.price_tiers[0].unit_price, "0.20")
        provider.get_price_stock.side_effect = ProviderTransportError()
        product = self.get(PRODUCT)
        self.assertIsNone(product.price_stock)
        self.assertEqual(product.warnings[0].code, "PROVIDER_TRANSPORT_ERROR")
        attachment = self.get(DOCUMENTS).attachments[0]
        md5, sha256, size = provider_bindings.document_hashes(Path(config.PDF_ROOT) / MANUAL)
        provider_bindings.bind_document(provider="fixture", external_id="P1", document_id=attachment.document_id,
                                        file=MANUAL, md5=md5, sha256=sha256, size=size)
        docs = self.get(DOCUMENTS)
        self.assertTrue(docs.attachments[0].already_imported)
        self.assertTrue(docs.local_documents[0].indexed)
        provider.list_attachments.side_effect = ProviderTransportError()
        local = self.get(DOCUMENTS)
        self.assertEqual(local.warnings[0].code, "PROVIDER_TRANSPORT_ERROR")
        self.assertEqual(local.local_documents, docs.local_documents)

    def test_error_envelopes(self):
        for code, params in ((400, dict(file=GUIDE, page=0)), (404, dict(file="absent.md", page=1)),
                             (409, dict(file=GUIDE, page=1, expected_md5="0" * 32))):
            with self.subTest(status=code):
                response = self.client.get("/api/v2/page", params=params)
                self.assertEqual(response.status_code, code)
                api_models.ERROR_RESPONSES[code]["model"].model_validate(response.json(), strict=True)
        with patch.object(library, "get_table", side_effect=RuntimeError), self.assertLogs("pdfrag.agent_api", "ERROR"):
            response = self.client.get("/api/v2/status")
        self.assertEqual(response.status_code, 500)
        error = api_models.ERROR_RESPONSES[500]["model"].model_validate(response.json(), strict=True)
        self.assertEqual(error.error.code, "INTERNAL_ERROR")


if __name__ == "__main__":
    unittest.main()
