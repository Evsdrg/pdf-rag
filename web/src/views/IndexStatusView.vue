<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { NCard, NAlert, NTag, NSpace, NSpin, NButton, NPopconfirm, useMessage } from 'naive-ui'
import { getState, invalidateSWR, runIngest } from '../api'
import type { IngestState } from '../api'
import { ingestFinishedSince, ingestSummary } from '../indexHealth'
import RagProgress from '../components/ui/RagProgress.vue'
import RagStat from '../components/ui/RagStat.vue'
import { percentage } from '../overviewApi'
import IndexHealthCard from '../components/IndexHealthCard.vue'

const message = useMessage()
const state = ref<IngestState | null>(null)
const err = ref('')
const starting = ref(false)
const healthRefreshToken = ref(0)
let timer: number | undefined
let lastFinishedAt: string | undefined
let finishedBaselineReady = false
let polling = false
let disposed = false

async function poll() {
  if (polling || disposed) return
  polling = true
  try {
    const next = await getState()
    state.value = next
    err.value = ''
    // 首次成功轮询只记录基线;之后每次出现新的入库完成时间,健康卡与资料库都要重读。
    if (!finishedBaselineReady) {
      finishedBaselineReady = true
      lastFinishedAt = next.finished_at
    } else if (ingestFinishedSince(lastFinishedAt, next.finished_at)) {
      lastFinishedAt = next.finished_at
      healthRefreshToken.value += 1
      invalidateSWR()
    }
  } catch (e) {
    err.value = `无法连接后端服务:${(e as Error).message}`
  } finally { polling = false }
}

/** 运行时 1s 高频轮询;空闲/终态降到 10s —— 页面常开着也不该每天白发 8.6 万个请求 */
const summary = computed(() => state.value && (state.value.phase || state.value.task_active === true) ? ingestSummary(state.value) : null)
const running = computed(() => summary.value?.running ?? false)
const FAST_MS = 1000
const SLOW_MS = 10000

function schedule() {
  window.clearInterval(timer)
  if (disposed) return
  timer = window.setInterval(poll, running.value ? FAST_MS : SLOW_MS)
}

onMounted(() => {
  poll().then(schedule)
})
onUnmounted(() => { disposed = true; window.clearInterval(timer) })

// 阶段一变(开始/结束)即切换频率
watch(running, schedule)

async function start(rebuild: boolean) {
  if (!state.value || state.value.current_index_profile === 'unknown' || running.value) return
  starting.value = true
  try {
    const r = await runIngest(rebuild)
    if (r.ok) {
      message.success(rebuild ? '全量重建已启动' : '增量索引已启动')
      poll()
    } else {
      message.error(r.error || '启动失败')
    }
  } catch (e) {
    message.error(`无法连接后端:${(e as Error).message}`)
  } finally {
    starting.value = false
  }
}

const exD = computed(() => state.value?.extract?.done ?? null)
const exT = computed(() => state.value?.extract?.total ?? null)
const profile = computed(() => state.value?.current_index_profile ?? state.value?.index_profile)
const lexical = computed(() => profile.value === 'fts_only')
const indexProgress = computed(() => lexical.value ? state.value?.native_index : state.value?.embed)
const emD = computed(() => indexProgress.value?.done ?? null)
const emT = computed(() => indexProgress.value?.total ?? null)
const preparing = computed(() => state.value?.task_active === true && !['extracting', 'indexing'].includes(state.value.phase ?? ''))
const eta = computed(() => {
  const s = state.value
  // elapsed is total job elapsed, not time spent in indexing. Only show a
  // rough estimate during the extraction stage; do not invent a fixed ETA.
  if (!s || !running.value || s.phase !== 'extracting' || preparing.value) return '-'
  const rate = s.elapsed && s.elapsed > 0 && exD.value != null ? exD.value / s.elapsed : 0
  return rate > 0 && exT.value != null && exD.value != null ? Math.max(0, Math.round((exT.value - exD.value) / rate)) + 's' : '-'
})
</script>

