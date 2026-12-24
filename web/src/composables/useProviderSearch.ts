import { computed, onScopeDispose, ref, shallowReactive, shallowRef, watch } from 'vue'
import {
  downloadProviderDocument, filterProvider, getArchive, getArchiveOptions, getProviderDocuments, getProviderProduct,
  importProviderDocument, manualPolicy, previewProviderDocument, providerExternalUrl, searchProvider, validManualToken,
  type ArchiveChoice, type ArchivePreview, type ManualAccess, type ManualAuth,
  type ApiWarning, type ProviderAttachment, type ProviderConditions, type ProviderDocumentBinding,
  type ProviderDocumentKind, type ProviderDocumentsResponse, type ProviderProductPage, type ProviderSort,
  type ProviderSummary,
} from '../api.ts'
import { categoryOptions, checkArchiveConfig, locationOptions, relativePath } from '../archive.ts'

type Messages = Record<'success' | 'info' | 'warning' | 'error', (text: string) => void>
type Product = Awaited<ReturnType<typeof getProviderProduct>>
type QueryOptions = { limit?: number; sort?: ProviderSort; stock?: boolean; filter?: ProviderConditions }
type SearchResult = ProviderProductPage & { query: string; options: QueryOptions; page: number; limit: number }
export type ProviderSelection = {
  localOnly: boolean
  includePrice: boolean
  kind: ProviderDocumentKind
  item: ProviderSummary
  detail: Product['detail'] | null
  price_stock: Product['price_stock']
  documents: ProviderDocumentsResponse
  productWarnings: ApiWarning[]
  readonly warnings: ApiWarning[]
  readonly localStateUnknown: boolean
  detailError: string
  documentsError: string
  localError: string
}

const localStateWarning = new Set(['BINDINGS_UNAVAILABLE', 'PENDING_UNAVAILABLE'])

function matchesSelection(item: ProviderSummary, documents: ProviderDocumentsResponse) {
  return documents.provider === item.provider && documents.product_id === item.provider_product_id
    && documents.local_documents.every((row) =>
      (!row.provider || row.provider === item.provider) && (!row.external_id || row.external_id === item.provider_product_id))
}

function isCurrentAttachment(target: ProviderSelection, item: ProviderAttachment) {
  return !target.localOnly && target.documents.attachments.includes(item)
    && (!item.external || !!providerExternalUrl(item))
}

function canImportAttachment(target: ProviderSelection, item: ProviderAttachment) {
  if (target.localStateUnknown || !item.document_id || !isCurrentAttachment(target, item)) return false
  const binding = target.documents.local_documents.find(row => row.document_id === item.document_id)
  return !binding?.indexed && (!item.already_imported || !!binding)
}

