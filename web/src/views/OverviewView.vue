<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { NAlert, NButton, NCard, NEmpty, NProgress, NSpin, NTag } from 'naive-ui'
import { formatBytes, formatCount, formatSampledAt, getOverview, profileLabels, taskLabels } from '../overviewApi'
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
</script>

<template>
  <section class="overview-page">
    <header class="rag-page-header">
      <div>
        <p class="rag-eyebrow">PDF-RAG · 本地知识库</p>
        <h1>总览</h1>
        <p class="rag-muted">主手册库的资料、索引和占用概况；独立知识库单列登记信息。仅采集汇总，不调用上游模型或查询数据源。</p>
      </div>
      <n-button secondary :loading="loading" @click="refresh">刷新总览</n-button>
    </header>
    <n-alert v-if="error" type="warning" class="notice">{{ error }}<span v-if="snapshot">；下方保留上一份采样。</span></n-alert>
    <n-spin :show="loading && !snapshot">
      <template v-if="snapshot">
        <div class="sample-bar">
          <n-tag :type="error ? 'warning' : 'success'" size="small" :bordered="false">{{ error ? '最后一次请求失败' : '服务在线' }}</n-tag>
          <n-tag :type="stale ? 'warning' : 'default'" size="small" :bordered="false">{{ stale ? '采样可能已过期' : '本地采样' }}</n-tag>
          <span class="rag-muted">{{ formatSampledAt(snapshot.sampled_at) }} · 采样缓存 {{ snapshot.refresh_after_seconds }} 秒</span>
        </div>
        <n-alert v-if="snapshot.warnings.length" type="warning" class="notice">
          <div v-for="warning in snapshot.warnings" :key="warning.code">{{ warning.message }}</div>
        </n-alert>
        <div class="metrics">
          <n-card class="metric" size="small">
            <span class="label">主手册库 · 源文件</span>
            <strong>{{ formatCount(snapshot.source.files, snapshot.source.status) }}</strong>
            <span class="detail">PDF {{ formatCount(snapshot.source.pdf, snapshot.source.status) }} · Markdown {{ formatCount(snapshot.source.markdown, snapshot.source.status) }}</span>
          </n-card>
          <n-card class="metric" size="small">
            <span class="label">已索引文档</span>
            <strong>{{ formatCount(snapshot.indexed.files, snapshot.indexed.status) }}</strong>
            <span class="detail">PDF {{ formatCount(snapshot.indexed.pdf, snapshot.indexed.status) }} · Markdown {{ formatCount(snapshot.indexed.markdown, snapshot.indexed.status) }}</span>
          </n-card>
          <n-card class="metric" size="small">
            <span class="label">索引分块</span>
            <strong>{{ formatCount(snapshot.indexed.chunks) }}</strong>
            <span class="detail">{{ profileLabels[snapshot.index_profile] }}</span>
          </n-card>
          <n-card class="metric" size="small">
            <span class="label">待入库 / 缺源</span>
            <strong>{{ formatCount(snapshot.unindexed_files) }} <small>/</small> {{ formatCount(snapshot.missing_source_files) }}</strong>
            <span class="detail">源文件及索引的路径差集；不是任务剩余数</span>
          </n-card>
        </div>

        <div class="overview-grid">
          <n-card title="存储占用" size="small">
            <div class="storage-metrics">
              <div><span class="label">源文档逻辑大小</span><strong>{{ storageText(snapshot.storage.source.logical_bytes, snapshot.storage.source.status) }}</strong></div>
              <div><span class="label">活动索引目录</span><strong>{{ storageText(snapshot.storage.index.logical_bytes, snapshot.storage.index.status) }}</strong></div>
            </div>
            <p class="rag-muted footnote">以上为文件逻辑大小，不等同于物理磁盘占用。活动索引含历史版本，不含临时重建工作区；运行数据与备份另计。</p>
            <div v-if="snapshot.storage.volumes.length" class="volume-list">
              <div v-for="(volume, i) in snapshot.storage.volumes" :key="i" class="volume">
                <span class="volume-label">{{ volume.labels.join(' / ') }}</span>
                <span class="rag-muted">{{ formatBytes(volume.free_bytes) }} 可用 / {{ formatBytes(volume.total_bytes) }}</span>
                <n-progress
                  v-if="volume.total_bytes && volume.free_bytes !== null"
                  type="line" :height="7" :show-indicator="false"
                  :percentage="Math.min(100, Math.max(0, 100 * (1 - volume.free_bytes / volume.total_bytes)))"
                  :status="volume.free_bytes / volume.total_bytes < 0.1 ? 'warning' : 'default'"
                />
              </div>
            </div>
            <p v-else class="rag-muted">暂无可读磁盘容量。</p>
            <p class="rag-muted footnote">同文件系统容量只列一次，不将根目录容量相加。<span v-if="!snapshot.storage.volumes_complete">部分文件系统未采样。</span></p>
          </n-card>

          <n-card title="索引与任务" size="small">
            <div class="status-row"><span>主表</span><n-tag size="small" :type="snapshot.indexed.health === 'ready' ? 'success' : 'warning'">{{ healthLabels[snapshot.indexed.health] }}</n-tag></div>
            <div class="status-row"><span>索引模式</span><span>{{ profileLabels[snapshot.index_profile] }}</span></div>
            <div class="status-row"><span>最近任务状态</span><n-tag :type="taskType" size="small">{{ taskLabels[snapshot.task.phase] }}</n-tag></div>
            <div v-if="snapshot.task.total !== null" class="status-row"><span>成功 / 计划</span><span>{{ formatCount(snapshot.task.done) }} / {{ formatCount(snapshot.task.total) }}</span></div>
            <div v-if="snapshot.task.errors !== null" class="status-row"><span>错误</span><span>{{ formatCount(snapshot.task.errors) }}</span></div>
            <div class="status-row"><span>最近入库记录</span><span>{{ formatSampledAt(snapshot.last_ingest) }}</span></div>
            <router-link class="rag-link" to="/status">查看任务与健康 →</router-link>
          </n-card>

          <n-card title="已注册数据源" size="small">
            <div v-if="snapshot.providers === null" class="rag-muted">注册信息不可读</div>
            <n-empty v-else-if="!snapshot.providers.length" description="暂无注册的数据源" size="small" />
            <div v-else class="provider-list">
              <div v-for="source in snapshot.providers" :key="source.name" class="status-row">
                <span>{{ source.name }}</span>
                <n-tag :type="source.enabled ? 'success' : 'default'" :bordered="false" size="small">{{ source.enabled ? '已启用' : '未启用' }}</n-tag>
              </div>
            </div>
            <p class="rag-muted footnote">此处仅显示注册与配置状态，不代表上游服务可用性。</p>
            <router-link class="rag-link" to="/providers">查看数据源 →</router-link>
          </n-card>

          <n-card title="常用入口" size="small">
            <div class="quick-links">
              <router-link class="quick" to="/search"><strong>检索与证据</strong><span>搜索资料、阅读原文</span></router-link>
              <router-link class="quick" to="/files"><strong>文档列表</strong><span>按条件浏览本地索引</span></router-link>
              <router-link class="quick" to="/library"><strong>知识库统计</strong><span>类别、向量分区、历史</span></router-link>
              <router-link class="quick" to="/collections"><strong>独立知识库</strong><span>按库查询、证据回读</span></router-link>
              <router-link class="quick" to="/data"><strong>备份与迁移</strong><span>配置、数据包及预检</span></router-link>
            </div>
          </n-card>
          <n-card title="已登记独立知识库" size="small">
            <p v-if="snapshot.collections === null" class="rag-muted">登记信息暂不可读。</p>
            <n-empty v-else-if="!snapshot.collections?.length" description="暂无已启用的独立知识库" size="small" />
            <div v-else class="provider-list">
              <n-tag v-for="cid in snapshot.collections" :key="cid" :bordered="false" size="small">{{ cid }}</n-tag>
            </div>
            <p class="rag-muted footnote">独立索引的文档与占用不计入主手册库；进入各库查看状态和索引数据量。</p>
            <router-link class="rag-link" to="/collections">查看独立知识库 →</router-link>
          </n-card>
        </div>
      </template>
      <n-empty v-else-if="!loading" description="暂无采样，点击刷新重试" />
      <div v-else class="placeholder" aria-live="polite">正在采集本地概况…</div>
    </n-spin>
  </section>
