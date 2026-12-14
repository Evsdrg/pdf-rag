<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NAlert, NButton, NCard, NCollapse, NCollapseItem, NDescriptions, NDescriptionsItem,
  NInput, NSelect, NSpace, NSpin, NTable, NTag, useMessage } from 'naive-ui'
import { getProviders, providerExternalUrl, syncProviderDocuments, type ProviderInfo } from '../api'
import { useProviderSearch } from '../composables/useProviderSearch'

const message = useMessage()
const router = useRouter()
const query = ref('')
const sources = ref<ProviderInfo[]>([])
const providers = computed(() => sources.value.map(({ name, enabled }) => ({
  label: enabled ? name : `${name}（仅本地）`, value: name,
})))
const adminToken = ref('')
const { provider, candidates, selected, localQuery, searching, selecting, importing, refreshing,
  search, lookupLocal, selectProduct, importDocument, refreshLocalDocuments } = useProviderSearch(message)
const summary = computed(() => selected.value?.detail ?? selected.value?.item)
const attachments = computed(() => selected.value?.documents.attachments.map((item) => ({
  item, href: providerExternalUrl(item),
})))

const source = computed(() => sources.value.find((item) => item.name === provider.value))
const supports = (action: string) => !!source.value && (source.value.capabilities?.includes(action) ?? true)
const canSearch = computed(() => source.value?.enabled && supports('search'))

async function loadProviders() {
  try {
    const result = await getProviders()
    sources.value = result.providers
    const preferred = sources.value.find((item) => item.enabled) ?? sources.value[0]
    if (!source.value?.enabled && preferred) provider.value = preferred.name
  } catch (e) {
    message.error(`读取数据源失败:${(e as Error).message}`)
  }
}
loadProviders()

