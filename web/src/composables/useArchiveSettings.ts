import { computed, ref, shallowRef, watch } from 'vue'
import { archiveDirectories, getArchive, saveArchive, type AdminAccess, type ArchiveConfig, type ArchiveDirectories } from '../api.ts'
import { archiveForm, archiveRules, checkArchiveConfig, relativePath, type ArchiveForm } from '../archive.ts'

export function useArchiveSettings() {
  const token = ref('')
  const adminAccess = shallowRef<AdminAccess>()
  const config = shallowRef<ArchiveConfig>()
  const draft = ref<ArchiveForm>()
  const busy = ref<'' | 'load' | 'save' | 'preview' | 'create'>('')
  const error = ref('')
  const notice = ref('')
  const snapshot = computed(() => config.value && JSON.stringify(archiveForm(config.value.rules)))
  const dirty = computed(() => snapshot.value !== JSON.stringify(draft.value))

  const location = ref<string | null>(null)
  const categoryIds = ref<string[]>([])
  const catalogIds = ref<string[]>([])
  const catalogProvider = ref('')
  watch(catalogProvider, () => { catalogIds.value = [] }, { flush: 'sync' })
  const directories = shallowRef<ArchiveDirectories>()
  const selection = computed(() => {
    const rules = config.value?.rules
    if (dirty.value || !rules || !location.value || !(categoryIds.value.length || catalogIds.value.length)) return
    if (!rules.locations.some(row => row.id === location.value)
        || !categoryIds.value.every(id => rules.categories.some(row => row.id === id))) return
    return { location: location.value, ids: [...categoryIds.value], catalogs: catalogIds.value.map(Number), provider: catalogProvider.value || undefined }
  })
  watch(selection, () => { directories.value = undefined }, { flush: 'sync' })

  function revert() {
    draft.value = config.value && archiveForm(config.value.rules)
    location.value = null
    categoryIds.value = []
    catalogIds.value = []
    error.value = notice.value = ''
  }

  function close() {
    if (busy.value || dirty.value) return
    token.value = ''
    config.value = undefined
    revert()
  }

  async function apply(action: 'load' | 'save') {
    if (busy.value || (action === 'load' ? dirty.value : !dirty.value)) return
    busy.value = action
    notice.value = error.value = ''
    try {
      const result = action === 'load'
        ? await getArchive(token.value, undefined, adminAccess.value)
        : await saveArchive(token.value, archiveRules(draft.value!, config.value!.roots), adminAccess.value)
      config.value = checkArchiveConfig(result)
      revert()
      if (action === 'save') notice.value = '已保存归档规则'
    } catch (cause) {
      error.value = (cause as Error).message
    } finally {
      busy.value = ''
    }
  }

  // 只允许创建最近一次预览过的已保存分类；任何改选、编辑或重载都会作废预览。
  async function prepare(preview: boolean) {
    const target = selection.value
    if (busy.value || !target || (!preview && !directories.value?.directories.length)) return
    busy.value = preview ? 'preview' : 'create'
    error.value = notice.value = ''
    directories.value = undefined
    try {
      const result = await archiveDirectories(token.value, target.location, target.ids, preview, target.catalogs, target.provider, adminAccess.value)
      if (selection.value !== target) return
      if (result.directories.some(path => !relativePath(path))) throw new Error('未收到有效的相对目录，请检查服务端配置')
      if (preview) directories.value = result
      else notice.value = `已创建 ${result.created} 个目录`
    } catch (cause) {
      if (selection.value === target) error.value = (cause as Error).message
    } finally {
      busy.value = ''
    }
  }

  return { token, adminAccess, config, draft, busy, dirty, error, notice, apply, revert, close,
    location, categoryIds, catalogIds, catalogProvider, selection, directories, prepare }
}
