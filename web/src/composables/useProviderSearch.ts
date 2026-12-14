import { computed, onScopeDispose, ref, shallowReactive, shallowRef, watch } from 'vue'
import {
  getProviderDocuments, getProviderProduct, importProviderDocument, searchProvider,
  type ApiWarning, type ProviderAttachment, type ProviderDocumentBinding, type ProviderDocumentsResponse,
  type ProviderSummary,
} from '../api.ts'

type Messages = Record<'success' | 'info' | 'warning' | 'error', (text: string) => void>
type Product = Awaited<ReturnType<typeof getProviderProduct>>
type Selection = {
  localOnly: boolean
  item: ProviderSummary
  detail: Product['detail'] | null
  price_stock: Product['price_stock']
  documents: ProviderDocumentsResponse
  productWarnings: ApiWarning[]
  readonly warnings: ApiWarning[]
  detailError: string
  documentsError: string
  localError: string
}

function matchesSelection(item: ProviderSummary, documents: ProviderDocumentsResponse) {
  return documents.provider === item.provider && documents.product_id === item.provider_product_id
    && documents.local_documents.every((row) =>
      (!row.provider || row.provider === item.provider) && (!row.external_id || row.external_id === item.provider_product_id))
}

export function useProviderSearch(message: Messages) {
  const provider = ref('lcsc')
  const result = shallowRef<Awaited<ReturnType<typeof searchProvider>> | null>(null)
  const candidates = computed(() => result.value?.candidates ?? [])
  const selected = shallowRef<Selection | null>(null)
  const searching = ref(false)
  const selecting = ref('')
  const importing = ref('')
  const refreshing = ref(false)

  // 即使切回相同的数据源或商品，旧请求也不能再提交结果或结束新请求的加载状态。
  let revision = 0
  function clearSelection() {
    revision++
    selected.value = null
    selecting.value = ''
    importing.value = ''
    refreshing.value = false
  }
  function clearSearch() {
    clearSelection()
    result.value = null
    searching.value = false
  }
  watch(provider, clearSearch, { flush: 'sync' })
  onScopeDispose(clearSearch)

  async function search(input: string) {
    clearSearch()
    const query = input.trim()
    if (!query) return message.warning('请输入型号或商品编号')
    const request = revision
    searching.value = true
    try {
      const response = await searchProvider(provider.value, query)
      if (request !== revision) return
      result.value = response
      if (!response.candidates.length) message.info('没有候选商品')
    } catch (e) {
      if (request === revision) message.error(`查询失败:${(e as Error).message}`)
    } finally {
      if (request === revision) searching.value = false
    }
  }

  async function loadProduct(target: Selection) {
    const { provider, provider_product_id: id } = target.item
    try {
      const product = await getProviderProduct(provider, id)
      if (selected.value !== target) return
      if (product.detail.provider !== provider || product.detail.provider_product_id !== id) {
        throw new Error('商品详情与当前选择不一致')
      }
      target.detail = product.detail
      target.productWarnings = product.warnings ?? []
      const price = product.price_stock
      if ((price?.provider && price.provider !== provider) || (price?.provider_product_id && price.provider_product_id !== id)) {
        target.productWarnings = [...target.productWarnings, { code: 'PRICE_MISMATCH', message: '价格与库存不属于当前商品，已隐藏' }]
      } else {
        target.price_stock = price
      }
    } catch (e) {
      if (selected.value === target) target.detailError = `读取商品详情失败：${(e as Error).message}`
    }
  }

  async function loadDocuments(target: Selection) {
    const { item } = target
    try {
      const documents = await getProviderDocuments(item.provider, item.provider_product_id)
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
    return shallowReactive<Selection>({
      item, localOnly, detail: null, price_stock: null, productWarnings: [],
      documents: documents ?? { provider: item.provider, product_id: item.provider_product_id, attachments: [], local_documents: [] },
      get warnings() { return [...this.productWarnings, ...(this.documents.warnings ?? [])] },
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

  async function selectProduct(item: ProviderSummary, localOnly = false, capabilities?: string[]) {
    if (item.provider !== provider.value || !candidates.value.includes(item) || !item.provider_product_id?.trim()) return
    if (localOnly && selected.value?.item === item) {
      selected.value.localOnly = true
      return refreshLocalDocuments()
    }
    clearSelection()
    const target = selection(item, localOnly)
    selected.value = target
    if (localOnly) return loadLocal(target)
    selecting.value = item.provider_product_id
    // 各自发布结果，慢请求或故障不阻塞另一侧。旧版服务未声明能力时沿用原行为。
    await Promise.all([
      !capabilities || capabilities.includes('product') ? loadProduct(target) : null,
      !capabilities || capabilities.includes('attachments') ? loadDocuments(target) : loadLocal(target),
    ])
    if (selected.value === target) selecting.value = ''
  }

  async function loadLocal(target: Selection) {
    if (selected.value !== target || refreshing.value) return
    refreshing.value = true
    target.localError = ''
    try {
      const { item, documents } = target
      const local = await getProviderDocuments(item.provider, item.provider_product_id, true)
      if (selected.value !== target) return
      if (!matchesSelection(item, local)) throw new Error('本地绑定与当前选择不一致')
      const warnings = local.warnings ?? []
      // 绑定不可读时空数组不是删除通知。只替换本地状态，不用本地接口的空附件覆盖上游清单。
      const unavailable = warnings.some((w) => w.code === 'BINDINGS_UNAVAILABLE')
      const rows = unavailable ? documents.local_documents : local.local_documents
      const bound = new Set(rows.filter((row) => row.exists !== false).map((row) => row.document_id))
      target.documents = {
        ...documents, local_documents: rows,
        attachments: unavailable ? documents.attachments : documents.attachments.map((row) => {
          const imported = bound.has(row.document_id)
          return imported === !!row.already_imported ? row : { ...row, already_imported: imported }
        }),
        warnings: [...(documents.warnings ?? []).filter((w) => w.code !== 'BINDINGS_UNAVAILABLE'), ...warnings],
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

  async function importDocument(item: ProviderAttachment | ProviderDocumentBinding, adminToken: string) {
    const target = selected.value
    if (!target || importing.value || refreshing.value || !item.document_id) return
    const { attachments, local_documents } = target.documents
    // 只接受当前选择返回的对象。待索引的本地绑定即使上游清单不可用，也可以重试。
    if ('indexed' in item) {
      if (!local_documents.includes(item) || !item.exists || item.indexed) return
    } else {
      if (!attachments.includes(item)) return
      if (item.external) return message.info('原厂外链不会自动下载')
      const binding = local_documents.find((row) => row.document_id === item.document_id)
      if (binding?.indexed || (item.already_imported && !binding)) return
    }
    if (!adminToken) return message.warning('导入需要填写 ADMIN_TOKEN')
    importing.value = item.document_id
    try {
      const { provider, provider_product_id: id } = target.item
      const status = await importProviderDocument(provider, id, item.document_id, adminToken)
      if (selected.value !== target) return
      if (!status.ok) return message.error('导入失败')
      if ((status.provider && status.provider !== provider) || (status.product_id && status.product_id !== id)
          || (status.document_id && status.document_id !== item.document_id)) return message.error('导入结果与当前选择不一致')
      if (status.indexed) message.success('手册已关联且已索引，可直接检索')
      else if (status.ingest_started) message.success('手册已关联，已启动定向索引')
      else if (status.pending_indexing) message.warning('手册已关联，待索引。请稍后刷新状态或重试索引。')
      else message.info('手册已关联，索引状态尚未确认')
      await loadLocal(target)
    } catch (e) {
      if (selected.value === target) message.error(`导入失败:${(e as Error).message}`)
    } finally {
      if (selected.value === target) importing.value = ''
    }
  }

  return { provider, candidates, selected, localQuery, searching, selecting, importing, refreshing,
    search, lookupLocal, selectProduct, importDocument, refreshLocalDocuments }
}
