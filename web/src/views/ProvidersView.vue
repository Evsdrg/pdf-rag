<script setup lang="ts">
import { computed, nextTick, onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NAlert, NButton, NCard, NCheckbox, NCollapse, NCollapseItem, NDescriptions, NDescriptionsItem,
  NEmpty, NInput, NSelect, NSpace, NSpin, NTable, NTag, useMessage } from 'naive-ui'
import { getAdminAccess, getProviders, providerExternalUrl, syncProviderDocuments, type AdminAccess, type ProviderDocumentKind,
  type ProviderInfo, type ProviderSort, type ProviderSummary } from '../api'
import ProviderFilters from '../components/ProviderFilters.vue'
import { newProviderFilter, providerConditions } from '../composables/useProviderFilters'
import { useProviderArchive, useProviderSearch } from '../composables/useProviderSearch'

import { useRiskConfirm } from '../composables/useRiskConfirm'
const confirmRisk = useRiskConfirm()
const message = useMessage()
const router = useRouter()
const route = useRoute()
const query = ref('')
const sources = ref<ProviderInfo[]>([])
const providers = computed(() => sources.value.map(({ name, enabled }) => ({
  label: enabled ? name : `${name}（仅本地）`, value: name,
})))
const products = useProviderSearch(message)
const { provider, result, candidates, hasMore, selected, localQuery, searching, selecting, importing, downloading, refreshing,
  search, clearSearch, turnPage, lookupLocal, selectProduct, importDocument, downloadDocument, refreshLocalDocuments } = products
const adminToken = ref('')
const adminAccess = ref<AdminAccess>()
const adminTrusted = computed(() => adminAccess.value?.mode === 'trusted_local' && adminAccess.value.available)
const adminReady = computed(() => !!adminAccess.value?.available && (adminTrusted.value || !!adminToken.value.trim()))
const syncing = ref(false)
watch(provider, () => { adminToken.value = '' }, { flush: 'sync' })
onScopeDispose(() => { adminToken.value = '' })
const source = computed(() => sources.value.find((item) => item.name === provider.value))
const supports = (action: string) => !!source.value?.capabilities?.includes(action)
const canImport = computed(() => supports('import') && source.value?.enabled)
const canArchive = computed(() => !!canImport.value && supports('archive'))
const { manualAccess, manualToken, policy, manualReady, manualAuth, location, category, choices, loading: loadingChoices,
  previewing, preview, loadChoices, clearChoices, previewDocument, cancelPreview, confirmPreview } =
  useProviderArchive(products, message, () => canArchive.value)
// 未声明能力的服务不猜测支持写操作。
const online = (action: string) => !!source.value?.enabled && !!source.value.capabilities?.includes(action)
const canSearch = computed(() => source.value?.enabled && supports('search'))
const canFilter = computed(() => online('filter'))
const advanced = ref(false)
const filtering = computed(() => canFilter.value && (advanced.value || !canSearch.value))
const filter = ref(newProviderFilter())
const sort = ref<ProviderSort>(0)
const limit = ref(30)
const stock = ref(false)
const includePrice = ref(true)
const kind = ref<ProviderDocumentKind>('all')
const productPanel = ref<HTMLElement>()
const sortOptions = [
  { label: '综合排序', value: 0 }, { label: '价格升序', value: 1 }, { label: '价格降序', value: 2 },
  { label: '销量', value: 6 }, { label: '库存降序', value: 8 }, { label: '库存升序', value: 9 },
]
const kindOptions = [
  { label: '全部附件', value: 'all' }, { label: '规格书', value: 'spec' }, { label: '证书', value: 'cert' },
]
const kindLabel = (key: string | null) => kindOptions.find((option) => option.value === key)?.label ?? '其他附件'
const facets = computed(() => {
  const last = result.value
  if (last?.query !== query.value.trim() || last.options.filter?.catalog_id !== (Number(filter.value.catalog) || undefined)) return
  return last.facets
})
const summary = computed(() => selected.value?.detail ?? selected.value?.item)
const parameters = computed(() => {
  const params = selected.value?.detail?.attributes?.param
  return params && typeof params === 'object' ? Object.entries(params) : []
})
const attachments = computed(() => selected.value?.localOnly ? [] : selected.value?.documents.attachments
  .filter((item) => selected.value?.kind === 'all' || selected.value?.kind === item.kind)
  .map((item) => ({ item, href: providerExternalUrl(item) })))

function resetFilter() {
  clearSearch()
  filter.value = newProviderFilter()
  sort.value = 0
  limit.value = filtering.value ? 10 : 30
  stock.value = false
}
watch(filtering, resetFilter)
watch(provider, () => {
  advanced.value = false
  includePrice.value = true
  kind.value = 'all'
  resetFilter()
})

