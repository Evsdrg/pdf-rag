const BASE = '/api'

export interface VectorPartition {
  slug: string
  model: string | null
  dim: number | null
  input_type_doc: string
  blocks_covered: number
  blocks_total: number
  files_covered: number
  files_total: number
  /** 部分覆盖的文件数:有向量块 < 该文件总块数。最需要人关注的信号 */
  files_partial: number
  ratio: number
  updated_at?: string | null
}

export interface VectorStatus {
  partitions: VectorPartition[]
  /** 本次检索实际使用的分区(按优先级排序) */
  selected: string[]
  /** 当前配置对应的分区 slug */
  current: string | null
}

export type IndexProfile = 'full' | 'fts_only' | 'unknown'

export interface Stats {
  indexed: boolean
  files: number
  chunks: number
  categories: { name: string; chunks: number }[]
  last_index: string | null
  history: HistoryEntry[]
  skipped: string[]
  warnings?: ApiWarning[]
  vectors?: VectorStatus
  /** 索引契约：FTS-only 库上不能请求向量、模型重排或实体桥。 */
  index_profile?: IndexProfile
}

export type IngestStatus = 'done' | 'partial' | 'failed'

interface IngestHistoryResult {
  // 旧历史没有终态和计划数，健康接口会将缺失值返回为 null。
  status?: IngestStatus | null
  total_files?: number | null
  error_count?: number | null
}

export interface HistoryEntry extends IngestHistoryResult {
  time: string
  added: number
  removed: number
  chunks: number
  elapsed: number
  skipped: string[]
}

export interface IndexHealthVectorPartition {
  table: string
  rows: number
  indices: string[]
  index_state?: 'empty' | 'exact' | 'indexed' | 'missing'
  selected?: boolean
}

export interface IndexHealth {
  status: 'ok' | 'degraded' | 'missing' | 'unknown' | string
  warnings: ApiWarning[]
  index_profile?: IndexProfile | null
  rows?: number
  table_version?: number
  fts_index?: string[] | null
  vector_partitions?: IndexHealthVectorPartition[] | null
  disk_bytes?: number | null
  disk_files?: number
  data_bytes?: number | null
  fragmentation_ratio?: number
  last_ingest: IngestHistoryResult & {
    time: string | null
    added: number | null
    removed: number | null
    chunks: number | null
    elapsed: number | null
    skipped: number
    skipped_omitted?: number
    skipped_examples: string[]
  } | null
  entity_snapshot?: { bytes: number; mtime: number }
}

export interface LibraryStatus {
  indexed: boolean
  files: number
  chunks: number
  categories: number
  source_files: number | null
  indexed_files: number
  unindexed_files: number | null
  missing_source_files: number | null
  source_status: string
  warnings: ApiWarning[]
  index_profile?: IndexProfile
  health?: IndexHealth
  checked_at: string
}

export interface IngestState {
  task_active?: boolean | null
  current_index_profile?: IndexProfile
  index_profile?: IndexProfile
  native_index?: { done: number; total: number }
  concurrency?: { extract_workers: number; ocr_workers: number }
  ocr?: { calls: number; failed: number; decisions: Record<string, number> }
  warnings?: string[]
  phase?: 'extracting' | 'indexing' | IngestStatus
  /** 已成功写入的文件数，不是提取/向量化已处理数。 */
  done?: number
  total_files?: number
  removed?: number
  error_count?: number
  extract?: { done: number; total: number }
  embed?: { done: number; total: number }
  chunks?: number
  db_size_mb?: number
  elapsed?: number
  current?: string
  errors?: string[]
  skipped?: string[]
  finished_at?: string
}

export interface EvidenceRef {
  chunk_id: string | null
  index_md5: string | null
  start_offset: number
  end_offset: number
  offset_basis: 'indexed_chunk'
  snippet_start?: number
  snippet_end?: number
  table_header?: string | null
}

export interface RetrievalTrace {
  kind: 'entity_direct' | 'entity_expansion'
  chunk_id: string
  index_md5?: string | null
  scope: 'retrieval_only'
  seed_chunk_id?: string
  seed_file?: string
  seed_page?: number
  seed_index_md5?: string | null
  shared_entities?: string[]
}

export interface TableFact {
  parameter: string
  symbol: string | null
  subject: string
  values: Partial<Record<'min' | 'typ' | 'max' | 'value', string>>
  unit: string
  conditions: string
  source: EvidenceRef & { file: string; page: number; header_start_offset: number; header_end_offset: number }
}

export interface SearchHit {
  file: string
  page: number
  category: string
  model_no: string
  product?: string
  kind?: 'pdf' | 'md'
  c_id: string
  version?: string
  score: number | null
  rerank_score?: number | null
  snippet: string
  snippet_ref?: EvidenceRef
  evidence_refs?: EvidenceRef[]
  retrieval_trace?: RetrievalTrace
  structured_facts?: TableFact[]
  source_aliases?: { file: string; model_no: string; index_md5: string; scope: 'same_bytes' }[]
  source_aliases_omitted?: number
}

export interface ApiWarning {
  code: string
  message: string
}

export interface StructuredDiagnostics {
  enabled: boolean
  status: 'disabled' | 'skipped' | 'empty' | 'used' | 'failed'
  query_entities?: number
  direct_candidates?: number
  expanded_candidates?: number
  added_pages?: number
  index_rows?: number
  index_entities?: number
  index_build_ms?: number
  index_cached?: boolean
  index_source?: 'build' | 'snapshot' | 'memory' | string
  index_load_ms?: number
  seeds?: number
  pruned_neighbors?: number
  by_model?: Record<string, number>
}

export interface SearchTimings {
  result_cache_lookup?: number
  fts?: number
  substring?: number
  vector?: number
  structured?: number
  candidate_finalize?: number
  rerank?: number
  result_render?: number
  total?: number
}

export interface UpstreamOperationMetrics {
  calls: number
  attempts: number
  retries: number
  elapsed_ms: number
}

export interface UpstreamDiagnostics {
  embeddings?: UpstreamOperationMetrics
  rerank?: UpstreamOperationMetrics
  embedding_cache_hits: number
  embedding_cache_misses: number
}

export interface SearchResponse {
  results: SearchHit[]
  strategy?: { intent: string; mode: string; rerank: boolean }
  warnings: ApiWarning[]
  notice?: string | null
  degraded?: string[]
  identity?: ModelIdentity[]
  vector_partitions?: string[] | null
  omitted_results?: number
  continuation?: Continuation | null
  counts?: Record<string, number>
  debug?: { requested_mode?: string; mode: string; rerank: boolean; structured: boolean; file_count: number | null; vector_stale_hits: number; tuning?: Record<string, unknown> }
  structured?: StructuredDiagnostics | null
  timings_ms?: SearchTimings | null
  upstream?: UpstreamDiagnostics | null
  cached?: boolean | null
  truncated: boolean
  continuation_hint: string
}

export interface Continuation { type: 'cursor' | 'refine_query'; reason?: string | null }
export interface ModelIdentity { token: string; status: 'matched' | 'unconfirmed'; files: string[] }
export interface BatchResponse { count: number; total: number; truncated: boolean; next_cursor: string | null; continuation?: Continuation | null }
export type SearchDetail = 'compact' | 'standard' | 'debug'
export type DocumentPageBasis = 'physical' | 'h1_section'
export interface PageResponse {
  page?: number
  kind?: 'pdf' | 'md'
  page_basis?: DocumentPageBasis
  start_offset?: number
  end_offset?: number
  source_md5?: string | null
  text: string
  ocr: boolean
  warnings: ApiWarning[]
  total_pages: number
  truncated: boolean
  next_cursor: string | null
}

