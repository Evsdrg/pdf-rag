"""Offline tests for REST exposure of explicitly registered product providers."""
import asyncio
import json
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
from fastmcp import Client
import server
from backend import config, ingest_lock, library, main, provider_bindings, provider_service
from backend.providers import LCSCProvider
from backend.providers.base import (
    Provider,
    ProviderRateLimited,
    ProviderRequestError,
    ProviderTransportError,
)
from backend.providers.models import (
    PriceTier,
    ProductAttachment,
    ProductDetail,
    ProductPriceStock,
    ProductSearchResults,
    ProductSummary,
)
from tests.fixtures.lcsc import _annex_result, _detail, _search_product, _success
from tests.fixtures import integration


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


@integration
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
                                                          "download", "import", "sync", "catalogs", "filter", "archive"])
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

    def test_catalog_paging_filters_and_optional_price_calls(self):
        from backend import api_models
        source = self.register_lcsc(Mock(side_effect=AssertionError('no network')))
        rows = [dict(catalog_id=i, name=str(i), path='MCU > '+str(i), leaf=True) for i in (11, 22)]
        with patch.object(source, 'catalogs', return_value={'catalogs': rows}):
            url = '/api/providers/lcsc/catalogs'
            page = self.client.get(url, params={'match': 'MCU', 'limit': 1}).json()
            api_models.CatalogResponse.model_validate(page, strict=True)
            self.assertTrue(page['truncated'])
            params = {'match': 'MCU', 'cursor': page['next_cursor']}
            self.assertEqual(self.client.get(url, params=params).json()['catalogs'], rows[1:])
            params['leaf'] = True
            self.assertEqual(self.client.get(url, params=params).json()['error']['code'], 'INVALID_CURSOR')
        url = '/api/providers/lcsc/filter'
        param = {'catalog_id': 11, 'brands': [41, 42], 'params': ['精度<=±0.5℃', 'VDD=3V,5V'],
                 'packages': ['SMD,4x4mm', 'LQFP-48'], 'facets': True, 'min_price': '0.02'}
        facets = dict(brands=[], standards=[], arranges=[], params=[dict(
            code='param_1', name='精度', values=['项' * 60 for _ in range(2000)])])
        with patch.object(source, 'filter_products', return_value=dict(
                candidates=[], capped=False, total=0, has_more=False, facets=facets)) as fetch:
            r = self.client.get(url, params=param)
            self.assertEqual(r.status_code, 200)
            self.assertLessEqual(len(r.content), 32000)
            data = api_models.FilterResponse.model_validate(r.json(), strict=True)
            self.assertTrue(data.facets_truncated)
            self.assertEqual(data.warnings[0].code, 'FACETS_TRUNCATED')
            for name, value in param.items():
                self.assertEqual(fetch.call_args.kwargs[name], value)
            for invalid in ({}, {'query': 'X', 'limit': 0}, {'catalog_id': 22, 'sort': 4}):
                self.assertEqual(self.client.get(url, params=invalid).status_code, 400)
            self.assertEqual(fetch.call_count, 1)
        with patch.object(source, 'get_product_detail', return_value=ProductDetail(
                'lcsc', 'C1', 'A123', attributes={'param': {'VDD': '3V'}})), \
                patch.object(source, 'get_price_stock') as price:
            data = self.client.get('/api/providers/lcsc/products/C1?include_price=false').json()
            price.assert_not_called()
            self.assertEqual(data['detail']['attributes']['param']['VDD'], '3V')
            self.assertIsNone(data['price_stock'])

    def test_keyword_paging_and_filter_quotes_are_from_their_own_list_responses(self):
        from backend import api_models
        calls = Counter()

        def handler(request):
            endpoint = request.url.path.rsplit('/', 1)[-1]
            calls[endpoint] += 1
            item = _search_product(totalStockNumber=0, priceList=[
                dict(startNumber=100, endNumber=-1, price=0.15),
                dict(startNumber=5, endNumber=99, price=0.25)])
            return httpx.Response(200, json=_success(dict(total=500, productList=[item])))

        self.register_lcsc(handler)
        prefix = '/api/providers/lcsc/'
        data = self.client.get(prefix + 'search', params=dict(query='ABC-1', page=2, limit=10)).json()
        result = api_models.ProductSearchResponse.model_validate(data, strict=True)
        self.assertEqual((result.page, result.limit, result.total, result.capped, result.has_more),
                         (2, 10, 500, True, True))
        self.assertNotIn('stock_quantity', data['candidates'][0])  # /search 的零值不能作为库存
        self.assertEqual(result.warnings[0].code, 'LCSC_TOTAL_CAPPED')
        data = self.client.get(prefix + 'filter', params=dict(catalog_id=544, preorder=True)).json()
        candidate, = api_models.FilterResponse.model_validate(data, strict=True).candidates
        self.assertEqual((candidate.stock_quantity, candidate.first_tier_price,
                          candidate.first_tier_minimum_quantity, candidate.currency), (0, '0.25', 5, 'CNY'))
        self.assertEqual(calls, {'search': 1, 'list': 1})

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
            if path == '/phone/p/catalog/brand/list':
                return httpx.Response(200, json=_success({'catalogList': [
                    {'catalogId': 544, 'catalogName': 'Semiconductors'}]}))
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
        with patch.object(ingest_lock, "busy", return_value=""), patch.object(ingest_lock, "spawn"):
            for _ in range(2):
                response = self.client.post(f"{selected}/import/{attachment['document_id']}",
                                            headers={"X-Admin-Token": config.ADMIN_TOKEN})
                self.assertEqual(response.status_code, 200, response.text)
                self.assertTrue(response.json()["ok"])
        local = provider_service.documents("lcsc", "C123456", local_only=True)["local_documents"]
        self.assertEqual(len(local), 1)
        self.assertTrue(local[0]["exists"])
        self.assertEqual(calls, {"/phone/p/product/search": 1, "/phone/p/sign-ABC-1": 1,
                                 "/phone/p/catalog/brand/list": 1,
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

    def test_rate_limits_are_retryable_503_on_every_online_route(self):
        fixture = self.registry.get("fixture")
        limited = ProviderRateLimited(6.5)
        expected = {"code": "PROVIDER_RATE_LIMITED", "message": "数据源触发限流，请约 7 秒后重试",
                    "details": {"provider": "fixture", "retry_after": 7}}
        for method, path in [("search", "/api/providers/fixture/search?query=LM358"),
                             ("get_product_detail", "/api/providers/fixture/products/P-1"),
                             ("search", "/api/v2/resolve-part?query=LM358&provider=fixture")]:
            with self.subTest(path=path), patch.object(fixture, method, side_effect=limited):
                result = self.client.get(path)
                self.assertEqual(result.status_code, 503)
                self.assertEqual(result.json()["error"], expected)
        # Optional upstream data still degrades to a warning instead of failing the page.
        with patch.object(fixture, "get_price_stock", side_effect=limited):
            result = self.client.get("/api/providers/fixture/products/P-1")
        self.assertEqual((result.status_code, result.json()["warnings"][0]["code"]), (200, "PROVIDER_RATE_LIMITED"))
        with patch.object(fixture, "list_attachments", side_effect=limited):
            result = self.client.get("/api/providers/fixture/products/P-1/documents")
        self.assertEqual((result.status_code, result.json()["warnings"][0]["code"]), (200, "PROVIDER_RATE_LIMITED"))
        async def mcp_search():
            async with Client(server.mcp) as client:
                result = await client.call_tool("pdf_rag_provider_search", {"provider": "fixture", "query": "LM358"},
                                                raise_on_error=False)
                return result.is_error, json.loads(result.content[0].text)

        with patch.object(fixture, "search", side_effect=limited):
            self.assertEqual(asyncio.run(mcp_search()), (True, {"schema_version": 2, "error": expected}))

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