function submit() {
  if (!source.value) return
  if (!canSearch.value && !filtering.value) return lookupLocal(query.value)
  if (!canFilter.value) return search(query.value)
  try {
    const conditions = filtering.value ? providerConditions(filter.value) : undefined
    return search(query.value, { limit: limit.value, sort: sort.value, stock: stock.value, filter: conditions })
  } catch (e) {
    message.warning((e as Error).message)
  }
}

async function viewProduct(item: ProviderSummary, localOnly = false) {
  if (!localOnly && !source.value?.enabled) return
  void selectProduct(item, localOnly, source.value?.capabilities, includePrice.value, kind.value)
  await nextTick()
  productPanel.value?.scrollIntoView({ block: 'nearest' })
}

function selectRequestedProvider() {
  const requested = route.query.provider
  if (typeof requested === 'string' && sources.value.some(item => item.name === requested)) {
    provider.value = requested
    return true
  }
  return false
}
watch(() => route.query.provider, selectRequestedProvider)

async function loadProviders() {
  try {
    const result = await getProviders()
    manualAccess.value = result.manual_access
    sources.value = result.providers
    const preferred = sources.value.find((item) => item.enabled) ?? sources.value[0]
    if (!selectRequestedProvider() && !source.value && preferred) provider.value = preferred.name
  } catch (e) {
    message.error(`读取数据源失败:${(e as Error).message}`)
  }
}
loadProviders()
void getAdminAccess().then(access => { adminAccess.value = access }).catch(error => message.error('读取管理权限失败：' + (error as Error).message))

async function syncDocuments() {
  if (!adminReady.value || syncing.value) return
  const source = provider.value
  if (!await confirmRisk('全量同步',`启动 ${source} 全量外部手册同步？这可能消耗 CPU、存储及模型请求额度。`,'启动同步')) return
  if (source !== provider.value || !adminReady.value || syncing.value) return
  syncing.value = true
  try {
    await syncProviderDocuments(source, adminToken.value, adminAccess.value)
    message.success(`已启动 ${source} 外部手册目录同步`)
  } catch (e) {
    message.error(`${source} 同步失败:${(e as Error).message}`)
  } finally { syncing.value = false }
}

function searchLocal() {
  if (!localQuery.value) return message.info('该商品尚无已索引的关联手册')
  router.push({ name: 'search', query: localQuery.value })
}
</script>

