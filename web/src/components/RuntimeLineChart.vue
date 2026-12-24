<script setup lang="ts">
import { computed } from 'vue'
import { chartCeiling, numberLabel, seriesGeometry } from '../runtimeApi'

const props = defineProps<{
  starts: number[]
  bucketSeconds: number
  series: { label: string; color: string; values: (number | null)[] }[]
  unit?: string
}>()
const width = 660
const height = 154
const ceiling = computed(() => chartCeiling(props.series.map(s => s.values)))
const charts = computed(() => props.series.map(s => ({
  ...s, ...seriesGeometry(s.values, ceiling.value, width, height),
})))
const present = computed(() => charts.value.some(s => s.points.length))
const ticks = computed(() => [...new Set([0, Math.floor((props.starts.length - 1) / 2), props.starts.length - 1])].filter(i => i >= 0))
function timeLabel(start: number, full = false) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric', day: 'numeric', ...(props.bucketSeconds < 86400 || full ? { hour: '2-digit', minute: '2-digit' } : {}),
    hour12: false,
  }).format(new Date(start * 1000))
}
function tip(label: string, i: number, value: number) {
  return `${label} · ${timeLabel(props.starts[i]!, true)} — ${timeLabel(props.starts[i]! + props.bucketSeconds, true)}: ${numberLabel(value)}${props.unit ?? ''}`
}
</script>

<template>
  <div class="chart">
    <div class="series-legend">
      <span v-for="item in series" :key="item.label"><i :style="{ backgroundColor: item.color }" />{{ item.label }}</span>
    </div>
    <svg viewBox="0 0 730 212" role="img" :aria-label="series.map(s => s.label).join('、') + ' 时间趋势，缺失时段不连线'">
      <g transform="translate(50 10)">
        <g v-for="tick in [0, 0.5, 1]" :key="tick">
          <line x1="0" :y1="height * (1 - tick)" :x2="width" :y2="height * (1 - tick)" class="chart-grid"/>
          <text x="-8" :y="height * (1 - tick) + 4" text-anchor="end">{{ numberLabel(ceiling * tick) }}</text>
        </g>
        <g v-for="chart in charts" :key="chart.label" :fill="chart.color" :stroke="chart.color">
          <path v-for="d in chart.paths" :key="d" :d="d" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
          <circle v-for="p in chart.points" :key="p.i" :cx="p.x" :cy="p.y" r="3.3" stroke="none">
            <title>{{ tip(chart.label, p.i, p.value) }}</title>
          </circle>
        </g>
        <text v-if="!present" :x="width / 2" :y="height / 2" text-anchor="middle" class="no-data">暂无已采集数据</text>
        <text v-for="(i, n) in ticks" :key="i" :x="i / Math.max(1, starts.length - 1) * width"
          :y="height + 24" :text-anchor="n === 0 ? 'start' : n === ticks.length - 1 ? 'end' : 'middle'">
          {{ timeLabel(starts[i]!) }}
        </text>
      </g>
    </svg>
  </div>
</template>
<style scoped>
.chart { min-width: 0; }
.series-legend { display: flex; gap: 14px; flex-wrap: wrap; color: var(--rag-muted); font-size: 13px; }
.series-legend span { display: inline-flex; align-items: center; gap: 6px; }
.series-legend i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; }
svg { width: 100%; height: auto; display: block; margin-top: 12px; overflow: visible; }
text { font-size: 13px; fill: var(--rag-muted); font-variant-numeric: tabular-nums; }
.chart-grid { stroke: var(--rag-border); stroke-dasharray: 3 4; }
.no-data { font-size: 19px; }
@media (max-width: 600px) { text { font-size: 20px; } .no-data { font-size: 26px; } }
</style>
