"""REST v2 与 provider 的 OpenAPI 响应约定。路由直接返回 Response，不二次序列化。"""
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from .archive_rules import Identifier
from .query_intent import Intent, Mode


class _Model(BaseModel):
    model_config = ConfigDict(extra="allow")


class _Response(_Model):
    schema_version: Literal[2]

    @field_validator('schema_version', mode='before')
    @classmethod
    def integer_version(cls, value):
        if type(value) is not int:
            raise ValueError('协议版本必须是整数')
        return value


class ApiWarning(_Model):
    code: str
    message: str


class ErrorDetail(_Model):
    code: str
    message: str
    details: dict[str, Any]


class ErrorResponse(_Response):
    error: ErrorDetail


class ManualError(ErrorResponse):
    detail: str  # 兼容使用 FastAPI detail 的旧版 Web。


MANUAL_ERRORS = {status: {"model": ManualError} for status in (400, 403, 404, 409, 413, 422, 500, 501, 502, 503)}


ERROR_RESPONSES = {
    status: {"model": ErrorResponse, "description": description}
    for status, description in {
        400: "请求参数无效或操作不可用",
        404: "找不到目标文件",
        409: "原件或索引版本已改变",
        500: "请求执行失败",
    }.items()
}
# 联网数据源限流时返回；details.retry_after 是建议等待的秒数。
UPSTREAM_ERRORS = {503: {"model": ErrorResponse, "description": "数据源限流或暂不可用"}}

# /render 使用 response_class=Response；错误仍由 router 的 ERROR_RESPONSES 描述。
RENDER_RESPONSES = {
    200: {
        "description": "PDF 物理页或裁剪区域的 JPEG 图像",
        "content": {"image/jpeg": {"schema": {"type": "string", "format": "binary"}}},
        "headers": {
            "X-PDF-RAG-Metadata": {
                "description": ("JSON 字符串，包含 schema_version、file、page、page_basis、kind、clip、"
                                "width、height、mime_type；核验原件时另含 source_md5"),
                "required": True,
                "schema": {"type": "string"},
            },
        },
    },
}


class Continuation(_Model):
    type: Literal["cursor", "refine_query"]
    reason: str | None = None


class _CursorResponse(_Response):
    next_cursor: str | None
    continuation: Continuation | None = None


class _BatchResponse(_CursorResponse):
    count: int
    total: int
    truncated: bool


class ModelIdentity(_Model):
    token: str
    status: Literal["matched", "unconfirmed"]
    files: list[str]


class ChunkReference(_Model):
    chunk_id: str | None
    index_md5: str | None
    start_offset: int
    end_offset: int
    offset_basis: Literal["indexed_chunk"]


class EvidenceReference(ChunkReference):
    snippet_start: int | None = None
    snippet_end: int | None = None
    truncated_before: bool | None = None
    truncated_after: bool | None = None
    table_header: str | None = None
    warnings: list[ApiWarning] = Field(default_factory=list)


class FactSource(ChunkReference):
    file: str
    page: int
    header_start_offset: int
    header_end_offset: int


class StructuredFact(_Model):
    subject: str
    parameter: str
    symbol: str | None
    values: dict[str, str]
    unit: str
    conditions: str
    source: FactSource


class SourceAlias(_Model):
    file: str
    model_no: str
    index_md5: str
    scope: Literal["same_bytes"]


class RetrievalTrace(_Model):
    kind: str
    chunk_id: str
    index_md5: str | None = None
    scope: Literal["retrieval_only"]
    seed_chunk_id: str | None = None
    seed_file: str | None = None
    seed_page: int | None = None
    seed_index_md5: str | None = None
    shared_entities: list[str] | None = None


class SearchHit(_Model):
    file: str
    page: int
    model_no: str
    snippet: str
    snippet_ref: EvidenceReference | None = None
    evidence_refs: list[EvidenceReference] | None = None
    category: str | None = None
    product: str | None = None
    kind: Literal["pdf", "md"] | None = None
    c_id: str | None = None
    version: str | None = None
    score: float | None = None
    rerank_score: float | None = None
    structured_facts: list[StructuredFact] | None = None
    retrieval_trace: RetrievalTrace | None = None
    source_aliases: list[SourceAlias] | None = None
    source_aliases_omitted: int | None = None


class StructuredDiagnostics(_Model):
    enabled: bool
    status: str


class SearchStrategy(_Model):
    intent: Intent
    mode: Mode
    rerank: bool


class SearchDebug(_Model):
    requested_mode: Literal["auto"] | None = None
    tuning: dict[str, Any] | None = None
    mode: Mode
    rerank: bool
    structured: bool
    file_count: int | None
    vector_stale_hits: int


