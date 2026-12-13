"""Offline tests for REST exposure of explicitly registered product providers."""
import unittest
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from threading import Event
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

from backend import main, provider_bindings, provider_service
from backend.providers.base import Provider, ProviderTransportError
from backend.providers.models import (
    PriceTier,
    ProductAttachment,
    ProductDetail,
    ProductPriceStock,
    ProductSearchResults,
    ProductSummary,
)
import tests  # noqa: F401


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