<template>
  <IndexHealthCard :refresh-token="healthRefreshToken" />
  <n-card title="索引进度">
    <template #header-extra>
      <div class="head">
        <n-space align="center">
          <n-tag v-if="summary" :type="summary.type">{{ summary.label }}</n-tag>
          <n-tag v-else type="default">未运行</n-tag>
        </n-space>
        <n-space align="center" :size="8">
          <n-button size="small" type="primary" :loading="starting"  :disabled="running || !state || profile === 'unknown'" @click="start(false)">
            增量索引
          </n-button>
          <n-popconfirm @positive-click="start(true)">
            <template #trigger>
              <n-button size="small" type="warning" :loading="starting" :disabled="running || !state || profile === 'unknown'">全量重建</n-button>
            </template>
            全量重建将重新处理所有源文档并使用暂存工作区切换索引；可能需要额外磁盘空间，耗时取决于资料及配置。确认启动？
          </n-popconfirm>
        </n-space>
      </div>
    </template>

    <n-spin :show="!state">
      <div v-if="err" class="err">
        <n-alert type="warning">{{ err }}</n-alert>
      </div>

      <template v-else-if="state">
        <n-alert v-if="preparing" type="info">任务已启动，等待新的入库状态…</n-alert>
        <template v-else>
        <div class="block">
          <div class="row-label"><span>提取文档文本</span></div>
          <RagProgress :percentage="percentage(exD,exT)" label="提取文档文本" :unknown="exT === 0 ? '无待处理文档' : '进度未知'" /><span>{{ exD ?? '—' }} / {{ exT ?? '—' }}</span>
        </div>
        <div class="block">
          <div class="row-label"><span>{{ lexical ? '原生全文索引写入（无模型调用）' : profile === 'full' ? '向量化写入索引库（已处理）' : '索引写入进度（模式待确认）' }}</span></div>
          <RagProgress :percentage="percentage(emD,emT)" label="索引已处理块" :tone="summary?.type === 'error' ? 'error' : summary?.type === 'warning' ? 'warning' : 'success'" :unknown="emT === 0 ? '无待处理块' : '进度未知'" /><span>{{ emD ?? '—' }} / {{ emT ?? '—' }}</span>
        </div>

        <div v-if="state.concurrency" class="phase">实际提取进程 {{ state.concurrency.extract_workers }} · OCR 并发 {{ state.concurrency.ocr_workers }}</div>
        <div v-if="state.ocr" class="phase">OCR 调用 {{ state.ocr.calls }} · 失败 {{ state.ocr.failed }}</div>
        <div v-if="summary" class="phase">
          成功 / 计划 {{ summary.files }} · 移除 {{ state.removed ?? '-' }} · 错误 {{ summary.errors }}
        </div>
        <div class="stats">
          <RagStat class="stat" label="分块" :value="state.chunks" compact />
          <RagStat class="stat" label="索引库大小（任务采样）" :value="state.db_size_mb == null ? null : state.db_size_mb + ' MiB'" compact />
          <RagStat class="stat" label="已耗时" :value="state.elapsed == null ? null : state.elapsed + ' s'" compact />
          <RagStat class="stat" label="提取预计剩余" :value="eta" compact />
        </div>

        <div class="current" :class="{ dim: !running }">
          <template v-if="running">{{ state.current || '准备中...' }}</template>
          <template v-else-if="state.finished_at">结束时间: {{ state.finished_at }}</template>
          <template v-else-if="!summary">暂无索引任务</template>
        </div>

        <n-alert v-if="state.warnings?.length" type="warning" title="入库警告" class="gap">
          <div v-for="warning in state.warnings" :key="warning">{{ warning }}</div>
        </n-alert>
        <template v-if="state.errors?.length">
          <n-alert type="error" title="错误" class="gap">
            <div v-for="e in state.errors" :key="e">{{ e }}</div>
          </n-alert>
        </template>
        <template v-if="state.skipped?.length">
          <n-alert type="warning" title="无文本被跳过(扫描件/图片)" class="gap">
            <div v-for="s in state.skipped" :key="s">{{ s }}</div>
          </n-alert>
        </template>
        </template>
      </template>
    </n-spin>
  </n-card>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}
.phase {
  color: var(--rag-muted);
  font-size: 13px;
}
.block {
  margin: 18px 0;
}
.row-label {
  margin-bottom: 6px;
  font-size: 13px;
  color: var(--rag-muted);
}
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(120px, 100%), 1fr));
  gap: 12px;
  margin: 22px 0;
}
.stat {
  background: var(--rag-surface);
  border: 1px solid var(--rag-border);
  border-radius: 4px;
  padding: 10px 14px;
}
.stat b {
  display: block;
  font-size: 20px;
  color: var(--rag-warning);
}
.stat span {
  font-size: 11px;
  color: var(--rag-muted);
}
.current {
  font-family: Consolas, monospace;
  font-size: 13px;
  color: var(--rag-success);
  word-break: break-all;
  margin: 8px 0;
}
.dim {
  color: var(--rag-muted);
}
.gap {
  margin-top: 16px;
}
</style>
