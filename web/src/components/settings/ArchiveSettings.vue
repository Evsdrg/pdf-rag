<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { NAlert, NButton, NCheckbox, NCheckboxGroup, NCollapse, NCollapseItem, NDynamicTags,
  NInput, NRadio, NSelect, NSpace, NSwitch, NTable } from 'naive-ui'
import { categoryOptions, locationOptions, newArchiveId } from '../../archive'
import { useArchiveSettings } from '../../composables/useArchiveSettings'
import { useProviderCatalogs } from '../../composables/useProviderFilters'
import { getAdminAccess, getProviders, type ProviderInfo } from '../../api'

const emit = defineEmits<{ dirty: [value: boolean] }>()
const { token, adminAccess, config, draft, busy, dirty, error, notice, apply, close, revert,
  location, categoryIds, catalogIds, catalogProvider, selection, directories, prepare } = useArchiveSettings()
const providers = ref<ProviderInfo[]>([])
const trusted = computed(() => adminAccess.value?.mode === 'trusted_local' && adminAccess.value.available)
const adminReady = computed(() => !!adminAccess.value?.available && (trusted.value || !!token.value.trim()))
const sources = computed(() => providers.value.map(({ name }) => ({ label: name, value: name })))
const catalogSources = computed(() => providers.value.filter(row => row.enabled && row.capabilities?.includes('catalogs'))
  .map(({name}) => ({label: name, value: name})))
const { match, options, cursor, loading, error: catalogError, load } = useProviderCatalogs(() => catalogProvider.value)
onMounted(async () => {
  try {
    adminAccess.value = await getAdminAccess()
    if (trusted.value) await apply('load')
  } catch (e) { error.value = '未能加载管理权限：' + (e as Error).message }
  try { providers.value = (await getProviders()).providers; catalogProvider.value = catalogSources.value[0]?.value ?? '' }
  catch (e) { error.value = '未能加载数据源列表：' + (e as Error).message }
})
watch(dirty, value => emit('dirty', value), { flush: 'sync' })
const roots = computed(() => config.value?.roots.map(value => ({ label: value, value })) ?? [])
const locations = computed(() => config.value ? locationOptions(config.value.rules) : [])
const categories = computed(() => config.value ? categoryOptions(config.value.rules) : [])
const layout = computed(() => ['一级分类', draft.value?.second_level && '二级分类',
  draft.value?.by_manufacturer && '厂家', '手册.pdf'].filter(Boolean).join(' / '))
const ownershipOptions = [
  { label: '原厂', value: 'original' }, { label: '首发时归属', value: 'historical' }, { label: '当前归属', value: 'current' },
]
const matchOptions = [
  { label: '商品编号', value: 'product_id' }, { label: '型号', value: 'model_no' }, { label: '文件', value: 'file' },
]
function addLocation() {
  draft.value?.locations.push({ id: newArchiveId('loc'), root: 'default', path: '' })
}
function addCategory() {
  draft.value?.categories.push({ id: newArchiveId('cat'), primary: '', secondary: '', catalog_ids: '', catalog_provider: catalogProvider.value || undefined })
}
</script>

