<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue'
import { NCard, NEmpty, NDataTable, NAlert, NSpin, NTag } from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import { getStats, getSWR } from '../api'
import type { Stats, HistoryEntry, VectorPartition } from '../api'
import { ingestSummary } from '../indexHealth'
import CategoryBar from '../components/CategoryBar.vue'
import RagStat from '../components/ui/RagStat.vue'
import RagProgress from '../components/ui/RagProgress.vue'
import { stableHistoryRows } from '../components/ui/presentation'
import { percentage } from '../overviewApi'

const stats = ref<Stats | null>(null)
const err = ref('')
const historyRows = computed(()=>stableHistoryRows(stats.value?.history??[]))
type HistoryRow = HistoryEntry & {rowKey:string}

onMounted(async () => {
  try {
    // SWR:切回本页时先用上次的统计立即渲染,后台静默刷新
    await getSWR('stats', getStats, (v) => { stats.value = v })
  } catch (e) {
    err.value = `无法连接后端服务:${(e as Error).message}`
  }
})



/** 覆盖率颜色:100% 绿、<100% 黄、0 红 */
function covStatus(v: number): 'success' | 'warning' | 'error' {
  if (v >= 1) return 'success'
  return v > 0 ? 'warning' : 'error'
}

const partCols: DataTableColumns<VectorPartition> = [
  {
    title: '分区', key: 'slug', width: 128, ellipsis: { tooltip: true },
    render: (r) => r.slug,
  },
  { title: '模型', key: 'model', width: 140, ellipsis: { tooltip: true }, render: (r) => r.model || '-' },
  { title: '维度', key: 'dim', width: 64, render: (r) => (r.dim ?? '-') },
  {
    title: '块覆盖', key: 'ratio', width: 100,
    render: (r) => h(RagProgress, {percentage: percentage(r.blocks_covered,r.blocks_total),
      label: `分区 ${r.slug} 块覆盖率`,tone: covStatus(r.ratio),height:8,unknown:'无块/未知'}),
  },
  {
    title: '块数', key: 'blocks_covered', width: 120,
    render: (r) => `${r.blocks_covered} / ${r.blocks_total}`,
  },
  {
    title: '至少一块的文件', key: 'files_covered', width: 92,
    render: (r) => `${r.files_covered} / ${r.files_total}`,
  },
  {
    title: '部分覆盖', key: 'files_partial', width: 86,
    // 有向量块 < 该文件总块数:限流中断或按块补算的痕迹,最容易被忽略
    render: (r) => r.files_partial
      ? h(NTag, { size: 'small', type: 'warning', round: true }, () => `${r.files_partial} 份`)
      : '-',
  },
]

/** 某分区是否参与检索(由后端按优先级/排除算出) */
function isSelected(slug: string) {
  return !!stats.value?.vectors?.selected.includes(slug)
}

const histCols: DataTableColumns<HistoryRow> = [
  { title: '时间', key: 'time', width: 176 },
  {
    title: '状态', key: 'status', width: 94,
    render: (r) => {
      const { type, label } = ingestSummary(r)
      return h(NTag, { size: 'small', type }, () => label)
    },
  },
  { title: '成功 / 计划', key: 'added', width: 105, render: (r) => ingestSummary(r).files },
  { title: '移除', key: 'removed', width: 60 },
  { title: '错误', key: 'error_count', width: 60, render: (r) => r.error_count ?? '-' },
  { title: '分块', key: 'chunks', width: 70 },
  { title: '耗时(s)', key: 'elapsed', width: 80 },
]
</script>