export interface FileEntry {
  file: string
  category: string
  model_no: string
  manufacturer?: string
  current_manufacturer?: string
  manufacturer_aliases?: string[]
  product?: string
  kind?: 'pdf' | 'md'
  c_id: string
  pages: number
  chunks: number
  pages_basis?: 'indexed_max_page'
  version?: string
  chars_per_page?: number | null
  suspect?: boolean | null
}

export function fileKeywordMatcher(keyword: string) {
  const term = keyword.trim().toLowerCase()
  const matches = (value?: string) => value?.toLowerCase().includes(term)
  return (file: FileEntry) => !term || matches(file.file) || matches(file.model_no) || matches(file.c_id)
    || matches(file.manufacturer) || matches(file.current_manufacturer) || !!file.manufacturer_aliases?.some(matches)
}

/** 逐文档提取质量体检项 */
export interface ExtractReportItem {
  file: string
  category: string
  model_no: string
  pages: number
  chunks: number
  chars: number
  chars_per_page: number
  /** 每页字符数低于阈值:入库后基本不可检索,建议重跑提取/OCR */
  suspect: boolean
}

/** 单个可调参数:值 + 元数据,前端据此选控件并校验 */
export interface ConfigSpec {
  /** 面向人的中文名;name(对象键)才是机器标识符 */
  label: string
  value: number | boolean | string
  default: number | boolean | string
  kind: 'int' | 'float' | 'bool' | 'str'
  group: string
  desc: string
  env_key: string
  lo: number | null
  hi: number | null
  /** 是否已被运行时覆盖(不同于 .env/默认值) */
  overridden: boolean
  /** 新版后端提供的有效值来源与生效契约；旧后端可缺省 */
  source?: 'override' | 'environment' | 'default'
  effect?: 'inactive' | 'query_and_ingest' | 'next_ingest' | 'immediate'
  risk?: 'normal' | 'external_address' | 'model_contract' | 'index_contract'
  deprecated?: boolean
  choices?: { value: string; label: string }[]
  requires?: Record<string, string | number | boolean>
  automatic?: boolean
  automatic_on_reset?: boolean
  automatic_workers?: number
}

export type AdminAccess = { mode: 'token' | 'trusted_local' | 'unavailable'; available: boolean }
export function normalizeAdminAccess(value: unknown): AdminAccess {
  if (value && typeof value === 'object' && 'mode' in value && 'available' in value
      && typeof value.available === 'boolean' && (value.mode === 'trusted_local' || value.mode === 'token')) {
    return { mode: value.mode, available: value.available }
  }
  return { mode: 'unavailable', available: false }
}
export async function getAdminAccess(): Promise<AdminAccess> {
  // Legacy backends lack this endpoint: preserve their token-only behavior.
  const response = await fetch(BASE + '/admin/access', { mode: 'same-origin', redirect: 'error', cache: 'no-store' })
  if (response.status === 404) return { mode: 'token', available: true }
  if (!response.ok) throw await apiError(response)
  return normalizeAdminAccess(await response.json())
}
function adminHeaders(token: string, access: AdminAccess | undefined, requiredMessage: string): Record<string, string> {
  if (access && (!access.available || access.mode === 'unavailable')) throw new Error('管理功能不可用，请检查部署配置')
  if (access?.mode === 'trusted_local') return {}
  if (!token.trim()) throw new Error(requiredMessage)
  return { 'X-Admin-Token': token }
}
export async function adminLifecycle(action: 'restart' | 'shutdown', token: string, access?: AdminAccess) {
  if (action !== 'restart' && action !== 'shutdown') throw new Error('不支持的管理操作')
  const response = await protectedRequest('/admin/' + action, {
    method: 'POST', headers: adminHeaders(token, access, '请填写 ADMIN_TOKEN'),
  })
  return response.json() as Promise<{ ok: boolean; action: string }>
}

export interface ConfigPayload {
  specs: Record<string, ConfigSpec>
  groups: string[]
  deployment?: {
    index_profile: IndexProfile
    external_roots: string[] | null
    external_max_bytes: number
    model_max_concurrency: number
    model_queue_timeout: number
    mcp_inproc: boolean
    admin_access?: AdminAccess
    credentials: { embed: boolean; ocr: boolean; admin: boolean; manual: boolean }
    providers?: { name: string; enabled: boolean; enabled_setting: string
      budgets: { key: string; value: number; default: number; lo: number; hi: number }[] }[]
  }
}

/** OCR 状态:配置 + 最近一次真实调用的结果(后端不做任何主动探测) */
export interface OcrHealth {
  backend: 'local' | 'remote' | string
  url: string
  model?: string
  last_call: {
    ok: boolean
    at: string
    elapsed_s: number
    error: string
  } | null
}

