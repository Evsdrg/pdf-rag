<script setup lang="ts">
/** 按明确请求读页、目录、批量文本和本地 PDF 页图，保留索引版本。 */
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { NAlert, NButton, NDrawer, NDrawerContent, NInput, NInputNumber, NSpace, NTag, NSpin } from 'naive-ui'
import { ApiError, docKind, getOutline, pdfUrl, readPages, readSection, renderPage } from '../api'
import type { OutlineResponse, PagesResponse, SectionResponse, RenderMetadata } from '../api'
import { usePageReader } from '../composables/usePageReader'

const props = withDefaults(defineProps<{
  show: boolean
  file?: string
  page?: number
  expectedMd5?: string | null
  width?: number
  ocrLabel?: string
}>(), {
  file: '', page: 1, width: 740, ocrLabel: 'OCR 识别',
})
const emit = defineEmits<{ 'update:show': [boolean] }>()
const visible = computed({
  get: () => props.show,
  set: (v: boolean) => emit('update:show', v),
})
const { current, content, loading, err, warning, turn, go, invalidateSource, readMore } = usePageReader(props)
const jump = ref<number | null>(props.page)
const pagesSpec = ref('')
const appliedPagesSpec = ref('')
const clipText = ref('')
const outline = shallowRef<OutlineResponse>()
const batch = shallowRef<PagesResponse | SectionResponse>()
const sectionId = ref('')
const imageUrl = ref('')
const metadata = shallowRef<RenderMetadata>()
const extraLoading = ref(false)
const extraError = ref('')
let extraRequest: AbortController | undefined
const basis = computed(() => content.value?.page_basis === 'h1_section' || docKind(props.file) === 'md' ? '节' : '页')
const pdf = computed(() => docKind(props.file) === 'pdf')

function clearImage() {
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value)
  imageUrl.value = ''
  metadata.value = undefined
}
function resetExtra() {
  extraRequest?.abort()
  extraRequest = undefined
  extraLoading.value = false
  extraError.value = ''
  outline.value = batch.value = undefined
  sectionId.value = ''
  clearImage()
}
watch(() => [props.show, props.file, props.page, props.expectedMd5], resetExtra)
watch(current, (page) => { jump.value = page; clearImage(); extraRequest?.abort(); extraRequest = undefined; extraLoading.value = false })
watch(err, (value) => { if (value.includes('源文件已变更')) resetExtra() })
onScopeDispose(resetExtra)

async function action(operation: (signal: AbortSignal) => Promise<() => void>) {
  if (!props.show || !props.file) return
  extraRequest?.abort()
  const request = new AbortController()
  extraRequest = request
  extraError.value = ''
  extraLoading.value = true
  try {
    const publish = await operation(request.signal)
    if (extraRequest === request && !request.signal.aborted) publish()
  } catch (e) {
    if (extraRequest !== request || request.signal.aborted) return
    if (e instanceof ApiError && e.code === 'SOURCE_CHANGED') {
      resetExtra(); invalidateSource()
    } else if (e instanceof ApiError && ['STALE_CURSOR', 'INVALID_CURSOR'].includes(e.code ?? '')) {
      outline.value = batch.value = undefined
      extraError.value = '原件或读取条件发生变化，已清除旧批次。请重新请求目录或文本。'
    } else extraError.value = (e as Error).message
  } finally {
    if (extraRequest === request) { extraLoading.value = false; extraRequest = undefined }
  }
}
function loadOutline(cursor = '') {
  if (!cursor) outline.value = undefined
  return action(async (signal) => {
    const result = await getOutline(props.file, cursor, props.expectedMd5, signal)
    return () => { outline.value = result }
  })
}
function loadPages(cursor = '') {
  const spec = cursor ? appliedPagesSpec.value : pagesSpec.value.trim()
  if (!spec) { extraError.value = '请输入页码/节号，如 1,3-5'; return }
  if (!cursor) { batch.value = undefined; sectionId.value = ''; appliedPagesSpec.value = spec }
  return action(async (signal) => {
    const result = await readPages(props.file, spec, cursor, props.expectedMd5, signal)
    return () => { batch.value = result }
  })
}
function loadSection(id: string, cursor = '') {
  if (!cursor) { batch.value = undefined; sectionId.value = id }
  return action(async (signal) => {
    const result = await readSection(props.file, id, cursor, props.expectedMd5, signal)
    return () => { batch.value = result }
  })
}
function nextBatch() {
  const cursor = batch.value?.next_cursor
  if (!cursor) return
  if (sectionId.value) void loadSection(sectionId.value, cursor)
  else void loadPages(cursor)
}
function showRender() {
  clearImage()
  return action(async (signal) => {
    let clip: number[] | undefined
    if (clipText.value.trim()) {
      const values = clipText.value.split(',').map(v => v.trim() ? Number(v) : NaN)
      if (values.length !== 4 || values.some(v => !Number.isFinite(v))) throw new Error('裁剪坐标格式为 x0,y0,x1,y1；坐标范围由服务端校验')
      clip = values
    }
    const result = await renderPage(props.file, current.value, clip, props.expectedMd5, signal)
    return () => { metadata.value = result.metadata; imageUrl.value = URL.createObjectURL(result.blob) }
  })
}
</script>

