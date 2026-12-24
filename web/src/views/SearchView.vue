<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue'
import {
  NCard, NInput, NSelect, NButton, NTag, NSpace, NEmpty, NSpin, NSwitch, NDivider, NInputNumber,
} from 'naive-ui'
import type { SelectOption } from 'naive-ui'
import { useMessage } from 'naive-ui'
import { useRoute, useRouter } from 'vue-router'
import { docLabel, getCategoryInfo, categoryOptions, parseExactFiles, searchDocs, searchMessages, searchOptions, pdfUrl } from '../api'
import type { SearchHit, SearchResponse, SearchDetail } from '../api'
import { useSearchProfile } from '../composables/useSearchProfile'
import PageDrawer from '../components/PageDrawer.vue'
import StructuredEvidence from '../components/StructuredEvidence.vue'
import EvidenceTools from '../components/EvidenceTools.vue'

const message = useMessage()
const route = useRoute()
const router = useRouter()
const q = ref('')
const categories = ref<SelectOption[]>([])
const category = ref<string | null>(null)
const results = ref<SearchHit[]>([])
const searching = ref(false)
const searched = ref(false)
const diagnostics = ref('')
const timingSummary = ref('')
const mode = ref('mixed')
const rerank = ref(true)
const autoRerank = ref<'policy' | 'on' | 'off'>('policy')
const strategy = shallowRef<SearchResponse['strategy']>()
const localOnly = computed(() => {
  const flag = route.query.local_only
  return Array.isArray(flag) ? flag.includes('true') : flag === 'true'
})
const { profile, ftsOnly, canSubmit } = useSearchProfile()
const options = computed(() => searchOptions(mode.value, rerank.value, autoRerank.value, localOnly.value, ftsOnly.value))
const structured = shallowRef(false)
const topK = ref(8)
const maxPerDoc = ref<number | null>(0)
const detail = ref<SearchDetail>('standard')
const lastResponse = shallowRef<SearchResponse>()
const categoryWarning = ref('')
const fileFilter = ref('')
const manufacturer = ref('')
const exactFiles = computed(() => parseExactFiles(route.query.files))
const history = ref<string[]>(JSON.parse(localStorage.getItem('search_history') || '[]'))

/** 读页抽屉的目标(翻页/加载由 PageDrawer 自己负责) */
const viewer = shallowRef<{ file: string; page: number; expectedMd5?: string | null } | null>(null)

/** 在途检索请求:新查询发出前取消旧的,避免慢响应晚到覆盖新结果 */
let inFlight: AbortController | null = null

const drawerShow = computed({
  get: () => !!viewer.value,
  set: (v: boolean) => {
    if (!v) viewer.value = null
  },
})

onMounted(async () => {
  try {
    const data = await getCategoryInfo()
    categories.value = categoryOptions(data)
    categoryWarning.value = data.warnings?.map(w => w.message).join('；') || ''
  } catch {
    message.warning('无法获取类别列表')
  }
})

// 文件范围不能等类别请求结束后才生效；同一页面切换路由时也要撤销旧范围的结果。
watch(() => route.query, (params) => {
  inFlight?.abort()
  viewer.value = null
  results.value = []
  diagnostics.value = ''
  timingSummary.value = ''
  strategy.value = undefined
  lastResponse.value = undefined
  searched.value = false
  q.value = typeof params.query === 'string' ? params.query : ''
  // 路由只恢复查询条件，用户点搜索后才可能调用上游模型。
}, { immediate: true })
watch(() => [q.value, category.value, fileFilter.value, manufacturer.value, mode.value, rerank.value, autoRerank.value,
  topK.value, maxPerDoc.value, detail.value, structured.value], () => {
  inFlight?.abort()
  inFlight = null
  searching.value = false
  results.value = []
  lastResponse.value = undefined
  diagnostics.value = timingSummary.value = ''
  strategy.value = undefined
  searched.value = false
}, { flush: 'sync' })
onScopeDispose(() => inFlight?.abort())

function formatMs(value: number | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? `${Math.round(value)} ms` : ''
}

