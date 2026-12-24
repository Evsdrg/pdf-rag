"""Opt-in bounded graph expansion over a read-only Books collection.

A sidecar stores only node/edge IDs, no document text. It is not a knowledge
graph of inferred facts. Baseline search and citation verification stay in books.
"""
from __future__ import annotations

import argparse
from collections import deque
from contextlib import contextmanager
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
import tempfile
import unicodedata

from . import fs_compat, books

SCHEMA_VERSION = 1
MAX_LEXICON_BYTES = 256 * 1024
MAX_ENTITIES = 256
MAX_TERMS_PER_ENTITY = 8
MAX_TERM_CHARS = 128
MAX_BLOCK_LIMIT = 200_000
MAX_EDGE_LIMIT = 2_000_000
MAX_ENTITY_DEGREE = 1_000
MAX_SECTION_DEGREE = 1_000
MAX_MENTIONS_PER_BLOCK = 24
MAX_VISITS = 200
MAX_FANOUT = 32
MAX_HOPS = 2
MAX_SEEDS = 5
DEFAULT_MAX_BLOCKS = 50_000
DEFAULT_MAX_EDGES = 500_000
DEFAULT_ENTITY_DEGREE = 128
DEFAULT_SECTION_DEGREE = 64
DEFAULT_MENTIONS_PER_BLOCK = 12
DEFAULT_VISITS = 100
DEFAULT_FANOUT = 16
DEFAULT_SEEDS = 3
EDGE_TYPES = ("next", "prev", "mentions", "member_of", "mentioned_by", "section_contains")
BLOCK_FIELDS = ("d.doc_id,d.root_id,d.file,d.source,d.source_category,d.category,d.title,d.format,"
                "d.source_sha256,d.version_id,d.parser_version,d.blocks,d.size,d.mtime_ns,"
                "b.block_id,b.text,b.record_json AS block_json")


class GraphError(books.BooksError):
    """Unavailable/stale graph or a violated build/query budget."""
    pass


def _bound(value, low, high, name):
    if type(value) is not int or not low <= value <= high:
        raise GraphError(f"{name} must be integer {low}..{high}")
    return value


def _canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)


def _fingerprint(value):
    return sha256(_canonical(value).encode()).hexdigest()


def _normalize(text):
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


def _word_boundary_term(term):
    # CJK terms naturally appear within an unsegmented sequence. For the
    # ASCII word edges of English/numeric terms require whole ASCII words.
    # Unicode other-script rules remain literal; no linguistic inference.
    left = r"(?<![a-z0-9_])" if re.match(r"[a-z0-9_]", term) else ""
    right = r"(?![a-z0-9_])" if re.search(r"[a-z0-9_]$", term) else ""
    return left + re.escape(term) + right


class Lexicon:
    def __init__(self, collection_id, entities):
        self.collection_id = collection_id
        self.entities = entities
        self.fingerprint = _fingerprint({"collection": collection_id, "entities": entities, "schema_version": SCHEMA_VERSION})
        pairs = [(eid, term) for eid, terms in entities.items() for term in terms]
        # Longest literal first for deterministic overlapping matches. Explicit
        # terms on the same entity are operator-defined aliases, never inferred.
        pairs.sort(key=lambda item: (-len(item[1]), item[1], item[0]))
        self.group_to_entity = {f"m{i}": eid for i, (eid, _) in enumerate(pairs)}
        self.pattern = (re.compile("|".join(f"(?P<m{i}>" + _word_boundary_term(term) + ")"
                                          for i, (_, term) in enumerate(pairs)))
                        if pairs else None)

    def mentions(self, text, limit):
        if self.pattern is None:
            return ()
        seen = set()
        result = []
        for hit in self.pattern.finditer(_normalize(text)):
            entity = self.group_to_entity[hit.lastgroup]
            if entity not in seen:
                seen.add(entity)
                result.append(entity)
                if len(result) >= limit:
                    break
        return tuple(result)


