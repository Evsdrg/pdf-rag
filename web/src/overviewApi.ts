import type { IndexProfile } from './api'

export type SampleStatus = 'complete' | 'partial' | 'unavailable'
export interface DocumentTotals {
  status: SampleStatus
  files: number | null
  pdf: number | null
  markdown: number | null
}
interface StorageMeasure {
  status: SampleStatus
  logical_bytes: number | null
}
export interface Overview {
  schema_version: 1
  service: 'ok'
  sampled_at: string
  refresh_after_seconds: number
  index_profile: IndexProfile
  source: DocumentTotals
  indexed: DocumentTotals & {
    chunks: number | null
    health: 'ready' | 'degraded' | 'missing' | 'unknown'
    fts_ready: boolean | null
  }
  unindexed_files: number | null
  missing_source_files: number | null
  storage: {
    source: StorageMeasure
    index: StorageMeasure
    volumes: { labels: string[]; total_bytes: number | null; free_bytes: number | null }[]
    volumes_complete: boolean
  }
  task: {
    phase: 'idle' | 'preparing' | 'extracting' | 'indexing' | 'done' | 'partial' | 'failed' | 'interrupted' | 'unknown'
    active: boolean | null
    finished_at: string | null
    done: number | null
    total: number | null
    errors: number | null
  }
  last_ingest: string | null
  providers: { name: string; enabled: boolean }[] | null
  collections?: string[] | null
  warnings: { code: string; message: string }[]
}

export async function getOverview(signal?: AbortSignal): Promise<Overview> {
  const response = await fetch('/api/overview', { signal, cache: 'no-store' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data = await response.json() as Overview
  if (data.schema_version !== 1) throw new Error('不支持的总览接口版本')
  return data
}

export function formatBytes(bytes: number | null): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return '未知'
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
  const exponent = bytes === 0 ? 0 : Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / 1024 ** exponent).toLocaleString('zh-CN', { maximumFractionDigits: exponent ? 1 : 0 })} ${units[exponent]}`
}

export function formatCount(value: number | null, status: SampleStatus = 'complete'): string {
  if (value == null || status === 'unavailable') return '未知'
  return (status === 'partial' ? '≥ ' : '') + value.toLocaleString('zh-CN')
}

export function formatSampledAt(value: string | null) {
  if (!value) return '未记录'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '未知' : date.toLocaleString('zh-CN', { hour12: false })
}

/** A chart must not invent a ratio for unavailable, invalid or empty data. */
export function percentage(part: number | null, total: number | null): number | null {
  if (part == null || total == null || !Number.isFinite(part) || !Number.isFinite(total)
      || total <= 0 || part < 0 || part > total) return null
  return 100 * part / total
}

export function formatPercent(value: number | null): string {
  if (value == null || !Number.isFinite(value) || value < 0 || value > 100) return '未知'
  if (value > 0 && value < 0.05) return '<0.1%'
  if (value < 100 && value >= 99.95) return '>99.9%'
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 1 }) + '%'
}

/** Only a complete, internally consistent count can support a format mix. */
export function documentMix(source: DocumentTotals): number | null {
  if (source.status !== 'complete' || source.files == null
      || source.pdf == null || source.markdown == null
      || source.pdf + source.markdown !== source.files) return null
  return percentage(source.pdf, source.files)
}

/** Coverage uses the backend's unindexed path count; missing originals never inflate it. */
export function coveragePercent(overview: Overview): number | null {
  const { source, indexed, unindexed_files } = overview
  if (source.status !== 'complete' || indexed.status !== 'complete'
      || source.files == null || unindexed_files == null) return null
  return percentage(source.files - unindexed_files, source.files)
}

/** Side-by-side logical size bars use the same scale, not additive disk usage. */
export function storageComparison(storage: Overview['storage']): { source: number; index: number } | null {
  const a = storage.source.logical_bytes, b = storage.index.logical_bytes
  if (storage.source.status !== 'complete' || storage.index.status !== 'complete'
      || a == null || b == null) return null
  const scale = Math.max(a, b)
  const source = percentage(a, scale), index = percentage(b, scale)
  return source == null || index == null ? null : { source, index }
}

export const profileLabels: Record<IndexProfile, string> = {
  full: '向量 + 全文', fts_only: 'FTS-only · 仅全文', unknown: '未知',
}
export const taskLabels: Record<Overview['task']['phase'], string> = {
  idle: '暂无任务', preparing: '准备中', extracting: '提取中', indexing: '入库中',
  done: '完成', partial: '部分成功', failed: '失败', interrupted: '中断', unknown: '未知',
}
