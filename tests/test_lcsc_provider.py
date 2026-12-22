"""Offline tests for the independent LCSC provider module and verified API shapes."""

from __future__ import annotations

import os
import sys
import unittest
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from threading import Barrier, Event, Lock
from unittest.mock import patch

import httpx

from backend.providers import (
    DEFAULT_LCSC_ENABLED,
    LCSCClient,
    LCSCProvider,
    ProviderBusinessError,
    ProviderDisabledError,
    ProviderHTTPError,
    ProviderRateLimited,
    ProviderRedirectError,
    ProviderRequestError,
    ProviderResponseError,
    ProviderCache,
    create_default_registry,
    parse_c_number,
)
from backend.providers.lcsc import LCSCProductAmbiguityError


def _success(result: object) -> dict[str, object]:
    return {"code": 200, "msg": "success", "result": result}


def _search_product(
    *,
    item_id: int = 101,
    sign: str = "sign-ABC-1",
    code: str = "C123456",
    model: str = "ABC-1",
    catalog: int = 544,
    **extra: object,
) -> dict[str, object]:
    return {
        "id": item_id,
        "productSignId": sign,
        "code": code,
        "model": model,
        "name": "Test component",
        "brandName": "Acme",
        "standard": "SOT-23",
        "catalogId": catalog,
        "catalogName": "Semiconductors",
        **extra,
    }


def _detail(code: str = "C123456") -> dict[str, object]:
    return {
        "code": code,
        "model": "ABC-1",
        "name": "Test component",
        "brandName": "Acme",
        "standard": "SOT-23",
        "catalogId": 544,
        "catalogName": "Semiconductors",
        "image": "/image.jpg",
        "pdfUrl": "/datasheets/ABC-1.pdf",
        "param": {"Voltage": "5 V"},
        "totalStockNumber": 25,
        "stockUnit": "个",
        "priceList": [{"startNumber": 1, "endNumber": -1, "price": 0.42}],
        "minBuyNumber": 1,
        "maxBuyNumber": 10000,
        "packageUnit": "盘",
        "packageNumber": 1000,
        "splitRatio": 1,
        "minWholeNumber": 1,
    }


def _annex_result(**overrides: object) -> dict[str, object]:
    return {
        "fileList": [
            {
                "annexType": "pdf",
                "annexRealName": "ABC-1-datasheet.pdf",
                "annexUrl": "/files/ABC-1.pdf",
                "urlSign": "?sign=abc",
                "productCode": "C123456",
            }
        ],
        "fileTypeVOList": [
            {
                "fileType": "pdf_property",
                "detailVOList": [
                    {"fileName": "fallback.pdf", "fileUrl": "/fallback.pdf", "urlSign": "?sig=f"}
                ],
            },
            {
                "fileType": "cert",
                "detailVOList": [
                    {"fileName": "rohs.pdf", "fileUrl": "/rohs.pdf", "urlSign": "?sig=r"}
                ],
            },
        ],
        "pdfLink": "https://vendor.example/datasheet.pdf",
        **overrides,
    }


