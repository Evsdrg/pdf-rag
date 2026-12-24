"""Offline deployment probes and portable data-bundle fixture; never real model calls.

HTTP probe uses stdlib only, to run against uv and Compose through identical REST/MCP
entry points. Bundle producer/consumer use a synthetic full-profile index, since
production FTS-only bundles intentionally are not supported.
"""
from __future__ import annotations

import argparse
from contextlib import ExitStack, contextmanager
import gc
import hashlib
import json
import os
from pathlib import Path
import socket
import tempfile
import time
from urllib.parse import urlencode
from urllib.request import Request, build_opener, ProxyHandler


SAMPLE_REL = "中文 手册/guide.md"
SAMPLE = "# Device manual\n\nCerulean chronometer supply voltage 3.3 V.\n\n中文证据。\n"
SAMPLE_MD5 = hashlib.md5(SAMPLE.encode("utf-8")).hexdigest()


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def prepare(root: Path):
    path = root / SAMPLE_REL
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(SAMPLE.encode("utf-8"))


def probe(url: str, *, timeout: int = 60):
    """Reach the real port over HTTP, including the REST and stateless MCP API."""
    opener = build_opener(ProxyHandler({}))
    url = url.rstrip("/")

    def request(path, payload=None, headers=None):
        body = json.dumps(payload).encode() if payload is not None else None
        hdr = {"Content-Type": "application/json", **(headers or {})}
        with opener.open(Request(url + path, data=body, headers=hdr), timeout=10) as resp:
            return resp.headers, resp.read()

    def get(path):
        return json.loads(request(path)[1])

    deadline = time.monotonic() + timeout
    while True:
        try:
            health = get("/api/health")
        except (OSError, ValueError) as exc:
            if time.monotonic() >= deadline:
                raise RuntimeError("backend health never became available") from exc
            time.sleep(1)
            continue
        require(health.get("ok") is True and health.get("index_profile") == "fts_only",
                f"unexpected health: {health!r}")
        break

    headers, html = request("/")
    require("text/html" in headers.get("Content-Type", "") and bool(html), "Web UI not mounted")
    stats = get("/api/stats")
    require(stats["files"] == 1, f"wrong stats: {stats!r}")
    results = get("/api/v2/search?" + urlencode({"query": "cerulean", "mode": "fts", "rerank": "false", "detail": "debug"}))
    require(results["strategy"]["mode"] == "fts" and not results["strategy"]["rerank"]
            and not results["degraded"] and not results["vector_partitions"]
            and not any(results["upstream"].values()), f"unexpected model activity: {results!r}")
    hit = next((item for item in results["results"] if item["file"] == SAMPLE_REL), None)
    require(hit is not None and hit["snippet_ref"]["index_md5"] == SAMPLE_MD5, f"wrong REST hit: {results!r}")
    page = get("/api/v2/page?" + urlencode({"file": SAMPLE_REL, "page": 1, "expected_md5": SAMPLE_MD5}))
    require(page["source_md5"] == SAMPLE_MD5 and "3.3 V" in page["text"], f"wrong evidence: {page!r}")

    def rpc(method, params, number):
        headers, data = request("/mcp/", {"jsonrpc": "2.0", "id": number,
                                           "method": method, "params": params},
                                {"Accept": "application/json, text/event-stream"})
        require(not headers.get("Mcp-Session-Id"), "unexpected non-stateless MCP session")
        if "text/event-stream" in headers.get("Content-Type", ""):
            messages = [json.loads(line[5:].strip()) for line in data.decode().splitlines()
                        if line.startswith("data:")]
            value = next((item for item in messages if item.get("id") == number), None)
        else:
            value = json.loads(data)
        require(isinstance(value, dict) and value.get("id") == number and "error" not in value,
                f"MCP {method} failed: {value!r}")
        return value["result"]

    init = rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                              "clientInfo": {"name": "deployment-smoke", "version": "1"}}, 1)
    require(init["serverInfo"]["name"] == "pdf-rag", "unexpected MCP server")
    tools = rpc("tools/list", {}, 2)["tools"]
    require({"pdf_rag_search", "pdf_rag_read_page"} <= {item["name"] for item in tools},
            "expected MCP tools missing")
    response = rpc("tools/call", {"name": "pdf_rag_read_page", "arguments": {
        "file": SAMPLE_REL, "page": 1, "expected_md5": SAMPLE_MD5}}, 3)
    require(not response.get("isError"), f"MCP evidence failed: {response!r}")
    content = json.loads(response["content"][0]["text"])
    require(content["source_md5"] == SAMPLE_MD5 and content["text"] == page["text"],
            f"MCP differs from REST: {content!r}")
    print("PASS: health / Web UI / REST FTS + evidence / stateless MCP evidence")


