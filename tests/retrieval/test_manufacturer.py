"""Grouped retrieval tests; original test cases and fixtures retained."""
import socket
import unittest
from unittest.mock import patch
import httpx
from backend.providers import (
    ProviderHTTPError,
    ProviderRedirectError,
    ProviderRequestError,
    ProviderResponseError,
    ProviderTransportError,
    manufacturer,
)
import asyncio
import hashlib
import json
from pathlib import Path
import tempfile
from fastapi import FastAPI
from fastapi.testclient import TestClient
from fastmcp import Client
import lancedb
from lancedb.index import FTS
import server
from backend import (
    agent_api,
    agent_documents,
    agent_grep,
    agent_routes,
    agent_tasks,
    api_models,
    config,
    library,
    manufacturer_index,
    provider_service,
    retrieval,
)
from tests.fixtures import integration


# manufacturer
# Offline tests for anonymous manufacturer downloads, independent of the mall client.

def answers(*addresses):
    return [(socket.AF_INET, socket.SOCK_STREAM, 6, '', (address, 443)) for address in addresses]


class ManufacturerTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.object(socket.socket, 'connect', side_effect=AssertionError('offline')))
        self.lookup = self.enterContext(patch.object(socket, 'getaddrinfo', return_value=answers('1.1.1.1')))
        self.send = self.enterContext(patch.object(httpx.HTTPTransport, 'handle_request'))
        self.url = 'https://vendor.example/get?file=manual%20v2#page=1'

    def test_redirects_keep_original_host_and_sni_without_credentials(self):
        self.lookup.side_effect = [answers('1.1.1.1'), answers('1.1.1.1'), answers('2606:4700:4700::1111')]
        self.send.side_effect = [httpx.Response(302, headers={'location': '/next', 'set-cookie': 'a=b'}),
                                 httpx.Response(307, headers={'location': 'https://cdn.example/file?id=2'}),
                                 httpx.Response(200, content=b'%PDF-1.5')]
        self.assertEqual(manufacturer.download(self.url, 8), b'%PDF-1.5')
        requests = [call.args[0] for call in self.send.call_args_list]
        self.assertEqual([r.url.raw_path for r in requests], [b'/get?file=manual%20v2', b'/next', b'/file?id=2'])
        self.assertEqual([r.url.host for r in requests], ['1.1.1.1', '1.1.1.1', '2606:4700:4700::1111'])
        self.assertEqual([r.headers['host'] for r in requests], ['vendor.example', 'vendor.example', 'cdn.example'])
        for req in requests:
            self.assertEqual(req.method, 'GET')
            self.assertEqual(req.extensions['sni_hostname'], req.headers['host'])
            self.assertFalse({'cookie', 'authorization', 'x-admin-token', 'x-manual-token', 'referer'}.intersection(req.headers))

    def test_public_http_upgrade(self):
        self.send.side_effect = [httpx.Response(301, headers={'location': self.url}),
                                 httpx.Response(200, content=b'%PDF-')]
        self.assertEqual(manufacturer.download('http://vendor.example/path', 10), b'%PDF-')

    def test_non_public_destinations_and_malformed_links_do_not_connect(self):
        for address in ('127.0.0.1', '192.0.2.1', '100.64.0.1', '169.254.1.1',
                        '::1', 'fd00::1', '::ffff:127.0.0.1', 'ff02::1'):
            with self.subTest(address=address), self.assertRaises(ProviderRequestError):
                self.lookup.return_value = answers('1.1.1.1', address)
                manufacturer.download(self.url, 100)
        self.lookup.reset_mock()
        for url in ('file:///doc.pdf', 'http://example.org:42/doc', 'https://user@vendor.example/a', '/a'):
            with self.subTest(url=url), self.assertRaises(ProviderRequestError):
                manufacturer.download(url, 100)
        self.lookup.assert_not_called()
        self.send.assert_not_called()

    def test_each_redirect_is_checked_and_total_is_bounded(self):
        self.send.side_effect = lambda request: httpx.Response(302, headers={'location': '//cdn.example/path'})
        self.lookup.side_effect = [answers('1.1.1.1'), answers('127.0.0.1')]
        with self.assertRaises(ProviderRequestError):
            manufacturer.download(self.url, 50)
        self.send.assert_called_once()
        self.lookup.side_effect = None
        self.send.reset_mock()
        with self.assertRaises(ProviderRedirectError):
            manufacturer.download(self.url, 50)
        self.assertEqual(self.send.call_count, manufacturer._MAX_HOPS + 1)

    def test_unknown_size_still_enforces_stream_limit_and_closes(self):
        response = httpx.Response(200, stream=httpx.ByteStream(b'0123456789'))
        self.send.return_value = response
        with self.assertRaisesRegex(ProviderResponseError, 'max_bytes'):
            manufacturer.download(self.url, 9)
        self.assertTrue(response.is_closed)

    def test_rejects_large_or_encoded_responses_before_reading(self):
        for headers in ({'Content-Length': '12345'}, {'Content-Encoding': 'gzip'}):
            with self.subTest(headers=headers):
                response = httpx.Response(200, headers=headers, stream=httpx.ByteStream(b'unread'))
                self.send.return_value = response
                with self.assertRaises(ProviderResponseError):
                    manufacturer.download(self.url, 1024)
                self.assertFalse(response.is_stream_consumed)
                self.assertTrue(response.is_closed)

    def test_deadline_is_checked_on_each_small_read(self):
        with patch.object(manufacturer, 'time') as clock:
            clock.monotonic.return_value = 0

            class SlowStream(httpx.SyncByteStream):
                def __iter__(self):
                    yield b'%PDF-'
                    clock.monotonic.return_value = manufacturer._DEADLINE + 1
                    yield b'1'
                    raise AssertionError('read continued after deadline')

            response = httpx.Response(200, stream=SlowStream())
            self.send.return_value = response
            with self.assertRaisesRegex(ProviderTransportError, 'timed out'):
                manufacturer.download(self.url, 1024)
            self.assertTrue(response.is_closed)

    def test_rejects_missing_redirect_location_or_https_downgrade(self):
        for headers in ({}, {'Location': 'http://vendor.example/manual'}):
            with self.subTest(headers=headers), self.assertRaises(ProviderRedirectError):
                self.send.return_value = httpx.Response(302, headers=headers)
                manufacturer.download(self.url, 1024)
        self.assertEqual(self.send.call_count, 2)

    def test_failures_do_not_include_request_url(self):
        self.send.return_value = httpx.Response(403)
        with self.assertRaises(ProviderHTTPError) as error:
            manufacturer.download(self.url, 10)
        self.assertNotIn('manual', str(error.exception))
        self.send.side_effect = httpx.ReadTimeout(self.url)
        with self.assertRaises(ProviderTransportError) as error:
            manufacturer.download(self.url, 10)
        self.assertNotIn('manual', str(error.exception))