def load_lexicon(path, collection_id):
    p = Path(path)
    try:
        if p.stat().st_size > MAX_LEXICON_BYTES:
            raise GraphError("lexicon exceeds size budget")
        def unique(pairs):
            result = {}
            for key, val in pairs:
                if key in result:
                    raise GraphError("duplicate lexicon JSON field")
                result[key] = val
            return result
        data = json.loads(p.read_text(encoding="utf-8"), object_pairs_hook=unique)
    except (OSError, UnicodeError, ValueError) as exc:
        raise GraphError("could not read lexicon") from exc
    if (not isinstance(data, dict) or set(data) != {"schema_version", "collection", "entities"}
            or type(data["schema_version"]) is not int or data["schema_version"] != SCHEMA_VERSION
            or data["collection"] != collection_id):
        raise GraphError("lexicon schema or collection mismatch")
    entries = data["entities"]
    if not isinstance(entries, list) or len(entries) > MAX_ENTITIES:
        raise GraphError("lexicon entity budget exceeded")
    entities, used_terms = {}, set()
    for entry in entries:
        if not isinstance(entry, dict) or set(entry) != {"id", "terms"}:
            raise GraphError("lexicon entity requires id and terms")
        eid = entry["id"]
        if not isinstance(eid, str) or not books.ID_RE.fullmatch(eid) or eid in entities:
            raise GraphError("invalid or duplicate entity id")
        terms = entry["terms"]
        if not isinstance(terms, list) or not 1 <= len(terms) <= MAX_TERMS_PER_ENTITY:
            raise GraphError("invalid terms list or term budget exceeded")
        normalized = []
        for term in terms:
            if (not isinstance(term, str) or not 1 <= len(term) <= MAX_TERM_CHARS
                    or any(ord(char) < 32 or 127 <= ord(char) <= 159 for char in term)):
                raise GraphError("invalid lexicon term")
            term = _normalize(term)
            if not term or len(term) > MAX_TERM_CHARS or term in used_terms:
                raise GraphError("empty, duplicate or ambiguous normalized entity term")
            # Don't allow a punctuation-only term (almost always a hub).
            if not any(char.isalnum() for char in term):
                raise GraphError("entity term must contain a letter, character or number")
            used_terms.add(term)
            normalized.append(term)
        entities[eid] = tuple(sorted(normalized))
    return Lexicon(collection_id, entities)


def _check_graph_path(c, graph_path):
    if graph_path is None:
        raise GraphError("explicit graph path is required")
    p = Path(graph_path)
    if not p.is_absolute() or p.name in ("", ".", ".."):
        raise GraphError("graph path must be an absolute dedicated sqlite file")
    try:
        if not p.parent.is_dir() or p.parent.resolve(strict=True) != p.parent or p.is_symlink():
            raise GraphError("graph parent missing, noncanonical, or path is a symlink")
        if p.resolve() != p or p.is_relative_to(c.index_dir) or any(p.is_relative_to(r.path) for r in c.roots.values()) or any(p.is_relative_to(root) for root in c.protected_paths):
            raise GraphError("graph must be outside books index directory and source roots")
        if p.exists() and not p.is_file():
            raise GraphError("graph path is not an ordinary file")
        if p.exists() and c.database.exists() and os.path.samefile(p, c.database):
            raise GraphError("graph file aliases the books database")
    except OSError as exc:
        raise GraphError("graph path unavailable") from exc
    return p


def _source_file_identity(c):
    try:
        if c.database.is_symlink() or c.database.resolve() != c.database:
            raise GraphError("Books source database path changed")
        st = c.database.stat()
    except OSError as exc:
        raise GraphError("books database unavailable") from exc
    return [st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns]


