<script setup lang="ts">
import { computed, h, onMounted, onScopeDispose, ref, watch } from 'vue'
import {
  NAlert, NButton, NCard, NDataTable, NEmpty, NInput,
  NSelect, NSpace, NSpin, NSwitch, NTag, NTooltip, NPopconfirm, useMessage,
} from 'naive-ui'
import type { DataTableColumns, SelectOption } from 'naive-ui'
import PageDrawer from '../components/PageDrawer.vue'
import {
  ApiError, docLabel, categoryOptions, getCategoryInfo, getFilesPage, getOcrHealth, pdfUrl,
  reingestFiles, type FileEntry, type OcrHealth, type FilesResponse, type FileFilters,
} from '../api'

type Row = FileEntry
const message = useMessage()
const files = ref<Row[]>([])
const categories = ref<SelectOption[]>([])
const category = ref<string | null>(null)
const keyword = ref('')
const model = ref('')
const manufacturer = ref('')
const kind = ref<string | null>(null)
const quality = ref(false)
const onlySuspect = ref(false)
const err = ref('')
const categoryWarning = ref('')
const loading = ref(true)
const busy = ref(false)
const ocr = ref<OcrHealth | null>(null)
const checked = ref<string[]>([])
const result = ref<FilesResponse>()
const cursorStack = ref([''])
const currentPage = computed(() => cursorStack.value.length)
const currentFilters = ref<FileFilters>({})
let controller: AbortController | undefined
let categoryController: AbortController | undefined

/** 读页抽屉的目标(翻页/加载由 PageDrawer 自己负责) */
const viewer = ref<{ file: string; page: number } | null>(null)

const drawerShow = computed({
  get: () => !!viewer.value,
  set: (v: boolean) => {
    if (!v) viewer.value = null
  },
})

onMounted(() => { void refreshCategories(); void applyFilters() })
onScopeDispose(() => { controller?.abort(); categoryController?.abort() })

async function refreshCategories() {
  categoryController?.abort()
  const request = new AbortController()
  categoryController = request
  try {
    const data = await getCategoryInfo(request.signal)
    if (request.signal.aborted) return
    categories.value = categoryOptions(data)
    categoryWarning.value = data.warnings?.map(w => w.message).join('；') || ''
  } catch(e) {
    if (!request.signal.aborted) categoryWarning.value = '类别不可用：' + (e as Error).message
  }
}

async function loadOcr() {
  try { ocr.value = await getOcrHealth() }
  catch (e) { message.error('读取 OCR 状态失败：' + (e as Error).message) }
}

async function loadPage(stack: string[]) {
  controller?.abort()
  const request = new AbortController()
  controller = request
  loading.value = true
  err.value = ''
  checked.value = []
  files.value = []
  result.value = undefined
  try {
    const data = await getFilesPage({ ...currentFilters.value, cursor: stack[stack.length - 1] }, request.signal)
    if (controller !== request || request.signal.aborted) return
    cursorStack.value = stack
    files.value = data.files
    result.value = data
  } catch (e) {
    if (controller !== request || request.signal.aborted) return
    if (e instanceof ApiError && ['STALE_CURSOR', 'INVALID_CURSOR'].includes(e.code ?? '')) {
      cursorStack.value = ['']
      err.value = '索引或筛选条件已变化，请点击查询/刷新从首批重新读取。'
    } else err.value = '读取文件清单失败：' + (e as Error).message
  } finally {
    if (controller === request) { controller = undefined; loading.value = false }
  }
}
function applyFilters() {
  currentFilters.value = {
    category: category.value ?? undefined, keyword: keyword.value.trim(),
    model_no: model.value.trim(), kind: kind.value ?? undefined,
    manufacturer: manufacturer.value.trim(), quality: quality.value || onlySuspect.value,
    suspect_only: onlySuspect.value, limit: 30,
  }
  cursorStack.value = ['']
  return loadPage([''])
}
function nextBatch() {
  const cursor = result.value?.next_cursor
  if (cursor) void loadPage([...cursorStack.value, cursor])
}
function prevBatch() {
  if (cursorStack.value.length > 1) void loadPage(cursorStack.value.slice(0, -1))
}
// 条件变化后立即取消请求并清除旧批次；只有显式查询才生成新批次。
watch(() => [category.value, keyword.value, model.value, manufacturer.value, kind.value, quality.value, onlySuspect.value], () => {
  controller?.abort(); controller = undefined
  loading.value = false; result.value = undefined; files.value = []; checked.value = []; err.value = ''
  cursorStack.value = ['']
}, { flush: 'sync' })
const suspectCount = computed(() => result.value?.suspect_count)

