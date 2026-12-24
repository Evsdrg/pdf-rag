<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  NAlert, NButton, NCard, NEmpty, NInput, NInputNumber, NSelect, NSpace, NSpin, NTag,
} from 'naive-ui'
import {
  getCollectionCatalog, getCollectionStatus, listCollectionDocuments,
  locatorLabel, readCollectionBlock, searchCollection,
} from '../collectionApi'
import type {
  BooksDoc, BooksHit, BooksRead, CollectionCatalog, CollectionDocuments, CollectionMatch,
  CollectionMode, CollectionScope, CollectionSearch, CollectionStatus, QuantityOp,
} from '../collectionApi'

const route = useRoute()
const catalog = shallowRef<CollectionCatalog>()
const status = shallowRef<CollectionStatus>()
const collection = ref<string | null>(null)
const catalogBusy = ref(false)
const statusBusy = ref(false)
const docsBusy = ref(false)
const searchBusy = ref(false)
const reading = ref(false)
const catalogError = ref('')
const statusError = ref('')
const docsError = ref('')
const searchError = ref('')
const readError = ref('')
const root = ref<string | null>(null)
const source = ref<string | null>(null)
const category = ref<string | null>(null)
const selectedDocument = shallowRef<BooksDoc | null>(null)
const page = shallowRef<CollectionDocuments>()
const cursors = ref<string[]>([''])
const q = ref('')
const mode = ref<CollectionMode>('fts')
const match = ref<CollectionMatch>('all')
const topK = ref<number | null>(null)
const searchResult = shallowRef<CollectionSearch>()
const evidence = shallowRef<BooksRead>()
const concept = ref<string | null>(null)
const op = ref<QuantityOp>('eq')
const value = ref('')
const upper = ref('')
const unit = ref<string | null>(null)
let catalogRequest: AbortController | undefined
let statusRequest: AbortController | undefined
let docsRequest: AbortController | undefined
let searchRequest: AbortController | undefined
let readRequest: AbortController | undefined

const collectionOptions = computed(() => (catalog.value?.collections ?? []).map(c => ({ label: c.id, value: c.id })))
const rootOptions = computed(() => (status.value?.roots ?? []).map(r => ({ label: r.id + ' · ' + r.source, value: r.id })))
const sourceOptions = computed(() => [...new Set((status.value?.roots ?? []).map(r => r.source))]
  .map(s => ({ label: s, value: s })))
const categoryOptions = computed(() => (status.value?.categories ?? []).map(c => ({
  label: c.length ? c.join(' / ') : '未分类', value: JSON.stringify(c),
})))
const modeOptions = computed(() => [
  { label: '全文 FTS', value: 'fts' as const },
  { label: '精确标识符', value: 'exact' as const },
  { label: '数值约束', value: 'quantity' as const },
  { label: '图增强（只补空位）', value: 'graph' as const },
].filter(o => o.value === 'fts' || status.value?.capabilities.includes(o.value)))
const matchOptions = [
  { label: '全部词（AND）', value: 'all' },
  { label: '任一词（OR）', value: 'any' },
  { label: '自然问句（显式 OR）', value: 'natural' },
]
const quantityOptions = computed(() => (status.value?.quantity_options ?? []).map(o => ({ label: o.concept, value: o.concept })))
const unitOptions = computed(() => (status.value?.quantity_options?.find(o => o.concept === concept.value)?.units ?? [])
  .map(u => ({ label: u, value: u })))
