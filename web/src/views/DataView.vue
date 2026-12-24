<script setup lang="ts">
/**
 * 数据管理:配置文件导出/导入,以及"向量索引 + 手册"数据包的构建、下载与导入。
 *
 * 大包(含手册可达数百 MB)走"先在后端构建到磁盘、再下载"的两步流程:
 * 同步返回大响应体容易超时,而且重复下载不该重复构建。
 */
import { computed, h, onMounted, ref } from 'vue'
import {
  NAlert, NButton, NCard, NDataTable, NInputNumber, NPopconfirm, NSpace,
  NSpin, NSwitch, NTable, NTag, useMessage,
} from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import {
  applyBundle, buildBundle, bundleDownloadUrl, bundleImportBlocker, bundleWarning, configExportUrl, deleteBundle,
  getHealth, importConfig, inspectConfigImport, inspectBundle, listBundles, invalidateSWR,
  type BundleEntry, type InspectResult, type ConfigImportPreview, type IndexProfile,
} from '../api'

const message = useMessage()
const loading = ref(true)
const building = ref(false)
const importing = ref(false)
const bundles = ref<BundleEntry[]>([])
const profile = ref<IndexProfile>('unknown')
const canMigrate = computed(() => profile.value === 'full')
const profileNotice = computed(() => profile.value === 'fts_only'
  ? '当前为 FTS-only，仅全文索引的数据包迁移暂不支持；禁止构建或导入向量数据包。'
  : '无法确认当前索引模式，暂不执行数据包构建或导入。')

async function loadProfile() {
  try { profile.value = (await getHealth(AbortSignal.timeout(5000))).index_profile ?? 'unknown' }
  catch { profile.value = 'unknown' }
}

// 构建参数
const includeDocs = ref(true)
const includeExternal = ref(false)
const level = ref(6)

// 导入状态
const inspected = ref<InspectResult | null>(null)
const restoreDocs = ref(true)
const replaceIndex = ref(true)
/** 数据与模型强绑定:默认应用包内嵌入服务配置,否则模型不一致时向量不可比 */
const applyProviderPreference = ref(true)
const applyProvider = computed({
  get: () => replaceIndex.value && applyProviderPreference.value,
  set: (value: boolean) => { applyProviderPreference.value = value },
})

const buildNotice = ref<ReturnType<typeof bundleWarning>>(null)
const inspectedNotice = computed(() => inspected.value && bundleWarning(inspected.value.manifest))
const buildHint = computed(() =>
  includeDocs.value
    ? '包含向量索引与可读取的原件，缺少原件时会列出警告'
    : '不打包普通原件，目标机需已有相应原件才能读取正文',
)

async function load() {
  loading.value = true
  try {
    bundles.value = await listBundles()
  } catch (e) {
    message.error(`读取数据包列表失败:${(e as Error).message}`)
  } finally {
    loading.value = false
  }
}

async function build() {
  if (!canMigrate.value) return
  building.value = true
  buildNotice.value = null
  try {
    const r = await buildBundle(includeDocs.value, level.value, includeExternal.value)
    const summary = `已构建 ${(r.bytes / 1048576).toFixed(0)} MiB,耗时 ${r.elapsed}s`
    buildNotice.value = bundleWarning(r)
    if (buildNotice.value) message.warning(`${summary}，${buildNotice.value.title}`)
    else message.success(summary)
    await load()
  } catch (e) {
    message.error(`构建失败:${(e as Error).message}`)
  } finally {
    building.value = false
  }
}

async function inspect(name: string) {
  try {
    inspected.value = await inspectBundle(name)
  } catch (e) {
    message.error(`预检失败:${(e as Error).message}`)
  }
}

/** 当前开关下的阻断原因(切换"应用包内服务配置"会改变结论) */
const blocking = computed(() => {
  const t = inspected.value
  if (!t) return ''
  return bundleImportBlocker(t, restoreDocs.value, replaceIndex.value, applyProvider.value)
})

const changedProviders = computed(() =>
  Object.entries(inspected.value?.provider?.changed ?? {}),
)

async function doImport() {
  const target = inspected.value
  if (!target || blocking.value || !canMigrate.value) return
  importing.value = true
  try {
    const r = await applyBundle(target.name, restoreDocs.value, replaceIndex.value, applyProvider.value)
    message.success(
      `导入完成:原件新增 ${r.documents_written}、跳过 ${r.documents_skipped}` +
      (r.index_replaced ? `,索引已替换(备份 ${r.index_backup ?? '无'})` : '') +
      (r.provider_applied && Object.keys(r.provider_applied).length
        ? `,已应用包内服务配置(${Object.keys(r.provider_applied).join('、')})` : ''),
    )
    inspected.value = null
    invalidateSWR()
  } catch (e) {
    message.error(`导入失败:${(e as Error).message}`)
  } finally {
    importing.value = false
  }
}

