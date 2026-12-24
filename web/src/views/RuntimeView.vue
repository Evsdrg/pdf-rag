<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref } from 'vue'
import { NAlert, NButton, NCard, NSpin, NTable, NTag } from 'naive-ui'
import RagStat from '../components/ui/RagStat.vue'
import { metricBucketsText } from '../components/ui/chartModel'
const RagChart = defineAsyncComponent(() => import('../components/ui/RagChart.vue'))
import { getRuntimeMetrics, milliseconds, numberLabel } from '../runtimeApi'
import type { MetricsWindow, RuntimeMetrics } from '../runtimeApi'

const range = ref<MetricsWindow>('24h')
const metrics = ref<RuntimeMetrics | null>(null)
const error = ref('')
const loading = ref(false)
const ranges = [{ value: '24h', label: '24 小时' }, { value: '7d', label: '7 天' }, { value: '30d', label: '30 天' }] as const
let controller: AbortController | undefined
let timer: ReturnType<typeof setInterval> | undefined
let disposed = false
async function refresh(next = range.value) {
  if (disposed) return
  controller?.abort()
  const selected = new AbortController()
  controller = selected
  range.value = next
  if (metrics.value?.window !== next) metrics.value = null
  loading.value = true
  try {
    const data = await getRuntimeMetrics(next, selected.signal)
    if (controller === selected && !selected.signal.aborted) {
      metrics.value = data
      error.value = ''
    }
  } catch (e) {
    if (controller === selected && !selected.signal.aborted) error.value = '读取运行统计失败：' + (e as Error).message
  } finally {
    if (controller === selected) loading.value = false
  }
}
onMounted(() => {
  void refresh()
  timer = setInterval(() => { if (!document.hidden && !loading.value) void refresh() }, 30_000)
})
onUnmounted(() => {
  disposed = true
  controller?.abort()
  if (timer) clearInterval(timer)
})

const categories = computed(() => metrics.value?.buckets.map(b => metricBucketsText(b.start, metrics.value!.bucket_seconds)) ?? [])
const bucketLabel = computed(() => metrics.value ? (metrics.value.bucket_seconds/3600)+' 小时 / 桶' : '')
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
const rangeCaption = computed(() => {
  const m=metrics.value
  if(!m?.buckets.length) return ''
  return metricBucketsText(m.buckets[0]!.start,m.bucket_seconds,true) + ' – ' + metricBucketsText(m.buckets.at(-1)!.start+m.bucket_seconds,m.bucket_seconds,true)
})
const callSeries = computed(() => [
  { label: '成功', color: 'var(--rag-accent)', values: metrics.value?.buckets.map(b => b.calls == null || b.errors == null || b.errors > b.calls ? null : b.calls-b.errors) ?? [] },
  { label: '错误', color: 'var(--rag-error)', values: metrics.value?.buckets.map(b => b.errors) ?? [] },
])
const latencySeries = computed(() => [
  { label: '平均耗时', color: 'var(--rag-success)', values: metrics.value?.buckets.map(b => b.avg_ms) ?? [] },
])
const callCount = computed(() => metrics.value?.status === 'observed' ? metrics.value.total.calls : null)
const errorCount = computed(() => metrics.value?.status === 'observed' ? metrics.value.total.errors : null)
const successRate = computed(() => {
  const n = callCount.value, errors = errorCount.value
  return n != null && n > 0 && errors != null ? numberLabel((n - errors) / n * 100) + '%' : '—'
})
</script>