class SearchResponse(_Response):
    """compact 保留证据与降级提示，完整检索另带诊断信息。"""

    query: str
    count: int
    results: list[SearchHit]
    warnings: list[ApiWarning]
    degraded: list[str]
    truncated: bool
    omitted_results: int
    continuation_hint: str
    continuation: Continuation | None
    identity: list[ModelIdentity]
    vector_partitions: list[str] | None = None
    structured: StructuredDiagnostics | None = None
    timings_ms: dict[str, float] | None = None
    upstream: dict[str, Any] | None = None
    notice: str | None = None
    counts: dict[str, int] | None = None
    cached: bool | None = None
    strategy: SearchStrategy | None = None
    debug: SearchDebug | None = None


class GrepContext(_Model):
    chunk_id: str
    start_offset: int
    end_offset: int
    match: str
    context: str


class GrepPage(_Model):
    file: str
    page: int
    model_no: str
    index_md5: str | None = None
    contexts: list[GrepContext]
    indexed_matches: int
    omitted_contexts: int
    contexts_truncated: bool


class GrepResponse(_BatchResponse):
    pattern: str
    match_mode: Literal["regex", "literal", "symbol"] | None = None
    flex_separator: bool
    count_basis: Literal["matched_pages"]
    matches_basis: Literal["indexed_text_including_duplicates"]
    results: list[GrepPage]


class _Document(_Model):
    file: str
    kind: Literal["pdf", "md"]
    page_basis: Literal["physical", "h1_section"]
    total_pages: int


class _ReadResponse(_CursorResponse, _Document):
    source_md5: str | None = None


class PageContent(_Model):
    page: int
    text: str
    start_offset: int
    end_offset: int
    truncated: bool
    ocr: bool
    warnings: list[ApiWarning]


class PageError(_Model):
    page: int
    error: ErrorDetail


class PageResponse(_ReadResponse, PageContent):
    """单页的文本、偏移和警告直接位于顶层。"""


class PagesResponse(_ReadResponse):
    truncated: bool
    pages: list[PageContent | PageError]


class SectionResponse(PagesResponse):
    section_id: str
    title: str
    section_basis: Literal["heading", "bookmark_pages"]


class OutlineEntry(_Model):
    section_id: str
    level: int
    title: str
    page: int


class OutlineResponse(_BatchResponse, _Document):
    source_md5: str | None = None
    outline: list[OutlineEntry]
    note: str


class IndexedFile(_Model):
    file: str
    category: str
    model_no: str
    c_id: str
    version: str
    product: str
    kind: Literal["pdf", "md"]
    pages: int
    pages_basis: Literal["indexed_max_page"]
    chunks: int
    chars_per_page: float | None = None
    suspect: bool | None = None
    manufacturer: str | None = Field(default=None, description="原厂，多厂冲突时为空")
    current_manufacturer: str | None = Field(default=None, description="现厂家，多厂冲突时为空")
    manufacturer_aliases: list[str] | None = Field(default=None, description="可查名称，含原标记、别名和现厂家")


class FilesResponse(_BatchResponse):
    files: list[IndexedFile]
    suspect_count: int | None = None
    quality_checked: bool | None = None
    warnings: list[ApiWarning] = Field(default_factory=list)


class CategoriesResponse(_Response):
    count: int
    categories: list[str]
    subcategories: dict[str, list[str]]
    truncated: bool = False
    continuation: Continuation | None = None
    warnings: list[ApiWarning] = Field(default_factory=list)


class HealthPartition(_Model):
    table: str
    rows: int
    indices: list[str]
    selected: bool
    index_state: Literal["empty", "exact", "indexed", "missing"]


class IndexHealth(_Model):
    status: Literal["ok", "degraded", "missing", "unknown"]
    warnings: list[ApiWarning]
    index_profile: Literal["full", "fts_only", "unknown"] | None = None
    rows: int | None = None
    table_version: int | None = None
    fts_index: list[str] | None = None
    vector_partitions: list[HealthPartition] | None = None
    last_ingest: dict[str, Any] | None = None


class OcrStatus(_Model):
    backend: str
    url: str
    model: str | None = None
    last_call: dict[str, Any] | None


class StatusResponse(_Response):
    truncated: bool = False
    index_profile: Literal["full", "fts_only", "unknown"] | None = None
    indexed: bool
    files: int
    chunks: int
    categories: int
    last_ingest: str | None
    last_ingest_status: str
    source_status: str
    source_files: int | None
    source_by_kind: dict[str, int] | None
    indexed_files: int
    indexed_by_kind: dict[str, int]
    unindexed_files: int | None
    unindexed_by_kind: dict[str, int] | None
    missing_source_files: int | None
    unindexed_examples: list[str]
    missing_source_examples: list[str]
    warnings: list[ApiWarning]
    health: IndexHealth
    ocr: OcrStatus
    checked_at: str


