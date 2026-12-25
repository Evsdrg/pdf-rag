<script setup lang="ts">
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { NAlert, NButton, NCard, NCheckbox, NEmpty, NInput, NSelect, NSpace, NSpin, NTag } from 'naive-ui'
import { ApiError, findEvidence, grepDocs, resolvePart } from '../api'
import type { EvidenceResponse, GrepMatchMode, GrepResponse, PartResolution } from '../api'

const props = defineProps<{
  query: string
  category?: string | null
  file?: string
  manufacturer?: string
  exactFiles?: string[]
}>()
const emit = defineEmits<{
  open: [file: string, page: number, expectedMd5?: string | null]
  selectFile: [file: string]
}>()
const tool = ref<'grep' | 'resolve' | 'evidence'>('grep')
const value = ref('')
const matchMode = ref<GrepMatchMode>('literal')
const modelNo = ref('')
const context = ref(false)
const grep = shallowRef<GrepResponse>()
const resolution = shallowRef<PartResolution>()
const evidence = shallowRef<EvidenceResponse>()
const busy = ref(false)
const error = ref('')
const pageNumber = ref(1)
let controller: AbortController | undefined

function reset() {
  controller?.abort()
  controller = undefined
  busy.value = false
  error.value = ''
  grep.value = resolution.value = evidence.value = undefined
  pageNumber.value = 1
}
watch(() => [tool.value, value.value, matchMode.value, modelNo.value, context.value,
  props.category, props.file, props.manufacturer, props.exactFiles], reset, { flush: 'sync' })
onScopeDispose(reset)

const scope = computed(() => ({
  category: props.category || undefined, file: props.file?.trim() || undefined,
  manufacturer: props.manufacturer, files: props.exactFiles,
}))
const evidenceDisabled = computed(() => !!scope.value.file)

async function run(cursor = '') {
  const query = value.value.trim()
  if (!query) { error.value = '请输入查询条件'; return }
  if (tool.value === 'evidence' && evidenceDisabled.value) {
    error.value = '证据接口不支持文件名子串，请先核对手册并选定确切路径，或清除文件名筛选。'
    return
  }
  controller?.abort()
  const request = new AbortController()
  controller = request
  busy.value = true
  error.value = ''
  if (!cursor) {
    grep.value = resolution.value = evidence.value = undefined
    pageNumber.value = 1
  }
  try {
    if (tool.value === 'grep') {
      const result = await grepDocs(query, matchMode.value, scope.value, cursor, request.signal)
      if (controller !== request || request.signal.aborted) return
      grep.value = result
      if (cursor) pageNumber.value += 1
    } else if (tool.value === 'resolve') {
      const result = await resolvePart(query, request.signal)
      if (controller === request && !request.signal.aborted) resolution.value = result
    } else {
      const result = await findEvidence(query, {
        category: scope.value.category, manufacturer: scope.value.manufacturer,
        files: scope.value.files, model_no: modelNo.value.trim(),
      }, context.value, request.signal)
      if (controller === request && !request.signal.aborted) evidence.value = result
    }
  } catch (e) {
    if (controller !== request || request.signal.aborted) return
    if (e instanceof ApiError && ['STALE_CURSOR', 'INVALID_CURSOR', 'SOURCE_CHANGED'].includes(e.code ?? '')) {
      grep.value = resolution.value = evidence.value = undefined
      pageNumber.value = 1
    }
    error.value = (e as Error).message
  } finally {
    if (controller === request) { busy.value = false; controller = undefined }
  }
}

const snippetLabels: Record<string, string> = {
  exact: '片段与回读文本吻合', anchor_only: '仅定位到锚点', not_matched: '未匹配回读文本', no_text: '无文本', not_checked: '未检查片段',
}
function select(file: string) {
  emit('selectFile', file)
}
</script>