async function syncDocuments() {
  if (!adminToken.value) return message.warning('同步索引需要填写 ADMIN_TOKEN')
  const source = provider.value
  try {
    await syncProviderDocuments(source, adminToken.value)
    message.success(`已启动 ${source} 外部手册目录同步`)
  } catch (e) {
    message.error(`${source} 同步失败:${(e as Error).message}`)
  }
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
      <n-space>
        <n-select v-model:value="provider" :options="providers" style="width: 170px" :disabled="!providers.length" />
        <n-input v-model:value="query" :placeholder="canSearch ? '型号或商品编号，如 STM32F103C8T6 / C8734' : '完整商品编号，如 C8734'"
          style="width: 340px" @keyup.enter="source && (canSearch ? search(query) : lookupLocal(query))" />
        <n-button type="primary" :loading="searching" :disabled="!canSearch" @click="search(query)">在线查询</n-button>
        <n-button :disabled="!source || !!importing" :loading="refreshing && !selected" @click="lookupLocal(query)">按编号仅查本地</n-button>
      </n-space>
      <n-space v-if="supports('import') || supports('sync')">
        <n-input v-model:value="adminToken" type="password" show-password-on="click" placeholder="仅导入或同步索引时需要 ADMIN_TOKEN" style="width: 340px" />
        <n-button v-if="supports('sync')" secondary :disabled="!source?.enabled" @click="syncDocuments">同步外部手册索引</n-button>
      </n-space>
      <n-spin :show="searching">
        <n-alert v-if="candidates.length > 1" type="info" style="margin-bottom: 12px">
          找到多个候选，请按品牌、封装和商品编号确认，系统不会自动选择。
        </n-alert>
        <n-table v-if="candidates.length" :single-line="false" size="small">
          <thead><tr><th>商品编号</th><th>型号</th><th>品牌</th><th>封装</th><th>分类</th><th /></tr></thead>
          <tbody>
            <tr v-for="item in candidates" :key="item.provider_product_id">
              <td><n-tag size="small" type="info">{{ item.provider_product_id }}</n-tag></td>
              <td>{{ item.manufacturer_part_number }}</td><td>{{ item.manufacturer }}</td>
              <td>{{ item.package }}</td><td>{{ item.catalog_name }}</td>
              <td>
                <n-space size="small">
                  <n-button size="small" :loading="selecting === item.provider_product_id" @click="selectProduct(item, false, source?.capabilities)">查看</n-button>
                  <n-button size="small" secondary :loading="refreshing && selected?.item === item"
                    :disabled="selected?.item === item && (!!selecting || !!importing)" @click="selectProduct(item, true)">仅查本地</n-button>
                </n-space>
              </td>
            </tr>
          </tbody>
        </n-table>
      </n-spin>
      <template v-if="selected && summary">
        <n-card size="small" :title="`${summary.provider_product_id} · ${summary.manufacturer_part_number || '型号未知'}`">
          <n-alert v-if="selected.detailError" type="warning" class="notice">{{ selected.detailError }}</n-alert>
          <n-alert v-if="selected.documentsError" type="warning" class="notice">{{ selected.documentsError }}</n-alert>
          <n-alert v-if="selected.localError" type="warning" class="notice">{{ selected.localError }}</n-alert>
          <n-alert v-if="selected.warnings.length" type="warning" class="notice">
            {{ selected.warnings.map((warning) => warning.message).join('；') }}
          </n-alert>
          <n-descriptions v-if="!selected.localOnly" bordered :column="2" size="small">
            <n-descriptions-item label="品牌">{{ summary.manufacturer }}</n-descriptions-item>
            <n-descriptions-item label="封装">{{ summary.package }}</n-descriptions-item>
            <n-descriptions-item label="库存">{{ selected.price_stock?.stock_quantity ?? '未知' }}</n-descriptions-item>
            <n-descriptions-item label="价格档位">{{ selected.price_stock ? `${selected.price_stock.price_tiers.length} 档` : '未知' }}</n-descriptions-item>
          </n-descriptions>
          <n-space style="margin-top: 12px">
            <n-button size="small" :disabled="!localQuery" @click="searchLocal">检索关联手册</n-button>
            <n-button size="small" :loading="refreshing" :disabled="!!selecting || !!importing" @click="refreshLocalDocuments">刷新本地状态</n-button>
          </n-space>
          <n-collapse style="margin-top: 14px">
            <n-collapse-item v-if="selected.detail" title="商品参数" name="parameters">
              <pre class="parameters">{{ JSON.stringify(selected.detail.attributes.param ?? {}, null, 2) }}</pre>
            </n-collapse-item>
            <n-collapse-item v-if="selected.price_stock?.price_tiers.length" title="阶梯价格" name="prices">
              <div v-for="tier in selected.price_stock.price_tiers" :key="tier.minimum_quantity">
                {{ tier.minimum_quantity }} 件起 · 单价 {{ tier.unit_price }} {{ selected.price_stock.currency }}
              </div>
            </n-collapse-item>
            <n-collapse-item :title="`数据手册与附件（本地 ${selected.documents.local_documents.length} 份）`" name="documents">
              <n-space vertical>
                <div v-for="{ item, href } in attachments" :key="item.document_id">
                  <n-space align="center">
                    <span>{{ item.name || item.url }}</span>
                    <n-button v-if="href" size="small" tag="a" :href="href" target="_blank" rel="noopener noreferrer">打开原厂链接</n-button>
                    <n-tag v-else-if="item.external" type="warning" size="small">原厂链接无效</n-tag>
                    <n-tag v-else-if="item.already_imported" type="info" size="small">已关联</n-tag>
                    <n-button v-else-if="supports('import')" size="small" :loading="importing === item.document_id" :disabled="!!importing || refreshing" @click="importDocument(item, adminToken)">下载并索引</n-button>
                  </n-space>
                </div>
                <div v-for="item in selected.documents.local_documents" :key="item.document_id" class="local-doc">
                  {{ item.file }}
                  <n-tag v-if="!item.exists" size="small" type="error">原件缺失</n-tag>
                  <n-tag v-else size="small" :type="item.indexed ? 'success' : 'warning'">{{ item.indexed ? '已索引' : '待索引' }}</n-tag>
                  <n-button v-if="supports('import') && item.exists && !item.indexed" size="tiny" :loading="importing === item.document_id"
                    :disabled="!!importing || refreshing" @click="importDocument(item, adminToken)">重试索引</n-button>
                </div>
              </n-space>
            </n-collapse-item>
          </n-collapse>
        </n-card>
      </template>
    </n-space>
  </n-card>
</template>

<style scoped>
.notice { margin-bottom: 12px; }
.parameters { max-height: 360px; overflow: auto; font-size: 12px; white-space: pre-wrap; }
.local-doc { color: #a6adc8; font-size: 12px; }
</style>
