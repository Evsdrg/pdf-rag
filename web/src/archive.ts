import { archiveId, type ArchiveConfig, type ArchiveOptions, type ArchiveRules } from './api.ts'

export function locationOptions(rules: ArchiveRules | ArchiveOptions) {
  return rules.locations.map(row => {
    const id = typeof row === 'string' ? row : row.id
    const label = typeof row === 'string' ? row : `${row.root} · ${row.path || '根目录'}`
    return { label: label + (id === rules.default_location ? '（默认）' : ''), value: id }
  })
}

export function categoryOptions(rules: ArchiveRules | ArchiveOptions) {
  return rules.categories.map(({ id, primary, secondary }) => ({
    label: [primary, secondary].filter(Boolean).join(' / '), value: id,
  }))
}

// 根是部署时登记的名字，不拼接、推断或展示主机路径。
export function relativePath(value: string) {
  return !!value && !/^(?:[a-z]+:)|[\\\x00-\x1f]/i.test(value)
    && value.split('/').every(part => part && part !== '.' && part !== '..')
}

export function checkArchiveConfig(config: ArchiveConfig) {
  const { roots, rules } = config
  if (roots.some(root => !relativePath(root) || root.includes('/'))
      || rules.locations.some(row => !roots.includes(row.root) || (row.path && !relativePath(row.path)))
      || rules.overrides.some(row => row.file && !relativePath(row.file))) {
    throw new Error('归档配置含无效根名或路径，请检查服务端配置')
  }
  return config
}

export function newArchiveId(prefix: 'loc' | 'cat') {
  // 删除后再添加也不复用旧 ID，避免其他页面已选中的 ID 指向不同的目录。
  return `${prefix}-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`
}

type MatchField = 'product_id' | 'model_no' | 'file'
export function archiveForm(rules: ArchiveRules) {
  return {
    ...rules,
    locations: rules.locations.map(row => ({ ...row })),
    categories: rules.categories.map(row => ({ ...row, catalog_ids: row.catalog_ids.join(', ') })),
    manufacturers: rules.manufacturers.map(row => ({ ...row, aliases: [...row.aliases] })),
    overrides: rules.overrides.map(row => {
      const field: MatchField = row.file ? 'file' : row.model_no ? 'model_no' : 'product_id'
      return { field, value: row[field], ...(row.provider ? { provider: row.provider } : {}), manufacturer: row.manufacturer, release_date: row.release_date }
    }),
  }
}
export type ArchiveForm = ReturnType<typeof archiveForm>

function day(value: string, label: string) {
  const date = value.trim()
  if (!date) return ''
  const parsed = new Date(date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000') || !Number.isFinite(parsed.getTime())
      || parsed.toISOString().slice(0, 10) !== date) throw new Error(`${label}请填写有效日期（YYYY-MM-DD）或留空`)
  return date
}

function folder(value: string, label: string) {
  const name = value.trim()
  if (!relativePath(name) || name.includes('/')) throw new Error(`${label}请填写单个目录名`)
  return name
}

/** 输入过程中保留原文；仅在保存时转换 ID、日期和互斥的匹配条件。 */
export function archiveRules(form: ArchiveForm, roots: string[]): ArchiveRules {
  const { classification, second_level, by_manufacturer, ownership, default_location } = form
  for (const rows of [form.locations, form.categories]) {
    if (rows.some(row => !archiveId.test(row.id)) || new Set(rows.map(row => row.id)).size !== rows.length) {
      throw new Error('位置或分类 ID 无效或重复')
    }
  }
  if (!form.locations.some(row => row.id === 'default' && row.root === 'default' && !row.path)
      || !form.locations.some(row => row.id === default_location)) throw new Error('请保留内置位置并选择默认位置')
  const locations = form.locations.map(({ id, root, path }, i) => {
    path = path.trim()
    if (!roots.includes(root) || (path && !relativePath(path))) throw new Error(`存储位置第 ${i + 1} 行：请选择登记的根名，前缀请用相对路径，如 研发/手册`)
    return { id, root, path }
  })
  const categories = form.categories.map(({ id, primary, secondary, catalog_ids, catalog_provider }, i) => {
    const label = `预设分类第 ${i + 1} 行：`
    const numbers = catalog_ids.trim().split(/[\s,，、]+/).filter(Boolean).map(value => {
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
        throw new Error(`${label}来源分类 ID 应为正整数，多个用逗号分隔`)
      }
      return Number(value)
    })
    return { id, primary: folder(primary, `${label}一级分类`), secondary: secondary.trim() ? folder(secondary, `${label}二级分类`) : '',
      catalog_ids: [...new Set(numbers)], ...(catalog_provider ? { catalog_provider } : {}) }
  })
  const manufacturers = form.manufacturers.map(({ name, aliases, successor, acquired_on }, i) => {
    const label = `厂家第 ${i + 1} 行：`
    if (!name.trim()) throw new Error(`${label}请填写厂家名称`)
    return { name: name.trim(), aliases: [...new Set(aliases.map(alias => alias.trim()).filter(Boolean))],
      successor: successor.trim(), acquired_on: day(acquired_on, `${label}收购日期`) }
  })
  const overrides = form.overrides.map(({ field, value, provider, manufacturer, release_date }, i) => {
    const label = `单项修正第 ${i + 1} 行：`
    if (!value.trim()) throw new Error(`${label}请填写匹配值`)
    if (field === 'file' && !relativePath(value.trim())) throw new Error(`${label}文件请填写相对路径`)
    if (!manufacturer.trim() && !release_date.trim()) throw new Error(`${label}请填写原厂或首发日期`)
    return { product_id: '', model_no: '', file: '', [field]: value.trim(), ...(provider ? { provider } : {}),
      manufacturer: manufacturer.trim(), release_date: day(release_date, `${label}首发日期`) }
  })
  return { classification, second_level, by_manufacturer, ownership, default_location, locations, categories, manufacturers, overrides }
}
