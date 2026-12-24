/** Standalone Books REST adapter. It never passes native paths. */
export interface CollectionProfile {
  mode: 'fts'
  rerank: false
  ocr: false
  embedding: false
  lexicon: string
  top_k: number
  max_per_doc: number
  candidate_pool: number
  max_chars: number
  max_file_bytes: number
}
export type CollectionMode = 'fts' | 'exact' | 'quantity' | 'graph'
export type CollectionMatch = 'all' | 'any' | 'natural'
export interface CollectionSummary {
  id: string
  kind: 'books'
  root_count: number
  roots: Array<{ id: string; source: string }>
  roots_truncated: boolean
  capabilities: string[]
  profile: CollectionProfile
}
export interface CollectionCatalog {
  schema_version: 1
  enabled: boolean
  available: boolean
  collections: CollectionSummary[]
  warnings: string[]
}
export interface CollectionStatus extends CollectionSummary {
  state: 'ready' | 'uninitialized' | 'unavailable'
  generation: number | null
  indexed_documents: number | null
  indexed_blocks: number | null
  indexed_source_bytes: number | null
  index_database_bytes: number | null
  format_counts: Array<{ format: string; documents: number }>
  root_counts: Array<{ root_id: string; documents: number }>
  categories: string[][]
  categories_truncated: boolean
  quantity_options?: Array<{ concept: string; units: string[] }>
  warnings: string[]
}
export interface CollectionScope {
  root_id?: string
  source?: string
  category?: string[]
  source_category?: string[]
  doc_id?: string
}
export interface BooksDoc {
  collection: string
  doc_id: string
  file: string
  title: string
  root_id: string
  source: string
  category: string[]
  source_category: string[]
  format: string
  blocks: number
  version_id: string
  source_sha256: string
  source_status: string
}
export interface BooksLocator {
  format: string
  page_basis: string
  spine_index: number
  block_index: number
  physical_page?: number
  member: string
  fragment: string
  normalized_start: number
  normalized_end: number
  text_sha256: string
  source_sha256: string
}
export interface BooksHit extends BooksDoc {
  block_id: string
  locator: BooksLocator
  rank: number
  heading_path?: string[]
  snippet: string
  snippet_truncated: boolean
  quantity_status?: 'literal_match' | 'unknown'
  graph_trace?: { retrieval_only: boolean; hops: number }
}
export interface BooksRead extends BooksDoc {
  block_id: string
  locator: BooksLocator
  text: string
  source_status: 'locator_verified'
}
export interface CollectionDocuments {
  generation: number
  documents: BooksDoc[]
  next_cursor: string | null
  omitted_for_budget: number
}
export type QuantityOp = 'eq' | 'lt' | 'le' | 'gt' | 'ge' | 'between'
export interface QuantityRequest {
  concept: string
  op: QuantityOp
  value: string
  unit: string
  upper?: string
}
export interface CollectionSearch {
  generation: number
  mode: CollectionMode
  results?: BooksHit[]
  matches?: BooksHit[]
  unknown?: BooksHit[]
  skipped_sources?: Array<{ doc_id: string; status: string }>
  omitted_for_budget: number | Record<string, number>
  note?: string
  graph?: unknown
  truncated?: boolean
  skipped_unverified_or_stale?: number
}

type Params = Record<string, string | number | boolean | string[] | undefined>
export interface SearchOptions extends CollectionScope {
  query: string
  mode?: CollectionMode
  match?: CollectionMatch
  top_k?: number
  quantity?: QuantityRequest
}
export function queryParams(params: Params = {}): string {
  const q = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      if (!value.length) q.append(key, '')
      else value.forEach(part => q.append(key, part))
    } else if (value !== undefined) q.set(key, String(value))
  }
  return q.size ? '?' + q.toString() : ''
}
class CollectionApiError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'CollectionApiError'
    this.code = code
  }
}
async function request<T>(path: string, params?: Params, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/collections' + path + queryParams(params), {
    signal, cache: 'no-store', redirect: 'error', mode: 'same-origin',
  })
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new CollectionApiError(payload?.error?.code ?? 'HTTP_' + response.status,
      payload?.error?.message ?? ('知识库请求失败（HTTP ' + response.status + '）'))
  }
  const payload = await response.json()
  if (payload?.schema_version !== 1) {
    throw new CollectionApiError('COLLECTION_SCHEMA_UNSUPPORTED', '服务端未提供兼容的独立知识库 API')
  }
  return payload as T
}
function cid(id: string): string {
  return '/' + encodeURIComponent(id)
}
export function getCollectionCatalog(signal?: AbortSignal) {
  return request<CollectionCatalog>('', {}, signal)
}
export function getCollectionStatus(id: string, signal?: AbortSignal) {
  return request<CollectionStatus>(cid(id) + '/status', {}, signal)
}
export function listCollectionDocuments(id: string, scope: CollectionScope, cursor = '', signal?: AbortSignal) {
  return request<CollectionDocuments>(cid(id) + '/documents', { ...scope, cursor, limit: 30 }, signal)
}
export function searchCollection(id: string, options: SearchOptions, signal?: AbortSignal) {
  const { quantity, ...params } = options
  return request<CollectionSearch>(cid(id) + '/search', { ...params, ...quantity }, signal)
}
export async function readCollectionBlock(id: string, hit: BooksHit, signal?: AbortSignal) {
  const result = await request<BooksRead>(cid(id) + '/read', {
    doc_id: hit.doc_id, block_id: hit.block_id, expected_version: hit.version_id,
  }, signal)
  // Never surface stale text as verified, even if a mismatched old server is used.
  if (result.source_status !== 'locator_verified' || result.collection !== id
      || result.doc_id !== hit.doc_id || result.block_id !== hit.block_id
      || result.version_id !== hit.version_id || result.source_sha256 !== hit.source_sha256
      || result.locator?.text_sha256 !== hit.locator?.text_sha256) {
    throw new CollectionApiError('COLLECTION_EVIDENCE_STALE', '证据回读身份不一致，不能引用旧片段')
  }
  return result
}
export function locatorLabel(locator: BooksLocator): string {
  if (locator.format === 'pdf' && locator.page_basis === 'physical' && locator.physical_page) {
    return 'PDF 物理第 ' + locator.physical_page + ' 页 · 块 ' + locator.block_index
  }
  const label = { epub: 'EPUB 阅读顺序', html: 'HTML 语义单元', txt: '文本段', md: 'Markdown 章节' }[locator.format] ?? '语义单元'
  return label + ' ' + locator.spine_index + ' · 块 ' + locator.block_index
}