/** OCR 状态:后端返回的是"最近一次真实调用"的记录,不再主动探测上游 */
const ocrText = computed(() => {
  if (!ocr.value) return 'OCR 状态未查询'
  const lc = ocr.value.last_call
  const be = ocr.value.backend === 'remote' ? '远程' : '本机'
  if (!lc) return `${be} OCR · 尚无调用记录`
  return lc.ok
    ? `${be} OCR · 上次成功 ${lc.at}`
    : `${be} OCR · 上次失败 ${lc.at}`
})

const ocrTagType = computed<'success' | 'error' | 'default'>(() => {
  const lc = ocr.value?.last_call
  if (!ocr.value || !lc) return 'default'
  return lc.ok ? 'success' : 'error'
})

/** 打开读页抽屉(内容加载与翻页交给 PageDrawer) */
function openViewer(file: string, page: number) {
  viewer.value = { file, page }
}

/** 对勾选的文档重跑提取(含低文本页 OCR 兜底) */
async function reingestSelected() {
  if (!checked.value.length) return
  busy.value = true
  try {
    const r = await reingestFiles(checked.value)
    if (r.ok) {
      message.success(`已开始重新提取 ${r.count} 个文档,进度见「索引状态」`)
      checked.value = []
    } else {
      message.error(r.error || '启动失败')
    }
  } catch (e) {
    message.error(`启动失败:${(e as Error).message}`)
  } finally {
    busy.value = false
  }
}

const columns = computed<DataTableColumns<Row>>(() => [
  { type: 'selection' },
  { title: '类别', key: 'category', width: 120, render: (r) => h(NTag, { size: 'small' }, () => r.category) },
  {
    // 型号为空时(如按系列命名的 Markdown)回退显示派生的产品/系列名
    title: '型号', key: 'model_no', width: 190,
    render: (r) => {
      const model = r.model_no || r.product || ''
      const names = [...new Set([r.manufacturer, r.current_manufacturer].filter(Boolean))].join(' → ')
      const aliases = r.manufacturer_aliases?.join('、')
      if (!names && !aliases) return model
      return h('div', [model, h('div', {
        style: 'color: var(--rag-muted); font-size: 12px', title: aliases ? `别名：${aliases}` : undefined,
      }, names || aliases)])
    },
  },
  {
    title: '文件', key: 'file', ellipsis: { tooltip: true },
    render: (r) => h('span', {}, [
      h(NTag, { size: 'tiny', type: r.kind === 'md' ? 'info' : 'default', style: 'margin-right:6px' },
        () => docLabel(r.file, r.kind)),
      r.file,
    ]),
  },
  { title: '索引最大页/节', key: 'pages', width: 110 },
  { title: '块数', key: 'chunks', width: 64 },
  {
    title: '索引字符密度',
    key: 'chars_per_page',
    width: 130,
    render: (r) => {
      if (r.chars_per_page == null) return h('span', { class: 'muted' }, '—')
      const text = `${r.chars_per_page.toFixed(0)} 字符/索引${r.kind === 'md' ? '节' : '页'}`
      return r.suspect
        ? h(NTag, { size: 'small', type: 'warning' }, () => text)
        : h('span', { class: 'ok' }, text)
    },
  },
  {
    title: '操作', key: 'ops', width: 150,
    render: (r) =>
      h(NSpace, { size: 'small' }, () => [
        h(NButton, { size: 'small', type: 'primary', secondary: true, onClick: () => openViewer(r.file, 1) }, () => '看首页'),
        h(NButton, { size: 'small', tag: 'a', href: pdfUrl(r.file), target: '_blank' }, () => docLabel(r.file, r.kind)),
      ]),
  },
])
</script>

