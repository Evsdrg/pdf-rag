<script setup lang="ts">
import { computed, onUnmounted, shallowRef, watch } from 'vue'
import { NAlert, NButton, NCard, NEmpty, NSpace, NSpin, NTag } from 'naive-ui'
import { getLibraryStatus } from '../api'
import type { ApiWarning, LibraryStatus } from '../api'
import RagProgress from './ui/RagProgress.vue'
import RagStat from './ui/RagStat.vue'
import { coveragePercentage, ingestSummary, sourceIndexedCount, vectorSummary } from '../indexHealth'

const props = defineProps<{ refreshToken?: number }>()

const status = shallowRef<LibraryStatus | null>(null)
const error = shallowRef('')
const loading = shallowRef(false)
let controller: AbortController | undefined

const health = computed(() => status.value?.health)
const lastResult = computed(() => health.value?.last_ingest ? ingestSummary(health.value.last_ingest) : null)
const coverage = computed(() => coveragePercentage(status.value))
const indexedSourceCount = computed(() => sourceIndexedCount(status.value))
const coverageLabel = computed(() => {
  if (coverage.value === null) return '—'
  return Number.isInteger(coverage.value) ? String(coverage.value) : coverage.value.toFixed(1)
})
const coverageStatus = computed(() => {
  if (coverage.value === null) return 'default' as const
  return status.value?.unindexed_files || status.value?.missing_source_files
    ? 'warning' as const
    : 'success' as const
})
const tone = computed(() => {
  const value = health.value?.status
  if (value === 'ok') return 'success' as const
  if (value === 'degraded') return 'warning' as const
  if (value === 'missing') return 'error' as const
  return 'default' as const
})
const statusLabel = computed(() => ({
  ok: '健康', degraded: '需关注', missing: '索引缺失', unknown: '暂不可用',
}[health.value?.status ?? ''] ?? '未读取'))
const caption = computed(() => {
  if (status.value?.source_status !== 'ok') {
    return '源目录不可读，无法核对文件覆盖率'
  }
  if (status.value?.unindexed_files) {
    return `${status.value.unindexed_files} 份新文档待入库`
  }
  if (status.value?.missing_source_files) {
    return `${status.value.missing_source_files} 个索引引用缺少源文件`
  }
  if (health.value?.warnings.length) {
    return '索引可用，存在需要处理的维护项'
  }
  if (status.value?.source_files === 0) return '没有源文档，覆盖率不适用'
  return coverage.value === 100 ? '源文档路径覆盖完整' : '索引状态待核对'
})
const healthWarnings = computed(() => health.value?.warnings ?? [])
const coverageWarnings = computed<ApiWarning[]>(() => {
  if (!status.value) return []
  const warnings: ApiWarning[] = [...status.value.warnings]
  if (status.value.unindexed_files) {
    warnings.push({
      code: 'UNINDEXED',
      message: `${status.value.unindexed_files} 份源文档尚未索引。请在「索引进度」执行增量索引。`,
    })
  }
  if (status.value.missing_source_files) {
    warnings.push({
      code: 'MISSING_SOURCE',
      message: `${status.value.missing_source_files} 个索引条目缺少源文件。核对源目录后处理失效引用。`,
    })
  }
  return warnings
})

const vectorLabel = computed(() => vectorSummary(health.value?.vector_partitions, health.value?.index_profile))
const snapshotLabel = computed(() => health.value?.entity_snapshot ? '存在 · 版本待核验' : '尚未生成')
const fragmentLabel = computed(() => health.value?.fragmentation_ratio == null
  ? '-'
  : `${health.value.fragmentation_ratio.toFixed(2)} ×`)

function bytes(value?: number | null) {
  if (value === undefined || value === null) return '-'
  return value >= 1048576 ? `${(value / 1048576).toFixed(1)} MiB` : `${Math.round(value / 1024)} KiB`
}
function timestamp(value?: number) {
  return value ? new Date(value * 1000).toLocaleString() : '-'
}

