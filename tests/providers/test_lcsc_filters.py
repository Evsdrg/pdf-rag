"""Offline contract tests for the LCSC mobile catalog, list and resolution APIs."""
from __future__ import annotations

import unittest
from dataclasses import fields
from decimal import Decimal
from unittest.mock import patch
import httpx
from backend.providers import (
    LCSCProvider,
    ProductSummary,
    ProviderDisabledError,
    ProviderRequestError,
    ProviderResponseError,
)
from backend.providers.lcsc import LCSCProductAmbiguityError
from tests.fixtures.lcsc import _detail, _search_product, _success


def facet(name, code, *values):
    return {"parameterName": name, "parameterCode": code, "parameterValueList": list(values)}


FACETS = {
    "groupBrand": [{"label": "ST(意法半导体)", "value": "74"}, {"label": "Acme", "value": "88"}],
    "groupStandard": [{"label": "SMD,4x4mm", "value": None}, {"label": "QFN-32(4x4)"}],
    "groupArrange": [{"label": "托盘", "value": None}],
    "paramList": [
        facet("CPU内核", "param_13056", "ARM Cortex-M3", "RISC-V4C", "STM8"),
        facet("CPU最大主频", "param_31011_n", "-", "72000kHz", "56MHz", "0.12GHz", "1GHz"),
        facet("RAM容量", "param_22_n", "4096B", "8KB", "16KB", "1MB"),
        facet("温度精度", "param_32240_s", "-", "±0.7℃", "±0.5℃", "±0.24℃", "-40℃~+85℃"),
        facet("湿度精度", "param_15165_s", "±4%RH", "±3%RH", "±2.5%RH"),
    ],
}


def product(code="C123456", **kwargs):
    return {**_search_product(code=code), "totalStockNumber": 7, "brandId": 74,
            "priceList": [{"startNumber": 1, "endNumber": -1, "price": 0.25}], **kwargs}


def response(**data):
    return httpx.Response(200, json=_success(data))