<template>
  <section class="runtime-page">
    <header class="rag-page-header">
      <div><p class="rag-eyebrow">PDF-RAG · 运行监控</p><h1>运行统计</h1></div>
      <div class="toolbar">
        <n-button v-for="item in ranges" :key="item.value" size="small" :type="range === item.value ? 'primary' : 'default'" :secondary="range === item.value" @click="refresh(item.value)">{{ item.label }}</n-button>
        <n-button size="small" :loading="loading" @click="refresh()">刷新</n-button>
      </div>
    </header>
    <n-alert v-if="error" type="error" class="gap">{{ error }}</n-alert>
    <n-spin :show="loading && !metrics">
      <template v-if="metrics">
        <div class="status-row">
          <n-tag :type="metrics.capture_enabled ? 'success' : 'warning'">{{ metrics.capture_enabled ? 'MCP 采集已启用' : '新增采集已停用' }}</n-tag>
          <n-tag v-if="metrics.status === 'empty'" size="small">暂无所选时段记录</n-tag>
          <n-tag v-if="metrics.status === 'unavailable'" type="error" size="small">统计暂不可用</n-tag>
          <n-tag v-if="metrics.capture_degraded" type="warning" size="small">本进程采集不完整</n-tag>
          <span class="rag-muted">{{ new Date(metrics.sampled_at * 1000).toLocaleString('zh-CN') }}</span>
        </div>
        <div class="summary">
          <n-card size="small"><RagStat label="已采集 MCP 调用" :value="numberLabel(callCount)" /></n-card>
          <n-card size="small"><RagStat label="错误" :value="numberLabel(errorCount)" :tone="errorCount ? 'error' : 'normal'" /></n-card>
          <n-card size="small"><RagStat label="成功率" :value="successRate" /></n-card>
          <n-card size="small"><RagStat label="平均耗时" :value="milliseconds(metrics.total.avg_ms)" /></n-card>
        </div>
        <div class="range-caption"><span>{{ rangeCaption }} · {{ timezone }}</span><n-tag size="small">{{ bucketLabel }} · 末桶进行中</n-tag></div>
        <div class="chart-grid">
          <n-card title="MCP 调用趋势" size="small">
            <RagChart :categories="categories" :series="callSeries" kind="bar" stacked incomplete-last description="MCP 各时间桶成功和错误次数，未观测区间留空，末桶未完成" />
          </n-card>
          <n-card title="MCP 耗时趋势" size="small">
            <RagChart :categories="categories" :series="latencySeries" unit=" ms" incomplete-last description="MCP 各时间桶平均耗时，未观测区间断线，末桶未完成" />
          </n-card>
        </div>
        <div class="chart-grid">
          <n-card title="工具调用分布" size="small">
            <div v-if="metrics.tools.length" class="tool-table-scroll">
              <n-table class="tools" size="small" :single-line="false"><thead><tr><th>工具</th><th>调用</th><th>错误</th><th>平均耗时</th></tr></thead>
                <tbody><tr v-for="tool in metrics.tools" :key="tool.tool">
                  <td>{{ tool.tool === 'other' ? '其他工具' : tool.tool }}</td><td>{{ numberLabel(tool.calls) }}</td><td>{{ numberLabel(tool.errors) }}</td><td>{{ milliseconds(tool.avg_ms) }}</td>
                </tr></tbody>
              </n-table>
            </div>
            <div v-else class="empty">暂无记录</div>
          </n-card>
          <n-card title="近期检索日志样本" size="small">
            <template #header-extra><n-tag size="small">REST + MCP</n-tag></template>
            <template v-if="metrics.retrieval_sample.status === 'observed'">
              <div class="sample-grid">
                <div><span>检索记录</span><strong>{{ numberLabel(metrics.retrieval_sample.observations) }}</strong></div>
                <div><span>缓存命中</span><strong>{{ numberLabel(metrics.retrieval_sample.cache_hits) }}</strong></div>
                <div><span>降级</span><strong>{{ numberLabel(metrics.retrieval_sample.degraded) }}</strong></div>
                <div><span>未缓存 P50 / P95（n={{ metrics.retrieval_sample.uncached_latency_samples }}）</span><strong>{{ milliseconds(metrics.retrieval_sample.uncached_p50_ms) }} / {{ milliseconds(metrics.retrieval_sample.uncached_p95_ms) }}</strong></div>
              </div>
              <n-table class="tools upstream" size="small" :single-line="false"><thead><tr><th>模型接口</th><th>调用</th><th>尝试</th><th>重试</th></tr></thead>
                <tbody>
                  <tr v-for="(item, op) in metrics.retrieval_sample.upstream" :key="op"><td>{{ op === 'embeddings' ? '向量化' : '重排' }}</td><td>{{ numberLabel(item.calls) }}</td><td>{{ numberLabel(item.attempts) }}</td><td>{{ numberLabel(item.retries) }}</td></tr>
                </tbody>
              </n-table>
            </template>
            <div v-else class="empty">{{ metrics.retrieval_sample.status === 'unavailable' ? '日志暂不可读' : '暂无检索计时记录' }}</div>
            <div class="sample-note rag-muted">当前日志尾部最多 1 MiB{{ metrics.retrieval_sample.tail_truncated ? "（已截断）" : "" }} · 非指定时间范围</div>
          </n-card>
        </div>
        <details class="rag-muted">
          <summary>各时间桶明细</summary>
          <div class="tool-table-scroll"><n-table size="small"><thead><tr><th>开始时间（{{ timezone }}）</th><th>调用</th><th>错误</th><th>平均耗时</th></tr></thead><tbody>
            <tr v-for="(bucket,i) in metrics.buckets" :key="bucket.start"><td>{{ metricBucketsText(bucket.start,metrics.bucket_seconds,true) }}{{ i === metrics.buckets.length-1 ? '（进行中）' : '' }}</td><td>{{ numberLabel(bucket.calls) }}</td><td>{{ numberLabel(bucket.errors) }}</td><td>{{ milliseconds(bucket.avg_ms) }}</td></tr>
          </tbody></n-table></div>
        </details>
        <details class="rag-muted">
          <summary>统计口径</summary>
          <p>MCP 图表统计新版开始采集的工具调用完成次数；工具错误、异常和取消均计为错误。仅按 UTC 聚合，标签为浏览器本地时间；没有观测的时段留空，不代表服务无调用。最后一个时间桶尚未结束；按批写入，崩溃或存储故障可能丢失尚未保存的统计。保留 30 天，不记录请求文本或结果。</p>
          <p>检索日志是已有计时记录的独立样本，含 REST 与 MCP 共享检索核心，不等于 MCP 调用数，不与图表相加。未缓存耗时百分位只使用对应样本。</p>
        </details>
      </template>
      <div v-else class="empty">{{ loading ? '读取统计…' : '暂无运行统计' }}</div>
    </n-spin>
  </section>