const comparisonOptions = [
  { label: '=', value: 'eq' }, { label: '<', value: 'lt' }, { label: '≤', value: 'le' },
  { label: '>', value: 'gt' }, { label: '≥', value: 'ge' }, { label: '区间', value: 'between' },
]
const ready = computed(() => status.value?.state === 'ready')
const scope = computed<CollectionScope>(() => ({
  root_id: root.value ?? undefined,
  source: source.value ?? undefined,
  category: category.value === null ? undefined : JSON.parse(category.value) as string[],
  doc_id: selectedDocument.value?.doc_id,
}))
const mainHits = computed(() => searchResult.value?.results ?? searchResult.value?.matches ?? [])
const unknownHits = computed(() => searchResult.value?.unknown ?? [])
const omitted = computed(() => {
  const n = searchResult.value?.omitted_for_budget
  return typeof n === 'number' ? n : Object.values(n ?? {}).reduce((a, b) => a + b, 0)
})

function bytes(value: number | null | undefined): string {
  if (value == null) return '未知'
  if (value < 1024) return value + ' B'
  const unitIndex = Math.min(4, Math.floor(Math.log(value) / Math.log(1024)))
  return (value / 1024 ** unitIndex).toFixed(1) + ' ' + ['B', 'KiB', 'MiB', 'GiB', 'TiB'][unitIndex]
}
function stateLabel(value: string): string {
  if (value === 'stat_match_unverified') return '索引片段 · 尚未核验原件'
  if (value === 'locator_verified') return '原件定位已核验'
  if (value === 'modified') return '原件可能已变化'
  if (value === 'parser_changed' || value === 'parser_unavailable') return '解析器已变化或不可用'
  return '原件缺失或不可读'
}
function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : '请求未完成'
}
function clearRead() {
  readRequest?.abort()
  evidence.value = undefined
  readError.value = ''
  reading.value = false
}
function clearSearch() {
  searchRequest?.abort()
  searchBusy.value = false
  searchError.value = ''
  searchResult.value = undefined
  clearRead()
}
function abortRequests() {
  statusRequest?.abort()
  docsRequest?.abort()
  docsBusy.value = false
  clearSearch()
}
async function refreshCatalog() {
  catalogRequest?.abort()
  const controller = new AbortController()
  catalogRequest = controller
  catalogBusy.value = true
  catalogError.value = ''
  try {
    const result = await getCollectionCatalog(controller.signal)
    if (controller.signal.aborted) return
    catalog.value = result
    if (collection.value && !result.collections.some(c => c.id === collection.value)) collection.value = null
    const requested = typeof route.query.collection === 'string' ? route.query.collection : ''
    if (!collection.value && requested && result.available && result.collections.some(c => c.id === requested)) {
      collection.value = requested
    }
  } catch (e) {
    if (!controller.signal.aborted) catalogError.value = errorMessage(e)
  } finally {
    if (!controller.signal.aborted) catalogBusy.value = false
  }
}
async function refreshStatus() {
  abortRequests()
  status.value = undefined
  page.value = undefined
  cursors.value = ['']
  statusError.value = ''
  docsError.value = ''
  if (!collection.value) {
    statusBusy.value = false
    return
  }
  const id = collection.value
  const controller = new AbortController()
  statusRequest = controller
  statusBusy.value = true
  try {
    const data = await getCollectionStatus(id, controller.signal)
    if (controller.signal.aborted) return
    status.value = data
    if (!modeOptions.value.some(o => o.value === mode.value)) mode.value = 'fts'
    if (data.state === 'ready') {
      topK.value = data.profile.top_k
      statusBusy.value = false
      await loadDocs()
    }
  } catch (e) {
    if (!controller.signal.aborted) statusError.value = errorMessage(e)
  } finally {
    if (!controller.signal.aborted) statusBusy.value = false
  }
}
async function loadDocs(next?: string, previous = false) {
  if (!collection.value || !ready.value) return
  const id = collection.value
  docsRequest?.abort()
  const controller = new AbortController()
  docsRequest = controller
  const requestedCursor = next ?? ''
  docsBusy.value = true
  docsError.value = ''
  try {
    const result = await listCollectionDocuments(id, scope.value, requestedCursor, controller.signal)
    if (controller.signal.aborted) return
    page.value = result
    if (previous) cursors.value = cursors.value.slice(0, -1)
    else if (next) cursors.value.push(next)
    else cursors.value = ['']
  } catch (e) {
    if (!controller.signal.aborted) {
      page.value = undefined
      cursors.value = ['']
      docsError.value = errorMessage(e)
    }
  } finally {
    if (!controller.signal.aborted) docsBusy.value = false
  }
}
async function runSearch() {
  if (!collection.value || !ready.value || !q.value.trim()) return
  if (mode.value === 'quantity' && (!concept.value || !unit.value || !value.value.trim()
      || (op.value === 'between' && !upper.value.trim()))) {
    searchError.value = '请输入完整数值约束；单位大小写有意义。'
    return
  }
  const id = collection.value
  clearSearch()
  const controller = new AbortController()
  searchRequest = controller
  searchBusy.value = true
  try {
    const result = await searchCollection(id, {
      ...scope.value, query: q.value.trim(), mode: mode.value, match: match.value,
      top_k: topK.value ?? undefined,
      quantity: mode.value === 'quantity' && concept.value && unit.value ? {
        concept: concept.value, unit: unit.value, op: op.value, value: value.value,
        upper: op.value === 'between' ? upper.value : undefined,
      } : undefined,
    }, controller.signal)
    if (!controller.signal.aborted) searchResult.value = result
  } catch (e) {
    if (!controller.signal.aborted) searchError.value = errorMessage(e)
  } finally {
    if (!controller.signal.aborted) searchBusy.value = false
  }
}
async function verify(hit: BooksHit) {
  if (!collection.value) return
  const id = collection.value
  clearRead()
  const controller = new AbortController()
  readRequest = controller
  reading.value = true
  try {
    const result = await readCollectionBlock(id, hit, controller.signal)
    if (!controller.signal.aborted) evidence.value = result
  } catch (e) {
    if (!controller.signal.aborted) readError.value = errorMessage(e)
  } finally {
    if (!controller.signal.aborted) reading.value = false
  }
}
watch(collection, () => {
  root.value = null
  source.value = null
  category.value = null
  selectedDocument.value = null
  mode.value = 'fts'
  match.value = 'all'
  concept.value = null
  void refreshStatus()
})
watch([root, source, category, selectedDocument], () => {
  docsRequest?.abort()
  page.value = undefined
  cursors.value = ['']
  clearSearch()
  if (ready.value && !statusBusy.value) void loadDocs()
})
watch([mode, match, q, topK, concept, op, value, upper, unit], () => {
  if (mode.value === 'exact') match.value = 'all'
  clearSearch()
})
watch(concept, () => { unit.value = null })
onMounted(() => void refreshCatalog())
onScopeDispose(() => { catalogRequest?.abort(); abortRequests() })
</script>