async function get<T>(path: string, signal?: AbortSignal, cache?: RequestCache): Promise<T> {
  const r = await fetch(BASE + path, { signal, cache })
  if (!r.ok) throw await apiError(r)
  return r.json() as Promise<T>
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(BASE + path, {
    method: 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!r.ok) throw await apiError(r)
  return r.json() as Promise<T>
}

// 带令牌的请求只允许访问本站固定接口，不跟随跳转，也不缓存授权结果。
async function protectedRequest(path: string, init: RequestInit) {
  const response = await fetch(BASE + path, { ...init, mode: 'same-origin', redirect: 'error', cache: 'no-store' })
  if (!response.ok) throw await apiError(response)
  return response
}

async function del<T>(path: string): Promise<T> {
  const r = await fetch(BASE + path, { method: 'DELETE' })
  if (!r.ok) throw await apiError(r)
  return r.json() as Promise<T>
}

async function put<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(BASE + path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw await apiError(r)
  return r.json() as Promise<T>
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

/** 保留 v2 的稳定错误码，同时兼容普通 HTTPException 的可读原因。 */
async function apiError(r: Response): Promise<ApiError> {
  const detail = await r.json().catch(() => null)
  const message = detail?.error?.message ?? (Array.isArray(detail?.detail)
    ? detail.detail.map((item: { msg?: string }) => item.msg?.replace(/^Value error, /, '')).filter(Boolean).join('；')
    : detail?.detail)
  return new ApiError(message || `${r.status} ${r.statusText}`, r.status, detail?.error?.code)
}

export const getState = () => get<IngestState>('/state')
export const getStats = () => get<Stats>('/stats')
export const getLibraryStatus = (signal?: AbortSignal) =>
  get<LibraryStatus>('/v2/status', signal)
export const getHealth = (signal?: AbortSignal) =>
  get<{ ok: boolean; index_profile?: IndexProfile }>('/health', signal)

export interface CategoriesResponse {
  categories: string[]; subcategories?: Record<string, string[]>; count: number
  warnings?: ApiWarning[]; truncated?: boolean; continuation?: Continuation | null
}
export interface FilesResponse extends BatchResponse {
  files: FileEntry[]; warnings?: ApiWarning[]; quality_checked?: boolean; suspect_count?: number | null
}
export interface FileFilters {
  category?: string; file?: string; model_no?: string; kind?: string; manufacturer?: string
  keyword?: string; quality?: boolean; suspect_only?: boolean; limit?: number; cursor?: string
}
export const getCategoryInfo = (signal?: AbortSignal) => get<CategoriesResponse>('/v2/categories', signal)
export const getCategories = async () => (await getCategoryInfo()).categories
/** 来自服务端的有界清单；不跨页自动拉取。游标由服务端签名并绑定筛选条件。 */
export function getFilesPage(filters: FileFilters = {}, signal?: AbortSignal) {
  const params = new URLSearchParams({ limit: String(filters.limit ?? 30) })
  for (const key of ['category', 'file', 'model_no', 'kind', 'manufacturer', 'keyword', 'cursor'] as const) {
    if (filters[key]) params.set(key, filters[key])
  }
  if (filters.quality) params.set('quality', 'true')
  if (filters.suspect_only) params.set('suspect_only', 'true')
  return get<FilesResponse>('/v2/files?' + params, signal, 'no-store')
}

export function categoryOptions(data: CategoriesResponse) {
  return data.categories.flatMap((category) => [
    { label: category, value: category },
    ...(data.subcategories?.[category] ?? []).map((prefix) => ({ label: '↳ ' + prefix, value: prefix })),
  ])
}

// ---------- SWR(stale-while-revalidate)----------
// 文件库/资料库这类页面每次切入都全量重拉没有意义:数据只在 ingest 后变化,
// 而后端已按 table.version 缓存了派生结果,网络往返仍是纯开销。
// 这里保留最近一次成功结果:再次进入先用旧值立即渲染,同时后台刷新覆盖。
// 只用于"可容忍短暂陈旧"的只读列表;检索/读页等强时效请求不走缓存。
const swr = new Map<string, { at: number; value: unknown }>()
const swrInFlight = new Map<string, Promise<unknown>>()
const SWR_TTL_MS = 5 * 60 * 1000

/**
 * 先交付缓存的旧值(若有),再后台刷新并回调新值。
 * 无缓存时等待请求完成;TTL 内且已有缓存则不再发请求;并发同 key 复用在途请求。
 */
export function getSWR<T>(
  key: string,
  fetcher: () => Promise<T>,
  onFresh: (v: T) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) return Promise.resolve()
  const hit = swr.get(key)
  if (hit) {
    onFresh(hit.value as T)                       // 先给旧值,页面立即可用
    if (Date.now() - hit.at < SWR_TTL_MS) return Promise.resolve()
  }
  let pending = swrInFlight.get(key) as Promise<T> | undefined
  if (!pending) {
    pending = fetcher().then((v) => {
      swr.set(key, { at: Date.now(), value: v })
      return v
    }).finally(() => {
      if (swrInFlight.get(key) === pending) swrInFlight.delete(key)
    })
    swrInFlight.set(key, pending)
  }
  return pending.then((v) => {
    if (!signal?.aborted) onFresh(v)
  })
}

/** 手动失效(ingest 完成、主动刷新时用) */
export function invalidateSWR(prefix = '') {
  for (const k of [...swr.keys()]) if (k.startsWith(prefix)) swr.delete(k)
  for (const k of [...swrInFlight.keys()]) if (k.startsWith(prefix)) swrInFlight.delete(k)
}

/** 路由既接受手册关联页的 JSON 数组，也接受重复的 files 参数。仅缺省表示不限。 */
export function parseExactFiles(raw: string | (string | null)[] | null | undefined): string[] | undefined {
  if (raw === undefined) return undefined
  let files: unknown = raw
  if (typeof raw === 'string') {
    try {
      files = JSON.parse(raw)
    } catch {
      files = [raw]
    }
  }
  if (!Array.isArray(files) || !files.every((file) => typeof file === 'string' && file.trim())) return []
  return [...new Set(files)]
}

/** notice 汇总了降级告警；身份提示等额外告警仍应保留。 */
export function searchMessages({ notice, warnings }: Pick<SearchResponse, 'notice' | 'warnings'>) {
  const messages = warnings.map(({ message }) => message)
  const summary = messages.join('; ')
  if (notice && summary !== notice && !summary.startsWith(notice + '; ')) messages.unshift(notice)
  return [...new Set(messages)]
}

/**
 * 仅本地是整个检索入口的约束，也适用于历史记录和用户再次搜索。
 * FTS-only 库只支持纯全文：服务端会拒绝 vector / 重排 / 结构化，
 * 这里直接降为 mode=fts、rerank=false，避免默认参数必然报错。
 */
export function searchOptions(mode: string, rerank: boolean, autoRerank: 'policy' | 'on' | 'off',
  localOnly: boolean, ftsOnly = false) {
  if (localOnly || ftsOnly) return { mode: 'fts', rerank: false }
  if (mode !== 'auto') return { mode, rerank }
  return { mode, rerank: autoRerank === 'policy' ? undefined : autoRerank === 'on' }
}

export const searchDocs = (
  q: string, category?: string, topK = 5, mode = 'mixed', rerank?: boolean,
  file?: string, maxPerDoc = 0, signal?: AbortSignal, structured = false, files?: string[],
  manufacturer?: string, detail: SearchDetail = "standard",
) => {
  const params = new URLSearchParams({
    query: q, top_k: String(topK), mode, structured: String(structured),
  })
  if (mode !== 'auto' || rerank !== undefined) params.set('rerank', String(rerank ?? true))
  if (category) params.set('category', category)
  if (file) params.set('file', file)
  if (manufacturer?.trim()) params.set('manufacturer', manufacturer.trim())
  if (maxPerDoc > 0) params.set('max_per_doc', String(maxPerDoc))
  if (detail !== "standard") params.set("detail", detail)
  // REST 用 files= 表示显式空范围；省略该参数会变成全库检索。
  if (files?.length === 0) params.set('files', '')
  for (const item of files ?? []) params.append('files', item)
  return get<SearchResponse>('/v2/search?' + params.toString(), signal)
}
export async function readPage(file: string, page: number, signal?: AbortSignal, cursor = '', expectedMd5?: string | null) {
  const params = new URLSearchParams({ file, page: String(page) })
  if (cursor) params.set('cursor', cursor)
  if (expectedMd5) params.set('expected_md5', expectedMd5)
  // 同一检索结果再次打开时，原件仍可能已被替换，不能从浏览器缓存跳过校验。
  const data = await get<PageResponse>('/v2/page?' + params, signal, expectedMd5 ? 'no-store' : undefined)
  if (expectedMd5 && data.source_md5 && data.source_md5.toLowerCase() !== expectedMd5.toLowerCase()) {
    throw new ApiError('原件与检索证据版本不一致', 409, 'SOURCE_CHANGED')
  }
  return data
}

interface EvidenceScope { category?: string; file?: string; files?: string[]; manufacturer?: string }
function applyEvidenceScope(params: URLSearchParams, scope: EvidenceScope) {
  if (scope.category) params.set('category', scope.category)
  if (scope.file) params.set('file', scope.file)
  if (scope.manufacturer?.trim()) params.set('manufacturer', scope.manufacturer.trim())
  if (scope.files?.length === 0) params.set('files', '')
  for (const item of scope.files ?? []) params.append('files', item)
}
export type GrepMatchMode = 'literal' | 'symbol' | 'regex'
export interface GrepPage {
  file: string; page: number; model_no: string; index_md5?: string | null
  indexed_matches: number; omitted_contexts: number; contexts_truncated: boolean
  contexts: { chunk_id: string; start_offset: number; end_offset: number; match: string; context: string }[]
}
export interface GrepResponse extends BatchResponse { results: GrepPage[]; count_basis: 'matched_pages'; matches_basis: 'indexed_text_including_duplicates'; warnings?: ApiWarning[] }
export function grepDocs(pattern: string, matchMode: GrepMatchMode, scope: EvidenceScope = {}, cursor = '', signal?: AbortSignal) {
  const params = new URLSearchParams({ pattern, match_mode: matchMode, max_hits: '20', flex_separator: 'false' })
  applyEvidenceScope(params, scope)
  if (cursor) params.set('cursor', cursor)
  return get<GrepResponse>('/v2/grep?' + params, signal, 'no-store')
}

export interface ReadPart { page: number; text: string; start_offset: number; end_offset: number; truncated: boolean; ocr: boolean; warnings: ApiWarning[] }
export interface ReadError { page: number; error: { code: string; message: string } }
interface ReadDocument {
  file: string; kind: 'pdf' | 'md'; page_basis: DocumentPageBasis; total_pages: number; source_md5?: string | null
  next_cursor: string | null; continuation?: Continuation | null; truncated: boolean
}
export interface PagesResponse extends ReadDocument { pages: (ReadPart | ReadError)[] }
export interface SectionResponse extends PagesResponse { section_id: string; title: string; section_basis: 'heading' | 'bookmark_pages' }
export interface OutlineEntry { section_id: string; level: number; title: string; page: number }
export interface OutlineResponse extends ReadDocument, BatchResponse { outline: OutlineEntry[]; note: string }
async function readDocument<T extends { source_md5?: string | null }>(
  path: string, file: string, args: Record<string, string>, cursor: string, expectedMd5: string | null | undefined, signal?: AbortSignal,
) {
  const params = new URLSearchParams({ file, ...args })
  if (cursor) params.set('cursor', cursor)
  if (expectedMd5) params.set('expected_md5', expectedMd5)
  const data = await get<T>(path + '?' + params, signal, 'no-store')
  verifyDigest(data, expectedMd5)
  return data
}
function verifyDigest(data: { source_md5?: string | null }, expectedMd5?: string | null) {
  // 新增接口必须返回核验摘要；不能把缺省摘要作为成功核验。
  if (expectedMd5 && (typeof data.source_md5 !== 'string' || data.source_md5.toLowerCase() !== expectedMd5.toLowerCase())) {
    throw new ApiError('原件与检索证据版本不一致或无法核验', 409, 'SOURCE_CHANGED')
  }
}
export const readPages = (file: string, pages: string, cursor = '', expectedMd5?: string | null, signal?: AbortSignal) =>
  readDocument<PagesResponse>('/v2/pages', file, { pages }, cursor, expectedMd5, signal)
export const readSection = (file: string, sectionId: string, cursor = '', expectedMd5?: string | null, signal?: AbortSignal) =>
  readDocument<SectionResponse>('/v2/section', file, { section_id: sectionId }, cursor, expectedMd5, signal)
export const getOutline = (file: string, cursor = '', expectedMd5?: string | null, signal?: AbortSignal) =>
  readDocument<OutlineResponse>('/v2/outline', file, { max_level: '6', limit: '60' }, cursor, expectedMd5, signal)

export interface RenderMetadata {
  schema_version: 2; file: string; page: number; page_basis: 'physical'; kind: 'pdf'; clip: number[]
  width: number; height: number; mime_type: 'image/jpeg'; source_md5?: string | null
}
export async function renderPage(file: string, page: number, clip: number[] | undefined, expectedMd5?: string | null, signal?: AbortSignal) {
  const params = new URLSearchParams({ file, page: String(page) })
  if (clip) params.set('clip', JSON.stringify(clip))
  if (expectedMd5) params.set('expected_md5', expectedMd5)
  const response = await fetch(BASE + '/v2/render?' + params, { signal, cache: 'no-store', redirect: 'error' })
  if (!response.ok) throw await apiError(response)
  let metadata: RenderMetadata
  try { metadata = JSON.parse(response.headers.get('X-PDF-RAG-Metadata') || '') }
  catch { throw new Error('页图响应缺少元数据') }
  if (!metadata || metadata.schema_version !== 2 || metadata.file !== file || metadata.page !== page || metadata.mime_type !== 'image/jpeg'
    || response.headers.get('Content-Type')?.split(';')[0] !== 'image/jpeg') throw new Error('页图响应元数据异常')
  verifyDigest(metadata, expectedMd5)
  return { metadata, blob: await response.blob() }
}

export type ManualResolution = 'unique' | 'ambiguous' | 'not_found'
export interface PartCandidate {
  provider: string; provider_product_id: string; model: string; manufacturer?: string | null; package?: string | null
  files: string[]; file_versions: string[]; exact: boolean; files_omitted: number; manual_resolution: ManualResolution; manual_count: number
}
export interface PartResolution {
  query: string; resolution: 'exact' | 'ambiguous' | 'partial' | 'not_found'; manual_resolution: ManualResolution
  manual_count: number; candidates: PartCandidate[]; total: number; warnings: ApiWarning[]; truncated: boolean; continuation?: Continuation | null
}
export const resolvePart = (query: string, signal?: AbortSignal) =>
  get<PartResolution>('/v2/resolve-part?' + new URLSearchParams({ query }), signal, 'no-store')
export interface ManualChoice { file: string; model_no: string; version: string; c_id: string }
export interface EvidenceItem {
  file: string; page: number; page_basis: DocumentPageBasis; model_no: string; version: string; c_id: string
  model_match: boolean | null; source_verified: boolean
  snippet_match: 'not_checked' | 'exact' | 'anchor_only' | 'not_matched' | 'no_text'
  text: string; snippet_ref: EvidenceRef; evidence_refs?: EvidenceRef[]; structured_facts?: TableFact[]
  context?: { page: number; basis: 'snippet' | 'anchor' | 'start' | 'end'; text: string; truncated: boolean; ocr: boolean; warnings: ApiWarning[] }[]
}
export interface EvidenceResponse {
  query: string; evidence: EvidenceItem[]; manual_resolution?: ManualResolution | null; manual_count?: number | null; manuals?: ManualChoice[] | null
  count: number; warnings: ApiWarning[]; identity: ModelIdentity[]; degraded: string[]; omitted_results: number; truncated: boolean; continuation?: Continuation | null
}
export function findEvidence(query: string, scope: Omit<EvidenceScope, 'file'> & { model_no?: string } = {}, includeContext = false, signal?: AbortSignal) {
  const params = new URLSearchParams({ query, mode: 'fts', rerank: 'false', structured: 'false', include_context: String(includeContext) })
  applyEvidenceScope(params, scope)
  if (scope.model_no) params.set('model_no', scope.model_no)
  return get<EvidenceResponse>('/v2/evidence?' + params, signal, 'no-store')
}
export const runIngest = (rebuild = false) =>
  post<{ ok: boolean; error?: string }>('/ingest' + (rebuild ? '?rebuild=true' : ''))
/** PDF 深链:#page=N 让浏览器查看器直接定位到命中页;MD 无此语义,忽略 page */
export const pdfUrl = (file: string, page?: number) =>
  '/api/pdf?' + new URLSearchParams({ file: file as string }).toString()
  + (page && page > 1 && !/\.(md|markdown)$/i.test(file) ? `#page=${page}` : '')

/** 文档类型:按扩展名区分 md / pdf(后端也返回 kind,这里用于无 kind 时兜底) */
export const docKind = (file: string, kind?: string): 'md' | 'pdf' =>
  kind === 'md' || kind === 'pdf'
    ? kind
    : /\.(md|markdown)$/i.test(file)
      ? 'md'
      : 'pdf'

/** 文档类型标签,用于按钮/角标文案 */
export const docLabel = (file: string, kind?: string) =>
  docKind(file, kind) === 'md' ? 'MD' : 'PDF'

/** 重新提取指定文档(含低文本页的 OCR 兜底) */
export const reingestFiles = (files: string[]) =>
  post<{ ok: boolean; count?: number; error?: string }>('/ingest/files', { files })

/** 逐文档提取质量体检 */
export const getExtractReport = (limit = 200) =>
  get<ExtractReportItem[]>(`/extract/report?limit=${limit}`)

/** 本地 OCR 服务状态 */
export const getOcrHealth = () => get<OcrHealth>('/ocr/health')

export const getConfig = (signal?: AbortSignal) => get<ConfigPayload>('/config', signal)
export const saveConfig = (values: Record<string, unknown>) =>
  put<{ ok: boolean; specs: Record<string, ConfigSpec> }>('/config', { values })
export const resetConfig = (names?: string[]) =>
  post<{ ok: boolean; specs: Record<string, ConfigSpec> }>('/config/reset',
    names ? { names } : {})

export interface ArchiveRules {
  classification: 'lcsc' | 'provider' | 'preset'
  second_level: boolean
  by_manufacturer: boolean
  ownership: 'original' | 'historical' | 'current'
  default_location: string
  locations: { id: string; root: string; path: string }[]
  categories: { id: string; primary: string; secondary: string; catalog_ids: number[]; catalog_provider?: string }[]
  manufacturers: { name: string; aliases: string[]; successor: string; acquired_on: string }[]
  overrides: { provider?: string; product_id: string; model_no: string; file: string; manufacturer: string; release_date: string }[]
}

export interface ArchiveConfig { roots: string[]; rules: ArchiveRules }
export interface ArchiveOptions {
  default_location: string
  locations: string[]
  categories: { id: string; primary: string; secondary: string }[]
}
interface ArchiveOptionsPage extends ArchiveOptions {
  schema_version: 2
  count: number
  total: number
  truncated: boolean
  next_cursor: string | null
}
export interface ArchiveChoice { location?: string; category?: string }
export interface ArchivePreview { schema_version?: 2; file: string; warnings: string[]; reused: boolean }
export interface ArchiveDirectories { directories: string[]; created: number }
export const archiveId = /^[a-zA-Z0-9_-]{1,48}$/

async function archiveRequest<T>(adminToken: string, method: 'GET' | 'PUT' | 'POST', body?: unknown, signal?: AbortSignal, access?: AdminAccess) {
  const headers = adminHeaders(adminToken, access, '归档操作需要填写 ADMIN_TOKEN')
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const path = method === 'POST' ? '/admin/archive/directories' : '/admin/archive'
  const response = await protectedRequest(path, { method, headers, body: JSON.stringify(body), signal })
  return response.json() as Promise<T>
}

export const getArchive = (adminToken: string, signal?: AbortSignal, access?: AdminAccess) =>
  archiveRequest<ArchiveConfig>(adminToken, 'GET', undefined, signal, access)
export const saveArchive = (adminToken: string, rules: ArchiveRules, access?: AdminAccess) =>
  archiveRequest<ArchiveConfig>(adminToken, 'PUT', rules, undefined, access)
export async function archiveDirectories(adminToken: string, location: string, category_ids: string[], preview: boolean,
  catalog_ids: number[] = [], provider?: string, access?: AdminAccess) {
  if (!archiveId.test(location) || !(category_ids.length || catalog_ids.length) || category_ids.some(id => !archiveId.test(id))
      || catalog_ids.some(id => !Number.isSafeInteger(id) || id < 1)) {
    throw new Error('请选择存储位置和至少一个分类')
  }
  return archiveRequest<ArchiveDirectories>(adminToken, 'POST', { location, category_ids, preview,
    ...(catalog_ids.length ? { catalog_ids, ...(provider ? { provider } : {}) } : {}) }, undefined, access)
}

// ---------- 导出 / 导入 ----------

interface BundleDiagnostics {
  missing_documents: string[]
  warnings: string[]
}

export interface BundleBuildResult extends BundleDiagnostics {
  path: string
  bytes: number
  documents: number
  external_documents: number
  includes_external_documents: boolean
  elapsed: number
}

/** 数据包清单摘要；旧包不含缺失原件清单。 */
export interface BundleManifest extends Partial<BundleDiagnostics> {
  format: string
  version: number
  created_at: string
  includes_documents?: boolean
  includes_external_documents?: boolean
  counts: { documents: number; chunks: number }
  embedding: { base_url: string; model: string; dim: number | null }
  source?: { pdf_root: string; db_path: string }
  documents?: { file: string; md5: string; pages: number }[]
}

export interface BundleEntry {
  name: string
  bytes: number
  mtime: string
  manifest: BundleManifest | null
  error?: string
}

export interface ProviderDiff {
  bundle: Record<string, string>
  current: Record<string, string>
  /** 包内与当前不一致的项 */
  changed: Record<string, { bundle: string; current: string }>
}

export interface InspectResult {
  name: string
  manifest: BundleManifest
  /** 包内嵌入服务与当前的差异(数据与模型强绑定,导入可一并应用) */
  provider: ProviderDiff
  /** 勾选「应用包内服务配置」时的阻断原因;空串表示可导入 */
  blocking_if_apply: string
  /** 保留本地服务配置时的阻断原因(模型不一致会不可用) */
  blocking_if_keep: string
}

export interface ImportResult {
  ok: boolean
  documents_written?: number
  documents_skipped?: number
  index_replaced?: boolean
  index_backup?: string | null
  /** 实际写入的嵌入服务配置 */
  provider_applied?: Record<string, string>
  elapsed?: number
  manifest?: BundleManifest
  error?: string
}

export interface ProviderSummary {
  provider: string
  provider_product_id: string
  manufacturer_part_number: string | null
  manufacturer: string | null
  description: string | null
  package: string | null
  product_url: string | null
  datasheet_url: string | null
  id?: number
  product_sign_id?: string
  catalog_id?: number | null
  catalog_name?: string | null
  brand_id?: number | null
  stock_quantity?: number | null
  first_tier_price?: string | null
  first_tier_minimum_quantity?: number | null
  currency?: string | null
}

export interface ProviderAttachment {
  url: string
  name: string | null
  kind: string | null
  size_bytes: number | null
  external?: boolean
  document_id: string
  provider_index: number
  already_imported?: boolean | null
}

export interface ProviderDocumentBinding {
  provider: string
  external_id: string
  document_id: string
  file: string
  md5: string
  sha256: string
  name: string
  kind: string
  model_no: string
  category: string
  size: number
  exists: boolean
  indexed: boolean
}

export interface ProviderDocumentsResponse {
  provider: string
  product_id: string
  attachments: ProviderAttachment[]
  local_documents: ProviderDocumentBinding[]
  warnings?: ApiWarning[]
}

export interface ProviderInfo {
  name: string
  enabled: boolean
  capabilities?: string[]
}

export interface ManualAccess {
  mode: 'trusted' | 'token'
  header: string | null
  available: boolean
}

// 字符串只表示没有声明 manual_access 的旧服务。新服务即使指定管理头也走精简选项接口。
export type ManualAuth = string | (ManualAccess & { token?: string })

const reservedManualHeader = /^x-(?:(?:archive|forwarded|original|http|mcp)-|(?:real-ip|request-id|rewrite-url|method-override|requested-with|admin-token)$)/i

export function manualPolicy(access?: ManualAccess) {
  if (access === undefined) return { mode: 'token', header: 'X-Admin-Token' } as const
  // 只有明确可用且格式正确的策略才能授权；空值或未知模式不能降级到管理头。
  if (access?.available === true) {
    const { mode, header } = access
    if (mode === 'trusted' && header === null) return { mode, header } as const
    if (mode === 'token' && typeof header === 'string' && (header === 'X-Admin-Token'
        || (header.length <= 64 && /^X-[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(header) && !reservedManualHeader.test(header)))) {
      return { mode, header } as const
    }
  }
  return { mode: 'unavailable', header: null } as const
}

export function validManualToken(token: unknown): token is string {
  return typeof token === 'string' && token.length > 0 && !/[^\x20-\x7e]|,/.test(token) && token.trim() === token
}

function manualCredentials(auth: ManualAuth): { token: string; headers: Record<string, string> } {
  const policy = manualPolicy(typeof auth === 'string' ? undefined : auth)
  if (policy.mode === 'unavailable') throw new Error('手册访问配置错误，请联系管理员')
  if (policy.mode === 'trusted') return { token: '', headers: {} }
  const token = typeof auth === 'string' ? auth : auth.token
  if (!token?.trim()) throw new Error(policy.header === 'X-Admin-Token' ? '请填写 ADMIN_TOKEN' : '请填写手册访问令牌')
  if (!validManualToken(token)) throw new Error('手册访问令牌格式无效')
  return { token, headers: { [policy.header]: token } }
}

export type ProviderSort = 0 | 1 | 2 | 6 | 8 | 9
export type ProviderDocumentKind = 'all' | 'spec' | 'cert'

export interface ProviderCatalog {
  catalog_id: number
  name: string
  path: string
  leaf: boolean
}

export interface ProviderFacets {
  brands: { id: number; name: string }[]
  standards: string[]
  arranges: string[]
  params: { code: string; name: string; values: string[] }[]
}

export interface ProviderConditions {
  catalog_id?: number
  preorder?: boolean
  brands?: number[]
  packages?: string[]
  arrange?: string
  params?: string[]
  min_price?: string
  max_price?: string
  facets?: boolean
}

export interface ProviderProductPage {
  candidates: ProviderSummary[]
  total?: number | null
  capped?: boolean
  has_more?: boolean
  facets?: ProviderFacets
  warnings?: ApiWarning[]
}

export const getProviders = () => get<{ providers: ProviderInfo[]; manual_access?: ManualAccess }>('/providers', undefined, 'no-store')

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function stringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string')
}

const manualErrors = new Map([
  ['MANUAL_FORBIDDEN', '请检查手册访问令牌和请求头'],
  ['MANUAL_ACCESS_UNAVAILABLE', '请联系管理员检查手册访问配置'],
  ['ARCHIVE_RULES_UNAVAILABLE', '请联系管理员检查归档规则'],
  ['INGEST_BUSY', '索引任务正在运行，请稍后重试'],
  ['DOCUMENT_IMPORT_FAILED', '请核对附件与本地绑定'],
  ['INVALID_ARGUMENT', '请核对商品、附件和归档选项'],
  ['INVALID_CURSOR', '请重新加载归档选项'],
  ['STALE_CURSOR', '归档选项已变化，请重新加载'],
  ['RESPONSE_TOO_LARGE', '归档响应超过大小上限'],
  ['PROVIDER_RATE_LIMITED', '数据源限流，请稍后重试'],
])
// 同一错误码在不同状态下的处理方式不同，例如附件失效与数据源暂不可用。
const manualStatusHints = new Map([
  ['DOCUMENT_IMPORT_FAILED:422', '请检查 PDF 和归档位置；原厂附件可打开原厂链接核对'],
  ['DOCUMENT_IMPORT_FAILED:503', '数据源繁忙，请稍后重试'],
])

/** 错误页和传输异常也可能回显请求头；手册操作只返回状态与安全错误码。 */
async function manualRequest(path: string, init: RequestInit, token: string): Promise<Response> {
  let response: Response
  try {
    response = await fetch(BASE + path, { ...init, mode: 'same-origin', redirect: 'error', cache: 'no-store' })
  } catch {
    throw new Error('归档请求失败；如已发起导入，请先核对本地绑定，不要自动重试。')
  }
  if (response.status !== 200) {
    let code: string | undefined
    try {
      const value: unknown = await response.json()
      const candidate = isRecord(value) && isRecord(value.error) ? value.error.code : undefined
      if (typeof candidate === 'string' && manualErrors.has(candidate)
          && (!token || !candidate.includes(token))) code = candidate
    } catch { /* 不展示错误响应正文 */ }
    const hint = code && (manualStatusHints.get(`${code}:${response.status}`) ?? manualErrors.get(code))
    throw new ApiError(`HTTP ${response.status}${code ? `: ${code}，${hint}` : ''}`, response.status, code)
  }
  return response
}

const optionFields = new Set(['schema_version', 'default_location', 'locations', 'categories', 'id', 'primary',
  'secondary', 'count', 'total', 'truncated', 'next_cursor', 'continuation', 'type'])
const previewFields = new Set(['schema_version', 'file', 'warnings', 'reused'])
const importFields = new Set(['schema_version', 'ok', 'provider', 'product_id', 'document_id', 'file', 'stored',
  'indexed', 'ingest_started', 'sha256', 'bytes', 'pages', 'warnings', 'pending_indexing'])

async function readManualJson(response: Response, token: string, fields: ReadonlySet<string>): Promise<unknown> {
  try {
    const text = await response.text()
    if (!token) return JSON.parse(text)
    // 在 JSON 解码后检查字符串和未知键；固定字段名和数组下标不属于服务端回显。
    return JSON.parse(text, function (key, value: unknown) {
      if ((typeof value === 'string' && value.includes(token))
          || (!Array.isArray(this) && !fields.has(key) && key.includes(token))) throw new Error()
      return value
    })
  } catch {
    throw new Error('归档响应无效')
  }
}

function archiveOptionsPage(value: unknown): value is ArchiveOptionsPage {
  if (!isRecord(value) || value.schema_version !== 2 || Object.hasOwn(value, 'error')) return false
  const { default_location, locations, categories, count, total, truncated, next_cursor, continuation } = value
  if (typeof default_location !== 'string' || !archiveId.test(default_location)
      || !Array.isArray(locations) || locations.length < 1 || locations.length > 100
      || locations.some(id => typeof id !== 'string' || !archiveId.test(id)) || new Set(locations).size !== locations.length
      || !locations.includes(default_location) || !Array.isArray(categories) || categories.length > 100
      || count !== categories.length || typeof total !== 'number' || !Number.isSafeInteger(total)
      || total < categories.length || total > 2000 || typeof truncated !== 'boolean') return false
  if (truncated) {
    if (typeof next_cursor !== 'string' || !next_cursor || next_cursor.length > 4096
        || (continuation != null && (!isRecord(continuation) || continuation.type !== 'cursor'))) return false
  } else if (next_cursor !== null || continuation != null) return false
  return categories.every(row => isRecord(row) && typeof row.id === 'string' && archiveId.test(row.id)
    && typeof row.primary === 'string' && typeof row.secondary === 'string')
}

/** 各页重复返回位置，仅分类分页。所有页成功后才发布，避免导入时误用不完整的选项。 */
export async function getArchiveOptions(auth: ManualAuth, signal?: AbortSignal): Promise<ArchiveOptions> {
  const { token, headers } = manualCredentials(auth)
  const categories: ArchiveOptions['categories'] = []
  const categoryIds = new Set<string>()
  const cursors = new Set<string>()
  let first: ArchiveOptionsPage | undefined
  let cursor = ''
  for (;;) {
    signal?.throwIfAborted()
    const params = new URLSearchParams({ limit: '100' })
    if (cursor) params.set('cursor', cursor)
    const response = await manualRequest('/providers/archive-options?' + params, { method: 'GET', headers, signal }, token)
    const page = await readManualJson(response, token, optionFields)
    signal?.throwIfAborted()
    if (!archiveOptionsPage(page)) throw new Error('归档选项格式无效，请重新加载')
    const { default_location, locations, total, next_cursor } = page
    if (!first) first = page
    else if (default_location !== first.default_location || total !== first.total
        || JSON.stringify(locations) !== JSON.stringify(first.locations)) {
      throw new Error('归档选项分页元数据不一致，请重新加载')
    }
    for (const row of page.categories) {
      if (categoryIds.has(row.id)) throw new Error('归档选项分类 ID 重复，请检查服务端配置')
      categoryIds.add(row.id)
      categories.push(row)
    }
    if (next_cursor === null) {
      if (categories.length !== total) throw new Error('归档选项分页不完整，请重新加载')
      return { default_location, locations, categories }
    }
    if (!page.count || categories.length >= total || cursors.has(next_cursor)) {
      throw new Error('归档选项分页无效，请重新加载')
    }
    cursors.add(next_cursor)
    cursor = next_cursor
  }
}

export function searchProvider(provider: string, query: string, limit = 30, page = 1, sort: ProviderSort = 0, stock = false) {
  const params = new URLSearchParams({ query, limit: String(limit) })
  // 默认查询仍可交给只接受 query、limit 的旧数据源。
  if (page !== 1) params.set('page', String(page))
  if (sort) params.set('sort', String(sort))
  if (stock) params.set('stock', 'true')
  return get<ProviderProductPage & { query: string }>(`/providers/${encodeURIComponent(provider)}/search?` + params)
}

export function getProviderCatalogs(provider: string, match = '', leaf = false, limit = 30, cursor = '', signal?: AbortSignal) {
  const params = new URLSearchParams({ match, leaf: String(leaf), limit: String(limit) })
  if (cursor) params.set('cursor', cursor)
  return get<{ catalogs: ProviderCatalog[]; count: number; total: number; next_cursor: string | null; truncated: boolean }>(
    `/providers/${encodeURIComponent(provider)}/catalogs?` + params, signal)
}

export function filterProvider(provider: string, options: ProviderConditions & {
  query?: string; limit?: number; page?: number; sort?: ProviderSort
}) {
  const { catalog_id, query, limit = 10, page = 1, sort = 0, preorder = false, facets = false } = options
  const params = new URLSearchParams({
    limit: String(limit), page: String(page), sort: String(sort), preorder: String(preorder), facets: String(facets),
  })
  if (catalog_id != null) params.set('catalog_id', String(catalog_id))
  if (query) params.set('query', query)
  for (const key of ['arrange', 'min_price', 'max_price'] as const) {
    if (options[key]) params.set(key, options[key])
  }
  // 封装名和参数表达式本身都可能含逗号，不能拼接为 CSV。
  for (const key of ['brands', 'packages', 'params'] as const) {
    for (const item of options[key] ?? []) params.append(key, String(item))
  }
  return get<ProviderProductPage>(`/providers/${encodeURIComponent(provider)}/filter?` + params)
}

export const getProviderProduct = (provider: string, productId: string, includePrice = true) =>
  get<{ detail: ProviderSummary & { attributes: Record<string, unknown> }; warnings?: ApiWarning[];
    price_stock: { provider?: string; provider_product_id?: string; stock_quantity: number | null; currency: string;
      price_tiers: { minimum_quantity: number; unit_price: string; end_number?: number }[] } | null }>(
    `/providers/${encodeURIComponent(provider)}/products/${encodeURIComponent(productId)}`
    + (includePrice ? '' : '?include_price=false'))
export function getProviderDocuments(provider: string, productId: string, localOnly = false, kind: ProviderDocumentKind = 'all') {
  const params = new URLSearchParams()
  if (localOnly) params.set('local_only', 'true')
  if (kind !== 'all') params.set('kind', kind)
  return get<ProviderDocumentsResponse>(
    `/providers/${encodeURIComponent(provider)}/products/${encodeURIComponent(productId)}/documents`
    + (params.size ? `?${params}` : ''), undefined, localOnly ? 'no-store' : undefined)
}

/** 仅取服务端文件名的末段；优先 RFC 5987 的 UTF-8 名，不能让响应决定保存路径或扩展名。 */
function attachmentName(disposition: string) {
  const encoded = /(?:^|;)\s*filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i.exec(disposition)?.[1]
  const plain = /(?:^|;)\s*filename\s*=\s*(?:"([^"]*)"|([^;]*))/i.exec(disposition)
  let name = plain?.[1] || plain?.[2] || ''
  if (encoded) {
    try { name = decodeURIComponent(encoded.trim()) } catch { /* 损坏的编码回退到普通文件名 */ }
  }
  const base = name.normalize('NFKC').split(/[\\/]/).pop() ?? ''
  const stem = Array.from(base.replace(/\.pdf$/i, '').replace(/[^\p{L}\p{N}\p{M} ._()+-]/gu, '_'))
    .slice(0, 60).join('').replace(/^[ ._]+|[ ._]+$/g, '')
  return !stem || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(stem) ? 'document.pdf' : `${stem}.pdf`
}