<template>
  <n-card title="原文检索、型号消歧与证据核验" size="small">
    <n-space vertical>
      <n-space align="center" wrap>
        <n-select v-model:value="tool" style="width: 180px" aria-label="工具"
          :options="[{ label: '索引原文 Grep', value: 'grep' }, { label: '本地型号消歧', value: 'resolve' }, { label: '证据核验', value: 'evidence' }]" />
        <n-input v-model:value="value" placeholder="输入工具查询" :input-props="{ 'aria-label': '工具查询' }" style="max-width: 300px" @keyup.enter="run()" />
        <n-button v-if="query" size="small" @click="value = query">填入上方查询</n-button>
        <n-select v-if="tool === 'grep'" v-model:value="matchMode" style="width: 150px" aria-label="原文匹配模式"
          :options="[{ label: '字面匹配', value: 'literal' }, { label: '符号匹配', value: 'symbol' }, { label: '正则表达式', value: 'regex' }]" />
        <n-input v-if="tool === 'evidence'" v-model:value="modelNo" placeholder="精确型号（可选）" :input-props="{ 'aria-label': '核验型号' }" style="width: 160px" />
        <n-checkbox v-if="tool === 'evidence'" v-model:checked="context">回读邻页（可能调用 OCR）</n-checkbox>
        <n-button type="primary" :loading="busy" :disabled="evidenceDisabled && tool === 'evidence'" @click="run()">执行</n-button>
      </n-space>
      <n-alert v-if="tool === 'resolve'" type="info">仅在本地索引查找候选，不联系数据源。型号相同不代表手册唯一，须按厂商和版本选定原件。</n-alert>
      <n-alert v-else-if="tool === 'grep'" type="info">匹配索引文本（含重复块），不是源文件逐字扫描。点选命中页时携带索引摘要回读。</n-alert>
      <n-alert v-else type="info">仅全文检索、不调用向量嵌入或重排；核验原件摘要、页号与片段，不代表参数正确。回读文本可能触发已配置 OCR。</n-alert>
      <n-alert v-if="tool === 'evidence' && evidenceDisabled" type="warning">请清除上方文件名子串筛选，或明确选择一份手册；不会静默扩大范围。</n-alert>
      <n-alert v-if="tool !== 'resolve' && exactFiles?.length === 0" type="warning">精确手册范围为空，不检索任何文件。</n-alert>
      <n-alert v-if="error" type="error" role="alert">{{ error }}</n-alert>
      <n-spin :show="busy">
        <template v-if="grep">
          <p>第 {{ pageNumber }} 批 · 本批 {{ grep.count }} 页 / 共 {{ grep.total }} 个命中页</p>
          <p v-for="warning in grep.warnings" :key="warning.code" role="status">{{ warning.message }}</p>
          <n-empty v-if="!grep.results.length" description="暂无索引原文命中" />
          <n-card v-for="hit in grep.results" :key="hit.file + ':' + hit.page" size="small" class="result">
            <n-space align="center" wrap>
              <b>{{ hit.file }} · 页/节 {{ hit.page }}</b>
              <n-tag>{{ hit.indexed_matches }} 次索引匹配</n-tag>
              <n-button size="small" @click="emit('open', hit.file, hit.page, hit.index_md5)">核对原件</n-button>
            </n-space>
            <pre v-for="c in hit.contexts" :key="c.chunk_id + ':' + c.start_offset">{{ c.context }}</pre>
            <span v-if="hit.omitted_contexts || hit.contexts_truncated">上下文有截断，需在原件中进一步核对。</span>
          </n-card>
          <n-space>
            <n-button size="small" @click="run()">回到首批</n-button>
            <n-button size="small" :disabled="!grep.next_cursor || busy" @click="run(grep.next_cursor || '')">下一批</n-button>
          </n-space>
        </template>
        <template v-if="resolution">
          <n-alert :type="resolution.manual_resolution === 'ambiguous' ? 'warning' : 'info'">
            型号解析：{{ resolution.resolution }} · 手册判定：{{ resolution.manual_resolution }} · {{ resolution.manual_count }} 份手册 / {{ resolution.total }} 个候选
          </n-alert>
          <p v-for="warning in resolution.warnings" :key="warning.code">{{ warning.message }}</p>
          <p v-if="resolution.truncated">候选有截断，请细化型号或编号，不能据此推断唯一。</p>
          <n-empty v-if="!resolution.candidates.length" description="无本地候选" />
          <n-card v-for="(candidate, i) in resolution.candidates" :key="i" class="result" size="small">
            <p>{{ candidate.model || '型号未登记' }} · {{ candidate.manufacturer || '厂商未知' }} · {{ candidate.provider }} {{ candidate.provider_product_id }} · {{ candidate.exact ? '精确型号/编号' : '近似候选' }}</p>
            <div v-for="(file, j) in candidate.files" :key="file" class="manual">
              <span>{{ file }}（{{ candidate.file_versions[j] || '版本未知' }}）</span>
              <n-button size="small" @click="select(file)">限定此手册</n-button>
              <n-button size="small" @click="emit('open', file, 1)">阅读</n-button>
            </div>
            <p v-if="candidate.files_omitted">另有 {{ candidate.files_omitted }} 份路径未列出。</p>
          </n-card>
        </template>
        <template v-if="evidence">
          <n-alert v-if="evidence.manual_resolution" :type="evidence.manual_resolution === 'ambiguous' ? 'warning' : 'info'">
            手册判定：{{ evidence.manual_resolution }} · {{ evidence.manual_count ?? '未知' }} 份
            <div v-for="m in evidence.manuals" :key="m.file" class="manual">
              <span>{{ m.file }} · {{ m.model_no }} {{ m.version }}</span>
              <n-button size="small" @click="select(m.file)">限定此手册</n-button>
            </div>
          </n-alert>
          <p v-for="warning in evidence.warnings" :key="warning.code">{{ warning.message }}</p>
          <p v-if="evidence.degraded.length">降级：{{ evidence.degraded.join('、') }}</p>
          <p v-if="evidence.truncated">结果有截断；省略 {{ evidence.omitted_results }} 条，{{ evidence.continuation?.reason || '请细化查询' }}。</p>
          <n-empty v-if="!evidence.evidence.length" description="暂无可靠证据；若有多份手册，请先选择原件" />
          <n-card v-for="(item, i) in evidence.evidence" :key="i" class="result" size="small">
            <n-space wrap align="center">
              <b>{{ item.file }} · {{ item.page_basis === 'physical' ? '页' : '节' }} {{ item.page }}</b>
              <n-tag :type="item.source_verified ? 'success' : 'warning'">{{ item.source_verified ? '原件摘要已核验' : '原件未核验' }}</n-tag>
              <n-tag :type="item.snippet_match === 'exact' ? 'success' : 'warning'">{{ snippetLabels[item.snippet_match] }}</n-tag>
              <n-button size="small" @click="emit('open', item.file, item.page, item.snippet_ref.index_md5)">阅读原件</n-button>
            </n-space>
            <p v-if="item.model_match !== null">型号{{ item.model_match ? '匹配' : '不匹配' }}</p>
            <pre>{{ item.text }}</pre>
            <details v-if="item.context?.length"><summary>邻页回读</summary>
              <div v-for="(entry,j) in item.context" :key="j"><span>页/节 {{ entry.page }} · {{ entry.basis }}{{ entry.truncated ? ' · 截断' : '' }}{{ entry.ocr ? ' · OCR' : '' }}</span><pre>{{ entry.text }}</pre><p v-for="w in entry.warnings" :key="w.code">{{ w.message }}</p></div>
            </details>
          </n-card>
        </template>
      </n-spin>
    </n-space>
  </n-card>
</template>

<style scoped>
.result { margin: 8px 0; }
.manual { display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin: 6px 0; }
.manual > span { overflow-wrap:anywhere; }
pre { white-space:pre-wrap; overflow-wrap:anywhere; max-height:18em; overflow:auto; background: var(--rag-surface-subtle); border: 1px solid var(--rag-border); border-radius: var(--rag-radius); padding:8px; }
</style>
