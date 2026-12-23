"""Opt-in, local literal quantity evidence on an existing Books index.

No implicit query parsing, no model, no claims that a source measurement is
true or that an unsupported quantity is absent.
"""
from __future__ import annotations

import argparse
from collections import Counter
from decimal import Decimal, InvalidOperation, localcontext
import json
import re
import sys

from . import books
from .books_sidecar import SidecarError, build_sidecar, read_sidecar, iter_current_blocks, hydrate

KIND = "quantity"
SCHEMA_VERSION = 1
DEFAULT_MAX_BLOCKS = 50_000
MAX_BLOCKS = 200_000
MAX_MENTIONS = 1_000_000
MAX_PER_CONCEPT = 64
DEFAULT_POOL = 50
NUMBER = r"[+−-]?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:[eE][+−-]?[0-9]+)?"
UNITS = {}


def _register(dimension, entries):
    for symbol, factor in entries.items():
        UNITS[symbol] = dimension, Decimal(factor)


_register("voltage", {"V":"1","mV":".001","kV":"1000","MV":"1000000","µV":".000001","μV":".000001"})
_register("current", {"A":"1","mA":".001","µA":".000001","μA":".000001","kA":"1000","nA":".000000001"})
_register("power", {"W":"1","mW":".001","kW":"1000","MW":"1000000","µW":".000001","μW":".000001"})
_register("length", {"m":"1","mm":".001","cm":".01","km":"1000","µm":".000001","μm":".000001","nm":".000000001"})
_register("mass", {"kg":"1","g":".001","mg":".000001"})
_register("time", {"s":"1","ms":".001","µs":".000001","μs":".000001","min":"60","h":"3600","ns":".000000001"})
_register("frequency", {"Hz":"1","kHz":"1000","MHz":"1000000","GHz":"1000000000","mHz":".001"})
_register("resistance", {"Ω":"1","Ω":"1","kΩ":"1000","kΩ":"1000","MΩ":"1000000","MΩ":"1000000"})
_register("pressure", {"Pa":"1","kPa":"1000","MPa":"1000000","µPa":".000001","μPa":".000001"})
_register("temperature", {"K":"1"})  # no Celsius / difference ambiguity
_register("speed", {"m/s":"1","km/s":"1000"})
SI_UNITS = {name:symbol for symbol,(name,factor) in UNITS.items() if factor==1}
CONCEPTS = {name:(name,) for name in sorted({v[0] for v in UNITS.values()})}
SI_UNITS["resistance"]="Ω"
CONCEPTS["voltage"] = ("voltage","potential difference")
CONCEPTS["speed"] = ("speed","velocity")
PATTERNS = {}
for concept, aliases in CONCEPTS.items():
    names = "|".join(re.escape(x) for x in sorted(aliases,key=lambda x:(-len(x),x)))
    term = rf"(?<![\w-])(?i:{names})(?![\w-])"
    units = "|".join(re.escape(x) for x in sorted(UNITS,key=lambda x:(-len(x),x)) if UNITS[x][0]==concept)
    # Explicit English concept grammar; neither nearest number nor arbitrary
    # table cells are linked to a concept. Units retain their exact symbol case.
    statement = (rf"{term}\s*(?:[:=]|(?i:is|was|of)\s+)\s*(?P<from_word>(?i:from)\s+)?(?P<lo>{NUMBER})"
                 rf"(?:\s*(?:–|—|-|(?i:to))\s*(?P<hi>{NUMBER}))?\s*(?P<unit>{units})(?![\wµμΩΩ°/·^])")
    PATTERNS[concept] = re.compile(term), re.compile(statement)

# Conservative local clause exclusions: don't assert a condition, negation,
# approximate, nominal, typical or theoretical value is an actual constraint.
# Include common abbreviated qualifiers (max./min./typ./nom./approx.) so a
# "12 V max." table cell is not reported as an exact literal constraint.
_BOUNDARY = re.compile(r"[;!?\r\n]|\.(?=\s|$)")
_QUALIFIER = re.compile(r"\b(?:not|never|no|except|approximately|approx|about|roughly|around|wrong|"
                        r"if|when|unless|provided|assuming|suppose|hypothetical|"
                        r"typical|typ|nominal|nom|rated|maximum|max|minimum|min|at\s+least|at\s+most|"
                        r"may|might|could|would|should|under\s+conditions)\b",re.I)
