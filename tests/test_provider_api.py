"""Offline tests for REST exposure of explicitly registered product providers."""
import secrets
import tempfile
import unittest
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from pathlib import Path
from threading import Event
from unittest.mock import Mock, patch

import httpx
import pymupdf
from fastapi.testclient import TestClient

from backend import config, library, main, provider_bindings, provider_service
from backend.providers import LCSCProvider
from backend.providers.base import Provider, ProviderRequestError, ProviderTransportError
from backend.providers.models import (
    PriceTier,
    ProductAttachment,
    ProductDetail,
    ProductPriceStock,
    ProductSearchResults,
    ProductSummary,
)
from tests.test_lcsc_provider import _annex_result, _detail, _search_product, _success


class FakeProvider(Provider):
    def __init__(self, enabled: bool = True):
        super().__init__("fixture", enabled=enabled)

    def search(self, query: str, *, limit: int = 20):
        self._ensure_enabled()
        return ProductSearchResults(query, (
            ProductSummary("fixture", "P-1", "LM358", "Vendor A", "Op amp", "SOP-8"),
            ProductSummary("fixture", "P-2", "LM358", "Vendor B", "Op amp", "SOP-8"),
        )[:limit])

    def get_product_detail(self, product_id: str):
        self._ensure_enabled()
        return ProductDetail("fixture", product_id, "LM358", attributes={"param": {"VCC": "3.3 V"}})

    def get_price_stock(self, product_id: str):
        self._ensure_enabled()
        return ProductPriceStock("fixture", product_id, "CNY", 100,
                                 (PriceTier(1, Decimal("0.25")),))

    def list_attachments(self, product_id: str):
        self._ensure_enabled()
        return (ProductAttachment("https://atta.szlcsc.com/test.pdf", "manual.pdf", "spec"),)


