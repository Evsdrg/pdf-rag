<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NAlert, NButton, NCard, NCollapse, NCollapseItem, NDescriptions, NDescriptionsItem,
  NInput, NSelect, NSpace, NSpin, NTable, NTag, useMessage } from 'naive-ui'
import { getProviders, syncProviderDocuments } from '../api'
import { useProviderSearch } from '../composables/useProviderSearch'

const message = useMessage()
const router = useRouter()
const query = ref('')
const providers = ref<{ label: string; value: string }[]>([])
const adminToken = ref('')
const { provider, candidates, selected, localQuery, searching, selecting, importing,
  search, selectProduct, importDocument } = useProviderSearch(message)

const enabled = computed(() => providers.value.some((item) => item.value === provider.value))

async function loadProviders() {
  try {
    const result = await getProviders()
    providers.value = result.providers.filter((item) => item.enabled).map((item) => ({ label: item.name, value: item.name }))
    if (!enabled.value && providers.value[0]) provider.value = providers.value[0].value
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
      <n-alert v-if="!enabled" type="warning">没有启用的数据源。设置 LCSC_ENABLED=1 后重启服务。</n-alert>
      <n-space>
        <n-select v-model:value="provider" :options="providers" style="width: 150px" :disabled="!providers.length" />
        <n-input v-model:value="query" placeholder="型号或 C 编号,如 STM32F103C8T6 / C8734" style="width: 360px" @keyup.enter="enabled && search(query)" />
        <n-button type="primary" :loading="searching" :disabled="!enabled" @click="search(query)">查询</n-button>
      </n-space>
      <n-space>
        <n-input v-model:value="adminToken" type="password" show-password-on="click" placeholder="仅导入或同步索引时需要 ADMIN_TOKEN" style="max-width: 520px" />
        <n-button secondary :disabled="!enabled" @click="syncDocuments">同步外部手册索引</n-button>
      </n-space>
      <n-spin :show="searching">
        <n-alert v-if="candidates.length > 1" type="info" style="margin-bottom: 12px">
          找到多个候选，请按品牌、封装和 C 编号确认，系统不会自动选择。
        </n-alert>
        <n-table v-if="candidates.length" :single-line="false" size="small">
          <thead><tr><th>C 编号</th><th>型号</th><th>品牌</th><th>封装</th><th>分类</th><th /></tr></thead>
          <tbody>
            <tr v-for="item in candidates" :key="item.provider_product_id">
              <td><n-tag size="small" type="info">{{ item.provider_product_id }}</n-tag></td>
              <td>{{ item.manufacturer_part_number }}</td><td>{{ item.manufacturer }}</td>
              <td>{{ item.package }}</td><td>{{ item.catalog_name }}</td>
              <td><n-button size="small" :loading="selecting === item.provider_product_id" @click="selectProduct(item)">查看</n-button></td>
            </tr>
          </tbody>
        </n-table>
      </n-spin>
      <template v-if="selected">
        <n-card size="small" :title="`${selected.detail.provider_product_id} · ${selected.detail.manufacturer_part_number}`">
          <n-alert v-if="selected.warnings.length" type="warning" style="margin-bottom: 12px">
            {{ selected.warnings.map((warning) => warning.message).join('；') }}
          </n-alert>
          <n-descriptions bordered :column="2" size="small">
            <n-descriptions-item label="品牌">{{ selected.detail.manufacturer }}</n-descriptions-item>
            <n-descriptions-item label="封装">{{ selected.detail.package }}</n-descriptions-item>
            <n-descriptions-item label="库存">{{ selected.price_stock?.stock_quantity ?? '未知' }}</n-descriptions-item>
            <n-descriptions-item label="价格档位">{{ selected.price_stock ? `${selected.price_stock.price_tiers.length} 档` : '未知' }}</n-descriptions-item>
          </n-descriptions>
          <n-space style="margin-top: 12px">
            <n-button size="small" :disabled="!localQuery" @click="searchLocal">检索关联手册</n-button>
          </n-space>
          <n-collapse style="margin-top: 14px">
            <n-collapse-item title="商品参数" name="parameters">
              <pre class="parameters">{{ JSON.stringify(selected.detail.attributes.param ?? {}, null, 2) }}</pre>
            </n-collapse-item>
            <n-collapse-item title="数据手册与附件" name="documents">
              <n-space vertical>
                <div v-for="item in selected.documents.attachments" :key="item.document_id">
                  <n-space align="center">
                    <span>{{ item.name || item.url }}</span>
                    <n-tag v-if="item.external" type="warning" size="small">原厂外链</n-tag>
                    <n-tag v-else-if="item.already_imported" type="success" size="small">已关联</n-tag>
                    <n-button v-else size="small" :loading="importing === item.document_id" :disabled="!!importing" @click="importDocument(item, adminToken)">下载并索引</n-button>
                  </n-space>
                </div>
                <div v-for="item in selected.documents.local_documents" :key="item.document_id" class="local-doc">
                  {{ item.file }} <n-tag size="small" :type="item.indexed ? 'success' : 'warning'">{{ item.indexed ? '已索引' : '待索引' }}</n-tag>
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
.parameters { max-height: 360px; overflow: auto; font-size: 12px; white-space: pre-wrap; }
.local-doc { color: #a6adc8; font-size: 12px; }
</style>
