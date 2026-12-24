<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { NAlert, NButton, NCard, NEmpty, NSpin, NTag } from 'naive-ui'
import { formatBytes, formatCount, formatSampledAt, formatPercent, percentage, documentMix, coveragePercent, storageComparison, getOverview, profileLabels, taskLabels } from '../overviewApi'
import type { Overview } from '../overviewApi'

const snapshot = ref<Overview | null>(null)
const error = ref('')
const loading = ref(false)
const now = ref(Date.now())
let controller: AbortController | undefined
let timer: ReturnType<typeof setInterval> | undefined
let lastAttempt = 0
let disposed = false

const age = computed(() => {
  if (!snapshot.value) return null
  const at = Date.parse(snapshot.value.sampled_at)
  return Number.isNaN(at) ? null : Math.max(0, Math.floor((now.value - at) / 1000))
})
const stale = computed(() => !!snapshot.value && (age.value == null || age.value >= snapshot.value.refresh_after_seconds))
const taskType = computed(() => {
  const phase = snapshot.value?.task.phase
  if (phase === 'done') return 'success'
  if (phase === 'partial' || phase === 'interrupted') return 'warning'
  if (phase === 'failed') return 'error'
  if (phase === 'preparing' || phase === 'extracting' || phase === 'indexing') return 'info'
  return 'default'
})

async function refresh() {
  if (loading.value || disposed) return
  loading.value = true
  lastAttempt = Date.now()
  const request = new AbortController()
  controller = request
  try {
    snapshot.value = await getOverview(request.signal)
    error.value = ''
  } catch (e) {
    if (!request.signal.aborted) error.value = `总览暂不可用：${(e as Error).message}`
  } finally {
    if (controller === request) {
      loading.value = false
      now.value = Date.now()
    }
  }
}

function tick() {
  now.value = Date.now()
  // No frequent disk sampling on an open tab: let the server cache expire first.
  if (!document.hidden && stale.value && now.value - lastAttempt >= 60_000) void refresh()
}

onMounted(() => {
  void refresh()
  timer = setInterval(tick, 1000)
  document.addEventListener('visibilitychange', tick)
})
onUnmounted(() => {
  disposed = true
  controller?.abort()
  if (timer) clearInterval(timer)
  document.removeEventListener('visibilitychange', tick)
})

function storageText(bytes: number | null, status: string) {
  return status === 'unavailable' || bytes == null ? '未知' : (status === 'partial' ? '≥ ' : '') + formatBytes(bytes)
}
const healthLabels = { ready: '全文索引就绪', degraded: '全文索引待检查', missing: '暂无索引', unknown: '索引状态未知' }
const pdfShare = computed(() => snapshot.value ? documentMix(snapshot.value.source) : null)
const coverage = computed(() => snapshot.value ? coveragePercent(snapshot.value) : null)
const storageBars = computed(() => snapshot.value ? storageComparison(snapshot.value.storage) : null)
const taskProgress = computed(() => snapshot.value
  ? percentage(snapshot.value.task.done, snapshot.value.task.total) : null)
function volumeUsage(free: number | null, total: number | null) {
  return free == null || total == null ? null : percentage(total - free, total)
}
function percentWidth(percent: number | null) {
  return percent == null ? '0%' : `${percent}%`
}
</script>

