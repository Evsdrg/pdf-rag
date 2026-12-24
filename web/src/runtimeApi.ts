export type MetricsWindow = '24h' | '7d' | '30d'
export type MetricStatus = 'empty' | 'observed' | 'unavailable'
export interface Counts {
  calls: number | null
  errors: number | null
  avg_ms: number | null
}
export interface Bucket extends Counts { start: number }
export interface RetrievalSample {
  status: MetricStatus
  max_sample_bytes: number
  sample_bytes: number
  tail_truncated: boolean
  observations: number
  cache_hits: number
  degraded: number
  uncached_p50_ms: number | null
  uncached_p95_ms: number | null
  uncached_latency_samples: number
  upstream: Record<'embeddings' | 'rerank', { calls: number; attempts: number; retries: number }>
}
export interface RuntimeMetrics {
  schema_version: 1
  window: MetricsWindow
  status: MetricStatus
  capture_enabled: boolean
  capture_degraded: boolean
  sampled_at: number
  retention_hours: number
  flush_seconds: number
  bucket_seconds: number
  buckets: Bucket[]
  total: Counts
  tools: (Counts & { tool: string })[]
  retrieval_sample: RetrievalSample
}

export async function getRuntimeMetrics(window: MetricsWindow, signal?: AbortSignal): Promise<RuntimeMetrics> {
  const res = await fetch('/api/runtime/metrics?' + new URLSearchParams({ window }), { signal, cache: 'no-store' })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const body = await res.json() as RuntimeMetrics
  if (body.schema_version !== 1 || body.window !== window) throw new Error('运行统计接口版本或时间范围不匹配')
  return body
}
export function numberLabel(value: number | null): string {
  return value == null || !Number.isFinite(value) ? '—' : value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
export function milliseconds(value: number | null): string {
  return value == null || !Number.isFinite(value) ? '—' : numberLabel(value) + ' ms'
}
