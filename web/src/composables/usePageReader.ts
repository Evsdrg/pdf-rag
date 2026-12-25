import { computed, shallowRef, watch } from 'vue'
import { ApiError, readPage, type PageResponse } from '../api.ts'

interface PageTarget {
  show: boolean
  file: string
  page: number
  expectedMd5?: string | null
}

export function usePageReader(target: PageTarget) {
  const current = shallowRef(target.page)
  const content = shallowRef<PageResponse | null>(null)
  const loading = shallowRef(false)
  const err = shallowRef('')
  const warning = computed(() => content.value?.warnings.map((item) => item.message).join('；'))
  let inFlight: AbortController | null = null

  async function load(append = false) {
    const cursor = append ? content.value?.next_cursor : ''
    if (!target.show || !target.file || current.value < 1 || (append && !cursor)) return
    inFlight?.abort()
    const controller = new AbortController()
    inFlight = controller
    loading.value = true
    err.value = ''
    if (!append) content.value = null
    try {
      const data = await readPage(target.file, current.value, controller.signal, cursor ?? '', target.expectedMd5)
      if (inFlight !== controller) return
      content.value = append && content.value ? { ...data, text: content.value.text + data.text } : data
    } catch (e) {
      if (inFlight !== controller || controller.signal.aborted) return
      if (e instanceof ApiError && e.status === 409 && e.code === 'SOURCE_CHANGED') {
        // 续读也可能冲突，不能留下旧正文、OCR 标签、页数或游标。
        content.value = null
        err.value = '源文件已变更，与检索结果的版本不一致。请重新索引后再检索。'
      } else if ((e as Error).name !== 'AbortError') {
        err.value = `读取失败:${(e as Error).message}`
      }
    } finally {
      if (inFlight === controller) {
        loading.value = false
        inFlight = null
      }
    }
  }

  // 同一路径、同一页的新版命中也是新目标；关闭或切换时让旧请求失效。
  watch(() => [target.show, target.file, target.page, target.expectedMd5] as const, (_, __, onCleanup) => {
    current.value = target.page
    content.value = null
    err.value = ''
    if (target.show) void load()
    onCleanup(() => {
      inFlight?.abort()
      inFlight = null
      loading.value = false
    })
  }, { immediate: true })

  function turn(delta: number) {
    const page = current.value + delta
    if (page < 1 || (content.value?.total_pages && page > content.value.total_pages)) return
    current.value = page
    return load()
  }

  function go(page: number) {
    if (!Number.isInteger(page) || page < 1 || (content.value?.total_pages && page > content.value.total_pages)) return
    current.value = page
    return load()
  }

  function invalidateSource() {
    inFlight?.abort()
    inFlight = null
    content.value = null
    loading.value = false
    err.value = '源文件已变更，与检索结果的版本不一致。请重新索引后再检索。'
  }

  return { current, content, loading, err, warning, turn, go, invalidateSource, readMore: () => load(true) }
}
