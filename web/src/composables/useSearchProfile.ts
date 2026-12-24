import { computed, ref } from 'vue'
import { getHealth, type IndexProfile } from '../api.ts'

/** 路由自动搜索和手动提交共用一次探测，等待期间仍可取消旧请求。 */
export function useSearchProfile() {
  const profile = ref<IndexProfile>()
  const ftsOnly = computed(() => profile.value === 'fts_only' || profile.value === 'unknown')
  const ready = getHealth(AbortSignal.timeout(5000)).then(
    (health) => { profile.value = health.index_profile ?? 'full' }, // 兼容旧服务
    () => { profile.value = 'unknown' },
  )
  async function canSubmit(signal: AbortSignal) {
    await ready
    return !signal.aborted
  }
  return { profile, ftsOnly, canSubmit }
}
