"""Opt-in read-only Books REST routes; no route accepts a native path."""
from typing import Annotated, Literal

from fastapi import APIRouter, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from . import collection_service as service

router = APIRouter(prefix="/api/collections", tags=["collections"])
Id = Annotated[str, Field(pattern=r"^[a-z][a-z0-9_-]{0,63}$")]
Digest = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]


class Scope(BaseModel):
    model_config = ConfigDict(extra="forbid")
    root_id: Id | None = None
    source: Id | None = None
    category: Annotated[list[str] | None, Field(max_length=64)] = None
    source_category: Annotated[list[str] | None, Field(max_length=64)] = None
    doc_id: Digest | None = None

    def scope(self):
        values = self.model_dump(include=set(Scope.model_fields))
        # A single empty query value explicitly selects unclassified.
        for key in ("category", "source_category"):
            if values[key] == [""]:
                values[key] = []
        return values


class ListParams(Scope):
    limit: Annotated[int, Field(ge=1, le=100)] = 30
    cursor: Annotated[str, Field(max_length=4096)] = ""


class SearchParams(Scope):
    query: Annotated[str, Field(min_length=1, max_length=1024)]
    mode: Literal["fts", "exact", "quantity", "graph"] = "fts"
    match: Literal["all", "any", "natural"] = "all"
    top_k: Annotated[int | None, Field(ge=1, le=50)] = None
    concept: Annotated[str | None, Field(max_length=40)] = None
    op: Literal["eq", "lt", "le", "gt", "ge", "between"] | None = None
    value: Annotated[str | None, Field(max_length=64)] = None
    unit: Annotated[str | None, Field(max_length=24)] = None
    upper: Annotated[str | None, Field(max_length=64)] = None

    def quantity(self):
        data = self.model_dump(include={"concept", "op", "value", "unit", "upper"}, exclude_none=True)
        return data or None


class ReadParams(BaseModel):
    model_config = ConfigDict(extra="forbid")
    doc_id: Digest
    block_id: Digest
    expected_version: Digest


class EmptyParams(BaseModel):
    model_config = ConfigDict(extra="forbid")


def _call(fn, *args, **kwargs):
    try:
        return JSONResponse(fn(*args, **kwargs), headers={"Cache-Control": "no-store"})
    except service.CollectionError as exc:
        return JSONResponse({"schema_version": 1, "error": {"code": exc.code, "message": str(exc)}},
                            status_code=exc.status, headers={"Cache-Control": "no-store"})


@router.get("")
def catalog(_params: Annotated[EmptyParams, Query()]):
    """List safe configured IDs/source previews without reading index data."""
    return _call(service.catalog)


@router.get("/{cid}/status")
def status(cid: Id, _params: Annotated[EmptyParams, Query()]):
    """Read-only status of one operator-registered independent Books index."""
    return _call(service.status, cid)


@router.get("/{cid}/documents")
def documents(cid: Id, params: Annotated[ListParams, Query()]):
    """Stable scoped document page; use next_cursor with unchanged scope."""
    return _call(service.documents, cid, limit=params.limit, cursor=params.cursor, **params.scope())


@router.get("/{cid}/search")
def search(cid: Id, params: Annotated[SearchParams, Query()]):
    """Local FTS; optional explicit configured sidecar queries; no model calls."""
    return _call(service.search, cid, query=params.query, match=params.match, top_k=params.top_k,
                 mode=params.mode, quantity=params.quantity(), **params.scope())


@router.get("/{cid}/read")
def read(cid: Id, params: Annotated[ReadParams, Query()]):
    """Verify original bytes/locator against document version and return exact block."""
    return _call(service.read, cid, **params.model_dump())