<template>
  <div class="collections-view">
    <header class="page-header">
      <div>
        <h1>独立知识库</h1>
        <p>按服务端登记的书籍库浏览与检索；离线全文模式，不调用模型，不修改索引。</p>
      </div>
      <n-button :loading="catalogBusy" @click="refreshCatalog">刷新目录</n-button>
    </header>

    <n-alert v-if="catalogError" type="error">{{ catalogError }}</n-alert>
    <n-alert v-for="warning in catalog?.warnings ?? []" :key="warning" type="warning">{{ warning }}</n-alert>
    <n-spin :show="catalogBusy && !catalog">
      <n-empty v-if="catalog && !catalog.enabled" description="独立书籍库 Web 访问尚未启用">
        <template #extra>管理员可在服务端设置 BOOKS_WEB_REGISTRY；网页不能填写物理路径。</template>
      </n-empty>
      <n-empty v-else-if="catalog && !catalog.available" description="知识库目录不可用" />
      <div v-else-if="catalog?.available" class="collection-grid">
        <n-card title="知识库选择">
          <n-select v-model:value="collection" aria-label="选择书籍知识库" :options="collectionOptions" placeholder="选择已登记知识库" clearable />
          <div class="catalog-list">
            <button v-for="c in catalog.collections" :key="c.id" class="catalog-row" type="button"
              :class="{ active: c.id === collection }" @click="collection = c.id">
              <strong>{{ c.id }}</strong>
              <span>{{ c.root_count }} 个来源根 · {{ c.roots.map(r => r.source).join(' / ') }}<template v-if="c.roots_truncated"> 等</template></span>
            </button>
          </div>
        </n-card>
        <n-card title="库状态">
          <template #header-extra><n-button v-if="collection" size="small" :loading="statusBusy" @click="refreshStatus">刷新状态</n-button></template>
          <n-empty v-if="!collection" description="请选择知识库" />
          <n-alert v-if="statusError" type="error">{{ statusError }}</n-alert>
          <n-spin :show="statusBusy">
            <template v-if="status">
              <n-space align="center">
                <n-tag :type="ready ? 'success' : 'warning'">{{ ready ? '索引可读' : status.state === 'uninitialized' ? '未建库' : '索引不可用' }}</n-tag>
                <n-tag>FTS · {{ status.profile.lexicon }}</n-tag>
                <n-tag>无向量 / OCR / 重排</n-tag>
              </n-space>
              <dl class="metrics">
                <div><dt>已索引文档</dt><dd>{{ status.indexed_documents ?? '未知' }}</dd></div>
                <div><dt>文本块</dt><dd>{{ status.indexed_blocks ?? '未知' }}</dd></div>
                <div><dt>入库时原件逻辑大小</dt><dd>{{ bytes(status.indexed_source_bytes) }}</dd></div>
                <div><dt>SQLite 文件大小</dt><dd>{{ bytes(status.index_database_bytes) }}</dd></div>
              </dl>
              <div class="muted">索引代次 {{ status.generation ?? '未知' }} · 仅统计已索引数据，不代表全部源文件或磁盘占用。</div>
              <n-space v-if="status.format_counts.length" class="stack">
                <n-tag v-for="f in status.format_counts" :key="f.format" size="small">{{ f.format.toUpperCase() }} {{ f.documents }}</n-tag>
              </n-space>
              <n-alert v-for="warning in status.warnings" :key="warning" type="warning" class="stack">{{ warning }}</n-alert>
            </template>
          </n-spin>
        </n-card>
      </div>
    </n-spin>

    <template v-if="ready && status">
      <n-card title="文档与检索范围">
        <div class="filter-grid">
          <label>根 <n-select v-model:value="root" :options="rootOptions" placeholder="不限" clearable /></label>
          <label>来源 <n-select v-model:value="source" :options="sourceOptions" placeholder="不限" clearable /></label>
          <label>分类路径 <n-select v-model:value="category" :options="categoryOptions" placeholder="不限" clearable filterable /></label>
        </div>
        <p v-if="status.categories_truncated" class="muted">分类候选已受服务端预算限制，可在文档列表按已登记来源查找。</p>
        <n-alert v-if="selectedDocument" type="info" class="stack">
          当前仅限：{{ selectedDocument.title || selectedDocument.file }}
          <n-button size="tiny" quaternary @click="selectedDocument = null">清除文档范围</n-button>
        </n-alert>
        <n-alert v-if="docsError" type="error" class="stack">{{ docsError }} <n-button size="small" @click="loadDocs()">重新加载首批</n-button></n-alert>
        <n-spin :show="docsBusy">
          <n-empty v-if="page && !page.documents.length" description="当前范围无已索引文档" />
          <div class="document-list">
            <article v-for="doc in page?.documents ?? []" :key="doc.doc_id" class="document-row">
              <div>
                <strong>{{ doc.title || doc.file }}</strong>
                <div class="muted file-name">{{ doc.root_id }} / {{ doc.file }} · {{ doc.format.toUpperCase() }} · {{ doc.blocks }} 块</div>
                <div class="muted">{{ stateLabel(doc.source_status) }} · {{ doc.category.join(' / ') || '未分类' }}</div>
              </div>
              <n-button size="small" @click="selectedDocument = doc">在此文档检索</n-button>
            </article>
          </div>
        </n-spin>
        <n-space align="center" class="stack">
          <n-button size="small" :disabled="cursors.length <= 1 || docsBusy" @click="loadDocs(cursors[cursors.length - 2], true)">上一批</n-button>
          <n-button size="small" :disabled="!page?.next_cursor || docsBusy" @click="loadDocs(page?.next_cursor || '')">下一批</n-button>
          <span class="muted">第 {{ cursors.length }} 批 · {{ page?.documents.length ?? 0 }} 条</span>
        </n-space>
      </n-card>

      <n-card title="书籍全文检索">
        <div class="filter-grid">
          <label>查询模式 <n-select v-model:value="mode" :options="modeOptions" /></label>
          <label>词匹配 <n-select v-model:value="match" :options="matchOptions" :disabled="mode === 'exact'" /></label>
          <label>返回上限 <n-input-number v-model:value="topK" :min="1" :max="Math.min(status.profile.candidate_pool, 50)" /></label>
        </div>
        <p class="muted">默认严格 AND；显式自然问句为 OR，不自动扩大来源范围。侧车仅在管理员配置且可用时显示。</p>
        <div v-if="mode === 'quantity'" class="filter-grid quantity">
          <label>量纲 <n-select v-model:value="concept" :options="quantityOptions" /></label>
          <label>比较 <n-select v-model:value="op" :options="comparisonOptions" /></label>
          <label>数值 <n-input v-model:value="value" /></label>
          <label v-if="op === 'between'">上限 <n-input v-model:value="upper" /></label>
          <label>单位（区分大小写） <n-select v-model:value="unit" :options="unitOptions" /></label>
        </div>
        <form class="query-row" @submit.prevent="runSearch">
          <n-input v-model:value="q" :input-props="{ 'aria-label': '检索书籍全文' }" :maxlength="1024" placeholder="请输入关键词、完整标识符或自然问句" />
          <n-button type="primary" attr-type="submit" :loading="searchBusy" :disabled="!q.trim()">检索</n-button>
        </form>
        <n-alert v-if="searchError" type="error" class="stack">{{ searchError }}</n-alert>
        <n-spin :show="searchBusy">
          <template v-if="searchResult">
            <p class="muted">索引代次：{{ searchResult.generation }}。返回的是索引候选，引用前务必核验原件。</p>
            <n-alert v-if="searchResult.skipped_sources?.length || searchResult.skipped_unverified_or_stale" type="warning" class="stack">
              已跳过原件不可读或不匹配的候选：{{ searchResult.skipped_sources?.length ?? searchResult.skipped_unverified_or_stale }}
            </n-alert>
            <n-alert v-if="omitted || searchResult.truncated" type="warning" class="stack">候选受响应或扫描预算限制；请缩小范围。</n-alert>
            <n-empty v-if="!mainHits.length && !unknownHits.length" description="没有命中结果（未自动放宽范围）" />
            <h3 v-if="searchResult.mode === 'quantity'">字面数值匹配候选</h3>
            <article v-for="hit in mainHits" :key="hit.block_id" class="hit-row">
              <strong>{{ hit.rank }}. {{ hit.title || hit.file }}</strong>
              <p class="muted file-name">{{ hit.root_id }} / {{ hit.file }} · {{ locatorLabel(hit.locator) }}</p>
              <p v-if="hit.heading_path?.length" class="muted">{{ hit.heading_path.join(' / ') }}</p>
              <n-tag v-if="hit.graph_trace" size="small" type="info">图索引结构辅助召回（不是事实关系）</n-tag>
              <p class="evidence-text">{{ hit.snippet }}<template v-if="hit.snippet_truncated">…</template></p>
              <n-button size="small" @click="verify(hit)" :loading="reading">核验并回读原件</n-button>
            </article>
            <template v-if="unknownHits.length">
              <h3>数值未知候选（不代表满足约束）</h3>
              <article v-for="hit in unknownHits" :key="hit.block_id" class="hit-row">
                <strong>{{ hit.title || hit.file }}</strong>
                <p class="muted">{{ locatorLabel(hit.locator) }} · {{ hit.file }}</p>
                <p class="evidence-text">{{ hit.snippet }}<template v-if="hit.snippet_truncated">…</template></p>
                <n-button size="small" @click="verify(hit)" :loading="reading">仅核验原文</n-button>
              </article>
            </template>
          </template>
        </n-spin>
      </n-card>
      <n-alert v-if="readError" type="error">{{ readError }}</n-alert>
      <n-card v-if="evidence" title="原件证据（定位核验通过）">
        <template #header-extra><n-button size="small" @click="clearRead">关闭</n-button></template>
        <n-tag type="success">原件已核验</n-tag>
        <p class="file-name">{{ evidence.title || evidence.file }} · {{ evidence.root_id }} / {{ evidence.file }}</p>
        <p>{{ locatorLabel(evidence.locator) }}</p>
        <p v-if="evidence.locator.member && evidence.locator.member !== 'document'" class="muted file-name">
          文档内成员：{{ evidence.locator.member }}<template v-if="evidence.locator.fragment"> #{{ evidence.locator.fragment }}</template>
        </p>
        <p class="muted file-name">版本：{{ evidence.version_id }} · 原文 SHA256：{{ evidence.source_sha256 }}</p>
        <pre class="evidence-text verified">{{ evidence.text }}</pre>
      </n-card>
    </template>
  </div>
