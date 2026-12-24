<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { NEmpty, NTable } from 'naive-ui'
import { categoryTop } from './ui/chartModel'
const RagChart=defineAsyncComponent(()=>import('./ui/RagChart.vue'))
const props=defineProps<{items:{name:string;chunks:number}[]}>()
const data=computed(()=>categoryTop(props.items))
const categories=computed(()=>data.value.rows.map(r=>r.name))
const series=computed(()=>[{label:'分块数',color:'var(--rag-accent)',values:data.value.rows.map(r=>r.chunks)}])
function pct(n:number){return data.value.total? (100*n/data.value.total).toLocaleString('zh-CN',{maximumFractionDigits:1})+'%':'—'}
</script>
<template>
  <div class="category-chart">
    <template v-if="data.rows.length && data.total > 0">
      <RagChart :categories="categories" :series="series" kind="horizontal-bar" :show-legend="false" :height="Math.max(180,data.rows.length*26+36)" description="按分块数量降序的类别分布，最多12类和其余类别" />
      <details><summary>分块数与占比 · {{ data.valid }} 类</summary><NTable size="small"><thead><tr><th>类别</th><th>块数</th><th>占比</th></tr></thead><tbody><tr v-for="row in data.rows" :key="row.key"><td>{{ row.name }}</td><td>{{ row.chunks.toLocaleString('zh-CN') }}</td><td>{{ pct(row.chunks) }}</td></tr></tbody></NTable></details>
    </template>
    <NEmpty v-else description="暂无类别分块数据" />
  </div>
</template>
<style scoped>
.category-chart { min-width:0; }
details { color:var(--rag-muted); font-size:13px; }
summary { cursor:pointer; }
td { overflow-wrap:anywhere; }
</style>