_PRE_CONDITION = re.compile(r"\b(?:at|under|with|for|during)\s+(?:(?:an?|the)\s+)?$",re.I)
_ABBREV_END = re.compile(r"\b(?:max|min|typ|nom|approx)$",re.I)
_TAIL = re.compile(r"\s*(?:[-–—±×*/+^·]|\(|\[|(?i:to\b|and\s+\d|or\s+\d|per\b|at\b|under\b|"
                   r"if\b|when\b|unless\b|during\b|for\b|rms\b|peak\b))")


class QuantityError(books.BooksError):
    """Invalid quantity contract or unsafe/stale evidence."""


def _integer(value, lo, hi, name):
    if type(value) is not int or not lo <= value <= hi:
        raise QuantityError(f"{name} must be an integer in [{lo}, {hi}]")
    return value


def _number(value):
    if isinstance(value,Decimal):
        raw = str(value)
    elif isinstance(value,str):
        raw = value
    else:
        raise QuantityError("number must be Decimal or a decimal string (not binary float)")
    if len(raw)>64 or re.fullmatch(NUMBER,raw) is None:
        raise QuantityError("invalid decimal number")
    try:
        n = Decimal(raw.replace("−","-"))
    except InvalidOperation as exc:
        raise QuantityError("invalid decimal number") from exc
    if not n.is_finite() or abs(n.adjusted())>100 or len(n.as_tuple().digits)>40:
        raise QuantityError("number outside supported exact-decimal bounds")
    return n


def normalize(value, unit, concept):
    if not isinstance(unit,str) or unit not in UNITS or UNITS[unit][0]!=concept:
        raise QuantityError("unknown or incompatible exact-case unit")
    with localcontext() as ctx:
        ctx.prec = 90
        return _number(value)*UNITS[unit][1]


def validate_request(request):
    if request is None:
        return None
    if (not isinstance(request,dict) or set(request)-{"concept","op","value","unit","upper"}
            or not {"concept","op","value","unit"}<=set(request)):
        raise QuantityError("quantity request requires concept, op, value and unit")
    concept, op = request["concept"],request["op"]
    if not isinstance(concept,str) or concept not in CONCEPTS or op not in ("eq","lt","le","gt","ge","between"):
        raise QuantityError("unsupported concept or operator")
    value = normalize(request["value"],request["unit"],concept)
    upper = normalize(request["upper"],request["unit"],concept) if op=="between" and "upper" in request else None
    if (op=="between" and (upper is None or value>upper)) or (op!="between" and "upper" in request):
        raise QuantityError("invalid inclusive range")
    return concept,op,value,upper


def _clause(text,start,end):
    left = text[max(0,start-160):start]
    right = text[end:end+160]
    # Period boundaries do not split decimals such as 1.5 V.
    parts = _BOUNDARY.split(left)
    before = parts[-1]
    if len(parts) > 1 and _ABBREV_END.search(parts[-2]):
        # "Max. voltage: 12 V": the period after an abbreviation is not a
        # sentence boundary; keep its qualifier in the same clause.
        before = parts[-2] + "." + before
    after = _BOUNDARY.split(right,maxsplit=1)[0]
    return before,after


def extract_mentions(text,concept):
    terms,pattern = PATTERNS[concept]
    found,covered = [],set()
    truncated = False
    for match in pattern.finditer(text):
        before,after = _clause(text,match.start(),match.end())
        if (_QUALIFIER.search(before) or _QUALIFIER.search(after)
                or _PRE_CONDITION.search(before) or _TAIL.match(after)):
            continue
        try:
            lo = normalize(match["lo"],match["unit"],concept)
            hi = normalize(match["hi"],match["unit"],concept) if match["hi"] else lo
        except QuantityError:
            continue
        if lo>hi or (match["from_word"] and not match["hi"]):
            continue
        if len(found)>=MAX_PER_CONCEPT:
            truncated=True
            break
        found.append((str(lo),str(hi),match.start(),match.end()))
        covered.add(match.start())
    # This is only literal coverage within our grammar; never proof that the
    # block contains no other semantically equivalent or implicit quantity.
    complete = bool(found) and not truncated and all(m.start() in covered for m in terms.finditer(text))
    return found,complete


def satisfies(lo,hi,op,value,upper):
    if op=="eq": return lo==hi==value
    if op=="lt": return hi<value
    if op=="le": return hi<=value
    if op=="gt": return lo>value
    if op=="ge": return lo>=value
    return value<=lo<=hi<=upper


