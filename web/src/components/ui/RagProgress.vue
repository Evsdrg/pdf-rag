<script setup lang="ts">
import { computed } from 'vue'
import { NProgress } from 'naive-ui'
const props = withDefaults(defineProps<{ percentage: number | null | undefined; label: string; tone?: 'default' | 'success' | 'warning' | 'error'; height?: number; unknown?: string }>(), {tone:'default',height:9,unknown:'未知'})
const known = computed(() => props.percentage != null && Number.isFinite(props.percentage) && props.percentage >= 0 && props.percentage <= 100)
</script>
<template>
  <div class="rag-progress">
    <NProgress v-if="known" type="line" :percentage="percentage!" :height="height" :status="tone"
      :show-indicator="false" :aria-label="label" :border-radius="3" />
    <span v-else class="rag-muted" role="status">{{ unknown }}</span>
  </div>
</template>
<style scoped>
.rag-progress { width: 100%; min-width: 0; }
</style>