def _source_snapshot(c, conn):
    """Conservative local SQLite identity bound to one Books read transaction.

    Generation is persisted by Books. File identity catches replacement by a
    separately rebuilt DB with identical collection/contract/generation.
    WAL is not supported here: Books uses ordinary rollback journaling.
    """
    if conn.execute("PRAGMA journal_mode").fetchone()[0].lower() != "delete":
        raise GraphError("graph requires Books rollback journal_mode=delete")
    return {
        "collection": c.collection_id,
        "contract": books._metadata(conn, "contract"),
        "generation": int(books._metadata(conn, "generation")),
        "database": str(c.database),
        "file_identity": _source_file_identity(c),
    }


SCHEMA = (
    "CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
    """CREATE TABLE nodes (
        id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('block','entity','section')),
        doc_id TEXT, version_id TEXT, block_id TEXT, entity_id TEXT) WITHOUT ROWID""",
    """CREATE TABLE edges (
        src TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        type TEXT NOT NULL CHECK(type IN ('next','prev','mentions','mentioned_by','member_of','section_contains')),
        dst TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        PRIMARY KEY(src,type,dst)) WITHOUT ROWID""",
    "CREATE INDEX edges_reverse ON edges(dst,src)",
)


@contextmanager
def _read_graph(p):
    conn = None
    try:
        conn = sqlite3.connect(p.as_uri() + "?mode=ro", uri=True, isolation_level=None)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA query_only=ON")
        conn.execute("BEGIN")
        yield conn
    except sqlite3.DatabaseError as exc:
        raise GraphError("invalid or unavailable sidecar database") from exc
    finally:
        if conn is not None:
            conn.close()


def _graph_metadata(conn):
    result = {row["key"]: json.loads(row["value"]) for row in conn.execute("SELECT key,value FROM metadata")}
    if (result.get("kind") != "pdf-rag-books-graph" or result.get("schema_version") != SCHEMA_VERSION
            or not isinstance(result.get("source"), dict)
            or not isinstance(result.get("lexicon_fingerprint"), str)
            or not books.DIGEST_RE.fullmatch(result["lexicon_fingerprint"])
            or not isinstance(result.get("stats"), dict) or not isinstance(result.get("budgets"), dict)):
        raise GraphError("not a supported Books graph sidecar")
    return result


def _validate_existing_target(c, p):
    if p.exists():
        with _read_graph(p) as conn:
            try:
                meta = _graph_metadata(conn)
            except (KeyError, TypeError, ValueError) as exc:
                raise GraphError("not a supported Books graph sidecar") from exc
            if meta["source"].get("collection") != c.collection_id:
                raise GraphError("existing graph belongs to another collection; choose a new path")


def _block_node(block_id):
    return "b:" + block_id


def _section_node(doc_id, version_id, record):
    label = record.get("heading_path") or record.get("toc_path")
    if not isinstance(label, list) or not label or not all(isinstance(x, str) for x in label):
        return None
    locator = record.get("locator") or {}
    span = locator.get("spine_index")
    if type(span) is not int or span < 1:
        raise GraphError("indexed block locator missing spine index")
    # Include the source unit so two sections bearing identical headings are
    # not treated as a global semantic equivalence.
    return "s:" + _fingerprint([doc_id, version_id, span, label])