</template>

<style scoped>
.overview-page { max-width: 1440px; margin: 0 auto; min-width: 0; }
.metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: var(--rag-gap); margin: 18px 0; }
.label { font-size: 13px; color: var(--rag-muted); display: block; }
.metric strong, .storage-metrics strong { display: block; color: var(--rag-text); font-size: clamp(20px, 2.3vw, 30px); line-height: 1.4; margin-top: 6px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.metric strong small { font-weight: 400; font-size: 18px; color: var(--rag-muted); }
.detail { display: block; font-size: 12px; color: var(--rag-muted); margin: 6px 0 2px; }
.overview-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--rag-gap); align-items: start; }
.sample-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 12px; }
.notice { margin: 12px 0; }
.storage-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.storage-metrics strong { font-size: clamp(18px, 2vw, 24px); }
.status-row { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; padding: 10px 0; border-bottom: 1px solid var(--rag-border); overflow-wrap: anywhere; }
.status-row span:first-child { color: var(--rag-muted); }
.status-row:last-of-type { margin-bottom: 12px; }
.footnote { margin: 10px 0; font-size: 12px; line-height: 1.6; }
.volume { display: grid; gap: 6px; grid-template-columns: 1fr; padding: 9px 0; border-top: 1px solid var(--rag-border); font-size: 12px; overflow-wrap: anywhere; }
.volume-label { color: var(--rag-text); font-size: 13px; }
.quick-links { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.quick { display: grid; gap: 6px; padding: 12px; border: 1px solid var(--rag-border); color: var(--rag-text); text-decoration: none; }
.quick span { font-size: 12px; color: var(--rag-muted); }
.quick:hover { border-color: var(--rag-accent); }
.placeholder { min-height: 200px; display: grid; place-items: center; }
@media(max-width: 760px) {
  .overview-grid { grid-template-columns: 1fr; }
  .status-row { align-items: flex-start; }
}
</style>