/** 只向本站提交附件标识，不携带上游 URL，也不跟随重定向转发令牌。 */
async function requestProviderDocument(action: 'download' | 'import' | 'archive', provider: string, productId: string,
  documentId: string, auth: ManualAuth, signal?: AbortSignal, choice?: ArchiveChoice) {
  if ([provider, productId, documentId].some((id) => !id.trim() || id === '.' || id === '..')) throw new Error('附件标识无效')
  const { headers, token } = manualCredentials(auth)
  if (action !== 'download' && choice) {
    for (const [name, id] of [['X-Archive-Location', choice.location], ['X-Archive-Category', choice.category]] as const) {
      if (!id) continue
      if (!archiveId.test(id)) throw new Error('归档位置或分类 ID 无效')
      headers[name] = id
    }
  }
  const path = `/providers/${encodeURIComponent(provider)}/products/${encodeURIComponent(productId)}/${action}/${encodeURIComponent(documentId)}`
  const response = await manualRequest(path, { method: action === 'archive' ? 'GET' : 'POST', headers, signal }, token)
  return { response, token }
}

export async function downloadProviderDocument(provider: string, productId: string, documentId: string,
  auth: ManualAuth, signal?: AbortSignal) {
  const { response } = await requestProviderDocument('download', provider, productId, documentId, auth, signal)
  if (response.status !== 200 || !/^application\/pdf(?:\s*;|$)/i.test(response.headers.get('Content-Type') ?? '')) {
    throw new Error('未返回完整的 PDF 文件')
  }
  const blob = await response.blob()
  if (await blob.slice(0, 5).text() !== '%PDF-') throw new Error('下载内容不是有效的 PDF')
  return { blob, filename: attachmentName(response.headers.get('Content-Disposition') ?? '') }
}