async function remove(name: string) {
  try {
    await deleteBundle(name)
    message.success('已删除')
    await load()
  } catch (e) {
    message.error(`删除失败:${(e as Error).message}`)
  }
}

/** 选择文件只做预检；由服务端生成可审阅差异与修订，用户再确认应用。 */
const fileInput = ref<HTMLInputElement | null>(null)
const configCandidate = ref<{ payload: Record<string, unknown>; preview: ConfigImportPreview } | null>(null)
const configLoading = ref(false)

function pickConfig() {
  fileInput.value?.click()
}

async function onConfigPicked(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || configLoading.value) return
  configLoading.value = true
  configCandidate.value = null
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('配置文件超过 2 MiB')
    const payload: unknown = JSON.parse(await file.text())
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('配置必须为 JSON 对象')
    const preview = await inspectConfigImport(payload)
    if (!preview.ok || !preview.revision || !Array.isArray(preview.changes)) throw new Error('预检响应无效')
    configCandidate.value = { payload: payload as Record<string, unknown>, preview }
  } catch (err) {
    message.error(`配置预检失败:${(err as Error).message}`)
  } finally {
    configLoading.value = false
  }
}

function displayConfig(value: unknown) {
  if (value === null || value === undefined) return '—'
  return typeof value === 'string' ? (value || '（空）') : JSON.stringify(value)
}

async function applyConfig() {
  const candidate = configCandidate.value
  if (!candidate || !candidate.preview.changes.length || configLoading.value) return
  configLoading.value = true
  try {
    await importConfig({ ...candidate.payload, expected_revision: candidate.preview.revision })
    configCandidate.value = null
    invalidateSWR()
    message.success('已应用确认的配置差异')
  } catch (err) {
    // A conflict or changed settings require a fresh preview before any retry.
    configCandidate.value = null
    message.error(`导入失败，请重新选择配置预检：${(err as Error).message}`)
  } finally {
    configLoading.value = false
  }
}

function mb(bytes: number) {
  return `${(bytes / 1048576).toFixed(1)} MiB`
}

onMounted(() => { void load(); void loadProfile() })

const columns = computed<DataTableColumns<BundleEntry>>(() => [
  { title: '包名', key: 'name', ellipsis: { tooltip: true } },
  { title: '大小', key: 'bytes', width: 100, render: (r) => mb(r.bytes) },
  {
    title: '内容', key: 'content', width: 190,
    render: (r) => {
      const m = r.manifest
      if (!m?.counts) return h(NTag, { size: 'small', type: 'error' }, () => '清单不可读')
      const warning = bundleWarning(m)
      return h(NSpace, { size: 4 }, () => [
        h(NTag, { size: 'small' }, () => `${m.counts.documents} 文档`),
        h(NTag, { size: 'small' }, () => `${m.counts.chunks} 块`),
        warning
          ? h(NTag, { size: 'small', type: 'warning', title: warning.detail }, () => warning.title)
          : m.includes_documents || m.includes_external_documents
            ? h(NTag, { size: 'small', type: 'success' }, () => '含原件')
            : h(NTag, { size: 'small', type: 'warning' }, () => '仅索引'),
      ])
    },
  },
  {
    title: '嵌入模型', key: 'model', width: 170,
    render: (r) => r.manifest?.embedding
      ? h('span', { class: 'muted' }, `${r.manifest.embedding.model} / ${r.manifest.embedding.dim ?? '?'}d`)
      : '—',
  },
  { title: '包文件时间', key: 'mtime', width: 165, render: (r) => r.mtime.replace('T', ' ') },
  {
    title: '操作', key: 'ops', width: 210,
    render: (r) =>
      h(NSpace, { size: 'small' }, () => [
        h(NButton, { size: 'small', tag: 'a', href: bundleDownloadUrl(r.name) }, () => '下载'),
        h(NButton, { size: 'small', type: 'primary', secondary: true, onClick: () => inspect(r.name) }, () => '导入'),
        h(NPopconfirm, { onPositiveClick: () => remove(r.name) }, {
          trigger: () => h(NButton, { size: 'small', type: 'error', quaternary: true }, () => '删除'),
          default: () => '确定删除这个数据包?',
        }),
      ]),
  },
])
</script>