<template>
  <n-card title="文件库">
    <div class="toolbar">
      <n-select
        v-model:value="category"
        :options="categories"
        placeholder="全部类别"
        clearable
        style="width: 200px"
      />
      <n-input v-model:value="keyword" placeholder="文件名 / 型号 / C编号 / 厂家或别名" clearable style="width: 260px" @keyup.enter="applyFilters" />
      <n-input v-model:value="model" placeholder="型号子串" clearable style="width: 150px" @keyup.enter="applyFilters" />
      <n-input v-model:value="manufacturer" placeholder="厂家或别名（精确）" clearable style="width: 170px" @keyup.enter="applyFilters" />
      <n-select v-model:value="kind" placeholder="全部格式" clearable style="width: 130px" :options="[{ label:'PDF', value:'pdf' }, { label:'Markdown', value:'md' }]" />
      <n-button type="primary" :loading="loading" @click="applyFilters">查询 / 刷新</n-button>
      <n-button size="small" @click="refreshCategories">刷新类别</n-button>
      <div class="flag">
        <n-switch v-model:value="quality" size="small" aria-label="读取提取质量" />
        <span>体检（可能扫描索引文本）</span>
      </div>
      <div class="flag">
        <n-switch v-model:value="onlySuspect" size="small" aria-label="只看提取异常" />
        <span>只看提取异常</span>
        <n-tag v-if="suspectCount" size="small" type="error" round>{{ suspectCount }}</n-tag>
      </div>
      <span class="count" role="status">{{ result ? '第 ' + currentPage + ' 批 · 本批 ' + result.count + ' / 过滤后共 ' + result.total + ' 个已索引文件' : '请选择条件后查询' }}</span>
    </div>

    <div class="toolbar">
      <n-popconfirm @positive-click="reingestSelected">
        <template #trigger><n-button type="primary" :loading="busy" :disabled="!checked.length">重新提取本批所选({{ checked.length }})</n-button></template>
        可能重新提取文档并调用已配置模型/OCR，确定启动 {{ checked.length }} 份文档的任务？
      </n-popconfirm>
      <n-button size="small" quaternary @click="loadOcr">刷新 OCR 状态</n-button>
      <n-tooltip trigger="hover">
        <template #trigger>
          <n-tag size="small" :type="ocrTagType" round>{{ ocrText }}</n-tag>
        </template>
        状态来自最近一次真实 OCR 调用,不做主动探测。要看当前是否为最新,点左侧「刷新 OCR 状态」。
      </n-tooltip>

    </div>

    <n-alert v-if="result?.quality_checked" :type="suspectCount ? 'warning' : 'info'" class="gap">
      筛选范围内提取异常：{{ suspectCount ?? '未知（体检不完整）' }} 份。低密度表示索引分块字符数（含重叠）/最大索引页或节低于阈值，仅供复核。
    </n-alert>
    <n-alert v-if="categoryWarning" type="warning">{{ categoryWarning }}</n-alert>
    <n-alert v-for="warning in result?.warnings" :key="warning.code" type="warning">{{ warning.message }}</n-alert>
    <n-alert v-if="err" type="warning" class="gap">{{ err }}</n-alert>

    <n-spin :show="loading">
      <n-data-table
        v-if="files.length"
        v-model:checked-row-keys="checked"
        :columns="columns"
        :data="files"
        :pagination="false"
        :row-key="(r: Row) => r.file"
        size="small"
        :bordered="false"
        :scroll-x="1000"
      />
      <n-empty v-else :description="result ? '无匹配的已索引文件' : '请点击查询/刷新'" class="gap" />
    </n-spin>
    <n-space v-if="result" align="center" class="gap">
      <n-button size="small" :disabled="currentPage <= 1 || loading" @click="prevBatch">上一批</n-button>
      <span>第 {{ currentPage }} 批</span>
      <n-button size="small" :disabled="!result.next_cursor || loading" @click="nextBatch">下一批</n-button>
    </n-space>
  </n-card>

  <PageDrawer v-model:show="drawerShow" :file="viewer?.file ?? ''" :page="viewer?.page ?? 1" :width="720" ocr-label="OCR 结果" />
</template>

<style scoped>
.toolbar {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.flag {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--rag-muted);
}
.count {
  color: var(--rag-muted);
  font-size: 13px;
}
.muted { color: var(--rag-muted); }
.small { font-size: 12px; }
.ok { color: var(--rag-success); font-size: 12.5px; }
.gap { margin: 12px 0; }
</style>
