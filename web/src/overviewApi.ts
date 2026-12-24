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

export const profileLabels: Record<IndexProfile, string> = {
  full: '向量 + 全文', fts_only: 'FTS-only · 仅全文', unknown: '未知',
}
export const taskLabels: Record<Overview['task']['phase'], string> = {
  idle: '暂无任务', preparing: '准备中', extracting: '提取中', indexing: '入库中',
  done: '完成', partial: '部分成功', failed: '失败', interrupted: '中断', unknown: '未知',
}