<template>
  <section class="overview-page">
    <header class="rag-page-header dashboard-header">
      <div>
        <h1>总览</h1>
        <div v-if="snapshot" class="sample-bar">
          <n-tag :type="error ? 'warning' : 'success'" size="small" :bordered="false">{{ error ? '请求失败' : '服务在线' }}</n-tag>
          <n-tag v-if="stale" type="warning" size="small" :bordered="false">采样过期</n-tag>
          <span class="rag-muted" :title="`采样缓存 ${snapshot.refresh_after_seconds} 秒`">{{ formatSampledAt(snapshot.sampled_at) }}</span>
        </div>
      </div>
      <n-button secondary :loading="loading" @click="refresh">刷新</n-button>
    </header>
    <n-alert v-if="error" type="warning" class="notice">{{ error }}<span v-if="snapshot">；保留上次采样。</span></n-alert>
    <n-spin :show="loading && !snapshot">
      <template v-if="snapshot">
        <n-alert v-if="snapshot.warnings.length" type="warning" class="notice">
          <div v-for="warning in snapshot.warnings" :key="warning.code">{{ warning.message }}</div>
        </n-alert>
        <div class="metrics">
          <n-card class="metric" size="small">
            <span class="label">主手册库 · 源文件</span>
            <strong class="number">{{ formatCount(snapshot.source.files, snapshot.source.status) }}</strong>
            <div v-if="pdfShare !== null" class="track mix" role="img"
              :aria-label="`文档类型：PDF ${formatPercent(pdfShare)}，Markdown ${formatPercent(100-pdfShare)}`">
              <span class="fill pdf" :style="{ width: percentWidth(pdfShare) }"></span>
              <span class="fill markdown" :style="{ width: percentWidth(100-pdfShare) }"></span>
            </div>
            <div class="legend">
              <span><i class="dot pdf" aria-hidden="true"></i>PDF <b>{{ formatCount(snapshot.source.pdf, snapshot.source.status) }}</b></span>
              <span><i class="dot markdown" aria-hidden="true"></i>MD <b>{{ formatCount(snapshot.source.markdown, snapshot.source.status) }}</b></span>
            </div>
          </n-card>
          <n-card class="metric" size="small">
            <span class="label">已索引文档</span>
            <strong class="number">{{ formatCount(snapshot.indexed.files, snapshot.indexed.status) }}</strong>
            <template v-if="coverage !== null">
              <div class="track" role="progressbar" aria-label="源文件索引覆盖率" :aria-valuenow="coverage" aria-valuemin="0" aria-valuemax="100">
                <span class="fill good" :style="{ width: percentWidth(coverage) }"></span>
              </div>
              <div class="legend"><span>源文件覆盖</span><b class="good-text">{{ formatPercent(coverage) }}</b></div>
            </template>
            <div v-else class="muted-detail">覆盖率 {{ snapshot.source.status === 'complete' && snapshot.source.files === 0 ? '无源文件' : '未知' }}</div>
          </n-card>
          <n-card class="metric" size="small">
            <span class="label">索引分块</span>
            <strong class="number">{{ formatCount(snapshot.indexed.chunks) }}</strong>
            <n-tag size="small" :type="snapshot.index_profile === 'unknown' ? 'warning' : 'info'" :bordered="false">{{ profileLabels[snapshot.index_profile] }}</n-tag>
          </n-card>
          <n-card class="metric" size="small">
            <div class="split-metric">
              <div><span class="label">待入库</span><strong class="number" :class="{ 'warning-text': snapshot.unindexed_files !== null && snapshot.unindexed_files > 0 }">{{ formatCount(snapshot.unindexed_files) }}</strong></div>
              <div><span class="label">缺源</span><strong class="number" :class="{ 'warning-text': snapshot.missing_source_files !== null && snapshot.missing_source_files > 0 }">{{ formatCount(snapshot.missing_source_files) }}</strong></div>
            </div>
            <n-tag v-if="snapshot.unindexed_files === 0 && snapshot.missing_source_files === 0" type="success" size="small" :bordered="false">已同步</n-tag>
            <n-tag v-else-if="snapshot.unindexed_files !== null && snapshot.missing_source_files !== null" type="warning" size="small" :bordered="false">待检查</n-tag>
          </n-card>
        </div>

        <div class="overview-grid">
          <n-card title="存储占用" size="small">
            <template #header-extra><span class="header-note">逻辑大小</span></template>
            <div class="storage-lines">
              <div class="measure">
                <div class="measure-label"><span>源文档</span><strong>{{ storageText(snapshot.storage.source.logical_bytes, snapshot.storage.source.status) }}</strong></div>
                <div v-if="storageBars" class="track size-track" role="img" :aria-label="`源文档相对大小 ${formatPercent(storageBars.source)}`"><span class="fill pdf" :style="{ width: percentWidth(storageBars.source) }"></span></div>
              </div>
              <div class="measure">
                <div class="measure-label"><span>活动索引</span><strong>{{ storageText(snapshot.storage.index.logical_bytes, snapshot.storage.index.status) }}</strong></div>
                <div v-if="storageBars" class="track size-track" role="img" :aria-label="`活动索引相对大小 ${formatPercent(storageBars.index)}`"><span class="fill index" :style="{ width: percentWidth(storageBars.index) }"></span></div>
              </div>
            </div>
            <div class="volume-section">
              <div class="subheading">磁盘使用率 <n-tag v-if="!snapshot.storage.volumes_complete" type="warning" size="small">采样不全</n-tag></div>
              <div v-if="snapshot.storage.volumes.length">
                <div v-for="(volume, i) in snapshot.storage.volumes" :key="i" class="volume">
                  <div class="measure-label"><span class="volume-label" :title="volume.labels.join(' / ')">{{ volume.labels.join(' / ') }}</span><strong>{{ formatPercent(volumeUsage(volume.free_bytes, volume.total_bytes)) }}</strong></div>
                  <div v-if="volumeUsage(volume.free_bytes, volume.total_bytes) !== null" class="track size-track" role="img" :aria-label="`磁盘已用 ${formatPercent(volumeUsage(volume.free_bytes, volume.total_bytes))}`">
                    <span class="fill" :class="(volumeUsage(volume.free_bytes, volume.total_bytes) ?? 0) >= 90 ? 'warn' : 'good'" :style="{ width: percentWidth(volumeUsage(volume.free_bytes, volume.total_bytes)) }"></span>
                  </div>
                  <div class="legend"><span>可用 {{ formatBytes(volume.free_bytes) }}</span><span>共 {{ formatBytes(volume.total_bytes) }}</span></div>
                </div>
              </div>
              <span v-else class="rag-muted">容量未知</span>
            </div>
          </n-card>

          <n-card title="索引与任务" size="small">
            <template #header-extra><router-link class="rag-link" to="/status">详情 →</router-link></template>
            <div class="task-top">
              <n-tag :type="snapshot.indexed.health === 'ready' ? 'success' : 'warning'" :bordered="false">{{ healthLabels[snapshot.indexed.health] }}</n-tag>
              <n-tag :type="taskType" :bordered="false">{{ taskLabels[snapshot.task.phase] }}</n-tag>
            </div>
            <div v-if="snapshot.task.total !== null" class="task-progress">
              <div class="measure-label"><span>最近任务 · 成功 / 计划</span><strong>{{ formatCount(snapshot.task.done) }} / {{ formatCount(snapshot.task.total) }}</strong></div>
              <div v-if="taskProgress !== null" class="track size-track" role="progressbar" aria-label="成功文档占计划比例" :aria-valuenow="taskProgress" aria-valuemin="0" aria-valuemax="100">
                <span class="fill" :class="snapshot.task.phase === 'failed' || snapshot.task.phase === 'partial' ? 'warn' : 'good'" :style="{ width: percentWidth(taskProgress) }"></span>
              </div>
            </div>
            <div v-if="snapshot.task.errors !== null" class="status-row"><span>错误</span><strong :class="{ 'warning-text': snapshot.task.errors > 0 }">{{ formatCount(snapshot.task.errors) }}</strong></div>
            <div class="status-row"><span>最近入库</span><span>{{ formatSampledAt(snapshot.last_ingest) }}</span></div>
          </n-card>

          <n-card title="数据源" size="small">
            <template #header-extra><router-link class="rag-link" to="/providers">详情 →</router-link></template>
            <span v-if="snapshot.providers === null" class="rag-muted">注册信息不可读</span>
            <span v-else-if="!snapshot.providers.length" class="rag-muted">未注册</span>
            <div v-else class="source-list" title="启用仅表示配置状态，不代表已探测上游">
              <div v-for="source in snapshot.providers" :key="source.name" class="source-item">
                <strong>{{ source.name }}</strong>
                <n-tag :type="source.enabled ? 'success' : 'default'" :bordered="false" size="small">{{ source.enabled ? '已启用' : '未启用' }}</n-tag>
              </div>
            </div>
          </n-card>

          <n-card title="独立知识库" size="small">
            <template #header-extra><router-link class="rag-link" to="/collections">详情 →</router-link></template>
            <span v-if="snapshot.collections === null" class="rag-muted">登记信息不可读</span>
            <span v-else-if="!snapshot.collections?.length" class="rag-muted">未启用</span>
            <div v-else class="collection-list">
              <n-tag v-for="cid in snapshot.collections" :key="cid" :bordered="false">{{ cid }}</n-tag>
            </div>
          </n-card>
        </div>
        <details class="sampling-note">
          <summary>统计口径</summary>
          <p>主手册库与独立知识库分开统计。待入库、缺源为路径差集；仅完整采样展示覆盖率与图表。文件逻辑大小不含运行数据、备份或临时工作区，不等同磁盘物理占用；同文件系统容量仅列一次。数据源只列配置状态，不主动探测。采样缓存 {{ snapshot.refresh_after_seconds }} 秒。</p>
        </details>
      </template>
      <n-empty v-else-if="!loading" description="暂无采样，点击刷新重试" />
      <div v-else class="placeholder" aria-live="polite">采集中…</div>
    </n-spin>
  </section>