class ProviderInfo(_Model):
    name: str
    enabled: bool
    capabilities: list[str] = Field(default_factory=list)


class PluginBudget(_Model):
    key: str
    value: float | int
    default: float | int
    lo: float | int
    hi: float | int


class PluginInfo(ProviderInfo):
    display_name: str
    website: str | None
    description: str | None
    enabled_setting: str | None
    budgets: list[PluginBudget]


class PluginsResponse(_Response):
    plugins: list[PluginInfo]


class ManualAccess(_Model):
    mode: Literal["trusted", "token"]
    header: str | None
    available: bool


class ProvidersResponse(_Response):
    providers: list[ProviderInfo]
    manual_access: ManualAccess


class ArchiveCategory(_Model):
    id: Identifier
    primary: str
    secondary: str


class ArchiveOptions(_BatchResponse):
    default_location: Identifier
    locations: list[Identifier] = Field(min_length=1, max_length=100)
    categories: list[ArchiveCategory] = Field(max_length=100)
    total: int = Field(ge=0, le=2000)

    @model_validator(mode="after")
    def consistent_page(self):
        if self.default_location not in self.locations or len(set(self.locations)) != len(self.locations):
            raise ValueError("归档位置缺失或重复")
        if (len(self.categories) != self.count or self.count > self.total
                or len({row.id for row in self.categories}) != self.count):
            raise ValueError("归档分类数量无效或 ID 重复")
        if self.truncated:
            if not self.next_cursor or len(self.next_cursor) > 4096 or not 0 < self.count < self.total:
                raise ValueError("归档分类续读信息不完整")
            if self.continuation is not None and self.continuation.type != 'cursor':
                raise ValueError('归档分类仅支持游标续读')
        elif self.next_cursor is not None or self.continuation is not None:
            raise ValueError("归档分类末页不应有游标")
        return self


class _ManualFile(_Response):
    file: str = Field(min_length=1, max_length=1024)

    @field_validator('file')
    @classmethod
    def relative_pdf(cls, value: str) -> str:
        if (not value.lower().endswith('.pdf') or any(c in value for c in (':', '\\', '\x00'))
                or any(part in ('', '.', '..') for part in value.split('/'))):
            raise ValueError('不是库内 PDF 相对路径')
        return value


class ArchivePreview(_ManualFile):
    reused: bool
    warnings: list[str]


class DocumentImport(_ManualFile):
    ok: Literal[True]
    provider: str
    product_id: str = Field(min_length=1, max_length=256)
    requested_product_id: str | None = Field(default=None, min_length=1, max_length=256)
    document_id: str = Field(pattern='^[0-9a-f]{64}$')
    stored: bool
    indexed: bool
    ingest_started: bool
    pending_indexing: bool = False
    sha256: str = Field(pattern='^[0-9a-f]{64}$')
    bytes: int = Field(gt=0)
    pages: int | None = Field(default=None, gt=0)
    warnings: list[str] = Field(default_factory=list)

    @field_validator('ok', mode='before')
    @classmethod
    def success_flag(cls, value):
        # Literal[True] 也会匹配 JSON 数字 1；只接受显式布尔值。
        if value is not True:
            raise ValueError('导入结果缺少成功标识')
        return value

    @model_validator(mode='after')
    def consistent_status(self):
        if self.ingest_started and self.pending_indexing:
            raise ValueError('定向索引不能同时处于已启动和待重试状态')
        return self


class Catalog(_Model):
    count: int | None = None
    catalog_id: int
    name: str
    path: str
    leaf: bool


class CatalogResponse(_BatchResponse):
    catalogs: list[Catalog]


class ProductSummary(_Model):
    id: int | None = None
    product_sign_id: str | None = None
    catalog_id: int | None = None
    catalog_name: str | None = None
    brand_id: int | None = None
    provider: str
    provider_product_id: str
    manufacturer_part_number: str | None = None
    manufacturer: str | None = None
    description: str | None = None
    package: str | None = None
    product_url: str | None = None
    datasheet_url: str | None = None


class ProductSearchResponse(_Response):
    query: str
    page: int
    limit: int
    total: int | None = None
    capped: bool | None = None
    has_more: bool | None = None
    warnings: list[ApiWarning] = Field(default_factory=list)
    candidates: list[ProductSummary]


class FilterCandidate(ProductSummary):
    stock_quantity: int | None = None
    first_tier_price: str | None = None
    first_tier_minimum_quantity: int | None = None
    currency: str | None = None


