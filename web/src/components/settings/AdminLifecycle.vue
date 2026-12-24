<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue'
import { NAlert, NButton, NCollapse, NCollapseItem, NInput, NPopconfirm, NSpace, useMessage } from 'naive-ui'
import { adminLifecycle, getAdminAccess, type AdminAccess } from '../../api'

const props = defineProps<{ disabled: boolean }>()
const access = ref<AdminAccess>()
const token = ref('')
const busy = ref(false)
const error = ref('')
const message = useMessage()
const trusted = computed(() => access.value?.mode === 'trusted_local' && access.value.available)
const ready = computed(() => !!access.value?.available && (trusted.value || !!token.value.trim()))
const unavailable = computed(() => props.disabled || busy.value || !ready.value)
void getAdminAccess().then(value => { access.value = value }).catch(cause => { error.value = (cause as Error).message })
onScopeDispose(() => { token.value = '' })

async function perform(action: 'restart' | 'shutdown') {
  if (unavailable.value) return
  busy.value = true
  try {
    const result = await adminLifecycle(action, token.value, access.value)
    if (!result.ok || result.action !== action) throw new Error('服务响应不符合预期')
    message.success('已发送' + (action === 'restart' ? '重启' : '关闭') + '请求；服务断开后请检查运行状态。')
    token.value = ''
  } catch (cause) {
    message.error('管理请求未确认：' + (cause as Error).message)
  } finally { busy.value = false }
}
</script>

<template>
  <NCollapse class="lifecycle" :default-expanded-names="[]">
    <NCollapseItem title="高级管理 · 服务生命周期" name="lifecycle">
      <NAlert v-if="error || (access && !access.available)" type="warning">{{ error || '管理权限不可用，请检查部署配置。' }}</NAlert>
      <NSpace v-else vertical>
        <span v-if="trusted" class="rag-muted">可信自用</span>
        <NInput v-else-if="access?.mode === 'token'" v-model:value="token" placeholder="ADMIN_TOKEN"
          type="password" show-password-on="click" clearable :input-props="{ autocomplete: 'off', 'aria-label': '服务管理令牌' }" />
        <span v-if="disabled" class="rag-muted">请先保存或撤销未保存的配置。</span>
        <NSpace align="center" wrap>
          <NPopconfirm @positive-click="perform('restart')">
            <template #trigger><NButton secondary :disabled="unavailable" :loading="busy">重启后端</NButton></template>
            正在使用的 MCP 与 Web 请求将中断，确认重启？
          </NPopconfirm>
          <NPopconfirm @positive-click="perform('shutdown')">
            <template #trigger><NButton secondary type="error" :disabled="unavailable" :loading="busy">请求关闭后端</NButton></template>
            所有请求将中断；容器的自动重启策略仍可能拉起服务。确认关闭？
          </NPopconfirm>
        </NSpace>
      </NSpace>
    </NCollapseItem>
  </NCollapse>
</template>

<style scoped>
.lifecycle { margin: 16px 0; }
</style>