/** 只校验可打开的原厂链接；能否取得 PDF 由后端按附件 ID 判定。 */
export function providerExternalUrl(item: ProviderAttachment): string | undefined {
  // URL 构造器还会自动修复缺少斜杠、反斜杠等畸形地址。
  if (!item.external || !/^https?:\/\/[^/\\\s]/i.test(item.url) || /[\\\u0000-\u001f\u007f]/.test(item.url)) return
  try {
    const url = new URL(item.url)
    if (!url.username && !url.password) return url.href
  } catch {
    // 无效链接仅显示附件名。
  }
}
export async function syncProviderDocuments(provider: string, adminToken: string, access?: AdminAccess) {
  const headers = adminHeaders(adminToken, access, '同步索引需要填写 ADMIN_TOKEN')
  if (!provider.trim() || provider === '.' || provider === '..') throw new Error('数据源标识无效')
  const response = await protectedRequest(`/providers/${encodeURIComponent(provider)}/sync`, {
    method: 'POST', headers,
  })
  return response.json() as Promise<{ ok: boolean; started: boolean }>
}
export interface ProviderImportResult {
  schema_version?: 2
  ok: boolean
  provider?: string
  product_id?: string
  requested_product_id?: string
  document_id?: string
  file: string
  stored?: boolean
  indexed: boolean
  ingest_started: boolean
  pending_indexing?: boolean
  pages?: number
  bytes: number
  sha256: string
  warnings?: string[]
}