async function refresh() {
  controller?.abort()
  const current = new AbortController()
  controller = current
  loading.value = true
  error.value = ''
  try {
    const next = await getLibraryStatus(current.signal)
    if (controller === current) status.value = next
  } catch (e) {
    if (controller !== current || current.signal.aborted) return
    error.value = `无法读取索引健康状态：${(e as Error).message}`
  } finally {
    if (controller === current) loading.value = false
  }
}

// 挂载即读一次;此后由索引完成态驱动刷新,手动按钮仍可随时重读。
watch(() => props.refreshToken, refresh, { immediate: true })
onUnmounted(() => controller?.abort())
</script>

<template>
  <n-card class="health-card" title="索引健康">
    <template #header-extra>
      <n-space align="center" :size="8">
        <n-tag :type="tone" size="small">{{ statusLabel }}</n-tag>
        <n-button size="tiny" tertiary :loading="loading" @click="refresh">刷新</n-button>
      </n-space>
    </template>

    <n-spin :show="!status && !error">
      <n-alert v-if="error" type="warning">{{ error }}</n-alert>
      <template v-else-if="status && health">
        <div class="summary">
          <div class="summary-copy">
            <div class="summary-title">{{ caption }}</div>
            <div class="summary-note">基于本地索引、源文件和真实入库记录检查，不探测上游模型。</div>
          </div>
          <div class="coverage" aria-label="源文件索引覆盖率">
            <div class="coverage-head">
              <small>路径覆盖率</small>
              <strong>{{ coverageLabel }}<span v-if="coverage !== null">%</span></strong>
            </div>
            <RagProgress :percentage="coverage" label="源文件路径索引覆盖率" :tone="coverageStatus" :height="8" unknown="覆盖率未知" />
            <div class="coverage-count">
              {{ coverage === null ? '覆盖率未知' : `${indexedSourceCount} / ${status.source_files} 源文件已索引` }}
            </div>
          </div>
        </div>

        <div class="metrics">
          <div class="metric">
            <RagStat label="源文件 / 已索引" :value="`${status.source_files ?? '—'} / ${status.indexed_files}`" compact />
            <span class="note">
              {{ status.source_status === 'unavailable' ? '待入库数量未知' : `${status.unindexed_files ?? '未知'} 份待入库` }}
            </span>
          </div>
          <div class="metric">
            <RagStat label="索引目录逻辑大小" :value="bytes(health.disk_bytes)" compact />
            <span class="note">活跃 Arrow 数据 {{ bytes(health.data_bytes) }}</span>
          </div>
          <div class="metric">
            <RagStat label="碎片代理比值" :value="fragmentLabel" :tone="healthWarnings.some(w => w.code === 'INDEX_FRAGMENTED') ? 'warning' : 'normal'" compact />
            <span class="note">目录逻辑字节 / Arrow 数据字节</span>
          </div>
          <div class="metric">
            <span class="label">实体快照</span>
            <strong class="small-value">{{ snapshotLabel }}</strong>
            <span class="note" :title="health.entity_snapshot ? timestamp(health.entity_snapshot.mtime) : ''">
              {{ health.entity_snapshot ? `更新于 ${timestamp(health.entity_snapshot.mtime)}` : '首次结构化检索时自动创建' }}
            </span>
          </div>
        </div>

        <div class="services">
          <div class="service">
            <span class="service-name">全文检索</span>
            <span class="service-value" :class="{ bad: health.fts_index?.length === 0 }">
              {{ health.fts_index == null ? '状态未知' : health.fts_index.length ? `${health.fts_index.length} 个索引 · 就绪` : '未检测到索引' }}
            </span>
          </div>
          <div class="service">
            <span class="service-name">向量检索</span>
            <span class="service-value">{{ vectorLabel }}</span>
          </div>
          <div class="service">
            <span class="service-name">索引数据</span>
            <span class="service-value">{{ health.rows?.toLocaleString() ?? '-' }} 块 · v{{ health.table_version ?? '-' }}</span>
          </div>
        </div>

        <div v-if="coverageWarnings.length || healthWarnings.length" class="warnings">
          <div v-for="warning in [...coverageWarnings, ...healthWarnings]" :key="warning.code" class="warning-row">
            <span class="warning-mark" aria-hidden="true">!</span>
            <span>{{ warning.message }}</span>
          </div>
        </div>

        <div v-if="health.last_ingest && lastResult" class="history">
          上次索引：<n-tag size="tiny" :type="lastResult.type">{{ lastResult.label }}</n-tag>
          成功 / 计划 {{ lastResult.files }} · 移除 {{ health.last_ingest.removed ?? '-' }} · 错误 {{ lastResult.errors }}
          · 跳过 {{ health.last_ingest.skipped }} · 耗时 {{ health.last_ingest.elapsed ?? '-' }}s
        </div>
        <div class="footnote">检查于 {{ status.checked_at }}</div>
      </template>
      <n-empty v-else-if="status && !health" description="当前服务未提供索引健康信息" />
    </n-spin>
  </n-card>
