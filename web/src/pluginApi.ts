export interface PluginBudget {
  key: string
  value: number
  default: number
  lo: number
  hi: number
}

export interface PluginInfo {
  name: string
  enabled: boolean
  capabilities: string[]
  display_name: string
  website: string | null
  description: string | null
  enabled_setting: string | null
  budgets: PluginBudget[]
}

export interface PluginCatalog {
  schema_version: 2
  plugins: PluginInfo[]
}

export async function getPluginCatalog(signal?: AbortSignal): Promise<PluginCatalog> {
  const response = await fetch('/api/providers/plugins', {
    signal, redirect: 'error', cache: 'no-store',
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const catalog = await response.json() as PluginCatalog
  if (catalog.schema_version !== 2 || !Array.isArray(catalog.plugins)) {
    throw new Error('不支持的插件目录接口版本')
  }
  return catalog
}

const capabilityLabels: Readonly<Record<string, string>> = Object.freeze({
  search: '商品检索',
  product: '商品详情',
  price_stock: '价格库存',
  attachments: '附件目录',
  download: '附件获取',
  import: '手册导入',
  sync: '目录同步',
  catalogs: '商品分类',
  filter: '条件筛选',
  archive: '手册归档',
})

export function capabilityLabel(name: string): string {
  return Object.hasOwn(capabilityLabels, name) ? capabilityLabels[name]! : name
}

export function safePluginWebsite(address: string | null): string | null {
  if (!address) return null
  try {
    // 网站元数据由服务端的插件目录提供。不渲染脚本地址或带凭据的 URL。
    const url = new URL(address)
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null
    return url.href
  } catch {
    return null
  }
}
