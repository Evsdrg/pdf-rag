<script setup lang="ts">
/** 读页抽屉:检索和文件库共用，支持翻页与「打开原文」。 */
import { computed } from 'vue'
import { NButton, NDrawer, NDrawerContent, NSpace, NTag } from 'naive-ui'
import { pdfUrl } from '../api'
import { usePageReader } from '../composables/usePageReader'

const props = withDefaults(defineProps<{
  show: boolean
  file?: string
  page?: number
  expectedMd5?: string | null
  /** 抽屉宽度(px) */
  width?: number
  /** OCR 标签文案(两个页面措辞曾不一致,统一在此控制) */
  ocrLabel?: string
}>(), {
  file: '',
  page: 1,
  width: 740,
  ocrLabel: 'OCR 识别',
})

const emit = defineEmits<{ 'update:show': [boolean] }>()
const visible = computed({
  get: () => props.show,
  set: (v: boolean) => emit('update:show', v),
})
const { current, content, loading, err, warning, turn, readMore } = usePageReader(props)
</script>

<template>
  <n-drawer v-model:show="visible" :width="width" placement="right">
    <n-drawer-content v-if="file" closable :title="`${file} 第${current}页`">
      <n-space class="page-nav" align="center">
        <n-button size="small" :disabled="current <= 1" :loading="loading" @click="turn(-1)">上一页</n-button>
        <span>第 {{ current }} 页</span>
        <n-button size="small" :disabled="loading || (!!content?.total_pages && current >= content.total_pages)" :loading="loading" @click="turn(1)">下一页</n-button>
        <n-tag v-if="content?.ocr" size="small" type="warning" round>{{ ocrLabel }}</n-tag>
        <n-button size="small" tag="a" :href="pdfUrl(file, current)" target="_blank">打开原文</n-button>
      </n-space>
      <p v-if="warning" class="page-warning" role="status">{{ warning }}</p>
      <p v-if="err" class="page-warning" role="alert">{{ err }}</p>
      <pre v-else-if="content" class="page-text">{{ content.text || '(空)' }}</pre>
      <n-button v-if="content?.next_cursor" size="small" :loading="loading" @click="readMore">继续读取本页</n-button>
    </n-drawer-content>
  </n-drawer>
</template>

<style scoped>
.page-nav { margin-bottom: 12px; }
.page-warning { color: #f9e2af; font-size: 13px; }
.page-text {
  white-space: pre-wrap;
  font-family: Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.7;
  color: #cdd6f4;
  max-height: 75vh;
  overflow: auto;
}
</style>