</template>

<style scoped>
.health-card {
  margin-bottom: 20px;
  border-color: var(--rag-border);
  background: var(--rag-surface);
}
.summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 20px;
}
.summary-copy { min-width: 0; }
.summary-title { color: var(--rag-text); font-size: 15px; font-weight: 600; }
.summary-note { margin-top: 5px; color: var(--rag-muted); font-size: 12px; line-height: 1.6; }
.coverage {
  flex: 0 0 220px;
  padding-left: 24px;
  border-left: 1px solid var(--rag-border);
}
.coverage-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
.coverage strong { color: var(--rag-success); font-size: 22px; font-weight: 500; line-height: 1; }
.coverage strong span { margin-left: 2px; font-size: 13px; }
.coverage small { color: var(--rag-muted); font-size: 11px; }
.coverage-count { margin-top: 6px; color: var(--rag-muted); font-size: 11px; text-align: right; }
.metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid var(--rag-border);
  border-bottom: 1px solid var(--rag-border);
}
.metric {
  min-width: 0;
  padding: 16px 18px;
  border-right: 1px solid var(--rag-border);
}
.metric:first-child { padding-left: 0; }
.metric:last-child { border-right: 0; }
.label { display: block; margin-bottom: 7px; color: var(--rag-muted); font-size: 12px; }
.metric strong { display: block; overflow: hidden; color: var(--rag-text); font-size: 20px; font-weight: 500; white-space: nowrap; text-overflow: ellipsis; }
.metric strong.small-value { font-size: 15px; line-height: 26px; }
.metric strong.attention { color: var(--rag-warning); }
.unit { color: var(--rag-muted); font-size: 13px; }
.note { display: block; overflow: hidden; margin-top: 5px; color: var(--rag-muted); font-size: 11px; white-space: nowrap; text-overflow: ellipsis; }
.services { display: flex; flex-wrap: wrap; gap: 10px 26px; padding: 14px 0; }
.service { display: flex; gap: 8px; font-size: 12px; }
.service-name { color: var(--rag-muted); }
.service-value { color: var(--rag-success); }
.service-value.bad { color: var(--rag-warning); }
.warnings { border-left: 2px solid var(--rag-warning); background: var(--rag-warning-soft); border-radius: var(--rag-radius-sm); }
.warning-row { display: flex; gap: 10px; padding: 8px 12px; color: var(--rag-text); font-size: 12px; line-height: 1.65; }
.warning-mark { flex: 0 0 auto; width: 16px; color: var(--rag-warning); font-weight: 700; }
.history { margin-top: 12px; color: var(--rag-muted); font-size: 11px; }
.footnote { margin-top: 4px; color: var(--rag-muted); font-size: 11px; }
@media (max-width: 960px) {
  .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .metric:nth-child(2) { border-right: 0; }
  .metric:nth-child(n + 3) { border-top: 1px solid var(--rag-border); }
  .metric:nth-child(3) { padding-left: 0; }
}
@media (max-width: 560px) {
  .summary { align-items: flex-start; gap: 14px; }
  .coverage { padding-left: 14px; }
  .summary-note { max-width: 250px; }
  .metric { padding-right: 10px; }
}
</style>