function savePdf({ blob, filename }: Awaited<ReturnType<typeof downloadProviderDocument>>) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  try {
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

export function useProviderSearch(message: Messages, save = savePdf) {
  const provider = ref('')
  const result = shallowRef<SearchResult | null>(null)
  const candidates = computed(() => result.value?.candidates ?? [])
  const hasMore = computed(() => {
    const data = result.value
    if (!data || data.page >= 150) return false
    return data.has_more ?? (data.total != null && !data.capped ? data.page * data.limit < data.total : data.candidates.length >= data.limit)
  })
  const selected = shallowRef<ProviderSelection | null>(null)
  const searching = ref(false)
  const selecting = ref('')
  const importing = ref('')
  const downloading = ref('')
  let download: AbortController | undefined
  const refreshing = ref(false)

  // 即使切回相同的数据源或商品，旧请求也不能再提交结果或结束新请求的加载状态。
  let revision = 0
  function clearSelection() {
    revision++
    selected.value = null
    selecting.value = ''
    importing.value = ''
    download?.abort()
    downloading.value = ''
    refreshing.value = false
  }
  function clearSearch() {
    clearSelection()
    result.value = null
    searching.value = false
  }
  watch(provider, clearSearch, { flush: 'sync' })
  onScopeDispose(clearSearch)

  async function search(input: string, options: QueryOptions = {}, page = 1) {
    const previous = result.value
    clearSearch()
    const query = input.trim()
    const { filter, sort, stock, limit = filter ? 10 : 30 } = options
    if (!provider.value) return message.warning("请选择数据源")
    if (!query && !filter?.catalog_id) return message.warning(filter ? '请选择分类或输入关键词' : '请输入型号或商品编号')
    const request = revision
    searching.value = true
    try {
      const response = filter
        ? await filterProvider(provider.value, { ...filter, query, limit, page, sort })
        : await searchProvider(provider.value, query, limit, page, sort, stock)
      if (request !== revision) return
      result.value = { ...response, query, options, page, limit }
      if (!response.candidates.length) message.info('没有候选商品')
    } catch (e) {
      if (request !== revision) return
      if (previous?.options === options) result.value = previous
      message.error(`查询失败:${(e as Error).message}`)
    } finally {
      if (request === revision) searching.value = false
    }
  }

  // 翻页沿用上次提交的条件，而不是尚在编辑的表单。
  function turnPage(step: -1 | 1) {
    const last = result.value
    if (!last || searching.value || (step < 0 ? last.page === 1 : !hasMore.value)) return
    return search(last.query, last.options, last.page + step)
  }

  async function loadProduct(target: ProviderSelection) {
    const { provider, provider_product_id: id } = target.item
    try {
      const product = await getProviderProduct(provider, id, target.includePrice)
      if (selected.value !== target) return
      if (product.detail.provider !== provider || product.detail.provider_product_id !== id) {
        throw new Error('商品详情与当前选择不一致')
      }
      target.detail = product.detail
      target.productWarnings = product.warnings ?? []
      const price = target.includePrice ? product.price_stock : null
      if ((price?.provider && price.provider !== provider) || (price?.provider_product_id && price.provider_product_id !== id)) {
        target.productWarnings = [...target.productWarnings, { code: 'PRICE_MISMATCH', message: '价格与库存不属于当前商品，已隐藏' }]
      } else {
        target.price_stock = price
      }
    } catch (e) {
      if (selected.value === target) target.detailError = `读取商品详情失败：${(e as Error).message}`
    }
  }

  async function loadDocuments(target: ProviderSelection) {
    const { item } = target
    try {
      const documents = await getProviderDocuments(item.provider, item.provider_product_id, false, target.kind)
      if (selected.value !== target) return
      if (!matchesSelection(item, documents)) {
        target.documentsError = '附件与当前选择不一致'
        return
      }
      target.documents = documents
    } catch (e) {
      if (selected.value !== target) return
      target.documentsError = `读取附件失败：${(e as Error).message}`
      await loadLocal(target)
    }
  }

  function selection(item: ProviderSummary, localOnly: boolean, documents?: ProviderDocumentsResponse) {
    // 选择对象本身就是本次请求的身份；浅响应式保留候选和附件的对象身份。
    return shallowReactive<ProviderSelection>({
      item, localOnly, includePrice: !localOnly, kind: 'all', detail: null, price_stock: null, productWarnings: [],
      documents: documents ?? { provider: item.provider, product_id: item.provider_product_id, attachments: [], local_documents: [] },
      get warnings() { return [...this.productWarnings, ...(this.documents.warnings ?? [])] },
      get localStateUnknown() { return (this.documents.warnings ?? []).some((w: ApiWarning) => localStateWarning.has(w.code)) },
      detailError: '', documentsError: '', localError: '',
    })
  }

  async function lookupLocal(input: string) {
    clearSearch()
    const id = input.trim()
    if (!id) return message.warning('仅查本地时请输入完整商品编号')
    const request = revision
    refreshing.value = true
    try {
      const docs = await getProviderDocuments(provider.value, id, true)
      if (request !== revision) return
      const item: ProviderSummary = {
        provider: provider.value, provider_product_id: docs.product_id,
        manufacturer_part_number: docs.local_documents[0]?.model_no || null,
        manufacturer: null, description: null, package: null, product_url: null, datasheet_url: null,
      }
      if (docs.product_id.toLowerCase() !== id.toLowerCase() || !matchesSelection(item, docs)) {
        throw new Error('本地绑定与当前编号不一致')
      }
      selected.value = selection(item, true, docs)
      if (!docs.local_documents.length && !docs.warnings?.length) message.info('该编号暂无本地关联手册')
    } catch (e) {
      if (request === revision) message.error(`本地查询失败：${(e as Error).message}`)
    } finally {
      if (request === revision) refreshing.value = false
    }
  }

  async function selectProduct(item: ProviderSummary, localOnly = false, capabilities?: string[],
    includePrice = true, kind: ProviderDocumentKind = 'all') {
    if (item.provider !== provider.value || !candidates.value.includes(item) || !item.provider_product_id?.trim()) return
    if (localOnly && selected.value?.item === item && !selecting.value) {
      selected.value.localOnly = true
      selected.value.kind = 'all'
      return refreshLocalDocuments()
    }
    clearSelection()
    const target = selection(item, localOnly)
    selected.value = target
    if (localOnly) return loadLocal(target)
    target.includePrice = includePrice && (!capabilities || capabilities.includes('price_stock'))
    target.kind = kind
    selecting.value = item.provider_product_id
    // 各自发布结果，慢请求或故障不阻塞另一侧。旧版服务未声明能力时沿用原行为。
    await Promise.all([
      !capabilities || capabilities.includes('product') ? loadProduct(target) : null,
      !capabilities || capabilities.includes('attachments') ? loadDocuments(target) : loadLocal(target),
    ])
    if (selected.value === target) selecting.value = ''
  }

  async function loadLocal(target: ProviderSelection) {
    if (selected.value !== target || refreshing.value) return
    refreshing.value = true
    target.localError = ''
    try {
      const { item, documents } = target
      const local = await getProviderDocuments(item.provider, item.provider_product_id, true, target.kind)
      if (selected.value !== target) return
      if (!matchesSelection(item, local)) throw new Error('本地绑定与当前选择不一致')
      const warnings = local.warnings ?? []
      // 两种本地清单故障都不能用返回的空数组或 indexed=false 覆盖已知状态。
      const unavailable = warnings.some((w) => localStateWarning.has(w.code))
      const rows = unavailable ? documents.local_documents : local.local_documents
      const bound = new Set(rows.filter((row) => row.exists !== false).map((row) => row.document_id))
      target.documents = {
        ...documents, local_documents: rows,
        attachments: unavailable ? documents.attachments : documents.attachments.map((row) => {
          const imported = bound.has(row.document_id)
          return imported === !!row.already_imported ? row : { ...row, already_imported: imported }
        }),
        warnings: [...(documents.warnings ?? []).filter((w) => !localStateWarning.has(w.code)), ...warnings],
      }
    } catch (e) {
      if (selected.value === target) target.localError = `刷新本地绑定失败：${(e as Error).message}`
    } finally {
      if (selected.value === target) refreshing.value = false
    }
  }

  async function refreshLocalDocuments() {
    if (selected.value && !selecting.value && !importing.value) await loadLocal(selected.value)
  }

  const localQuery = computed(() => {
    const target = selected.value
    if (!target) return null
    const files = target.documents.local_documents.filter((row) => row.indexed && row.exists !== false).map((row) => row.file)
    if (!files.length) return null
    const models = new Set(target.documents.local_documents
      .filter(row => row.indexed && row.exists !== false && row.model_no).map(row => row.model_no))
    const boundModel = models.size === 1 ? [...models][0] : undefined
    return {
      query: boundModel || target.detail?.manufacturer_part_number || target.item.manufacturer_part_number
        || result.value?.query || target.item.provider_product_id,
      files: JSON.stringify([...new Set(files)]),
      ...(target.localOnly ? { local_only: 'true' } : {}),
    }
  })

  async function importDocument(item: ProviderAttachment | ProviderDocumentBinding, auth: ManualAuth, choice?: ArchiveChoice) {
    const target = selected.value
    if (!target || importing.value || refreshing.value || !item.document_id) return
    // 只接受当前选择返回的对象。待索引的本地绑定即使上游清单不可用，也可以重试。
    if ('indexed' in item) {
      if (target.localStateUnknown || !target.documents.local_documents.includes(item) || !item.exists || item.indexed) return
      choice = undefined
    } else if (!canImportAttachment(target, item)) return
    importing.value = item.document_id
    try {
      const { provider, provider_product_id: id } = target.item
      const status = await importProviderDocument(provider, id, item.document_id, auth, choice)
      if (selected.value !== target) return
      if (status.warnings?.length) message.warning(status.warnings.join('；'))
      if (status.ingest_started) message.success('手册已关联，已启动定向索引')
      else if (status.pending_indexing) message.warning('手册已关联，待索引。请稍后刷新状态或重试索引。')
      else if (status.indexed) message.success('手册已关联且已索引，可直接检索')
      else message.info('手册已关联，索引状态尚未确认')
      await loadLocal(target)
    } catch (e) {
      if (selected.value === target) message.error(`导入失败:${(e as Error).message}`)
    } finally {
      if (selected.value === target) importing.value = ''
    }
  }

  async function downloadDocument(item: ProviderAttachment, auth: ManualAuth) {
    const target = selected.value
    if (!target || downloading.value || !item.document_id || !isCurrentAttachment(target, item)) return
    downloading.value = item.document_id
    const controller = new AbortController()
    download = controller
    try {
      const { provider, provider_product_id: id } = target.item
      const file = await downloadProviderDocument(provider, id, item.document_id, auth, controller.signal)
      if (selected.value !== target || target.localOnly || controller.signal.aborted) return
      save(file)
      message.success('已请求浏览器保存 PDF，未导入资料库')
    } catch (e) {
      if (selected.value === target && !target.localOnly) message.error(`下载失败：${(e as Error).message}`)
    } finally {
      if (download === controller) {
        downloading.value = ''
        download = undefined
      }
    }
  }

  return { provider, result, candidates, hasMore, selected, localQuery, searching, selecting, importing, downloading, refreshing,
    search, clearSearch, turnPage, lookupLocal, selectProduct, importDocument, downloadDocument, refreshLocalDocuments }
}

/** 手册令牌只在当前页面有效，不能从同步或规则编辑的管理令牌推导。 */
export function useProviderArchive(search: ReturnType<typeof useProviderSearch>, message: Messages,
  supportsArchive: () => boolean = () => false) {
  const { selected, provider, importing, refreshing } = search
  const manualAccess = shallowRef<ManualAccess>()
  const manualToken = ref('')
  const policy = computed(() => manualPolicy(manualAccess.value))
  const manualReady = computed(() => policy.value.mode === 'trusted'
    || (policy.value.mode === 'token' && validManualToken(manualToken.value)))
  const manualAuth = computed<ManualAuth>(() => manualAccess.value === undefined
    ? manualToken.value : { ...manualAccess.value, token: manualToken.value })
  const location = ref<string | null>(null)
  const category = ref<string | null>(null)
  const choices = shallowRef<{
    locations: ReturnType<typeof locationOptions>; categories: ReturnType<typeof categoryOptions>; defaultLabel?: string
  }>()
  const loading = ref(false)
  const previewing = ref('')
  const preview = shallowRef<ArchivePreview & { item: ProviderAttachment; choice: ArchiveChoice }>()
  let loadRequest: AbortController | undefined
  let previewRequest: AbortController | undefined

  function cancelPreview() {
    previewRequest?.abort()
    previewing.value = ''
    preview.value = undefined
  }

  function clearChoices() {
    loadRequest?.abort()
    loading.value = false
    choices.value = undefined
    location.value = category.value = null
    cancelPreview()
  }

  watch([provider, manualAccess], () => { manualToken.value = '' }, { flush: 'sync' })
  watch([provider, manualAuth], clearChoices, { flush: 'sync' })
  watch(selected, () => { category.value = null }, { flush: 'sync' })
  watch([selected, () => selected.value?.localOnly, location, category, refreshing, importing], cancelPreview, { flush: 'sync' })
  onScopeDispose(() => {
    manualToken.value = ''
    clearChoices()
  })

  async function loadChoices() {
    if (!supportsArchive() || loading.value || importing.value) return
    clearChoices()
    const request = loadRequest = new AbortController()
    const auth = manualAuth.value
    loading.value = true
    try {
      const rules = typeof auth === 'string'
        ? checkArchiveConfig(await getArchive(auth, request.signal)).rules
        : await getArchiveOptions(auth, request.signal)
      if (request.signal.aborted) return
      const locations = locationOptions(rules)
      choices.value = { locations, categories: categoryOptions(rules),
        defaultLabel: locations.find(item => item.value === rules.default_location)?.label }
    } catch (e) {
      if (!request.signal.aborted) message.error(`加载归档选项失败：${(e as Error).message}`)
    } finally {
      if (!request.signal.aborted) loading.value = false
    }
  }

  async function previewDocument(item: ProviderAttachment) {
    const target = selected.value
    if (!target || !supportsArchive() || importing.value || refreshing.value || loading.value
        || !canImportAttachment(target, item)) return
    const choice = { location: location.value || undefined, category: category.value || undefined }
    if ((choice.location && !choices.value?.locations.some(option => option.value === choice.location))
        || (choice.category && !choices.value?.categories.some(option => option.value === choice.category))) {
      return message.warning('请重新加载归档选项')
    }
    cancelPreview()
    const request = previewRequest = new AbortController()
    previewing.value = item.document_id
    try {
      const result = await previewProviderDocument(provider.value, target.item.provider_product_id, item.document_id,
        manualAuth.value, choice, request.signal)
      if (request.signal.aborted) return
      if (!relativePath(result.file)) throw new Error('未收到有效的相对路径')
      preview.value = { ...result, item, choice }
    } catch (e) {
      if (!request.signal.aborted) message.error(`预览归档路径失败：${(e as Error).message}`)
    } finally {
      if (!request.signal.aborted) previewing.value = ''
    }
  }

  function confirmPreview(item: ProviderAttachment) {
    if (!supportsArchive() || preview.value?.item !== item) return
    return search.importDocument(item, manualAuth.value, preview.value.choice)
  }

  return { manualAccess, manualToken, policy, manualReady, manualAuth, location, category, choices, loading, previewing, preview,
    loadChoices, clearChoices, previewDocument, cancelPreview, confirmPreview }
}