# manufacturer_scope
# 厂家只限制本地手册范围，不充当关键词或证据。

@integration
class ManufacturerScopeTest(unittest.TestCase):
    first = "chips/a/part_1.md"
    other = "chips/a/part_2.md"
    shared = "chips/b/shared.md"
    unknown = "misc/unknown.md"
    series = [f"series/{i:02}.md" for i in range(55)]
    original = dict(manufacturer="Acme", current_manufacturer="NewCo",
                    manufacturer_aliases=["Acme", "甲厂", "NewCo", "新厂"])
    rival = dict(manufacturer="Rival", current_manufacturer="Rival", manufacturer_aliases=["Rival"])

    @classmethod
    def setUpClass(cls):
        root = Path(cls.enterClassContext(tempfile.TemporaryDirectory()))
        cls.enterClassContext(patch.multiple(config, PDF_ROOT=str(root / "docs"), DB_PATH=str(root / "db"),
                                             EXTERNAL_ROOT=str(root / "ext"), SETTINGS_FILE=root / "settings.json",
                                             LCSC_ENABLED=False))
        cls.enterClassContext(patch.object(socket.socket, "connect", side_effect=AssertionError("禁止联网")))
        cls.enterClassContext(patch.object(retrieval, "_post_retry", side_effect=AssertionError("禁止请求模型")))
        cls.enterClassContext(patch.object(provider_service, "search", side_effect=AssertionError("禁止商城搜索")))
        for reset in (library.reset_table, agent_grep.clear_cache, agent_documents.clear_cache, retrieval.reset_cache):
            reset()
            cls.addClassCleanup(reset)
        docs = [(cls.first, "ABC123", "VDD supply 3.3 V"), (cls.other, "abc123", "VDD supply 5.0 V"),
                (cls.shared, "ABC456", "VDD supply 1.8 V"), (cls.unknown, "ABC789", "VDD unknown")]
        docs.extend((file, f"ZQ{i:03}", f"ratings {i}") for i, file in enumerate(cls.series[:-1]))
        docs.append((cls.series[-1], "", "ratings lastvoltage"))
        rows = []
        for file, model, text in docs:
            path = Path(config.PDF_ROOT) / file
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("# Spec\n" + text, encoding="utf-8")
            rows.append(dict(file=file, model_no=model, uid=file, text=text, category=file.split("/")[0],
                             page=0, md5=hashlib.md5(path.read_bytes()).hexdigest(), c_id="", title="", version=""))
        table = lancedb.connect(config.DB_PATH).create_table("chunks", data=rows)
        table.create_index("text", config=FTS())
        app = FastAPI()
        app.include_router(agent_routes.router)
        cls.client = cls.enterClassContext(TestClient(app))

    def setUp(self):
        self.brands = dict.fromkeys(self.series, self.original)
        self.brands.update({self.first: self.original, self.other: self.rival,
                            self.shared: dict(manufacturer="", current_manufacturer="",
                                              manufacturer_aliases=[*self.original["manufacturer_aliases"], "Rival"])})

        def enrich(table, rows):
            return [{**r, **self.brands.get(r["file"], {})} for r in rows]

        self.enrich = self.enterContext(patch.object(manufacturer_index, "enrich", side_effect=enrich))

    def both(self, name, **args):
        route = {"list_files": "files", "find_evidence": "evidence"}.get(name, name)
        response = self.client.get("/api/v2/" + route, params=args)
        self.assertEqual(response.status_code, 200, response.text)

        async def call():
            async with Client(server.mcp) as client:
                result = await client.call_tool("pdf_rag_" + name, args)
                return json.loads(result.content[0].text)

        self.assertEqual(asyncio.run(call()), response.json())
        return response.json()

    def test_file_metadata_exact_names_and_unknown_preserve_shape(self):
        result = self.both("list_files", category="chips", manufacturer="  ａＣｍｅ ", model_no="abC", kind="md")
        self.assertEqual([r["file"] for r in result["files"]], [self.first, self.shared])
        self.assertEqual(api_models.FilesResponse.model_validate(result, strict=True).model_dump(exclude_unset=True), result)
        for row in result["files"]:
            self.assertEqual({k: row[k] for k in self.original}, self.brands[row["file"]])
        for name in ("甲厂", "newco", "新厂", "Rival"):
            files = agent_api.list_files(file="SHARED", manufacturer=name)["files"]
            self.assertEqual([r["file"] for r in files], [self.shared])
        self.assertEqual(agent_api.list_files(manufacturer="Ac")["total"], 0)
        unknown, = agent_api.list_files(category="misc")["files"]
        self.assertTrue(self.original.keys().isdisjoint(unknown))
        self.assertTrue(all("manufacturer" not in r for r in library.files_index(library.get_table())))

    def test_recall_intersects_before_ranking_and_keeps_query_intact(self):
        args = dict(category="chips\\a/", file="part_", files=[self.first.replace("/", "\\"), self.other, self.shared],
                    manufacturer="新厂")
        with patch.object(retrieval, "search", wraps=retrieval.search) as recall:
            result = self.both("search", query="supply", top_k=1, mode="fts", rerank=False, detail="compact", **args)
            self.assertEqual(recall.call_args.args[1], "supply")
            self.assertEqual(recall.call_args.kwargs["files"], [self.first])
        self.assertEqual([r["file"] for r in result["results"]], [self.first])
        hits = self.both("grep", pattern="VDD", **args)
        self.assertEqual([r["file"] for r in hits["results"]], [self.first])
        self.assertEqual(agent_api.grep("Acme", manufacturer="Acme")["total"], 0)

    def test_ambiguity_uses_only_matching_manuals(self):
        args = dict(query="supply", model_no="ABC123", manufacturer="甲厂", category="chips")
        unique = self.both("find_evidence", **args)
        self.assertEqual(unique["manual_resolution"], "unique")
        self.assertEqual([r["file"] for r in unique["evidence"]], [self.first])
        self.brands[self.other] = self.original
        with patch.object(retrieval, "search", side_effect=AssertionError("不得按分数代选手册")):
            ambiguous = agent_tasks.find_evidence(**args)
            self.assertEqual(ambiguous["manual_resolution"], "ambiguous")
            self.assertEqual([r["file"] for r in ambiguous["manuals"]], [self.first, self.other])
        # 同厂其他型号的歧义不能阻断无关的自由查询。
        hit, = agent_tasks.find_evidence("lastvoltage", manufacturer="Acme")["evidence"]
        self.assertEqual(hit["file"], self.series[-1])

    def test_empty_scope_never_starts_recall(self):
        with patch.object(retrieval, "_search_uncached", side_effect=AssertionError("空范围不得召回")), \
                patch.object(agent_grep, "_scan", side_effect=AssertionError("空范围不得扫描正文")):
            for filters in (dict(manufacturer="Ac"), dict(manufacturer="Acme", files=[self.other]),
                            dict(manufacturer="Acme", category="misc"), dict(manufacturer="Acme", files=[])):
                self.assertEqual(agent_api.search("VDD", **filters)["count"], 0)
                self.assertEqual(agent_api.grep("VDD", **filters)["total"], 0)
                self.assertEqual(agent_tasks.find_evidence("VDD", mode="mixed", **filters)["count"], 0)
            self.assertEqual(agent_api.search("VDD", file="part_2", manufacturer="Acme")["count"], 0)
            self.assertEqual(agent_tasks.find_evidence("VDD", model_no="ABC789", manufacturer="Acme")
                             ["manual_resolution"], "not_found")

    def test_derived_scope_not_limited_to_fifty_but_explicit_paths_are(self):
        params = dict(category="series", manufacturer="Acme")
        result = agent_api.search("lastvoltage", mode="fts", rerank=False, **params)
        self.assertEqual(result["results"][0]["file"], self.series[-1])
        self.assertEqual(agent_api.grep("ratings", **params)["total"], len(self.series))
        self.assertEqual(agent_tasks.find_evidence("lastvoltage", **params)["evidence"][0]["file"], self.series[-1])
        for function in (agent_api.search, agent_api.grep, agent_tasks.find_evidence):
            with self.assertRaises(library.LibraryError) as caught:
                function("ratings", files=self.series, **params)
            self.assertEqual(caught.exception.details["parameter"], "files")
        rows = [dict(file=file, category="series", model_no="ABC123") for file in self.series]
        with patch.object(library, "files_index", return_value=rows):
            choices = agent_tasks.find_evidence("ratings", model_no="ABC123", **params)
        self.assertEqual(choices["manual_count"], len(rows))
        self.assertTrue(choices["truncated"])

    def test_cursors_and_scan_cache_track_rules_without_a_new_table_version(self):
        args = dict(category="chips", manufacturer="甲厂")
        agent_grep.clear_cache()
        with patch.object(library, "table_identity", return_value="fixture"), \
                patch.object(agent_grep, "_scan", wraps=agent_grep._scan) as scan:
            files = agent_api.list_files(limit=1, **args)["next_cursor"]
            grep = agent_api.grep("VDD", max_hits=1, **args)["next_cursor"]
            self.assertTrue(files and grep)
            self.assertEqual(agent_api.grep("VDD", cursor=grep, **args)["count"], 1)
            scan.assert_called_once()
            for function, cursor, extra in ((agent_api.list_files, files, {}), (agent_api.grep, grep, {"pattern": "VDD"})):
                with self.assertRaises(library.LibraryError) as caught:
                    function(cursor=cursor, **{**args, "manufacturer": "NewCo"}, **extra)
                self.assertEqual(caught.exception.code, "INVALID_CURSOR")
            self.brands[self.first] = self.rival
            for function, cursor, extra in ((agent_api.list_files, files, {}), (agent_api.grep, grep, {"pattern": "VDD"})):
                with self.assertRaises(library.LibraryError) as caught:
                    function(cursor=cursor, **args, **extra)
                self.assertEqual(caught.exception.code, "STALE_CURSOR")
            self.assertEqual([r["file"] for r in agent_api.grep("VDD", **args)["results"]], [self.shared])

    def test_no_inferred_filter_or_extra_lookup_and_no_guessed_part_manufacturer(self):
        with patch.object(retrieval, "search", return_value=[]) as recall:
            agent_api.search("Acme supply")
            self.assertIsNone(recall.call_args.kwargs["files"])
        self.assertEqual(agent_api.grep("VDD")["total"], 4)
        self.enrich.assert_not_called()
        self.assertIsNone(agent_tasks.resolve_part("ABC123")["candidates"][0]["manufacturer"])
        self.assertIsNone(agent_tasks.resolve_part("ABC456")["candidates"][0]["manufacturer"])
        self.assertEqual(agent_tasks.resolve_part("ZQ000")["candidates"][0]["manufacturer"], "Acme")
        self.brands[self.other] = self.original
        self.assertEqual(agent_tasks.resolve_part("ABC123")["candidates"][0]["manufacturer"], "Acme")


if __name__ == "__main__":
    unittest.main()