@contextmanager
def isolated_full(root: Path):
    """No real deployment data/config/credentials/upstream are touched."""
    from unittest.mock import patch
    from backend import config, ingest, library, search_cache
    from tests.fixtures import override_config

    internal, external, index = root / "manuals", root / "external", root / "index.lance"
    for folder in (internal, external):
        folder.mkdir(parents=True)
    settings = root / "settings.json"
    library.reset_table()
    search_cache.reset()
    with ExitStack() as stack:
        stack.enter_context(patch.dict(os.environ, {"INDEX_PROFILE": "full"}))
        stack.enter_context(patch.multiple(config, DB_PATH=str(index), PDF_ROOT=str(internal),
                                           EXTERNAL_ROOT=str(external), EXTERNAL_ROOTS_JSON="{}",
                                           SETTINGS_FILE=settings, _loaded=False, _overrides={}))
        stack.enter_context(patch.object(ingest, "STATE_FILE", str(root / "run_state.json")))
        stack.enter_context(override_config(embed_model="migration-fixture", embed_dimensions=4,
                                             embed_input_type_doc="", extract_workers=1,
                                             embed_workers=1, embed_base_url="http://127.0.0.1:9",
                                             ocr_url="http://127.0.0.1:9/ocr"))
        # No outbound HTTP even if a future code change tries to contact a model.
        # Loopback stays available for Windows asyncio's socketpair self-pipe.
        loopback = {"127.0.0.1", "::1", "localhost"}
        real_connect, real_connect_ex = socket.socket.connect, socket.socket.connect_ex

        def guarded(original):
            def call(sock, address, *args, **kwargs):
                local = (isinstance(address, tuple) and bool(address)
                         and str(address[0]).strip("[]").lower() in loopback)
                if local:
                    return original(sock, address, *args, **kwargs)
                raise AssertionError("NETWORK_DENIED")
            return call

        stack.enter_context(patch.object(socket.socket, "connect", guarded(real_connect)))
        stack.enter_context(patch.object(socket.socket, "connect_ex", guarded(real_connect_ex)))
        try:
            yield internal, index
        finally:
            library.reset_table()
            search_cache.reset()
            gc.collect()


def snapshot(index: Path):
    import lancedb
    from backend import agent_api, vecstore

    db = lancedb.connect(str(index))
    tables = {}
    try:
        for name in vecstore.table_names(db):
            # Meta timestamps are deliberately retained too; compare the actual rows.
            rows = db.open_table(name).to_arrow().to_pylist()
            tables[name] = sorted(rows, key=lambda row: json.dumps(row, sort_keys=True, default=str))
        docs = tables["chunks"]
        require(bool(docs), "fixture has no chunks")
        require({row["file"] for row in docs} == {SAMPLE_REL}, f"unexpected fixture paths: {docs!r}")
        require(all(row["md5"] == SAMPLE_MD5 and row["uid"] for row in docs), "incorrect chunk UID or MD5")
        require(any(name.startswith("vec_") and name != "vec_meta" for name in tables),
                "fixture must contain a real vector partition")
        result = agent_api.search("cerulean", mode="fts", rerank=False)
        hit = next((item for item in result["results"] if item["file"] == SAMPLE_REL), None)
        require(hit is not None and hit["snippet_ref"]["index_md5"] == SAMPLE_MD5, f"migration FTS failed: {result!r}")
        page = agent_api.read_page(SAMPLE_REL, 1, expected_md5=SAMPLE_MD5)
        require(page["source_md5"] == SAMPLE_MD5 and "3.3 V" in page["text"], "evidence readback failed")
        return {"tables": tables, "hit": {"file": hit["file"], "page": hit["page"], "index_md5": hit["snippet_ref"]["index_md5"]},
                "evidence": page["text"]}
    finally:
        close = getattr(db, "close", None)
        if close is not None:
            close()


def export_fixture(directory: Path):
    from concurrent.futures import ThreadPoolExecutor
    from unittest.mock import patch
    from backend import bundle, ingest, library

    directory.mkdir(parents=True, exist_ok=True)
    archive = directory / "portable.tar.zst"
    require(not archive.exists(), "fixture output already exists")
    with tempfile.TemporaryDirectory(prefix="source-platform-") as tmp, isolated_full(Path(tmp)) as (docs, index):
        prepare(docs)
        # Real parse, chunking, FTS, vector partition and ingest persistence; fake model
        # response, one local extraction thread to keep the network guard effective.
        with patch.object(ingest, "ProcessPoolExecutor", side_effect=lambda n, **_: ThreadPoolExecutor(n)), \
                patch.object(ingest.ocr_queue, "OCRPool"), \
                patch.object(ingest, "_refresh_entity_snapshot"), \
                patch.object(ingest, "_new_client"), \
                patch.object(ingest, "embed_batch", side_effect=lambda _, texts, **kw:
                             [[float(len(t)), 2.0, 3.0, 4.0] for t in texts]):
            library.ingest_history_file().write_text("[]", encoding="utf-8")
            ingest._run(argparse.Namespace(rebuild=False, force=None, only=None))
        values = snapshot(index)
        result = bundle.export_bundle(archive)
        require(not result["missing_documents"], f"missing source: {result!r}")
    (directory / "expected.json").write_text(json.dumps(values, ensure_ascii=False, sort_keys=True, default=str),
                                            encoding="utf-8")
    print("PASS: exported synthetic full-profile migration fixture")


def import_fixture(directory: Path):
    from backend import bundle
    expected = json.loads((directory / "expected.json").read_text(encoding="utf-8"))
    with tempfile.TemporaryDirectory(prefix="target-path-新-") as tmp, isolated_full(Path(tmp)) as (docs, index):
        result = bundle.import_bundle(directory / "portable.tar.zst")
        require(result["ok"] and result["documents_written"] == 1, f"migration failed: {result!r}")
        require((docs / SAMPLE_REL).read_bytes() == SAMPLE.encode("utf-8"), "document bytes changed")
        observed = json.loads(json.dumps(snapshot(index), ensure_ascii=False, default=str))
        require(observed == expected, "migration changed logical file, table rows, UID/MD5, vectors or evidence")
    print("PASS: restored source-platform bundle and verified UID/MD5, vectors, FTS, evidence")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    for name in ("prepare", "export-fixture", "import-fixture"):
        child = sub.add_parser(name)
        child.add_argument("directory", type=Path)
    http = sub.add_parser("probe")
    http.add_argument("url")
    args = parser.parse_args()
    if args.command == "probe":
        probe(args.url)
    elif args.command == "prepare":
        prepare(args.directory)
    elif args.command == "export-fixture":
        export_fixture(args.directory)
    else:
        import_fixture(args.directory)


if __name__ == "__main__":
    main()