class LCSCFilterTests(unittest.TestCase):
    def provider(self, handler, **kwargs):
        self.urls = []

        def capture(request):
            self.assertEqual(request.method, "GET")
            self.urls.append(request.url)
            return handler(request.url)

        return self.enterContext(LCSCProvider(enabled=True, transport=httpx.MockTransport(capture),
                                              retries=0, **kwargs))

    def test_capabilities_disabled_and_validation_before_network(self):
        with LCSCProvider(transport=httpx.MockTransport(self.fail)) as disabled:
            self.assertEqual(disabled.capabilities[-3:], ("catalogs", "filter", "archive"))
            for method in (disabled.catalogs, disabled.filter_products, lambda: disabled.resolve("C1")):
                with self.assertRaises(ProviderDisabledError):
                    method()
        provider = self.provider(self.fail)
        for bad in (dict(catalog_id=None), dict(catalog_id=0), dict(catalog_id=True),
                    dict(limit=0), dict(limit=31), dict(page=0), dict(page=151), dict(page=True),
                    dict(sort=3), dict(sort=True), dict(preorder=1), dict(facets=0),
                    dict(query="q" * 201), dict(brands=[1] * 31), dict(brands=[True]),
                    dict(brands=[-2]), dict(brands=["74"]), dict(params=["x=y"] * 31),
                    dict(packages=["SOT-23"] * 31), dict(packages="SOT-23"), dict(arrange="盘$盒"),
                    dict(params=[""]), dict(packages=[" "]), dict(min_price="-1"),
                    dict(min_price="NaN"), dict(max_price="1e999"), dict(max_price=True),
                    dict(min_price="0.21", max_price="0.2")):
            with self.subTest(bad=bad), self.assertRaises(ProviderRequestError):
                provider.filter_products(**{"catalog_id": 544, **bad})
        self.assertEqual(self.urls, [])

    def test_flat_catalog_path_aliases_leaf_and_metadata_cache(self):
        tree = [{"catalogId": 470, "catalogName": "处理器", "count": 30, "sonList": [
            {"catalogId": 11329, "catalogName": "单片机(MCU/MPU/SOC)", "count": 10, "sonList": None},
            {"catalogId": 24, "catalogName": "未上架", "count": 0, "sonList": []},
        ]}]
        now = [1]
        provider = self.provider(lambda url: response(catalogList=tree), clock=lambda: now[0],
                                 detail_cache_ttl_seconds=15)
        all_rows = provider.catalogs()["catalogs"]
        self.assertEqual(len(all_rows), 3)
        self.assertFalse(all_rows[0]["leaf"])
        all_rows[1]["name"] = "mutated"
        for name in (" MCU ", "微控制器", "处理器", ""):
            self.assertEqual(provider.catalogs(name, leaf=True)["catalogs"], [{
                "catalog_id": 11329, "name": "单片机(MCU/MPU/SOC)", "leaf": True, "count": 10,
                "path": "处理器 > 单片机(MCU/MPU/SOC)"}])
        self.assertEqual(provider.catalogs("不存在"), {"catalogs": []})
        self.assertEqual(provider.catalog_levels(11329), ('处理器', '单片机(MCU/MPU/SOC)'))
        self.assertEqual(provider.catalog_paths({470, 24, 999}), {470: ('处理器',), 24: ('处理器', '未上架')})
        self.assertEqual(self.urls, ["https://so.szlcsc.com/phone/p/catalog/brand/list"])
        now[0] += 16
        provider.catalogs()
        self.assertEqual(len(self.urls), 2)

    def test_list_transmits_all_filters_and_returns_neutral_summary(self):
        def handler(url):
            self.assertEqual(url.host, "list.szlcsc.com")
            self.assertEqual(url.path, "/phone/p/product/list")
            self.assertEqual(dict(url.params), {
                "catalog": "544", "keyword": "ABC", "currPage": "3", "pageSize": "1", "sort": "2",
                "stock": "false", "brand": "74$88", "standard": "SMD,4x4mm$QFN-32(4x4)",
                "arrange": "托盘", "queryBeginPrice": "0.0010", "queryEndPrice": "10.5"})
            return response(total=4, productList=[product(standard="SMD,4x4mm")], **FACETS)

        provider = self.provider(handler)
        page = provider.filter_products(catalog_id=544, query=" ABC ", limit=1, page=3, sort=2,
                                        brands=[74, 88, 74], packages=["SMD,4x4mm", "QFN-32(4x4)"],
                                        arrange="托盘", min_price="0.0010", max_price="10.5",
                                        preorder=True, facets=True)
        self.assertEqual(len(self.urls), 1)
        self.assertEqual((page["total"], page["has_more"], page["capped"]), (4, True, False))
        item, = page["candidates"]
        self.assertTrue({f.name for f in fields(ProductSummary)} <= set(item))
        self.assertEqual((item['catalog_id'], item['brand_id'], item['stock_quantity']), (544, 74, 7))
        self.assertEqual((item['first_tier_price'], item['first_tier_minimum_quantity'], item['currency']),
                         (Decimal('0.25'), 1, 'CNY'))
        self.assertEqual(item["product_url"], "https://item.szlcsc.com/101.html")
        self.assertEqual(item["package"], "SMD,4x4mm")
        self.assertEqual(page["facets"]["brands"][0], {"id": 74, "name": "ST(意法半导体)"})
        self.assertEqual(page["facets"]["standards"], ["SMD,4x4mm", "QFN-32(4x4)"])
        self.assertEqual(page["facets"]["arranges"], ["托盘"])
        self.assertEqual(page["facets"]["params"][0], {"name": "CPU内核", "code": "param_13056",
                                                        "values": ["ARM Cortex-M3", "RISC-V4C", "STM8"]})

    def test_keyword_search_reports_end_of_accessible_range_and_unknown_total(self):
        provider = self.provider(lambda url: response(productList=[product(f'C{i}') for i in range(16)]))
        first = provider.search('ABC', limit=16)
        self.assertIsNone(first.total)
        self.assertTrue(first.has_more)
        self.assertFalse(first.capped)
        last = provider.search('ABC', page=94, limit=16)
        self.assertEqual(len(last.candidates), 12)
        self.assertFalse(last.has_more)
        self.assertTrue(last.capped)
        self.assertEqual(last.warnings[0]['code'], 'LCSC_PAGE_LIMIT')
        with self.assertRaises(ProviderRequestError):
            provider.search('ABC', page=95, limit=16)
        self.assertEqual(len(self.urls), 2)

    def test_missing_list_price_and_stock_remain_unknown(self):
        provider = self.provider(lambda url: response(productList=[product(priceList=None, totalStockNumber=None)]))
        candidate, = provider.filter_products(catalog_id=544)['candidates']
        for field in ('first_tier_price', 'first_tier_minimum_quantity', 'stock_quantity', 'currency'):
            self.assertIsNone(candidate[field])
        self.assertEqual(len(self.urls), 1)

    def test_parameters_resolve_against_unfiltered_facets_and_reuse_metadata(self):
        def handler(url):
            if "param" not in url.params:
                self.assertEqual(dict(url.params), {"catalog": "544", "keyword": "", "currPage": "1",
                                                    "pageSize": "1", "sort": "0", "stock": "false"})
                return response(**FACETS, productList=[product("C11")])
            return response(productList=[product("C99")], total=1)

        provider = self.provider(handler)
        result = provider.filter_products(catalog_id=544, query="ABC", brands=[74], packages=["SO-8"],
                                          params=["品牌=Acme", "封装=SMD,4x4mm", "CPU内核=RISC-V4C,STM8",
                                                  "STM8@param_13056", "ARM Cortex-M3@param_13056",
                                                  "主频>=72MHz", "RAM容量>8192B"])
        self.assertEqual(result["candidates"][0]["provider_product_id"], "C99")
        query = self.urls[1].params
        self.assertEqual(query["keyword"], "ABC")
        self.assertEqual(query["brand"], "74$88")
        self.assertEqual(query["standard"], "SO-8$SMD,4x4mm")
        self.assertEqual(query["stock"], "true")
        self.assertEqual(query["param"].split("$"), [
            "RISC-V4C@param_13056", "STM8@param_13056", "ARM Cortex-M3@param_13056",
            "72000kHz@param_31011_n", "0.12GHz@param_31011_n", "1GHz@param_31011_n",
            "16KB@param_22_n", "1MB@param_22_n"])
        provider.filter_products(catalog_id=544, params=["温度精度<=±0.5℃", "湿度精度<±3%RH"])
        self.assertEqual(self.urls[2].params["param"], "±0.5℃@param_32240_s$±0.24℃@param_32240_s$±2.5%RH@param_15165_s")
        self.assertEqual(len(self.urls), 3)

    def test_invalid_parameters_do_not_fall_back_to_unfiltered_list(self):
        provider = self.provider(lambda url: response(**FACETS, productList=[]))
        for bad in ("no operator", "=1", "CPU内核=unknown", "CPU=STM8", "RAM容量>12V", "主频>=None",
                    "RAM容量>2GB", "STM8@param_13057", "bogus@param_13056", "@param_13056", "品牌=missing"):
            with self.subTest(bad=bad), self.assertRaises(ProviderRequestError):
                provider.filter_products(catalog_id=544, params=[bad])
        self.assertEqual(len(self.urls), 1)

    def test_stock_cap_beyond_500_and_end_of_pagination(self):
        provider = self.provider(lambda url: response(productList=[product(f"C{n}") for n in range(10)], total=500))
        page = provider.filter_products(catalog_id=544, page=55, facets=True)
        self.assertTrue(page["capped"] and page["has_more"])
        self.assertEqual(page["facets"], {"brands": [], "params": [], "standards": [], "arranges": []})
        self.assertEqual(page["warnings"][0]["code"], "LCSC_TOTAL_CAPPED")
        self.assertFalse(provider.filter_products(catalog_id=544, page=150)["has_more"])
        with self.assertRaises(ProviderRequestError):
            provider.filter_products(catalog_id=544, page=51, limit=30)
        self.assertEqual(len(self.urls), 2)

    def test_page_cut_at_1500_reports_discarded_rows_even_on_a_short_page(self):
        count = 13

        def handler(url):
            self.assertEqual((url.params["currPage"], url.params["pageSize"]), ("94", "16"))
            return response(productList=[product(f"C{1489 + i}") for i in range(count)])

        provider = self.provider(handler)
        page = provider.filter_products(catalog_id=544, page=94, limit=16)
        self.assertEqual(len(page["candidates"]), 12)
        self.assertEqual(page["candidates"][-1]["provider_product_id"], "C1500")
        self.assertTrue(page["capped"])
        self.assertFalse(page["has_more"])
        self.assertIn("LCSC_PAGE_LIMIT", [w["code"] for w in page["warnings"]])
        count = 12
        complete = provider.filter_products(catalog_id=544, page=94, limit=16)
        self.assertFalse(complete["capped"] or complete["has_more"])

    def test_no_matching_stock_is_not_replaced_by_preorders_and_unknown_total_is_not_zero(self):
        def handler(url):
            if url.params["stock"] == "true":
                return response(total=0, productList=[])
            return response(productList=[product(totalStockNumber=0)])
        provider = self.provider(handler)
        result = provider.filter_products(catalog_id=544)
        self.assertEqual(result["candidates"], [])
        self.assertEqual(result["warnings"][0]["code"], "LCSC_NO_STOCK")
        page = provider.filter_products(catalog_id=544, preorder=True, limit=1)
        self.assertIsNone(page["total"])
        self.assertTrue(page["has_more"])
        self.assertEqual(len(page["candidates"]), 1)

    def test_keyword_inference_uses_search_only_to_discover_categories(self):
        def handler(url):
            q = url.params
            if url.host == "so.szlcsc.com":
                self.assertEqual(dict(q), {"keyword": "ABC", "currPage": "1", "pageSize": "30",
                                           "sort": "8", "stock": "false"})
                return response(productList=[{"catalogId": 544}, {"catalogId": 544}, {"catalogId": 545}])
            self.assertEqual(q["keyword"], "ABC")
            self.assertEqual(q["brand"], "74")
            self.assertEqual(q["stock"], "true")
            self.assertEqual(q["sort"], "8")
            if q["catalog"] == "544":
                return response(total=2, productList=[product("C100", totalStockNumber=64), product("C101")])
            return response(total=1, productList=[product("C102", catalogId=545, totalStockNumber=24)])

        provider = self.provider(handler)
        page = provider.filter_products(query="ABC", brands=[74], page=2, limit=1, sort=8)
        self.assertEqual([c["provider_product_id"] for c in page["candidates"]], ["C102"])
        self.assertEqual((page["total"], page["has_more"]), (3, True))
        self.assertEqual(page["warnings"][0]["code"], "LCSC_MERGED_RESULTS")
        self.assertEqual(len(self.urls), 3)
        search = provider.search("ABC", brands=[74], page=2, limit=1, sort=8)
        self.assertEqual(search.candidates[0].provider_product_id, "C102")

    def test_keyword_inference_skips_incompatible_facets_but_never_drops_conditions(self):
        def handler(url):
            q = url.params
            if url.host == "so.szlcsc.com":
                return response(productList=[{"catalogId": 544}, {"catalogId": 545}], total=100)
            if q["catalog"] == "545":
                return response(paramList=[])
            if "param" not in q:
                return response(**FACETS)
            self.assertEqual(q["param"], "STM8@param_13056")
            self.assertEqual(q["currPage"], "3")
            return response(productList=[product()], total=3)
        provider = self.provider(handler)
        page = provider.filter_products(query="STM8", params=["CPU内核=STM8"], page=3, limit=1)
        self.assertEqual(len(self.urls), 4)
        self.assertEqual({w["code"] for w in page["warnings"]}, {"LCSC_CATALOGS_INCOMPLETE", "LCSC_CATALOGS_SKIPPED"})

    def test_inferred_catalogs_apply_only_supported_alternatives_per_group(self):
        def handler(url):
            q = url.params
            if url.host == "so.szlcsc.com":
                return response(productList=[{"catalogId": i} for i in (544, 545, 546)], total=3)
            catalog = int(q["catalog"])
            core = {544: "STM8", 545: "RISC-V4C", 546: "other"}[catalog]
            brand = FACETS["groupBrand"][catalog % 2]
            if "param" not in q:
                return response(groupBrand=[brand], paramList=[facet("CPU内核", f"param_{catalog}", core),
                                                               FACETS["paramList"][2]])
            self.assertNotEqual(catalog, 546)
            self.assertEqual(q["brand"], brand["value"])
            self.assertEqual(q["param"], f"{core}@param_{catalog}$8KB@param_22_n")
            return response(productList=[product(f"C{catalog}", catalogId=catalog)], total=1)

        provider = self.provider(handler)
        for choices in (["CPU内核=STM8,RISC-V4C"], ["CPU内核=STM8", "CPU内核=RISC-V4C"]):
            params = ["品牌=ST(意法半导体),Acme", *choices, "RAM容量=8KB"]
            page = provider.filter_products(query="CPU", params=params)
            self.assertEqual([c["provider_product_id"] for c in page["candidates"]], ["C544", "C545"])
            self.assertIn("LCSC_CATALOGS_SKIPPED", [w["code"] for w in page["warnings"]])
        for args in (dict(catalog_id=544, params=["CPU内核=STM8,RISC-V4C"]),
                     dict(query="CPU", params=["CPU内核=STM8,typo"]),
                     dict(query="CPU", params=["CPU内核=STM8,"]),
                     dict(query="CPU", params=["品牌=Acme,typo"])):
            with self.subTest(args=args), self.assertRaises(ProviderRequestError):
                provider.filter_products(**args)

    def test_inferred_catalogs_keep_partial_matches_without_losing_full_matches(self):
        def handler(url):
            q = url.params
            if url.host == "so.szlcsc.com":
                return response(productList=[{"catalogId": 544}, {"catalogId": 545}], total=2)
            catalog = int(q["catalog"])
            if "param" not in q:
                if catalog == 544:
                    return response(**FACETS)
                return response(paramList=[facet("CPU内核", "param_13056", "STM8")])
            expected = "STM8@param_13056" + ("$RISC-V4C@param_13056" if catalog == 544 else "")
            self.assertEqual(q["param"], expected)
            return response(productList=[product(f"C{catalog}", catalogId=catalog)], total=1)

        provider = self.provider(handler)
        page = provider.filter_products(query="CPU", params=["CPU内核=STM8,RISC-V4C"])
        self.assertEqual(page["total"], 2)
        self.assertNotIn("LCSC_CATALOGS_SKIPPED", [w["code"] for w in page.get("warnings", [])])

    def test_encoded_long_range_shards_preserve_and_deduplicate_and_sort_before_paging(self):
        freqs = [f"{n}MHz" for n in range(1, 251)]
        seen = []

        def handler(url):
            q = url.params
            self.assertLessEqual(len(url.raw_path), 3900)
            if "param" not in q:
                return response(paramList=[FACETS["paramList"][0], facet("主频", "param_31011_n", *freqs)])
            self.assertEqual((q["brand"], q["standard"], q["queryEndPrice"], q["pageSize"]),
                             ("74", "SMD,4x4mm", "10", "30"))
            core, *frequency = q["param"].split("$")
            self.assertEqual(core, "STM8@param_13056")
            seen.extend(frequency)
            index = len(self.urls)
            price = [{"startNumber": 1, "endNumber": -1, "price": index}]
            return response(total=2, productList=[product("C1"), product(f"C{index}", priceList=price)],
                            groupStandard=[{"label": str(index)}])

        provider = self.provider(handler)
        page = provider.filter_products(catalog_id=544, brands=[74], packages=["SMD,4x4mm"], max_price="10",
                                        limit=1, page=2, sort=1, facets=True, params=["CPU内核=STM8", "主频>=1MHz"])
        self.assertGreater(len(self.urls), 2)
        self.assertEqual(seen, [f"{f}@param_31011_n" for f in freqs])
        self.assertEqual(page["candidates"][0]["provider_product_id"], "C2")
        self.assertEqual(page["total"], len(self.urls))
        self.assertEqual(page["facets"]["standards"], ["2"])
        self.assertTrue(page["has_more"])

    def test_merged_page_refills_after_duplicate_codes(self):
        codes = [1, 1, 1, *range(2, 30)]

        def handler(url):
            q = url.params
            if url.host == "so.szlcsc.com":
                return response(productList=[{"catalogId": 544}, {"catalogId": 545}], total=2)
            if q["catalog"] == "545":
                return response(total=0, productList=[])
            start = (int(q["currPage"]) - 1) * 30
            return response(total=len(codes), productList=[product(f"C{i}") for i in codes[start:start + 30]])

        provider = self.provider(handler)
        for sort in (0, 1):
            page = provider.filter_products(query="many", limit=29, sort=sort)
            self.assertEqual([c["provider_product_id"] for c in page["candidates"]],
                             [f"C{i}" for i in range(1, 30)])
            self.assertEqual((page["total"], page["has_more"]), (29, False))

    def test_merged_paging_reads_only_needed_ranks_and_reports_budget(self):
        def handler(url):
            q = url.params
            if url.host == "so.szlcsc.com":
                return response(productList=[{"catalogId": 544}, {"catalogId": 545}], total=2)
            catalog = int(q["catalog"])
            start = (int(q["currPage"]) - 1) * 30
            return response(total=481, productList=[
                product(f"C{2 * i + catalog - 543}", catalogId=catalog) for i in range(start, min(start + 30, 481))])

        provider = self.provider(handler)
        for index in (15, 16):
            page = provider.filter_products(query="many", limit=30, page=index)
            self.assertEqual([c["provider_product_id"] for c in page["candidates"]],
                             [f"C{i}" for i in range(30 * (index - 1) + 1, 30 * index + 1)])
            self.assertTrue(page["has_more"])
        with patch("backend.providers.lcsc_pages.READ_LIMIT", 2):
            last = provider.filter_products(query="many", limit=30, page=2)
        self.assertEqual(len(last["candidates"]), 30)
        self.assertTrue(last["capped"])
        self.assertFalse(last["has_more"])
        self.assertIn("LCSC_PAGE_LIMIT", [w["code"] for w in last["warnings"]])

    def test_merged_deep_page_request_budget_is_finite(self):
        def handler(url):
            if url.host == "so.szlcsc.com":
                return response(productList=[{"catalogId": 544}, {"catalogId": 545}])
            catalog = int(url.params["catalog"])
            return response(total=500, productList=[product(f"C{i}", catalogId=catalog) for i in range(30)])
        provider = self.provider(handler)
        with patch("backend.providers.lcsc_pages.READ_LIMIT", 2), self.assertRaises(ProviderRequestError):
            provider.filter_products(query="many", limit=30, page=5)
        self.assertEqual(len(self.urls), 3)

    def test_bad_upstream_shapes_and_missing_identity_are_not_fabricated(self):
        for bad in (dict(productList=None), dict(productList=[{}]), dict(productList=[product(model=None)]),
                    dict(productList=[product(catalogId=999)]), dict(productList=[product(code="bad")]),
                    dict(total=True, productList=[]), dict(productList=[], paramList=[{}]),
                    dict(groupBrand=[{"label": "A", "value": None}], productList=[])):
            provider = self.provider(lambda url: response(**bad))
            with self.subTest(bad=bad), self.assertRaises(ProviderResponseError):
                provider.filter_products(catalog_id=544, facets=True)

    def test_resolve_exact_mpn_fuzzy_and_c_number_never_pick_unrelated_row(self):
        items = [_search_product(model="ABC-1A", code="C1"), _search_product(model="ABC-1", code="C2")]
        provider = self.provider(lambda url: response(productList=items))
        for query in (" abc-1 ", "c2"):
            result = provider.resolve(query)
            self.assertTrue(result["exact_match"])
            self.assertEqual([c["provider_product_id"] for c in result["candidates"]], ["C2"])
        self.assertEqual(provider.resolve("C404")["candidates"], [])
        self.assertEqual(len(self.urls), 3)
        self.assertEqual(self.urls[0].params["stock"], "true")
        self.assertEqual(self.urls[1].params["stock"], "false")
        items.pop()
        fuzzy = provider.resolve("ABC-1", preorder=True)
        self.assertFalse(fuzzy["exact_match"])
        self.assertEqual(fuzzy["candidates"][0]["provider_product_id"], "C1")
        self.assertEqual(len(self.urls), 4)

    def test_resolve_duplicate_code_preserves_warning_for_callers_grouping_by_id(self):
        provider = self.provider(lambda url: response(productList=[
            product("C1"), product("C1", id=102, productSignId="other")]))
        result = provider.resolve("C1")
        self.assertEqual(len(result["candidates"]), 2)
        self.assertEqual(result["warnings"][0]["code"], "LCSC_DUPLICATE_CODE")
        self.assertEqual(len(self.urls), 1)

    def test_capped_short_search_page_is_not_proof_of_completeness(self):
        def handler(url):
            if url.host == "so.szlcsc.com":
                index = int(url.params["currPage"])
                return response(productList=[product(f"C{index}")] if index == 1 else [], total=500)
            return response(productList=[product()], total=1)

        provider = self.provider(handler)
        inferred = provider.filter_products(query="ABC-1")
        self.assertIn("LCSC_CATALOGS_INCOMPLETE", [w["code"] for w in inferred["warnings"]])
        resolved = provider.resolve("ABC-1")
        self.assertTrue(resolved["capped"] and resolved["has_more"])
        with self.assertRaises(LCSCProductAmbiguityError):
            provider.get_product_detail("ABC-1")

    def test_resolve_duplicate_c_number_on_next_page(self):
        def handler(url):
            self.assertEqual(url.host, "so.szlcsc.com")
            if url.params["currPage"] == "1":
                return response(productList=[product(f"C{i}") for i in range(1, 11)], total=11)
            return response(productList=[product("C1", id=102, productSignId="other")], total=11)

        provider = self.provider(handler)
        resolved = provider.resolve("C1")
        self.assertEqual(len(resolved["candidates"]), 2)
        self.assertIn("LCSC_DUPLICATE_CODE", [w["code"] for w in resolved["warnings"]])
        with self.assertRaises(LCSCProductAmbiguityError):
            provider.get_product_detail("C1")

    def test_resolve_all_exact_candidates_rank_by_list_stock_not_search_or_price(self):
        def handler(url):
            if url.host == "so.szlcsc.com":
                return response(productList=[product("C1", totalStockNumber=999), product("C2", totalStockNumber=0),
                                             product("C3", model="ABC-1A")])
            return response(productList=[product("C1", totalStockNumber=2), product("C2", totalStockNumber=300)])
        provider = self.provider(handler)
        result = provider.resolve("ABC-1")
        self.assertEqual([c["provider_product_id"] for c in result["candidates"]], ["C2", "C1"])
        self.assertTrue(result["exact_match"])
        self.assertEqual(len(self.urls), 2)
        all_items = provider.resolve("ABC-1", include_all=True, limit=2)
        self.assertTrue(all_items["capped"] and all_items["has_more"])
        self.assertEqual(len(all_items["candidates"]), 2)

    def test_resolution_checks_later_pages_and_refuses_incomplete_unique_mpn(self):
        def handler(url):
            self.assertEqual(url.host, "so.szlcsc.com")
            if url.params["currPage"] == "1":
                rows = [product("C1"), *(product(f"C{i}", model=f"ABC-{i}") for i in range(2, 31))]
                return response(productList=rows, total=31)
            return response(productList=[product("C31")], total=31)
        provider = self.provider(handler)
        with self.assertRaises(LCSCProductAmbiguityError) as error:
            provider.get_product_detail("ABC-1")
        self.assertEqual([x.code for x in error.exception.candidates], ["C1", "C31"])
        self.assertEqual(len(self.urls), 2)
        with patch("backend.providers.lcsc._MAX_RESOLVE_PAGES", 1):
            with self.assertRaises(LCSCProductAmbiguityError):
                provider.get_price_stock("ABC-1")
            self.assertTrue(provider.resolve("ABC-1")["capped"])

    def test_known_ids_checked_for_detail_and_price_and_no_bad_row_cached(self):
        bad = {}

        def handler(url):
            if url.host == "so.szlcsc.com":
                return response(productList=[product()])
            if url.host == "item.szlcsc.com":
                return response(**{**_detail(), **bad})
            return response(productList=[product(**bad)])

        provider = self.provider(handler)
        for key, wrong in (("id", 998), ("brandId", 99), ("catalogId", 997), ("model", "ABC-2"),
                           ("productSignId", "other")):
            bad.clear()
            bad[key] = wrong
            for method in (provider.get_product_detail, provider.get_price_stock):
                with self.subTest(key=key, method=method.__name__), self.assertRaisesRegex(ProviderResponseError, key):
                    method("C123456")
        bad.clear()
        self.assertEqual(provider.get_product_detail("C123456").manufacturer_part_number, "ABC-1")
        self.assertEqual(provider.get_price_stock("C123456").stock_quantity, 7)

    def test_list_price_break_warehouse_stock_and_moq_not_whole_pack(self):
        row = product(jsWarehouseStockNumber=3, gdWarehouseStockNumber=4, stockUnit="个",
                      splitRatio=5, minWholeNumber=250, productStockStatus="yes")
        provider = self.provider(lambda url: response(productList=[row]), price_stock_cache_ttl_seconds=0)
        stock = provider.get_price_stock("C123456")
        self.assertEqual((stock.js_warehouse_stock, stock.gd_warehouse_stock, stock.min_order_qty), (3, 4, 5))
        self.assertEqual(stock.price_tiers[0].unit_price, Decimal("0.25"))
        row.update(totalStockNumber=0, productStockStatus="no", priceList=[])
        preorder = provider.get_price_stock("C123456")
        self.assertEqual(preorder.purchase_type, "preorder")
        self.assertIsNone(preorder.min_order_qty)
        for missing in ("totalStockNumber", "priceList"):
            old = row.pop(missing)
            with self.subTest(missing=missing), self.assertRaises(ProviderResponseError):
                provider.get_price_stock("C123456")
            row[missing] = old


if __name__ == "__main__":
    unittest.main()