function relativePdf(file: unknown): file is string {
  return typeof file === 'string' && Array.from(file).length <= 1024 && /\.pdf$/i.test(file)
    && !/[:\\\0]/.test(file) && file.split('/').every(part => part && part !== '.' && part !== '..')
}

function validPreview(value: unknown, strict: boolean): value is ArchivePreview {
  return isRecord(value) && !Object.hasOwn(value, 'error') && relativePdf(value.file)
    && stringArray(value.warnings) && typeof value.reused === 'boolean'
    && (strict ? value.schema_version === 2 : value.schema_version === undefined || value.schema_version === 2)
}

function validImport(value: unknown, provider: string, productId: string, documentId: string, strict: boolean): value is ProviderImportResult {
  if (!isRecord(value) || Object.hasOwn(value, 'error') || value.ok !== true || !relativePdf(value.file)
      || typeof value.indexed !== 'boolean' || typeof value.ingest_started !== 'boolean'
      || !Number.isSafeInteger(value.bytes) || (value.bytes as number) <= 0
      || typeof value.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(value.sha256)
      || (value.warnings !== undefined && !stringArray(value.warnings))
      || (value.pending_indexing !== undefined && typeof value.pending_indexing !== 'boolean')
      || (value.pending_indexing === true && value.ingest_started)
      || (value.stored !== undefined && typeof value.stored !== 'boolean')
      || (value.pages !== undefined && (!Number.isSafeInteger(value.pages) || (value.pages as number) <= 0))) return false
  // New backends explicitly correlate adapter-normalized IDs. The old LCSC
  // response had no echoed request ID, so preserve that one documented legacy exception.
  const sameProduct = value.requested_product_id !== undefined
    ? value.requested_product_id === productId && typeof value.product_id === 'string' && !!value.product_id.trim()
    : value.product_id === productId || (provider === 'lcsc' && typeof value.product_id === 'string'
      && value.product_id.toUpperCase() === productId.toUpperCase())
  return (value.schema_version === 2 || (!strict && value.schema_version === undefined))
    && (value.provider === provider || (!strict && value.provider === undefined))
    && (sameProduct || (!strict && value.product_id === undefined && value.requested_product_id === undefined))
    && (value.document_id === documentId || (!strict && value.document_id === undefined))
    && (!strict || typeof value.stored === 'boolean')
}