function timingLabel(response: SearchResponse) {
  const timings = response.timings_ms ?? {}
  const upstream = response.upstream ?? { embedding_cache_hits: 0, embedding_cache_misses: 0 }
  const parts = [`总计 ${formatMs(timings.total) || '—'}`]
  if (response.cached) {
    parts.push('结果缓存命中')
  } else {
    const local = [
      ['FTS', timings.fts], ['型号', timings.substring], ['向量通道', timings.vector],
      ['结构化', timings.structured], ['本地整理', timings.candidate_finalize],
      ['结果组装', timings.result_render],
    ].filter((item): item is [string, number] => typeof item[1] === 'number')
    if (local.length) parts.push(local.map(([name, ms]) => `${name} ${formatMs(ms)}`).join(' · '))
    if (upstream.embeddings) {
      const item = upstream.embeddings
      parts.push(`嵌入 ${formatMs(item.elapsed_ms)}${item.retries ? `（重试 ${item.retries}）` : ''}`)
    }
    if (upstream.rerank) {
      const item = upstream.rerank
      parts.push(`重排 ${formatMs(item.elapsed_ms)}${item.retries ? `（重试 ${item.retries}）` : ''}`)
    }
    if (upstream.embedding_cache_hits || upstream.embedding_cache_misses) {
      parts.push(`向量缓存 ${upstream.embedding_cache_hits} 命中 / ${upstream.embedding_cache_misses} 未命中`)
    }
  }
  return parts.join('；')
}

const timingFootnote = '阶段时间彼此包含且不完全可加总；向量缓存只省嵌入调用，未缓存时仍可能执行向量检索和重排。'

function setExactFiles(files?: string[]) {
  void router.replace({ query: { ...route.query, query: q.value, files: JSON.stringify(files) } })
}

function pushHistory(query: string) {
  const h = [query, ...history.value.filter((x) => x !== query)].slice(0, 10)
  history.value = h
  localStorage.setItem('search_history', JSON.stringify(h))
}

async function run(query?: string) {
  const queryText = (query ?? q.value).trim()
  if (!queryText) {
    message.warning('请输入查询内容')
    return
  }
  q.value = queryText
  searching.value = true
  strategy.value = undefined
  lastResponse.value = undefined
  results.value = []
  diagnostics.value = ''
  searched.value = false
  timingSummary.value = ''
  inFlight?.abort()
  const ctrl = new AbortController()
  inFlight = ctrl
  try {
    if (!(await canSubmit(ctrl.signal))) return
    const response = await searchDocs(
      queryText, category.value || undefined, topK.value, options.value.mode, options.value.rerank,
      fileFilter.value.trim() || undefined, maxPerDoc.value ?? 0, ctrl.signal, structured.value && !ftsOnly.value && !localOnly.value, exactFiles.value, manufacturer.value, detail.value,
    )
    if (ctrl.signal.aborted) return
    lastResponse.value = response
    results.value = response.results
    strategy.value = response.strategy
    timingSummary.value = timingLabel(response)
    const structuredStatus = response.structured
    const statusLabels = {
      disabled: '未启用', skipped: '未识别可连接实体', empty: '无匹配候选', used: '已参与召回', failed: '已降级',
    }
    diagnostics.value = [...new Set([
      ...searchMessages(response),
      structuredStatus?.enabled
        ? `结构化扩展（实验）：${statusLabels[structuredStatus.status]}`
          + (structuredStatus.status === 'used' ? `，补充 ${structuredStatus.added_pages ?? 0} 页候选` : '')
        : '',
      response.truncated ? response.continuation_hint : '',
    ].filter(Boolean))].join('；')
    searched.value = true
    if (results.value.length) pushHistory(queryText)
  } catch (e) {
    // 主动取消(用户又发起了新查询)不打扰用户
    if (ctrl.signal.aborted || (e as Error).name === 'AbortError') return
    message.error(`查询失败:${(e as Error).message}`)
  } finally {
    if (inFlight === ctrl) {
      searching.value = false
      inFlight = null
    }
  }
}

/** 打开读页抽屉(内容加载与翻页交给 PageDrawer) */
function openPage(hit: SearchHit) {
  viewer.value = { file: hit.file, page: hit.page, expectedMd5: hit.snippet_ref?.index_md5 }
}

function openEvidence(file: string, page: number, expectedMd5?: string | null) {
  viewer.value = { file, page, expectedMd5 }
}
function selectEvidenceFile(file: string) {
  fileFilter.value = ''
  setExactFiles([file])
}
function fileBase(file: string) {
  const seg = file.split(/[\\/]/)
  return seg[seg.length - 1]
}
</script>

