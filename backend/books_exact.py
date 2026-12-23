"""Explicit, case-sensitive technical-identifier lookup for a Books collection.

No model, no network, no change to Books lexical search. The sidecar contains
feature postings and scoped document metadata, never a copy of the body text.
Its schema_version is also the normalization/extraction contract version.
"""
from __future__ import annotations

import argparse
from collections import Counter
import json
import re
import sys
import unicodedata

from . import books
from .books_sidecar import SidecarError, build_sidecar, read_sidecar, iter_current_blocks, hydrate

KIND = "exact"
SCHEMA_VERSION = 1
NORMALIZER = "nfc-ascii-width-guarded-exact-v1"
MAX_TOKEN_CHARS = 128
MAX_QUERY_CHARS = 512
DEFAULT_MAX_BLOCKS = 50_000
MAX_BLOCKS = 500_000
DEFAULT_MAX_POSTINGS = 500_000
MAX_POSTINGS = 2_000_000
DEFAULT_MAX_ATOMS_PER_BLOCK = 512
MAX_ATOMS_PER_BLOCK = 2048
DEFAULT_SCAN_LIMIT = 1000
MAX_SCAN_LIMIT = 5000

# Canonical NFC and only ASCII-width compatibility mapping. In particular,
# preserve SI case, decimal spelling, Greek mu vs micro-sign and hyphen type.
_WIDTH = str.maketrans({cp: cp - 0xFEE0 for cp in range(0xFF01, 0xFF5F)})
# A sign is retained when adjacent to digits. Preserve underscores at all
# positions, repeated internal delimiters and C++/C# versions. This is a
# deliberately conservative ASCII-centric grammar, not a scientific parser.
_ATOM = re.compile(r"(?:[+-](?=[0-9]))?[A-Za-z0-9µμ_]+"
                   r"(?:[./-]+[A-Za-z0-9µμ_]+)*"
                   r"(?:(?:\+\+|#)[A-Za-z0-9µμ_]*)?")
_HAS_LETTER = re.compile("[A-Za-zµμ]")
_HAS_DIGIT = re.compile("[0-9]")


def normalize(text: str) -> str:
    return unicodedata.normalize("NFC", text.translate(_WIDTH))


def _technical(atom: str) -> bool:
    return (1 <= len(atom) <= MAX_TOKEN_CHARS
            and any(ch.isalnum() for ch in atom)
            and (bool(_HAS_LETTER.search(atom) and _HAS_DIGIT.search(atom))
                 or any(p in atom for p in ("_", "-", ".", "/", "+", "#"))))


def _han(ch: str) -> bool:
    cp = ord(ch)
    return (0x3400 <= cp <= 0x4DBF or 0x4E00 <= cp <= 0x9FFF
            or 0xF900 <= cp <= 0xFAFF or 0x20000 <= cp <= 0x323AF)


def _bad_edge(ch: str) -> bool:
    # Do not pretend partial latin/ASCII tokens inside unsupported Greek,
    # Cyrillic, accented, signed, decorated or invisible-extended identifiers
    # are exact. Han prose may directly surround an embedded technical atom.
    if not ch:
        return False
    category = unicodedata.category(ch)
    return (ch in "_+/#-\u2212" or category in ("Pd", "Cf", "Mn", "Mc", "Me")
            or (ch.isalnum() and not _han(ch)))


def iter_atoms(text: str):
    """Yield eligible exact atoms with maximal boundaries and no aliases."""
    text = normalize(text)
    for m in _ATOM.finditer(text):
        atom = m.group()
        if not _technical(atom):
            continue
        before = text[m.start()-1] if m.start() else ""
        after = text[m.end()] if m.end() < len(text) else ""
        # A terminal sentence dot is allowed; an internal dot is consumed
        # by _ATOM. Avoid a numeric suffix after a preceding dot (e.g. .3V)
        # being treated as the separate atom 3V.
        if _bad_edge(before) or _bad_edge(after) or before == ".":
            continue
        yield atom


def query_atom(query: str) -> str:
    """Require one explicitly supported technical atom. Never fuzzy fallback."""
    if not isinstance(query, str) or not 1 <= len(query) <= MAX_QUERY_CHARS:
        raise SidecarError(f"exact query must have 1..{MAX_QUERY_CHARS} characters")
    atom = normalize(query).strip()
    if not _ATOM.fullmatch(atom) or not _technical(atom):
        raise SidecarError("exact search requires one supported technical atom; use Books search for ordinary/mixed queries")
    return atom