def build(c,path,*,max_blocks=DEFAULT_MAX_BLOCKS,max_mentions=MAX_MENTIONS):
    max_blocks = _integer(max_blocks,1,MAX_BLOCKS,"max_blocks")
    max_mentions = _integer(max_mentions,1,MAX_MENTIONS,"max_mentions")
    stats=Counter({"blocks":0,"mentions":0,"complete_concept_blocks":0})
    with build_sidecar(c,path,kind=KIND,schema_version=SCHEMA_VERSION) as (original,out,identity):
        out.execute("""CREATE TABLE mentions (
            block_id TEXT NOT NULL, version_id TEXT NOT NULL, concept TEXT NOT NULL,
            lo TEXT NOT NULL, hi TEXT NOT NULL, start INT NOT NULL, end INT NOT NULL,
            complete INT NOT NULL CHECK(complete IN (0,1)),
            PRIMARY KEY(block_id,version_id,concept,start,end)) WITHOUT ROWID""")
        for row in iter_current_blocks(c,original,max_blocks=max_blocks):
            stats["blocks"]+=1
            for concept in CONCEPTS:
                matches,complete=extract_mentions(row["text"],concept)
                if stats["mentions"]+len(matches)>max_mentions:
                    raise QuantityError("quantity mention budget exceeded; old sidecar preserved")
                for lo,hi,start,end in matches:
                    out.execute("INSERT INTO mentions VALUES(?,?,?,?,?,?,?,?)",
                                (row["block_id"],row["version_id"],concept,lo,hi,start,end,int(complete)))
                stats["mentions"]+=len(matches)
                stats["complete_concept_blocks"]+=int(complete)
    return {"kind":KIND,"schema_version":SCHEMA_VERSION,"source":identity,
            "stats":dict(stats),"budgets":{"max_blocks":max_blocks,"max_mentions":max_mentions}}


def _classify(side,hit,request):
    concept,op,value,upper=request
    rows=side.execute("SELECT lo,hi,start,end,complete FROM mentions WHERE block_id=? AND version_id=? AND concept=? ORDER BY start LIMIT ?",
                      (hit["block_id"],hit["version_id"],concept,MAX_PER_CONCEPT+1)).fetchall()
    # Re-extract current indexed text so the sidecar cannot silently present a
    # false offset/magnitude from an inconsistent row, even if DB edited.
    actual,complete=extract_mentions(hit["text"],concept)
    expected=[(*r,int(complete)) for r in actual]
    if [tuple(r) for r in rows]!=expected:
        raise QuantityError("quantity sidecar evidence differs from current indexed text; rebuild")
    matching=[{"concept":concept,"lo_si":lo,"hi_si":hi,"unit_si":SI_UNITS[concept],"start":a,"end":b,
               "literal":hit["text"][a:b]} for lo,hi,a,b in actual if satisfies(Decimal(lo),Decimal(hi),op,value,upper)]
    if matching:
        return "match",matching
    return ("mismatch",[]) if actual and complete else ("unknown",[])


def search(c,path,query,request=None,*,top_k=None,max_per_doc=None,pool=None,match="all",verify_original=False,**scope):
    typed=validate_request(request)
    if typed is None:
        return books.search(c,query,top_k=top_k,max_per_doc=max_per_doc,match=match,**scope)
    if type(verify_original) is not bool:
        raise QuantityError("verify_original must be boolean")
    k=c.top_k if top_k is None else _integer(top_k,1,books.MAX_QUERY_HITS,"top_k")
    per_doc=c.max_per_doc if max_per_doc is None else _integer(max_per_doc,1,books.MAX_QUERY_HITS,"max_per_doc")
    upper_pool=min(c.candidate_pool,books.MAX_QUERY_HITS)
    if k>upper_pool:
        raise QuantityError("top_k exceeds collection candidate budget")
    pool=min(DEFAULT_POOL,upper_pool) if pool is None else _integer(pool,k,upper_pool,"pool")
    with read_sidecar(c,path,kind=KIND,schema_version=SCHEMA_VERSION) as (original,side,identity):
        base=books.search(c,query,top_k=pool,max_per_doc=pool,match=match,**scope)
        if base["generation"]!=identity["generation"]:
            raise QuantityError("STALE_SIDECAR: Books snapshot changed")
        matching,unknown=[],[]
        diagnostics=Counter()
        for lexical_hit in base["results"]:
            hit=hydrate(c,original,lexical_hit["block_id"],scope=scope,expected_version=lexical_hit["version_id"])
            if hit is None:
                diagnostics["stale_skipped"]+=1
                continue
            status,evidence=_classify(side,hit,typed)
            diagnostics[status]+=1
            tagged={**hit,"lexical_rank":lexical_hit["rank"],"bm25":lexical_hit["bm25"]}
            if status=="match":
                matching.append((tagged,evidence))
            elif status=="unknown":
                unknown.append({**tagged,"quantity_status":"unknown"})
        return _rank_results(c,original,scope,base,identity,typed,matching,unknown,diagnostics,k,per_doc,pool,verify_original)