</template>

<style scoped>
.collections-view { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.page-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.page-header h1 { font-size: 24px; line-height: 1.4; margin: 0; }
.page-header p { color: var(--text-muted, var(--rag-muted)); margin: 4px 0 0; }
.collection-grid { display: grid; grid-template-columns: minmax(200px, 1fr) minmax(0, 2fr); gap: 16px; }
.catalog-list { display: grid; gap: 8px; margin-top: 12px; max-height: 340px; overflow: auto; }
.catalog-row { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; color: inherit; font: inherit; text-align: left; background: transparent; border: 1px solid var(--border-color, var(--rag-border)); padding: 10px; cursor: pointer; overflow-wrap: anywhere; }
.catalog-row.active, .catalog-row:focus-visible { border-color: var(--accent-color, var(--rag-accent)); }
.catalog-row span, .muted { font-size: 13px; color: var(--text-muted, var(--rag-muted)); }
.metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 16px 0; }
.metrics div { border: 1px solid var(--border-color, var(--rag-border)); padding: 12px; }
.metrics dt { font-size: 13px; color: var(--text-muted, var(--rag-muted)); }
.metrics dd { font-size: 19px; font-weight: 600; margin: 5px 0 0; overflow-wrap: anywhere; }
.filter-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.filter-grid label { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.query-row { display: flex; gap: 10px; align-items: center; margin-top: 12px; }
.document-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border-color, var(--rag-border)); }
.document-row > div { min-width: 0; }
.document-list { margin-top: 12px; }
.hit-row { border-bottom: 1px solid var(--border-color, var(--rag-border)); padding: 12px 0; }
.hit-row p { margin: 6px 0 10px; }
.evidence-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.file-name { overflow-wrap: anywhere; }
.verified { max-height: 60vh; overflow-y: auto; padding: 12px; border: 1px solid var(--border-color, var(--rag-border)); }
.stack { margin-top: 12px; }
@media (max-width: 800px) {
  .collection-grid { grid-template-columns: 1fr; }
  .filter-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 460px) {
  .filter-grid, .metrics { grid-template-columns: 1fr; }
  .page-header, .document-row { flex-direction: column; align-items: flex-start; }
}
</style>