<template>
  <n-card title="检索与证据">
    <n-space vertical :size="12">
      <div class="row">
        <n-input
          v-model:value="q"
          size="large"
          placeholder="输入查询,如: W25Q32 供电电压 / SPI Flash 引脚定义"
          clearable
          @keyup.enter="run()"
        />
      </div>
      <div class="row">
        <n-space align="center" wrap>
          <n-select
            v-model:value="category"
            :options="categories"
            placeholder="全部类别"
            clearable
            style="width: 220px"
          />
          <n-input
            v-model:value="fileFilter"
            size="small"
            placeholder="限定文档:文件名含,如 QMC6309"
            clearable
            style="width: 200px"
            @keyup.enter="run()"
          />
          <n-input v-model:value="manufacturer" size="small" placeholder="厂家名称或别名" clearable
            :input-props="{ 'aria-label': '限定厂家' }" style="width: 180px" @keyup.enter="run()" />
          <n-button type="primary" :loading="searching" @click="run()">搜索</n-button>
          <n-divider vertical style="height: 24px" />
          <span class="opt-lbl">条数</span>
          <n-select v-model:value="topK" style="width: 90px" :options="[
            { label: '3', value: 3 },
            { label: '5', value: 5 },
            { label: '8', value: 8 },
            { label: '12', value: 12 },
            { label: '20', value: 20 },
          ]" />
          <span class="opt-lbl">每份上限</span>
          <n-input-number v-model:value="maxPerDoc" :min="0" :max="20" style="width: 110px" :input-props="{ 'aria-label': '每份文件命中上限（0为服务端默认）' }" />
          <span class="opt-lbl">详情</span>
          <n-select v-model:value="detail" aria-label="诊断详情" style="width:140px"
            :options="[{ label: '精简', value: 'compact' }, { label: '标准', value: 'standard' }, { label: '调试', value: 'debug' }]" />
          <span class="opt-lbl">模式</span>
          <n-select :value="options.mode" :disabled="localOnly || ftsOnly" aria-label="检索模式" @update:value="mode = $event"
            style="width: 168px" :options="[
              { label: '混合 (BM25+向量)', value: 'mixed' },
              { label: '自动选择', value: 'auto' },
              { label: '仅全文 BM25', value: 'fts' },
              { label: '仅语义向量', value: 'vector' },
            ]" />
          <span class="opt-lbl">重排</span>
          <n-select v-if="options.mode === 'auto'" v-model:value="autoRerank" aria-label="自动模式重排"
            style="width: 120px" :options="[
              { label: '跟随策略', value: 'policy' }, { label: '开启', value: 'on' }, { label: '关闭', value: 'off' },
            ]" />
          <n-switch v-else :value="options.rerank" :disabled="localOnly || ftsOnly" aria-label="重排" @update:value="rerank = $event" />
          <span class="opt-lbl">结构化扩展（实验）</span>
          <n-switch v-model:value="structured" :disabled="ftsOnly || localOnly" aria-label="结构化扩展（实验）" />
        </n-space>
      </div>
      <p v-if="categoryWarning" class="diagnostics">{{ categoryWarning }}</p>
      <n-tag v-if="localOnly" type="info" size="small">仅查本地：固定全文检索，关闭重排</n-tag>
      <n-tag v-if="profile === 'unknown'" type="warning" size="small">无法确认索引模式，暂时仅使用全文检索，请检查服务后刷新</n-tag>
      <n-tag v-if="profile === 'fts_only'" type="info" size="small">FTS-only 索引：固定全文检索，关闭重排与结构化扩展</n-tag>
      <n-space v-if="exactFiles !== undefined" align="center" size="small" wrap>
        <span class="opt-lbl">精确限定手册:</span>
        <n-tag v-for="item in exactFiles" :key="item" size="small" closable
          @close="setExactFiles(exactFiles?.filter((file) => file !== item))">{{ item }}</n-tag>
        <n-tag v-if="!exactFiles.length" size="small" type="warning">范围为空，不检索任何手册</n-tag>
        <n-button size="tiny" @click="setExactFiles()">取消精确限定</n-button>
      </n-space>

      <template v-if="history.length">
        <n-space size="small" wrap>
          <span class="opt-lbl">历史:</span>
          <n-button v-for="h in history" :key="h" size="tiny" @click="run(h)">{{ h }}</n-button>
        </n-space>
        <n-divider style="margin: 4px 0" />
      </template>

      <n-space v-if="strategy" align="center" size="small" aria-live="polite">
        <span class="opt-lbl">实际策略</span>
        <n-tag size="small">意图 {{ strategy.intent }}</n-tag>
        <n-tag size="small">模式 {{ strategy.mode }}</n-tag>
        <n-tag size="small">重排{{ strategy.rerank ? '开启' : '关闭' }}</n-tag>
      </n-space>
      <p v-if="diagnostics" class="diagnostics" role="status">{{ diagnostics }}</p>
      <p v-if="timingSummary" class="timing-summary" :title="timingFootnote" aria-live="polite">
        检索耗时：{{ timingSummary }}<span class="timing-note">{{ timingFootnote }}</span>
      </p>
      <details v-if="lastResponse" class="diagnostics-detail">
        <summary>检索诊断（后端返回）</summary>
        <p v-if="lastResponse.degraded?.length">降级：{{ lastResponse.degraded.join('、') }}</p>
        <p v-for="item in lastResponse.identity" :key="item.token">型号 {{ item.token }}：{{ item.status }} · {{ item.files.length }} 份命中手册</p>
        <p v-if="lastResponse.vector_partitions">向量分区：{{ lastResponse.vector_partitions.join('、') || '无' }}</p>
        <p v-if="lastResponse.counts">各阶段数量：{{ lastResponse.counts }}</p>
        <p v-if="lastResponse.truncated">省略 {{ lastResponse.omitted_results ?? '未知' }} 条 · {{ lastResponse.continuation?.type || '' }} {{ lastResponse.continuation?.reason || '' }}</p>
        <pre v-if="lastResponse.debug">{{ JSON.stringify(lastResponse.debug, null, 2) }}</pre>
      </details>
      <n-spin :show="searching">
        <div v-if="!searched" class="hint">
          <n-empty description="输入查询并搜索，可按类别、文件名或厂家限定范围" />
        </div>
        <template v-else>
          <div v-if="!results.length" class="hint">
            <n-empty description="无命中结果" />
          </div>
          <div v-else class="results">
            <n-card
              v-for="(r, i) in results"
              :key="i"
              size="small"
              class="hit"

            >
              <template #header>
                <div class="hit-head">
                  <n-space align="center" size="small">
                    <n-tag v-if="r.score != null" size="small" type="info">融合分 {{ r.score }}</n-tag>
                    <n-tag v-if="r.rerank_score != null" size="small">重排分 {{ r.rerank_score }}</n-tag>
                    <n-tag v-if="r.category" size="small" type="default">{{ r.category }}</n-tag>
                    <n-tag v-if="r.model_no" size="small" type="success">{{ r.model_no }}</n-tag>
                    <n-tag v-else-if="r.product" size="small" type="success">{{ r.product }}</n-tag>
                    <n-tag v-if="r.version" size="small" type="warning">v{{ r.version }}</n-tag>
                  </n-space>
                  <n-space align="center" size="small">
                    <span class="loc">{{ r.kind === 'md' ? '节' : '页' }} {{ r.page }}</span>
                    <n-button size="tiny" @click="openPage(r)">核对原件</n-button>
                    <n-button size="tiny" tag="a" :href="pdfUrl(r.file, r.page)" target="_blank" rel="noopener" title="打开当前原件，不主动核验索引版本" @click.stop>
                      {{ docLabel(r.file, r.kind) }}
                    </n-button>
                  </n-space>
                </div>
              </template>
              <div class="fname">{{ fileBase(r.file) }}</div>
              <div class="fpath">{{ r.file }}</div>
              <div class="snippet">{{ r.snippet }}</div>
              <details v-if="r.source_aliases?.length"><summary>同字节原件（后端判定）</summary>
                <p v-for="alias in r.source_aliases" :key="alias.file">{{ alias.file }} · {{ alias.model_no }}</p>
                <p v-if="r.source_aliases_omitted">省略 {{ r.source_aliases_omitted }} 份</p>
              </details>
              <StructuredEvidence :hit="r" />
            </n-card>
          </div>
        </template>
      </n-spin>
    </n-space>
  </n-card>

  <div style="margin-top: 16px">
    <EvidenceTools :query="q" :category="category" :file="fileFilter" :manufacturer="manufacturer" :exact-files="exactFiles"
      @open="openEvidence" @select-file="selectEvidenceFile" />
  </div>
  <PageDrawer v-model:show="drawerShow" :file="viewer?.file ?? ''" :page="viewer?.page ?? 1"
    :expected-md5="viewer?.expectedMd5" :width="760" />