class LCSCProviderTest(unittest.TestCase):
    def provider(
        self,
        handler,
        *,
        enabled: bool = True,
        cache: ProviderCache | None = None,
        retries: int = 0,
        sleep=None,
    ) -> LCSCProvider:
        return LCSCProvider(
            enabled=enabled,
            transport=httpx.MockTransport(handler),
            retries=retries,
            backoff_seconds=0.01,
            cache=cache,
            **({"sleep": sleep} if sleep is not None else {}),
        )

    def test_search_uses_real_endpoint_and_preserves_all_searchproduct_candidates(self):
        candidates = [
            _search_product(),
            _search_product(item_id=102, sign="sign-2", code="C765432", model="ABC-2"),
            _search_product(item_id=103, sign="sign-3", code="C222222", model="ABC-3"),
        ]
        requests = []

        def handler(request):
            requests.append(request)
            return httpx.Response(200, json=_success({"productList": candidates}))

        with self.provider(handler) as provider:
            results = provider.search("ABC-1", limit=12, page=2, sort=3, stock=True)

        self.assertEqual(len(requests), 1)
        request = requests[0]
        self.assertEqual(request.url, "https://so.szlcsc.com/phone/p/product/search?keyword=ABC-1&currPage=2&pageSize=12&sort=3&stock=true")
        self.assertEqual(
            [candidate.provider_product_id for candidate in results.candidates],
            ["C123456", "C765432", "C222222"],
        )
        self.assertEqual([candidate.id for candidate in results.candidates], [101, 102, 103])
        self.assertEqual([candidate.product_sign_id for candidate in results.candidates], ["sign-ABC-1", "sign-2", "sign-3"])
        self.assertEqual(results.exact_matches(), (results.candidates[0],))
        self.assertFalse(results.ambiguous)

    def test_search_keeps_exact_mpn_ambiguity_and_detail_does_not_pick(self):
        candidates = [
            _search_product(),
            _search_product(item_id=102, sign="sign-2", code="C765432"),
        ]
        requests = []

        def handler(request):
            requests.append(request)
            return httpx.Response(200, json=_success({"productList": candidates}))

        with self.provider(handler) as provider:
            results = provider.search("ABC-1")
            self.assertEqual(len(results.exact_matches()), 2)
            self.assertTrue(results.ambiguous)
            with self.assertRaises(LCSCProductAmbiguityError) as caught:
                provider.get_product_detail("ABC-1")
        self.assertEqual(len(caught.exception.candidates), 2)
        self.assertEqual(len(requests), 2)
        self.assertTrue(all(request.url.host == "so.szlcsc.com" for request in requests))

    def test_search_rejects_http_business_and_schema_errors(self):
        with self.provider(lambda request: httpx.Response(503, json={"message": "offline"})) as provider:
            with self.assertRaises(ProviderHTTPError) as caught:
                provider.search("ABC-1")
            self.assertEqual(caught.exception.status_code, 503)

        with self.provider(lambda request: httpx.Response(200, json={"code": 403, "result": {}})) as provider:
            with self.assertRaises(ProviderBusinessError):
                provider.search("ABC-1")

        with self.provider(lambda request: httpx.Response(200, json=_success({"resultList": []}))) as provider:
            with self.assertRaises(ProviderResponseError):
                provider.search("ABC-1")

        with self.provider(lambda request: httpx.Response(200, json=[])) as provider:
            with self.assertRaises(ProviderResponseError):
                provider.search("ABC-1")

        malformed = _search_product()
        malformed.pop("productSignId")
        with self.provider(lambda request: httpx.Response(200, json=_success({"productList": [malformed]}))) as provider:
            with self.assertRaises(ProviderResponseError):
                provider.search("ABC-1")

    def test_provider_is_disabled_by_default_and_registry_is_explicit(self):
        self.assertFalse(DEFAULT_LCSC_ENABLED)
        registry = create_default_registry()
        self.assertEqual(registry.names(), ("lcsc",))
        self.assertEqual(registry.enabled_names(), ())
        with self.assertRaises(ProviderDisabledError):
            registry.get("lcsc")
        disabled = registry.get("lcsc", require_enabled=False)
        with self.assertRaises(ProviderDisabledError):
            disabled.search("ABC-1")

    def test_https_and_host_validation(self):
        for url in (
            "http://so.szlcsc.com/phone/p/product/search",
            "https://example.com/search",
            "https://so.szlcsc.com.evil.example/search",
            "https://user@so.szlcsc.com/search",
            "https://so.szlcsc.com:444/search",
        ):
            with self.subTest(url=url), self.assertRaises(ProviderRequestError):
                LCSCClient.validate_url(url)
        for host in ("so", "item", "list", "icsearch", "atta"):
            url = f"https://{host}.szlcsc.com/"
            self.assertEqual(LCSCClient.validate_url(url), url)

    def test_redirects_are_limited_to_same_approved_host(self):
        seen = []

        def external_redirect(request):
            return httpx.Response(302, headers={"Location": "https://example.org/steal"})

        with self.provider(external_redirect) as provider:
            with self.assertRaises(ProviderRedirectError):
                provider.search("ABC")

        def cross_lcsc_redirect(request):
            seen.append(request.url.host)
            return httpx.Response(302, headers={"Location": "https://item.szlcsc.com/product"})

        with self.provider(cross_lcsc_redirect) as provider:
            with self.assertRaises(ProviderRedirectError):
                provider.search("ABC")
        self.assertEqual(seen, ["so.szlcsc.com"])

        def same_host_redirect(request):
            seen.append(request.url.host)
            if request.url.path == "/phone/p/product/search":
                return httpx.Response(302, headers={"Location": "/phone/p/product/search/final"})
            return httpx.Response(200, json=_success({"productList": []}))

        with self.provider(same_host_redirect) as provider:
            results = provider.search("ABC")
        self.assertEqual(results.candidates, ())
        self.assertEqual(seen[-2:], ["so.szlcsc.com", "so.szlcsc.com"])

    def test_search_retries_are_finite_with_bounded_backoff(self):
        calls = []
        delays = []

        def handler(request):
            calls.append(request)
            return httpx.Response(503, json={})

        client = LCSCClient(
            transport=httpx.MockTransport(handler),
            retries=2,
            backoff_seconds=0.01,
            sleep=delays.append,
        )
        with self.assertRaises(ProviderHTTPError):
            client.get_json("https://so.szlcsc.com/phone/p/product/search")
        self.assertEqual(len(calls), 3)
        self.assertEqual(len(delays), 2)

    def test_detail_uses_exact_search_then_productsignid_endpoint(self):
        seen = []

        def handler(request):
            seen.append(request)
            if request.url.host == "so.szlcsc.com":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if request.url.host == "item.szlcsc.com":
                return httpx.Response(200, json=_success(_detail()))
            self.fail(f"unexpected host {request.url.host}")

        with self.provider(handler) as provider:
            detail = provider.get_product_detail("C123456")

        self.assertEqual([request.url.host for request in seen], ["so.szlcsc.com", "item.szlcsc.com"])
        self.assertEqual(seen[0].url.params["keyword"], "C123456")
        self.assertEqual(str(seen[1].url), "https://item.szlcsc.com/phone/p/sign-ABC-1")
        self.assertEqual(detail.provider_product_id, "C123456")
        self.assertEqual(detail.attributes["param"], {"Voltage": "5 V"})
        self.assertEqual(detail.attributes["total_stock_number"], 25)
        self.assertEqual(detail.datasheet_url, "https://atta.szlcsc.com/datasheets/ABC-1.pdf")

    def test_live_detail_allows_minus_one_only_for_purchase_limit(self):
        # C8734: the mobile detail endpoint uses -1 for an unrestricted maximum;
        # the separate product/list endpoint supplies current stock and prices.
        detail = {**_detail(), "maxBuyNumber": -1, "totalStockNumber": None, "priceList": None}

        def handler(request):
            if request.url.host == "so.szlcsc.com":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            return httpx.Response(200, json=_success(detail))

        with self.provider(handler) as provider:
            result = provider.get_product_detail("C123456")
            self.assertEqual(result.attributes["maxBuyNumber"], -1)
            self.assertIsNone(result.attributes["total_stock_number"])
        for key, invalid in (("minBuyNumber", -1), ("maxBuyNumber", -2), ("packageNumber", -1)):
            with self.subTest(key=key), self.provider(handler) as provider:
                detail[key] = invalid
                with self.assertRaisesRegex(ProviderResponseError, key):
                    provider.get_product_detail("C123456")
                detail[key] = _detail()[key]

    def test_product_list_uses_search_catalog_and_exact_code_with_real_price_shape(self):
        seen = []

        def handler(request):
            seen.append(request)
            if request.url.host == "so.szlcsc.com":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if request.url.host == "list.szlcsc.com":
                return httpx.Response(200, json=_success({
                    "total": 2,
                    "productList": [
                        {"code": "C111111", "totalStockNumber": 999, "priceList": []},
                        {
                            "code": "C123456",
                            "totalStockNumber": 25,
                            "priceList": [
                                {"startNumber": 1, "endNumber": 99, "price": 0.42},
                                {"startNumber": 100, "endNumber": -1, "price": 0.35},
                            ],
                        },
                    ],
                }))
            self.fail(f"unexpected host {request.url.host}")

        with self.provider(handler) as provider:
            price_stock = provider.get_price_stock("C123456")

        self.assertEqual(seen[0].url.path, "/phone/p/product/search")
        self.assertEqual(seen[1].url.path, "/phone/p/product/list")
        self.assertEqual(dict(seen[1].url.params), {
            "catalog": "544", "currPage": "1", "keyword": "C123456",
            "pageSize": "10", "sort": "0", "stock": "false",
        })
        self.assertEqual(price_stock.stock_quantity, 25)
        self.assertEqual([tier.minimum_quantity for tier in price_stock.price_tiers], [1, 100])
        self.assertEqual([tier.end_number for tier in price_stock.price_tiers], [99, -1])
        self.assertEqual([tier.unit_price for tier in price_stock.price_tiers], [Decimal("0.42"), Decimal("0.35")])

    def test_product_list_requires_exact_code(self):
        def handler(request):
            if request.url.host == "so.szlcsc.com":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            return httpx.Response(200, json=_success({
                "productList": [{"code": "C999999", "totalStockNumber": 1, "priceList": []}]
            }))

        with self.provider(handler) as provider:
            with self.assertRaises(ProviderRequestError):
                provider.get_price_stock("C123456")

    def test_detail_and_price_stock_use_separate_ttls(self):
        now = [100.0]
        cache = ProviderCache(identity_ttl_seconds=15, detail_ttl_seconds=20,
                              price_stock_ttl_seconds=5, clock=lambda: now[0])
        calls = []

        def handler(request):
            calls.append((request.url.host, request.url.path))
            if request.url.host == "so.szlcsc.com":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if request.url.host == "item.szlcsc.com":
                return httpx.Response(200, json=_success(_detail()))
            if request.url.host == "list.szlcsc.com":
                return httpx.Response(200, json=_success({
                    "productList": [{"code": "C123456", "totalStockNumber": 7, "priceList": []}]
                }))
            self.fail(f"unexpected host {request.url.host}")

        with self.provider(handler, cache=cache) as provider:
            provider.get_product_detail("C123456")
            provider.get_price_stock("C123456")
            now[0] += 6
            provider.get_product_detail("C123456")
            provider.get_price_stock("C123456")
            now[0] += 15
            provider.get_product_detail("C123456")

        self.assertEqual(calls, [
            ("so.szlcsc.com", "/phone/p/product/search"),
            ("item.szlcsc.com", "/phone/p/sign-ABC-1"),
            ("list.szlcsc.com", "/phone/p/product/list"),
            ("list.szlcsc.com", "/phone/p/product/list"),
            ("so.szlcsc.com", "/phone/p/product/search"),
            ("item.szlcsc.com", "/phone/p/sign-ABC-1"),
        ])

    def test_concurrent_readers_share_identity_detail_and_price_but_not_annexes(self):
        calls = Counter()
        lock = Lock()
        start = Barrier(6)

        def handler(request):
            path = request.url.path
            with lock:
                calls[path] += 1
            if path == "/phone/p/product/search":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if path == "/phone/p/sign-ABC-1":
                return httpx.Response(200, json=_success(_detail()))
            if path == "/phone/p/product/list":
                product = {"code": "C123456", "totalStockNumber": 7, "priceList": []}
                return httpx.Response(200, json=_success({"productList": [product]}))
            if path == "/101.html":
                return httpx.Response(404)
            self.fail(str(request.url))

        def read(method, query):
            start.wait(timeout=5)
            return method(query)

        with self.provider(handler) as provider, ThreadPoolExecutor(6) as pool:
            futures = [pool.submit(read, method, code) for code in (" c123456 ", "C123456")
                       for method in (provider.get_product_detail, provider.get_price_stock,
                                      provider.list_attachments)]
            results = [future.result(timeout=5) for future in futures]
            self.assertEqual(results[:3], results[3:])
            self.assertEqual(results[1].stock_quantity, 7)
        self.assertEqual(calls, {"/phone/p/product/search": 1, "/phone/p/sign-ABC-1": 1,
                                 "/phone/p/product/list": 1, "/101.html": 1})

    def test_concurrent_failed_resolution_is_shared_then_retried(self):
        started, joined = Event(), Event()
        calls = []

        def handler(request):
            calls.append(request.url.path)
            if len(calls) == 1:
                started.set()
                self.assertTrue(joined.wait(5))
                return httpx.Response(503)
            if request.url.path.endswith("search"):
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            return httpx.Response(200, json=_success(_detail()))

        with self.provider(handler) as provider, ThreadPoolExecutor(2) as pool:
            first = pool.submit(provider.get_product_detail, "C123456")
            self.assertTrue(started.wait(5))
            identities = provider.cache.identities
            original = identities.get

            def observe(key):
                joined.set()
                return original(key)

            with patch.object(identities, "get", side_effect=observe):
                second = pool.submit(provider.get_price_stock, "c123456")
                for future in (first, second):
                    with self.assertRaises(ProviderHTTPError):
                        future.result(timeout=5)
            self.assertEqual(len(calls), 1)
            self.assertEqual(provider.get_product_detail("C123456").provider_product_id, "C123456")
        self.assertEqual(len(calls), 3)

    def test_unique_code_only_and_no_failed_or_signed_detail_reuse(self):
        calls = Counter()

        def handler(request):
            path = request.url.path
            calls[path] += 1
            if path.endswith("search"):
                items = [_search_product()]
                if calls[path] <= 2:
                    items.append(_search_product(item_id=102, sign="other"))
                return httpx.Response(200, json=_success({"productList": items}))
            if path == "/101.html":
                return httpx.Response(404)
            if calls[path] == 1:
                return httpx.Response(200, json=_success(_detail("C999")))
            return httpx.Response(200, json=_success({**_detail(), "pdfUrl": f"/spec.pdf?sig={calls[path]}"}))

        with self.provider(handler) as provider:
            self.assertEqual(len(provider.search("C123456").candidates), 2)
            with self.assertRaises(LCSCProductAmbiguityError):
                provider.get_product_detail("C123456")
            with self.assertRaises(ProviderResponseError):
                provider.list_attachments("C123456")
            self.assertTrue(provider.get_product_detail("C123456").datasheet_url.endswith("?sig=2"))
            self.assertTrue(provider.list_attachments("C123456")[0].url.endswith("?sig=3"))
        self.assertEqual(calls, {"/phone/p/product/search": 3, "/phone/p/sign-ABC-1": 3, "/101.html": 1})

    def test_identity_lru_clear_and_sparse_detail_attachment_compatibility(self):
        calls = Counter()

        def handler(request):
            path = request.url.path
            calls[path] += 1
            if path.endswith("search"):
                code = request.url.params["keyword"]
                item = _search_product(code=code, sign=code)
                return httpx.Response(200, json=_success({"productList": [item]}))
            if path == "/101.html":
                return httpx.Response(404)
            return httpx.Response(200, json=_success({"code": path.split("/")[-1], "pdfUrl": "/a.pdf"}))

        with self.provider(handler, cache=ProviderCache(max_entries=1)) as provider:
            for code in ("C1", "C2", "C1"):
                self.assertTrue(provider.list_attachments(code)[0].url.endswith("/a.pdf"))
                self.assertEqual(len(provider.cache.identities), 1)
            self.assertEqual(calls["/phone/p/product/search"], 3)
            provider.cache.clear()
            self.assertEqual(len(provider.cache.identities), 0)
            with self.assertRaises(ProviderResponseError):
                provider.get_product_detail("C1")
            self.assertEqual(calls["/phone/p/product/search"], 4)

    def test_attachments_follow_html_pdfdesid_and_real_annex_shapes(self):
        seen = []

        def handler(request):
            seen.append(request)
            if request.url.host == "so.szlcsc.com" and request.url.path == "/phone/p/product/search":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if request.url.host == "item.szlcsc.com" and request.url.path == "/phone/p/sign-ABC-1":
                detail = _detail()
                detail["pdfUrl"] = ""
                return httpx.Response(200, json=_success(detail))
            if request.url.host == "item.szlcsc.com" and request.url.path == "/101.html":
                return httpx.Response(200, content=b'<script>{"pdfDESProductId":"ABCDEF12"}</script>')
            if request.url.host == "so.szlcsc.com" and request.url.path == "/product/showProductPDFAndPCB":
                return httpx.Response(200, json=_success(_annex_result()))
            self.fail(f"unexpected URL {request.url}")

        with self.provider(handler) as provider:
            attachments = provider.list_attachments("C123456")

        self.assertEqual([request.url.path for request in seen], [
            "/phone/p/product/search", "/phone/p/sign-ABC-1", "/101.html", "/product/showProductPDFAndPCB"
        ])
        self.assertEqual(dict(seen[-1].url.params), {"annexNumber": "ABCDEF12", "productCode": "C123456"})
        self.assertEqual([(item.name, item.kind, item.url, item.external) for item in attachments], [
            ("ABC-1-datasheet.pdf", "spec", "https://atta.szlcsc.com/files/ABC-1.pdf?sign=abc", False),
            ("rohs.pdf", "cert", "https://atta.szlcsc.com/rohs.pdf?sig=r", False),
        ])

    def test_detail_pdf_url_is_used_when_attachment_page_is_unavailable(self):
        requests = []

        def handler(request):
            requests.append(request)
            if request.url.host == "so.szlcsc.com":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if request.url.host == "item.szlcsc.com" and request.url.path == "/phone/p/sign-ABC-1":
                return httpx.Response(200, json=_success(_detail()))
            if request.url.host == "item.szlcsc.com" and request.url.path == "/101.html":
                return httpx.Response(404)
            self.fail(f"unexpected URL {request.url}")

        with self.provider(handler) as provider:
            attachments = provider.list_attachments("C123456")
        self.assertEqual([item.kind for item in attachments], ["spec"])
        self.assertEqual(attachments[0].url, "https://atta.szlcsc.com/datasheets/ABC-1.pdf")
        self.assertIn(("item.szlcsc.com", "/phone/p/sign-ABC-1"),
                      [(request.url.host, request.url.path) for request in requests])

    def test_detail_pdf_url_precedes_annex_spec_but_keeps_certificates(self):
        def handler(request):
            if request.url.host == "so.szlcsc.com" and request.url.path == "/phone/p/product/search":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if request.url.host == "item.szlcsc.com" and request.url.path == "/phone/p/sign-ABC-1":
                return httpx.Response(200, json=_success(_detail()))
            if request.url.host == "item.szlcsc.com" and request.url.path == "/101.html":
                return httpx.Response(200, content=b'<script>{"pdfDESProductId":"ABCDEF12"}</script>')
            if request.url.host == "so.szlcsc.com" and request.url.path == "/product/showProductPDFAndPCB":
                return httpx.Response(200, json=_success(_annex_result()))
            self.fail(f"unexpected URL {request.url}")

        with self.provider(handler) as provider:
            attachments = provider.list_attachments("C123456")
        self.assertEqual([(item.name, item.kind) for item in attachments], [
            ("C123456_ABC-1_规格书.pdf", "spec"), ("rohs.pdf", "cert")
        ])
        self.assertEqual(attachments[0].url, "https://atta.szlcsc.com/datasheets/ABC-1.pdf")

    def test_attachment_spec_fallback_and_external_pdflink(self):
        fallback = _annex_result(fileList=[], pdfLink="")
        from backend.providers.lcsc import _parse_attachments
        parsed = _parse_attachments(fallback, "C123456")
        self.assertEqual([(item.name, item.kind) for item in parsed], [("fallback.pdf", "spec"), ("rohs.pdf", "cert")])

        external = _parse_attachments({"fileList": [], "fileTypeVOList": [], "pdfLink": "https://vendor.example/manual.pdf"}, "C123456")
        self.assertEqual(len(external), 1)
        self.assertTrue(external[0].external)
        self.assertEqual(external[0].url, "https://vendor.example/manual.pdf")

    def test_bad_pdfdesid_and_unapproved_attachment_path_are_errors(self):
        def no_id_handler(request):
            if request.url.host == "so.szlcsc.com":
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            return httpx.Response(200, text="no attachment id")

        with self.provider(no_id_handler) as provider:
            with self.assertRaises(ProviderResponseError):
                provider.list_attachments("C123456")

        from backend.providers.lcsc import _parse_attachments
        with self.assertRaises(ProviderResponseError):
            _parse_attachments({
                "fileList": [{"annexUrl": "//evil.example/file.pdf", "urlSign": ""}],
                "fileTypeVOList": [],
            }, "C123456")

    def test_c_number_parsing_and_invalid_product_lookup(self):
        self.assertEqual(parse_c_number("datasheet for c123456.pdf"), "C123456")
        self.assertIsNone(parse_c_number("ABC-1"))
        self.assertIsNone(parse_c_number(None))
        with self.assertRaises(ProviderRequestError):
            parse_c_number("C123456 and C987654")
        empty_search = lambda request: httpx.Response(200, json=_success({"productList": []}))
        with self.provider(empty_search) as provider:
            with self.assertRaises(ProviderRequestError):
                provider.get_product_detail("prefix C123456")

    def test_get_bytes_enforces_limit_streaming_http200_and_allowlist(self):
        requested = []

        def small_handler(request):
            requested.append(request.url)
            return httpx.Response(200, content=b"12345")

        client = LCSCClient(transport=httpx.MockTransport(small_handler), retries=0)
        self.assertEqual(client.get_bytes("https://atta.szlcsc.com/file.pdf", 5), b"12345")
        with self.assertRaises(ProviderResponseError):
            client.get_bytes("https://atta.szlcsc.com/file.pdf", 4)
        with self.assertRaises(ProviderRequestError):
            client.get_bytes("http://atta.szlcsc.com/file.pdf", 50)
        self.assertEqual(len(requested), 2)

        with LCSCClient(
            transport=httpx.MockTransport(lambda request: httpx.Response(404)), retries=0
        ) as client:
            with self.assertRaises(ProviderHTTPError):
                client.get_bytes("https://atta.szlcsc.com/missing.pdf", 100)

    def test_get_bytes_rejects_cross_host_redirect(self):
        def handler(request):
            return httpx.Response(302, headers={"Location": "https://item.szlcsc.com/redirected"})

        with LCSCClient(transport=httpx.MockTransport(handler), retries=0) as client:
            with self.assertRaises(ProviderRedirectError):
                client.get_bytes("https://atta.szlcsc.com/file.pdf", 100)

    def test_provider_download_attachment_uses_safe_client(self):
        provider = LCSCProvider(
            enabled=True,
            transport=httpx.MockTransport(lambda request: httpx.Response(200, content=b"pdf-bytes")),
            retries=0,
        )
        self.assertEqual(
            provider.download_attachment("https://atta.szlcsc.com/file.pdf", 20), b"pdf-bytes"
        )
        with self.assertRaises(ProviderRequestError):
            provider.download_attachment("https://vendor.example/file.pdf", 20)
        provider.close()

    def test_client_ignores_socks_proxy_env(self):
        # An injected transport never reads proxy variables, so build the real client:
        # with trust_env a SOCKS proxy without socksio fails before any request is sent.
        sent = []

        def send(_transport, request):
            sent.append(request.url.host)
            return httpx.Response(200, content=b"ok")

        with patch.dict(os.environ, {"ALL_PROXY": "socks5://127.0.0.1:1080"}), \
                patch.dict(sys.modules, {"socksio": None}), \
                patch.object(httpx.HTTPTransport, "handle_request", send):
            with LCSCClient(retries=0) as client:
                self.assertEqual(client.get_bytes("https://atta.szlcsc.com/file.pdf", 20), b"ok")
        self.assertEqual(sent, ["atta.szlcsc.com"])

    def test_search_accepts_null_product_list_as_empty(self):
        with self.provider(
            lambda request: httpx.Response(200, json=_success({"productList": None}))
        ) as provider:
            res = provider.search("NSi83085")
            self.assertEqual(res.candidates, ())

        for invalid in ({}, {"productList": "invalid"}):
            with self.subTest(invalid=invalid):
                with self.provider(
                    lambda request, body=invalid: httpx.Response(200, json=_success(body))
                ) as provider:
                    with self.assertRaises(ProviderResponseError):
                        provider.search("NSi83085")

    def test_list_attachments_caches_unsigned_and_sanitizes_slash_model(self):
        calls = Counter()

        def handler(request):
            path = request.url.path
            calls[path] += 1
            if path.endswith("search"):
                return httpx.Response(200, json=_success({
                    "productList": [_search_product(model="SGM2205-3.3XKC3G/TR", code="C5152690", item_id=505)]
                }))
            if path == "/505.html":
                return httpx.Response(404)
            return httpx.Response(200, json=_success({
                **_detail("C5152690"),
                "model": "SGM2205-3.3XKC3G/TR",
                "id": 505,
                "pdfUrl": "/spec.pdf",
            }))

        with self.provider(handler) as provider:
            first = provider.list_attachments("C5152690")
            second = provider.list_attachments("C5152690")
        self.assertEqual(first, second)
        self.assertEqual(first[0].name, "C5152690_SGM2205-3.3XKC3G_TR_规格书.pdf")
        self.assertEqual(calls["/505.html"], 1)

    def test_client_treats_http_203_as_non_retryable_rate_limit_with_cooldown(self):
        sent = 0
        now = [10.0]

        def handler(request):
            nonlocal sent
            sent += 1
            return httpx.Response(203, text="challenge")

        with LCSCClient(
            transport=httpx.MockTransport(handler),
            retries=2,
            clock=lambda: now[0],
            cooldown_seconds=20.0,
        ) as client:
            with self.assertRaises(ProviderRateLimited) as first:
                client.get_json("https://so.szlcsc.com/phone/p/product/search")
            self.assertEqual(first.exception.retry_after, 20)
            self.assertEqual(sent, 1)

            # Inside the cooldown no request is sent and the remaining wait is reported.
            now[0] = 25.5
            with self.assertRaises(ProviderRateLimited) as second:
                client.get_json("https://so.szlcsc.com/phone/p/product/search")
            self.assertEqual(second.exception.retry_after, 5)
            self.assertEqual(sent, 1)

            now[0] = 31.0
            with self.assertRaises(ProviderRateLimited):
                client.get_json("https://so.szlcsc.com/phone/p/product/search")
            self.assertEqual(sent, 2)

    def test_client_maps_exhausted_429_to_rate_limit_with_retry_after(self):
        for headers, expected in [({"Retry-After": "7"}, 7), ({"Retry-After": "soon"}, 20),
                                  ([(b"Retry-After", b"\xb2")], 20), ({}, 20)]:
            with self.subTest(headers=headers), LCSCClient(
                transport=httpx.MockTransport(lambda request, h=headers: httpx.Response(429, headers=h)),
                retries=1, sleep=lambda _: None,
            ) as client:
                for read in (lambda: client.get_json("https://so.szlcsc.com/phone/p/product/search"),
                             lambda: client.get_bytes("https://atta.szlcsc.com/file.pdf", 20)):
                    with self.assertRaises(ProviderRateLimited) as raised:
                        read()
                    self.assertEqual(raised.exception.retry_after, expected)

    def test_attachment_list_caches_only_stable_degraded_results(self):
        state = {"item": 503, "annex": 200}
        calls = Counter()

        def handler(request):
            path = request.url.path
            calls[path] += 1
            if path.endswith("/product/search"):
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if path == "/101.html":
                if state["item"] != 200:
                    return httpx.Response(state["item"], text="unavailable")
                return httpx.Response(200, content=b'<script>{"pdfDESProductId":"ABCDEF12"}</script>')
            if path == "/product/showProductPDFAndPCB":
                if state["annex"] != 200:
                    return httpx.Response(state["annex"])
                return httpx.Response(200, json=_success(_annex_result()))
            return httpx.Response(200, json=_success(_detail()))

        def kinds(provider):
            return [item.kind for item in provider.list_attachments("C123456")]

        with self.provider(handler) as provider:
            # A transient item-page failure still yields the direct datasheet, but is not cached.
            self.assertEqual(kinds(provider), ["spec"])
            state["item"] = 200
            self.assertEqual(kinds(provider), ["spec", "cert"])
            self.assertEqual(calls["/101.html"], 2)

        calls.clear()
        state.update(item=200, annex=500)
        with self.provider(handler) as provider:
            self.assertEqual(kinds(provider), ["spec"])
            state["annex"] = 200
            self.assertEqual(kinds(provider), ["spec", "cert"])
            self.assertEqual(calls["/product/showProductPDFAndPCB"], 2)

        # A product page that is gone, or carries no annex marker, is a stable answer.
        for item, body in [(404, b""), (200, b"<html>no annex marker</html>")]:
            calls.clear()

            def answer(request, item=item, body=body):
                if request.url.path == "/101.html":
                    calls["/101.html"] += 1
                    return httpx.Response(item, content=body)
                return handler(request)

            with self.subTest(item=item), self.provider(answer) as provider:
                self.assertEqual(kinds(provider), ["spec"])
                self.assertEqual(kinds(provider), ["spec"])
                self.assertEqual(calls["/101.html"], 1)

    def test_rate_limited_attachment_page_is_reported_instead_of_a_partial_list(self):
        now = [0.0]
        item = [203]

        def handler(request):
            path = request.url.path
            if path.endswith("/product/search"):
                return httpx.Response(200, json=_success({"productList": [_search_product()]}))
            if path == "/101.html":
                if item[0] == 203:
                    return httpx.Response(203, text="challenge")
                return httpx.Response(200, content=b'<script>{"pdfDESProductId":"ABCDEF12"}</script>')
            if path == "/product/showProductPDFAndPCB":
                return httpx.Response(200, json=_success(_annex_result()))
            return httpx.Response(200, json=_success(_detail()))

        client = LCSCClient(transport=httpx.MockTransport(handler), retries=0, clock=lambda: now[0])
        with LCSCProvider(enabled=True, client=client) as provider:
            with self.assertRaises(ProviderRateLimited) as limited:
                provider.list_attachments("C123456")
            self.assertEqual(limited.exception.retry_after, 20)
            now[0], item[0] = 21.0, 200
            self.assertEqual([a.kind for a in provider.list_attachments("C123456")], ["spec", "cert"])


if __name__ == "__main__":
    unittest.main()