<template>
  <n-spin :show="!stats && !err">
    <div v-if="err">
      <n-alert type="warning">{{ err }}</n-alert>
    </div>
    <template v-else-if="stats">
      <n-alert v-if="stats.index_profile === 'unknown'" type="warning">
        {{ stats.warnings?.[0]?.message || '无法确认索引模式，请检查索引配置' }}
      </n-alert>
      <div v-if="!stats.indexed" class="empty">
        <n-empty description="索引库为空,请先在「索引状态」页点击「增量索引」" />
      </div>
      <template v-else>
        <div class="cards">
          <n-card size="small"><RagStat label="文档" :value="stats.files" /></n-card>
          <n-card size="small"><RagStat label="总块数" :value="stats.chunks" /></n-card>
          <n-card size="small"><RagStat label="最近任务无文本跳过" :value="stats.skipped.length" /></n-card>
          <n-card size="small"><RagStat label="最近任务结束" :value="stats.last_index || '—'" compact /></n-card>
        </div>
        <n-tag v-if="stats.index_profile === 'fts_only'" type="info" size="small">FTS-only 索引：仅全文召回，无向量分区</n-tag>

        <div class="library-layout">
          <div class="grid" :class="{ 'with-vectors': !!stats.vectors?.partitions.length }">
            <n-card title="类别分布 · 分块数" class="col category-card">
              <CategoryBar :items="stats.categories" />
            </n-card>
            <n-card v-if="stats.vectors?.partitions.length" title="向量分区" class="col vector-card">
              <div class="hint partition-selection">
                检索使用:{{ stats.vectors.selected.length
                  ? stats.vectors.selected.join(' → ')
                  : '无(检查优先级/排除配置)' }}
              </div>
              <n-data-table :columns="partCols" :data="stats.vectors.partitions" :row-key="(r: VectorPartition) => r.slug" :pagination="false"
                size="small" :bordered="false" :scroll-x="730" :scrollbar-props="{ trigger: 'none' }" :row-props="(r: VectorPartition) => ({
                  class: isSelected(r.slug) ? 'row-on' : '' })" />
              <div class="hint sub">
                「部分覆盖」为仅部分块已向量化的文件数，补跑索引可恢复。
              </div>
            </n-card>
            <n-card title="索引历史" class="col history-card">
              <template #header-extra>
                <span class="hint">最近 {{ stats.history.length }} 条 · 最新优先</span>
              </template>
              <n-data-table v-if="stats.history.length" :columns="histCols" :data="historyRows" :row-key="(r: HistoryRow) => r.rowKey" :pagination="false"
                size="small" :bordered="false" :scroll-x="645" :max-height="340" :scrollbar-props="{ trigger: 'none' }" />
              <n-empty v-else description="暂无历史记录" />
            </n-card>
          </div>
        </div>

        <n-card v-if="stats.skipped.length" title="无文本文件(扫描件,无法索引)" class="gap">
          <div v-for="s in stats.skipped" :key="s" class="skip">{{ s }}</div>
        </n-card>
      </template>
    </template>
  </n-spin>
</template>

<style scoped>
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(160px, 100%), 1fr));
  gap: 12px;
  margin-bottom: 18px;
}
.library-layout {
  container-type: inline-size;
  min-width: 0;
}
.grid {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr);
  gap: var(--rag-gap);
  align-items: start;
}
.with-vectors .history-card {
  grid-column: 1 / -1;
}
.partition-selection {
  margin-bottom: 10px;
  overflow-wrap: anywhere;
}
.col {
  min-width: 0;
}
.gap {
  margin-top: 16px;
}
.skip {
  font-family: Consolas, monospace;
  font-size: 12px;
  color: var(--rag-error);
  margin: 4px 0;
}
.hint {
  font-size: 12px;
  color: var(--rag-muted);
}
.hint.sub {
  margin-top: 10px;
  line-height: 1.7;
}
:deep(.row-on td) {
  background: var(--rag-accent-soft);
}
.empty {
  padding: 60px 0;
}
@container (max-width: 720px) {
  .grid { grid-template-columns: minmax(0, 1fr); }
}
@container (min-width: 1700px) {
  .with-vectors { grid-template-columns: minmax(280px, .8fr) minmax(0, 1.4fr) minmax(0, 1.25fr); }
  .with-vectors .history-card { grid-column: auto; }
}
</style>
