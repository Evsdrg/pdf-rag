import type { HistoryEntry, IndexHealth, IngestState, LibraryStatus } from './api'

const ingestTags = {
  done: { type: 'success', label: '完成' },
  partial: { type: 'warning', label: '部分成功' },
  failed: { type: 'error', label: '失败' },
  running: { type: 'info', label: '运行中' },
  unknown: { type: 'default', label: '未记录' },
  abnormal: { type: 'warning', label: '有异常' },
} as const

/** 进度条统计处理尝试；只有 run_state.done 和历史 added 是实际成功数。 */
export function ingestSummary(run: IngestState | HistoryEntry | NonNullable<IndexHealth['last_ingest']>) {
  const history = 'added' in run
  const status = history ? run.status : run.phase
  const done = history ? run.added : run.done
  const errors = run.error_count ?? (history ? undefined : run.errors?.length)
  const skipped = typeof run.skipped === 'number' ? run.skipped : run.skipped?.length
  const recordedRunning = status === 'extracting' || status === 'indexing'
  const active = history ? undefined : run.task_active
  const running = active === true || (active !== false && recordedRunning)
  const interrupted = active === false && recordedRunning
  // 旧版任务即使有错误也可能标记 done；缺少历史状态则不推断为成功。
  const abnormal = errors || skipped || (!history && run.errors?.length)
    || (done != null && run.total_files != null && done < run.total_files)
  let tag
  if (running) tag = ingestTags.running
  else if (interrupted) tag = { type: 'warning', label: '中断' } as const
  else if (status === 'partial' || status === 'failed') tag = ingestTags[status]
  else if (abnormal) tag = ingestTags.abnormal
  else tag = status === 'done' ? ingestTags.done : ingestTags.unknown
  return { ...tag, running, files: active === true && !recordedRunning ? '- / -' : `${done ?? '-'} / ${run.total_files ?? '-'}`, errors: errors ?? '-' }
}

export function vectorSummary(partitions: IndexHealth['vector_partitions'], profile?: string | null) {
  // FTS-only 按契约没有向量分区，不是“不可用”。
  if (profile === 'fts_only') return '未启用（FTS-only）'
  if (!partitions?.length) return '不可用'
  // 旧服务不报告 selected；不要把未报告当成未选择。
  const active = partitions.filter(part => part.selected !== false)
  if (!active.length) return `${partitions.length} 个分区 · 未选中任何分区`
  const count = active.length < partitions.length ? `已选 ${active.length} / ${partitions.length}` : `${active.length} 个分区`
  const states = new Set(active.map(part => part.index_state ?? (part.indices.length ? 'indexed' : 'missing')))
  const labels = { indexed: '索引就绪', exact: '小库精确扫描', missing: '有待建索引', empty: '空分区' }
  return `${count} · ${[...states].map(state => labels[state]).join(' / ')}`
}

type CoverageStatus = Pick<LibraryStatus,
  'source_status' | 'source_files' | 'indexed_files'> &
  Partial<Pick<LibraryStatus, 'unindexed_files' | 'missing_source_files'>>

/** Use the backend's path-set intersection (source - unindexed), not the
 * index's total count: orphaned index entries do not cover source documents. */
export function sourceIndexedCount(status: CoverageStatus | null): number | null {
  if (!status || status.source_status !== 'ok' || status.source_files === null) return null
  if (status.unindexed_files === null) return null
  if (status.unindexed_files !== undefined) {
    return Math.max(0, status.source_files - status.unindexed_files)
  }
  // Older servers omitted unindexed counts; if available, subtract known orphans.
  if (status.missing_source_files === null) return null
  return Math.min(status.source_files, Math.max(0, status.indexed_files - (status.missing_source_files ?? 0)))
}

/** 源目录不可读或没有源文件时覆盖率未知。 */
export function coveragePercentage(status: CoverageStatus | null): number | null {
  const indexed = sourceIndexedCount(status)
  if (!status?.source_files || indexed === null) return null
  const raw = indexed / status.source_files * 100
  // 未满覆盖不能四舍五入成 100%,否则与待入库数量矛盾。
  return raw >= 100 ? 100 : Math.min(99.9, Math.floor(raw * 10) / 10)
}

/**
 * 是否出现了新的真实入库完成标记。
 * 用 finished_at 而不是 phase 转换:很小的增量可能在两次轮询之间完成,
 * 页面从未观察到运行阶段;空 await 的“无需更新”不写 finished_at,也不算新入库。
 */
export function ingestFinishedSince(lastFinishedAt: string | undefined,
                                    nextFinishedAt: string | undefined): boolean {
  return Boolean(nextFinishedAt) && nextFinishedAt !== lastFinishedAt
}