class FilterFacets(_Model):
    brands: list[dict[str, Any]]
    standards: list[str]
    arranges: list[str]
    params: list[dict[str, Any]]


class FilterResponse(_Response):
    candidates: list[FilterCandidate]
    total: int | None
    capped: bool
    has_more: bool
    page: int
    limit: int
    facets: FilterFacets | None = None
    facets_truncated: bool = False
    warnings: list[ApiWarning] = Field(default_factory=list)


class ProductDetail(ProductSummary):
    attributes: dict[str, Any]


class PriceTier(_Model):
    end_number: int | None = None
    minimum_quantity: int
    unit_price: str  # provider_service 的 Decimal 在 JSON 中为字符串。


class PriceStock(_Model):
    js_warehouse_stock: int | None = None
    gd_warehouse_stock: int | None = None
    stock_unit: str | None = None
    purchase_type: str | None = None
    min_order_qty: int | None = None
    provider: str
    provider_product_id: str
    currency: str
    stock_quantity: int | None
    price_tiers: list[PriceTier]


class ProductResponse(_Response):
    detail: ProductDetail
    price_stock: PriceStock | None
    warnings: list[ApiWarning] = Field(default_factory=list)


class Attachment(_Model):
    external: bool | None = None
    document_id: str
    provider_index: int
    url: str
    name: str | None = None
    kind: str | None = None
    size_bytes: int | None = None
    already_imported: bool | None = None


class LocalDocument(_Model):
    provider: str
    external_id: str
    document_id: str
    file: str
    md5: str
    sha256: str
    name: str
    kind: str
    model_no: str
    category: str
    size: int
    exists: bool
    indexed: bool
    manufacturer: str = ""
    catalog_id: int = 0
    catalog_name: str = ""
    archive_category: str = ""
    original_manufacturer: str = ""
    release_date: str = ""


class DocumentsResponse(_Response):
    provider: str
    product_id: str
    attachments: list[Attachment]
    local_documents: list[LocalDocument]
    warnings: list[ApiWarning] = Field(default_factory=list)


ManualResolution = Literal["unique", "ambiguous", "not_found"]


class PartCandidate(_Model):
    provider: str
    provider_product_id: str
    model: str
    manufacturer: str | None
    package: str | None
    files: list[str]
    file_versions: list[str] = Field(description="与 files 同序的索引版本提示；空字符串表示未知")
    exact: bool = Field(description="型号或商品号精确匹配，不表示手册唯一")
    files_omitted: int
    manual_resolution: ManualResolution
    manual_count: int = Field(description="该候选截断前的不同手册路径数")


class PartResolution(_Response):
    query: str
    resolution: Literal["exact", "ambiguous", "partial", "not_found"]
    manual_resolution: ManualResolution = Field(description="按全部候选的不同索引路径判断，不确认厂商或版本")
    manual_count: int
    candidates: list[PartCandidate]
    total: int
    warnings: list[ApiWarning]
    truncated: bool
    continuation: Continuation | None


class ManualChoice(_Model):
    file: str
    model_no: str
    version: str
    c_id: str


class PageExcerpt(_Model):
    page: int
    basis: Literal["snippet", "anchor", "start", "end"]
    text: str
    truncated: bool
    ocr: bool
    warnings: list[ApiWarning]


class EvidenceItem(_Model):
    file: str
    page: int
    page_basis: Literal["physical", "h1_section"]
    model_no: str
    version: str
    c_id: str
    model_match: bool | None
    source_verified: bool = Field(description="仅核对了原件摘要、可读性和页号，不代表参数正确")
    snippet_match: Literal["not_checked", "exact", "anchor_only", "not_matched", "no_text"] = Field(
        description="索引片段与命中页回读文本的对应关系。只定位到行或未匹配时需复核原文。")
    text: str
    snippet_ref: EvidenceReference
    evidence_refs: list[EvidenceReference] | None = None
    structured_facts: list[StructuredFact] | None = None
    context: list[PageExcerpt] | None = None


class EvidenceResponse(_Response):
    strategy: SearchStrategy | None = None
    query: str
    evidence: list[EvidenceItem]
    manual_resolution: ManualResolution | None = Field(default=None,
        description="指定型号或遇到手册歧义时返回。ambiguous 时无证据，请用 files 选择确切手册")
    manual_count: int | None = None
    manuals: list[ManualChoice] | None = None
    count: int
    warnings: list[ApiWarning]
    identity: list[ModelIdentity]
    degraded: list[str]
    omitted_results: int
    truncated: bool
    continuation: Continuation | None