class Builder:
    def __init__(self, conn, lexicon, budgets):
        self.conn = conn
        self.lexicon = lexicon
        self.budgets = budgets
        self.node_count = 0
        self.edge_count = 0
        self.blocks = 0
        self.entity_counts = {}
        self.section_counts = {}
        self.excluded_entities = set()
        self.excluded_sections = set()
        self.prev = None
        self.stale_documents = 0

    def node(self, id_, kind, doc_id=None, version_id=None, block_id=None, entity_id=None):
        cur = self.conn.execute("INSERT OR IGNORE INTO nodes VALUES(?,?,?,?,?,?)",
                                (id_, kind, doc_id, version_id, block_id, entity_id))
        self.node_count += cur.rowcount
        if self.node_count > self.budgets["max_nodes"]:
            raise GraphError("node budget exceeded; build aborted, old graph preserved")

    def edge_pair(self, left, right, forward, reverse):
        if self.edge_count + 2 > self.budgets["max_edges"]:
            raise GraphError("edge budget exceeded; build aborted, old graph preserved")
        self.conn.executemany("INSERT INTO edges(src,type,dst) VALUES(?,?,?)",
                              ((left, forward, right), (right, reverse, left)))
        self.edge_count += 2

    def drop_hub(self, node_id, degree):
        self.conn.execute("DELETE FROM nodes WHERE id=?", (node_id,))
        self.node_count -= 1
        self.edge_count -= 2 * degree

    def add_block(self, row):
        if self.blocks >= self.budgets["max_blocks"]:
            raise GraphError("block budget exceeded; build aborted, old graph preserved")
        doc_id, version_id, block_id = row["doc_id"], row["version_id"], row["block_id"]
        record = json.loads(row["block_json"])
        locator = record.get("locator") or {}
        if (not books.DIGEST_RE.fullmatch(block_id) or not books.DIGEST_RE.fullmatch(doc_id)
                or not books.DIGEST_RE.fullmatch(version_id)
                or locator.get("source_sha256") != row["source_sha256"]
                or locator.get("parser_version") != row["parser_version"]
                or type(locator.get("spine_index")) is not int or locator["spine_index"] < 1
                or type(locator.get("block_index")) is not int or locator["block_index"] < 1):
            raise GraphError("invalid Books block identity or locator; rebuild source index")
        node_id = _block_node(block_id)
        self.node(node_id, "block", doc_id, version_id, block_id)
        self.blocks += 1
        if self.prev is not None and self.prev[:2] == (doc_id, version_id):
            self.edge_pair(self.prev[2], node_id, "next", "prev")
        self.prev = (doc_id, version_id, node_id)
        section = _section_node(doc_id, version_id, record)
        if section is not None and section not in self.excluded_sections:
            count = self.section_counts.get(section, 0)
            if count >= self.budgets["max_section_degree"]:
                self.drop_hub(section, count)
                del self.section_counts[section]
                self.excluded_sections.add(section)
            else:
                if count == 0:
                    self.node(section, "section", doc_id, version_id)
                self.edge_pair(node_id, section, "member_of", "section_contains")
                self.section_counts[section] = count + 1
        # Literal mention matching only. No edge between two entity nodes,
        # even if both occur in the same block.
        for eid in self.lexicon.mentions(row["text"], self.budgets["max_mentions_per_block"]):
            if eid in self.excluded_entities:
                continue
            count = self.entity_counts.get(eid, 0)
            entity = "e:" + eid
            if count >= self.budgets["max_entity_degree"]:
                self.drop_hub(entity, count)
                del self.entity_counts[eid]
                self.excluded_entities.add(eid)
                continue
            if count == 0:
                self.node(entity, "entity", entity_id=eid)
            self.edge_pair(node_id, entity, "mentions", "mentioned_by")
            self.entity_counts[eid] = count + 1

    def stats(self):
        return {"blocks": self.blocks, "nodes": self.node_count, "edges": self.edge_count,
                "entity_nodes": len(self.entity_counts), "section_nodes": len(self.section_counts),
                "excluded_entity_hubs": sorted(self.excluded_entities),
                "excluded_section_hubs": len(self.excluded_sections),
                "stale_documents_skipped": self.stale_documents}