<template>
  <div class="page">
    <n-card title="配置导出 / 导入" class="card">
      <div class="hint">
        导出内容为检索可调参数与部署项(根目录、模型名等),<b>不含任何密钥</b>。
      </div>
      <n-space style="margin-top: 12px">
        <n-button tag="a" :href="configExportUrl()" type="primary" secondary>导出配置</n-button>
        <n-button :loading="configLoading" @click="pickConfig">选择配置并预检</n-button>
        <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="onConfigPicked" />
      </n-space>
      <template v-if="configCandidate">
        <div class="config-preview">
          <div class="ptitle">后端预检 · {{ configCandidate.preview.changes.length }} 项差异（尚未应用）</div>
          <n-alert v-for="warning in configCandidate.preview.warnings" :key="warning" type="warning" class="gap">{{ warning }}</n-alert>
          <div v-if="configCandidate.preview.changes.length" class="preview-table-wrap">
            <n-table class="ptable config-table" size="small">
              <thead><tr><th>配置</th><th>当前</th><th>拟应用</th><th>生效方式 / 风险</th></tr></thead>
              <tbody>
                <tr v-for="item in configCandidate.preview.changes" :key="item.name">
                  <td>{{ item.label }}<br><code>{{ item.name }}</code></td>
                  <td>{{ displayConfig(item.current) }}</td><td>{{ displayConfig(item.value) }}</td><td>{{ item.effect }} / {{ item.risk }}</td>
                </tr>
              </tbody>
            </n-table>
          </div>
          <p v-else class="hint">没有需要应用的差异。</p>
          <n-space class="gap">
            <n-popconfirm @positive-click="applyConfig">
              <template #trigger>
                <n-button type="primary" :loading="configLoading" :disabled="!configCandidate.preview.changes.length">应用上述差异</n-button>
              </template>
              确认应用后端预检的差异？变更服务地址或模型可能影响已有索引及外发目标。
            </n-popconfirm>
            <n-button :disabled="configLoading" @click="configCandidate = null">取消</n-button>
          </n-space>
        </div>
      </template>
    </n-card>

    <n-card title="数据包(向量索引 + 手册)" class="card">
      <n-alert v-if="!canMigrate" type="warning" class="gap">{{ profileNotice }}</n-alert>
      <div class="hint">用 zstd 压缩为单个 <code>.tar.zst</code>，用于迁移索引与所选手册。</div>
      <n-space align="center" style="margin-top: 12px" :size="16">
        <n-space align="center" :size="6">
          <n-switch v-model:value="includeDocs" size="small" />
          <span class="label">包含 PDF 手册</span>
        </n-space>
        <n-space align="center" :size="6">
          <n-switch v-model:value="includeExternal" size="small" />
          <span class="label">包含外部来源手册</span>
        </n-space>
        <n-space align="center" :size="6">
          <span class="label">压缩级别</span>
          <n-input-number v-model:value="level" size="small" :min="1" :max="19" style="width: 110px" />
        </n-space>
        <n-button type="primary" :loading="building" :disabled="!canMigrate" @click="build">构建数据包</n-button>
      </n-space>
      <div class="hint small">{{ buildHint }} 外部来源手册默认不打包,只有勾选后才加入数据包。</div>
      <n-alert v-if="buildNotice" type="warning" :title="buildNotice.title" class="gap">
        {{ buildNotice.detail }}
      </n-alert>
    </n-card>

    <n-card title="已有数据包" class="card">
      <n-spin :show="loading">
        <n-data-table
          v-if="bundles.length"
          :columns="columns"
          :data="bundles" :row-key="(row: BundleEntry) => row.name" :pagination="false"
          size="small"
          :bordered="false"
          :scroll-x="1000"
        />
        <div v-else class="hint">还没有数据包,先在上方构建一个。</div>
      </n-spin>
    </n-card>

    <n-card v-if="inspected" title="导入预检" class="card">
      <n-alert v-if="!canMigrate" type="warning" class="gap">{{ profileNotice }}</n-alert>
      <n-alert v-if="blocking" type="error" style="margin-bottom: 12px">{{ blocking }}</n-alert>
      <n-alert v-else-if="!inspectedNotice" type="success" style="margin-bottom: 12px">可以导入。</n-alert>
      <n-alert v-if="inspectedNotice" type="warning" :title="inspectedNotice.title" class="gap">
        {{ inspectedNotice.detail }}
      </n-alert>

      <div class="grid">
        <div><span class="k">包名</span>{{ inspected.name }}</div>
        <div><span class="k">创建时间</span>{{ inspected.manifest.created_at }}</div>
        <div><span class="k">文档 / 块</span>{{ inspected.manifest.counts?.documents ?? '—' }} / {{ inspected.manifest.counts?.chunks ?? '—' }}</div>
        <div><span class="k">嵌入模型</span>{{ inspected.manifest.embedding?.model ?? '—' }} / {{ inspected.manifest.embedding?.dim ?? '?' }} 维</div>
        <div><span class="k">源语料库</span>{{ inspected.manifest.source?.pdf_root ?? '—' }}</div>
      </div>

      <div class="provider">
        <div class="ptitle">嵌入服务(数据与模型强绑定)</div>
        <div v-if="!changedProviders.length" class="hint small">
          与当前配置一致:{{ inspected.provider.current.embed_model }}
        </div>
        <n-table v-else class="ptable" size="small">
          <thead><tr><th>项</th><th>包内</th><th>当前</th></tr></thead>
          <tbody>
            <tr v-for="[k, v] in changedProviders" :key="k">
              <td>{{ k }}</td><td class="bundle">{{ v.bundle }}</td><td class="cur">{{ v.current }}</td>
            </tr>
          </tbody>
        </n-table>
      </div>

      <n-space align="center" style="margin-top: 14px" :size="18">
        <n-space align="center" :size="6">
          <n-switch v-model:value="restoreDocs" size="small" />
          <span class="label">还原原件(已存在且 md5 相同则跳过)</span>
        </n-space>
        <n-space align="center" :size="6">
          <n-switch v-model:value="replaceIndex" size="small" />
          <span class="label">替换索引</span>
        </n-space>
        <n-space align="center" :size="6">
          <n-switch v-model:value="applyProvider" :disabled="!replaceIndex" size="small" />
          <span class="label">应用包内服务配置</span>
        </n-space>
      </n-space>

      <n-alert v-if="replaceIndex" type="warning" class="gap">
        替换索引会先自动备份现有索引到 <code>index.lance.bak-&lt;时间戳&gt;</code>;
        导入后若需回退,把备份目录改回 <code>index.lance</code> 即可。
      </n-alert>
      <n-alert v-else-if="restoreDocs" type="info" class="gap">
        仅还原手册，保留现有索引和服务配置，无需匹配包内向量模型。
      </n-alert>
      <n-alert v-if="applyProvider && changedProviders.length" type="warning" class="gap">
        将把嵌入服务切换为包内配置。请确认本地 <code>EMBED_API_KEY</code> 对该服务有效 ——
        密钥只从本地环境读取,不会随包携带。
      </n-alert>

      <n-space style="margin-top: 12px">
        <n-button type="primary" :loading="importing" :disabled="!!blocking || !canMigrate" @click="doImport">
          执行导入
        </n-button>
        <n-button @click="inspected = null">取消</n-button>
      </n-space>
    </n-card>
  </div>
