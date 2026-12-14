import { computed, ref, shallowRef, watch } from 'vue'
import { getProviderCatalogs, type ProviderCatalog, type ProviderConditions } from '../api.ts'

export function newProviderFilter() {
  return {
    catalog: null as string | null, brands: [] as string[], packages: [] as string[],
    arrange: null as string | null, params: [] as string[], minPrice: '', maxPrice: '',
    preorder: false, facets: true,
  }
}

export type ProviderFilterForm = ReturnType<typeof newProviderFilter>

function positiveId(raw: string, name: string) {
  const id = Number(raw)
  if (!/^\d+$/.test(raw.trim()) || !Number.isSafeInteger(id) || id <= 0) throw new Error(`${name}需为正整数`)
  return id
}

/** 只在提交时转换，分页使用独立的快照。逗号可能是封装或表达式的一部分。 */
export function providerConditions(form: ProviderFilterForm): ProviderConditions {
  const catalog_id = form.catalog ? positiveId(form.catalog, '分类 ID') : undefined
  const brands = form.brands.map((id) => positiveId(id, '品牌 ID'))
  const packages = form.packages.map((name) => name.trim())
  const params = form.params.map((value) => value.trim())
  if ([brands, packages, params].some((values) => values.length > 30)) throw new Error('品牌、封装和参数各最多 30 项')
  if ([...packages, ...params].some((value) => !value || value.length > 200)) throw new Error('封装或参数每项需为 1–200 个字符')
  if (params.some((value) => !/^.+(?:[<>=]|@param_).+$/.test(value))) {
    throw new Error('参数请使用“名称=值”、“名称>=数值单位”或“值@param_编码”')
  }
  const min_price = form.minPrice.trim()
  const max_price = form.maxPrice.trim()
  if ([min_price, max_price].some((value) => value && !/^(?:\d+|\d*\.\d+)$/.test(value))) {
    throw new Error('价格需为非负十进制数')
  }
  if (min_price && max_price && Number(min_price) > Number(max_price)) throw new Error('最低价不能高于最高价')
  return { catalog_id, brands, packages, arrange: form.arrange?.trim(), params, min_price, max_price,
    preorder: form.preorder, facets: form.facets }
}

/** 分类只有点击查询才加载。改变条件时原游标与在途响应同时失效。 */
export function useProviderCatalogs(provider: () => string) {
  const match = ref('')
  const leaf = ref(false)
  const items = shallowRef<ProviderCatalog[]>([])
  const total = ref<number | null>(null)
  const cursor = ref('')
  const loading = ref(false)
  const error = ref('')
  const options = computed(() => items.value.map((item) => ({
    label: `${item.path || item.name} · ${item.catalog_id}`, value: String(item.catalog_id),
  })))
  let request: AbortController | undefined
  watch([provider, match, leaf], (_, __, cleanup) => {
    items.value = []
    total.value = null
    cursor.value = error.value = ''
    loading.value = false
    cleanup(() => request?.abort())
  }, { immediate: true, flush: 'sync' })

  async function load(more = false) {
    if (loading.value || (more && !cursor.value)) return
    const controller = new AbortController()
    request = controller
    loading.value = true
    error.value = ''
    try {
      const data = await getProviderCatalogs(provider(), match.value.trim(), leaf.value, 30,
        more ? cursor.value : '', controller.signal)
      if (controller.signal.aborted) return
      items.value = more ? [...items.value, ...data.catalogs] : data.catalogs
      total.value = data.total
      cursor.value = data.truncated ? data.next_cursor ?? '' : ''
    } catch (e) {
      if (!controller.signal.aborted) error.value = `读取分类失败：${(e as Error).message}`
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }
  return { match, leaf, options, total, cursor, loading, error, load }
}