def build(c, graph_path, lexicon_path, *, max_blocks=DEFAULT_MAX_BLOCKS,
          max_edges=DEFAULT_MAX_EDGES, max_entity_degree=DEFAULT_ENTITY_DEGREE,
          max_section_degree=DEFAULT_SECTION_DEGREE,
          max_mentions_per_block=DEFAULT_MENTIONS_PER_BLOCK):
    """Bounded rebuild from one fixed Books snapshot; publish via atomic replace."""
    budgets = {
        "max_blocks": _bound(max_blocks, 1, MAX_BLOCK_LIMIT, "max_blocks"),
        "max_edges": _bound(max_edges, 1, MAX_EDGE_LIMIT, "max_edges"),
        "max_entity_degree": _bound(max_entity_degree, 1, MAX_ENTITY_DEGREE, "max_entity_degree"),
        "max_section_degree": _bound(max_section_degree, 1, MAX_SECTION_DEGREE, "max_section_degree"),
        "max_mentions_per_block": _bound(max_mentions_per_block, 1, MAX_MENTIONS_PER_BLOCK, "max_mentions_per_block"),
    }
    budgets["max_nodes"] = 2 * budgets["max_blocks"] + MAX_ENTITIES
    p = _check_graph_path(c, graph_path)
    _validate_existing_target(c, p)
    lexicon = load_lexicon(lexicon_path, c.collection_id)
    fd, temp = tempfile.mkstemp(prefix=".books-graph-", suffix=".sqlite3", dir=p.parent)
    os.close(fd)
    tmp = Path(temp)
    out = None
    try:
        before = _source_file_identity(c)
        with books.connect(c) as original:
            identity = _source_snapshot(c, original)
            if identity["file_identity"] != before:
                raise GraphError("Books database replaced before snapshot opened")
            # Count before sorting/streaming so a huge source fails early.
            count = original.execute("SELECT count(*) FROM blocks").fetchone()[0]
            if count > budgets["max_blocks"]:
                raise GraphError("source index exceeds graph block budget; old graph preserved")
            out = sqlite3.connect(tmp, isolation_level=None)
            out.execute("PRAGMA foreign_keys=ON")
            out.execute("PRAGMA journal_mode=DELETE")
            out.execute("BEGIN IMMEDIATE")
            for statement in SCHEMA:
                out.execute(statement)
            builder = Builder(out, lexicon, budgets)
            rows = original.execute(f"""SELECT {BLOCK_FIELDS}
                 FROM blocks b JOIN documents d ON d.doc_id=b.doc_id AND d.version_id=b.version_id
                 ORDER BY b.doc_id, CAST(json_extract(b.record_json,'$.locator.spine_index') AS INTEGER),
                 CAST(json_extract(b.record_json,'$.locator.block_index') AS INTEGER), b.block_id""")
            last_doc_key = None
            current_is_fresh = False
            for row in rows:
                doc_key = row["doc_id"], row["version_id"]
                if doc_key != last_doc_key:
                    current_is_fresh = books._source_status(c, row) == "stat_match_unverified"
                    if not current_is_fresh:
                        builder.stale_documents += 1
                    last_doc_key = doc_key
                if current_is_fresh:
                    builder.add_block(row)
            stats = builder.stats()
            result = {"kind": "pdf-rag-books-graph", "schema_version": SCHEMA_VERSION,
                      "source": identity, "lexicon_fingerprint": lexicon.fingerprint,
                      "budgets": budgets, "stats": stats}
            out.executemany("INSERT INTO metadata(key,value) VALUES (?,?)",
                            ((key, _canonical(value)) for key, value in result.items()))
            out.commit()
            if out.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                raise GraphError("sidecar integrity check failed")
            out.close()
            out = None
            if _source_snapshot(c, original) != identity:
                raise GraphError("Books snapshot changed while building graph")
            _check_graph_path(c, p)
            _validate_existing_target(c, p)
            # Same filesystem atomic file replacement; keep old graph if anything
            # above failed. No aux WAL files are used/published.
            fs_compat.replace(tmp, p)
            return result
    except (sqlite3.DatabaseError, OSError, ValueError, TypeError) as exc:
        raise GraphError(f"graph build failed: {exc}") from exc
    finally:
        if out is not None:
            out.close()
        tmp.unlink(missing_ok=True)


def _hydrate(c, conn, block_id, scope_sql, scope_args):
    row = conn.execute(f"""SELECT {BLOCK_FIELDS} FROM blocks b
          JOIN documents d ON d.doc_id=b.doc_id AND d.version_id=b.version_id
          WHERE b.block_id=? {scope_sql}""", (block_id, *scope_args)).fetchone()
    if row is None or books._source_status(c, row) != "stat_match_unverified":
        return None
    record = json.loads(row["block_json"])
    doc = books._display_doc(c, row)
    if doc["source_status"] != "stat_match_unverified":
        return None
    return {**doc, "block_id": block_id,
            "locator": record["locator"], "heading_path": record.get("heading_path", []),
            "text": row["text"], "bm25": None}