class ProviderAPITest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.external = root / "external"
        self.external.mkdir()
        (root / "manuals").mkdir()
        self.enterContext(patch.multiple(config, SETTINGS_FILE=root / "settings.json",
                                         PDF_ROOT=str(root / "manuals"), EXTERNAL_ROOT=str(self.external),
                                         DB_PATH=str(root / "index"), ADMIN_TOKEN=secrets.token_hex(16)))
        self.registry = provider_service.ProviderRegistry([FakeProvider()])
        self.registry_patch = patch.object(provider_service, "_REGISTRY", self.registry)
        self.registry_patch.start()
        self.addCleanup(self.registry_patch.stop)
        self.documents_patch = patch.object(provider_service.library, "get_table", return_value=None)
        self.documents_patch.start()
        self.addCleanup(self.documents_patch.stop)
        self.client = TestClient(main.app)
        self.client.__enter__()
        self.addCleanup(self.client.__exit__, None, None, None)

    def register_lcsc(self, handler, *, enabled=True):
        provider = LCSCProvider(enabled=enabled, transport=httpx.MockTransport(handler), retries=0)
        self.registry.register(provider)
        return provider

    def bind_local(self, provider, code):
        path = self.external / "fixture.pdf"
        path.write_bytes(b"local fixture")
        md5, sha, _ = provider_bindings.document_hashes(path)
        provider_bindings.bind_document(provider=provider, external_id=code, document_id="a" * 64,
                                        file="external/fixture.pdf", md5=md5, sha256=sha)

    def test_disabled_local_documents_exact_id_and_metadata_never_call_upstream(self):
        transport = Mock(side_effect=AssertionError("upstream forbidden"))
        source = self.register_lcsc(transport, enabled=False)
        self.bind_local("lcsc", "C123")
        self.bind_local("lcsc", "C1234")
        self.bind_local("fixture", "C123")
        sources = {item["name"]: item for item in self.client.get("/api/providers").json()["providers"]}
        self.assertFalse(sources["lcsc"]["enabled"])
        self.assertEqual(sources["lcsc"]["capabilities"], ["search", "product", "price_stock", "attachments",
                                                          "download", "import", "sync"])
        self.assertEqual(sources["fixture"]["capabilities"], ["search", "product", "price_stock", "attachments"])
        with patch.object(source, "list_attachments", side_effect=AssertionError("online method forbidden")):
            result = provider_service.documents("lcsc", " c123 ", local_only=True)
            self.assertEqual(result["product_id"], "C123")
            self.assertEqual(result["attachments"], [])
            self.assertEqual(len(result["local_documents"]), 1)
            row = result["local_documents"][0]
            self.assertEqual((row["provider"], row["external_id"], row["exists"], row["indexed"]),
                             ("lcsc", "C123", True, False))
            with patch.object(provider_bindings, "indexed_pdfs", side_effect=AssertionError("index forbidden")):
                self.assertEqual(provider_service.documents("lcsc", "C12", local_only=True)["local_documents"], [])
            with self.assertRaises(library.LibraryError) as error:
                provider_service.documents("lcsc", "C123")
            self.assertEqual(error.exception.code, "PROVIDER_DISABLED")
        with patch.object(provider_bindings, "list_bindings", side_effect=AssertionError("wildcard forbidden")):
            for name, query, expected in [("absent", "C123", "PROVIDER_NOT_FOUND"),
                                          ("fixture", " ", "PROVIDER_REQUEST_INVALID"),
                                          ("lcsc", "ABC-1", "PROVIDER_REQUEST_INVALID"),
                                          ("lcsc", "C123 / C456", "PROVIDER_REQUEST_INVALID"),
                                          ("lcsc", "C" + "1" * 32, "PROVIDER_REQUEST_INVALID")]:
                with self.subTest(name=name, query=query), self.assertRaises(library.LibraryError) as error:
                    provider_service.documents(name, query, local_only=True)
                self.assertEqual(error.exception.code, expected)
        self.assertEqual(provider_service.validate_product_id("lcsc", " c123 "), "C123")
        self.assertEqual(provider_service.import_paths("lcsc", "c123", "A/B", "a" * 64), (
            "external/LCSC/C123/C123_LCSC_A_B_规格书.pdf",
            "external/LCSC/C123/aaaaaaaaaaaa_C123_LCSC_A_B_规格书.pdf"))
        with self.assertRaises(library.LibraryError) as error:
            provider_service.import_paths("fixture", "P-1", "A/B", "a" * 64)
        self.assertEqual(error.exception.code, "PROVIDER_CAPABILITY_UNAVAILABLE")
        transport.assert_not_called()

    def test_documents_preserve_exact_bindings_and_both_failure_warnings(self):
        self.bind_local("lcsc", "C123")
        self.register_lcsc(lambda request: httpx.Response(503))
        result = provider_service.documents("lcsc", " c123 ")
        self.assertEqual(result["attachments"], [])
        self.assertEqual(result["warnings"][0]["code"], "PROVIDER_HTTP_ERROR")
        self.assertTrue(result["local_documents"][0]["exists"])
        with patch.object(provider_bindings, "list_bindings", side_effect=OSError()):
            result = provider_service.documents("lcsc", "C123")
            self.assertEqual([warning["code"] for warning in result["warnings"]],
                             ["PROVIDER_HTTP_ERROR", "BINDINGS_UNAVAILABLE"])
        with self.assertRaises(library.LibraryError) as error:
            provider_service.documents("lcsc", "ABC-1")
        self.assertEqual(error.exception.code, "PROVIDER_HTTP_ERROR")
        with patch.object(self.registry.get("fixture"), "list_attachments", side_effect=ProviderRequestError()), \
             self.assertRaises(library.LibraryError) as error:
            provider_service.documents("fixture", "P-1")
        self.assertEqual(error.exception.code, "PROVIDER_REQUEST_INVALID")

    def test_documents_do_not_mask_ambiguous_or_missing_product(self):
        items = [_search_product(), _search_product(item_id=102, sign="other")]
        self.register_lcsc(lambda request: httpx.Response(200, json=_success({"productList": items})))
        for query in ("C123456", "ABC-1"):
            with self.assertRaises(library.LibraryError) as error:
                provider_service.documents("lcsc", query)
            self.assertEqual(error.exception.code, "PROVIDER_AMBIGUOUS")
            self.assertEqual(len(error.exception.details["candidates"]), 2)
        with self.assertRaises(library.LibraryError) as error:
            provider_service.documents("lcsc", "C999")
        self.assertEqual(error.exception.code, "PROVIDER_PRODUCT_NOT_FOUND")

    def test_provider_search_preserves_all_ambiguous_candidates(self):
        response = self.client.get("/api/providers/fixture/search", params={"query": "LM358"})
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["schema_version"], 2)
        self.assertEqual([item["provider_product_id"] for item in payload["candidates"]], ["P-1", "P-2"])

    def test_product_and_document_routes_normalize_provider_data(self):
        product = self.client.get("/api/providers/fixture/products/P-1").json()
        self.assertEqual(product["detail"]["attributes"]["param"]["VCC"], "3.3 V")
        self.assertEqual(product["price_stock"]["price_tiers"][0]["unit_price"], "0.25")
        docs = self.client.get("/api/providers/fixture/products/P-1/documents").json()
        self.assertEqual(docs["attachments"][0]["name"], "manual.pdf")
        self.assertEqual(len(docs["attachments"][0]["document_id"]), 64)
        self.assertEqual(docs["local_documents"], [])

    def test_view_then_import_counts_requests_and_refreshes_signed_attachment(self):
        calls = Counter()
        with pymupdf.open() as pdf:
            pdf.new_page()
            body = pdf.tobytes()

        def handler(request):
            path = request.url.path
            calls[path] += 1
            if path == "/phone/p/product/search":
                items = [_search_product(), _search_product(code="C765432", item_id=102, sign="other")]
                return httpx.Response(200, json=_success({"productList": items}))
            if path == "/phone/p/sign-ABC-1":
                return httpx.Response(200, json=_success({**_detail(), "pdfUrl": ""}))
            if path == "/phone/p/product/list":
                item = {"code": "C123456", "totalStockNumber": 7, "priceList": []}
                return httpx.Response(200, json=_success({"productList": [item]}))
            if path == "/101.html":
                return httpx.Response(200, content=b'{"pdfDESProductId":"ABCDEF12"}')
            if path == "/product/showProductPDFAndPCB":
                result = _annex_result()
                result["fileList"][0]["urlSign"] = f"?sign={calls[path]}"
                return httpx.Response(200, json=_success(result))
            if path == "/files/ABC-1.pdf":
                self.assertEqual(request.url.params["sign"], "2")
                return httpx.Response(200, content=body)
            self.fail(f"unexpected request {request.url}")

        self.register_lcsc(handler)
        base = "/api/providers/lcsc"
        search = self.client.get(f"{base}/search", params={"query": "ABC-1"}).json()
        self.assertEqual(len(search["candidates"]), 2)
        selected = f"{base}/products/C123456"
        product = self.client.get(selected).json()
        self.assertEqual(product["price_stock"]["stock_quantity"], 7)
        attachment = self.client.get(f"{selected}/documents").json()["attachments"][0]
        self.assertTrue(attachment["url"].endswith("?sign=1"))
        with patch.object(main, "_ingest_busy", return_value=""), patch.object(main, "_spawn_ingest"):
            for _ in range(2):
                response = self.client.post(f"{selected}/import/{attachment['document_id']}",
                                            headers={"X-Admin-Token": config.ADMIN_TOKEN})
                self.assertEqual(response.status_code, 200, response.text)
                self.assertTrue(response.json()["ok"])
        local = provider_service.documents("lcsc", "C123456", local_only=True)["local_documents"]
        self.assertEqual(len(local), 1)
        self.assertTrue(local[0]["exists"])
        self.assertEqual(calls, {"/phone/p/product/search": 1, "/phone/p/sign-ABC-1": 1,
                                 "/phone/p/product/list": 1, "/101.html": 2,
                                 "/product/showProductPDFAndPCB": 2, "/files/ABC-1.pdf": 1})

    def test_attachment_identity_ignores_labels_and_signatures_but_includes_host(self):
        provider = self.registry.get("fixture")
        first = ProductAttachment("https://a.example/spec.pdf?sig=1", "first.pdf", "spec")
        renamed = ProductAttachment("https://a.example/spec.pdf?sig=2", "other.pdf", "spec")
        another = ProductAttachment("https://b.example/spec.pdf?sig=1", "first.pdf", "spec")
        with patch.object(provider, "list_attachments", side_effect=[(first,), (renamed, first, another)]):
            previous = provider_service.attachments("fixture", "P-1")["attachments"][0]
            items = provider_service.attachments("fixture", "P-1")["attachments"]
        self.assertEqual(len(items), 2)
        self.assertEqual(previous["document_id"], items[0]["document_id"])
        self.assertNotEqual(previous["document_id"], items[1]["document_id"])

    def test_price_failure_keeps_details_and_warns(self):
        with patch.object(self.registry.get("fixture"), "get_price_stock", side_effect=ProviderTransportError()):
            result = self.client.get("/api/providers/fixture/products/P-1")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["detail"]["provider_product_id"], "P-1")
        self.assertIsNone(result.json()["price_stock"])
        self.assertEqual(result.json()["warnings"][0]["code"], "PROVIDER_TRANSPORT_ERROR")

    def test_broken_bindings_keep_remote_listing_and_warn(self):
        with patch.object(provider_bindings, "list_bindings", side_effect=ValueError("bad json")):
            result = self.client.get("/api/providers/fixture/products/P-1/documents")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["warnings"][0]["code"], "BINDINGS_UNAVAILABLE")
        self.assertEqual(result.json()["attachments"][0]["name"], "manual.pdf")
        self.assertEqual(result.json()["local_documents"], [])

    def test_reset_waits_for_last_user_before_closing_client(self):
        started, finish = Event(), Event()
        provider = self.registry.get("fixture")
        provider.close = Mock()

        def search(*args, **kwargs):
            started.set()
            self.assertTrue(finish.wait(5))
            return {"candidates": []}

        with patch.object(provider, "search", search), ThreadPoolExecutor(1) as pool:
            future = pool.submit(provider_service.search, "fixture", "P-1")
            try:
                self.assertTrue(started.wait(5))
                provider_service.reset()
                provider.close.assert_not_called()
            finally:
                finish.set()
            self.assertEqual(future.result(timeout=5), {"candidates": []})
        provider.close.assert_called_once_with()

    def test_disabled_provider_returns_stable_error_without_network(self):
        disabled = provider_service.ProviderRegistry([FakeProvider(enabled=False)])
        with patch.object(provider_service, "_REGISTRY", disabled):
            response = self.client.get("/api/providers/fixture/search", params={"query": "LM358"})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["error"]["code"], "PROVIDER_DISABLED")


if __name__ == "__main__":
    unittest.main()
