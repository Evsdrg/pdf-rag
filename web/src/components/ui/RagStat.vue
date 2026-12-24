<script setup lang="ts">
import { computed } from 'vue'
import { NStatistic } from 'naive-ui'
const props = withDefaults(defineProps<{ label: string; value: string | number | null | undefined; tone?: 'normal' | 'warning' | 'error'; compact?: boolean }>(), { tone: 'normal', compact: false })
const display = computed(() => props.value == null ? '—' : typeof props.value === 'number' ? (Number.isFinite(props.value) ? props.value.toLocaleString('zh-CN') : '—') : props.value)
</script>
<template>
  <NStatistic :label="label" :value="display" tabular-nums :theme-overrides="{
    labelFontSize: '13px', labelTextColor: 'var(--rag-muted)',
    valueFontSize: compact ? 'clamp(18px, 2vw, 24px)' : 'clamp(22px, 2.6vw, 32px)',
    valueTextColor: tone === 'warning' ? 'var(--rag-warning)' : tone === 'error' ? 'var(--rag-error)' : 'var(--rag-text)',
    valueFontWeight: '650'
  }" class="rag-stat" />
</template>
<style scoped>
.rag-stat { min-width:0; overflow-wrap:anywhere; margin-bottom:7px; }
</style>