def _neighbors(conn, node_id, limit):
    # For deterministic traversal order use edge family, then stable ID.
    return conn.execute("""SELECT e.type,n.id,n.kind,n.block_id,n.doc_id,n.version_id,n.entity_id
             FROM edges e JOIN nodes n ON n.id=e.dst WHERE e.src=?
             ORDER BY CASE e.type WHEN 'next' THEN 0 WHEN 'prev' THEN 1 WHEN 'mentions' THEN 2
                 WHEN 'member_of' THEN 3 WHEN 'mentioned_by' THEN 4 ELSE 5 END, n.id
             LIMIT ?""", (node_id, limit)).fetchall()


def _consistent_edge(src, dst):
    kind_pair = (src["kind"], dst["kind"])
    expected = {
        "next": ("block", "block"), "prev": ("block", "block"),
        "mentions": ("block", "entity"), "mentioned_by": ("entity", "block"),
        "member_of": ("block", "section"), "section_contains": ("section", "block"),
    }
    if expected.get(dst["type"]) != kind_pair:
        return False
    if dst["type"] in ("next", "prev", "member_of", "section_contains"):
        return (src["doc_id"], src["version_id"]) == (dst["doc_id"], dst["version_id"])
    return True


def _edge_trace(src, neighbor):
    d = {"src": src, "type": neighbor["type"], "dst": neighbor["id"]}
    if neighbor["entity_id"]:
        d["entity_id"] = neighbor["entity_id"]
    return d


