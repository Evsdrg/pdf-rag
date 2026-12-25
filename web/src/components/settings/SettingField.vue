<script setup lang="ts">
import { computed } from 'vue'
import { NButton, NInput, NInputNumber, NSelect, NSwitch, NTag } from 'naive-ui'
import type { ConfigSpec } from '../../api'
import type { SettingValue } from '../../composables/useSettings'

const props = defineProps<{
  name: string
  spec: ConfigSpec
  value: SettingValue
  dirty: boolean
  disabled: boolean
  disabledReason: string
  busy: boolean
  showVariables: boolean
  category?: string
}>()
const emit = defineEmits<{
  change: [value: SettingValue]
  reset: []
}>()

const backendOptions = [
  { label: '本地 OCR 服务', value: 'local' },
  { label: '远程视觉模型', value: 'remote' },
]
const choices = computed(() => props.spec.choices ?? (props.name === 'ocr_backend' ? backendOptions : undefined))
const range = computed(() => props.spec.lo !== null || props.spec.hi !== null
  ? `${props.spec.lo ?? '不限'}–${props.spec.hi ?? '不限'}` : '')
const guarded = computed(() => props.spec.risk === 'model_contract' || (props.spec.risk === undefined &&
  ['embed_model', 'embed_dimensions', 'embed_input_type_doc', 'embed_input_type_query'].includes(props.name)))
const effect = computed(() => props.spec.effect
  ? ({ inactive: '当前已停用', immediate: '保存后即时读取', next_ingest: '下一轮索引生效',
      query_and_ingest: '影响查询及后续索引' })[props.spec.effect]
  : (props.spec.group === '索引吞吐' || props.spec.group === '文档提取' ? '下一轮索引生效' : ''))
const sourceText = computed(() => props.spec.source
  ? ({ override: '运行时覆盖', environment: '环境配置', default: '内置默认' })[props.spec.source] : '')
const resetLabel = computed(() => props.dirty ? '撤销该项' : props.spec.automatic_on_reset ? '恢复自动' : '恢复环境/默认')
</script>

<template>
  <div class="setting-row" :class="{ dirty, inactive: disabled }">
    <div class="setting-info">
      <div class="setting-title">
        <label :for="`setting-${name}`">{{ spec.label }}</label>
        <NTag v-if="dirty" size="small" type="warning" :bordered="false">未保存</NTag>
        <NTag v-else-if="spec.deprecated" size="small" type="warning" :bordered="false">兼容保留，已停用</NTag>
        <NTag v-else-if="spec.automatic" size="small" type="info" :bordered="false">自动</NTag>
        <NTag v-else-if="spec.overridden" size="small" :bordered="false">已自定义</NTag>
        <span v-if="category" class="category-label">{{ category }}</span>
      </div>
      <code v-if="showVariables" class="variable">{{ name }}<template v-if="spec.env_key"> · {{ spec.env_key }}</template></code>
      <div class="description">{{ spec.desc }}</div>
      <div v-if="disabled" class="disabled-reason">{{ disabledReason }}</div>
      <div class="metadata">
        <span>默认：{{ spec.default === '' ? '留空' : spec.default }}</span>
        <span v-if="sourceText">来源：{{ sourceText }}</span>
        <span v-if="spec.automatic_workers !== undefined">自动推荐：{{ spec.automatic_workers }} 路（逻辑 CPU / 配额）</span>
        <span v-if="range">范围：{{ range }}</span>
        <span v-if="guarded" class="risk">须与已有向量匹配</span>
        <span v-if="spec.risk === 'external_address'" class="risk">实际请求目标，修改前确认可信</span>
        <span v-if="spec.risk === 'index_contract'" class="risk">已有文档不会自动重建</span>
        <span v-if="effect">{{ effect }}</span>
      </div>
    </div>
    <div class="setting-control" :class="{ wide: spec.kind === 'str' }">
      <NSwitch v-if="spec.kind === 'bool'" :value="Boolean(value)" :disabled="disabled || busy"
        :aria-label="spec.label" @update:value="emit('change', $event)" />
      <NSelect v-else-if="choices" :value="String(value)" :options="choices" filterable
        :disabled="disabled || busy" :to="'.settings-page'" :aria-label="spec.label" :input-props="{ id: `setting-${name}`, 'aria-label': spec.label }"
        @update:value="emit('change', $event)" />
      <NInputNumber v-else-if="spec.kind === 'int' || spec.kind === 'float'"
        :value="Number(value)" :min="spec.lo ?? undefined" :max="spec.hi ?? undefined"
        :step="spec.kind === 'int' ? 1 : 0.1" :precision="spec.kind === 'int' ? 0 : undefined"
        :disabled="disabled || busy" :input-props="{ id: `setting-${name}`, 'aria-label': spec.label }"
        @update:value="(v: number | null) => v !== null && emit('change', v)" />
      <NInput v-else :value="String(value ?? '')" :disabled="disabled || busy"
        :input-props="{ id: `setting-${name}`, 'aria-label': spec.label }" placeholder="留空使用默认行为"
        @update:value="emit('change', $event)" />
      <NButton v-if="spec.overridden || dirty" text size="small" :disabled="busy" class="reset-button"
        :aria-label="`${resetLabel}：${spec.label}`" @click="emit('reset')">{{ resetLabel }}</NButton>
    </div>
  </div>
</template>

<style scoped>
.setting-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding: 20px 0; border-bottom: 1px solid var(--rag-border); }
.setting-row:last-child { border-bottom: 0; }
.setting-row.dirty { border-left: 3px solid var(--rag-warning); padding-left: 14px; }
.setting-info { min-width: 0; flex: 1; }
.setting-title { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-weight: 600; color: var(--rag-text); }
.category-label { color: var(--rag-muted); font-size: 11px; font-weight: 400; }
.variable { display: block; color: var(--rag-accent); font-size: 11px; margin-top: 5px; overflow-wrap: anywhere; }
.description { color: var(--rag-muted); line-height: 1.65; font-size: 12px; margin-top: 6px; max-width: 680px; }
.metadata { display: flex; flex-wrap: wrap; gap: 5px 14px; margin-top: 7px; font-size: 11px; color: var(--rag-muted); }
.metadata .risk { color: var(--rag-warning); }
.setting-control { width: 160px; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; padding-top: 2px; }
.setting-control.wide { width: min(34%, 340px); min-width: 180px; }
.setting-control :deep(.n-input-number), .setting-control :deep(.n-select), .setting-control :deep(.n-input) { width: 100%; }
.inactive .description, .inactive .setting-title { opacity: .55; }
.disabled-reason { color: var(--rag-muted); font-size: 11px; margin-top: 5px; }
.reset-button { color: var(--rag-muted); }
@media (max-width: 900px) {
  .setting-row { flex-direction: column; gap: 12px; }
  .setting-control, .setting-control.wide { width: 100%; min-width: 0; align-items: flex-start; }
}
</style>