</template>

<style scoped>
.page { width: 100%; min-width: 0; }
.card { margin-bottom: 16px; }
.hint { font-size: 12.5px; color: var(--rag-muted); line-height: 1.6; }
.hint.small { font-size: 12px; color: var(--rag-muted); margin-top: 10px; }
.hint code { color: var(--rag-accent); }
.label { font-size: 13px; color: var(--rag-text); }
.muted { color: var(--rag-muted); font-size: 12.5px; }
.gap { margin: 12px 0; }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: 6px 20px;
  font-size: 13px;
  color: var(--rag-text);
}
.k { display: inline-block; width: 76px; color: var(--rag-muted); }
.provider, .config-preview { margin-top: 14px; min-width: 0; overflow-x: auto; }
.preview-table-wrap { max-height: 340px; overflow: auto; }
.config-table { width: 100%; overflow-wrap: anywhere; }
.config-table td { max-width: 260px; white-space: pre-wrap; }
.config-table code { color: var(--rag-muted); }
.ptitle { font-size: 12.5px; color: var(--rag-muted); margin-bottom: 6px; }
.ptable { border-collapse: collapse; font-size: 12.5px; }
.ptable th, .ptable td { border: 1px solid var(--rag-border); padding: 4px 10px; text-align: left; }
.ptable th { color: var(--rag-muted); font-weight: 500; }
.ptable .bundle { color: var(--rag-accent); }
.ptable .cur { color: var(--rag-muted); }
@media(max-width: 760px) { .grid { grid-template-columns: 1fr; } }
</style>