def build(c, path, *, max_blocks=DEFAULT_MAX_BLOCKS, max_postings=DEFAULT_MAX_POSTINGS,
          max_atoms_per_block=DEFAULT_MAX_ATOMS_PER_BLOCK):
    """Build a bounded sidecar atomically. A budget failure leaves old file intact."""
    books._int(max_blocks, 1, MAX_BLOCKS, "max_blocks")
    books._int(max_postings, 1, MAX_POSTINGS, "max_postings")
    books._int(max_atoms_per_block, 1, MAX_ATOMS_PER_BLOCK, "max_atoms_per_block")
    with build_sidecar(c, path, kind=KIND, schema_version=SCHEMA_VERSION) as (original, out, identity):
        # Small metadata copy only. Permits Books' scope predicate to run in
        # the posting query BEFORE LIMIT, avoiding global high-frequency
        # matches starving a selected document/root. Hydration checks scope
        # again using the original pinned Books snapshot.
        out.execute("""CREATE TABLE documents(
            doc_id TEXT PRIMARY KEY, version_id TEXT NOT NULL, root_id TEXT NOT NULL,
            file TEXT NOT NULL, source TEXT NOT NULL, category TEXT NOT NULL,
            source_category TEXT NOT NULL) WITHOUT ROWID""")
        out.execute("""CREATE TABLE postings(
            token TEXT NOT NULL COLLATE BINARY, frequency INTEGER NOT NULL CHECK(frequency>0),
            block_id TEXT NOT NULL, doc_id TEXT NOT NULL REFERENCES documents(doc_id),
            PRIMARY KEY(token, frequency DESC, block_id)) WITHOUT ROWID""")
        out.execute("""CREATE TABLE exact_profile(normalizer TEXT NOT NULL,
                    max_blocks INTEGER NOT NULL, max_postings INTEGER NOT NULL,
                    max_atoms_per_block INTEGER NOT NULL)""")
        out.execute("INSERT INTO exact_profile VALUES(?,?,?,?)",
                    (NORMALIZER, max_blocks, max_postings, max_atoms_per_block))
        all_blocks = original.execute("SELECT count(*) FROM blocks").fetchone()[0]
        fresh_blocks = indexed_blocks = postings = 0
        for row in iter_current_blocks(c, original, max_blocks=max_blocks):
            fresh_blocks += 1
            counts = Counter()
            for atom in iter_atoms(row["text"]):
                counts[atom] += 1
                if len(counts) > max_atoms_per_block:
                    raise SidecarError("exact atom budget exceeded for one block; rebuild with an explicit larger bound")
            if not counts:
                continue
            if postings + len(counts) > max_postings:
                raise SidecarError("exact posting budget exceeded; existing sidecar not replaced")
            out.execute("INSERT OR IGNORE INTO documents VALUES(?,?,?,?,?,?,?)",
                        tuple(row[k] for k in ("doc_id","version_id","root_id","file","source","category","source_category")))
            out.executemany("INSERT INTO postings VALUES(?,?,?,?)",
                            ((atom, n, row["block_id"], row["doc_id"]) for atom, n in counts.items()))
            indexed_blocks += 1
            postings += len(counts)
        if fresh_blocks != all_blocks:
            raise SidecarError("source index block/version mismatch; reindex before rebuilding exact sidecar")
        distinct = out.execute("SELECT count(DISTINCT token) FROM postings").fetchone()[0]
        documents = out.execute("SELECT count(*) FROM documents").fetchone()[0]
        result = {"collection":c.collection_id, "kind":KIND, "schema_version":SCHEMA_VERSION,
                  "generation":identity["generation"], "normalizer":NORMALIZER,
                  "stats":{"source_blocks":all_blocks, "fresh_blocks":fresh_blocks,
                           "stale_blocks_skipped":all_blocks-fresh_blocks, "indexed_blocks":indexed_blocks,
                           "documents":documents, "postings":postings, "distinct_atoms":distinct},
                  "budgets":{"max_blocks":max_blocks,"max_postings":max_postings,
                             "max_atoms_per_block":max_atoms_per_block}}
    return result