<template>
  <n-drawer v-model:show="visible" :width="`min(${width}px, 100vw)`" placement="right">
    <n-drawer-content v-if="file" closable :title="`${file} 第${current}${basis}`">
      <n-space class="page-nav" align="center" wrap>
        <n-button size="small" :disabled="current <= 1" :loading="loading" @click="turn(-1)">上一{{ basis }}</n-button>
        <span>第 {{ current }} {{ basis }}<template v-if="content?.total_pages"> / {{ content.total_pages }}</template></span>
        <n-button size="small" :disabled="loading || (!!content?.total_pages && current >= content.total_pages)" :loading="loading" @click="turn(1)">下一{{ basis }}</n-button>
        <n-input-number v-model:value="jump" :min="1" :max="content?.total_pages || 1000000" size="small" style="width:100px" :input-props="{ 'aria-label': '跳转页/节' }" />
        <n-button size="small" :disabled="loading || jump == null" @click="jump != null && go(jump)">跳转</n-button>
        <n-tag v-if="content?.ocr" size="small" type="warning">{{ ocrLabel }}</n-tag>
        <n-button size="small" tag="a" :href="pdfUrl(file, current)" target="_blank" rel="noopener">打开当前原件（不核验版本）</n-button>
      </n-space>
      <n-alert v-if="expectedMd5 && content?.source_md5" type="success">原件与该索引摘要匹配；并非参数正确性保证。</n-alert>
      <n-alert v-else type="info">未取得原件摘要核验结果；不能将当前原件与历史索引版本视为一致。</n-alert>
      <p v-if="warning" class="page-warning" role="status">{{ warning }}</p>
      <p v-if="err" class="page-warning" role="alert">{{ err }}</p>
      <n-spin :show="loading">
        <pre v-if="!err && content" class="page-text">{{ content.text || '(空)' }}</pre>
      </n-spin>
      <n-button v-if="content?.next_cursor" size="small" :loading="loading" @click="readMore">继续读取本{{ basis }}</n-button>

      <section class="advanced">
        <h3>文档导航与回读</h3>
        <p class="note">批量页/节及章节读取可能触发已配置的 OCR；目录、页图单独请求，不会自动调用向量模型。</p>
        <n-space wrap align="center">
          <n-button size="small" :loading="extraLoading" @click="loadOutline()">获取目录</n-button>
          <n-input v-model:value="pagesSpec" :input-props="{ 'aria-label': '批量页码或节号' }" placeholder="1,3-5" style="width: 160px" />
          <n-button size="small" :loading="extraLoading" @click="loadPages()">批量读取</n-button>
        </n-space>
        <p v-if="extraError" class="page-warning" role="alert">{{ extraError }}</p>
        <n-spin :show="extraLoading">
          <div v-if="outline">
            <p>{{ outline.note || `本批 ${outline.count} / 共 ${outline.total} 个目录项` }}</p>
            <div v-for="entry in outline.outline" :key="entry.section_id" class="entry">
              <span :style="{ paddingLeft: Math.min(entry.level - 1, 5) * 10 + 'px' }">{{ entry.title }} · {{ basis }} {{ entry.page }}</span>
              <n-button size="tiny" @click="go(entry.page)">跳转</n-button>
              <n-button size="tiny" @click="loadSection(entry.section_id)">读章节</n-button>
            </div>
            <n-button v-if="outline.next_cursor" size="small" @click="loadOutline(outline.next_cursor || '')">下一批目录</n-button>
          </div>
          <div v-if="batch" class="batch">
            <p v-if="'title' in batch">{{ batch.title }}（{{ batch.section_basis === 'bookmark_pages' ? '书签页范围，共享页可能重复' : '标题范围' }}）</p>
            <div v-for="(part,i) in batch.pages" :key="i">
              <h4>{{ batch.page_basis === 'physical' ? '页' : '节' }} {{ part.page }}</h4>
              <n-alert v-if="'error' in part" type="warning">{{ part.error.message }}</n-alert>
              <template v-else>
                <p class="note">偏移 {{ part.start_offset }}–{{ part.end_offset }}{{ part.truncated ? ' · 截断' : '' }}{{ part.ocr ? ' · OCR' : '' }}</p>
                <pre class="page-text">{{ part.text }}</pre>
                <p v-for="w in part.warnings" :key="w.code" class="page-warning">{{ w.message }}</p>
              </template>
            </div>
            <n-button v-if="batch.next_cursor" size="small" @click="nextBatch">下一批文本（替换当前批）</n-button>
          </div>
        </n-spin>
        <template v-if="pdf">
          <h3>PDF 物理页图</h3>
          <n-space wrap align="center">
            <n-input v-model:value="clipText" :input-props="{ 'aria-label': '归一化裁剪坐标' }" placeholder="可选 x0,y0,x1,y1（0–1）" style="width: 210px" />
            <n-button size="small" :loading="extraLoading" @click="showRender">渲染当前页</n-button>
          </n-space>
          <p v-if="metadata">{{ metadata.width }} × {{ metadata.height }} · 区域 {{ metadata.clip.join(', ') }}</p>
          <img v-if="imageUrl" :src="imageUrl" :alt="`PDF 第 ${current} 页渲染图`" class="page-image" />
        </template>
      </section>
    </n-drawer-content>
  </n-drawer>
</template>

<style scoped>
.page-nav { margin-bottom: 12px; }
.page-warning { color: var(--rag-warning); font-size: 13px; }
.page-text { white-space: pre-wrap; overflow-wrap: anywhere; font-family: Consolas, monospace; font-size: 12.5px; line-height: 1.7; color: var(--rag-text); background: var(--rag-surface-subtle); padding: 10px 12px; border-radius: var(--rag-radius); border: 1px solid var(--rag-border); max-height: 60vh; overflow: auto; }
.advanced { border-top: 1px solid var(--rag-border); margin-top:16px; padding-top:8px; }
.entry { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin:8px 0; }
.entry span { overflow-wrap:anywhere; }
.note { font-size:12px; color: var(--rag-muted); }
.batch { margin-top:12px; }
.page-image { max-width:100%; height:auto; display:block; }
</style>
