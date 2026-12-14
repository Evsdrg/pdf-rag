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

export interface Stats {
  indexed: boolean
  files: number
  chunks: number
  categories: { name: string; chunks: number }[]
  last_index: string | null
  history: HistoryEntry[]
  skipped: string[]
  vectors?: VectorStatus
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
  selected?: boolean
}

export interface IndexHealth {
  status: 'ok' | 'degraded' | 'missing' | 'unknown' | string
  warnings: ApiWarning[]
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
  health?: IndexHealth
  checked_at: string
}

export interface IngestState {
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
  chunk_id: string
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
  score: number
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
  warnings: ApiWarning[]
  notice: string
  structured: StructuredDiagnostics
  timings_ms: SearchTimings
  upstream: UpstreamDiagnostics
  cached: boolean
  truncated: boolean
  continuation_hint: string
}

export interface PageResponse {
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
  product?: string
  kind?: 'pdf' | 'md'
  c_id: string
  pages: number
  chunks: number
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
}

export interface ConfigPayload {
  specs: Record<string, ConfigSpec>
  groups: string[]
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

async function postWithHeader<T>(path: string, header: string, value: string): Promise<T> {
  const r = await fetch(BASE + path, { method: 'POST', headers: { [header]: value } })
  if (!r.ok) throw await apiError(r)
  return r.json() as Promise<T>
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
  const message = detail?.error?.message ?? detail?.detail ?? `${r.status} ${r.statusText}`
  return new ApiError(message, r.status, detail?.error?.code)
}

export const getState = () => get<IngestState>('/state')
export const getStats = () => get<Stats>('/stats')
export const getLibraryStatus = (signal?: AbortSignal) =>
  get<LibraryStatus>('/v2/status', signal)
export const getCategories = async () =>
  (await get<{ categories: string[] }>('/v2/categories')).categories
export async function getFiles(category?: string): Promise<FileEntry[]> {
  const files: FileEntry[] = []
  let cursor = ''
  do {
    const params = new URLSearchParams({ limit: '100' })
    if (category) params.set('category', category)
    if (cursor) params.set('cursor', cursor)
    const batch = await get<{ files: FileEntry[]; next_cursor: string | null }>('/v2/files?' + params)
    files.push(...batch.files)
    cursor = batch.next_cursor ?? ''
  } while (cursor)
  return files
}

// ---------- SWR(stale-while-revalidate)----------
// 文件库/资料库这类页面每次切入都全量重拉没有意义:数据只在 ingest 后变化,
// 而后端已按 table.version 缓存了派生结果,网络往返仍是纯开销。
// 这里保留最近一次成功结果:再次进入先用旧值立即渲染,同时后台刷新覆盖。
// 只用于"可容忍短暂陈旧"的只读列表;检索/读页等强时效请求不走缓存。
const swr = new Map<string, { at: number; value: unknown }>()
const SWR_TTL_MS = 5 * 60 * 1000

/**
 * 先交付缓存的旧值(若有),再后台刷新并回调新值。
 * 无缓存时等待请求完成;TTL 内且已有缓存则不再发请求。
 */
export function getSWR<T>(
  key: string,
  fetcher: () => Promise<T>,
  onFresh: (v: T) => void,
): Promise<void> {
  const hit = swr.get(key)
  if (hit) {
    onFresh(hit.value as T)                       // 先给旧值,页面立即可用
    if (Date.now() - hit.at < SWR_TTL_MS) return Promise.resolve()
  }
  return fetcher().then((v) => {
    swr.set(key, { at: Date.now(), value: v })
    onFresh(v)
  })
}

/** 手动失效(ingest 完成、主动刷新时用) */
export function invalidateSWR(prefix = '') {
  for (const k of [...swr.keys()]) if (k.startsWith(prefix)) swr.delete(k)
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

export const searchDocs = (
  q: string, category?: string, topK = 5, mode = 'mixed', rerank = true,
  file?: string, maxPerDoc = 0, signal?: AbortSignal, structured = false, files?: string[],
) => {
  const params = new URLSearchParams({
    query: q, top_k: String(topK), mode, rerank: String(rerank), structured: String(structured),
  })
  if (category) params.set('category', category)
  if (file) params.set('file', file)
  if (maxPerDoc > 0) params.set('max_per_doc', String(maxPerDoc))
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

export const getConfig = () => get<ConfigPayload>('/config')
export const saveConfig = (values: Record<string, unknown>) =>
  put<{ ok: boolean; specs: Record<string, ConfigSpec> }>('/config', { values })
export const resetConfig = (names?: string[]) =>
  post<{ ok: boolean; specs: Record<string, ConfigSpec> }>('/config/reset',
    names ? { names } : {})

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
  catalog_id?: number
  catalog_name?: string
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

export const getProviders = () => get<{ providers: ProviderInfo[] }>('/providers')
export const searchProvider = (provider: string, query: string, limit = 30) =>
  get<{ query: string; candidates: ProviderSummary[] }>(
    `/providers/${encodeURIComponent(provider)}/search?` +
    new URLSearchParams({ query, limit: String(limit) }))
export const getProviderProduct = (provider: string, productId: string) =>
  get<{ detail: ProviderSummary & { attributes: Record<string, unknown> }; warnings?: ApiWarning[];
    price_stock: { provider?: string; provider_product_id?: string; stock_quantity: number | null; currency: string;
      price_tiers: { minimum_quantity: number; unit_price: string; end_number?: number }[] } | null }>(
    `/providers/${encodeURIComponent(provider)}/products/${encodeURIComponent(productId)}`)
export const getProviderDocuments = (provider: string, productId: string, localOnly = false) =>
  get<ProviderDocumentsResponse>(
    `/providers/${encodeURIComponent(provider)}/products/${encodeURIComponent(productId)}/documents`
    + (localOnly ? '?local_only=true' : ''), undefined, localOnly ? 'no-store' : undefined)

/** 原厂外链仅供用户打开，不经下载接口代取。 */
export function providerExternalUrl(item: ProviderAttachment): string | undefined {
  if (!item.external) return
  try {
    const url = new URL(item.url)
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href
  } catch {
    // 无效链接仅显示附件名。
  }
}
export const syncProviderDocuments = (provider: string, adminToken: string) =>
  postWithHeader<{ ok: boolean; started: boolean }>(
    `/providers/${encodeURIComponent(provider)}/sync`, 'X-Admin-Token', adminToken)
export const importProviderDocument = (provider: string, productId: string,
  documentId: string, adminToken: string) => postWithHeader<{
    ok: boolean; provider?: string; product_id?: string; document_id?: string
    file: string; indexed: boolean; ingest_started: boolean;
    pending_indexing?: boolean; pages?: number; bytes: number; sha256: string
  }>(`/providers/${encodeURIComponent(provider)}/products/${encodeURIComponent(productId)}/import/${encodeURIComponent(documentId)}`,
    'X-Admin-Token', adminToken)

export const configExportUrl = () => `${BASE}/export/config`

/** 把本地配置 JSON 推给后端应用 */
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
