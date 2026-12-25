<script setup lang="ts">
import { computed } from 'vue'
import { NAlert, NButton, NCheckbox, NInput, NSelect, NSpace } from 'naive-ui'
import type { ProviderFacets } from '../api'
import { useProviderCatalogs, type ProviderFilterForm } from '../composables/useProviderFilters'

const props = defineProps<{ provider: string; catalogs: boolean; facets?: ProviderFacets }>()
const form = defineModel<ProviderFilterForm>({ required: true })
const { match, leaf, options, total, cursor, loading, error, load } = useProviderCatalogs(() => props.provider)
const brands = computed(() => props.facets?.brands.map(({ name, id }) => ({ label: `${name} · ${id}`, value: String(id) })) ?? [])
const choices = (items?: string[]) => (items ?? []).map((value) => ({ label: value, value }))
const parameters = computed(() => props.facets?.params.map(({ code, name, values }) => ({
  type: 'group' as const, label: `${name} · ${code}`, key: code,
  children: values.map((value) => ({ label: `${name} = ${value}`, value: `${value}@${code}` })),
})) ?? [])
</script>

<template>
  <n-space vertical :size="10">
    <n-space v-if="catalogs" align="center" size="small" wrap>
      <n-input v-model:value="match" clearable :maxlength="200" placeholder="分类名或别名，如 MCU" style="width: 220px"
        @keyup.enter="load()" />
      <n-checkbox v-model:checked="leaf">仅末级分类</n-checkbox>
      <n-button :loading="loading" @click="load()">查找分类</n-button>
      <span v-if="total !== null" class="hint" role="status">{{ total ? `已列出 ${options.length} / ${total} 项，请在下方选择` : '没有匹配的分类' }}</span>
      <n-button v-if="cursor" size="small" :disabled="loading" @click="load(true)">加载更多分类</n-button>
    </n-space>
    <n-alert v-if="error" type="warning">{{ error }}</n-alert>
    <div class="fields">
      <div>分类
        <n-select v-model:value="form.catalog" :options="options" clearable filterable tag aria-label="分类"
          :placeholder="catalogs ? '从上方结果选择或输入分类 ID' : '输入分类 ID'" />
      </div>
      <div>品牌 ID
        <n-select v-model:value="form.brands" :options="brands" multiple clearable filterable tag aria-label="品牌 ID"
          placeholder="选择品牌或输入正整数 ID" />
      </div>
      <div>封装
        <n-select v-model:value="form.packages" :options="choices(facets?.standards)" multiple clearable filterable tag
          aria-label="封装" placeholder="可多选，如 SMD,4x4mm" />
      </div>
      <div>包装方式
        <n-select v-model:value="form.arrange" :options="choices(facets?.arranges)" clearable filterable tag
          aria-label="包装方式" placeholder="选择或输入，如 编带" />
      </div>
      <div>单价范围（元）
        <div class="prices">
          <n-input v-model:value="form.minPrice" clearable :maxlength="32" placeholder="最低价" />
          至
          <n-input v-model:value="form.maxPrice" clearable :maxlength="32" placeholder="最高价" />
        </div>
      </div>
      <div class="params">参数条件
        <n-select v-model:value="form.params" :options="parameters" multiple filterable tag clearable aria-label="参数条件"
          placeholder="如 主频>=72MHz、供电电压=3.3V,5V" />
      </div>
    </div>
    <n-space align="center" wrap>
      <n-checkbox v-model:checked="form.preorder">含预订（默认仅现货）</n-checkbox>
      <n-checkbox v-model:checked="form.facets">获取分面建议</n-checkbox>
    </n-space>
    <div class="hint" aria-live="polite">
      {{ facets ? `可选分面：品牌 ${brands.length} · 封装 ${facets.standards.length} · 包装 ${facets.arranges.length} · 参数 ${parameters.length}。` : '先用分类或关键词查询，即可在下拉框中查看分面建议。' }}
      手动输入时按回车逐项添加，封装名中的逗号会保留。
    </div>
  </n-space>
</template>

<style scoped>
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 10px 14px; }
.fields > div { min-width: 0; color: var(--rag-muted); font-size: 13px; line-height: 2; }
.prices { display: flex; align-items: center; gap: 8px; }
.hint { font-size: 12px; color: var(--rag-muted); }
@media (min-width: 1050px) { .params { grid-column: span 2; } }
</style>
