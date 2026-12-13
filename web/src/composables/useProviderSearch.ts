import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import {
  getProviderDocuments, getProviderProduct, importProviderDocument, searchProvider,
  type ApiWarning, type ProviderAttachment, type ProviderDocumentsResponse, type ProviderSummary,
} from '../api.ts'

type Messages = Record<'success' | 'info' | 'warning' | 'error', (text: string) => void>
type Selection = Awaited<ReturnType<typeof getProviderProduct>> & {
  item: ProviderSummary
  documents: ProviderDocumentsResponse
  warnings: ApiWarning[]
}

export function useProviderSearch(message: Messages) {
  const provider = ref('lcsc')
  const result = shallowRef<Awaited<ReturnType<typeof searchProvider>> | null>(null)
  const candidates = computed(() => result.value?.candidates ?? [])
  const selected = shallowRef<Selection | null>(null)
  const searching = ref(false)
  const selecting = ref('')
  const importing = ref('')

  // 即使切回相同的数据源或商品，旧请求也不能再提交结果或结束新请求的加载状态。
  let revision = 0
  function clearSelection() {
    revision++
    selected.value = null
    selecting.value = ''
    importing.value = ''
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
    if (!query) return message.warning('请输入型号或 C 编号')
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

  async function selectProduct(item: ProviderSummary) {
    const source = provider.value
    if (item.provider !== source || !candidates.value.includes(item)) return
    clearSelection()
    const request = revision
    const id = item.provider_product_id
    selecting.value = id
    try {
      const [product, documents] = await Promise.all([
        getProviderProduct(source, id), getProviderDocuments(source, id),
      ])
      if (request !== revision) return
      if (product.detail.provider !== source || product.detail.provider_product_id !== id ||
          documents.provider !== source || documents.product_id !== id) {
        throw new Error('商品详情或附件与当前选择不一致')
      }
      selected.value = {
        ...product, item, documents,
        warnings: [...(product.warnings ?? []), ...(documents.warnings ?? [])],
      }
    } catch (e) {
      if (request === revision) message.error(`读取商品详情失败:${(e as Error).message}`)
    } finally {
      if (request === revision) selecting.value = ''
    }
  }

  const localQuery = computed(() => {
    const target = selected.value
    if (!target) return null
    const files = target.documents.local_documents.filter((row) => row.indexed).map((row) => row.file)
    if (!files.length) return null
    return {
      query: result.value?.query || target.detail.manufacturer_part_number || target.detail.provider_product_id,
      files: JSON.stringify([...new Set(files)]),
    }
  })

  async function importDocument(item: ProviderAttachment, adminToken: string) {
    // 只接受本次详情中的附件对象；同名或同 ID 的上一次选择也不能复用。
    const target = selected.value
    if (!target || importing.value || !target.documents.attachments.includes(item) || item.already_imported) return
    if (item.external) return message.info('原厂外链不会自动下载')
    if (!adminToken) return message.warning('导入需要填写 ADMIN_TOKEN')
    importing.value = item.document_id
    try {
      const status = await importProviderDocument(
        target.item.provider, target.item.provider_product_id, item.document_id, adminToken,
      )
      if (selected.value !== target) return
      if (!status.ok) return message.error('导入失败')
      if (status.indexed) message.success('手册已关联且已索引，可直接检索')
      else if (status.ingest_started) message.success('手册已关联，已启动定向索引')
      else if (status.pending_indexing) message.warning('手册已关联，待索引。请稍后同步外部手册索引。')
      else message.info('手册已关联，索引状态尚未确认')
      await selectProduct(target.item)
    } catch (e) {
      if (selected.value === target) message.error(`导入失败:${(e as Error).message}`)
    } finally {
      if (selected.value === target) importing.value = ''
    }
  }

  return { provider, candidates, selected, localQuery, searching, selecting, importing,
    search, selectProduct, importDocument }
}