def search(c, graph_path, query, *, graph=True, fill_only=False, top_k=None, max_per_doc=None, match="all",
           max_hops=2, fanout=DEFAULT_FANOUT, max_visits=DEFAULT_VISITS, seeds=DEFAULT_SEEDS, **scope):
    """Compare fixed-K lexical baseline and limited graph expansion.

    Graph off returns exactly the underlying Books result. Graph on keeps at
    least 60% (rounded up) of top_k lexical hits when available and never expands an empty
    baseline. With explicit fill_only, all baseline ranks are protected and only
    vacant top_k slots are eligible for expansion. Every candidate block is re-resolved in the same source scope.
    """
    if type(graph) is not bool:
        raise GraphError("graph flag must be boolean")
    if not graph:
        return books.search(c, query, top_k=top_k, max_per_doc=max_per_doc, match=match, **scope)
    if type(fill_only) is not bool:
        raise GraphError("fill_only flag must be boolean")
    max_hops = _bound(max_hops, 1, MAX_HOPS, "max_hops")
    fanout = _bound(fanout, 1, MAX_FANOUT, "fanout")
    max_visits = _bound(max_visits, 1, MAX_VISITS, "max_visits")
    seeds = _bound(seeds, 1, MAX_SEEDS, "seeds")
    k = c.top_k if top_k is None else _bound(top_k, 1, books.MAX_QUERY_HITS, "top_k")
    per_doc = c.max_per_doc if max_per_doc is None else _bound(max_per_doc, 1, books.MAX_QUERY_HITS, "max_per_doc")
    p = _check_graph_path(c, graph_path)
    if not p.is_file():
        raise GraphError("graph not built; run build explicitly")
    filters, args = books._scope(c, **scope)
    scope_sql = " AND " + " AND ".join(filters) if filters else ""
    before = _source_file_identity(c)
    with books.connect(c) as original, _read_graph(p) as g:
        identity = _source_snapshot(c, original)
        if identity["file_identity"] != before:
            raise GraphError("STALE_GRAPH: Books database replaced before snapshot opened")
        try:
            graph_meta = _graph_metadata(g)
        except (ValueError, TypeError) as exc:
            raise GraphError("invalid graph metadata") from exc
        if graph_meta["source"] != identity:
            raise GraphError("STALE_GRAPH: Books collection/contract/database/generation changed; rebuild graph")
        baseline = books.search(c, query, top_k=top_k, max_per_doc=max_per_doc, match=match, **scope)
        if baseline["generation"] != identity["generation"] or _source_snapshot(c, original) != identity:
            raise GraphError("STALE_GRAPH: Books snapshot changed during query")
        rows = baseline["results"]
        mandatory = len(rows) if fill_only else min(len(rows), (3 * k + 4) // 5)
        diagnostics = {"enabled": True, "lexicon_fingerprint": graph_meta["lexicon_fingerprint"],
                       "generation": identity["generation"], "baseline_count": len(rows),
                       "protected_baseline_count": mandatory, "seed_count": 0,
                       "visited": 0, "expanded": 0, "traversal_budget_exhausted": False,
                       "max_hops": max_hops, "fanout": fanout, "max_visits": max_visits}
        if fill_only:
            diagnostics["fill_only"] = True
        # An empty baseline cannot trigger expansion. A full-K protected prefix
        # returns without traversing the graph, after source/sidecar validation.
        if not rows or k == mandatory:
            return {**baseline, "graph": diagnostics}
        candidates = {}
        hydrate_cache = {}
        baseline_ids = {row["block_id"] for row in rows}
        query_tokens = set(books._profile_tokens(query,c.lexicon,query=True))
        visited = 0
        for seed in rows[:seeds]:
            start = _block_node(seed["block_id"])
            node = g.execute("SELECT * FROM nodes WHERE id=? AND kind='block'", (start,)).fetchone()
            if node is None or (node["doc_id"], node["version_id"]) != (seed["doc_id"],seed["version_id"]):
                continue
            diagnostics["seed_count"] += 1
            queue = deque([(node, ())])
            seen = {start}
            while queue and visited < max_visits:
                current_node, path = queue.popleft()
                current = current_node["id"]
                if len(path) >= max_hops:
                    continue
                for nxt in _neighbors(g, current, fanout):
                    if visited >= max_visits:
                        break
                    nid = nxt["id"]
                    if not _consistent_edge(current_node, nxt):
                        raise GraphError("invalid sidecar edge; rebuild graph")
                    if nid in seen:
                        continue
                    seen.add(nid)
                    visited += 1
                    trace = path + (_edge_trace(current, nxt),)
                    if nxt["kind"] == "block":
                        block_id = nxt["block_id"]
                        if block_id not in hydrate_cache:
                            hydrate_cache[block_id] = _hydrate(c, original, block_id, scope_sql, args)
                        hit = hydrate_cache[block_id]
                        # Explicit scope and source freshness precede traversal
                        # through a block, not just final output filtering.
                        if (hit is None or hit["doc_id"] != nxt["doc_id"] or
                                hit["version_id"] != nxt["version_id"]):
                            continue
                        if block_id not in baseline_ids:
                            overlap = len(query_tokens.intersection(books._profile_tokens(hit["text"],c.lexicon)))
                            path_priority = tuple(EDGE_TYPES.index(edge["type"]) for edge in trace)
                            order = (-overlap, len(trace), seed["rank"], path_priority, block_id)
                            old = candidates.get(block_id)
                            if old is None or order < old[0]:
                                candidates[block_id] = (order, hit, {
                                    "seed_block_id": seed["block_id"], "seed_rank": seed["rank"],
                                    "hops": len(trace), "token_overlap": overlap,
                                    "edges": list(trace), "retrieval_only": True, "meaning": "local index structure/literal mention only; not factual relation"})
                    elif nxt["kind"] not in ("entity", "section"):
                        raise GraphError("graph has invalid node kind")
                    if len(trace) < max_hops:
                        queue.append((nxt, trace))
            if visited >= max_visits:
                diagnostics["traversal_budget_exhausted"] = True
                break
        diagnostics["visited"] = visited
        output = [dict(row) for row in rows[:mandatory]]
        count_per_doc = {}
        chosen = set()
        for row in output:
            count_per_doc[row["doc_id"]] = count_per_doc.get(row["doc_id"], 0) + 1
            chosen.add(row["block_id"])
        for _, hit, trace in sorted(candidates.values(), key=lambda item: item[0]):
            if len(output) >= k:
                break
            if count_per_doc.get(hit["doc_id"], 0) >= per_doc:
                continue
            # Recheck status before returning indexed text even if hydrated
            # earlier. Citation verification is still books.read_block.
            h = _hydrate(c, original, hit["block_id"], scope_sql, args)
            if h is None:
                continue
            output.append({**h, "graph_trace": trace})
            chosen.add(h["block_id"])
            count_per_doc[h["doc_id"]] = count_per_doc.get(h["doc_id"], 0) + 1
            diagnostics["expanded"] += 1
        for row in rows[mandatory:]:
            if len(output) >= k:
                break
            if row["block_id"] in chosen or count_per_doc.get(row["doc_id"], 0) >= per_doc:
                continue
            output.append(dict(row))
            chosen.add(row["block_id"])
            count_per_doc[row["doc_id"]] = count_per_doc.get(row["doc_id"], 0) + 1
        for rank, row in enumerate(output, 1):
            row["rank"] = rank
        if _source_snapshot(c, original) != identity:
            raise GraphError("STALE_GRAPH: Books snapshot changed during expansion")
        return {**baseline, "results": output, "graph": diagnostics}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--registry", required=True)
    parser.add_argument("--collection", required=True)
    parser.add_argument("--graph-path", help="absolute dedicated sidecar SQLite path")
    subs = parser.add_subparsers(dest="command", required=True)
    b = subs.add_parser("build")
    b.add_argument("--lexicon", required=True)
    b.add_argument("--max-blocks", type=int, default=DEFAULT_MAX_BLOCKS)
    b.add_argument("--max-edges", type=int, default=DEFAULT_MAX_EDGES)
    b.add_argument("--max-entity-degree", type=int, default=DEFAULT_ENTITY_DEGREE)
    b.add_argument("--max-section-degree", type=int, default=DEFAULT_SECTION_DEGREE)
    b.add_argument("--max-mentions-per-block", type=int, default=DEFAULT_MENTIONS_PER_BLOCK)
    q = subs.add_parser("search")
    q.add_argument("query")
    q.add_argument("--graph", choices=("on","off"), default="off")
    q.add_argument("--fill-only", action="store_true", help="only fill vacant top-k slots; never replace baseline hits")
    q.add_argument("--top-k", type=int)
    q.add_argument("--max-per-doc", type=int)
    q.add_argument("--match", choices=("all","any","natural"), default="all")
    q.add_argument("--max-hops", type=int, default=2)
    q.add_argument("--fanout", type=int, default=DEFAULT_FANOUT)
    q.add_argument("--max-visits", type=int, default=DEFAULT_VISITS)
    q.add_argument("--seeds", type=int, default=DEFAULT_SEEDS)
    books._scope_args(q)
    args = parser.parse_args(argv)
    try:
        c = books.load_collection(args.registry, args.collection)
        if args.command == "build":
            result = build(c, args.graph_path, args.lexicon, max_blocks=args.max_blocks,
                           max_edges=args.max_edges, max_entity_degree=args.max_entity_degree,
                           max_section_degree=args.max_section_degree,
                           max_mentions_per_block=args.max_mentions_per_block)
        else:
            result = search(c, args.graph_path, args.query, graph=args.graph == "on",
                            fill_only=args.fill_only, top_k=args.top_k, max_per_doc=args.max_per_doc, match=args.match,
                            max_hops=args.max_hops, fanout=args.fanout, max_visits=args.max_visits,
                            seeds=args.seeds, **books._selected_scope(args))
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except (books.BooksError, OSError) as exc:
        print(json.dumps({"error": str(exc)}, ensure_ascii=False), file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