</template>

<style scoped>
.overview-page { max-width: 1440px; margin: 0 auto; min-width: 0; }
.dashboard-header { margin-bottom: 12px; align-items: center; }
.sample-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 13px; }
.metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--rag-gap); margin: 14px 0; }
.metric { min-width: 0; }
.label { font-size: 14px; color: var(--rag-muted); display: block; }
.number { display: block; color: var(--rag-text); font-size: clamp(23px, 2.6vw, 32px); line-height: 1.3; margin: 8px 0 10px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.split-metric { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.overview-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--rag-gap); align-items: stretch; }
.notice { margin: 12px 0; }
.track { display: flex; width: 100%; height: 9px; border-radius: 3px; overflow: hidden; background: var(--rag-border); }
.fill { display: block; height: 100%; transition: width .22s ease; }
.pdf { background: #89b4fa; }.markdown { background: #7dd3c7; }.index { background: #a6a6ef; }
.good { background: #65c6a4; }.warn { background: #efb366; }
.good-text { color: #8ddbbd; }.warning-text { color: #f3c083; }
.dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; }
.legend { display: flex; justify-content: space-between; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 7px; color: var(--rag-muted); font-size: 13px; }
.legend b { color: var(--rag-text); font-weight: 600; }.legend b.good-text { color: #8ddbbd; }
.muted-detail,.header-note { color: var(--rag-muted); font-size: 13px; }
.measure-label { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 7px; font-size: 14px; color: var(--rag-muted); }
.measure-label strong { flex: 0 0 auto; font-size: 19px; color: var(--rag-text); font-weight: 650; font-variant-numeric: tabular-nums; }
.storage-lines { display: grid; gap: 15px; }
.size-track { height: 12px; }
.volume-section { border-top: 1px solid var(--rag-border); margin-top: 20px; padding-top: 13px; }
.subheading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 600; margin-bottom: 8px; }
.volume { margin-top: 12px; }.volume-label { color: var(--rag-text); overflow-wrap: anywhere; }
.task-top { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 18px; }
.task-progress { margin-bottom: 15px; }
.status-row { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; padding: 10px 0; border-bottom: 1px solid var(--rag-border); overflow-wrap: anywhere; }
.status-row span:first-child { color: var(--rag-muted); }
.source-list { display: grid; gap: 8px; }.source-item { display:flex; justify-content:space-between; gap:8px; align-items:center; min-width:0; }
.source-item strong { font-weight: 600; overflow-wrap:anywhere; }
.collection-list { display:flex; gap:8px; flex-wrap:wrap; min-width:0; }
.sampling-note { margin: 14px 2px; color: var(--rag-muted); font-size:13px; }
.sampling-note summary { cursor:pointer; width: max-content; max-width: 100%; color: var(--rag-text); }
.sampling-note p { margin:8px 0 0; max-width: 900px; line-height:1.6; }
.placeholder { min-height: 140px; display: grid; place-items: center; }
@media(max-width: 1050px) { .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media(max-width: 760px) {
  .overview-grid { grid-template-columns: 1fr; }
  .status-row { align-items: flex-start; }
  .metrics { gap: 10px; }
  .label, .legend { font-size:13px; }
  .measure-label strong { font-size:17px; }
}
@media(max-width: 300px) { .metrics { grid-template-columns: 1fr; } }
@media(prefers-reduced-motion: reduce) { .fill { transition: none; } }
</style>