</template>

<style scoped>
.diagnostics { color: #f9e2af; margin: 0; font-size: 13px; }
.timing-summary { color: var(--rag-muted); margin: -6px 0 0; font-size: 12px; line-height: 1.5; }
.timing-note { display: block; color: var(--rag-muted); font-size: 11px; }
.row {
  min-width: 0;
  width: 100%;
}
.opt-lbl {
  font-size: 13px;
  color: var(--rag-muted);
}
.results {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  width: 100%;
}
.diagnostics-detail { overflow-wrap: anywhere; }
.diagnostics-detail pre { white-space: pre-wrap; }
.hit {
  transition: border-color 0.2s;
}
.hit:hover {
  border-color: var(--rag-accent);
}
.hit-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  gap: 8px;
  flex-wrap: wrap;
}
.loc {
  font-size: 12px;
  color: var(--rag-muted);
}
.fname {
  font-weight: 600;
  color: var(--rag-text);
  font-size: 13px;
}
.fpath {
  font-family: Consolas, monospace;
  font-size: 11px;
  color: var(--rag-muted);
  margin: 2px 0 8px;
  word-break: break-all;
}
.snippet {
  font-size: 13px;
  color: var(--rag-muted);
  white-space: pre-wrap;
  line-height: 1.6;
  max-height: 160px;
  overflow: auto;
}
.hint {
  padding: 40px 0;
}
</style>
