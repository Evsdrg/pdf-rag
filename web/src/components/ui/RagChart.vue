<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { use, type ComposeOption } from 'echarts/core'
import { LineChart, BarChart, type LineSeriesOption, type BarSeriesOption } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent, AriaComponent,
 type GridComponentOption, type LegendComponentOption, type TooltipComponentOption, type AriaComponentOption } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
import VChart from 'vue-echarts'
import { buildChartOption, chartValues, type RagChartSpec } from './chartModel'
use([LineChart, BarChart, GridComponent, LegendComponent, TooltipComponent, AriaComponent, SVGRenderer])
type Option = ComposeOption<LineSeriesOption|BarSeriesOption|GridComponentOption|LegendComponentOption|TooltipComponentOption|AriaComponentOption>
const props=withDefaults(defineProps<RagChartSpec & {height?:number}>(),{kind:'line',stacked:false,unit:'',height:220,incompleteLast:false,showLegend:true})
const initOptions = {renderer:'svg' as const}
const root=ref<HTMLElement>()
const theme=ref<Record<string,string>>({})
onMounted(()=>{
 const cs=getComputedStyle(root.value!)
 for(const c of ['--rag-accent','--rag-muted','--rag-border','--rag-success','--rag-warning','--rag-error','--rag-text']) theme.value[c]=cs.getPropertyValue(c).trim()
})
const values=computed(()=>props.series.map(s=>chartValues(s.values,props.categories.length)))
const present=computed(()=>values.value.some(s=>s.some(v=>v!==null)))
const option=computed<Option>(()=>buildChartOption(props,theme.value))
</script>
<template>
  <div ref="root" class="rag-chart" :style="{minHeight: height+'px'}">
    <VChart v-if="present" :option="option" :init-options="initOptions" autoresize :style="{width:'100%',height:height+'px'}" />
    <p v-else class="rag-muted no-data" role="status">暂无已采集数据</p>
  </div>
</template>
<style scoped>
.rag-chart { width:100%;min-width:0; }
.no-data { text-align:center;padding:50px 0;margin:0; }
</style>