def search(c, path, query, *, top_k=None, max_per_doc=None, scan_limit=DEFAULT_SCAN_LIMIT, **scope):
    """Strict single-atom exact lookup, with original scope, version and source validation."""
    atom = query_atom(query)
    top_k = c.top_k if top_k is None else books._int(top_k,1,books.MAX_QUERY_HITS,"top_k")
    max_per_doc = c.max_per_doc if max_per_doc is None else books._int(max_per_doc,1,books.MAX_QUERY_HITS,"max_per_doc")
    scan_limit = books._int(scan_limit,1,MAX_SCAN_LIMIT,"scan_limit")
    cap = min(c.candidate_pool, scan_limit)
    if top_k > cap:
        raise SidecarError("top_k exceeds exact candidate/scan budget")
    clauses, args = books._scope(c, **scope)
    with read_sidecar(c, path, kind=KIND, schema_version=SCHEMA_VERSION) as (original, side, identity):
        profile = side.execute("SELECT normalizer FROM exact_profile LIMIT 2").fetchall()
        if len(profile) != 1 or profile[0][0] != NORMALIZER:
            raise SidecarError("exact normalizer profile mismatch; rebuild explicitly")
        sql = """SELECT p.frequency,p.block_id,p.doc_id,d.version_id FROM postings p
                 JOIN documents d ON d.doc_id=p.doc_id
                 WHERE p.token=?"""
        if clauses:
            sql += " AND " + " AND ".join(clauses)
        sql += " ORDER BY p.frequency DESC,p.block_id LIMIT ?"
        # Read one extra posting to distinguish an exhausted cap from a real
        # miss. LIMIT is on scoped postings, before original hydration;
        # stale entries or per-doc quotas can consume that bounded budget.
        rows = side.execute(sql,(atom,*args,cap+1))
        hits, counts, checked, skipped, truncated = [], {}, 0, 0, False
        for row in rows:
            if checked >= cap:
                truncated = True
                break
            checked += 1
            if counts.get(row["doc_id"],0) >= max_per_doc:
                continue
            doc = hydrate(c, original, row["block_id"], scope=scope, expected_version=row["version_id"])
            if doc is None:
                skipped += 1
                continue
            if doc["doc_id"] != row["doc_id"]:
                raise SidecarError("invalid exact posting document identity; rebuild explicitly")
            # Do not treat a corrupt/malicious posting as evidence. Recompute
            # actual feature from original text using exactly the same grammar.
            n = sum(x == atom for x in iter_atoms(doc["text"]))
            if not n or n != row["frequency"]:
                raise SidecarError("invalid exact posting feature/count; rebuild explicitly")
            hits.append({**doc, "rank":len(hits)+1, "exact_atom":atom, "exact_frequency":n})
            counts[row["doc_id"]] = counts.get(row["doc_id"],0)+1
            if len(hits) >= top_k:
                break
        result = {"collection":c.collection_id, "generation":identity["generation"],
                  "mode":"exact", "normalizer":NORMALIZER, "atom":atom, "candidate_limit":cap,
                  "scoped_postings_checked":checked, "skipped_unverified_or_stale":skipped,
                  "truncated":truncated, "results":hits,
                  "note":"Strict indexed literal atom; no fuzzy fallback. Verify original with Books read before citing."}
    return result


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__,allow_abbrev=False)
    parser.add_argument("--registry",required=True)
    parser.add_argument("--collection",required=True)
    parser.add_argument("--sidecar",required=True)
    subs = parser.add_subparsers(dest="command",required=True)
    b = subs.add_parser("build")
    b.add_argument("--max-blocks",type=int,default=DEFAULT_MAX_BLOCKS)
    b.add_argument("--max-postings",type=int,default=DEFAULT_MAX_POSTINGS)
    b.add_argument("--max-atoms-per-block",type=int,default=DEFAULT_MAX_ATOMS_PER_BLOCK)
    s = subs.add_parser("search")
    s.add_argument("query")
    s.add_argument("--top-k",type=int)
    s.add_argument("--max-per-doc",type=int)
    s.add_argument("--scan-limit",type=int,default=DEFAULT_SCAN_LIMIT)
    books._scope_args(s)
    args = parser.parse_args(argv)
    try:
        c = books.load_collection(args.registry,args.collection)
        if args.command == "build":
            result = build(c,args.sidecar,max_blocks=args.max_blocks,max_postings=args.max_postings,
                           max_atoms_per_block=args.max_atoms_per_block)
        else:
            result = search(c,args.sidecar,args.query,top_k=args.top_k,max_per_doc=args.max_per_doc,
                            scan_limit=args.scan_limit,**books._selected_scope(args))
        print(json.dumps(result,ensure_ascii=False,indent=2))
        return 0
    except (books.BooksError,OSError) as exc:
        print(json.dumps({"error":str(exc)},ensure_ascii=False),file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