</template>
<style scoped>
.runtime-page { min-width: 0; width: 100%; }
.toolbar, .status-row, .range-caption { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.status-row, .range-caption { margin-bottom: 12px; }.range-caption { color:var(--rag-muted);font-size:13px;justify-content:space-between; }
.status-row .rag-muted { margin-left: auto; font-size: 12px; }
.summary { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: var(--rag-gap); margin-bottom: var(--rag-gap); }
.summary span, .sample-grid span { display: block; color: var(--rag-muted); font-size: 13px; }
.summary strong { display: block; color: var(--rag-text); font-size: clamp(19px, 2vw, 28px); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.chart-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: var(--rag-gap); margin-bottom: var(--rag-gap); }
.tool-table-scroll { max-height: 320px; overflow: auto; }
.tools { width: 100%; text-align: left; border-collapse: collapse; font-size: 13px; }
.tools th, .tools td { padding: 9px 7px; border-bottom: 1px solid var(--rag-border); white-space: nowrap; font-variant-numeric: tabular-nums; }
.tools th { position: sticky; top: 0; background: var(--rag-surface); z-index: 1; }
.tools th:not(:first-child),.tools td:not(:first-child) { text-align: right; }
.sample-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; margin-bottom: 10px; }
.sample-grid strong { font-size: clamp(15px, 1.4vw, 20px); overflow-wrap: anywhere; }
.sample-note, details { margin-top: 12px; font-size: 12px; }
details summary { cursor: pointer; }
details p { line-height: 1.6; }
.gap { margin-bottom: var(--rag-gap); }
.empty { color: var(--rag-muted); padding: 24px 0; text-align: center; }
@media(max-width: 900px) { .chart-grid { grid-template-columns: minmax(0,1fr); } .summary { grid-template-columns: repeat(2,minmax(0,1fr)); } }
@media(max-width: 450px) { .status-row .rag-muted { margin-left: 0; width: 100%; } .sample-grid strong { font-size: 16px; } }
</style>
