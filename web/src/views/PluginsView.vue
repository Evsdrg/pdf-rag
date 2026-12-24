<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, shallowRef } from 'vue'
import { NAlert, NButton, NCard, NCollapse, NCollapseItem, NEmpty, NSpace, NSpin, NTable, NTag } from 'naive-ui'
import { RouterLink } from 'vue-router'
import { capabilityLabel, getPluginCatalog, safePluginWebsite, type PluginCatalog } from '../pluginApi'

const catalog = shallowRef<PluginCatalog>()
const busy = ref(false)
const error = ref('')
let request: AbortController | undefined

const plugins = computed(() => catalog.value?.plugins || [])
const enabledCount = computed(() => plugins.value.filter(p => p.enabled).length)

async function refresh() {
  request?.abort()
  const controller = new AbortController()
  request = controller
  busy.value = true
  error.value = ''
  try {
    const result = await getPluginCatalog(controller.signal)
    if (!controller.signal.aborted) catalog.value = result
  } catch (e) {
    if (!controller.signal.aborted) error.value = e instanceof Error ? e.message : '请求未完成'
  } finally {
    if (!controller.signal.aborted) busy.value = false
  }
}

onMounted(refresh)
onScopeDispose(() => request?.abort())
</script>

<template>
  <section class="plugins-page">
    <header class="rag-page-header">
      <div>
        <h1>插件</h1>
        <p v-if="catalog" class="summary">
          <n-tag size="small" :bordered="false">已注册 {{ plugins.length }}</n-tag>
          <n-tag size="small" type="success" :bordered="false">已启用 {{ enabledCount }}</n-tag>
          <n-tag size="small" :bordered="false">未启用 {{ plugins.length - enabledCount }}</n-tag>
        </p>
      </div>
      <n-button :loading="busy" @click="refresh">刷新</n-button>
    </header>
    <n-alert v-if="error" type="error" class="status-note">读取插件目录失败：{{ error }}</n-alert>
    <n-spin :show="busy">
      <n-empty v-if="catalog && !plugins.length" description="暂无已注册插件" />
      <div v-else class="plugin-grid">
        <n-card v-for="plugin in plugins" :key="plugin.name" class="plugin-card">
          <template #header>
            <div class="plugin-heading">
              <div>
                <strong>{{ plugin.display_name }}</strong>
                <div class="plugin-id">{{ plugin.name }}</div>
              </div>
              <n-tag :type="plugin.enabled ? 'success' : 'default'" size="small">
                {{ plugin.enabled ? '已启用' : '未启用' }}
              </n-tag>
            </div>
          </template>
          <p v-if="plugin.description" class="description">{{ plugin.description }}</p>
          <n-space v-if="safePluginWebsite(plugin.website)" align="center" size="small" class="website">
            网站
            <a class="rag-link"
              :href="safePluginWebsite(plugin.website)!" target="_blank" rel="noopener noreferrer">
              {{ plugin.website }}
            </a>
          </n-space>

          <h2>插件能力</h2>
          <n-space v-if="plugin.capabilities.length" :size="6" wrap>
            <n-tag v-for="capability in plugin.capabilities" :key="capability" size="small">
              {{ capabilityLabel(capability) }}
            </n-tag>
          </n-space>
          <div v-else class="rag-muted">未声明操作</div>

          <n-collapse v-if="plugin.budgets.length || plugin.enabled_setting" class="plugin-config">
            <n-collapse-item title="部署参数" name="deployment">
              <div v-if="plugin.enabled_setting" class="config-setting">
                启用项 <code>{{ plugin.enabled_setting }}</code>
              </div>
              <div v-if="plugin.budgets.length" class="budget-table">
                <n-table size="small" :bordered="false" :single-line="false">
                  <thead>
                    <tr><th>配置项</th><th>当前</th><th>默认</th><th>范围</th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="budget in plugin.budgets" :key="budget.key">
                      <td><code>{{ budget.key }}</code></td>
                      <td>{{ budget.value }}</td>
                      <td>{{ budget.default }}</td>
                      <td>{{ budget.lo }}–{{ budget.hi }}</td>
                    </tr>
                  </tbody>
                </n-table>
              </div>
            </n-collapse-item>
          </n-collapse>

          <template #footer>
            <n-space align="center" justify="space-between">
              <span class="rag-muted">启用状态 · 未主动探测网站</span>
              <RouterLink v-if="plugin.capabilities.length" :to="{ name: 'providers', query: { provider: plugin.name } }" class="rag-link">
                打开数据源操作
              </RouterLink>
            </n-space>
          </template>
        </n-card>
      </div>
    </n-spin>
  </section>
</template>

<style scoped>
.plugins-page { width: 100%; min-width: 0; }
.summary { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.status-note { margin-bottom: var(--rag-gap); }
.plugin-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(620px, 100%), 1fr)); gap: var(--rag-gap); align-items: start; min-width: 0; }
.plugin-card { min-width: 0; }
.plugin-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.plugin-heading strong { color: var(--rag-text); font-size: 19px; overflow-wrap: anywhere; }
.plugin-id { font-size: 12px; color: var(--rag-muted); }
.description { margin: 0 0 8px; color: var(--rag-text); overflow-wrap: anywhere; }
.website { margin-top: 6px; overflow-wrap: anywhere; }
h2 { font-size: 15px; font-weight: 600; margin: 18px 0 8px; }
.plugin-config { margin-top: 16px; }
.config-setting { margin: 0 0 10px; overflow-wrap: anywhere; }
.budget-table { max-width: 100%; overflow-x: auto; }
.budget-table th, .budget-table td { white-space: nowrap; }
.budget-table td:not(:first-child) { font-variant-numeric: tabular-nums; }
code { color: var(--rag-accent); }
@media (max-width: 560px) {
  .plugin-heading { align-items: flex-start; }
  .plugin-heading strong { font-size: 17px; }
}
</style>