<template>
  <n-card title="元器件数据源">
    <n-space vertical :size="14">
      <n-alert v-if="source && !source.enabled" type="info">当前数据源未启用在线查询。输入完整商品编号仍可查询本地关联手册。</n-alert>
      <n-space align="center" wrap>
        <n-select v-model:value="provider" :options="providers" style="width: 170px" :disabled="!providers.length" />
        <n-input v-model:value="query" clearable :maxlength="200" style="width: 330px" @keyup.enter="submit"
          :placeholder="filtering ? '商品关键词（选定分类后可留空）' : canSearch ? '型号或商品编号' : '完整商品编号'" />
        <n-button v-if="canFilter && canSearch" secondary :type="filtering ? 'primary' : 'default'" @click="advanced = !advanced">
          {{ filtering ? '返回关键词查询' : '条件筛选' }}
        </n-button>
        <n-button :disabled="!source || !!importing" :loading="refreshing && !selected" @click="lookupLocal(query)">按编号仅查本地</n-button>
        <n-button v-if="!canFilter" type="primary" :loading="searching" :disabled="!canSearch" @click="submit">在线查询</n-button>
      </n-space>
      <ProviderFilters v-if="filtering" :key="provider" v-model="filter" :provider="provider"
        :catalogs="online('catalogs')" :facets="facets" />
      <n-space v-if="canFilter" align="center" wrap>
        <n-select v-model:value="sort" :options="sortOptions" aria-label="排序" style="width: 130px" />
        <n-select v-model:value="limit" :options="[10, 20, 30].map(value => ({ label: `每页 ${value} 条`, value }))"
          aria-label="每页条数" style="width: 130px" />
        <n-checkbox v-if="!filtering" v-model:checked="stock">仅现货</n-checkbox>
        <n-button type="primary" :loading="searching" @click="submit">{{ filtering ? '按条件查询' : '在线查询' }}</n-button>
        <n-button v-if="filtering" @click="resetFilter">重置条件</n-button>
      </n-space>
      <template v-if="supports('import') || online('download')">
        <n-alert v-if="policy.mode === 'unavailable'" type="warning">
          服务端手册访问配置错误，暂时无法下载、预览归档、导入或重试索引。查询不受影响，请联系管理员。
        </n-alert>
        <n-space v-else-if="policy.mode === 'token'" align="center" wrap>
          <span>手册访问令牌</span>
          <n-input v-model:value="manualToken" type="password" show-password-on="click" clearable
            :placeholder="policy.header === 'X-Admin-Token' ? '兼容模式：填写 ADMIN_TOKEN' : '下载、预览、导入或重试时填写'"
            :input-props="{ autocomplete: 'off', 'aria-label': '手册访问令牌' }" style="width: 310px" />
          <span class="access-note">仅当前页面使用，不用于同步</span>
        </n-space>
        <span v-else class="access-note">手册访问：已信任，无需填写令牌</span>
      </template>
      <n-collapse v-if="supports('sync')">
        <n-collapse-item title="管理员操作 · 同步外部手册索引" name="sync">
          <n-space align="center" wrap>
            <n-input v-if="adminAccess?.mode === 'token' && adminAccess.available" v-model:value="adminToken" type="password" show-password-on="click" clearable placeholder="同步专用 ADMIN_TOKEN"
              :input-props="{ autocomplete: 'off', 'aria-label': '同步管理令牌' }" style="width: 310px" />
            <span v-if="adminTrusted" class="access-note">可信自用</span>
            <span v-else-if="adminAccess && !adminAccess.available" class="access-note">管理权限未配置</span>
            <n-button secondary :loading="syncing" :disabled="!source?.enabled || !adminReady" @click="syncDocuments">同步外部手册索引</n-button>
          </n-space>
        </n-collapse-item>
      </n-collapse>
      <n-alert v-if="result?.warnings?.length" type="warning">
        {{ result.warnings.map(warning => warning.message).join('；') }}
      </n-alert>
      <n-space v-if="result && canFilter" align="center" wrap>
        <n-button size="small" :disabled="result.page <= 1" @click="turnPage(-1)">上一页</n-button>
        <span>第 {{ result.page }} 页 · 本页 {{ candidates.length }} 条</span>
        <span v-if="result.total != null">{{ result.capped ? '至少' : '共' }} {{ result.total }} 条</span>
        <n-tag v-if="result.capped" type="warning" size="small">上游统计或分页已达上限</n-tag>
        <n-button size="small" :disabled="!hasMore" @click="turnPage(1)">下一页</n-button>
      </n-space>
      <n-space v-if="candidates.length && canFilter" align="center" wrap>
        <span>查看商品时</span>
        <n-checkbox v-if="supports('price_stock')" v-model:checked="includePrice">查询价格和库存</n-checkbox>
        <n-select v-if="supports('attachments')" v-model:value="kind" :options="kindOptions" aria-label="附件类别" style="width: 135px" />
      </n-space>
      <n-spin :show="searching">
        <n-empty v-if="result && !candidates.length" description="本页没有候选，请调整条件或返回上一页" />
        <n-alert v-if="candidates.length > 1" type="info" style="margin-bottom: 12px">
          找到多个候选，请按品牌、封装和商品编号确认，系统不会自动选择。
        </n-alert>
        <n-table v-if="candidates.length" :single-line="false" size="small">
          <thead><tr>
            <th>商品编号</th><th>型号</th><th>品牌</th><th>封装</th><th>分类</th>
            <template v-if="result?.options.filter"><th>库存</th><th>首档单价</th></template>
            <th>操作</th>
          </tr></thead>
          <tbody>
            <tr v-for="item in candidates" :key="item.provider_product_id">
              <td><n-tag size="small" type="info">{{ item.provider_product_id }}</n-tag></td>
              <td>{{ item.manufacturer_part_number }}</td><td>{{ item.manufacturer }}</td>
              <td>{{ item.package }}</td><td>{{ item.catalog_name || item.catalog_id || '—' }}</td>
              <template v-if="result?.options.filter">
                <td>{{ item.stock_quantity ?? '未知' }}</td>
                <td>
                  <template v-if="item.first_tier_price != null">
                    {{ item.first_tier_price }} {{ item.currency }}
                    <span v-if="item.first_tier_minimum_quantity != null">（{{ item.first_tier_minimum_quantity }} 件起）</span>
                  </template>
                  <template v-else>未知</template>
                </td>
              </template>
              <td>
                <n-space size="small">
                  <n-button size="small" :loading="selecting === item.provider_product_id" @click="viewProduct(item)">查看</n-button>
                  <n-button size="small" secondary :loading="refreshing && selected?.item === item"
                    :disabled="selected?.item === item && (!!selecting || !!importing || !!downloading)" @click="viewProduct(item, true)">仅查本地</n-button>
                </n-space>
              </td>
            </tr>
          </tbody>
        </n-table>
      </n-spin>
      <div v-if="selected && summary" ref="productPanel">
        <n-card size="small" :title="`${summary.provider_product_id} · ${summary.manufacturer_part_number || '型号未知'}`">
          <n-tag v-if="selected.localOnly" size="small" type="info" class="notice">仅查本地</n-tag>
          <n-alert v-if="selected.detailError" type="warning" class="notice">{{ selected.detailError }}</n-alert>
          <n-alert v-if="selected.documentsError" type="warning" class="notice">{{ selected.documentsError }}</n-alert>
          <n-alert v-if="selected.localError" type="warning" class="notice">{{ selected.localError }}</n-alert>
          <n-alert v-if="selected.localStateUnknown" type="warning" class="notice">
            本地索引状态未知，已保留原有绑定；请刷新确认状态后再重试。
          </n-alert>
          <n-alert v-if="selected.warnings.length" type="warning" class="notice">
            {{ selected.warnings.map((warning) => warning.message).join('；') }}
          </n-alert>
          <n-descriptions v-if="!selected.localOnly" bordered :column="2" size="small">
            <n-descriptions-item label="品牌">{{ summary.manufacturer }}</n-descriptions-item>
            <n-descriptions-item label="封装">{{ summary.package }}</n-descriptions-item>
            <n-descriptions-item label="商品描述">{{ summary.description || '—' }}</n-descriptions-item>
            <n-descriptions-item label="分类">
              {{ selected.detail?.attributes?.catalog_name || summary.catalog_name || selected.item.catalog_name || '—' }}
              <span v-if="summary.catalog_id ?? selected.item.catalog_id"> · ID {{ summary.catalog_id ?? selected.item.catalog_id }}</span>
            </n-descriptions-item>
            <n-descriptions-item v-if="selected.includePrice" label="库存">{{ selected.price_stock?.stock_quantity ?? '未知' }}</n-descriptions-item>
            <n-descriptions-item v-if="selected.includePrice" label="价格档位">{{ selected.price_stock ? `${selected.price_stock.price_tiers.length} 档` : '未知' }}</n-descriptions-item>
          </n-descriptions>
          <n-space style="margin-top: 12px">
            <n-button size="small" :disabled="!localQuery" @click="searchLocal">检索关联手册</n-button>
            <n-button size="small" :loading="refreshing" :disabled="!!selecting || !!importing" @click="refreshLocalDocuments">刷新本地状态</n-button>
          </n-space>
          <n-collapse :default-expanded-names="['documents']" style="margin-top: 14px">
            <n-collapse-item v-if="selected.detail && !selected.localOnly" :title="`商品参数（${parameters.length}）`" name="parameters">
              <div v-if="parameters.length" class="parameters">
                <n-table size="small">
                  <tbody><tr v-for="[name, value] in parameters" :key="name">
                    <th>{{ name }}</th><td>{{ value ?? '—' }}</td>
                  </tr></tbody>
                </n-table>
              </div>
              <n-empty v-else description="该商品暂无参数" />
            </n-collapse-item>
            <n-collapse-item v-if="!selected.localOnly && selected.price_stock?.price_tiers.length" title="阶梯价格" name="prices">
              <n-table size="small"><thead><tr><th>起订数量</th><th>单价</th><th>币种</th></tr></thead><tbody><tr v-for="tier in selected.price_stock.price_tiers" :key="tier.minimum_quantity"><td>{{ tier.minimum_quantity }}</td><td>{{ tier.unit_price }}</td><td>{{ selected.price_stock.currency || '未知' }}</td></tr></tbody></n-table>
            </n-collapse-item>
            <n-collapse-item :title="`${selected.localOnly ? '本地关联' : kindLabel(selected.kind)}（本地 ${selected.documents.local_documents.length} 份）`" name="documents">
              <n-space vertical>
                <n-empty v-if="!selecting && !refreshing && !attachments?.length && !selected.documents.local_documents.length" description="暂无对应附件" />
                <n-space v-if="canArchive && attachments?.some(({ item }) => !item.already_imported)" align="center" size="small" wrap class="archive-bar">
                  <template v-if="choices">
                    <span>存储位置</span>
                    <n-select v-model:value="location" :options="choices.locations" :placeholder="choices.defaultLabel || '默认位置'"
                      :disabled="!!importing" aria-label="存储位置" clearable filterable size="small" style="width: 240px" />
                    <span>指定分类</span>
                    <n-select v-model:value="category" :options="choices.categories" :disabled="!!importing || !choices.categories.length"
                      :placeholder="choices.categories.length ? '自动分类' : '暂无预设分类'" aria-label="指定归档分类" clearable filterable size="small" style="width: 200px" />
                    <n-button size="small" quaternary :disabled="!!importing" @click="clearChoices">恢复默认</n-button>
                  </template>
                  <template v-else>
                    <span>按默认规则归档</span>
                    <n-button size="small" secondary :loading="loadingChoices" :disabled="!manualReady || !!importing" @click="loadChoices">选择位置和分类</n-button>
                  </template>
                </n-space>
                <div v-for="{ item, href } in attachments" :key="item.document_id">
                  <n-space align="center">
                    <n-tag size="small" :type="item.kind === 'spec' ? 'success' : 'info'">{{ kindLabel(item.kind) }}</n-tag>
                    <span>{{ item.name || '未命名附件' }}</span>
                    <n-tag v-if="item.external && !href" type="warning" size="small">原厂链接无效</n-tag>
                    <template v-else>
                      <n-button v-if="href" size="small" tag="a" :href="href" target="_blank" rel="noopener noreferrer">打开原厂链接</n-button>
                      <n-button v-if="online('download')" size="small" :loading="downloading === item.document_id"
                        :disabled="!manualReady || !!downloading" title="保存 PDF 到本机，不导入资料库" @click="downloadDocument(item, manualAuth)">仅下载</n-button>
                      <n-tag v-if="item.already_imported" type="info" size="small">已关联</n-tag>
                      <template v-else-if="canImport">
                        <n-button v-if="canArchive" size="small"
                          :loading="previewing === item.document_id || (!!choices && importing === item.document_id)"
                          :disabled="!manualReady || selected.localStateUnknown || !!importing || refreshing || loadingChoices" @click="previewDocument(item)">
                          {{ preview?.item === item ? '重新预览' : choices ? '预览后导入' : '预览路径' }}
                        </n-button>
                        <n-button v-if="!choices && preview?.item !== item" size="small" :loading="importing === item.document_id"
                          :disabled="!manualReady || selected.localStateUnknown || !!importing || refreshing || loadingChoices || !!previewing" @click="importDocument(item, manualAuth)">下载并索引</n-button>
                      </template>
                    </template>
                  </n-space>
                  <n-alert v-if="preview?.item === item" class="archive-preview" :type="preview.warnings.length ? 'warning' : 'info'" role="status">
                    <strong>{{ preview.reused ? '复用已有手册' : '将导入到' }}</strong> · <code>{{ preview.file }}</code>
                    <div v-for="(warning, i) in preview.warnings" :key="i">{{ warning }}</div>
                    <n-space size="small" style="margin-top: 8px">
                      <n-button type="primary" size="small" :disabled="!manualReady || selected.localStateUnknown || !!importing || refreshing" @click="confirmPreview(item)">确认导入并索引</n-button>
                      <n-button size="small" @click="cancelPreview">取消</n-button>
                    </n-space>
                  </n-alert>
                </div>
                <div v-for="item in selected.documents.local_documents" :key="item.document_id" class="local-doc">
                  <n-tag size="small">{{ kindLabel(item.kind) }}</n-tag>
                  {{ item.file }}
                  <n-tag v-if="selected.localStateUnknown" size="small" type="warning">状态未知</n-tag>
                  <template v-else>
                    <n-tag v-if="!item.exists" size="small" type="error">原件缺失</n-tag>
                    <n-tag v-else size="small" :type="item.indexed ? 'success' : 'warning'">{{ item.indexed ? '已索引' : '待索引' }}</n-tag>
                    <n-button v-if="supports('import') && item.exists && !item.indexed" size="tiny" :loading="importing === item.document_id"
                      :disabled="!manualReady || !!importing || refreshing" @click="importDocument(item, manualAuth)">重试索引</n-button>
                  </template>
                </div>
              </n-space>
            </n-collapse-item>
          </n-collapse>
        </n-card>
      </div>
    </n-space>
  </n-card>
</template>

<style scoped>
.notice { margin-bottom: 12px; }
.parameters { max-height: 360px; overflow: auto; font-size: 12px; white-space: pre-wrap; }
.archive-bar { padding: 10px; color: var(--rag-muted); font-size: 13px; background: var(--rag-canvas); }
.archive-preview { margin-top: 8px; overflow-wrap: anywhere; }
.access-note, .local-doc { color: var(--rag-muted); font-size: 12px; }
</style>