<template>
  <section class="archive" aria-label="手册归档">
    <div class="access">
      <div>
        <h3>手册归档</h3>
        <p>目录规则只影响新导入，厂家别名和归属修正也可用于查找旧手册。</p>
      </div>
      <n-space align="center" size="small">
        <n-input v-if="!config && adminAccess?.mode === 'token' && adminAccess.available" v-model:value="token" type="password" show-password-on="click" :disabled="!!busy"
          placeholder="ADMIN_TOKEN" :input-props="{ autocomplete: 'off', 'aria-label': '归档管理令牌' }" @keyup.enter="apply('load')" />
        <n-button :type="config ? 'default' : 'primary'" :loading="busy === 'load'" :disabled="dirty || !!busy || !adminReady"
          @click="apply('load')">{{ config ? '重新加载' : '加载归档规则' }}</n-button>
        <n-button v-if="config && !trusted" :disabled="dirty || !!busy" @click="close">清除令牌</n-button>
        <span v-if="trusted" class="rag-muted">可信自用</span>
        <span v-else-if="adminAccess && !adminAccess.available" class="rag-muted">管理权限未配置</span>
      </n-space>
    </div>
    <template v-if="draft && config">
      <div :inert="!!busy">
        <div class="options">
          <label>分类来源
            <n-select v-model:value="draft.classification" aria-label="分类来源" :options="[
              { label: '来源分类（兼容旧值）', value: 'lcsc' }, { label: '来源分类', value: 'provider' }, { label: '预设分类', value: 'preset' },
            ]" />
          </label>
          <label>厂家归属<n-select v-model:value="draft.ownership" :options="ownershipOptions" aria-label="厂家归属" /></label>
          <label class="toggle">二级分类<n-switch v-model:value="draft.second_level" aria-label="二级分类" /></label>
          <label class="toggle">按厂家分目录<n-switch v-model:value="draft.by_manufacturer" aria-label="按厂家分目录" /></label>
        </div>
        <p class="layout">目录结构 <code>{{ layout }}</code></p>
        <p v-if="draft.ownership === 'historical'">按型号首发日期与收购日期判断归属。可在「单项修正」补充首发日期。</p>
        <datalist id="archive-manufacturers"><option v-for="(row, i) in draft.manufacturers" :key="i" :value="row.name" /></datalist>
        <n-collapse class="sections" :default-expanded-names="['locations']">
          <n-collapse-item name="locations" :title="`存储位置 · ${draft.locations.length}`">
            <p>选择部署时登记的根名，前缀相对于该根目录。内置位置不可删除；要删除当前默认位置，请先改选默认项。</p>
            <div class="scroll">
              <n-table size="small" class="locations">
                <thead><tr><th>默认</th><th>根名</th><th>相对前缀</th><th>操作</th></tr></thead>
                <tbody><tr v-for="(row, i) in draft.locations" :key="row.id">
                  <td><n-radio name="default-location" :checked="draft.default_location === row.id" :aria-label="`设位置 ${i + 1} 为默认`"
                    @update:checked="draft.default_location = row.id" /></td>
                  <td><n-select v-model:value="row.root" size="small" :options="roots" :disabled="row.id === 'default'" aria-label="存储根名" /></td>
                  <td><n-input v-model:value="row.path" size="small" :disabled="row.id === 'default'" :input-props="{ 'aria-label': '相对前缀' }"
                    :placeholder="row.id === 'default' ? '根目录' : '如 研发/手册，留空使用根目录'" /></td>
                  <td><span v-if="row.id === 'default'">内置</span>
                    <n-button v-else text type="error" :disabled="draft.default_location === row.id" @click="draft.locations.splice(i, 1)">删除</n-button></td>
                </tr></tbody>
              </n-table>
            </div>
            <n-button size="small" secondary @click="addLocation">添加位置</n-button>
          </n-collapse-item>
          <n-collapse-item name="categories" :title="`预设分类 · ${draft.categories.length}`">
            <p>使用预设分类时按所选数据源及其分类 ID 匹配。旧规则未指定来源时仍绑定立创。也可不填 ID，在导入时手动指定。关闭二级分类时保留已填的二级名称。</p>
            <div v-if="draft.categories.length" class="scroll">
              <n-table size="small">
                <thead><tr><th>一级分类</th><th>二级分类（可选）</th><th>分类来源</th><th>来源分类 ID（可选）</th><th>操作</th></tr></thead>
                <tbody><tr v-for="(row, i) in draft.categories" :key="row.id">
                  <td><n-input v-model:value="row.primary" size="small" placeholder="如 模拟芯片" :input-props="{ 'aria-label': '一级分类' }" /></td>
                  <td><n-input v-model:value="row.secondary" size="small" placeholder="如 运放" :disabled="!draft.second_level" :input-props="{ 'aria-label': '二级分类' }" /></td>
                  <td><n-select :value="row.catalog_provider ?? null" @update:value="row.catalog_provider = $event" :options="sources" size="small" placeholder="旧立创命名空间" aria-label="分类来源" /></td>
                  <td><n-input v-model:value="row.catalog_ids" size="small" placeholder="多个用逗号分隔" :input-props="{ 'aria-label': '来源分类 ID' }" /></td>
                  <td><n-button text type="error" @click="draft.categories.splice(i, 1)">删除</n-button></td>
                </tr></tbody>
              </n-table>
            </div>
            <n-button size="small" secondary @click="addCategory">添加分类</n-button>
          </n-collapse-item>
          <n-collapse-item name="manufacturers" :title="`厂家别名与收购 · ${draft.manufacturers.length}`">
            <p>每行一个厂家，别名逐个添加，按回车确认。发生收购时，填写收购方名称和收购日期。</p>
            <div v-if="draft.manufacturers.length" class="scroll">
              <n-table size="small" class="wide">
                <thead><tr><th>厂家名称</th><th>别名</th><th>收购方</th><th>收购日期</th><th>操作</th></tr></thead>
                <tbody><tr v-for="(row, i) in draft.manufacturers" :key="i">
                  <td><n-input v-model:value="row.name" size="small" placeholder="标准名称" :input-props="{ 'aria-label': '厂家名称' }" /></td>
                  <td><n-dynamic-tags v-model:value="row.aliases" :input-props="{ placeholder: '输入别名' }">
                    <template #trigger="{ activate }"><n-button size="tiny" secondary @click="activate">添加别名</n-button></template>
                  </n-dynamic-tags></td>
                  <td><n-input v-model:value="row.successor" size="small" placeholder="可选" :input-props="{ 'aria-label': '收购方', list: 'archive-manufacturers' }" /></td>
                  <td><n-input v-model:value="row.acquired_on" size="small" placeholder="YYYY-MM-DD" :input-props="{ 'aria-label': '收购日期' }" /></td>
                  <td><n-button text type="error" @click="draft.manufacturers.splice(i, 1)">删除</n-button></td>
                </tr></tbody>
              </n-table>
            </div>
            <n-button size="small" secondary @click="draft.manufacturers.push({ name: '', aliases: [], successor: '', acquired_on: '' })">添加厂家</n-button>
          </n-collapse-item>
          <n-collapse-item name="overrides" :title="`单项修正 · ${draft.overrides.length}`">
            <p>每行只匹配一个条件。填写型号原厂或首发日期，也可两项都填。</p>
            <div v-if="draft.overrides.length" class="scroll">
              <n-table size="small" class="wide">
                <thead><tr><th>匹配条件</th><th>商品来源</th><th>匹配值</th><th>型号原厂</th><th>首发日期</th><th>操作</th></tr></thead>
                <tbody><tr v-for="(row, i) in draft.overrides" :key="i">
                  <td><n-select v-model:value="row.field" size="small" :options="matchOptions" aria-label="匹配条件" /></td>
                  <td><n-select :value="row.provider ?? null" @update:value="row.provider = $event" :options="sources" :disabled="row.field !== 'product_id'" size="small" placeholder="旧立创命名空间" aria-label="商品来源" /></td>
                  <td><n-input v-model:value="row.value" size="small" :placeholder="row.field === 'file' ? '文件相对路径' : '完整编号或型号'" :input-props="{ 'aria-label': '匹配值' }" /></td>
                  <td><n-input v-model:value="row.manufacturer" size="small" placeholder="原厂名称" :input-props="{ 'aria-label': '型号原厂', list: 'archive-manufacturers' }" /></td>
                  <td><n-input v-model:value="row.release_date" size="small" placeholder="YYYY-MM-DD" :input-props="{ 'aria-label': '首发日期' }" /></td>
                  <td><n-button text type="error" @click="draft.overrides.splice(i, 1)">删除</n-button></td>
                </tr></tbody>
              </n-table>
            </div>
            <n-button size="small" secondary @click="draft.overrides.push({ field: 'product_id', value: '', provider: catalogProvider || undefined, manufacturer: '', release_date: '' })">添加修正</n-button>
          </n-collapse-item>
          <n-collapse-item name="directories" title="预建目录">
            <p v-if="dirty">请先保存或撤销归档规则改动，再预览目录。</p>
            <n-space v-else vertical :size="12">
              <n-select v-model:value="location" clearable :options="locations" placeholder="选择要预建目录的存储位置" aria-label="预建位置" />
              <strong v-if="categories.length">本地预设</strong>
              <n-checkbox-group v-if="categories.length" v-model:value="categoryIds">
                <n-space><n-checkbox v-for="item in categories" :key="item.value" :value="item.value" :label="item.label" /></n-space>
              </n-checkbox-group>
              <n-select v-model:value="catalogProvider" :options="catalogSources" placeholder="选择分类来源" aria-label="预建分类来源" />
              <n-space align="center" size="small">
                <n-input v-model:value="match" clearable :maxlength="200" placeholder="来源分类名，如 MCU" @keyup.enter="catalogProvider && load()" />
                <n-button :loading="loading" :disabled="!catalogProvider" @click="load()">联网查来源分类</n-button>
                <n-button v-if="cursor" size="small" :disabled="loading" @click="load(true)">加载更多</n-button>
              </n-space>
              <n-alert v-if="catalogError" type="warning">{{ catalogError }}</n-alert>
              <n-select v-if="options.length || catalogIds.length" v-model:value="catalogIds" :options="options" multiple filterable clearable
                placeholder="选择要预建的来源分类" aria-label="来源分类目录" />
              <p v-if="catalogIds.length">预览和创建时会查询来源分类树，按首、末级建目录，不下载手册。</p>
              <n-button size="small" :disabled="!selection || !!busy" :loading="busy === 'preview'" @click="prepare(true)">预览目录</n-button>
              <template v-if="directories">
                <div class="paths" role="status">
                  <p>相对目录 · {{ directories.directories.length }} 个</p>
                  <code v-for="path in directories.directories" :key="path">{{ path }}</code>
                </div>
                <n-button v-if="directories.directories.length" type="primary" size="small" @click="prepare(false)">确认批量创建</n-button>
              </template>
              <span v-if="busy === 'create'">正在创建目录…</span>
            </n-space>
          </n-collapse-item>
        </n-collapse>
      </div>
    </template>
    <div class="status">
      <n-alert v-if="error" type="error" closable @close="error = ''">{{ error }}</n-alert>
      <footer v-if="config" class="save-bar">
        <div role="status">{{ dirty ? '归档规则有未保存改动' : notice || '已加载归档规则' }}</div>
        <n-space>
          <n-button :disabled="!dirty || !!busy" @click="revert">撤销改动</n-button>
          <n-button type="primary" :disabled="!dirty || !!busy" :loading="busy === 'save'" @click="apply('save')">保存归档规则</n-button>
        </n-space>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.archive { padding: 20px; border: 1px solid var(--rag-border); background: var(--rag-surface); }
.access, .save-bar { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
h3, p { margin: 0; }
p { font-size: 13px; color: var(--rag-muted); line-height: 1.7; margin: 6px 0 10px; }
.options { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(170px, 100%), 1fr)); gap: 12px; margin: 18px 0; }
.options label { display: grid; align-content: center; gap: 6px; }
.toggle { grid-template-columns: 1fr auto; align-items: center; padding: 0 12px; }
.layout { padding: 10px 14px; background: var(--rag-canvas); }
code { color: var(--rag-accent); overflow-wrap: anywhere; }
.layout code { margin-left: 10px; }
.sections { margin: 20px 0; }
.scroll { overflow-x: auto; margin-bottom: 10px; }
.scroll table { min-width: 610px; table-layout: fixed; }
.scroll .wide { min-width: 740px; }
.scroll th:last-child, .locations th:first-child { width: 64px; }
.locations th:nth-child(2) { width: 30%; }
.wide th:nth-child(2) { width: 31%; }
.paths { max-height: 240px; overflow-y: auto; }
.paths code { display: block; }
.status { position: sticky; bottom: 0; z-index: 5; background: var(--rag-canvas); }
.save-bar { padding: 14px; border: 1px solid var(--rag-border); }
</style>