export async function previewProviderDocument(provider: string, productId: string, documentId: string,
  auth: ManualAuth, choice?: ArchiveChoice, signal?: AbortSignal) {
  const { response, token } = await requestProviderDocument('archive', provider, productId, documentId, auth, signal, choice)
  const value = await readManualJson(response, token, previewFields)
  if (!validPreview(value, typeof auth !== 'string')) throw new Error('预览响应无效，请核对 PDF 相对路径和归档信息')
  return value
}
export async function importProviderDocument(provider: string, productId: string, documentId: string,
  auth: ManualAuth, choice?: ArchiveChoice) {
  const { response, token } = await requestProviderDocument('import', provider, productId, documentId, auth, undefined, choice)
  const value = await readManualJson(response, token, importFields)
  if (!validImport(value, provider, productId, documentId, typeof auth !== 'string')) throw new Error('导入响应无效')
  return value
}

export const configExportUrl = () => `${BASE}/export/config`

export interface ConfigImportPreview {
  ok: boolean
  revision: string
  changes: { name: string; label: string; current: unknown; value: unknown; risk: string; effect: string }[]
  warnings: string[]
}

/** 预检只读，差异、类型/范围和修订由后端计算。 */
export const inspectConfigImport = (payload: unknown) =>
  post<ConfigImportPreview>('/import/config/inspect', payload)