def _rank_results(c,original,scope,base,identity,typed,matching,unknown,diagnostics,k,per_doc,pool,verify_original):
    matches,unverified=[],[]
    doc_counts=Counter()
    for hit,evidence in matching:
        if len(matches)>=k:
            break
        if doc_counts[hit["doc_id"]]>=per_doc:
            continue
        current=hydrate(c,original,hit["block_id"],scope=scope,expected_version=hit["version_id"])
        if current is None or current["text"]!=hit["text"]:
            diagnostics["stale_skipped"]+=1
            continue
        if verify_original:
            # Optional full source read verification, limited to candidate pool.
            try:
                verified=books.read_block(c,hit["doc_id"],hit["block_id"],expected_version=hit["version_id"])
            except books.BooksError:
                diagnostics["verification_skipped"]+=1
                continue
            if verified["text"]!=hit["text"] or verified["source_status"]!="locator_verified":
                diagnostics["verification_skipped"]+=1
                continue
            hit={**hit,"source_status":"locator_verified"}
        matches.append({**hit,"quantity_status":"literal_match",
                        "quantity_spans":evidence,"retrieval_only":True,"rank":len(matches)+1})
        doc_counts[hit["doc_id"]]+=1
    for hit in unknown:
        if len(matches)+len(unverified)>=k:
            break
        if doc_counts[hit["doc_id"]]>=per_doc:
            continue
        current=hydrate(c,original,hit["block_id"],scope=scope,expected_version=hit["version_id"])
        if current is None or current["text"]!=hit["text"]:
            diagnostics["stale_skipped"]+=1
            continue
        unverified.append({**hit,"rank":len(unverified)+1,"quantity_status":"unknown"})
        doc_counts[hit["doc_id"]]+=1
    concept,op,value,upper=typed
    return {"collection":c.collection_id,"generation":identity["generation"],"mode":"quantity",
            "match":base["match"],"quantity_request_si":{"concept":concept,"op":op,"value":str(value),
            "upper":str(upper) if upper is not None else None,"unit":SI_UNITS[concept]},"candidate_limit":pool,
            "matches":matches,"unknown":unverified,"match_count":len(matches),"unknown_count":len(unverified),
            "verified_original":verify_original,"diagnostics":dict(diagnostics),
            "skipped_sources":base["skipped_sources"],
            "note":"Literal indexed quantity mentions only, not factual/measurement guarantees; unknown is not constraint-satisfied. Read original before citing unless locator_verified."}


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__,allow_abbrev=False)
    parser.add_argument("--registry",required=True)
    parser.add_argument("--collection",required=True)
    parser.add_argument("--sidecar")
    commands=parser.add_subparsers(dest="command",required=True)
    b=commands.add_parser("build")
    b.add_argument("--max-blocks",type=int,default=DEFAULT_MAX_BLOCKS)
    b.add_argument("--max-mentions",type=int,default=MAX_MENTIONS)
    q=commands.add_parser("search")
    q.add_argument("query")
    q.add_argument("--concept")
    q.add_argument("--op")
    q.add_argument("--value")
    q.add_argument("--unit")
    q.add_argument("--upper")
    q.add_argument("--top-k",type=int)
    q.add_argument("--max-per-doc",type=int)
    q.add_argument("--pool",type=int)
    q.add_argument("--verify-original",action="store_true")
    q.add_argument("--match",choices=("all","any","natural"),default="all")
    books._scope_args(q)
    args=parser.parse_args(argv)
    try:
        c=books.load_collection(args.registry,args.collection)
        if args.command=="build":
            result=build(c,args.sidecar,max_blocks=args.max_blocks,max_mentions=args.max_mentions)
        else:
            fields={name:getattr(args,name) for name in ("concept","op","value","unit","upper") if getattr(args,name) is not None}
            result=search(c,args.sidecar,args.query,fields or None,top_k=args.top_k,max_per_doc=args.max_per_doc,
                          pool=args.pool,match=args.match,verify_original=args.verify_original,**books._selected_scope(args))
        print(json.dumps(result,ensure_ascii=False,indent=2))
        return 0
    except (books.BooksError,SidecarError,OSError) as exc:
        print(json.dumps({"error":str(exc)},ensure_ascii=False),file=sys.stderr)
        return 2


if __name__=="__main__":
    raise SystemExit(main())