/** 把明确预检和确认过的配置 JSON 推给后端应用，后端仍重新验证。 */
export const importConfig = (payload: unknown) =>
  post<{ ok: boolean; specs: Record<string, ConfigSpec> }>('/import/config', payload)

export const listBundles = () => get<BundleEntry[]>('/export/bundles')
export const buildBundle = (includeDocs: boolean, level: number, includeExternal = false) =>
  post<BundleBuildResult>(
    `/export/bundle?include_docs=${includeDocs}&include_external=${includeExternal}&level=${level}`)

export function bundleWarning(result: Partial<BundleDiagnostics>) {
  const missing = result.missing_documents ?? []
  const warnings = result.warnings ?? []
  if (!missing.length && !warnings.length) return null
  const examples = missing.slice(0, 3).join('、') + (missing.length > 3 ? ' 等' : '')
  return {
    title: missing.length ? `缺少 ${missing.length} 份原件` : '数据包有警告',
    detail: warnings.join('；') || `以下原件未打包：${examples}`,
  }
}
export const deleteBundle = (name: string) =>
  del<{ ok: boolean }>(`/export/bundle?name=${encodeURIComponent(name)}`)
export const bundleDownloadUrl = (name: string) =>
  `${BASE}/export/download?name=${encodeURIComponent(name)}`

export const inspectBundle = (name: string) =>
  post<InspectResult>('/import/inspect', { name })
export function bundleImportBlocker(
  check: Pick<InspectResult, 'blocking_if_apply' | 'blocking_if_keep'>,
  restoreDocs: boolean, replaceIndex: boolean, applyProvider: boolean,
): string {
  // blocking_if_apply 只含通用格式/版本校验；保留本地模型时才额外校验向量分区。
  if (!replaceIndex) return check.blocking_if_apply || (restoreDocs ? '' : '未指定要恢复的内容')
  return applyProvider ? check.blocking_if_apply : check.blocking_if_keep
}

export const applyBundle = (
  name: string, restoreDocs: boolean, replaceIndex: boolean, applyProvider: boolean,
) => post<ImportResult>('/import/bundle', {
  name, restore_docs: restoreDocs, replace_index: replaceIndex, apply_provider: replaceIndex && applyProvider,
})
